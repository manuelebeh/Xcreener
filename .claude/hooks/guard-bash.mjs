#!/usr/bin/env node
/**
 * PreToolUse hook for Claude Code and Codex: blocks destructive shell commands in the forms the `deny` rules miss
 * (`git -C . push --force`, `/bin/rm -rf x`, `sh -c '...'`). It catches mistakes; it is not a
 * security boundary: a script file or a variable can still hide a command.
 */
import { realpathSync } from 'node:fs';
import { basename } from 'node:path';
import { fileURLToPath } from 'node:url';

const SHELLS = new Set(['sh', 'bash', 'zsh', 'dash', 'eval']);
const WRAPPERS = new Set([
  ...['sudo', 'env', 'command', 'exec', 'nohup', 'time', 'xargs', 'mise'],
  ...['timeout', 'nice', 'caffeinate', 'stdbuf'],
]);
const WHOLE_TREE = new Set(['.', './', ':/', '*']);
const INLINE_DELETE =
  /\b(python3?|node|ruby|perl)\b[\s\S]*(shutil\.rmtree|\brm(Sync)?\([^)]*recursive|FileUtils\.rm_r)/;
const GIT_OPTIONS_WITH_VALUE = new Set(['-C', '-c', '--git-dir', '--work-tree', '--namespace']);
const DOWNLOAD_TO_SHELL = [
  /\b(curl|wget)\b[^;\n]*\|\s*(sudo\s+)?(\S*\/)?(ba|z|da)?sh\b/,
  /\b(ba|z|da)?sh\b[^;\n]*(<\(|\$\()\s*(curl|wget)\b/,
];

const INTERPRETER = /(^|[\s|;&/])((ba|z|da)?sh|python3?|node|ruby|perl)\b/;

/** Text sent to a program that is not a shell (a commit message, a file) is not a command. */
function dropHeredocs(command, keep = /(^|[\s|;&/])(ba|z|da)?sh\b/) {
  return command.replace(
    /^(.*)<<-?\s*(['"]?)(\w+)\2(.*)\n[\s\S]*?^\s*\3$/gm,
    (match, before, _quote, _tag, after) =>
      keep.test(before + after) ? match : `${before} ${after}`
  );
}

function hasShortFlag(args, letter) {
  return args.some((arg) => /^-[a-zA-Z]+$/.test(arg) && arg.includes(letter));
}

function checkGit(args) {
  let i = 0;
  while (args[i]?.startsWith('-')) {
    i += GIT_OPTIONS_WITH_VALUE.has(args[i]) ? 2 : 1;
  }
  const sub = args[i];
  const rest = args.slice(i + 1);
  if (sub === 'push') {
    const forced = rest.some((arg) => arg.startsWith('--force') || arg.startsWith('+'));
    if (forced || hasShortFlag(rest, 'f')) return 'force push';
    const deletes = rest.some((arg) => /^(--delete|--mirror|--prune|:.+)$/.test(arg));
    if (deletes || hasShortFlag(rest, 'd')) return 'deleting a remote branch';
    if (rest.some((arg) => /^\$\w/.test(arg))) return 'a variable in git push (write the value)';
  }
  if (sub === 'reset' && rest.includes('--hard')) return 'git reset --hard';
  if (sub === 'clean' && (rest.includes('--force') || hasShortFlag(rest, 'f'))) return 'git clean';
  if (sub === 'checkout' || sub === 'switch' || sub === 'restore') {
    const stagedOnly = rest.includes('--staged') && !rest.includes('--worktree');
    const wholeTree = !stagedOnly && rest.some((arg) => WHOLE_TREE.has(arg));
    const forced = rest.some((arg) => arg === '--force' || arg === '--discard-changes');
    if (wholeTree || forced || (sub !== 'restore' && hasShortFlag(rest, 'f'))) {
      return 'discarding all local changes';
    }
  }
  if (sub === 'branch') {
    const deletes = rest.includes('--delete') || hasShortFlag(rest, 'd');
    const forced = rest.includes('--force') || hasShortFlag(rest, 'f');
    if (hasShortFlag(rest, 'D') || (deletes && forced)) return 'deleting an unmerged branch';
  }
  if (sub === 'stash' && /^(drop|clear)$/.test(rest[0] ?? '')) return 'deleting a stash';
  if (sub === 'update-ref' && rest.includes('-d')) return 'deleting a git ref';
  if (sub === 'commit' || sub === 'push') {
    // `-n` means --no-verify for commit, but --dry-run for push.
    const beforeMessage = rest.slice(0, rest.findIndex((arg) => /^-\w*m$/.test(arg)) + 1 || undefined);
    if (rest.includes('--no-verify') || (sub === 'commit' && hasShortFlag(beforeMessage, 'n'))) {
      return 'skipping the git hooks';
    }
  }
  if (args.some((arg) => /^core\.hookspath/i.test(arg)) && !rest.includes('--get')) {
    return 'changing core.hooksPath';
  }
  return null;
}

function checkFind(args) {
  if (args.includes('-delete') && !args.includes('-empty')) return 'find -delete';
  const exec = args.findIndex((arg) => /^-(exec|execdir|ok)$/.test(arg));
  return exec === -1 ? null : checkWords(args.slice(exec + 1));
}

/** gh acts with the user's GitHub account and runs outside the sandbox. */
function checkGh(args) {
  const [group, action] = args.filter((arg) => !arg.startsWith('-'));
  const deletes = /^(delete|archive|transfer)/.test(action ?? '');
  if (deletes) return `gh ${group} ${action}`;
  if (group === 'pr' && action === 'merge') return 'merging a pull request';
  if (group === 'auth' && action === 'token') return 'printing the GitHub token';
  if (group === 'api' && /(-X|--method)[ =]?(DELETE|PUT|PATCH)\b/i.test(args.join(' '))) {
    return 'a destructive GitHub API call';
  }
  return null;
}

function checkDocker(args) {
  const text = args.join(' ');
  const volumes = /\bdown\b.*(\s-\w*v\w*\b|--volumes)/.test(text);
  return volumes || /\b(volume (rm|prune)|system prune)\b/.test(text)
    ? 'deleting Docker data'
    : null;
}

function checkWords(words) {
  let i = 0;
  while (i < words.length) {
    const word = words[i];
    const name = basename(word);
    if (name === 'git') return checkGit(words.slice(i + 1));
    if (name === 'find') return checkFind(words.slice(i + 1));
    if (name === 'gh') return checkGh(words.slice(i + 1));
    if (name === 'docker') return checkDocker(words.slice(i + 1));
    if (name === 'rm') {
      const args = words.slice(i + 1);
      const recursive =
        args.includes('--recursive') || hasShortFlag(args, 'r') || hasShortFlag(args, 'R');
      return recursive ? 'recursive delete' : null;
    }
    const skippable =
      WRAPPERS.has(name) ||
      SHELLS.has(name) ||
      /^\w+=/.test(word) ||
      (i > 0 && /^\d+(\.\d+)?[smhd]?$/.test(word)) ||
      (i > 0 && (word.startsWith('-') || (word === 'exec' && basename(words[i - 1]) === 'mise')));
    if (!skippable) return null;
    i += 1;
  }
  return null;
}

/** Returns why the command is blocked, or null. */
export function findBlocked(command) {
  const text = dropHeredocs(command.replace(/\\\n/g, ' '));
  if (DOWNLOAD_TO_SHELL.some((pattern) => pattern.test(text))) {
    return 'running a download directly in a shell';
  }
  if (INLINE_DELETE.test(dropHeredocs(command, INTERPRETER))) return 'recursive delete';
  for (const part of text.replace(/['"]/g, '').split(/[;&|\n(){}`]+/)) {
    const words = part.trim().split(/\s+/).filter(Boolean);
    // Control-flow keywords come before the real command.
    while (/^(if|then|else|elif|do|while|until|!|\$)$/.test(words[0] ?? '')) words.shift();
    const reason = checkWords(words);
    if (reason) return reason;
  }
  return null;
}

async function main() {
  let input = '';
  for await (const chunk of process.stdin) input += chunk;
  const reason = findBlocked(JSON.parse(input).tool_input?.command ?? '');
  if (reason) {
    console.error(
      `Blocked: ${reason}. Do not try another form. Ask the user to run it with the ! prefix if it is needed.`
    );
    process.exit(2);
  }
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((error) => {
    console.error(`guard-bash could not read the command: ${error.message}`);
    process.exit(2);
  });
}
