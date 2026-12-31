#!/bin/sh
# Stop hook for Claude Code and Codex: runs test.sh when the tree changed since the last green run, and sends Claude back to
# work on failure (exit 2). Gives up after 3 failures in a row so a session can always end.
max_attempts=3
cd "${CLAUDE_PROJECT_DIR:?}" || exit 0

input=$(cat)
field() {
  printf '%s' "$input" | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>console.log(JSON.parse(s)[process.argv[1]]??""))' "$1"
}
attempts_file="${TMPDIR:-/tmp}/xcreener-stop-$(field session_id)"
green_file="$(git rev-parse --git-dir)/last-green-tree"

# A new turn starts a new count; only a turn that this hook continued keeps the old one.
[ "$(field stop_hook_active)" = true ] || rm -f "$attempts_file"

tree_state() {
  {
    git rev-parse HEAD
    git diff HEAD
    git ls-files --others --exclude-standard -z | xargs -0 shasum 2>/dev/null
  } | shasum
}

state=$(tree_state)
[ "$state" = "$(cat "$green_file" 2>/dev/null)" ] && exit 0

if out=$(./test.sh 2>&1); then
  printf '%s\n' "$state" >"$green_file"
  rm -f "$attempts_file"
  # Shown to the user: the agent edited something that judges its own work.
  review=$(printf '%s\n' "$out" | sed -n '/^REVIEW:/,/^$/p')
  [ -z "$review" ] || node -e 'console.log(JSON.stringify({ systemMessage: process.argv[1] }))' "$review"
  exit 0
fi

attempts=$(($(cat "$attempts_file" 2>/dev/null || echo 0) + 1))
if [ "$attempts" -ge "$max_attempts" ]; then
  rm -f "$attempts_file"
  echo '{"systemMessage":"test.sh still fails after 3 attempts. The work is NOT verified: run ./test.sh to see why."}'
  exit 0
fi
echo "$attempts" >"$attempts_file"

{
  echo "test.sh failed (attempt $attempts of $max_attempts). Fix the cause; do not weaken a test or a check. If you cannot, say so."
  printf '%s\n' "$out" | tail -n 120
} >&2
exit 2
