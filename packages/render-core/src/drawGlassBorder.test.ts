import { describe, expect, it, vi } from 'vitest';
import { drawGlassBorder, glassOuterRect, refractionShift } from './drawGlassBorder';

const RECT = { x: 20, y: 20, width: 60, height: 40 };

function solidContext(width: number, height: number, value: number) {
  const putImageData = vi.fn();
  const ctx = {
    getImageData: vi.fn((_x: number, _y: number, w: number, h: number) => ({
      width: w,
      height: h,
      data: new Uint8ClampedArray(w * h * 4).fill(value),
    })),
    putImageData,
  } as unknown as CanvasRenderingContext2D;
  return { ctx, putImageData, width, height };
}

describe('refractionShift', () => {
  it('bends most at the outer edge and not at all at the inner edge', () => {
    expect(refractionShift(0)).toBeGreaterThan(refractionShift(0.5));
    expect(refractionShift(0.5)).toBeGreaterThan(refractionShift(0.95));
    expect(refractionShift(1)).toBeCloseTo(0, 5);
  });

  it('stays finite on a flat top and at the vertical edge', () => {
    expect(Number.isFinite(refractionShift(0))).toBe(true);
    expect(Number.isFinite(refractionShift(-1))).toBe(true);
    expect(Number.isFinite(refractionShift(2))).toBe(true);
  });
});

describe('glassOuterRect', () => {
  it('returns the capture rect when the border is off', () => {
    expect(glassOuterRect(RECT, 8, undefined)).toEqual({ rect: RECT, radius: 8 });
    expect(glassOuterRect(RECT, 8, { enabled: false, thickness: 12 })).toEqual({
      rect: RECT,
      radius: 8,
    });
  });

  it('grows the rect and radius by the thickness', () => {
    expect(glassOuterRect(RECT, 8, { enabled: true, thickness: 10 })).toEqual({
      rect: { x: 10, y: 10, width: 80, height: 60 },
      radius: 18,
    });
  });
});

describe('drawGlassBorder', () => {
  it('does nothing when disabled or when the context cannot read pixels', () => {
    const { ctx, putImageData } = solidContext(100, 80, 120);
    drawGlassBorder(ctx, RECT, 8, undefined, 100, 80, 1);
    drawGlassBorder(ctx, RECT, 8, { enabled: false, thickness: 10 }, 100, 80, 1);
    expect(putImageData).not.toHaveBeenCalled();

    const bare = {} as CanvasRenderingContext2D;
    expect(() =>
      drawGlassBorder(bare, RECT, 8, { enabled: true, thickness: 10 }, 100, 80, 1)
    ).not.toThrow();
  });

  it('only changes pixels in the ring and leaves the capture and the far background alone', () => {
    const { ctx, putImageData } = solidContext(100, 80, 120);
    drawGlassBorder(ctx, RECT, 8, { enabled: true, thickness: 10 }, 100, 80, 1);

    expect(putImageData).toHaveBeenCalledTimes(1);
    const [image, x, y] = putImageData.mock.calls[0] as [ImageData, number, number];
    expect([x, y, image.width, image.height]).toEqual([10, 10, 80, 60]);

    const at = (px: number, py: number) => image.data[((py - y) * image.width + (px - x)) * 4];
    // Deep inside the capture: untouched.
    expect(at(50, 40)).toBe(120);
    // Middle of the top bezel (y between 10 and 20): lightened by the glass.
    expect(at(50, 15)).toBeGreaterThan(120);
    // Bbox corner, outside the rounded outline: untouched.
    expect(at(10, 10)).toBe(120);
  });

  it('scales the pixel region with the pixel ratio', () => {
    const { ctx, putImageData } = solidContext(200, 160, 90);
    drawGlassBorder(ctx, RECT, 8, { enabled: true, thickness: 10 }, 100, 80, 2);

    const [image, x, y] = putImageData.mock.calls[0] as [ImageData, number, number];
    expect([x, y, image.width, image.height]).toEqual([20, 20, 160, 120]);
  });
});
