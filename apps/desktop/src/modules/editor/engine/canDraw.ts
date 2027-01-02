import type { RenderInput } from '../types';

/**
 * False once a bitmap has been closed (it then reports no width). Replacing a capture or an
 * image background closes the old one at once, while a preview may still be about to draw it.
 */
export function canDraw({ screenshot, background }: RenderInput): boolean {
  const image = background.type === 'image' ? background.source : null;
  return screenshot.width > 0 && (!image || image.width > 0);
}
