import { Button, Input, Select } from '@xcreener/ui';
import { clsx } from 'clsx';
import { useCallback, useRef, useState } from 'react';
import { createCustomPreset, defaultCreateInputFromStyle, storedToFramePreset } from '@/db/presets';
import { useDismiss } from '@/shared/hooks/useDismiss';
import { isTauriRuntime } from '@/shared/lib/tauri';
import { getPresetById } from '../engine/presets';
import { useEditorStore } from '../store';
import type { AspectRatio } from '../types';

const ASPECT_RATIO_OPTIONS: { value: AspectRatio; label: string; width: number; height: number }[] =
  [
    { value: '16:9', label: '16:9', width: 1920, height: 1080 },
    { value: '4:3', label: '4:3', width: 1600, height: 1200 },
    { value: '1:1', label: '1:1', width: 1080, height: 1080 },
    { value: '1.91:1', label: '1.91:1', width: 1200, height: 630 },
    { value: '4:5', label: '4:5', width: 1080, height: 1350 },
    { value: '9:16', label: '9:16', width: 1080, height: 1920 },
  ];

interface PresetPickerProps {
  label: string;
  side?: 'top' | 'bottom';
}

/** Saves the current scene as a preset. Saved presets are listed on the Templates page. */
export function PresetPicker({ label, side = 'bottom' }: PresetPickerProps) {
  const customPresets = useEditorStore((s) => s.customPresets);
  const background = useEditorStore((s) => s.background);
  const padding = useEditorStore((s) => s.padding);
  const borderRadius = useEditorStore((s) => s.borderRadius);
  const shadow = useEditorStore((s) => s.shadow);
  const selectedPresetId = useEditorStore((s) => s.selectedPresetId);
  const addCustomPreset = useEditorStore((s) => s.addCustomPreset);

  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const close = useCallback(() => setOpen(false), []);
  useDismiss(rootRef, open, close);
  const [name, setName] = useState('');
  const [aspectRatio, setAspectRatio] = useState<AspectRatio>('16:9');
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    if (!name.trim() || !isTauriRuntime()) {
      return;
    }

    if (background.type === 'image') {
      return;
    }

    setSaving(true);
    try {
      const ratioOption = ASPECT_RATIO_OPTIONS.find((o) => o.value === aspectRatio);
      if (!ratioOption) {
        return;
      }
      const currentFrame = getPresetById(selectedPresetId, customPresets);
      const width =
        currentFrame?.width && currentFrame.width > 0 ? currentFrame.width : ratioOption.width;
      const height =
        currentFrame?.height && currentFrame.height > 0 ? currentFrame.height : ratioOption.height;

      const stored = await createCustomPreset(
        defaultCreateInputFromStyle(name.trim(), aspectRatio, width, height, {
          background,
          padding,
          borderRadius,
          shadow,
        })
      );

      addCustomPreset(storedToFramePreset(stored));
      setName('');
      setOpen(false);
    } catch (error) {
      console.error('[Xcreener] Failed to save custom preset', error);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div ref={rootRef} className="relative">
      <Button
        type="button"
        variant="secondary"
        size="sm"
        aria-expanded={open}
        className="w-full text-[13px]"
        onClick={() => setOpen((value) => !value)}
      >
        {label}
      </Button>

      {open ? (
        <form
          aria-label={label}
          className={clsx(
            'absolute right-0 z-50 w-72 space-y-2 rounded-lg border border-border bg-surface p-3 shadow-xl',
            side === 'top' ? 'bottom-full mb-2' : 'top-full mt-2'
          )}
          onSubmit={(event) => {
            event.preventDefault();
            void handleSave();
          }}
        >
          <Input
            aria-label="Preset name"
            placeholder="Preset name"
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
          <Select
            aria-label="Ratio"
            value={aspectRatio}
            onChange={(event) => setAspectRatio(event.target.value as AspectRatio)}
          >
            {ASPECT_RATIO_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </Select>
          {background.type === 'image' ? (
            <p className="text-xs text-muted">Image backgrounds cannot be saved in presets.</p>
          ) : null}
          <Button
            type="submit"
            size="sm"
            className="w-full text-[13px]"
            disabled={!name.trim() || saving || background.type === 'image'}
          >
            {saving ? 'Saving…' : 'Save preset'}
          </Button>
        </form>
      ) : null}
    </div>
  );
}
