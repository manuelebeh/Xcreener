# Design - Xcreener

Desktop redesign locked 2026-10-13, screens revised 2027-01-01 from the "Desktop" page of the Xcreener Paper file, then refined the same day from its "2. Studio" page.
Agents and design skills read this file first; pages defer to it. Amend intentionally: the file is the rule.

**Scope:** this describes the desktop app (`apps/desktop`). Web and mobile still
use the shared amber tokens below until they are redesigned.

**Product truth:** `apps/desktop/PRODUCT.md`.

**SSOT in code (desktop):** `apps/desktop/src/styles/theme.css`. It overrides the
shared tokens from `packages/design-tokens/tokens.json` for this app only
(`--color-*`, `--sg-color-*`, fonts, radii, neutral scale).

## Direction (desktop)

- **Thesis** · the image is the subject; the app is native-feeling chrome that recedes. No experimental metaphor or non-standard navigation.
- **World** · neutral cool-gray chrome that follows the system theme, one blue accent for selection and primary actions, amber for what leaves the computer, a darker neutral stage behind the canvas, system sans, 1px hairlines, 8px control radius, 12px card radius.
- **Story** · a user captures, lands in the editor, tweaks format and style in the right inspector, and exports from the same place.
- **First viewport** · full window, no page scroll. Top bar merged with the title bar: Library, Templates and the open captures on the left, New capture and Settings on the right. Canvas stage on the left, tools in a column on the left, 280px inspector and its icon tabs on the right, export pinned at the foot of the inspector.

## System

- **Genre** · category standard for photo and screenshot editors (CleanShot X, Pixelmator Pro, Shottr)
- **Constraint** · stay close to what users already know; no experimental metaphors
- **Mode** · Operate: the image is the subject, chrome recedes
- **Theme** · follows the system, light and dark both designed
- **Tone** · utilitarian, dense, honest copy, no decorative chrome

## Layout

- **Window** · full-height, no page scroll; default 1120x740, minimum 900x600
- **Top bar** · `AppTopNav` in `TitleBar` (48px), which replaces the system title bar: macOS buttons or the app mark, then Library and Templates, then one tab per open capture and a + for the empty editor; Import, New capture (ink button with its shortcut, Tauri only), notifications and Settings right, then the window buttons on Windows. Empty space in it moves the window
- **Capture tabs** · `modules/tabs`: switching keeps everything about a capture (style, annotations, undo, masks, margins). Closing one with changes offers Undo for 8 seconds. Over 10 tabs, the oldest untouched one closes. A live session locks the open tab
- **Editor** · tool column (52px), stage, inspector (280px), tab rail (68px)
  - Tool column: annotation tools on top, undo and redo at the foot
  - Stage: capture centered on a darker neutral; status bar below (editing here, backed up, shared or live: `useWhereabouts`, which never claims more than the app knows; Collaborate or the live session, format, size, zoom); then `FormatStrip`, the same capture in the sizes people post most, drawn by `selectPresetPreview`. The strip hides under 680px of height
  - Inspector: Scene / Capture / Text / Redact, chosen on the rail, **export pinned at the foot**. Inactive tabs stay mounted, because Balance keeps its source bitmap. Options of a selected annotation show above the tab
  - Scene: suggestion, Format, Template, Background, Pattern, Save scene as preset. Capture: Frame, Padding, Inset, Corner radius, Size, Shadow, Position, Equal margins, Liquid glass border. Text: titles, text found. Redact: scan, categories, mask style, mask or remove masks
- **Share** · one popover beside the inspector for everything that sends the image out: link expiry, upload, integrations
- **Live session** · the inspector gives way to the comments; numbered amber pins match the list; participants, link and Stop sit in the status bar
- **Empty state** · no inspector: a framed drop area with New capture and Import, then the last captures
- **Library** · filters left (kind, cloud, collections, tags, one at a time), captures on colored tiles grouped by day, details of the selected capture right
- **Templates** · built-in templates, the user's presets and community templates, previewed with the open capture or the last one
- **Settings** · `/settings/:page`, page list left, the rest of the width made of `SettingsGroup` cards (`@/shared/components/SettingsGroup`). Workspace pages depend on the role (`workspacePages`)
- **Team setup** · full window, steps left, one decision per screen

