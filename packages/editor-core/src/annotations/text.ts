import type { TextAnnotation } from './types';

export const TEXT_LINE_HEIGHT = 1.2;

export interface TextBlock {
  lines: string[];
  /** Left edge of the block; `x` is the anchor the alignment refers to. */
  left: number;
  top: number;
  width: number;
  height: number;
}

/** CSS `font` shorthand, shared by the canvas and the inline editor. */
export function textFont(annotation: TextAnnotation): string {
  const style = annotation.italic ? 'italic ' : '';
  return `${style}${annotation.fontWeight ?? 400} ${annotation.fontSize}px ${annotation.fontFamily}`;
}

/** How far the anchor sits from the block's left edge, as a fraction of its width. */
export function textAnchor(align: TextAnnotation['align']): number {
  return align === 'center' ? 0.5 : align === 'right' ? 1 : 0;
}

type Measure = (text: string) => number;

/** The part of a canvas context used here; not every consumer of this package has DOM types. */
interface MeasureContext {
  font: string;
  measureText(text: string): { width: number };
}

type CanvasConstructor = new (
  width: number,
  height: number
) => { getContext(id: '2d'): MeasureContext | null };

let context: MeasureContext | null | undefined;

/** Real glyph widths where a canvas exists, an estimate elsewhere (tests, React Native). */
function measurer(annotation: TextAnnotation): Measure {
  if (context === undefined) {
    const Canvas = (globalThis as { OffscreenCanvas?: CanvasConstructor }).OffscreenCanvas;
    context = Canvas ? new Canvas(1, 1).getContext('2d') : null;
  }
  if (!context) {
    return (text) => text.length * annotation.fontSize * 0.55;
  }
  const ctx = context;
  ctx.font = textFont(annotation);
  return (text) => ctx.measureText(text).width;
}

export function textBlock(annotation: TextAnnotation): TextBlock {
  const lines = annotation.text.split('\n');
  const measure = measurer(annotation);
  const width = Math.max(40, ...lines.map(measure));
  return {
    lines,
    left: annotation.x - width * textAnchor(annotation.align),
    top: annotation.y,
    width,
    height: annotation.fontSize * (lines.length * TEXT_LINE_HEIGHT + 0.2),
  };
}
