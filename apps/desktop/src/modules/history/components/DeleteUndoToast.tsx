import type { StoredCapture } from '@/db/captures';
import { UndoToast } from '@/shared/components/UndoToast';

interface DeleteUndoToastProps {
  capture: StoredCapture | null;
  onUndo: () => void;
}

export function DeleteUndoToast({ capture, onUndo }: DeleteUndoToastProps) {
  if (!capture) {
    return null;
  }

  return (
    <UndoToast testId="history-delete-undo-toast" onUndo={onUndo}>
      Deleted <span className="font-medium">{capture.filename}</span>
    </UndoToast>
  );
}
