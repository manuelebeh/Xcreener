import type { DetectionKind } from '@xcreener/redaction-core';
import { useCallback } from 'react';
import { captureRedactionTriggered } from '@/integrations/posthog/events';
import { useEditorStore } from '@/modules/editor/store';
import { detectSensitiveData } from '@/tauri/commands';
import { useRedactionStore } from '../store';
import { keepIds, maskDetections, openDetections } from '../utils/masks';
import { screenshotToPngBytes } from '../utils/screenshotToPngBytes';

function toDetectionKind(kind: string): DetectionKind {
  switch (kind) {
    case 'email':
    case 'phone':
    case 'card':
    case 'api_key':
    case 'url':
    case 'password':
      return kind;
    default:
      return 'url';
  }
}

function createDetectionId(): string {
  return crypto.randomUUID();
}

let latestScan = 0;

export function useRedactionScan() {
  /** 'stale' when the bitmap was replaced meanwhile, or when a newer scan took over. */
  const scan = useCallback(async (): Promise<'done' | 'stale'> => {
    const screenshot = useEditorStore.getState().screenshot;
    if (!screenshot) {
      return 'done';
    }

    const { setStatus, setDetections, setError } = useRedactionStore.getState();
    const run = ++latestScan;
    const isStale = () => run !== latestScan || useEditorStore.getState().screenshot !== screenshot;
    setStatus('scanning');

    try {
      const bytes = await screenshotToPngBytes(screenshot);
      const regions = await detectSensitiveData(bytes);
      if (isStale()) {
        return 'stale';
      }
      const detections = regions.map((region) => ({
        ...region,
        kind: toDetectionKind(region.kind),
        id: createDetectionId(),
      }));
      setDetections(keepIds(detections, useRedactionStore.getState().detections));
    } catch (error) {
      if (isStale()) {
        return 'stale';
      }
      const message = error instanceof Error ? error.message : String(error);
      setError(message);
    }
    return 'done';
  }, []);

  const maskAll = useCallback((auto = false) => {
    const { enabledKinds } = useRedactionStore.getState();
    const detections = openDetections().filter((detection) =>
      enabledKinds.includes(detection.kind)
    );
    if (detections.length === 0) {
      return;
    }

    maskDetections(detections);

    captureRedactionTriggered({
      auto_or_manual: auto ? 'auto' : 'manual',
      types_detected: [...new Set(detections.map((detection) => detection.kind))],
      count: detections.length,
    });
  }, []);

  const maskOne = useCallback((id: string) => {
    const detection = openDetections().find((item) => item.id === id);
    if (!detection) {
      return;
    }

    maskDetections([detection]);

    captureRedactionTriggered({
      auto_or_manual: 'manual',
      types_detected: [detection.kind],
      count: 1,
    });
  }, []);

  return { scan, maskAll, maskOne };
}
