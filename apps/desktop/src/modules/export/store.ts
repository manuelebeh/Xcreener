import type { ShareExpiry } from '@xcreener/cloud-core';
import { create } from 'zustand';
import type { ExportFormat } from './utils/formats';

interface ExportState {
  format: ExportFormat;
  quality: number;
  shareExpiry: ShareExpiry;
  isExporting: boolean;
  lastMessage: string | null;
  /** Editor captures shared or sent from here. */
  sharedCaptureIds: number[];
  /** Last link made for each of them, to revoke it. */
  shareTokens: Record<number, string | undefined>;
  markShared: (captureId: number) => void;
  setShareToken: (captureId: number, token: string | undefined) => void;
  setFormat: (format: ExportFormat) => void;
  setQuality: (quality: number) => void;
  setShareExpiry: (shareExpiry: ShareExpiry) => void;
  setIsExporting: (isExporting: boolean) => void;
  setLastMessage: (message: string | null) => void;
}

export const useExportStore = create<ExportState>((set) => ({
  format: 'png',
  quality: 90,
  shareExpiry: '24h',
  isExporting: false,
  lastMessage: null,
  sharedCaptureIds: [],
  shareTokens: {},
  setShareToken: (captureId, token) =>
    set((state) => ({ shareTokens: { ...state.shareTokens, [captureId]: token } })),
  markShared: (captureId) =>
    set((state) => ({ sharedCaptureIds: [...state.sharedCaptureIds, captureId] })),
  setFormat: (format) => set({ format }),
  setQuality: (quality) => set({ quality }),
  setShareExpiry: (shareExpiry) => set({ shareExpiry }),
  setIsExporting: (isExporting) => set({ isExporting }),
  setLastMessage: (lastMessage) => set({ lastMessage }),
}));
