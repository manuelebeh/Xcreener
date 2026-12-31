# Xcreener agent instructions

Privacy-first screenshot app (capture, beautify, share): Tauri desktop, web, mobile, API. Use `pnpm` through `mise` only.

## Commands

- All checks: `mise run lint && mise run typecheck && mise run test`
- One test file: `pnpm --filter @xcreener/api exec vitest run src/lib/cors.test.ts`; add `-t "name"` for one test
- Rust, from `apps/desktop/src-tauri`: `cargo test --locked`, `cargo clippy --all-targets --locked -- -D warnings`, `cargo fmt`
- `mise run test` does not cover Rust. The full Rust suite takes about 3 minutes, mostly one GIF test
- API schema change: `pnpm --filter @xcreener/api db:generate`, then commit the migration and `drizzle/meta`

## Traps

- 32 API security, Stripe and account-deletion tests are skipped unless `INTEGRATION_DATABASE_URL` points to a migrated, disposable Postgres. A green local run says nothing about them.
- `apps/web`, `apps/mobile`, `packages/ui` and `packages/ui-native` have no tests. Mobile shares `editor-core`, so check it when you change that package.
- A new Rust command goes in `generate_handler!`, `COMMANDS` in `build.rs` and `permissions/main-window.toml`. If one is missing it compiles, then fails at runtime.
- `apps/desktop/src/db/migrations/*.sql` is embedded in the Rust binary: run `cargo test` after a change.
- Desktop modules already have circular imports (`editor` with five others). Do not add new ones or copy the pattern.
- Six desktop modules have no `index.ts`. Import their `store.ts` or API file; do not add barrels in passing.
- `apps/web/src/routeTree.gen.ts` is generated. A web build that fails midway truncates it: rerun the build.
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
- Ask before committing, pushing, or touching product name, domains, pricing, auth provider, infra or DNS.
- Prose and chat: lead with the answer, plain words, no em or en dashes, no emoji, no "not X, it's Y", no closing pleasantries. For rewrites, use the `no-ai-slop` skill.
- A new app needs a `dev:<name>` task in `mise.toml`, plus `lint`, `typecheck` and `test` scripts, or Turbo skips it.
- Edit skills in `.agents/skills/` only; `.claude/skills/` holds symlinks.
- Rules per app live in `.claude/rules/`. Read the one for the app you edit if your tool does not load it.
- To find or trace code, use `codegraph explore "<names or question>"` before grep.

## Done

1. Lint, typecheck and tests pass for what you touched, with the command and its output shown.
2. Behavior changes have a test.
3. You listed what you could not verify, including skipped tests.
