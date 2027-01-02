/**
 * Validates Tauri global shortcut strings (subset used by Xcreener).
 * Examples: CmdOrControl+Shift+KeyS, Alt+KeyA
 */
const SHORTCUT_PATTERN =
  /^(?:CmdOrControl|CommandOrControl|Ctrl|Control|Alt|Shift|Super|Meta)(?:\+(?:CmdOrControl|CommandOrControl|Ctrl|Control|Alt|Shift|Super|Meta|Key[A-Z]|Digit[0-9]|F[1-9]|F1[0-2]))+$/;

export function isValidCaptureShortcut(shortcut: string): boolean {
  const normalized = shortcut.trim();
  if (!normalized) {
    return false;
  }
  return SHORTCUT_PATTERN.test(normalized);
}

export function normalizeCaptureShortcut(shortcut: string): string {
  return shortcut.trim().replace(/CommandOrControl/g, 'CmdOrControl');
}

const MODIFIERS = [
  { names: ['Ctrl', 'Control'], mac: '⌃', other: 'Ctrl' },
  { names: ['Alt'], mac: '⌥', other: 'Alt' },
  { names: ['Shift'], mac: '⇧', other: 'Shift' },
  { names: ['CmdOrControl', 'CommandOrControl'], mac: '⌘', other: 'Ctrl' },
  { names: ['Super', 'Meta'], mac: '⌘', other: 'Win' },
];

/** The stored Tauri string as people read it: ⇧⌘2 on macOS, Ctrl+Shift+2 elsewhere. */
export function formatShortcut(shortcut: string, mac: boolean): string {
  const parts = shortcut.split('+');
  const key = (parts.at(-1) ?? '').replace(/^(?:Key|Digit)/, '');
  if (mac) {
    const symbols = MODIFIERS.filter(({ names }) => names.some((name) => parts.includes(name)));
    return symbols.map((modifier) => modifier.mac).join('') + key;
  }
  const names = parts
    .slice(0, -1)
    .map((part) => MODIFIERS.find((modifier) => modifier.names.includes(part))?.other ?? part);
  return [...names, key].join('+');
}
