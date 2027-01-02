---
paths:
  - "apps/desktop/src-tauri/**/*.{rs,toml,json}"
---

# Tauri desktop

## App identity

- Identifier: `app.xcreener.desktop`
- Product: Xcreener
- Crate: `xcreener-desktop` in `apps/desktop/src-tauri/`

## Windows

Menu-bar style: `main` is 1120×740 (minimum 900×600), its title bar drawn by the app (`TitleBar.tsx`: macOS keeps its buttons over it, Windows has no native frame, Linux keeps its own), `capture-overlay` is frameless and transparent, both initially hidden (`visible: false`).

## Commands

Rust modules in `src-tauri/src/commands/`:

- `capture` - region/window/fullscreen, overlay, scroll/menu/delay live flows (Sprint 1.1 + 2b.3, ADR-007)
- `redaction` - `detect_sensitive_data` : OCR + regex detectors (Sprint 1.5)
- `classification` - `classify_content_command` : on-device screenshot content classifier (Sprint 2b.1)
- `ocr` - `recognize_text_command` : copy-text OCR, returns raw `TextLine[]` (Sprint 2b.2)
- `image_processing` - `analyze_content_command` (content box + background color), `compress_export_bytes_command`

Engines:

- **Capture** (`src-tauri/src/capture/`) : xcap preview/native grab, `scroll.rs` + `stitch.rs`, platform scroll (Home / Page Down)
- **OCR** (`src-tauri/src/ocr/`) : Vision macOS, Windows.Media.Ocr, Tesseract CLI fallback — shared by redaction and copy-text
- **Redaction** (`src-tauri/src/redaction/`) : regex detectors on OCR lines
- **Classification** (`src-tauri/src/classification/`) : TFLite when bundled, heuristic fallback
- **Image processing** (`src-tauri/src/image_processing/`) : trim margins, palette compression (imagequant), JPEG/WebP encode

Model artifacts: `src-tauri/resources/models/` (trained via `tools/style-classifier/`).

Register new commands in `lib.rs` and mirror types in `src/shared/types/ipc.ts` + `src/tauri/commands.ts`.

## Frontend modules (Sprint 2b+)

- `modules/style-suggestion/` - StyleSuggestionBar, auto scan
- `modules/text-extraction/` - TextExtractionBar, selection overlay, `writeText` clipboard
- `modules/balance/` - BalanceBar: equal margins, redrawn from a kept copy of the capture

Shared packages: `@xcreener/style-suggestion-core`, `@xcreener/ocr-core`.

## SQLite

- Rust owns `xcreener.db` (`app_config_dir`, rusqlite) in `src-tauri/src/db/`: one typed command per query (`settings_*`, `captures_*`, `collections_*`, `presets_*`). The WebView has no raw SQL; add a command for a new query
- Migrations: `src/db/migrations/*.sql`, embedded and applied by `src-tauri/src/db/migrations.rs` through `db_init` (`ensureMigrationsApplied` in `migrate.ts`)
- Capture history: `src/db/captures.ts` (retention 30)
- Settings keys (2b.2): `ocrEngine`, `ocrLanguages`, `smartCompression`
- Capabilities: `capabilities/default.json` (window `main`: fs, clipboard, opener, every app command through the `main-window` set in `permissions/main-window.toml`; no SQL plugin) and `capabilities/overlay.json` (window `capture-overlay`: events, window show/hide, and only the capture and recording commands it calls)
- New Rust command: add it to `generate_handler!`, to `COMMANDS` in `build.rs`, and as `allow-<kebab-name>` to `permissions/main-window.toml` (and `overlay.json` if the overlay calls it). Otherwise Tauri refuses the call at runtime
- Tokens: Auth0 and integration tokens live in the OS keychain (`src-tauri/src/secure_store.rs`), not in the SQLite settings table. Auth0 is owned by `src-tauri/src/cloud_auth.rs` (PKCE login, code exchange, refresh; config baked in by `build.rs` from `VITE_AUTH0_*`): the WebView only gets the access token through `cloud_access_token`. `secure_store_get/set/delete` are limited to `ALLOWED_NAMES` (integration tokens only)

## Tauri features & security

- Cargo feature `image-png` on `tauri` - required for clipboard image copy (`Image.fromBytes`)
- Asset protocol enabled in `tauri.conf.json` - history thumbnails via `convertFileSrc`
- FS scope: `fs:scope-appdata-recursive` for `$APPDATA/**` (captures, thumbnails)
- Clipboard: `clipboard-manager:allow-write-image`, `clipboard-manager:allow-write-text`

CSP in `tauri.conf.json` - keep `'unsafe-inline'` for styles only as needed; no remote scripts.

## OCR dev notes (Tesseract fallback)

- macOS/Windows: native OCR used in `auto` mode without extra install
- Tesseract CLI fallback: `brew install tesseract` (+ language packs); optional `TESSDATA_PREFIX` or `XCREENER_TESSDATA_DIR`
