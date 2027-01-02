import { Button } from '@xcreener/ui';
import type { ReactNode } from 'react';

interface TemplateCardProps {
  name: string;
  hint: string;
  action: string;
  disabled?: boolean;
  error?: string;
  onAction: () => void;
  /** The preview. */
  children: ReactNode;
}

export function TemplateCard({
  name,
  hint,
  action,
  disabled,
  error,
  onAction,
  children,
}: TemplateCardProps) {
  return (
    <li className="min-w-0 space-y-3 text-[13px]">
      <div className="relative aspect-[4/3] overflow-hidden rounded-lg bg-stage">
        {/* Absolute, so that WebKit gives a height to the preview's max-height. */}
        <div className="absolute inset-4 flex items-center justify-center">{children}</div>
      </div>
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <h3 className="truncate text-sm font-bold text-foreground">{name}</h3>
          <p className="truncate text-muted">{hint}</p>
        </div>
        <Button
          type="button"
          size="sm"
          variant="secondary"
          className="text-[13px]"
          aria-label={`${action} ${name}`}
          disabled={disabled}
          onClick={onAction}
        >
          {action}
        </Button>
      </div>
      {error ? (
        <p className="text-destructive" role="alert">
          {error}
        </p>
      ) : null}
    </li>
  );
}
