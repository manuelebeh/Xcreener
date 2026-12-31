#!/bin/sh
# PostToolUse hook for Claude Code and Codex: formats and lints the files just edited.
# Exit 2 shows the agent what is left to fix.
root=${CLAUDE_PROJECT_DIR:?}
cd "$root" || exit 0

# Claude Code sends one absolute file_path. Codex sends a patch that names its files.
files=$(node -e '
let s = "";
process.stdin.on("data", (d) => (s += d)).on("end", () => {
  const input = JSON.parse(s).tool_input ?? {};
  const patch = String(input.command ?? "").matchAll(/^\*\*\* (?:Add File|Update File|Move to): (.+)$/gm);
  console.log([input.file_path, ...[...patch].map((m) => m[1].trim())].filter(Boolean).join("\n"));
});')

status=0
while IFS= read -r file; do
  case "$file" in
    '') continue ;;
    "$root"/*) ;;
    /* | *..*) continue ;;
  esac
  [ -f "$file" ] || continue
  case "$file" in
    *.ts | *.tsx | *.js | *.jsx | *.json)
      out=$(mise exec -- pnpm exec biome check --write --no-errors-on-unmatched --diagnostic-level=error "$file" 2>&1)
      ;;
    *.rs) out=$(mise exec -- rustfmt --edition 2021 "$file" 2>&1) ;;
    *) continue ;;
  esac || {
    echo "$out" >&2
    status=2
  }
done <<EOF
$files
EOF
exit "$status"
