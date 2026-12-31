---
paths:
  - "apps/desktop/src/**/*.{ts,tsx}"
---

# Desktop Architecture - Modules / App / Shared

The Xcreener desktop frontend uses a **module-first** architecture: domain modules, an app shell, shared types, Tauri IPC wrappers, and local SQLite.

## Where things go

- `src/app/`: shell, routes, one-time bootstrap in `providers/`
- `src/modules/<name>/`: one folder per domain
- `src/shared/`: cross-cutting TypeScript, never imports from `modules/`
- `src/tauri/`: typed `invoke()` wrappers (`commands.ts`) and event listeners (`events.ts`)
- `src/db/`: wrappers over the Rust `db_*` commands. SQL migrations sit in `migrations/` but Rust applies them

Rust commands live in `src-tauri/src/commands/`. Export is frontend-only: the canvas renders and `compress_export_bytes_command` compresses.

## Rules

### Module boundaries
- Each module lives under `modules/<name>/`. Most expose an `index.ts` barrel; `cloud`, `collab`, `integrations`, `licensing`, `marketplace` and `team` do not
- Typical layout: `store.ts`, `components/`, `hooks/`, `utils/`
- Modules import from `@/shared/`, `@/db/`, `@/tauri/`, and from another module's public surface (its `index.ts`, or its `store.ts` / API file when no barrel exports it)
- If two modules need shared code, extract to `shared/` or a workspace package

### App layer
- `app/routes.tsx` defines React Router routes only
- `app/providers/` handles one-time bootstrap (e.g. `initDatabase()`)
- No business logic in `App.tsx` - layout and navigation only

### State & data
- **Zustand** per module (`store.ts`) - not React Context (except providers)
- **SQLite** via `@/db` for local persistence (settings, custom presets, capture history)
- Rust IPC via `@/tauri/commands.ts`; mirror types in `@/shared/types/ipc.ts`

### Import conventions
- Always use the `@/` alias: `import { getSetting } from '@/db'`
- Module-internal imports use relative paths
- Export a module's public API via `index.ts` - avoid deep imports from consumers

### Component guidelines
- Functional components only
- Co-locate component-specific types with the component
- Biome for lint/format - no ESLint/Prettier
- UI polish: use the impeccable skill when building new surfaces
