import { Button, Label, Slider, Tooltip, TooltipProvider } from '@xcreener/ui';
import { Icon, type IconName } from '@/shared/components/Icon';
import type { Annotation, BlurMode, EditorTool } from '../annotations/types';
import { useEditorStore } from '../store';
import { TextOptions } from './TextOptions';
import { ToolIcon } from './ToolIcons';

const TOOLS: { id: EditorTool; label: string }[] = [
  { id: 'select', label: 'Select' },
  { id: 'move', label: 'Move capture' },
  { id: 'text', label: 'Text' },
  { id: 'rect', label: 'Rectangle' },
  { id: 'ellipse', label: 'Ellipse' },
  { id: 'arrow', label: 'Arrow' },
  { id: 'line', label: 'Line' },
  { id: 'highlight', label: 'Highlight' },
  { id: 'blur', label: 'Blur' },
];

const BLUR_MODES: BlurMode[] = ['gaussian', 'pixelate', 'solid'];
const BLUR_MODE_LABELS: Record<BlurMode, string> = {
  gaussian: 'Gaussian',
  pixelate: 'Pixelate',
  solid: 'Solid',
};

function SelectedAnnotationPanel({ annotation }: { annotation: Annotation }) {
  const updateAnnotation = useEditorStore((s) => s.updateAnnotation);
  const updateToolDefaults = useEditorStore((s) => s.updateToolDefaults);
  const pushHistory = useEditorStore((s) => s.pushHistory);

  if (annotation.type === 'text') {
    return <TextOptions annotation={annotation} />;
  }

  if (annotation.type === 'highlight') {
    return (
      <div className="flex flex-wrap items-end gap-4">
        <label className="space-y-2 text-xs">
          <span className="text-muted">Color</span>
          <input
            type="color"
            value={annotation.color}
            onPointerDown={pushHistory}
            onChange={(event) => {
              updateAnnotation(annotation.id, { color: event.target.value });
              updateToolDefaults({ highlightColor: event.target.value });
            }}
            className="sg-focus-ring block h-8 w-12 cursor-pointer rounded-md border border-border"
          />
        </label>
        <div className="min-w-[160px] flex-1 space-y-2" onPointerDown={pushHistory}>
          <Label>Opacity</Label>
          <Slider
            min={0.1}
            max={0.8}
            step={0.05}
            value={[annotation.opacity]}
            onValueChange={(value) => updateAnnotation(annotation.id, { opacity: value[0] ?? 0.4 })}
          />
        </div>
      </div>
    );
  }

  if (annotation.type === 'blur') {
    return (
      <div className="flex flex-wrap items-end gap-4">
        <div className="flex gap-1">
          {BLUR_MODES.map((mode) => (
            <Button
              key={mode}
              size="sm"
              variant={annotation.mode === mode ? 'primary' : 'secondary'}
              onClick={() => {
                pushHistory();
                updateAnnotation(annotation.id, { mode });
                updateToolDefaults({ blurMode: mode });
              }}
            >
              {BLUR_MODE_LABELS[mode]}
            </Button>
          ))}
        </div>
        {annotation.mode === 'solid' ? (
          <label className="space-y-2 text-xs">
            <span className="text-muted">Color</span>
            <input
              type="color"
              value={annotation.color ?? '#000000'}
              onPointerDown={pushHistory}
              onChange={(event) => updateAnnotation(annotation.id, { color: event.target.value })}
              className="sg-focus-ring block h-8 w-12 cursor-pointer rounded-md border border-border"
            />
          </label>
        ) : (
          <div className="min-w-[160px] flex-1 space-y-2" onPointerDown={pushHistory}>
            <Label>Intensity</Label>
            <Slider
              min={2}
              max={40}
              step={1}
              value={[annotation.intensity]}
              onValueChange={(value) =>
                updateAnnotation(annotation.id, { intensity: value[0] ?? annotation.intensity })
              }
            />
          </div>
        )}
      </div>
    );
  }

  if (
    annotation.type === 'rect' ||
    annotation.type === 'ellipse' ||
    annotation.type === 'arrow' ||
    annotation.type === 'line'
  ) {
    return (
      <div className="flex flex-wrap items-end gap-4">
        <label className="space-y-2 text-xs">
          <span className="text-muted">Stroke</span>
          <input
            type="color"
            value={annotation.stroke}
            onPointerDown={pushHistory}
            onChange={(event) => {
              updateAnnotation(annotation.id, { stroke: event.target.value });
              updateToolDefaults({ stroke: event.target.value });
            }}
            className="sg-focus-ring block h-8 w-12 cursor-pointer rounded-md border border-border"
          />
        </label>
        <div className="min-w-[160px] flex-1 space-y-2" onPointerDown={pushHistory}>
          <Label>Width</Label>
          <Slider
            min={1}
            max={12}
            step={1}
            value={[annotation.strokeWidth]}
            onValueChange={(value) =>
              updateAnnotation(annotation.id, { strokeWidth: value[0] ?? annotation.strokeWidth })
            }
          />
        </div>
      </div>
    );
  }

  return null;
}

