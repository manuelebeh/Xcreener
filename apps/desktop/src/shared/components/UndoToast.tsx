import { Button } from '@xcreener/ui';
import type { ReactNode } from 'react';

interface UndoToastProps {
  children: ReactNode;
  testId: string;
  onUndo: () => void;
}

export function UndoToast({ children, testId, onUndo }: UndoToastProps) {
  return (
    <div
      className="fixed right-4 bottom-4 z-50 flex max-w-sm items-center gap-3 rounded-lg border border-border bg-surface px-4 py-3 text-[13px] shadow-lg"
      role="status"
      data-testid={testId}
    >
      <p className="min-w-0 flex-1 truncate text-foreground">{children}</p>
      <Button type="button" size="sm" variant="secondary" className="text-[13px]" onClick={onUndo}>
        Undo
      </Button>
    </div>
  );
}
