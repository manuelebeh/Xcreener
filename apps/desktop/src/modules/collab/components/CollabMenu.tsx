import { useCallback, useRef, useState } from 'react';
import { isCloudConfigured } from '@/modules/cloud/config';
import { useCloudAuthStore } from '@/modules/cloud/store';
import { useDismiss } from '@/shared/hooks/useDismiss';
import { useCollabStore } from '../store';
import { CollabBar, CollabSessionBar } from './CollabBar';

/** Editor toolbar entry for collaboration: a popover to start, then the session controls. */
export function CollabMenu() {
  const isAuthenticated = useCloudAuthStore((s) => s.isAuthenticated);
  const documentId = useCollabStore((s) => s.documentId);
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  const close = useCallback(() => setOpen(false), []);
  useDismiss(rootRef, open, close);

  if (!isCloudConfigured() || !isAuthenticated) {
    return null;
  }

  if (documentId) {
    return <CollabSessionBar />;
  }

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        aria-expanded={open}
        aria-haspopup="dialog"
        className="sg-focus-ring flex h-6 items-center rounded-md px-2 text-[13px] font-medium text-foreground transition-colors hover:bg-foreground/[0.08]"
        onClick={() => setOpen((value) => !value)}
        data-testid="collab-menu-button"
      >
        Collaborate
      </button>
      {open ? (
        <div
          role="dialog"
          aria-label="Collaboration"
          className="absolute bottom-full left-0 z-30 mb-2 max-h-[70vh] w-80 overflow-y-auto rounded-lg border border-border bg-surface p-3 shadow-lg"
        >
          <CollabBar />
        </div>
      ) : null}
    </div>
  );
}
