import { clsx } from 'clsx';
import { useCaptureStore } from '@/modules/capture';
import { useSettingsStore } from '@/modules/settings/store';
import { isMac } from '@/shared/lib/platform';
import { formatShortcut } from '@/shared/lib/shortcut';
import { isTauriRuntime } from '@/shared/lib/tauri';
import { startCapture } from '@/tauri/commands';

/** Opens the capture overlay, like the global shortcut. Desktop app only. */
export function NewCaptureButton({ className = 'h-8 px-3' }: { className?: string }) {
  const shortcut = useSettingsStore((s) => s.captureShortcut);
  const setError = useCaptureStore((s) => s.setError);

  if (!isTauriRuntime()) {
    return null;
  }

  return (
    <button
      type="button"
      data-testid="new-capture"
      className={clsx(
        'sg-focus-ring flex items-center gap-2 rounded-md bg-foreground text-[13px] font-medium whitespace-nowrap text-background transition-opacity hover:opacity-90',
        className
      )}
      onClick={() => {
        startCapture().catch((error) =>
          setError(error instanceof Error ? error.message : String(error))
        );
      }}
    >
      New capture
      <span className="hidden font-normal opacity-70 lg:inline">
        {formatShortcut(shortcut, isMac)}
      </span>
    </button>
  );
}
