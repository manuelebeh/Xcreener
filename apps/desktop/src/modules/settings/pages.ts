import type { WorkspaceResponse } from '@xcreener/team-core';
import type { IconName } from '@/shared/components/Icon';

export type SettingsPage =
  | 'general'
  | 'capture'
  | 'privacy'
  | 'text-recognition'
  | 'watermark'
  | 'account'
  | 'integrations'
  | 'workspace'
  | 'members'
  | 'brand-kit'
  | 'billing'
  | 'api-keys'
  | 'usage';

export const PAGE_TITLES: Record<SettingsPage, string> = {
  general: 'General',
  capture: 'Capture',
  privacy: 'Privacy',
  'text-recognition': 'Text recognition',
  watermark: 'Watermark',
  account: 'Account and cloud',
  integrations: 'Integrations',
  workspace: 'Create a workspace',
  members: 'Members',
  'brand-kit': 'Brand kit',
  billing: 'Plan and billing',
  'api-keys': 'API keys',
  usage: 'Usage',
};

export const PAGE_ICONS: Record<SettingsPage, IconName> = {
  general: 'sliders',
  capture: 'crop',
  privacy: 'lock',
  'text-recognition': 'text',
  watermark: 'highlight',
  account: 'user',
  integrations: 'share',
  workspace: 'plus',
  members: 'people',
  'brand-kit': 'star',
  billing: 'card',
  'api-keys': 'keyboard',
  usage: 'clock',
};

export const DEVICE_PAGES: SettingsPage[] = [
  'general',
  'capture',
  'privacy',
  'text-recognition',
  'watermark',
];

export const ACCOUNT_PAGES: SettingsPage[] = ['account', 'integrations'];

/** Workspace pages this person can act on: billing, keys and usage are for admins. */
export function workspacePages(
  workspace: Pick<WorkspaceResponse, 'role'> | undefined,
  /** True only once the list is loaded and empty: a member should not create a stray one. */
  hasNoWorkspace: boolean
): SettingsPage[] {
  if (!workspace) {
    return hasNoWorkspace ? ['workspace'] : [];
  }
  return workspace.role === 'admin'
    ? ['members', 'brand-kit', 'billing', 'api-keys', 'usage']
    : ['members', 'brand-kit'];
}

/** The page a URL asks for, or General when it is unknown or not available here. */
export function resolvePage(
  requested: string | undefined,
  available: SettingsPage[]
): SettingsPage {
  return available.find((page) => page === requested) ?? 'general';
}
