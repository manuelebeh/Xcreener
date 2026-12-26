import { getCurrentWebview } from '@tauri-apps/api/webview';
import { useEffect } from 'react';
import { isTauriRuntime } from '@/shared/lib/tauri';
import { isImportablePath } from '../utils/imageFormats';
import { useImportScreenshot } from './useImportScreenshot';

function isEditableTarget(target: EventTarget | null): boolean {
  return (
    target instanceof HTMLElement &&
    (target.isContentEditable || target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')
  );
}

/** Imports an image dropped on the window or pasted from the clipboard (Ctrl/Cmd+V). */
export function useImportListeners() {
  const { importFromPath, importFromBlob } = useImportScreenshot();

  useEffect(() => {
    let cancelled = false;
    let unlisten: (() => void) | undefined;

    if (isTauriRuntime()) {
      // Tauri handles file drops itself, so the DOM never receives a `drop` event.
      void getCurrentWebview()
        .onDragDropEvent((event) => {
          if (event.payload.type !== 'drop') {
            return;
          }
          const path = event.payload.paths.find(isImportablePath);
          if (path) {
            void importFromPath(path);
          }
        })
        .then((fn) => {
          if (cancelled) {
            fn();
            return;
          }
          unlisten = fn;
        })
        .catch(() => undefined);
    }

    const onPaste = (event: ClipboardEvent) => {
      if (isEditableTarget(event.target)) {
        return;
      }
      const file = Array.from(event.clipboardData?.files ?? []).find((item) =>
        item.type.startsWith('image/')
      );
      if (file) {
        event.preventDefault();
        void importFromBlob(file);
      }
    };
    document.addEventListener('paste', onPaste);

    return () => {
      cancelled = true;
      unlisten?.();
      document.removeEventListener('paste', onPaste);
    };
  }, [importFromPath, importFromBlob]);
}