## Spacing and shape

One set of values for every desktop screen. Nothing in between.

- **Grid** · 4px. 2px only inside a control (segmented, sidebar rows)
- **Steps** · 8px between things that belong together, 12px inside small cards, 16px inside panels and cards and between cards, 20px between sections, 24px at the sides of a page. Full-window moments (empty state, team setup) may use 48 and 72px around their title
- **Columns** · `Sidebar` 208px, panels 280px, settings and templates fill the width left
- **Pages** · the title sits 20px under the top bar, on a 32px line, with the search field on the same line
- **Heights** · 24px badges, tags and buttons inside a status bar or a title row, 32px controls and sidebar rows, 36px main action and drawing tools, 40px picker rows
- **Radius** · 6px inside a control, 8px controls and rows, 12px cards, tiles and popovers
- **Surfaces** · controls are filled (`--app-fill`) with no border; a border marks a card or a panel
- **Shared blocks** · `Sidebar`, `SearchField`, `SwitchField`, `SettingsGroup`, `PickerDialog`, `Icon` in `@/shared/components`. Use them before writing new markup

## Typography

- **All text** · system sans (`-apple-system`, SF Pro, Segoe UI); no bundled web fonts
- **Code / shortcuts** · system mono
- **Scale** · 12px badges and tags, 13px controls and text, 14px labels and group titles, 16px panel titles, 20px page titles, 28px for the empty state and team setup
- **Weights** · 400 text, 600 controls (`font-medium` in the main window), 700 titles
- **Numerals** · `tabular-nums` on live values (sliders, sizes, percentages)

## Tokens (desktop overrides)

| Role | Token | Light | Dark |
| --- | --- | --- | --- |
| window | `--sg-color-background` | #f3f4f6 | #1c1e23 |
| panel | `--sg-color-surface` | #fcfcfd | #25282e |
| stage | `--app-stage` | #dfe2e8 | #121317 |
| ink | `--sg-color-foreground` | #16181d | #f0f1f4 |
| muted | `--sg-color-muted` | #575d6a | #a6acb9 |
| rule | `--sg-color-border` | #d8dbe2 | #383c45 |
| accent | `--sg-color-primary` | #1f5be0 | #86a9ff |
| destructive | `--sg-color-destructive` | #b92c2c | #ff8f8a |
| fill | `--app-fill` (`bg-fill`) | #e8eaef | #31353d |
| notice, suggestion | `--app-soft` (`bg-soft`) | #e4ecfd | #273450 |
| leaves the computer | `--app-out` (`bg-out`) | #f0a12b | #f0a12b |
| same, as a notice | `--app-out-soft`, `--app-out-ink` | #fdf0d8, #7d4600 | #3a2c15, #f6bd66 |
| success | `--sg-color-success` | oklch(0.5 0.13 150) | oklch(0.7 0.13 150) |

Radii, weights and filled controls apply to the main window only (`.main-window`), never to the capture overlay. Hairlines 1px. Blue is for selection and the primary action, amber only for what leaves the computer.

## Controls

- **Height** · 32px for buttons (`sm`), selects and text inputs; 36px for the main action of a panel (Save, Open in editor, Upload) and what sits beside it
- **Selects** · native element, `appearance: none` with a drawn chevron (theme.css)
- **Segmented** · `@/shared/components/Segmented` for mutually exclusive modes
- **Switches** · `SwitchField` for an option that takes effect at once; plain checkboxes to pick several things in a list
- **Popup pickers** · formats, templates, frames and fonts are one 40px row showing the current choice (`@/shared/components/PickerDialog`), opening beside the inspector so the preview stays visible. Templates and frames are previewed with the user's own capture. Backgrounds stay in the inspector, grouped by category
- **Direct manipulation** · with the Select tool, drag a text or the capture (by its frame or any free spot) and double-click a text to edit it. A template only places ordinary texts and settings, so everything in it can be changed. Blur masks move and resize with the capture
- **Background picker** · Gradient, Mesh and Solid swatches from shotcandy (`candyBackgrounds.ts`), plus Image. A gradient outside the grid shows up in the custom tile. A custom gradient is two colors and an angle. Pattern (waves, dots, grid, circles) is a faint overlay
- **Shadow** · one strength slider; blur and drop follow it (`shadowFromStrength`)
- **Slider rows** · `@/shared/components/SliderField`: label left, live value right, slider below
- **Primary** · `bg-primary text-primary-foreground`; Secondary · `bg-surface border-border`; Ghost · transparent
- **Destructive** · deferred delete with undo toast, never `window.confirm`
- **Labels** · verb-first ("Save shortcut", "Check for updates")

