import { useEffect, useState } from 'react';
import { listCaptures, type StoredCapture } from '@/db/captures';
import { useEditorStore } from '@/modules/editor';
import { isVideoCapture, readCaptureBytes } from '@/modules/history';
import { isTauriRuntime } from '@/shared/lib/tauri';
import { decodePngBytesToBitmap } from '@/shared/utils/image';

interface PreviewCapture {
  bitmap: ImageBitmap | null;
  /** The stored capture to open before applying a template; null when one is already open. */
  stored: StoredCapture | null;
}

/** The capture open in the editor, or the last one in the library. */
export function usePreviewCapture(): PreviewCapture {
  const screenshot = useEditorStore((s) => s.screenshot);
  const [last, setLast] = useState<PreviewCapture>({ bitmap: null, stored: null });
  const hasScreenshot = screenshot !== null;

  useEffect(() => {
    if (hasScreenshot || !isTauriRuntime()) {
      return;
    }
    let cancelled = false;
    let bitmap: ImageBitmap | null = null;
    void (async () => {
      const stored = (await listCaptures()).find((capture) => !isVideoCapture(capture.format));
      if (!stored || cancelled) {
        return;
      }
      bitmap = await decodePngBytesToBitmap(await readCaptureBytes(stored.filepath));
      if (cancelled) {
        bitmap.close();
      } else {
        setLast({ bitmap, stored });
      }
    })().catch((error) => console.error('[Xcreener] Failed to load the preview capture', error));
    return () => {
      cancelled = true;
      bitmap?.close();
      setLast({ bitmap: null, stored: null });
    };
  }, [hasScreenshot]);

  return screenshot ? { bitmap: screenshot, stored: null } : last;
}
