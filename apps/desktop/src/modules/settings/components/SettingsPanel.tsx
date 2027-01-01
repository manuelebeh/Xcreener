import { type ReactNode, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { CloudAuthSection } from '@/modules/cloud/components/CloudAuthSection';
import { useCloudAuthStore } from '@/modules/cloud/store';
import { startPeriodicSync } from '@/modules/cloud/syncPull';
import { IntegrationsSection } from '@/modules/integrations/components/IntegrationsSection';
import { ApiKeysSection } from '@/modules/team/components/ApiKeysSection';
import { BillingSection } from '@/modules/team/components/BillingSection';
import { BrandKitSection } from '@/modules/team/components/BrandKitSection';
import { CreateWorkspaceSection } from '@/modules/team/components/CreateWorkspaceSection';
import { MembersSection } from '@/modules/team/components/MembersSection';
import { TeamOnboardingWizard } from '@/modules/team/components/TeamOnboardingWizard';
import { UsageReportsSection } from '@/modules/team/components/UsageReportsSection';
import { WorkspaceSwitcher } from '@/modules/team/components/WorkspaceSwitcher';
import { loadTeamOnboardingState, type TeamOnboardingStep } from '@/modules/team/onboarding';
import { useTeamStore } from '@/modules/team/store';
import {
  Sidebar,
  SidebarGroup,
  SidebarItemContent,
  sidebarItemClass,
} from '@/shared/components/Sidebar';
import { isMac } from '@/shared/lib/platform';
import {
  ACCOUNT_PAGES,
  DEVICE_PAGES,
  PAGE_ICONS,
  PAGE_TITLES,
  resolvePage,
  type SettingsPage,
  workspacePages,
} from '../pages';
import { CapturePage, GeneralPage, PrivacyPage, TextRecognitionPage } from './DevicePages';
import { WatermarkSection } from './WatermarkSection';

const PAGES: Record<SettingsPage, () => ReactNode> = {
  general: GeneralPage,
  capture: CapturePage,
  privacy: PrivacyPage,
  'text-recognition': TextRecognitionPage,
  watermark: WatermarkSection,
  account: CloudAuthSection,
  integrations: IntegrationsSection,
  workspace: CreateWorkspaceSection,
  members: MembersSection,
  'brand-kit': BrandKitSection,
  billing: BillingSection,
  'api-keys': ApiKeysSection,
  usage: UsageReportsSection,
};

function PageLinks({ pages, current }: { pages: SettingsPage[]; current: SettingsPage }) {
  return pages.map((page) => (
    <Link
      key={page}
      to={`/settings/${page}`}
      aria-current={page === current ? 'page' : undefined}
      className={sidebarItemClass(page === current)}
    >
      <SidebarItemContent
        icon={PAGE_ICONS[page]}
        label={PAGE_TITLES[page]}
        active={page === current}
      />
    </Link>
  ));
}

export function SettingsPanel() {
  const { page: requested } = useParams();
  const signedIn = useCloudAuthStore((s) => s.configured && s.isAuthenticated);
  const workspace = useTeamStore((s) => s.workspaces.find((w) => w.id === s.activeWorkspaceId));
  const workspaceCount = useTeamStore((s) => s.workspaces.length);
  const isLoading = useTeamStore((s) => s.isLoading);
  const teamError = useTeamStore((s) => s.error);
  const hydrate = useTeamStore((s) => s.hydrate);
  const [onboardingStep, setOnboardingStep] = useState<TeamOnboardingStep | null>(null);

  useEffect(() => {
    if (!signedIn) {
      return;
    }
    void hydrate();
    return startPeriodicSync(60_000);
  }, [signedIn, hydrate]);

  const hasNoWorkspace = !isLoading && !teamError && workspaceCount === 0;
  const teamPages = signedIn ? workspacePages(workspace, hasNoWorkspace) : [];
  const page = resolvePage(requested, [...DEVICE_PAGES, ...ACCOUNT_PAGES, ...teamPages]);
  const Page = PAGES[page];

  return (
    <>
      <Sidebar label="Settings">
        <SidebarGroup title={isMac ? 'This Mac' : 'This device'}>
          <PageLinks pages={DEVICE_PAGES} current={page} />
        </SidebarGroup>
        <SidebarGroup title="Your account">
          <PageLinks pages={ACCOUNT_PAGES} current={page} />
        </SidebarGroup>
        {signedIn ? (
          <SidebarGroup>
            <WorkspaceSwitcher disabled={isLoading} />
            <PageLinks pages={teamPages} current={page} />
            <button
              type="button"
              className={sidebarItemClass(false)}
              onClick={() => {
                void loadTeamOnboardingState().then((state) => setOnboardingStep(state.step));
              }}
            >
              <SidebarItemContent icon="list" label="Setup guide" active={false} />
            </button>
            {teamError ? (
              <div className="px-3 pt-2 text-xs">
                <p className="text-destructive" role="alert">
                  {teamError}
                </p>
                <button
                  type="button"
                  className="sg-focus-ring rounded-sm font-medium text-primary"
                  onClick={() => void hydrate()}
                >
                  Retry
                </button>
              </div>
            ) : null}
          </SidebarGroup>
        ) : null}
      </Sidebar>

      <div className="min-w-0 flex-1 overflow-y-auto px-6 py-5">
        <div className="mx-auto max-w-[800px] space-y-5">
          <h1 className="text-xl leading-8 font-bold text-foreground">{PAGE_TITLES[page]}</h1>
          <Page />
        </div>
      </div>

      <TeamOnboardingWizard
        open={onboardingStep !== null}
        initialStep={onboardingStep ?? 'welcome'}
        onClose={() => setOnboardingStep(null)}
        onCompleted={() => setOnboardingStep(null)}
      />
    </>
  );
}