## Interaction

- **Focus** · `.sg-focus-ring` utility and `@xcreener/ui` `focusRingClasses`
- **Tooltips** · 800ms hover delay; silent success preferred over celebratory toasts
- **Motion** · `transition-colors` / `transition-opacity` only, no layout animation; reduced motion handled globally
- **Capture HUD** · its look is kept as is: the pill toolbar has its own blue (`--app-hud-primary`) and does not follow the app accent. `.capture-hud` classes, semantic tokens through `color-mix`, cool neutral scale from theme.css

## Known gaps

- Shortcut field shows the raw Tauri format; a key recorder is not built.
- No zoom control: the preview fits the window (status bar shows Fit %).

## Shared tokens (web and mobile, unchanged)


### 1 · `tokens.css` (source of truth)

See `packages/design-tokens/dist/tokens.css`. Key semantic block:

```css
:root {
  --sg-color-background: oklch(0.99 0.004 70);
  --sg-color-foreground: oklch(0.20 0.010 52);
  --sg-color-muted: oklch(0.54 0.008 60);
  --sg-color-border: oklch(0.90 0.010 66);
  --sg-color-primary: oklch(0.54 0.12 60);
  --sg-color-primary-foreground: oklch(0.99 0.004 70);
  --sg-color-surface: oklch(0.97 0.006 70);
  --sg-color-destructive: oklch(0.55 0.22 25);
  --sg-color-success: oklch(0.48 0.12 145);
  --sg-color-focus-ring: oklch(0.54 0.12 60);

  --sg-font-family-sans: 'IBM Plex Sans', system-ui, sans-serif;
  --sg-font-family-display: 'IBM Plex Mono', ui-monospace, monospace;
  --sg-font-family-mono: 'IBM Plex Mono', ui-monospace, monospace;

  --sg-radius-sm: 0.25rem;
  --sg-radius-md: 0.375rem;
  --sg-radius-lg: 0.5rem;
  --sg-radius-xl: 0.75rem;
}
```

### 2 · Tailwind v4 `@theme`

See `packages/design-tokens/dist/tailwind-theme.css`. Consumed by desktop via
`@xcreener/ui/styles.css`. Utilities: `bg-primary`, `text-muted`, `font-display`, `font-mono`, etc.

### 3 · DTCG `tokens.json`

See `packages/design-tokens/tokens.json` - full brand scale, neutrals, semantic
aliases, spacing, radius, typography. Do not duplicate here; edit that file.

### 4 · shadcn/ui CSS variables (OKLCH triples)

```css
:root {
  --background:           99%   0.004 70;
  --foreground:           20%   0.010 52;
  --card:                 97%   0.006 70;
  --card-foreground:      20%   0.010 52;
  --primary:              54%   0.12  60;
  --primary-foreground:   99%   0.004 70;
  --secondary:            97%   0.006 70;
  --secondary-foreground: 20%   0.010 52;
  --muted:                90%   0.010 66;
  --muted-foreground:     54%   0.008 60;
  --destructive:          55%   0.22  25;
  --border:               90%   0.010 66;
  --input:                90%   0.010 66;
  --ring:                 54%   0.12  60;
  --radius:               0.375rem;
}
```

## Notes

- Pickers only offer `GRADIENT_SWATCHES`, `MESH_SWATCHES` and `SOLID_SWATCHES`; the
  older presets in `gradients.ts` resolve saved styles by id. Don't offer them again,
  and avoid template-neon stops (`#667eea`, `#c471f5`, pure `#000000`).
- Canvas/render engine may use raw hex for `<input type="color">` - acceptable;
  React chrome must stay on semantic tokens.
- Visual diversification is **inverted** while this file exists: new pages share
  this system; amend `design.md` for intentional variants, don't override locally.
