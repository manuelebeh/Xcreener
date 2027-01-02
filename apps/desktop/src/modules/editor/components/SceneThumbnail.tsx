import { useEffect, useRef } from 'react';
import { canDraw } from '../engine/canDraw';
import { computeLayout } from '../engine/computeLayout';
import { renderFrame } from '../engine/renderFrame';
import type { RenderInput } from '../types';

/** Longest side of the thumbnail's backing store, in device pixels. */
const SIZE = 320;

/** Small live render of a choice, drawn by the same code as the export. */
export function SceneThumbnail({ input }: { input: RenderInput }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const context = canvas?.getContext('2d');
    if (!canvas || !context || !canDraw(input)) {
      return;
    }
    const layout = computeLayout(input);
    const ratio = SIZE / Math.max(layout.canvasWidth, layout.canvasHeight);
    canvas.width = Math.round(layout.canvasWidth * ratio);
    canvas.height = Math.round(layout.canvasHeight * ratio);
    renderFrame(context, input, ratio, canvas);
  }, [input]);

  return <canvas ref={ref} className="max-h-full max-w-full rounded-sm" />;
}

interface ThumbnailChoiceProps {
  label: string;
  selected: boolean;
  input: RenderInput;
  onClick: () => void;
}

export function ThumbnailChoice({ label, selected, input, onClick }: ThumbnailChoiceProps) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={selected}
      className="sg-focus-ring group flex min-w-0 flex-col items-center gap-2 rounded-md"
      onClick={onClick}
    >
      <span
        className={`relative aspect-[4/3] w-full overflow-hidden rounded-md bg-foreground/[0.05] ${
          selected ? 'ring-2 ring-primary' : 'group-hover:bg-foreground/[0.09]'
        }`}
      >
        {/* Absolute, so that WebKit gives a height to the preview's max-height. */}
        <span className="absolute inset-2 flex items-center justify-center">
          <SceneThumbnail input={input} />
        </span>
      </span>
      <span className="truncate text-xs text-muted">{label}</span>
    </button>
  );
}
