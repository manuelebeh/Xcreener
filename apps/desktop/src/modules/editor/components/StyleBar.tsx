import { Select } from '@xcreener/ui';
import type { ReactNode } from 'react';
import { SliderField } from '@/shared/components/SliderField';
import { useEditorStore } from '../store';
import { type BackgroundPattern, shadowFromStrength } from '../types';
import { BackgroundOptions } from './BackgroundOptions';
import { FramePicker } from './FramePicker';
import { PositionGrid } from './PositionGrid';

const PATTERNS: { value: BackgroundPattern; label: string }[] = [
  { value: 'none', label: 'None' },
  { value: 'waves', label: 'Waves' },
  { value: 'dots', label: 'Dots' },
  { value: 'grid', label: 'Grid' },
  { value: 'circles', label: 'Circles' },
];

interface StyleBarProps {
  embedded?: boolean;
  /** Margin controls shown under Padding (Balance), passed in to keep modules decoupled. */
  marginControls?: ReactNode;
}

export function StyleBar({ embedded = false, marginControls }: StyleBarProps) {
  const padding = useEditorStore((s) => s.padding);
  const borderRadius = useEditorStore((s) => s.borderRadius);
  const shadow = useEditorStore((s) => s.shadow);
  const glassBorder = useEditorStore((s) => s.glassBorder);
  const hasMockup = useEditorStore((s) => s.mockup.style !== 'none');
  const pattern = useEditorStore((s) => s.backgroundPattern);
  const size = useEditorStore((s) => s.transform.scale);
  const setPadding = useEditorStore((s) => s.setPadding);
  const setBorderRadius = useEditorStore((s) => s.setBorderRadius);
  const updateShadow = useEditorStore((s) => s.updateShadow);
  const updateGlassBorder = useEditorStore((s) => s.updateGlassBorder);
  const setBackgroundPattern = useEditorStore((s) => s.setBackgroundPattern);
  const setTransform = useEditorStore((s) => s.setTransform);

  const content = (
    <div className="w-full space-y-5" data-testid="style-bar">
      <div className="space-y-1.5">
        <span className="text-xs text-foreground">Background</span>
        <BackgroundOptions />
        <div className="flex items-center justify-between gap-2 pt-1.5 text-xs text-foreground">
          <span aria-hidden="true">Pattern</span>
          <Select
            aria-label="Pattern"
            value={pattern}
            onChange={(event) => setBackgroundPattern(event.target.value as BackgroundPattern)}
          >
            {PATTERNS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </Select>
        </div>
      </div>

      <div className="space-y-4">
        <SliderField
          label="Padding"
          readout={`${padding}px`}
          value={padding}
          min={0}
          max={200}
          onChange={setPadding}
        />
        {marginControls}
        <SliderField
          label="Corner radius"
          readout={`${borderRadius}px`}
          value={borderRadius}
          min={0}
          max={32}
          onChange={setBorderRadius}
        />
      </div>

      <div className="space-y-4 border-t border-border pt-5">
        <FramePicker />
        <SliderField
          label="Size"
          readout={`${Math.round(size * 100)}%`}
          value={Math.round(size * 100)}
          min={30}
          max={200}
          onChange={(value) => setTransform({ scale: value / 100 })}
        />
        <PositionGrid />
      </div>

      {hasMockup ? null : (
        <div className="space-y-4 border-t border-border pt-5">
          <label
            className="flex w-fit items-center gap-2 text-xs font-semibold text-foreground"
            title="Refracting glass bezel around the capture"
          >
            <input
              type="checkbox"
              checked={glassBorder.enabled}
              onChange={(event) => updateGlassBorder({ enabled: event.target.checked })}
              className="sg-focus-ring size-4 rounded border-border"
              data-testid="glass-border-toggle"
            />
            Liquid glass border
          </label>
          {glassBorder.enabled ? (
            <SliderField
              label="Thickness"
              readout={`${glassBorder.thickness}px`}
              value={glassBorder.thickness}
              min={4}
              max={48}
              onChange={(thickness) => updateGlassBorder({ thickness })}
            />
          ) : null}
        </div>
      )}

      <div className="space-y-4 border-t border-border pt-5">
        <SliderField
          label="Shadow"
          readout={`${Math.round(shadow.opacity * 100)}%`}
          value={Math.round(shadow.opacity * 100)}
          min={0}
          max={80}
          onChange={(strength) => updateShadow(shadowFromStrength(strength))}
        />
      </div>
    </div>
  );

  if (embedded) {
    return content;
  }

  return <div className="rounded-lg border border-border bg-surface p-4">{content}</div>;
}
