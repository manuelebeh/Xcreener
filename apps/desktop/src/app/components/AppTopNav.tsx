import { clsx } from 'clsx';
import { NavLink } from 'react-router-dom';
import { NotificationsBell } from '@/modules/collab/components/NotificationsBell';
import { ImportButton } from '@/modules/import';
import { Icon } from '@/shared/components/Icon';
import { Mark } from '@/shared/components/Mark';
import { TitleBar } from '@/shared/components/TitleBar';
import { isMac } from '@/shared/lib/platform';
import { CaptureTabs } from './CaptureTabs';
import { NewCaptureButton } from './NewCaptureButton';

const NAV_ITEMS = [
  { to: '/history', label: 'Library', icon: 'folder' },
  { to: '/templates', label: 'Templates', icon: 'grid' },
] as const;

const navLinkClass = ({ isActive }: { isActive: boolean }) =>
  clsx(
    'sg-focus-ring flex h-8 items-center gap-2 rounded-md px-3 text-[13px] font-medium transition-colors',
    isActive
      ? 'bg-fill text-foreground'
      : 'text-muted hover:bg-foreground/[0.05] hover:text-foreground'
  );

export function AppTopNav() {
  return (
    <TitleBar>
      {isMac ? null : <Mark />}
      <nav className="flex shrink-0 items-center gap-1" aria-label="Main navigation">
        {NAV_ITEMS.map((item) => (
          <NavLink key={item.to} to={item.to} title={item.label} className={navLinkClass}>
            <Icon name={item.icon} />
            <span className="max-lg:sr-only">{item.label}</span>
          </NavLink>
        ))}
      </nav>
      <div className="h-5 w-px shrink-0 bg-border" aria-hidden="true" />
      <CaptureTabs />

      <div className="ml-auto flex shrink-0 items-center gap-2">
        <ImportButton />
        <NewCaptureButton />
        <NotificationsBell />
        <NavLink
          to="/settings"
          aria-label="Settings"
          title="Settings"
          className={({ isActive }) =>
            clsx(
              'sg-focus-ring flex size-8 items-center justify-center rounded-md text-foreground transition-colors',
              isActive ? 'bg-fill' : 'hover:bg-foreground/[0.06]'
            )
          }
        >
          <Icon name="sliders" className="size-[18px]" />
        </NavLink>
      </div>
    </TitleBar>
  );
}
