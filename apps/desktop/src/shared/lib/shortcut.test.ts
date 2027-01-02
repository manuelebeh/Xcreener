import { describe, expect, it } from 'vitest';
import { formatShortcut } from './shortcut';

describe('formatShortcut', () => {
  it('uses symbols in the macOS order', () => {
    expect(formatShortcut('CmdOrControl+Shift+Digit2', true)).toBe('⇧⌘2');
    expect(formatShortcut('Alt+KeyA', true)).toBe('⌥A');
  });

  it('spells the keys out elsewhere', () => {
    expect(formatShortcut('CmdOrControl+Shift+Digit2', false)).toBe('Ctrl+Shift+2');
    expect(formatShortcut('Alt+F5', false)).toBe('Alt+F5');
  });
});
