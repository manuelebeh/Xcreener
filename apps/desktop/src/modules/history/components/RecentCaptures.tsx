import { useEffect, useState } from 'react';
import { listCaptures, type StoredCapture } from '@/db/captures';
import { isTauriRuntime } from '@/shared/lib/tauri';
import { useOpenCapture } from '../hooks/useOpenCapture';
import { isVideoCapture } from '../utils/format';
import { CaptureThumbnail } from './CaptureThumbnail';

const SHOWN = 4;

/** The last images, one click away from the editor. */
export function RecentCaptures() {
  const [captures, setCaptures] = useState<StoredCapture[]>([]);
  const { openCapture, openingId, error } = useOpenCapture();

  useEffect(() => {
    if (!isTauriRuntime()) {
      return;
    }
    let cancelled = false;
    void listCaptures()
      .then((all) => {
        if (!cancelled) {
          setCaptures(all.filter((item) => !isVideoCapture(item.format)).slice(0, SHOWN));
        }
      })
      .catch((cause) => console.error('[Xcreener] Failed to list recent captures', cause));
    return () => {
      cancelled = true;
    };
  }, []);

  if (captures.length === 0) {
    return null;
  }

  return (
    <section className="space-y-3 text-[13px]">
      <h2 className="font-bold text-foreground">Reopen</h2>
      <div className="grid grid-cols-4 gap-3">
        {captures.map((capture) => (
          <button
            key={capture.id}
            type="button"
            disabled={openingId !== null}
            className="sg-focus-ring min-w-0 rounded-lg text-left text-muted hover:text-foreground"
            onClick={() => void openCapture(capture.id)}
          >
            <CaptureThumbnail capture={capture} />
            <span className="mt-2 block truncate">{capture.filename}</span>
          </button>
        ))}
      </div>
      {error ? (
        <p className="text-destructive" role="alert">
          {error}
        </p>
      ) : null}
    </section>
  );
}
