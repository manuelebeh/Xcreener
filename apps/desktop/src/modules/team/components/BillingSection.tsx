import { canStartCheckout, MAX_MEMBERS_TEAM_STARTER } from '@xcreener/team-core';
import { Button } from '@xcreener/ui';
import { clsx } from 'clsx';
import { useState } from 'react';
import { SettingsGroup, SettingsRow } from '@/shared/components/SettingsGroup';
import { useTeamStore } from '../store';

const PLANS = [
  { id: 'free', name: 'Free', features: ['1 member', 'Personal cloud'] },
  {
    id: 'team_starter',
    name: 'Team Starter',
    features: [
      `${MAX_MEMBERS_TEAM_STARTER} editors or admins`,
      'Unlimited viewers',
      'Brand kit',
      'Collaboration',
    ],
  },
  {
    id: 'team_pro',
    name: 'Team Pro',
    features: ['Unlimited seats', 'API keys', 'SSO', 'Jira, Confluence, Teams'],
  },
] as const;

export function BillingSection() {
  const activeWorkspace = useTeamStore((state) =>
    state.workspaces.find((workspace) => workspace.id === state.activeWorkspaceId)
  );
  const billing = useTeamStore((state) => state.billing);
  const startCheckout = useTeamStore((state) => state.startCheckout);
  const openBillingPortal = useTeamStore((state) => state.openBillingPortal);
  const enableTeamSso = useTeamStore((state) => state.enableTeamSso);
  const ssoEnabled = useTeamStore((state) => state.ssoEnabled);
  const [portalLoading, setPortalLoading] = useState(false);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);

  if (activeWorkspace?.role !== 'admin') {
    return null;
  }

  async function handleCheckout(plan: 'team_starter' | 'team_pro') {
    setCheckoutError(null);
    try {
      await startCheckout(plan);
    } catch (error) {
      setCheckoutError(error instanceof Error ? error.message : 'Checkout failed');
    }
  }

  async function handlePortal() {
    setPortalLoading(true);
    setCheckoutError(null);
    try {
      await openBillingPortal();
    } catch (error) {
      setCheckoutError(error instanceof Error ? error.message : 'Could not open billing portal');
    } finally {
      setPortalLoading(false);
    }
  }

  const plan = billing?.plan ?? activeWorkspace.plan;
  const canUpgrade = canStartCheckout(activeWorkspace.plan, billing?.status);

  return (
    <div className="space-y-4 text-[13px] text-foreground">
      <div className="grid grid-cols-3 gap-4">
        {PLANS.map(({ id, name, features }) => {
          const isCurrent = plan === id;
          return (
            <section
              key={id}
              aria-current={isCurrent || undefined}
              className={clsx(
                'flex flex-col gap-3 rounded-lg border border-border bg-surface p-4',
                isCurrent && 'ring-2 ring-primary'
              )}
            >
              <h2 className="text-base font-bold">{name}</h2>
              {isCurrent ? (
                <p className="text-muted">
                  Your plan{billing?.status ? ` · ${billing.status.replaceAll('_', ' ')}` : ''}
                </p>
              ) : null}
              <ul className="list-disc space-y-1 pl-4">
                {features.map((feature) => (
                  <li key={feature}>{feature}</li>
                ))}
              </ul>
              {id !== 'free' && canUpgrade ? (
                <Button
                  type="button"
                  size="sm"
                  variant={id === 'team_starter' ? 'primary' : 'secondary'}
                  className="mt-auto self-start text-[13px]"
                  aria-label={`Upgrade to ${name}`}
                  onClick={() => void handleCheckout(id)}
                >
                  Upgrade
                </Button>
              ) : null}
            </section>
          );
        })}
      </div>

      {billing?.seatMismatch ? (
        <p className="text-destructive" role="alert">
          Fewer seats than editors and admins. Update subscription in Stripe.
        </p>
      ) : null}
      {checkoutError ? (
        <p className="text-destructive" role="alert">
          {checkoutError}
        </p>
      ) : null}

      <SettingsGroup>
        {billing?.status ? (
          <SettingsRow
            label={`${billing.seatCount} paid seat${billing.seatCount === 1 ? '' : 's'}, ${billing.memberCount} member${billing.memberCount === 1 ? '' : 's'}`}
            hint="Plan changes, payment details and invoices are in the billing portal."
          >
            <Button
              type="button"
              size="sm"
              variant="secondary"
              className="text-[13px]"
              disabled={portalLoading}
              onClick={() => void handlePortal()}
            >
              {portalLoading ? 'Opening…' : 'Manage subscription'}
            </Button>
          </SettingsRow>
        ) : null}
        <SettingsRow
          label="Single sign-on"
          hint={
            ssoEnabled
              ? 'Enabled for this workspace.'
              : 'Create an organization login for this workspace.'
          }
        >
          {activeWorkspace.plan !== 'team_pro' ? (
            <span className="rounded-sm bg-fill px-2 py-0.5 text-xs font-medium">Team Pro</span>
          ) : ssoEnabled ? null : (
            <Button
              type="button"
              size="sm"
              variant="secondary"
              className="text-[13px]"
              onClick={() => void enableTeamSso()}
            >
              Enable
            </Button>
          )}
        </SettingsRow>
      </SettingsGroup>
    </div>
  );
}
