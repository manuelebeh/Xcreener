import { PortalContainerProvider } from '@xcreener/ui';
import { type ReactNode, useEffect, useState } from 'react';

interface PickerDialogProps {
  label: string;
  /** Current choice, shown on the row. */
  value: string;
  testId?: string;
  /** Call `close` to dismiss once a choice is made. */
  children: (close: () => void) => ReactNode;
}

/**
 * An inspector row that opens its options in a popup, for lists too long to sit in the panel.
 * The popup opens beside the inspector so the preview stays visible.
 */
export function PickerDialog({ label, value, testId, children }: PickerDialogProps) {
  const [open, setOpen] = useState(false);
  const [dialog, setDialog] = useState<HTMLDialogElement | null>(null);
  const close = () => setOpen(false);

  useEffect(() => {
    dialog?.showModal();
  }, [dialog]);

  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        data-testid={testId}
        className="sg-focus-ring flex h-10 w-full items-center gap-2 rounded-md bg-fill px-3 text-[13px] text-foreground transition-colors hover:bg-foreground/[0.12]"
        onClick={() => setOpen(true)}
      >
        <span className="font-bold">{label}</span>
        <span className="ml-auto truncate text-muted">{value}</span>
        <span aria-hidden="true" className="text-muted">
          ›
        </span>
      </button>

      {open ? (
        // biome-ignore lint/a11y/useKeyWithClickEvents: Escape already closes a modal dialog.
        <dialog
          ref={setDialog}
          aria-label={label}
          className="m-auto mr-[22rem] max-h-[80vh] w-[min(34rem,calc(100vw-24rem))] flex-col rounded-lg border border-border bg-surface p-0 text-foreground shadow-2xl backdrop:bg-black/10 open:flex"
          onClose={close}
          onClick={(event) => {
            // A click on the dialog element itself is a click on the backdrop.
            if (event.target === event.currentTarget) {
              close();
            }
          }}
        >
          <div className="flex shrink-0 items-center justify-between gap-2 border-b border-border px-4 py-2">
            <h2 className="text-sm font-bold">{label}</h2>
            <button
              type="button"
              aria-label="Close"
              className="sg-focus-ring size-6 rounded-md text-muted hover:bg-foreground/[0.06] hover:text-foreground"
              onClick={close}
            >
              ✕
            </button>
          </div>
          <div className="min-h-0 overflow-y-auto p-4">
            <PortalContainerProvider value={dialog}>{children(close)}</PortalContainerProvider>
          </div>
        </dialog>
      ) : null}
    </>
  );
}
