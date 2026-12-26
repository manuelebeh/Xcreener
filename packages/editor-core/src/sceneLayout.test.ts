import { describe, expect, it } from 'vitest';
import { textBlock } from './annotations/text';
import type { TextAnnotation } from './annotations/types';
import { computeLayout, zoomTransformAtPointer } from './computeLayout';
import { mockupOuterRect } from './mockup';
import {
  DEFAULT_BACKGROUND,
  DEFAULT_SHADOW,
  DEFAULT_TRANSFORM,
  type FramePreset,
  type RenderInput,
} from './types';

const FRAME: FramePreset = {
  id: 'square',
  name: '1:1',
  category: 'standard',
  width: 1000,
  height: 1000,
  aspectRatio: '1:1',
};

function input(overrides: Partial<RenderInput> = {}): RenderInput {
  return {
    screenshot: { width: 1000, height: 500 },
    background: DEFAULT_BACKGROUND,
    padding: 100,
    borderRadius: 0,
    shadow: DEFAULT_SHADOW,
    frame: null,
    transform: DEFAULT_TRANSFORM,
    annotations: [],
    selectedAnnotationId: null,
    ...overrides,
  };
}

describe('computeLayout with a scene', () => {
  it('grows a free canvas to hold the device around the capture', () => {
    const layout = computeLayout(input({ mockup: { style: 'phone', url: '' } }));
    const outer = mockupOuterRect(layout.screenshot, 'phone');

    expect(layout.canvasWidth).toBe(1290);
    expect(outer.x).toBeCloseTo(100);
    expect(outer.y).toBeCloseTo(100);
    expect(outer.width).toBeCloseTo(1090);
  });

  it('keeps the whole device inside the padding of a fixed canvas', () => {
    const layout = computeLayout(input({ frame: FRAME, mockup: { style: 'laptop', url: '' } }));
    const outer = mockupOuterRect(layout.screenshot, 'laptop');

    expect(outer.width).toBeCloseTo(800);
    expect(outer.x).toBeCloseTo(100);
  });

  it('puts the capture flush against the chosen edge', () => {
    const layout = computeLayout(input({ frame: FRAME, alignment: { x: 0, y: 1 } }));

    expect(layout.screenshot.y + layout.screenshot.height).toBeCloseTo(1000);
    expect(layout.screenshot.x).toBeCloseTo(100);
  });

  it('thickens the frame with the bezel setting', () => {
    const layout = computeLayout(input({ mockup: { style: 'phone', url: '', bezel: 2 } }));
    const outer = mockupOuterRect(layout.screenshot, 'phone', 2);

    expect(layout.canvasWidth).toBe(1380);
    expect(outer.width).toBeCloseTo(1180);
  });

  it('keeps the point under the pointer still while zooming an edge-aligned capture', () => {
    const base = input({ frame: FRAME, alignment: { x: -1, y: -1 } });
    const layout = computeLayout(base);
    const pointer = { x: 400, y: 200 };
    const next = computeLayout({ ...base, transform: { ...base.transform, scale: 1.5 } });
    const transform = zoomTransformAtPointer(
      layout,
      base.transform,
      pointer.x,
      pointer.y,
      1.5,
      next
    );
    const zoomed = computeLayout({ ...base, transform }).screenshot;

    const before = (pointer.x - layout.screenshot.x) / layout.screenshot.width;
    expect((pointer.x - zoomed.x) / zoomed.width).toBeCloseTo(before);
  });
});

describe('textBlock', () => {
  const text: TextAnnotation = {
    type: 'text',
    id: 't',
    x: 500,
    y: 10,
    text: 'Hi\nthere you',
    fontFamily: 'sans-serif',
    fontSize: 100,
    color: '#000000',
    backgroundColor: null,
  };

  it('grows with its lines and keeps the anchor the alignment refers to', () => {
    const left = textBlock(text);
    const centered = textBlock({ ...text, align: 'center' });

    expect(left.height).toBeCloseTo(260);
    expect(left.left).toBe(500);
    expect(centered.left).toBeCloseTo(500 - centered.width / 2);
  });
});
