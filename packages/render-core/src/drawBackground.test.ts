import { describe, expect, it, vi } from 'vitest';
import { drawBackground } from './drawBackground';

describe('drawBackground', () => {
  it('paints a custom gradient with its own colors and direction', () => {
    const addColorStop = vi.fn();
    const createLinearGradient = vi.fn(() => ({ addColorStop }));
    const ctx = { createLinearGradient, fillRect: vi.fn() } as unknown as CanvasRenderingContext2D;

    drawBackground(
      ctx,
      {
        type: 'gradient',
        presetId: 'custom',
        custom: { from: '#112233', to: '#445566', angle: 0 },
      },
      300,
      400
    );

    expect(createLinearGradient).toHaveBeenCalledWith(-100, 200, 400, 200);
    expect(addColorStop.mock.calls).toEqual([
      [0, '#112233'],
      [1, '#445566'],
    ]);
  });
});
