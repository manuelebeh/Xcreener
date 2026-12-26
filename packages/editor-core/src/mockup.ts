import type { LayoutRect, MockupStyle } from './types';

export interface MockupInsets {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

/** Space each frame takes around the screenshot, as a fraction of the screenshot width. */
const INSETS: Record<MockupStyle, MockupInsets> = {
  none: { top: 0, right: 0, bottom: 0, left: 0 },
  'macos-light': { top: 0.042, right: 0, bottom: 0, left: 0 },
  'macos-dark': { top: 0.042, right: 0, bottom: 0, left: 0 },
  'windows-light': { top: 0.042, right: 0, bottom: 0, left: 0 },
  'windows-dark': { top: 0.042, right: 0, bottom: 0, left: 0 },
  'stack-light': { top: 0.055, right: 0, bottom: 0, left: 0 },
  'stack-dark': { top: 0.055, right: 0, bottom: 0, left: 0 },
  phone: { top: 0.045, right: 0.045, bottom: 0.045, left: 0.045 },
  tablet: { top: 0.035, right: 0.035, bottom: 0.035, left: 0.035 },
  laptop: { top: 0.022, right: 0.09, bottom: 0.062, left: 0.09 },
};

/** Insets in pixels for a screenshot drawn `width` pixels wide. */
export function mockupInsets(style: MockupStyle, width: number, bezel = 1): MockupInsets {
  const ratio = INSETS[style];
  const unit = width * bezel;
  return {
    top: ratio.top * unit,
    right: ratio.right * unit,
    bottom: ratio.bottom * unit,
    left: ratio.left * unit,
  };
}

/** Rect covering the screenshot and its frame. */
export function mockupOuterRect(screenshot: LayoutRect, style: MockupStyle, bezel = 1): LayoutRect {
  const insets = mockupInsets(style, screenshot.width, bezel);
  return {
    x: screenshot.x - insets.left,
    y: screenshot.y - insets.top,
    width: screenshot.width + insets.left + insets.right,
    height: screenshot.height + insets.top + insets.bottom,
  };
}
