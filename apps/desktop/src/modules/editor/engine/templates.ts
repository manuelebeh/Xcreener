import { isLightBackground } from '@xcreener/render-core';
import { createTextAnnotation } from '../annotations/create';
import { DEFAULT_TOOL_DEFAULTS, type TextAnnotation } from '../annotations/types';
import type { Alignment, BackgroundPattern, MockupStyle } from '../types';

/** Position and font size as fractions of the canvas, so they hold at any pixel size. */
interface TemplateText {
  slot: 'title' | 'subtitle';
  text: string;
  x: number;
  y: number;
  /** Fraction of the canvas width. */
  size: number;
  weight: number;
  align: 'left' | 'center';
}

/** A ready-made composition: canvas size, background, frame, placement and texts. */
export interface Template {
  id: string;
  name: string;
  presetId: string;
  background: { type: 'gradient'; presetId: string } | { type: 'solid'; color: string };
  pattern: BackgroundPattern;
  mockup: MockupStyle;
  padding: number;
  borderRadius: number;
  /** Screenshot scale; above 1 it runs off the canvas. */
  size: number;
  alignment: Alignment;
  texts: TemplateText[];
}

export const TEMPLATES: Template[] = [
  {
    id: 'invite',
    name: 'App story',
    presetId: 'instagram-story',
    background: { type: 'gradient', presetId: 'candy-grape' },
    pattern: 'circles',
    mockup: 'phone',
    padding: 90,
    borderRadius: 12,
    size: 0.8,
    alignment: { x: 0, y: 1 },
    texts: [
      {
        slot: 'title',
        text: 'Invite your\nfriends',
        x: 0.5,
        y: 0.06,
        size: 0.085,
        weight: 700,
        align: 'center',
      },
      {
        slot: 'subtitle',
        text: 'Share it in one tap',
        x: 0.5,
        y: 0.19,
        size: 0.04,
        weight: 400,
        align: 'center',
      },
    ],
  },
  {
    id: 'showcase',
    name: 'Laptop showcase',
    presetId: 'twitter',
    background: { type: 'solid', color: '#e6deff' },
    pattern: 'dots',
    mockup: 'laptop',
    padding: 40,
    borderRadius: 12,
    size: 0.58,
    alignment: { x: 1, y: 0 },
    texts: [
      {
        slot: 'title',
        text: 'Check out my\nnew wallpaper',
        x: 0.05,
        y: 0.36,
        size: 0.046,
        weight: 700,
        align: 'left',
      },
      {
        slot: 'subtitle',
        text: 'Made this week',
        x: 0.05,
        y: 0.56,
        size: 0.022,
        weight: 400,
        align: 'left',
      },
    ],
  },
  {
    id: 'announce',
    name: 'Announcement',
    presetId: 'ratio-1-1',
    background: { type: 'solid', color: '#f2f2f4' },
    pattern: 'none',
    mockup: 'macos-light',
    padding: 60,
    borderRadius: 14,
    size: 0.8,
    alignment: { x: 0, y: 1 },
    texts: [
      {
        slot: 'title',
        text: 'Introducing\nsomething new',
        x: 0.5,
        y: 0.06,
        size: 0.065,
        weight: 700,
        align: 'center',
      },
    ],
  },
  {
    id: 'code',
    name: 'Code card',
    presetId: 'ratio-4-3',
    background: { type: 'gradient', presetId: 'candy-mesh-sea-glass' },
    pattern: 'waves',
    mockup: 'macos-dark',
    padding: 140,
    borderRadius: 16,
    size: 1,
    alignment: { x: 0, y: 0 },
    texts: [],
  },
  {
    id: 'stack',
    name: 'Stacked page',
    presetId: 'linkedin-portrait',
    background: { type: 'gradient', presetId: 'candy-mesh-blue-hour' },
    pattern: 'none',
    mockup: 'stack-light',
    padding: 90,
    borderRadius: 16,
    size: 1,
    alignment: { x: 0, y: 0 },
    texts: [],
  },
  {
    id: 'post',
    name: 'Social post',
    presetId: 'ratio-1-1',
    background: { type: 'gradient', presetId: 'candy-cotton-candy' },
    pattern: 'grid',
    mockup: 'none',
    padding: 110,
    borderRadius: 24,
    size: 1,
    alignment: { x: 0, y: 0 },
    texts: [],
  },
];

const PLACEHOLDERS = new Set(TEMPLATES.flatMap((template) => template.texts.map((t) => t.text)));

/**
 * The template's texts as ordinary annotations, so they can be moved, restyled or deleted.
 * Words and font typed into the previous template's texts carry over.
 */
export function templateTexts(
  template: Template,
  canvas: { width: number; height: number },
  previous: TextAnnotation[] = []
): TextAnnotation[] {
  const color = isLightBackground(template.background) ? '#14141a' : '#ffffff';

  return template.texts.map((spec) => {
    const before = previous.find((annotation) => annotation.slot === spec.slot);
    const typed = before && !PLACEHOLDERS.has(before.text) ? before.text : null;
    return {
      ...createTextAnnotation(
        DEFAULT_TOOL_DEFAULTS,
        Math.round(spec.x * canvas.width),
        Math.round(spec.y * canvas.height),
        typed ?? spec.text
      ),
      fontFamily: before?.fontFamily ?? DEFAULT_TOOL_DEFAULTS.fontFamily,
      fontSize: Math.round(spec.size * canvas.width),
      fontWeight: spec.weight,
      align: spec.align,
      color,
      backgroundColor: null,
      slot: spec.slot,
    };
  });
}
