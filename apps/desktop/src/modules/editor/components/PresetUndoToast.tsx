import { UndoToast } from '@/shared/components/UndoToast';
import type { FramePreset } from '../types';

interface PresetUndoToastProps {
  preset: FramePreset | null;
  onUndo: () => void;
}

export function PresetUndoToast({ preset, onUndo }: PresetUndoToastProps) {
  if (!preset) {
    return null;
  }

  return (
    <UndoToast testId="preset-delete-undo-toast" onUndo={onUndo}>
      Deleted <span className="font-medium">{preset.name}</span>
    </UndoToast>
  );
}
