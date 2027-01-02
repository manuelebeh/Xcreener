import { clsx } from 'clsx';
import { useEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useTabLock, useTabsStore } from '@/modules/tabs';
import { Icon } from '@/shared/components/Icon';
import { UndoToast } from '@/shared/components/UndoToast';

/** The open captures, then a button to open another. */
export function CaptureTabs() {
  const tabs = useTabsStore((s) => s.tabs);
  const activeId = useTabsStore((s) => s.activeId);
  const closed = useTabsStore((s) => s.closed);
  const activate = useTabsStore((s) => s.activate);
  const close = useTabsStore((s) => s.close);
  const undoClose = useTabsStore((s) => s.undoClose);
  const lock = useTabLock();
  const inEditor = useLocation().pathname === '/';
  const navigate = useNavigate();
  const activeRef = useRef<HTMLLIElement>(null);
  const count = tabs.length;

  // biome-ignore lint/correctness/useExhaustiveDependencies: a new or chosen tab may be out of view.
  useEffect(() => {
    activeRef.current?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }, [activeId, count]);

  const lockHint =
    lock === 'live'
      ? 'Stop the live session to change capture'
      : 'Wait for the current export or upload';

  const show = (id: number | null) => {
    activate(id);
    navigate('/');
  };

  return (
    <>
      <nav aria-label="Open captures" className="flex min-w-0 items-center gap-1">
        <ul className="flex min-w-0 items-center gap-1 overflow-x-auto [scrollbar-width:none]">
          {tabs.map(({ id, name }) => {
            const open = id === activeId;
            const shown = open && inEditor;
            const locked = lock !== null && !open;
            return (
              <li
                key={id}
                ref={open ? activeRef : undefined}
                className={clsx(
                  'group relative flex h-8 max-w-44 min-w-24 shrink items-center rounded-md transition-colors',
                  shown ? 'bg-fill text-foreground' : 'text-muted hover:bg-foreground/[0.05]'
                )}
                onAuxClick={(event) => {
                  if (event.button === 1) {
                    close(id);
                  }
                }}
              >
                <button
                  type="button"
                  aria-current={shown ? 'page' : undefined}
                  disabled={locked}
                  title={locked ? lockHint : name}
                  className={clsx(
                    'sg-focus-ring flex h-8 min-w-0 flex-1 items-center gap-2 rounded-md pl-3 text-left text-[13px] font-medium enabled:hover:text-foreground disabled:opacity-50',
                    shown ? 'pr-8' : 'pr-3'
                  )}
                  onClick={() => show(id)}
                >
                  <Icon name="photo" />
                  <span className="truncate">{name}</span>
                </button>
                <button
                  type="button"
                  aria-label={`Close ${name}`}
                  disabled={lock !== null && open}
                  title={lock !== null && open ? lockHint : 'Close'}
                  className={clsx(
                    'sg-focus-ring absolute right-1 flex size-6 items-center justify-center rounded-sm bg-fill hover:bg-stage hover:text-foreground focus-visible:opacity-100 disabled:hidden',
                    shown ? '' : 'opacity-0 group-hover:opacity-100'
                  )}
                  onClick={() => close(id)}
                >
                  <Icon name="close" className="size-3.5" />
                </button>
              </li>
            );
          })}
        </ul>
        <button
          type="button"
          aria-label="Open a capture"
          aria-current={inEditor && activeId === null ? 'page' : undefined}
          disabled={lock !== null}
          title={lock ? lockHint : 'Open a capture'}
          className={clsx(
            'sg-focus-ring flex size-8 shrink-0 items-center justify-center rounded-md transition-colors disabled:opacity-50',
            inEditor && activeId === null
              ? 'bg-fill text-foreground'
              : 'text-muted hover:bg-foreground/[0.05] hover:text-foreground'
          )}
          onClick={() => show(null)}
        >
          <Icon name="plus" />
        </button>
      </nav>

      {closed ? (
        <UndoToast
          testId="tab-close-undo-toast"
          onUndo={() => {
            undoClose();
            navigate('/');
          }}
        >
          Closed <span className="font-medium">{closed.tab.name}</span>
        </UndoToast>
      ) : null}
    </>
  );
}
