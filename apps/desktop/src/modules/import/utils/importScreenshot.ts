import { useEditorStore } from '@/modules/editor/store';
import { persistCapture } from '@/modules/history/utils/persistCapture';
import { decodeImageBytesToBitmap } from '@/shared/utils/image';
import { sniffImageMime } from './imageFormats';

async function bitmapToPngBytes(bitmap: ImageBitmap): Promise<Uint8Array<ArrayBuffer>> {
  const canvas = document.createElement('canvas');
  canvas.width = bitmap.width;
  canvas.height = bitmap.height;
  const context = canvas.getContext('2d');
  if (!context) {
    throw new Error('Canvas is not supported');
  }
  context.drawImage(bitmap, 0, 0);

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((value) => {
      if (value) {
        resolve(value);
        return;
      }
      reject(new Error('Failed to encode the imported image'));
    }, 'image/png');
  });
  return new Uint8Array(await blob.arrayBuffer());
}

/**
 * Opens an image file's bytes in the editor and saves it to the library like a capture.
 * Throws a readable error when the bytes are not a supported image.
 */
export async function importScreenshotBytes(bytes: Uint8Array<ArrayBuffer>): Promise<void> {
  const mimeType = sniffImageMime(bytes);
  if (!mimeType) {
    throw new Error('Unsupported image. Use PNG, JPEG, WebP, GIF or BMP.');
  }

  let bitmap: ImageBitmap;
  try {
    bitmap = await decodeImageBytesToBitmap(bytes, mimeType);
  } catch {
    throw new Error('This image could not be read. The file may be damaged.');
  }

  // The library stores PNG; keep the original bytes when they already are.
  const png = mimeType === 'image/png' ? bytes : await bitmapToPngBytes(bitmap);

  useEditorStore.getState().setScreenshot(bitmap);
  persistCapture({ bytes: png, width: bitmap.width, height: bitmap.height });
}
