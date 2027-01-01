import type { DetectionKind } from '@xcreener/redaction-core';
import { create } from 'zustand';
import type { Detection, Mask, RedactionStatus, RedactionStyle } from './types';
import { DEFAULT_REDACTION_STYLE, REDACTION_CATEGORIES } from './types';

interface RedactionState {
  status: RedactionStatus;
  /** Everything the scan found, masked or not: see `splitDetections`. */
  detections: Detection[];
  masks: Mask[];
  /** The bitmap the results are about. */
  source: ImageBitmap | null;
  /** Last capture automatic masking has looked at, so coming back to the editor is not a new one. */
  autoCaptureId: number | null;
  /** Automatic masking of that capture has not finished. */
  autoPending: boolean;
  error: string | null;
  /** Detector kinds that "Mask all" and auto-redaction apply to. */
  enabledKinds: DetectionKind[];
  style: RedactionStyle;
  setStatus: (status: RedactionStatus) => void;
  setDetections: (detections: Detection[]) => void;
  setError: (error: string | null) => void;
  addMasks: (masks: Mask[]) => void;
  setKindsEnabled: (kinds: DetectionKind[], enabled: boolean) => void;
  setStyle: (style: Partial<RedactionStyle>) => void;
  clear: () => void;
}

export const useRedactionStore = create<RedactionState>((set) => ({
  status: 'idle',
  detections: [],
  masks: [],
  source: null,
  autoCaptureId: null,
  autoPending: false,
  error: null,
  enabledKinds: REDACTION_CATEGORIES.flatMap((category) => category.kinds),
  style: DEFAULT_REDACTION_STYLE,
  setStatus: (status) => set({ status }),
  setDetections: (detections) => set({ detections, status: 'ready', error: null }),
  setError: (error) => set({ error, status: 'error' }),
  addMasks: (masks) => set((state) => ({ masks: [...state.masks, ...masks] })),
  setKindsEnabled: (kinds, enabled) =>
    set((state) => ({
      enabledKinds: enabled
        ? [...new Set([...state.enabledKinds, ...kinds])]
        : state.enabledKinds.filter((kind) => !kinds.includes(kind)),
    })),
  setStyle: (style) => set((state) => ({ style: { ...state.style, ...style } })),
  clear: () => set({ status: 'idle', detections: [], masks: [], error: null }),
}));
