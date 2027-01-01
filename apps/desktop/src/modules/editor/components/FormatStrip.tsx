import { clsx } from 'clsx';
import { useEffect, useMemo, useState } from 'react';
import { selectPresetPreview, selectRenderInput, useEditorStore } from '../store';
import { SceneThumbnail } from './SceneThumbnail';

const FORMATS = [
  { id: null, label: 'Auto' },
  { id: 'twitter', label: 'X post' },
  { id: 'linkedin', label: 'LinkedIn' },
  { id: 'ratio-4-3', label: 'Docs, 4:3' },
  { id: 'instagram', label: 'Instagram' },
  { id: 'instagram-story', label: 'Story' },
];

/** Long enough to skip the steps of a slider drag, short enough to feel live. */
const SETTLE_MS = 150;

/** The open capture in the sizes people post most. The Format row has all of them. */
export function FormatStrip() {
  const selectedPresetId = useEditorStore((s) => s.selectedPresetId);
  const setPreset = useEditorStore((s) => s.setPreset);
  const [scene, setScene] = useState(useEditorStore.getState);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const unsubscribe = useEditorStore.subscribe(() => {
      clearTimeout(timer);
      timer = setTimeout(() => setScene(useEditorStore.getState()), SETTLE_MS);
    });
    return () => {
      clearTimeout(timer);
      unsubscribe();
    };
  }, []);

  const previews = useMemo(
    () =>
      FORMATS.map((format) => ({
        ...format,
        input:
          // Choosing the current format again would reset its style: show the scene itself.
          format.id === scene.selectedPresetId
            ? selectRenderInput(scene)
            : selectPresetPreview(scene, format.id),
      })),
    [scene]
  );

  return (
    <fieldset className="mx-0 flex min-w-0 shrink-0 gap-1 overflow-x-auto border-0 border-t border-solid border-border bg-background px-3 py-2 [@media(max-height:680px)]:hidden">
      <legend className="sr-only">Quick formats</legend>
      {previews.map(({ id, label, input }) => {
        const selected = selectedPresetId === id;
        return (
          <button
            key={label}
            type="button"
            aria-pressed={selected}
            className={clsx(
              'sg-focus-ring flex shrink-0 flex-col items-center gap-1 rounded-md p-2 text-xs font-medium transition-colors',
              selected
                ? 'bg-fill text-foreground ring-2 ring-primary ring-inset'
                : 'text-muted hover:bg-foreground/[0.05] hover:text-foreground'
            )}
            onClick={() => {
              // Applying it again would reset the style the tile shows.
              if (!selected) {
                setPreset(id);
              }
            }}
          >
            <span className="flex h-16 max-w-28 min-w-9 items-center justify-center">
              {input ? <SceneThumbnail input={input} /> : null}
            </span>
            {label}
          </button>
        );
      })}
    </fieldset>
  );
}
