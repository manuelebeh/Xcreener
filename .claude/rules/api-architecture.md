---
paths:
  - "apps/api/**/*.{ts,tsx,js}"
---

# Xcreener API (`apps/api`)

Fastify backend for cloud sharing (Sprint 2b.5+), integrations/library (Sprint 2b.6+), team workspaces (Sprint 3.1–3.2+), and public developer API (Sprint 3.5–3.6+).

## Stack

- **Fastify 5** — HTTP API
- **PostgreSQL + Drizzle** — users, shares, library metadata, workspaces
- **Redis** — upload rate limiting, share metadata cache
- **S3-compatible storage** — MinIO (local), Cloudflare R2 (prod)
- **Auth0 JWT** — Bearer tokens verified via JWKS; optional `org_id` claim for SSO
- **API keys** — `sg_live_*` Bearer tokens for `/v1/public/*` (Team Pro workspaces)
- **Stripe** — Team seat billing (Checkout + webhooks); the seat quantity follows billable members (`services/seat-sync.ts`)

## Dev

```bash
mise run dev:api   # docker compose (Postgres, Redis, MinIO) + Fastify on :8787
cp apps/api/.env.example apps/api/.env.local
pnpm --filter @xcreener/api db:migrate
```

## Routes

Routes are registered in `src/routes/*.ts` and `src/plugins/`; the public API contract is `openapi/public.yaml`. Behavior that is easy to break:

- `/v1/shares/:token`, `/v1/embeds/:token`, the template listing, `/health`, `/docs` and `/openapi.json` are public. Everything else needs a JWT, an API key (`/v1/public/*`) or a webhook signature.
- `/v1/webhooks/rewardful` and `/v1/billing/webhook` verify the signature over the raw body. Rewardful fails closed without a secret.
- `DELETE /v1/users/me` answers 409 while the user is the sole admin of a team.
- `/v1/me/entitlement` gives `free` to viewer-only members. The token lasts 7 days and is verified offline by desktop and mobile.
- `POST /v1/library` is idempotent through `localId`.

Optional header `X-Workspace-Id` scopes library/share uploads and collab document creation to a team workspace. Library list with this header returns workspace-scoped items.

## Conventions

- Env validated with `@t3-oss/env-core` + Zod (`src/env.ts`)
- Shared types in `@xcreener/cloud-core`, `@xcreener/integrations-core`, `@xcreener/team-core`, `@xcreener/collab-core`, `@xcreener/api-core`
- Server render via `@xcreener/render-core` + `@napi-rs/canvas` for public API export
- Export renders run in a piscina worker pool (`services/render-pool.ts`, `RENDER_WORKERS`, `RENDER_TIMEOUT_MS`; busy or timed out → 503); upload size checks read the image header (`services/image-dimensions.ts`), never decode
- Workspace authz via `requireWorkspaceRole` / `can()` from `@xcreener/team-core`
- Privacy: uploads only from authenticated clients; explicit consent in desktop UI
- Integration OAuth secrets live in API env only; access tokens stored on desktop
- Paid features: Jira / Confluence / Teams OAuth require Team Pro (checked in `/v1/integrations/*`); desktop plan comes only from `/v1/me/entitlement`, signed with `ENTITLEMENT_PRIVATE_KEY` and verified in Rust with `XCREENER_ENTITLEMENT_PUBLIC_KEY`
- Link expiry: `1h`, `24h`, `7d`, `permanent` (see `packages/cloud-core`)

## Related

- Public viewer: `apps/web/src/routes/s/$token.tsx`
- Embed viewer: `apps/web/src/routes/e/$token.tsx`
- Desktop upload: `apps/desktop/src/modules/cloud/`
- Desktop team: `apps/desktop/src/modules/team/` (API keys, usage reports)
- Desktop collab: `apps/desktop/src/modules/collab/`
- Web collab: `apps/web/src/routes/c/$documentId.tsx`
- Desktop integrations: `apps/desktop/src/modules/integrations/`
- VS Code plugin: `apps/vscode-extension/`
- Figma plugin: `apps/figma-plugin/`
- Notion embed tool: `apps/notion-embed/`
- ADR: `009-cloud-api-and-sharing.md`, `010-integrations-and-library.md`, `011-workspaces-team-and-billing.md`, `012-realtime-collaboration.md`, `013-public-api.md`, `014-plugins-and-embeds.md`, `015-template-marketplace.md`, `016-affiliate-program.md`, `018-cross-device-sync.md`
- SDK: `packages/sdk` (`@xcreener/sdk`)
- Plugin presets: `packages/plugin-core` (`@xcreener/plugin-core`)
