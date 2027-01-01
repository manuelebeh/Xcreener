import { useCallback, useRef, useState } from 'react';
import type { Rect } from '@/shared/types/ipc';

interface RegionSelectorProps {
  disabled?: boolean;
  selection: Rect | null;
  onSelectionChange: (selection: Rect | null) => void;
}

function normalizeRect(startX: number, startY: number, endX: number, endY: number): Rect {
  const x = Math.min(startX, endX);
  const y = Math.min(startY, endY);
  const width = Math.abs(endX - startX);
  const height = Math.abs(endY - startY);

  return { x, y, width, height };
}

const CORNERS = [
  '-top-[3px] -left-[3px] border-t-[3px] border-l-[3px]',
  '-top-[3px] -right-[3px] border-t-[3px] border-r-[3px]',
  '-bottom-[3px] -left-[3px] border-b-[3px] border-l-[3px]',
  '-right-[3px] -bottom-[3px] border-r-[3px] border-b-[3px]',
];

function RegionSelectionOverlay({ rect }: { rect: Rect }) {
  return (
    <>
      <div
        className="pointer-events-none absolute shadow-[0_0_0_1px_rgb(255_255_255/0.9),0_0_0_9999px_rgb(0_0_0/0.35)]"
        style={{
          left: rect.x,
          top: rect.y,
          width: rect.width,
          height: rect.height,
        }}
      >
        {CORNERS.map((corner) => (
          <span
            key={corner}
            className={`absolute size-5 max-h-1/2 max-w-1/2 border-white ${corner}`}
          />
        ))}
      </div>
      <div
        data-testid="region-selection-size"
        className="pointer-events-none absolute rounded-md bg-neutral-950 px-2 py-1 text-xs font-medium text-white tabular-nums"
        style={{
          left: rect.x,
          top: Math.max(0, rect.y - 32),
        }}
      >
        {Math.round(rect.width)} × {Math.round(rect.height)}
      </div>
    </>
  );
}

export function RegionSelector({
  disabled = false,
  selection,
  onSelectionChange,
}: RegionSelectorProps) {
  const [draft, setDraft] = useState<Rect | null>(null);
  const originRef = useRef<{ x: number; y: number } | null>(null);

  const handlePointerDown = useCallback(
    (event: React.PointerEvent<HTMLDivElement>) => {
      if (disabled) {
        return;
      }

      onSelectionChange(null);
      originRef.current = { x: event.clientX, y: event.clientY };
      setDraft({ x: event.clientX, y: event.clientY, width: 0, height: 0 });
      event.currentTarget.setPointerCapture(event.pointerId);
    },
    [disabled, onSelectionChange]
  );

  const handlePointerMove = useCallback((event: React.PointerEvent<HTMLDivElement>) => {
    const origin = originRef.current;
    if (!origin) {
      return;
    }

    setDraft(normalizeRect(origin.x, origin.y, event.clientX, event.clientY));
  }, []);

  const handlePointerUp = useCallback(
    (event: React.PointerEvent<HTMLDivElement>) => {
      const origin = originRef.current;
      if (!origin) {
        return;
      }

      const nextSelection = normalizeRect(origin.x, origin.y, event.clientX, event.clientY);
      originRef.current = null;
      setDraft(null);

      if (nextSelection.width >= 4 && nextSelection.height >= 4) {
        onSelectionChange(nextSelection);
      }
    },
    [onSelectionChange]
  );

  const visibleRect = draft ?? selection;

  return (
    <div
      data-testid="region-selector"
      className={`absolute inset-0 overflow-hidden ${disabled ? 'pointer-events-none' : 'cursor-crosshair'}`}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
    >
      {visibleRect && visibleRect.width > 0 && visibleRect.height > 0 ? (
        <RegionSelectionOverlay rect={visibleRect} />
      ) : null}
    </div>
  );
}
