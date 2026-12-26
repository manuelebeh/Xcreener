import { Segmented } from '@/shared/components/Segmented';
import { SliderField } from '@/shared/components/SliderField';
import type { TextAnnotation } from '../annotations/types';
import { useEditorStore } from '../store';
import { FontPicker } from './FontPicker';

const ALIGNMENTS = [
  { value: 'left', label: 'Left' },
  { value: 'center', label: 'Center' },
  { value: 'right', label: 'Right' },
] as const;

function Toggle({
  label,
  pressed,
  onClick,
  className,
}: {
  label: string;
  pressed: boolean;
  onClick: () => void;
  className: string;
}) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      className={`sg-focus-ring h-8 flex-1 rounded-md border text-xs ${className} ${
        pressed
          ? 'border-primary bg-primary/10 text-primary'
          : 'border-border text-foreground hover:bg-foreground/[0.05]'
      }`}
      onClick={onClick}
    >
      {label}
    </button>
  );
}

/** Everything about the selected text. It is moved by dragging it on the canvas. */
export function TextOptions({ annotation }: { annotation: TextAnnotation }) {
  const updateAnnotation = useEditorStore((s) => s.updateAnnotation);
  const removeAnnotation = useEditorStore((s) => s.removeAnnotation);
  const updateToolDefaults = useEditorStore((s) => s.updateToolDefaults);
  const pushHistory = useEditorStore((s) => s.pushHistory);
  const update = (patch: Partial<TextAnnotation>) => updateAnnotation(annotation.id, patch);
  /** One click, one undo step. */
  const change = (patch: Partial<TextAnnotation>) => {
    pushHistory();
    update(patch);
  };
  const bold = (annotation.fontWeight ?? 400) >= 600;

  return (
    <div className="space-y-3" data-testid="text-options">
      <textarea
        aria-label="Text"
        rows={2}
        value={annotation.text}
        onFocus={pushHistory}
        onChange={(event) => update({ text: event.target.value })}
        className="sg-focus-ring w-full resize-none rounded-md border border-border bg-transparent px-2.5 py-1.5 text-xs text-foreground"
      />
      <FontPicker
        value={annotation.fontFamily}
        onChange={(fontFamily) => {
          change({ fontFamily });
          updateToolDefaults({ fontFamily });
        }}
      />
      <div onPointerDown={pushHistory}>
        <SliderField
          label="Font size"
          readout={`${annotation.fontSize}px`}
          value={annotation.fontSize}
          min={12}
          max={400}
          onChange={(fontSize) => update({ fontSize })}
        />
      </div>
      <div className="flex gap-1">
        <Toggle
          label="Bold"
          className="font-bold"
          pressed={bold}
          onClick={() => change({ fontWeight: bold ? 400 : 700 })}
        />
        <Toggle
          label="Italic"
          className="italic"
          pressed={annotation.italic ?? false}
          onClick={() => change({ italic: !annotation.italic })}
        />
      </div>
      <div>
        <Segmented
          ariaLabel="Text alignment"
          value={annotation.align ?? 'left'}
          options={ALIGNMENTS}
          onChange={(align) => change({ align })}
        />
      </div>
      <div className="flex items-center justify-between gap-2 text-xs text-foreground">
        <label className="flex items-center gap-2">
          Color
          <input
            type="color"
            value={annotation.color}
            onPointerDown={pushHistory}
            onChange={(event) => {
              update({ color: event.target.value });
              updateToolDefaults({ textColor: event.target.value });
            }}
            className="sg-focus-ring h-8 w-12 cursor-pointer rounded-md border border-border bg-transparent"
          />
        </label>
        <label className="flex items-center gap-2">
          Background
          <input
            type="color"
            value={annotation.backgroundColor ?? '#ffffff'}
            onPointerDown={pushHistory}
            onChange={(event) => update({ backgroundColor: event.target.value })}
            className="sg-focus-ring h-8 w-12 cursor-pointer rounded-md border border-border bg-transparent"
          />
        </label>
        <button
          type="button"
          disabled={!annotation.backgroundColor}
          className="sg-focus-ring rounded-md px-1.5 py-1 text-muted hover:text-foreground disabled:opacity-40"
          onClick={() => change({ backgroundColor: null })}
        >
          Clear
        </button>
      </div>
      <button
        type="button"
        className="sg-focus-ring h-8 w-full rounded-md border border-border text-xs text-foreground hover:bg-foreground/[0.05]"
        onClick={() => {
          pushHistory();
          removeAnnotation(annotation.id);
        }}
      >
        Delete text
      </button>
    </div>
  );
}