const toolClass =
  'sg-focus-ring flex size-9 shrink-0 items-center justify-center rounded-md transition-colors';

/** The tools, in a column left of the stage. */
export function AnnotationToolStrip() {
  const screenshot = useEditorStore((s) => s.screenshot);
  const activeTool = useEditorStore((s) => s.activeTool);
  const setActiveTool = useEditorStore((s) => s.setActiveTool);
  const undo = useEditorStore((s) => s.undo);
  const redo = useEditorStore((s) => s.redo);
  const history = useEditorStore((s) => s.history);

  if (!screenshot) {
    return null;
  }

  const historyButton = (label: string, icon: IconName, onClick: () => void, enabled: boolean) => (
    <Tooltip content={label} side="right">
      <button
        type="button"
        aria-label={label}
        className={`${toolClass} text-foreground hover:bg-foreground/[0.08] disabled:pointer-events-none disabled:opacity-40`}
        onClick={onClick}
        disabled={!enabled}
      >
        <Icon name={icon} className="size-[18px]" />
      </button>
    </Tooltip>
  );

  return (
    <TooltipProvider>
      <div
        className="flex w-13 shrink-0 flex-col items-center gap-1 overflow-y-auto border-r border-border bg-background py-2"
        data-testid="annotation-toolbar"
      >
        {TOOLS.map((tool) => (
          <Tooltip key={tool.id} content={tool.label} side="right">
            <button
              type="button"
              aria-label={tool.label}
              aria-pressed={activeTool === tool.id}
              data-testid={`annotation-tool-${tool.id}`}
              className={`${toolClass} ${
                activeTool === tool.id
                  ? 'bg-primary text-primary-foreground'
                  : 'text-foreground hover:bg-foreground/[0.08]'
              }`}
              onClick={() => setActiveTool(tool.id)}
            >
              <ToolIcon tool={tool.id} />
            </button>
          </Tooltip>
        ))}
        <div className="mt-auto flex flex-col gap-1 pt-2">
          {historyButton('Undo', 'undo', undo, history.past.length > 0)}
          {historyButton('Redo', 'redo', redo, history.future.length > 0)}
        </div>
      </div>
    </TooltipProvider>
  );
}

/** True when the blur tool or a selected shape has options to show; the inspector hides the section otherwise. */
export function useHasAnnotationOptions(): boolean {
  return useEditorStore(
    (s) =>
      s.screenshot !== null &&
      ((s.activeTool === 'blur' && s.selectedAnnotationId === null) ||
        s.annotations.some((annotation) => annotation.id === s.selectedAnnotationId))
  );
}

export function AnnotationToolbar() {
  const screenshot = useEditorStore((s) => s.screenshot);
  const activeTool = useEditorStore((s) => s.activeTool);
  const annotations = useEditorStore((s) => s.annotations);
  const selectedAnnotationId = useEditorStore((s) => s.selectedAnnotationId);
  const toolDefaults = useEditorStore((s) => s.toolDefaults);
  const updateToolDefaults = useEditorStore((s) => s.updateToolDefaults);

  const selectedAnnotation = annotations.find(
    (annotation) => annotation.id === selectedAnnotationId
  );
  const showBlurDefaults = activeTool === 'blur' && !selectedAnnotation;

  if (!screenshot || (!showBlurDefaults && !selectedAnnotation)) {
    return null;
  }

  return (
    <div className="w-full space-y-4" data-testid="annotation-options">
      {showBlurDefaults ? (
        <div className="flex flex-wrap items-end gap-4">
          <div className="flex gap-1">
            {BLUR_MODES.map((mode) => (
              <Button
                key={mode}
                size="sm"
                variant={toolDefaults.blurMode === mode ? 'primary' : 'secondary'}
                onClick={() => updateToolDefaults({ blurMode: mode })}
              >
                {BLUR_MODE_LABELS[mode]}
              </Button>
            ))}
          </div>
          <div className="min-w-[160px] flex-1 space-y-2">
            <Label>Intensity</Label>
            <Slider
              min={2}
              max={40}
              step={1}
              value={[toolDefaults.blurIntensity]}
              onValueChange={(value) =>
                updateToolDefaults({ blurIntensity: value[0] ?? toolDefaults.blurIntensity })
              }
            />
          </div>
        </div>
      ) : null}

      {selectedAnnotation ? <SelectedAnnotationPanel annotation={selectedAnnotation} /> : null}
    </div>
  );
}
