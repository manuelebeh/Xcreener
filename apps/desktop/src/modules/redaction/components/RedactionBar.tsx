import { Button } from '@xcreener/ui';
import { setSetting } from '@/db';
import { useEditorStore } from '@/modules/editor/store';
import { useSettingsStore } from '@/modules/settings/store';
import { Segmented } from '@/shared/components/Segmented';
import { SwitchField } from '@/shared/components/Switch';
import { THIS_DEVICE } from '@/shared/lib/platform';
import { SETTING_KEYS } from '@/shared/types/settings';
import { useRedactionScan } from '../hooks/useRedactionScan';
import { useRedactionStore } from '../store';
import { REDACTION_CATEGORIES, type RedactionStyle } from '../types';
import { removeMasks, splitDetections } from '../utils/masks';

const STYLE_OPTIONS: { value: RedactionStyle['mode']; label: string }[] = [
  { value: 'gaussian', label: 'Blur' },
  { value: 'pixelate', label: 'Pixelate' },
  { value: 'solid', label: 'Color' },
];

export function RedactionBar() {
  const screenshot = useEditorStore((s) => s.screenshot);
  const annotations = useEditorStore((s) => s.annotations);
  const status = useRedactionStore((s) => s.status);
  const found = useRedactionStore((s) => s.detections);
  const masks = useRedactionStore((s) => s.masks);
  const error = useRedactionStore((s) => s.error);
  const enabledKinds = useRedactionStore((s) => s.enabledKinds);
  const style = useRedactionStore((s) => s.style);
  const setKindsEnabled = useRedactionStore((s) => s.setKindsEnabled);
  const setStyle = useRedactionStore((s) => s.setStyle);
  const autoRedaction = useSettingsStore((s) => s.autoRedaction);
  const setAutoRedaction = useSettingsStore((s) => s.setAutoRedaction);
  const { scan, maskAll } = useRedactionScan();

  if (!screenshot) {
    return null;
  }

  const { open, masked } = splitDetections(found, masks, annotations);
  const maskable = open.filter((detection) => enabledKinds.includes(detection.kind));
  const scanned = status === 'ready';

  const heading =
    status === 'scanning'
      ? 'Scanning…'
      : scanned
        ? found.length === 0
          ? 'Nothing found'
          : `${found.length} item${found.length === 1 ? '' : 's'} found`
        : 'Sensitive data';

  return (
    <div className="space-y-4 text-[13px]" data-testid="redaction-bar">
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="font-bold text-foreground" role="status">
            {heading}
          </p>
          <p className="text-muted">
            {scanned ? `Scanned on ${THIS_DEVICE}` : `The scan stays on ${THIS_DEVICE}`}
          </p>
        </div>
        <Button
          type="button"
          size="sm"
          variant="secondary"
          className="text-[13px]"
          onClick={() => void scan()}
          disabled={status === 'scanning'}
          data-testid="redaction-scan-button"
        >
          {status === 'scanning' ? 'Scanning…' : scanned ? 'Scan again' : 'Scan'}
        </Button>
      </div>

      <fieldset className="mx-0 min-w-0 border-0 p-0" data-testid="redaction-categories">
        <legend className="sr-only">What to mask</legend>
        {REDACTION_CATEGORIES.map((category) => (
          <label
            key={category.id}
            className="flex h-9 items-center gap-2 border-t border-border text-foreground"
          >
            <input
              type="checkbox"
              checked={category.kinds.some((kind) => enabledKinds.includes(kind))}
              onChange={(event) => setKindsEnabled(category.kinds, event.target.checked)}
              className="sg-focus-ring size-4 accent-primary"
            />
            {category.label}
            {scanned ? (
              <span className="ml-auto text-muted tabular-nums">
                {found.filter((detection) => category.kinds.includes(detection.kind)).length}
              </span>
            ) : null}
          </label>
        ))}
      </fieldset>

      <div className="flex items-center gap-2">
        <Segmented
          ariaLabel="How to mask"
          value={style.mode}
          options={STYLE_OPTIONS}
          onChange={(mode) => setStyle({ mode })}
          className="flex-1"
        />
        {style.mode === 'solid' ? (
          <input
            type="color"
            aria-label="Mask color"
            value={style.color}
            onChange={(event) => setStyle({ color: event.target.value })}
            className="sg-focus-ring h-8 w-12 shrink-0 cursor-pointer rounded-md border border-border bg-transparent"
            data-testid="redaction-color"
          />
        ) : null}
      </div>

      {maskable.length > 0 ? (
        <Button
          type="button"
          size="sm"
          className="h-9! w-full text-[13px]"
          onClick={() => maskAll(false)}
          data-testid="redaction-mask-all-button"
        >
          Mask {maskable.length} item{maskable.length === 1 ? '' : 's'}
        </Button>
      ) : null}
      {masked.length > 0 ? (
        <Button
          type="button"
          size="sm"
          variant={maskable.length > 0 ? 'secondary' : 'primary'}
          className="h-9! w-full text-[13px]"
          onClick={removeMasks}
          data-testid="redaction-remove-masks-button"
        >
          Remove masks
        </Button>
      ) : null}

      <SwitchField
        label="Mask automatically after capture"
        checked={autoRedaction}
        onChange={(event) => {
          setAutoRedaction(event.target.checked);
          void setSetting(SETTING_KEYS.autoRedaction, String(event.target.checked));
        }}
      />

      {error ? (
        <p className="text-destructive" role="alert" data-testid="redaction-error">
          {error}
        </p>
      ) : null}
    </div>
  );
}
