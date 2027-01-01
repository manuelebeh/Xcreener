import { type ChangeEvent, useEffect, useState } from 'react';
import { Segmented } from '@/shared/components/Segmented';
import { SliderField } from '@/shared/components/SliderField';
import {
  CUSTOM_GRADIENT_ID,
  DEFAULT_SOLID_COLOR,
  GRADIENT_SWATCHES,
  MESH_SWATCHES,
  resolveGradient,
  SOLID_SWATCHES,
} from '../engine/gradients';
import { useEditorStore } from '../store';
import type { BackgroundConfig, CustomGradient, GradientPreset } from '../types';

type BackgroundTab = BackgroundConfig['type'] | 'mesh';

const TABS = [
  { value: 'gradient', label: 'Gradient' },
  { value: 'mesh', label: 'Mesh' },
  { value: 'solid', label: 'Solid' },
  { value: 'image', label: 'Image' },
] as const;

/** Selection is a ring: `sg-focus-ring` owns the outline. */
function swatchClass(selected: boolean): string {
  return `sg-focus-ring aspect-square rounded-md ${
    selected
      ? 'ring-2 ring-primary ring-offset-2 ring-offset-surface'
      : 'ring-1 ring-foreground/15 ring-inset'
  }`;
}

/** Face of a "custom" tile until the user has picked something. */
const ANY_COLOR =
  'conic-gradient(from 90deg, #d98b8b, #dcc48a, #9cc29a, #8fb6d4, #a99bd0, #d98b8b)';

/** CSS twin of what the canvas draws. */
export function gradientCss({ angle, stops, mesh }: GradientPreset): string {
  if (mesh) {
    const blobs = mesh.blobs.map(
      (blob) =>
        `radial-gradient(circle at ${blob.x * 100}% ${blob.y * 100}%, ${blob.color} 0%, ${blob.color}00 ${blob.radius * 100}%)`
    );
    return `${blobs.join(', ')}, ${mesh.base}`;
  }
  // The canvas measures angles from the x axis, CSS from the y axis.
  return `linear-gradient(${angle + 90}deg, ${stops
    .map((stop) => `${stop.color} ${stop.offset * 100}%`)
    .join(', ')})`;
}

function toCustomGradient({ angle, stops }: GradientPreset): CustomGradient {
  return {
    from: stops[0]?.color ?? DEFAULT_SOLID_COLOR,
    to: stops[stops.length - 1]?.color ?? DEFAULT_SOLID_COLOR,
    angle,
  };
}

function Swatch({
  label,
  selected,
  fill,
  onClick,
}: {
  label: string;
  selected: boolean;
  fill: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      aria-pressed={selected}
      className={swatchClass(selected)}
      style={{ background: fill }}
      onClick={onClick}
    />
  );
}

function ColorField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (color: string) => void;
}) {
  return (
    <label className="flex items-center justify-between gap-2 text-[13px] text-foreground">
      {label}
      <input
        type="color"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="sg-focus-ring h-8 w-12 cursor-pointer rounded-md border border-border bg-transparent"
      />
    </label>
  );
}

function presetGroup(background: BackgroundConfig): BackgroundTab {
  if (background.type !== 'gradient') {
    return background.type;
  }
  return resolveGradient(background).mesh ? 'mesh' : 'gradient';
}

