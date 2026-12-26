import { useEditorStore } from '../store';
import type { Alignment } from '../types';

const ROWS = [
  { y: -1, name: 'Top' },
  { y: 0, name: 'Middle' },
  { y: 1, name: 'Bottom' },
] as const;

const COLUMNS = [
  { x: -1, name: 'left' },
  { x: 0, name: 'center' },
  { x: 1, name: 'right' },
] as const;

/** Where the capture sits: centered, or flush with an edge or a corner. */
export function PositionGrid() {
  const alignment = useEditorStore((s) => s.alignment);
  const setAlignment = useEditorStore((s) => s.setAlignment);
  const isSelected = ({ x, y }: Alignment) => alignment.x === x && alignment.y === y;

  return (
    <fieldset className="m-0 flex min-w-0 items-start justify-between gap-2 border-0 p-0">
      <legend className="sr-only">Position</legend>
      <span aria-hidden="true" className="text-xs text-foreground">
        Position
      </span>
      <div className="grid grid-cols-3 gap-0.5 rounded-md bg-foreground/[0.06] p-0.5">
        {ROWS.flatMap((row) =>
          COLUMNS.map((column) => {
            const value = { x: column.x, y: row.y };
            const selected = isSelected(value);
            return (
              <button
                key={`${row.name} ${column.name}`}
                type="button"
                aria-label={`${row.name} ${column.name}`}
                title={`${row.name} ${column.name}`}
                aria-pressed={selected}
                className="sg-focus-ring flex h-6 w-8 items-center justify-center rounded-[5px] hover:bg-foreground/[0.08]"
                onClick={() => setAlignment(value)}
              >
                <span
                  className={`size-1.5 rounded-full ${selected ? 'bg-primary' : 'bg-foreground/30'}`}
                />
              </button>
            );
          })
        )}
      </div>
    </fieldset>
  );
}
