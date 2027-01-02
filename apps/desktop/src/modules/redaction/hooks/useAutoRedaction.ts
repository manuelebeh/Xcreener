import { useEffect } from 'react';
import { useEditorStore } from '@/modules/editor/store';
import { useSettingsStore } from '@/modules/settings/store';
import { useRedactionStore } from '../store';
import { useRedactionScan } from './useRedactionScan';

let latestRun = 0;

/**
 * Scans until a result is about the bitmap on screen: Inset or Equal margins can replace it
 * meanwhile. Leaving the capture ends the run; `autoPending` starts another one on return.
 */
export async function maskWhenScanned(
  captureId: number,
  scan: () => Promise<'done' | 'stale'>,
  maskAll: (auto: boolean) => void
): Promise<void> {
  const run = ++latestRun;
  while ((await scan()) === 'stale') {
    if (run !== latestRun || useEditorStore.getState().captureId !== captureId) {
      return;
    }
  }
  maskAll(true);
  useRedactionStore.setState({ autoPending: false });
}

export function useAutoRedaction(): void {
  const autoRedaction = useSettingsStore((s) => s.autoRedaction);
  const screenshot = useEditorStore((s) => s.screenshot);
  // Balance/Inset swap the bitmap without a new capture: masks already follow, so only rescan new captures.
  const captureId = useEditorStore((s) => (s.screenshot ? s.captureId : null));
  const { scan, maskAll } = useRedactionScan();

  useEffect(() => {
    if (screenshot !== useRedactionStore.getState().source) {
      useRedactionStore.getState().clear();
      useRedactionStore.setState({ source: screenshot });
    }
  }, [screenshot]);

  useEffect(() => {
    if (captureId === null || captureId === useRedactionStore.getState().autoCaptureId) {
      return;
    }
    // Recorded even when the option is off: turning it on is about the next captures.
    useRedactionStore.setState({ autoCaptureId: captureId, autoPending: autoRedaction });
    if (autoRedaction) {
      void maskWhenScanned(captureId, scan, maskAll);
    }
  }, [autoRedaction, captureId, maskAll, scan]);
}
