import { useMemo } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { PickerDialog } from '@/shared/components/PickerDialog';
import { SliderField } from '@/shared/components/SliderField';
import { useEditorStore } from '../store';
import { DEFAULT_TRANSFORM, type MockupStyle, type RenderInput } from '../types';
import { ThumbnailChoice } from './SceneThumbnail';

const FRAMES: { id: MockupStyle; name: string }[] = [
  { id: 'none', name: 'None' },
  { id: 'macos-light', name: 'macOS light' },
  { id: 'macos-dark', name: 'macOS dark' },
  { id: 'windows-light', name: 'Windows light' },
  { id: 'windows-dark', name: 'Windows dark' },
  { id: 'stack-light', name: 'Stack light' },
  { id: 'stack-dark', name: 'Stack dark' },
  { id: 'phone', name: 'Phone' },
  { id: 'tablet', name: 'Tablet' },
  { id: 'laptop', name: 'Laptop' },
];

const COLORS = [
  { value: '#121216', name: 'Black' },
  { value: '#e7e8ec', name: 'Silver' },
  { value: '#d9c3a0', name: 'Gold' },
  { value: '#2f4a6d', name: 'Blue' },
  { value: '#6d3b5e', name: 'Plum' },
];

/** The user's own capture in every frame. */
function FrameGrid({ onPick }: { onPick: () => void }) {
  const { screenshot, background, borderRadius, shadow, glassBorder, mockup } = useEditorStore(
    useShallow((s) => ({
      screenshot: s.screenshot,
      background: s.background,
      borderRadius: s.borderRadius,
      shadow: s.shadow,
      glassBorder: s.glassBorder,
      mockup: s.mockup,
    }))
  );
  const updateMockup = useEditorStore((s) => s.updateMockup);

  const inputs = useMemo(() => {
    if (!screenshot) {
      return [];
    }
    return FRAMES.map((frame) => ({
      ...frame,
      input: {
        screenshot,
        background,
        padding: Math.round(screenshot.width * 0.08),
        borderRadius,
        shadow,
        glassBorder: { ...glassBorder, enabled: false },
        mockup: { ...mockup, style: frame.id },
        frame: null,
        transform: DEFAULT_TRANSFORM,
        annotations: [],
        selectedAnnotationId: null,
      } satisfies RenderInput,
    }));
  }, [screenshot, background, borderRadius, shadow, glassBorder, mockup]);

  return (
    <div className="grid grid-cols-4 gap-3">
      {inputs.map(({ id, name, input }) => (
        <ThumbnailChoice
          key={id}
          label={name}
          selected={mockup.style === id}
          input={input}
          onClick={() => {
            updateMockup({ style: id });
            onPick();
          }}
        />
      ))}
    </div>
  );
}

/** Color, thickness and details of the chosen window or device. */
function FrameOptions() {
  const mockup = useEditorStore((s) => s.mockup);
  const updateMockup = useEditorStore((s) => s.updateMockup);
  const bezel = mockup.bezel ?? 1;
  const hasAddressBar = mockup.style.startsWith('macos') || mockup.style.startsWith('windows');

  return (
    <div className="space-y-4 pt-3">
      <div className="space-y-2 text-xs text-foreground">
        <div className="flex items-center justify-between gap-2">
          <span>Frame color</span>
          <button
            type="button"
            aria-pressed={!mockup.color}
            className={`sg-focus-ring h-6 rounded-md border px-2 text-xs ${
              mockup.color ? 'border-border text-foreground' : 'border-primary text-primary'
            }`}
            onClick={() => updateMockup({ color: undefined })}
          >
            Default
          </button>
        </div>
        <div className="flex items-center justify-between">
          {COLORS.map((color) => (
            <button
              key={color.value}
              type="button"
              title={color.name}
              aria-label={color.name}
              aria-pressed={mockup.color === color.value}
              className={`sg-focus-ring size-6 rounded-full ${
                mockup.color === color.value
                  ? 'ring-2 ring-primary ring-offset-2 ring-offset-surface'
                  : 'ring-1 ring-foreground/15 ring-inset'
              }`}
              style={{ background: color.value }}
              onClick={() => updateMockup({ color: color.value })}
            />
          ))}
          <input
            type="color"
            title="Custom color"
            aria-label="Custom frame color"
            value={mockup.color ?? '#121216'}
            onChange={(event) => updateMockup({ color: event.target.value })}
            className="sg-focus-ring h-6 w-8 cursor-pointer rounded-md border border-border bg-transparent"
          />
        </div>
      </div>
      <SliderField
        label="Frame thickness"
        readout={`${Math.round(bezel * 100)}%`}
        value={Math.round(bezel * 100)}
        min={50}
        max={200}
        step={10}
        onChange={(value) => updateMockup({ bezel: value / 100 })}
      />
      {mockup.style === 'phone' ? (
        <label className="flex w-fit items-center gap-2 text-xs text-foreground">
          <input
            type="checkbox"
            checked={mockup.notch ?? false}
            onChange={(event) => updateMockup({ notch: event.target.checked })}
            className="sg-focus-ring size-4 rounded-sm border-border"
          />
          Dynamic Island
        </label>
      ) : null}
      {hasAddressBar ? (
        <input
          type="text"
          aria-label="Address shown in the frame"
          placeholder="Address shown in the frame (optional)"
          value={mockup.url}
          onChange={(event) => updateMockup({ url: event.target.value })}
          className="sg-focus-ring h-8 w-full rounded-md border border-border bg-transparent px-3 text-xs"
        />
      ) : null}
    </div>
  );
}

export function FramePicker() {
  const style = useEditorStore((s) => s.mockup.style);

  return (
    <div>
      <PickerDialog
        label="Frame"
        value={FRAMES.find((frame) => frame.id === style)?.name ?? 'None'}
        testId="frame-picker"
      >
        {(close) => <FrameGrid onPick={close} />}
      </PickerDialog>
      {style === 'none' ? null : <FrameOptions />}
    </div>
  );
}
