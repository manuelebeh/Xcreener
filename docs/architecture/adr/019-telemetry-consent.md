# ADR-019: Telemetry off until the user consents

**Status:** Accepted
**Date:** 2026-12-31

## Context

Xcreener handles whatever is on the user's screen and is sold as privacy-first. The desktop and web apps still embed PostHog (usage events) and Sentry (errors). Agent and product docs said "no telemetry", which the code contradicts.

## Decision

- Analytics and error reporting are off by default. Each one starts only after the user turns it on.
- Desktop uses the `analyticsEnabled` setting, `false` by default. Turning it off stops both tools at once.
- Web asks through `ConsentBanner`. Share, embed and collaboration URLs are never sent.
- No event carries screenshot content, OCR text or file names.

## Consequences

- A new tracking call goes through `apps/desktop/src/integrations/` or `apps/web/src/integrations/`.
- Known gap: `apps/web/instrument.server.mjs` starts Sentry as soon as `VITE_SENTRY_DSN` is set, with `sendDefaultPii: true` and no consent check.
- Known gap: desktop development builds ignore the setting when a key is configured (`observability.ts`).
- Known gap: when `POSTHOG_API_KEY` is set, the API sends affiliate events (referral token and id, sale amount) from the Rewardful webhook, with no consent check.

## Alternatives considered

| Option | Rejected because |
|--------|------------------|
| No telemetry at all | Crash reports from users who agree help fix capture bugs |
| On by default with opt-out | Contradicts the privacy promise |
