import { Button } from '@xcreener/ui';
import { deleteCustomPreset } from '@/db/presets';
import { type CustomPresetStyle, PresetPicker, useEditorStore } from '@/modules/editor';
import { gradientCss } from '@/modules/editor/components/BackgroundOptions';
import { PresetUndoToast } from '@/modules/editor/components/PresetUndoToast';
import { resolveGradient } from '@/modules/editor/engine/gradients';
import { useDeferredPresetDelete } from '@/modules/editor/hooks/useDeferredPresetDelete';
import type { FramePreset } from '@/modules/editor/types';
import { isTauriRuntime } from '@/shared/lib/tauri';

type SavedPreset = FramePreset & { style?: CustomPresetStyle };

function swatch(preset: SavedPreset): string | undefined {
  const background = preset.style?.background;
  if (background?.type === 'solid') {
    return background.color;
  }
  return background?.type === 'gradient' ? gradientCss(resolveGradient(background)) : undefined;
}

async function flushDelete(preset: FramePreset): Promise<void> {
  const id = Number(preset.id.replace(/^custom-/, ''));
  if (!Number.isInteger(id) || !isTauriRuntime()) {
    return;
  }
  try {
    await deleteCustomPreset(id);
  } catch (error) {
    console.error('[Xcreener] Failed to delete custom preset', error);
  }
}

interface SavedPresetsProps {
  query: string;
  canApply: boolean;
  onApply: (apply: () => void) => void;
}

/** Scenes the user saved, and the community ones they installed. */
export function SavedPresets({ query, canApply, onApply }: SavedPresetsProps) {
  const presets: SavedPreset[] = useEditorStore((s) => s.customPresets);
  const hasScreenshot = useEditorStore((s) => s.screenshot !== null);
  const addCustomPreset = useEditorStore((s) => s.addCustomPreset);
  const removeCustomPreset = useEditorStore((s) => s.removeCustomPreset);
  const { requestDelete, undoDelete, pendingPreset } = useDeferredPresetDelete({
    onRemove: removeCustomPreset,
    onRestore: addCustomPreset,
    onFlush: flushDelete,
  });
  const shown = presets.filter((preset) => preset.name.toLowerCase().includes(query));

  return (
    <section className="space-y-4">
      <div className="flex min-h-8 items-center justify-between gap-2">
        <h2 className="text-base font-bold text-foreground">Your presets</h2>
        {hasScreenshot ? <PresetPicker label="Save current scene" /> : null}
      </div>
      {shown.length === 0 ? (
        <p className="text-[13px] text-muted">
          {query ? 'No presets found.' : 'Save a scene from the editor to reuse it here.'}
        </p>
      ) : (
        <ul className="grid grid-cols-[repeat(auto-fill,minmax(260px,1fr))] gap-3 text-[13px]">
          {shown.map((preset) => (
            <li
              key={preset.id}
              className="flex items-center gap-2 rounded-lg border border-border bg-surface py-2 pr-2 pl-3"
            >
              <button
                type="button"
                disabled={!canApply}
                title={canApply ? `Use ${preset.name}` : undefined}
                className="sg-focus-ring flex min-w-0 flex-1 items-center gap-3 rounded-md text-left"
                onClick={() =>
                  onApply(() => useEditorStore.getState().applyCustomPresetStyle(preset))
                }
              >
                <span
                  aria-hidden="true"
                  className="h-9 w-13 shrink-0 rounded-md bg-fill ring-1 ring-foreground/10 ring-inset"
                  style={{ background: swatch(preset) }}
                />
                <span className="min-w-0">
                  <span className="block truncate font-bold text-foreground">{preset.name}</span>
                  <span className="block text-muted">
                    {preset.aspectRatio}
                    {preset.style ? `, ${preset.style.padding} px` : ''}
                  </span>
                </span>
              </button>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                className="text-[13px]"
                aria-label={`Delete ${preset.name}`}
                onClick={() => requestDelete(preset)}
              >
                Delete
              </Button>
            </li>
          ))}
        </ul>
      )}
      <PresetUndoToast preset={pendingPreset} onUndo={undoDelete} />
    </section>
  );
}
