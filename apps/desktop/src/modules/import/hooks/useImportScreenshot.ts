import { open } from '@tauri-apps/plugin-dialog';
import { readFile } from '@tauri-apps/plugin-fs';
import { useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useCaptureStore } from '@/modules/capture/store';
import { useTabsStore } from '@/modules/tabs';
import { IMPORT_EXTENSIONS } from '../utils/imageFormats';
import { importScreenshotBytes } from '../utils/importScreenshot';

/** Import actions shared by the button, drag and drop, and paste. Errors use the capture banner. */
export function useImportScreenshot() {
  const navigate = useNavigate();
  const setError = useCaptureStore((s) => s.setError);

  const run = useCallback(
    async (load: () => Promise<Uint8Array<ArrayBuffer>>, name?: string) => {
      try {
        await importScreenshotBytes(await load());
        const opened = useTabsStore.getState().tabs.at(-1);
        if (opened && name) {
          useTabsStore.getState().rename(opened.id, name.replace(/\.\w+$/, ''));
        }
        navigate('/');
      } catch (error) {
        setError(error instanceof Error ? error.message : String(error));
      }
    },
    [navigate, setError]
  );

  const importFromPath = useCallback(
    (path: string) =>
      run(async () => new Uint8Array(await readFile(path)), path.split(/[\\/]/).at(-1)),
    [run]
  );

  const importFromBlob = useCallback(
    (blob: Blob) => run(async () => new Uint8Array(await blob.arrayBuffer())),
    [run]
  );

  const pickAndImport = useCallback(async () => {
    const selected = await open({
      multiple: false,
      filters: [{ name: 'Images', extensions: [...IMPORT_EXTENSIONS] }],
    });
    if (!selected || Array.isArray(selected)) {
      return;
    }
    await importFromPath(selected);
  }, [importFromPath]);

  return { importFromPath, importFromBlob, pickAndImport };
}
