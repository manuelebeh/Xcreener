import { Dropdown, Tooltip, TooltipProvider } from '@xcreener/ui';
import { clsx } from 'clsx';
import type { ComponentPropsWithoutRef, ReactNode } from 'react';
import { PickerDialog } from '@/shared/components/PickerDialog';
import {
  FREE_PRESET_ID,
  getNetworkPresets,
  getPresetById,
  getPresetLabel,
  SOCIAL_NETWORKS,
  STANDARD_PRESETS,
  STORE_PRESETS,
} from '../engine/presets';
import { useEditorStore } from '../store';
import type { FramePreset } from '../types';
import { SocialIcon } from './SocialIcons';

function formatSize(preset: FramePreset) {
  return `${preset.width} × ${preset.height}`;
}

function BarButton({
  isActive,
  className,
  ...props
}: { isActive: boolean } & ComponentPropsWithoutRef<'button'>) {
  return (
    <button
      type="button"
      className={clsx(
        'sg-focus-ring flex h-8 min-w-8 cursor-pointer items-center justify-center whitespace-nowrap rounded-md px-2 text-xs font-medium tabular-nums transition-colors',
        isActive
          ? 'bg-primary text-primary-foreground'
          : 'bg-foreground/[0.06] text-foreground hover:bg-foreground/[0.1]',
        className
      )}
      {...props}
    />
  );
}

function PresetButton({
  preset,
  label,
  isActive,
  onSelect,
  icon,
}: {
  preset: FramePreset;
  label?: string;
  isActive: boolean;
  onSelect: () => void;
  icon?: ReactNode;
}) {
  const name = label ?? preset.name;
  const tooltip = preset.width > 0 ? `${name} · ${formatSize(preset)}` : name;

  return (
    <Tooltip content={tooltip}>
      <BarButton aria-label={name} aria-pressed={isActive} isActive={isActive} onClick={onSelect}>
        {icon ?? name}
      </BarButton>
    </Tooltip>
  );
}

function NetworkButton({
  network,
  selectedPresetId,
  onSelect,
}: {
  network: (typeof SOCIAL_NETWORKS)[number];
  selectedPresetId: string | null;
  onSelect: (presetId: string) => void;
}) {
  const variants = getNetworkPresets(network.id);
  const isActive = variants.some((preset) => preset.id === selectedPresetId);
  const icon = <SocialIcon network={network.id} />;

  const [preset] = variants;
  if (!preset) {
    return null;
  }

  if (variants.length === 1) {
    return (
      <PresetButton
        preset={preset}
        label={`${network.name} ${preset.name}`}
        isActive={isActive}
        onSelect={() => onSelect(preset.id)}
        icon={icon}
      />
    );
  }

  return (
    <Dropdown
      modal={false}
      trigger={
        <BarButton aria-label={`${network.name} formats`} isActive={isActive}>
          {icon}
        </BarButton>
      }
      items={variants.map((preset) => ({
        label: preset.name,
        value: preset.id,
        hint: formatSize(preset),
      }))}
      onSelect={onSelect}
    />
  );
}

function StoreButton({
  selectedPresetId,
  onSelect,
}: {
  selectedPresetId: string | null;
  onSelect: (presetId: string) => void;
}) {
  const isActive = STORE_PRESETS.some((preset) => preset.id === selectedPresetId);

  return (
    <Dropdown
      modal={false}
      trigger={
        <BarButton aria-label="Store and web formats" isActive={isActive}>
          Stores
        </BarButton>
      }
      items={STORE_PRESETS.map((preset) => ({
        label: preset.name,
        value: preset.id,
        hint: formatSize(preset),
      }))}
      onSelect={onSelect}
    />
  );
}

function FormatOptions() {
  const selectedPresetId = useEditorStore((s) => s.selectedPresetId);
  const setPreset = useEditorStore((s) => s.setPreset);

  return (
    <TooltipProvider>
      <div className="flex flex-wrap items-center gap-2" data-testid="preset-bar">
        {SOCIAL_NETWORKS.map((network) => (
          <NetworkButton
            key={network.id}
            network={network}
            selectedPresetId={selectedPresetId}
            onSelect={setPreset}
          />
        ))}
        <StoreButton selectedPresetId={selectedPresetId} onSelect={setPreset} />
        <div className="mx-0.5 h-5 w-px bg-border" aria-hidden="true" />
        {STANDARD_PRESETS.map((preset) => (
          <PresetButton
            key={preset.id}
            preset={preset}
            isActive={(selectedPresetId ?? FREE_PRESET_ID) === preset.id}
            onSelect={() => setPreset(preset.id)}
          />
        ))}
      </div>
    </TooltipProvider>
  );
}

/** The canvas size: a network or store format, a ratio, or free. */
export function PresetBar() {
  const frame = useEditorStore((s) => getPresetById(s.selectedPresetId, s.customPresets));

  return (
    <PickerDialog
      label="Format"
      value={frame ? `${getPresetLabel(frame)} · ${formatSize(frame)}` : 'Auto'}
      testId="format-picker"
    >
      {() => <FormatOptions />}
    </PickerDialog>
  );
}
