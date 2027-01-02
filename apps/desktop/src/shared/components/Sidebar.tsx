import { clsx } from 'clsx';
import type { ReactNode } from 'react';
import { Icon, type IconName } from './Icon';

/** Left column of the Library and the Settings. */
export function Sidebar({ label, children }: { label: string; children: ReactNode }) {
  return (
    <nav
      aria-label={label}
      className="flex w-52 shrink-0 flex-col gap-5 overflow-y-auto border-r border-border px-2 py-4 text-[13px] text-foreground"
    >
      {children}
    </nav>
  );
}

interface SidebarGroupProps {
  title?: string;
  /** Small button at the end of the title. */
  action?: ReactNode;
  children: ReactNode;
}

export function SidebarGroup({ title, action, children }: SidebarGroupProps) {
  return (
    <div className="flex flex-col gap-0.5">
      {title ? (
        <div className="flex h-8 items-center justify-between pr-1 pl-3">
          <h2 className="font-bold">{title}</h2>
          {action}
        </div>
      ) : null}
      {children}
    </div>
  );
}

/** For a button or a link, so both look the same. */
export function sidebarItemClass(active: boolean): string {
  return clsx(
    'sg-focus-ring flex h-8 w-full shrink-0 items-center gap-2 rounded-md px-3 text-left font-medium transition-colors',
    active
      ? 'bg-fill text-foreground'
      : 'text-muted hover:bg-foreground/[0.05] hover:text-foreground'
  );
}

export function SidebarItemContent({
  icon,
  label,
  count,
  active,
}: {
  icon: IconName;
  label: string;
  count?: number;
  active: boolean;
}) {
  return (
    <>
      <Icon name={icon} className={clsx('size-4', active && 'text-primary')} />
      <span className="min-w-0 flex-1 truncate">{label}</span>
      {count === undefined ? null : <span className="tabular-nums">{count}</span>}
    </>
  );
}
