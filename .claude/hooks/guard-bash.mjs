#!/usr/bin/env node
/**
 * PreToolUse hook: blocks destructive shell commands in the forms the `deny` rules miss
 * (`git -C . push --force`, `/bin/rm -rf x`, `sh -c '...'`). It catches mistakes; it is not a
 * security boundary: a script file or a variable can still hide a command.
 */
import { realpathSync } from 'node:fs';
import { basename } from 'node:path';
import { fileURLToPath } from 'node:url';

const SHELLS = new Set(['sh', 'bash', 'zsh', 'dash', 'eval']);
const WRAPPERS = new Set(['sudo', 'env', 'command', 'exec', 'nohup', 'time', 'xargs', 'mise']);
const GIT_OPTIONS_WITH_VALUE = new Set(['-C', '-c', '--git-dir', '--work-tree', '--namespace']);
const DOWNLOAD_TO_SHELL = [
  /\b(curl|wget)\b[^;\n]*\|\s*(sudo\s+)?(\S*\/)?(ba|z|da)?sh\b/,
  /\b(ba|z|da)?sh\b[^;\n]*(<\(|\$\()\s*(curl|wget)\b/,
];

/** Text sent to a program that is not a shell (a commit message, a file) is not a command. */
function dropHeredocs(command) {
  return command.replace(
    /^(.*)<<-?\s*(['"]?)(\w+)\2(.*)\n[\s\S]*?^\s*\3$/gm,
    (match, before, _quote, _tag, after) =>
      /(^|[\s|;&/])(ba|z|da)?sh\b/.test(before + after) ? match : `${before} ${after}`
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
  }
  if (sub === 'reset' && rest.includes('--hard')) return 'git reset --hard';
  if (sub === 'clean' && (rest.includes('--force') || hasShortFlag(rest, 'f'))) return 'git clean';
  if (sub === 'commit' || sub === 'push') {
    if (rest.includes('--no-verify')) return 'skipping the git hooks';
  }
  if (args.some((arg) => /^core\.hookspath/i.test(arg)) && !rest.includes('--get')) {
    return 'changing core.hooksPath';
  }
  return null;
}

function checkWords(words) {
  let i = 0;
  while (i < words.length) {
    const word = words[i];
    const name = basename(word);
    if (name === 'git') return checkGit(words.slice(i + 1));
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
