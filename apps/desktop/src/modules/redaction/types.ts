import type { DetectionKind, SensitiveRegion } from '@xcreener/redaction-core';
import type { BlurMode } from '@/modules/editor/annotations/types';

export type RedactionStatus = 'idle' | 'scanning' | 'ready' | 'error';

export interface Detection extends SensitiveRegion {
  id: string;
}

/** Ties a detection to a blur annotation made for it. The annotation may be gone since. */
export interface Mask {
  annotationId: string;
  detectionId: string;
}

export const DETECTION_KIND_COLORS: Record<DetectionKind, string> = {
  email: 'rgba(59, 130, 246, 0.35)',
  phone: 'rgba(16, 185, 129, 0.35)',
  card: 'rgba(245, 158, 11, 0.35)',
  api_key: 'rgba(239, 68, 68, 0.35)',
  url: 'rgba(168, 85, 247, 0.35)',
  password: 'rgba(244, 63, 94, 0.35)',
};

export function detectionColor(kind: DetectionKind | string): string {
  return DETECTION_KIND_COLORS[kind as DetectionKind] ?? 'rgba(148, 163, 184, 0.35)';
}

export interface RedactionStyle {
  mode: BlurMode;
  /** Fill color of the `solid` mode. */
  color: string;
}

/** What the user picks in the panel: several detector kinds share one toggle. */
export const REDACTION_CATEGORIES: { id: string; label: string; kinds: DetectionKind[] }[] = [
  { id: 'email', label: 'Email addresses', kinds: ['email'] },
  { id: 'phone', label: 'Phone numbers', kinds: ['phone'] },
  { id: 'card', label: 'Credit cards', kinds: ['card'] },
  { id: 'secret', label: 'API keys & passwords', kinds: ['api_key', 'password'] },
  { id: 'url', label: 'URLs', kinds: ['url'] },
];

export const DEFAULT_REDACTION_STYLE: RedactionStyle = { mode: 'gaussian', color: '#000000' };