export function BackgroundOptions() {
  const background = useEditorStore((s) => s.background);
  const updateBackground = useEditorStore((s) => s.updateBackground);
  const group = presetGroup(background);
  const [tab, setTab] = useState<BackgroundTab>(group);
  // A template or a saved preset can switch to another kind of background.
  useEffect(() => setTab(group), [group]);
  /** Brings the user's own gradient back after trying a preset. */
  const [lastCustom, setLastCustom] = useState<CustomGradient | null>(null);

  const gradient = background.type === 'gradient' ? resolveGradient(background) : null;
  const solidColor = background.type === 'solid' ? background.color : DEFAULT_SOLID_COLOR;
  const imageSource = background.type === 'image' ? background.source : null;
  // A gradient outside the grids (custom, older preset) belongs to the custom tile.
  const isCustomGradient =
    gradient !== null &&
    !gradient.mesh &&
    !GRADIENT_SWATCHES.some((preset) => preset.id === gradient.id);
  const customGradient = toCustomGradient(gradient ?? (GRADIENT_SWATCHES[0] as GradientPreset));
  const isCustomSolid = !SOLID_SWATCHES.some((color) => color === solidColor);

  const applyCustomGradient = (custom: CustomGradient) => {
    setLastCustom(custom);
    updateBackground({ type: 'gradient', presetId: CUSTOM_GRADIENT_ID, custom });
  };

  const handleImage = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) {
      return;
    }
    try {
      const { captureId } = useEditorStore.getState();
      const source = await createImageBitmap(file);
      if (useEditorStore.getState().captureId !== captureId) {
        source.close();
        return;
      }
      updateBackground({ type: 'image', source });
    } catch {
      // Ignore invalid image files.
    }
  };

  const presetSwatches = (presets: GradientPreset[]) =>
    presets.map((preset) => (
      <Swatch
        key={preset.id}
        label={preset.name}
        selected={gradient?.id === preset.id}
        fill={gradientCss(preset)}
        onClick={() => updateBackground({ type: 'gradient', presetId: preset.id })}
      />
    ));

  return (
    <div className="space-y-4">
      {/* The wrapper takes the spacing: Segmented resets its own margin. */}
      <div>
        <Segmented ariaLabel="Background type" value={tab} options={TABS} onChange={setTab} />
      </div>

      {tab === 'gradient' ? (
        <div className="grid grid-cols-6 gap-2">
          {presetSwatches(GRADIENT_SWATCHES)}
          <Swatch
            label="Custom gradient"
            selected={isCustomGradient}
            fill={isCustomGradient && gradient ? gradientCss(gradient) : ANY_COLOR}
            onClick={() => {
              if (!isCustomGradient) {
                applyCustomGradient(lastCustom ?? customGradient);
              }
            }}
          />
        </div>
      ) : null}

      {tab === 'gradient' && isCustomGradient ? (
        <>
          <div className="grid grid-cols-2 gap-4">
            <ColorField
              label="From"
              value={customGradient.from}
              onChange={(from) => applyCustomGradient({ ...customGradient, from })}
            />
            <ColorField
              label="To"
              value={customGradient.to}
              onChange={(to) => applyCustomGradient({ ...customGradient, to })}
            />
          </div>
          <SliderField
            label="Angle"
            readout={`${customGradient.angle}°`}
            value={customGradient.angle}
            min={0}
            max={360}
            step={5}
            onChange={(angle) => applyCustomGradient({ ...customGradient, angle })}
          />
        </>
      ) : null}

      {tab === 'mesh' ? (
        <div className="grid grid-cols-6 gap-2">{presetSwatches(MESH_SWATCHES)}</div>
      ) : null}

      {tab === 'solid' ? (
        <div className="grid grid-cols-6 gap-2">
          {SOLID_SWATCHES.map((color) => (
            <Swatch
              key={color}
              label={color}
              selected={background.type === 'solid' && solidColor === color}
              fill={color}
              onClick={() => updateBackground({ type: 'solid', color })}
            />
          ))}
          <input
            type="color"
            title="Custom color"
            aria-label="Custom color"
            value={solidColor}
            onChange={(event) => updateBackground({ type: 'solid', color: event.target.value })}
            className={`size-full cursor-pointer appearance-none border-0 p-0 [&::-webkit-color-swatch-wrapper]:opacity-0 ${swatchClass(isCustomSolid)}`}
            style={{ background: isCustomSolid ? solidColor : ANY_COLOR }}
          />
        </div>
      ) : null}

      {tab === 'image' ? (
        <label className="flex items-center gap-2 text-[13px] text-foreground">
          <input
            type="file"
            accept="image/*"
            aria-label="Background image"
            onChange={handleImage}
            className="sg-focus-ring text-xs"
          />
          {imageSource ? (
            <span className="text-muted tabular-nums">
              {imageSource.width}×{imageSource.height}px
            </span>
          ) : null}
        </label>
      ) : null}
    </div>
  );
}
