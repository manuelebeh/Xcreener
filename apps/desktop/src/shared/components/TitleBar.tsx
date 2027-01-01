import { getCurrentWindow } from '@tauri-apps/api/window';
import { clsx } from 'clsx';
import { type ReactNode, useEffect, useState } from 'react';
import { isMac, isWindows } from '@/shared/lib/platform';
import { isTauriRuntime } from '@/shared/lib/tauri';

/** macOS draws its three buttons over the bar, except in full screen. */
function useTrafficLights(): boolean {
  const [fullscreen, setFullscreen] = useState(false);
  const native = isMac && isTauriRuntime();

  useEffect(() => {
    if (!native) {
      return;
    }
    const appWindow = getCurrentWindow();
    const update = () =>
      void appWindow
        .isFullscreen()
        .then(setFullscreen)
        .catch((error) => console.error('[Xcreener] Failed to read the window state', error));
    update();
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, [native]);

  return native && !fullscreen;
}

const CONTROLS = [
  { label: 'Minimize', path: 'M1 6h10', run: () => getCurrentWindow().minimize() },
  { label: 'Maximize', path: 'M1.5 1.5h9v9h-9z', run: () => getCurrentWindow().toggleMaximize() },
  { label: 'Close', path: 'm1.5 1.5 9 9M10.5 1.5l-9 9', run: () => getCurrentWindow().close() },
];

/** Windows has no native frame here (see `lib.rs`): same buttons, order and size as the system. */
function WindowControls() {
  if (!isWindows || !isTauriRuntime()) {
    return null;
  }
  return (
    <div className="-mr-4 ml-1 flex self-stretch">
      {CONTROLS.map(({ label, path, run }) => (
        <button
          key={label}
          type="button"
          aria-label={label}
          title={label}
          className={clsx(
            'flex w-[46px] items-center justify-center text-foreground outline-none transition-colors focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-inset',
            label === 'Close' ? 'hover:bg-[#c42b1c] hover:text-white' : 'hover:bg-foreground/[0.08]'
          )}
          onClick={() => {
            run().catch((error) => console.error(`[Xcreener] ${label} failed`, error));
          }}
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 12 12"
            className="size-3"
            fill="none"
            stroke="currentColor"
          >
            <path d={path} />
          </svg>
        </button>
      ))}
    </div>
  );
}

/**
 * The top of the window, in place of the system title bar. Anything in it that is not a control
 * moves the window; give `data-tauri-drag-region="false"` to popovers opened from it.
 */
export function TitleBar({ children }: { children?: ReactNode }) {
  const trafficLights = useTrafficLights();
  return (
    <header
      data-tauri-drag-region="deep"
      className={clsx(
        'flex h-12 shrink-0 items-center gap-3 border-b border-border bg-surface pr-4',
        trafficLights ? 'pl-22' : 'pl-4'
      )}
    >
      <div className="flex min-w-0 flex-1 items-center gap-3">{children}</div>
      <WindowControls />
    </header>
  );
}
