import { describe, expect, it } from 'vitest';
import { isImportablePath, sniffImageMime } from './imageFormats';

describe('isImportablePath', () => {
  it('accepts supported image extensions in any case', () => {
    expect(isImportablePath(String.raw`C:\Users\me\shot.PNG`)).toBe(true);
    expect(isImportablePath('/tmp/photo.jpeg')).toBe(true);
    expect(isImportablePath('a.webp')).toBe(true);
  });

  it('rejects other files', () => {
    expect(isImportablePath('notes.txt')).toBe(false);
    expect(isImportablePath('video.mp4')).toBe(false);
    expect(isImportablePath('noextension')).toBe(false);
  });
});

describe('sniffImageMime', () => {
  const pad = (bytes: number[]) => new Uint8Array([...bytes, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]);

  it('recognizes the supported formats from their signature', () => {
    expect(sniffImageMime(pad([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))).toBe('image/png');
    expect(sniffImageMime(pad([0xff, 0xd8, 0xff, 0xe0]))).toBe('image/jpeg');
    expect(sniffImageMime(pad([0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50]))).toBe(
      'image/webp'
    );
    expect(sniffImageMime(pad([0x47, 0x49, 0x46, 0x38, 0x39, 0x61]))).toBe('image/gif');
    expect(sniffImageMime(pad([0x42, 0x4d]))).toBe('image/bmp');
  });

  it('returns null for anything else, including a RIFF file that is not WebP', () => {
    expect(sniffImageMime(new Uint8Array([1, 2, 3]))).toBeNull();
    expect(
      sniffImageMime(pad([0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x41, 0x56, 0x45]))
    ).toBeNull();
    expect(sniffImageMime(new Uint8Array())).toBeNull();
  });
});
