import { useEditorStore } from '../store';

const KINDS = [
  { kind: 'title', label: 'Add title' },
  { kind: 'subtitle', label: 'Add subtitle' },
] as const;

export function TitleBar() {
  const addTitle = useEditorStore((s) => s.addTitle);

  return (
    <div className="space-y-2" data-testid="title-bar">
      <div className="flex gap-2">
        {KINDS.map(({ kind, label }) => (
          <button
            key={kind}
            type="button"
            className="sg-focus-ring h-8 flex-1 rounded-md bg-fill text-[13px] font-medium text-foreground hover:bg-foreground/[0.12]"
            onClick={() => addTitle(kind)}
          >
            {label}
          </button>
        ))}
      </div>
      <p className="text-[13px] text-muted">Drag a text to move it, double-click to edit it.</p>
    </div>
  );
}
