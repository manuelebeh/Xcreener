import { clsx } from 'clsx';
import type { StoredCapture } from '@/db/captures';
import { gradientCss } from '@/modules/editor/components/BackgroundOptions';
import { GRADIENT_SWATCHES } from '@/modules/editor/engine/gradients';
import { useLocalFileSrc } from '../hooks/useLocalFileSrc';
import { isVideoCapture } from '../utils/format';

/** A stable color per capture, so the library is easy to scan. Only decoration. */
function backdrop(id: number): string | undefined {
  const preset = GRADIENT_SWATCHES[id % GRADIENT_SWATCHES.length];
  return preset && gradientCss(preset);
}

/** The capture on a colored tile. */
export function CaptureThumbnail({
  capture,
  selected = false,
  fullSize = false,
}: {
  capture: StoredCapture;
  selected?: boolean;
  /** Shows the file itself, which also plays GIFs. */
  fullSize?: boolean;
}) {
  const original = fullSize && capture.format !== 'mp4';
  const src = useLocalFileSrc(
    original ? capture.filepath : capture.thumbnail,
    original ? `image/${capture.format}` : 'image/webp'
  );

  return (
    <span
      style={{ background: backdrop(capture.id) }}
      className={clsx(
        'relative block aspect-[8/5] w-full overflow-hidden rounded-lg',
        selected && 'ring-2 ring-primary ring-offset-2 ring-offset-background'
      )}
    >
      {/* Absolute, so that WebKit gives a height to the preview's max-height. */}
      <span className="absolute inset-4 flex items-center justify-center">
        {src ? (
          <img
            src={src}
            alt=""
            className="max-h-full max-w-full rounded-sm object-contain shadow-[0_4px_16px_rgb(0_0_0/0.25)]"
            loading="lazy"
          />
        ) : (
          <span className="rounded-sm bg-surface px-2 py-1 text-xs text-muted">No preview</span>
        )}
      </span>
      {isVideoCapture(capture.format) ? (
        <span className="absolute bottom-2 left-2 flex h-6 items-center gap-1 rounded-sm bg-black/80 pr-2 pl-2 text-xs font-medium text-white">
          <svg aria-hidden="true" viewBox="0 0 12 12" className="size-3" fill="currentColor">
            <path d="M3.5 2.2v7.6L9.5 6z" />
          </svg>
          {capture.format.toUpperCase()}
        </span>
      ) : null}
    </span>
  );
}
