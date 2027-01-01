import type { ReactNode } from 'react';
import { Segmented } from '@/shared/components/Segmented';
import { SliderField } from '@/shared/components/SliderField';
import { SwitchField } from '@/shared/components/Switch';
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

/** What is behind the capture. */
export function BackgroundControls() {
  const pattern = useEditorStore((s) => s.backgroundPattern);
  const setBackgroundPattern = useEditorStore((s) => s.setBackgroundPattern);

  return (
    <>
      <section className="space-y-3">
        <h3 className="text-[13px] font-bold text-foreground">Background</h3>
        <BackgroundOptions />
      </section>
      <section className="space-y-2">
        <h3 className="text-[13px] font-bold text-foreground">Pattern</h3>
        <Segmented
          ariaLabel="Pattern"
          value={pattern}
          options={PATTERNS}
          onChange={setBackgroundPattern}
        />
      </section>
    </>
  );
}

interface CaptureControlsProps {
  /** Wraps the sliders with the margin controls (Balance), passed in to keep modules decoupled. */
  renderMargins: (children: ReactNode) => ReactNode;
}

/** How the capture itself looks and where it sits. */
export function CaptureControls({ renderMargins }: CaptureControlsProps) {
  const padding = useEditorStore((s) => s.padding);
  const borderRadius = useEditorStore((s) => s.borderRadius);
  const shadow = useEditorStore((s) => s.shadow);
  const glassBorder = useEditorStore((s) => s.glassBorder);
  const hasMockup = useEditorStore((s) => s.mockup.style !== 'none');
  const size = useEditorStore((s) => s.transform.scale);
  const setPadding = useEditorStore((s) => s.setPadding);
  const setBorderRadius = useEditorStore((s) => s.setBorderRadius);
  const updateShadow = useEditorStore((s) => s.updateShadow);
  const updateGlassBorder = useEditorStore((s) => s.updateGlassBorder);
  const setTransform = useEditorStore((s) => s.setTransform);

  return (
    <div className="space-y-4" data-testid="style-bar">
      <FramePicker />
      <SliderField
        label="Padding"
        readout={`${padding} px`}
        value={padding}
        min={0}
        max={200}
        onChange={setPadding}
      />
      {renderMargins(
        <>
          <SliderField
            label="Corner radius"
            readout={`${borderRadius} px`}
            value={borderRadius}
            min={0}
            max={32}
            onChange={setBorderRadius}
          />
          <SliderField
            label="Size"
            readout={`${Math.round(size * 100)}%`}
            value={Math.round(size * 100)}
            min={30}
            max={200}
            onChange={(value) => setTransform({ scale: value / 100 })}
          />
          <SliderField
            label="Shadow"
            readout={`${Math.round(shadow.opacity * 100)}%`}
            value={Math.round(shadow.opacity * 100)}
            min={0}
            max={80}
            onChange={(strength) => updateShadow(shadowFromStrength(strength))}
          />
          <PositionGrid />
        </>
      )}
      {hasMockup ? null : (
        <SwitchField
          label="Liquid glass border"
          title="Refracting glass bezel around the capture"
          checked={glassBorder.enabled}
          onChange={(event) => updateGlassBorder({ enabled: event.target.checked })}
          data-testid="glass-border-toggle"
        />
      )}
      {!hasMockup && glassBorder.enabled ? (
        <SliderField
          label="Thickness"
          readout={`${glassBorder.thickness} px`}
          value={glassBorder.thickness}
          min={4}
          max={48}
          onChange={(thickness) => updateGlassBorder({ thickness })}
        />
      ) : null}
    </div>
  );
}
