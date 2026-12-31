# ADR-020: API keys keep the `sg_live_` prefix

**Status:** Accepted
**Date:** 2026-12-31

## Context

The prefix dates from the product's former name, SnapGlow. The rename to Xcreener (October 2026) left `API_KEY_PREFIX` unchanged. It now looks like a leftover that someone could "fix".

## Decision

Keep `sg_live_`. The prefix is part of the public contract: the API checks it before looking a key up, and the OpenAPI spec, SDK docs, VS Code, Figma and Notion plugins all show or check it.

## Consequences

- Changing the constant alone rejects every key already issued.
- A future change must accept both prefixes, update the plugins, and only then issue new keys.

## Alternatives considered

| Option | Rejected because |
|--------|------------------|
| Rename to `xc_live_` | Breaks existing keys and plugins for a cosmetic gain |
| Accept both prefixes now | Extra code with no current need |
