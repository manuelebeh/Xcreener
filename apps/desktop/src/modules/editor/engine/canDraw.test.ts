import { expect, it } from 'vitest';
import type { RenderInput } from '../types';
import { canDraw } from './canDraw';

const bitmap = (width: number) => ({ width, height: width }) as ImageBitmap;
const input = (screenshot: ImageBitmap, source?: ImageBitmap) =>
  ({
    screenshot,
    background: source ? { type: 'image', source } : { type: 'solid', color: '#ffffff' },
  }) as RenderInput;

it('refuses a capture or an image background that was closed', () => {
  expect(canDraw(input(bitmap(10)))).toBe(true);
  expect(canDraw(input(bitmap(0)))).toBe(false);
  expect(canDraw(input(bitmap(10), bitmap(10)))).toBe(true);
  expect(canDraw(input(bitmap(10), bitmap(0)))).toBe(false);
});
