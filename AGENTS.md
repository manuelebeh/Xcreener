# Xcreener agent instructions

Privacy-first screenshot app (capture, beautify, share): Tauri desktop, web, mobile, API. Use `pnpm` through `mise` only.

## Commands

- All checks: `./test.sh`. Silent when green; runs Rust only when Rust or SQLite migrations changed since `main`. `--full` adds the slow GIF test
- One test file: `pnpm --filter @xcreener/api exec vitest run src/lib/cors.test.ts`; add `-t "name"` for one test
- Rust, from `apps/desktop/src-tauri`: `cargo test --locked`, `cargo clippy --all-targets --locked -- -D warnings`, `cargo fmt`
- `mise run test` does not cover Rust. For a fast Rust run, add `-- --skip encodes_ten_second_gif_under_budget`
- API schema change: `pnpm --filter @xcreener/api db:generate`, then commit the migration and `drizzle/meta`

## Traps

- 32 API security, Stripe and account-deletion tests are skipped unless `INTEGRATION_DATABASE_URL` points to a migrated, disposable Postgres. A green local run says nothing about them.
- `apps/web`, `packages/ui` and `packages/ui-native` have no tests, and `apps/mobile` only covers sign-in. Mobile shares `editor-core`, so check it when you change that package.
- A new Rust command goes in `generate_handler!`, `COMMANDS` in `build.rs` and `permissions/main-window.toml`. If one is missing it compiles, then fails at runtime.
- `apps/desktop/src/db/migrations/*.sql` is embedded in the Rust binary: run `cargo test` after a change.
- Desktop modules already have 13 circular import pairs. `lint` refuses new ones: move shared code to `src/shared/` instead of extending the list.
- Six desktop modules have no `index.ts`. Import their `store.ts` or API file; do not add barrels in passing.
- `apps/web/src/routeTree.gen.ts` is generated. A web build that fails midway truncates it: rerun the build.
- In the Claude Code sandbox, `pnpm install` offers to wipe `node_modules`. Refuse, and pass `--store-dir ~/Library/pnpm/store` (macOS).
- The API treats a missing `NODE_ENV` as production.

## Decisions

- Analytics and crash reports stay off until the user consents ([ADR-019](docs/architecture/adr/019-telemetry-consent.md)).
- API keys keep the `sg_live_` prefix from the old product name ([ADR-020](docs/architecture/adr/020-api-key-prefix.md)).
- Nothing is uploaded without an explicit user action.
- UI work follows [`design.md`](design.md), which is locked. Biome is the only linter and formatter.

## Environment

- API and web dev servers read `.env.local`; copy it from `.env.example`. Agents cannot read env files: ask the user.
- `mise run dev:api` needs Docker for Postgres, Redis and MinIO.

## Working rules

- When the user asks a question, answer it without changing files.
- State assumptions, and ask when two readings lead to different work.
- Change only what the request needs, with the least code that solves it.
- For a change to more than one file, or to billing, auth, redaction, sharing or migrations, follow the `dev-loop` skill.
- Ask before committing, pushing, or touching product name, domains, pricing, auth provider, infra or DNS.
- Prose and chat: lead with the answer, plain words, no em or en dashes, no emoji, no "not X, it's Y", no closing pleasantries. For rewrites, use the `no-ai-slop` skill.
- A new app needs a `dev:<name>` task in `mise.toml`, plus `lint`, `typecheck` and `test` scripts, or Turbo skips it.
- `test.sh`, the hooks, agent settings, Biome and Turbo config, CI workflows and `check-module-cycles.mjs` are the checks on your work. Propose a patch; the user applies it.
- Edit skills in `.agents/skills/` only; `.claude/skills/` holds symlinks.
- Rules per app live in `.claude/rules/`. Read the one for the app you edit if your tool does not load it.
- To find or trace code, use `codegraph explore "<names or question>"` before grep.

## Done

1. `./test.sh` exits 0, with the command and its output shown.
2. Behavior changes have a test.
3. You listed what you could not verify, including skipped tests.
