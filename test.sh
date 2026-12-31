#!/bin/sh
# Single entry point for local checks: format, lint, types and tests.
# Silent on success except for skipped tests and edited checks; prints only what failed. Exit code 0 or 1.
#   ./test.sh         checks for everyday work
#   ./test.sh --full  also forces the Rust checks, slow GIF test included
set -u
cd "$(dirname "$0")" || exit 1

case "${1:-}" in
  '') full=0 ;;
  --full) full=1 ;;
  *) echo "usage: ./test.sh [--full]" >&2; exit 2 ;;
esac

# macOS mktemp ignores TMPDIR without a template, and the agent sandbox only allows TMPDIR.
logs=$(mktemp -d "${TMPDIR:-/tmp}/xcreener-test.XXXXXX") || exit 1
trap 'rm -f "$logs"/*.log; rmdir "$logs"' EXIT

run() { mise exec -- "$@"; }

check_hooks() {
  run node --test --test-reporter=dot .claude/hooks/*.test.mjs
}

check_js() {
  run pnpm turbo lint typecheck test --continue --output-logs=errors-only
}

check_rust() (
  mkdir -p apps/desktop/dist # tauri::generate_context! needs the folder to exist
  cd apps/desktop/src-tauri || exit 1
  status=0
  run cargo fmt --check || status=1
  run cargo clippy --quiet --all-targets --locked -- -D warnings || status=1
  if [ "$full" = 1 ]; then
    run cargo test --quiet --locked || status=1
  else
    # About 160 s in a debug build; CI and --full still run it.
    run cargo test --quiet --locked -- --skip encodes_ten_second_gif_under_budget || status=1
  fi
  exit "$status"
)

# Rust checks run when a file they depend on differs from main, committed or not.
rust_changed() {
  base=$(git merge-base HEAD origin/main 2>/dev/null) || return 0
  set -- apps/desktop/src-tauri apps/desktop/src/db/migrations rust-toolchain.toml mise.toml
  ! git diff --quiet "$base" -- "$@" ||
    [ -n "$(git ls-files --others --exclude-standard -- "$@")" ]
}

rust_pid=
if [ "$full" = 1 ] || rust_changed; then
  check_rust >"$logs/rust.log" 2>&1 &
  rust_pid=$!
fi

failed=0
if ! check_hooks >"$logs/hooks.log" 2>&1; then
  failed=1
  echo "FAILED: agent hook tests"
  cat "$logs/hooks.log"
fi
if ! check_js >"$logs/js.log" 2>&1; then
  failed=1
  echo "FAILED: JS lint, types or tests"
  # The desktop history tests log this line dozens of times without failing.
  grep -vE 'OCR indexing skipped|biome-config/biome.json|WARN' "$logs/js.log"
fi
if [ -n "$rust_pid" ] && ! wait "$rust_pid"; then
  failed=1
  echo "FAILED: Rust format, clippy or tests"
  cat "$logs/rust.log"
fi

# Not a failure: a person has to judge whether a test or a check was weakened.
changed_checks() {
  base=$(git merge-base HEAD origin/main 2>/dev/null) || return 0
  git diff --name-status --no-renames --diff-filter=MD "$base" -- \
    '*.test.ts' '*.test.tsx' '*.test.mjs' '*.spec.ts' '*vitest.config.ts' '*playwright.config.ts' \
    '*biome.json' '*tsconfig*.json' turbo.json mise.toml test.sh .github/workflows .claude/hooks \
    .claude/settings.json .codex
}
review=$(changed_checks)
if [ -n "$review" ]; then
  printf 'REVIEW: existing tests or checks changed since main (M) or were deleted (D):\n%s\n\n' "$review"
fi

if [ -z "${INTEGRATION_DATABASE_URL:-}" ]; then
  echo "SKIPPED: API security, Stripe webhook and account deletion tests (INTEGRATION_DATABASE_URL is not set)"
fi
exit "$failed"
