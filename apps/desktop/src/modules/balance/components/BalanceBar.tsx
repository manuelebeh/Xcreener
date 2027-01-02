import { type ReactNode, useEffect } from 'react';
import { useEditorStore } from '@/modules/editor/store';
import { SliderField } from '@/shared/components/SliderField';
import { SwitchField } from '@/shared/components/Switch';
import { useBalance } from '../hooks/useBalance';
import { useBalanceStore } from '../store';

/** `children` sits between the inset and the margins, where the inspector wants them. */
export function BalanceBar({ children }: { children?: ReactNode }) {
  const screenshot = useEditorStore((s) => s.screenshot);
  const status = useBalanceStore((s) => s.status);
  const error = useBalanceStore((s) => s.error);
  const balance = useBalanceStore((s) => s.balance);
  const analysis = useBalanceStore((s) => s.analysis);
  const inset = useBalanceStore((s) => s.inset);
  const insetColor = useBalanceStore((s) => s.insetColor);
  const { prepare, update } = useBalance();

  useEffect(() => {
    if (!screenshot) {
      useBalanceStore.getState().reset();
    } else if (screenshot !== useBalanceStore.getState().output) {
      void prepare(screenshot);
    }
  }, [prepare, screenshot]);

  if (!screenshot) {
    return null;
  }

  return (
    <div className="w-full space-y-4" data-testid="balance-bar">
      <SliderField
        label="Inset"
        readout={`${inset} px`}
        value={inset}
        min={0}
        max={200}
        disabled={status !== 'ready'}
        onChange={(next) => void update({ inset: next })}
      />

      {inset > 0 ? (
        <div className="flex items-center justify-between gap-2">
          <label htmlFor="balance-inset-color" className="text-[13px] text-foreground">
            Inset color
          </label>
          <input
            id="balance-inset-color"
            type="color"
            value={insetColor}
            onChange={(event) => void update({ insetColor: event.target.value })}
            className="sg-focus-ring h-8 w-12 cursor-pointer rounded-md border border-border bg-transparent"
          />
        </div>
      ) : null}

      {children}

      <div className="space-y-1">
        <SwitchField
          label="Equal margins"
          title="Centers the content by trimming every margin to the smallest one"
          checked={balance}
          disabled={!analysis}
          onChange={(event) => void update({ balance: event.target.checked })}
          data-testid="balance-toggle"
        />

        {status === 'analyzing' || (status === 'ready' && !analysis && !error) ? (
          <p className="text-xs text-muted" role="status">
            Detecting background…
          </p>
        ) : null}

        {error ? (
          <p className="text-xs text-muted" data-testid="balance-error">
            Equal margins unavailable for this capture: {error.toLowerCase()}.
          </p>
        ) : null}
      </div>
    </div>
  );
}
