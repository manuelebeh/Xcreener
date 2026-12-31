import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({ openUrl: vi.fn(), windowOpen: vi.fn(), fetch: vi.fn() }));

vi.mock('@tauri-apps/plugin-opener', () => ({ openUrl: mocks.openUrl }));
vi.mock('@/modules/cloud/auth', () => ({ getValidAccessToken: async () => 'token' }));
vi.mock('@/modules/cloud/config', () => ({
  getApiUrl: () => 'https://api.test',
  isCloudConfigured: () => true,
}));
vi.mock('./headers', () => ({ getWorkspaceHeaders: () => ({}) }));
vi.mock('./brandKitCache', () => ({ cacheBrandKit: vi.fn(), loadCachedBrandKit: vi.fn() }));

import { useTeamStore } from './store';

function respond(status: number, body: object) {
  mocks.fetch.mockResolvedValueOnce(new Response(JSON.stringify(body), { status }));
}

describe('startCheckout', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.stubGlobal('fetch', mocks.fetch);
    vi.stubGlobal('window', { open: mocks.windowOpen });
    useTeamStore.setState({ activeWorkspaceId: 'ws' });
  });

  it('opens the checkout page', async () => {
    respond(200, { url: 'https://stripe.test/checkout' });
    await useTeamStore.getState().startCheckout('team_pro');
    expect(mocks.windowOpen).toHaveBeenCalledWith('https://stripe.test/checkout', '_blank');
  });

  it('opens the billing portal when a subscription already exists', async () => {
    respond(409, { error: 'exists' });
    respond(200, { url: 'https://stripe.test/portal' });
    await useTeamStore.getState().startCheckout('team_pro');
    expect(mocks.fetch.mock.calls[1]?.[0]).toBe('https://api.test/v1/workspaces/ws/billing/portal');
    expect(mocks.openUrl).toHaveBeenCalledWith('https://stripe.test/portal');
    expect(mocks.windowOpen).not.toHaveBeenCalled();
  });

  it('reports other failures', async () => {
    respond(503, { error: 'Stripe not configured' });
    await expect(useTeamStore.getState().startCheckout('team_pro')).rejects.toThrow(
      'Stripe not configured'
    );
    expect(mocks.openUrl).not.toHaveBeenCalled();
  });
});
