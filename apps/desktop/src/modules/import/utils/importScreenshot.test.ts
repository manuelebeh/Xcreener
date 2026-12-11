import { beforeEach, describe, expect, it, vi } from 'vitest';

const persistCapture = vi.fn();
const setScreenshot = vi.fn();
const decodeImageBytesToBitmap = vi.fn();

vi.mock('@/modules/history/utils/persistCapture', () => ({ persistCapture }));
vi.mock('@/modules/editor/store', () => ({
  useEditorStore: { getState: () => ({ setScreenshot }) },
}));
vi.mock('@/shared/utils/image', () => ({ decodeImageBytesToBitmap }));

const { importScreenshotBytes } = await import('./importScreenshot');

const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3]);

describe('importScreenshotBytes', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('opens a PNG in the editor and saves the original bytes to the library', async () => {
    const bitmap = { width: 320, height: 200 } as ImageBitmap;
    decodeImageBytesToBitmap.mockResolvedValue(bitmap);

    await importScreenshotBytes(PNG);

    expect(decodeImageBytesToBitmap).toHaveBeenCalledWith(PNG, 'image/png');
    expect(setScreenshot).toHaveBeenCalledWith(bitmap);
    expect(persistCapture).toHaveBeenCalledWith({ bytes: PNG, width: 320, height: 200 });
  });

  it('rejects unsupported files without touching the editor', async () => {
    await expect(importScreenshotBytes(new Uint8Array([1, 2, 3, 4]))).rejects.toThrow(
      'Unsupported image'
    );
    expect(setScreenshot).not.toHaveBeenCalled();
    expect(persistCapture).not.toHaveBeenCalled();
  });

  it('reports a damaged image', async () => {
    decodeImageBytesToBitmap.mockRejectedValue(new Error('decode'));

    await expect(importScreenshotBytes(PNG)).rejects.toThrow('could not be read');
    expect(setScreenshot).not.toHaveBeenCalled();
  });
});
