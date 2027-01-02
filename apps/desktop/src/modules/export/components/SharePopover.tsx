import { SHARE_EXPIRY_LABELS, SHARE_EXPIRY_OPTIONS, type ShareExpiry } from '@xcreener/cloud-core';
import {
  INTEGRATION_LABELS,
  INTEGRATION_PROVIDERS,
  type IntegrationProvider,
  isEnterpriseIntegrationProvider,
} from '@xcreener/integrations-core';
import { clsx } from 'clsx';
import { useLayoutEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import type { IntegrationConnectionState } from '@/modules/integrations/store';
import { hasEnterpriseIntegrationsAccess } from '@/modules/licensing/premiumAccess';
import { useTeamStore } from '@/modules/team/store';
import { Segmented } from '@/shared/components/Segmented';

const EXPIRY_OPTIONS = SHARE_EXPIRY_OPTIONS.map((value) => ({
  value,
  label: SHARE_EXPIRY_LABELS[value].replace(/ hours?/, ' h'),
}));

interface SharePopoverProps {
  expiry: ShareExpiry;
  onExpiryChange: (expiry: ShareExpiry) => void;
  busy: boolean;
  isAuthenticated: boolean;
  connections: IntegrationConnectionState[];
  onShare: () => void;
  onSend: (provider: IntegrationProvider) => void;
  onClose: () => void;
}

/** Everything that sends the image off the computer, in one place. Opens beside the inspector. */
export function SharePopover({
  expiry,
  onExpiryChange,
  busy,
  isAuthenticated,
  connections,
  onShare,
  onSend,
  onClose,
}: SharePopoverProps) {
  const isAdmin = useTeamStore(
    (s) => s.workspaces.find((item) => item.id === s.activeWorkspaceId)?.role === 'admin'
  );
  const dialogRef = useRef<HTMLDivElement>(null);

  // Focus moves in on open, and back to the Share button if it is still inside on close.
  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    const opener = document.activeElement;
    dialog?.focus();
    return () => {
      if (opener instanceof HTMLElement && dialog?.contains(document.activeElement)) {
        opener.focus();
      }
    };
  }, []);

  const rowClass =
    'sg-focus-ring flex h-9 w-full items-center justify-between gap-3 border-t border-border px-0.5 text-left hover:bg-foreground/[0.04] disabled:hover:bg-transparent';

  return (
    <div
      ref={dialogRef}
      role="dialog"
      tabIndex={-1}
      aria-label="Share"
      className="absolute right-full bottom-3.5 z-30 mr-4 max-h-[calc(100vh-5rem)] outline-none w-[400px] space-y-4 overflow-y-auto rounded-lg border border-border bg-surface p-4 text-[13px] text-foreground shadow-[0_18px_50px_rgb(0_0_0/0.2),0_2px_6px_rgb(0_0_0/0.13)]"
      data-testid="share-popover"
    >
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-bold">Share</h3>
        <button
          type="button"
          aria-label="Close"
          className="sg-focus-ring size-8 rounded-md font-medium hover:bg-foreground/[0.06]"
          onClick={onClose}
        >
          ×
        </button>
      </div>

      <p className="rounded-md bg-out-soft px-3 py-2 text-out-ink">
        Uploading sends this image, with your edits, to Xcreener cloud.
      </p>

      {isAuthenticated ? (
        <div className="space-y-2">
          <p className="font-bold">Link expires after</p>
          <Segmented
            ariaLabel="Link expires after"
            value={expiry}
            options={EXPIRY_OPTIONS}
            onChange={onExpiryChange}
          />
          <button
            type="button"
            disabled={busy}
            className="sg-focus-ring mt-2 h-9 w-full rounded-md bg-out font-medium text-out-foreground transition-opacity hover:opacity-90 disabled:opacity-50"
            onClick={onShare}
            data-testid="export-share-button"
          >
            {busy ? 'Uploading…' : 'Upload and copy link'}
          </button>
        </div>
      ) : (
        <p>
          <Link to="/settings/account" className="font-medium text-primary">
            Sign in to Xcreener cloud
          </Link>{' '}
          to create links.
        </p>
      )}

      <div>
        <p className="pb-2 font-bold">Send to</p>
        {INTEGRATION_PROVIDERS.map((provider) => {
          const connection = connections.find((item) => item.provider === provider);
          const label = <span className="font-medium">{INTEGRATION_LABELS[provider]}</span>;
          if (isEnterpriseIntegrationProvider(provider) && !hasEnterpriseIntegrationsAccess()) {
            const plan = <span className="text-muted">Team Pro</span>;
            // Only workspace admins have a billing page.
            return isAdmin ? (
              <Link key={provider} to="/settings/billing" className={rowClass}>
                {label}
                {plan}
              </Link>
            ) : (
              <div key={provider} className={clsx(rowClass, 'hover:bg-transparent')}>
                {label}
                {plan}
              </div>
            );
          }
          if (!connection?.connected) {
            return (
              <Link key={provider} to="/settings/integrations" className={rowClass}>
                {label}
                <span className="text-muted">Connect</span>
              </Link>
            );
          }
          return (
            <button
              key={provider}
              type="button"
              disabled={busy}
              className={rowClass}
              onClick={() => onSend(provider)}
              data-testid={`export-send-${provider}`}
            >
              {label}
              <span className="truncate text-muted">{connection.accountLabel ?? 'Connected'}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
