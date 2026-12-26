import { mockupInsets } from './mockup';
import type {
  ComputedLayout,
  RenderInput,
  ScreenshotDimensions,
  ScreenshotTransform,
} from './types';

export function zoomTransformAtPointer(
  layout: ComputedLayout,
  transform: ScreenshotTransform,
  pointerX: number,
  pointerY: number,
  nextScale: number,
  /** Layout at `nextScale` with the same offsets. Needed for framed or edge-aligned captures. */
  nextLayout?: ComputedLayout
): ScreenshotTransform {
  const { content } = layout;
  const centerX = content.x + content.width / 2;
  const centerY = content.y + content.height / 2;
  const current = layout.screenshot;

  if (current.width <= 0 || current.height <= 0 || transform.scale <= 0) {
    return { ...transform, scale: nextScale };
  }

  const baseWidth = current.width / transform.scale;
  const baseHeight = current.height / transform.scale;
  const nextWidth = baseWidth * nextScale;
  const nextHeight = baseHeight * nextScale;

  const focusX = Math.min(1, Math.max(0, (pointerX - current.x) / current.width));
  const focusY = Math.min(1, Math.max(0, (pointerY - current.y) / current.height));

  if (nextLayout) {
    const next = nextLayout.screenshot;
    return {
      scale: nextScale,
      offsetX: transform.offsetX + pointerX - focusX * next.width - next.x,
      offsetY: transform.offsetY + pointerY - focusY * next.height - next.y,
    };
  }

  return {
    scale: nextScale,
    offsetX: pointerX - focusX * nextWidth + nextWidth / 2 - centerX,
    offsetY: pointerY - focusY * nextHeight + nextHeight / 2 - centerY,
  };
}

const MIN_PADDING = 24;
const MAX_PADDING = 120;
const PADDING_RATIO = 0.12;

export function autoPadding(screenshot: ScreenshotDimensions): number {
  const largestSide = Math.max(screenshot.width, screenshot.height);
  return Math.round(Math.min(MAX_PADDING, Math.max(MIN_PADDING, largestSide * PADDING_RATIO)));
}

const FRAME_PADDING_RATIO = 0.1;
const FRAME_MIN_PADDING = 32;
const FRAME_MAX_PADDING = 160;

export function autoFramePadding(frame: { width: number; height: number }): number {
  const largestSide = Math.max(frame.width, frame.height);
  return Math.round(
    Math.min(FRAME_MAX_PADDING, Math.max(FRAME_MIN_PADDING, largestSide * FRAME_PADDING_RATIO))
  );
}

/** Position of the framed capture on one axis: flush with an edge, or centered. */
function alignAxis(
  align: -1 | 0 | 1,
  areaStart: number,
  areaSize: number,
  padding: number,
  size: number
): number {
  if (align === -1) {
    return areaStart;
  }
  if (align === 1) {
    return areaStart + areaSize - size;
  }
  return areaStart + padding + (areaSize - padding * 2 - size) / 2;
}

export function computeLayout(input: RenderInput): ComputedLayout {
  const { screenshot, padding, frame, transform } = input;
  const frameMode = frame !== null && frame.aspectRatio !== 'free';
  const style = input.mockup?.style ?? 'none';
  const align = input.alignment ?? { x: 0, y: 0 };

  // The frame's size for a screenshot at scale 1.
  const insets = mockupInsets(style, screenshot.width, input.mockup?.bezel);
  const naturalWidth = screenshot.width + insets.left + insets.right;
  const naturalHeight = screenshot.height + insets.top + insets.bottom;

  const canvasWidth = frameMode && frame ? frame.width : Math.round(naturalWidth + padding * 2);
  const canvasHeight = frameMode && frame ? frame.height : Math.round(naturalHeight + padding * 2);

  const content = {
    x: padding,
    y: padding,
    width: Math.max(0, canvasWidth - padding * 2),
    height: Math.max(0, canvasHeight - padding * 2),
  };

  const fit = frameMode
    ? Math.min(content.width / naturalWidth, content.height / naturalHeight)
    : 1;
  const scale = fit * transform.scale;
  const width = screenshot.width * scale;
  const height = screenshot.height * scale;
  const x = alignAxis(align.x, 0, canvasWidth, padding, naturalWidth * scale);
  const y = alignAxis(align.y, 0, canvasHeight, padding, naturalHeight * scale);

  return {
    canvasWidth,
    canvasHeight,
    content,
    screenshot: {
      x: x + insets.left * scale + transform.offsetX,
      y: y + insets.top * scale + transform.offsetY,
      width,
      height,
    },
  };
}
