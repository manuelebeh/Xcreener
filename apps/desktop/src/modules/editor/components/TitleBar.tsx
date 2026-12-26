import { useEditorStore } from '../store';

const KINDS = [
  { kind: 'title', label: 'Add title' },
  { kind: 'subtitle', label: 'Add subtitle' },
] as const;

export function TitleBar() {
  const addTitle = useEditorStore((s) => s.addTitle);

  return (
    <div className="space-y-2" data-testid="title-bar">
      <div className="flex gap-1.5">
        {KINDS.map(({ kind, label }) => (
          <button
            key={kind}
            type="button"
            className="sg-focus-ring h-8 flex-1 rounded-md border border-border text-xs font-medium text-foreground hover:bg-foreground/[0.05]"
            onClick={() => addTitle(kind)}
          >
            {label}
          </button>
        ))}
      </div>
      <p className="text-xs text-muted">Drag a text to move it, double-click to edit it.</p>
    </div>
  );
}
