import { isPaidPlan } from '@xcreener/team-core';
import { Button, Input } from '@xcreener/ui';
import { setSetting } from '@/db';
import { useSettingsStore } from '@/modules/settings/store';
import { SettingsGroup, SettingsRow, SettingsToggle } from '@/shared/components/SettingsGroup';
import { SETTING_KEYS } from '@/shared/types/settings';
import { uploadBrandKitLogo } from '../api';
import { useTeamStore } from '../store';

export function BrandKitSection() {
  const activeWorkspace = useTeamStore((state) =>
    state.workspaces.find((workspace) => workspace.id === state.activeWorkspaceId)
  );
  const brandKit = useTeamStore((state) => state.brandKit);
  const saveBrandKit = useTeamStore((state) => state.saveBrandKit);
  const useTeamBrandKit = useSettingsStore((state) => state.useTeamBrandKit);
  const setUseTeamBrandKit = useSettingsStore((state) => state.setUseTeamBrandKit);

  if (!activeWorkspace) {
    return null;
  }

  if (!isPaidPlan(activeWorkspace.plan)) {
    return (
      <SettingsGroup>
        <SettingsRow
          label="Available with Team Starter and Team Pro"
          hint="A logo, a color and a watermark applied to every team export."
        />
      </SettingsGroup>
    );
  }

  const isAdmin = activeWorkspace.role === 'admin';
  const watermark = brandKit?.watermark ?? {};

  return (
    <div className="space-y-4">
      <SettingsGroup>
        <SettingsToggle
          id="use-team-brand-kit"
          label="Use the brand kit on my exports"
          checked={useTeamBrandKit}
          onChange={(checked) => {
            setUseTeamBrandKit(checked);
            void setSetting(SETTING_KEYS.useTeamBrandKit, String(checked));
          }}
        />
        {isAdmin || brandKit?.logoUrl ? (
          <SettingsRow label="Logo" htmlFor="brand-kit-logo">
            {brandKit?.logoUrl ? (
              <img src={brandKit.logoUrl} alt="Team logo" className="h-8 w-auto rounded-sm" />
            ) : null}
            {isAdmin ? (
              <input
                id="brand-kit-logo"
                type="file"
                accept="image/png,image/jpeg,image/webp,image/svg+xml"
                className="sg-focus-ring w-60 text-[13px] text-muted file:mr-2 file:h-8 file:rounded-md file:border-0 file:bg-fill file:px-3 file:font-medium file:text-foreground"
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  if (!file || !activeWorkspace) {
                    return;
                  }
                  void uploadBrandKitLogo(activeWorkspace.id, file).then(() =>
                    useTeamStore.getState().refreshBrandKit()
                  );
                }}
              />
            ) : null}
          </SettingsRow>
        ) : null}
        {isAdmin ? (
          <>
            <SettingsRow label="Primary color" htmlFor="brand-primary">
              <div className="w-28">
                <Input
                  id="brand-primary"
                  className="font-mono"
                  defaultValue={brandKit?.colors.primary ?? '#6366f1'}
                  onBlur={(event) => {
                    void saveBrandKit({
                      colors: { ...(brandKit?.colors ?? {}), primary: event.target.value },
                      fonts: brandKit?.fonts ?? {},
                      watermark: { ...watermark, enabled: true },
                    });
                  }}
                />
              </div>
            </SettingsRow>
            <SettingsRow label="Watermark name" htmlFor="brand-display-name">
              <div className="w-40">
                <Input
                  id="brand-display-name"
                  defaultValue={watermark.displayName ?? activeWorkspace.name}
                  onBlur={(event) => {
                    void saveBrandKit({
                      colors: brandKit?.colors ?? {},
                      fonts: brandKit?.fonts ?? {},
                      watermark: {
                        ...watermark,
                        enabled: true,
                        displayName: event.target.value,
                      },
                    });
                  }}
                />
              </div>
            </SettingsRow>
          </>
        ) : null}
      </SettingsGroup>
      {isAdmin ? (
        <Button
          type="button"
          size="sm"
          variant="secondary"
          className="text-[13px]"
          onClick={() =>
            void saveBrandKit({
              colors: brandKit?.colors ?? {},
              fonts: brandKit?.fonts ?? {},
              watermark: { ...watermark, enabled: true, opacity: watermark.opacity ?? 45 },
            })
          }
        >
          Save brand kit
        </Button>
      ) : (
        <p className="text-[13px] text-muted">
          Brand kit is managed by workspace admins.
          {brandKit?.updatedAt
            ? ` Last updated ${new Date(brandKit.updatedAt).toLocaleString()}.`
            : ''}
        </p>
      )}
    </div>
  );
}
