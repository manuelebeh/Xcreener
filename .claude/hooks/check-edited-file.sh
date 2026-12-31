#!/bin/sh
# PostToolUse hook: formats and lints the file Claude just edited. Exit 2 shows what is left to Claude.
root=${CLAUDE_PROJECT_DIR:?}
file=$(node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>console.log(JSON.parse(s).tool_input?.file_path??""))')

case "$file" in
  "$root"/*) ;;
  *) exit 0 ;;
esac
[ -f "$file" ] || exit 0
cd "$root" || exit 0

case "$file" in
  *.ts | *.tsx | *.js | *.jsx | *.json)
    out=$(mise exec -- pnpm exec biome check --write --no-errors-on-unmatched --diagnostic-level=error "$file" 2>&1)
    ;;
  *.rs)
    out=$(mise exec -- rustfmt --edition 2021 "$file" 2>&1)
    ;;
  *) exit 0 ;;
esac || {
  echo "$out" >&2
  exit 2
}
