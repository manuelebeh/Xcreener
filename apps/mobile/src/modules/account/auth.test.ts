/** Characterization tests: they pin what sign-in and token refresh do today. */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  storage: new Map<string, string>(),
  openAuthSession: vi.fn(),
}));

vi.mock('expo-crypto', () => ({
  CryptoDigestAlgorithm: { SHA256: 'SHA-256' },
  CryptoEncoding: { BASE64: 'base64' },
  getRandomBytes: (length: number) => new Uint8Array(length).fill(1),
  digestStringAsync: async () => 'a+b/c==',
}));
vi.mock('expo-secure-store', () => ({
  getItemAsync: async (key: string) => mocks.storage.get(key) ?? null,
  setItemAsync: async (key: string, value: string) => {
    mocks.storage.set(key, value);
  },
  deleteItemAsync: async (key: string) => {
    mocks.storage.delete(key);
  },
}));
vi.mock('expo-web-browser', () => ({ openAuthSessionAsync: mocks.openAuthSession }));
vi.mock('./config', () => ({
  AUTH_REDIRECT_URI: 'xcreener://auth/callback',
  getAuth0Config: () => ({ domain: 'auth.test', clientId: 'client', audience: 'https://api.test' }),
}));

import { getValidAccessToken, signIn, signOut } from './auth';

const TOKENS_KEY = 'xcreener.auth.tokens';
const NOW = new Date('2026-12-31T12:00:00.000Z').getTime();
const STATE = '01'.repeat(16);
const fetchMock = vi.fn();

function respondWith(payload: unknown, ok = true) {
  fetchMock.mockResolvedValueOnce({ ok, json: async () => payload });
}

function callback(query: string) {
  mocks.openAuthSession.mockResolvedValueOnce({
    type: 'success',
    url: `xcreener://auth/callback?${query}`,
  });
}

function storeTokens(tokens: {
  accessToken: string;
  refreshToken: string | null;
  expiresAt: number | null;
}) {
  mocks.storage.set(TOKENS_KEY, JSON.stringify(tokens));
}

function storedTokens() {
  const raw = mocks.storage.get(TOKENS_KEY);
  return raw ? JSON.parse(raw) : null;
}

function sentBody() {
  return JSON.parse(fetchMock.mock.calls[0]?.[1].body);
}

beforeEach(() => {
  mocks.storage.clear();
  mocks.openAuthSession.mockReset();
  fetchMock.mockReset();
  vi.stubGlobal('fetch', fetchMock);
  vi.useFakeTimers({ now: NOW });
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('signIn', () => {
  it('opens Auth0 with PKCE and exchanges the code with the same verifier', async () => {
    callback(`code=abc&state=${STATE}`);
    respondWith({ access_token: 'access', refresh_token: 'refresh', expires_in: 3600 });

    await expect(signIn()).resolves.toBe(true);

    const url = new URL(mocks.openAuthSession.mock.calls[0]?.[0]);
    expect(url.origin + url.pathname).toBe('https://auth.test/authorize');
    expect(Object.fromEntries(url.searchParams)).toMatchObject({
      code_challenge: 'a-b_c',
      code_challenge_method: 'S256',
      state: STATE,
      audience: 'https://api.test',
      scope: 'openid profile email offline_access',
    });
    expect(fetchMock.mock.calls[0]?.[0]).toBe('https://auth.test/oauth/token');
    expect(sentBody()).toEqual({
      client_id: 'client',
      grant_type: 'authorization_code',
      code: 'abc',
      code_verifier: 'B'.repeat(64),
      redirect_uri: 'xcreener://auth/callback',
    });
    expect(storedTokens()).toEqual({
      accessToken: 'access',
      refreshToken: 'refresh',
      expiresAt: NOW + 3_600_000,
    });
  });

  it('resolves false and stores nothing when the user cancels', async () => {
    mocks.openAuthSession.mockResolvedValueOnce({ type: 'cancel' });
    await expect(signIn()).resolves.toBe(false);
    expect(fetchMock).not.toHaveBeenCalled();
    expect(storedTokens()).toBeNull();
  });

  it.each([
    ['another state', 'code=abc&state=forged'],
    ['no state', 'code=abc'],
    ['no code', `state=${STATE}`],
  ])('rejects a callback with %s', async (_name, query) => {
    callback(query);
    await expect(signIn()).rejects.toThrow('Invalid Auth0 callback');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('reports the Auth0 error description', async () => {
    callback('error=access_denied&error_description=Blocked');
    await expect(signIn()).rejects.toThrow('Blocked');
  });

  it('stores nothing when the token exchange fails', async () => {
    callback(`code=abc&state=${STATE}`);
    respondWith({}, false);
    await expect(signIn()).rejects.toThrow('Auth0 token request failed');
    expect(storedTokens()).toBeNull();
  });
});

describe('getValidAccessToken', () => {
  it('returns null when signed out or when the stored value is corrupt', async () => {
    await expect(getValidAccessToken()).resolves.toBeNull();
    mocks.storage.set(TOKENS_KEY, '{broken');
    await expect(getValidAccessToken()).resolves.toBeNull();
  });

  it.each([
    ['more than 30 seconds are left', NOW + 30_001],
    ['no expiry is known', null],
  ])('reuses the token when %s', async (_name, expiresAt) => {
    storeTokens({ accessToken: 'current', refreshToken: 'refresh', expiresAt });
    await expect(getValidAccessToken()).resolves.toBe('current');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('refreshes at 30 seconds and keeps the old refresh token when none comes back', async () => {
    storeTokens({ accessToken: 'old', refreshToken: 'refresh', expiresAt: NOW + 30_000 });
    respondWith({ access_token: 'new', expires_in: 60 });

    await expect(getValidAccessToken()).resolves.toBe('new');

    expect(sentBody()).toEqual({
      client_id: 'client',
      grant_type: 'refresh_token',
      refresh_token: 'refresh',
    });
    expect(storedTokens()).toEqual({
      accessToken: 'new',
      refreshToken: 'refresh',
      expiresAt: NOW + 60_000,
    });
  });

  it('stores a rotated refresh token', async () => {
    storeTokens({ accessToken: 'old', refreshToken: 'first', expiresAt: NOW });
    respondWith({ access_token: 'new', refresh_token: 'second', expires_in: 60 });
    await getValidAccessToken();
    expect(storedTokens()).toMatchObject({ refreshToken: 'second' });
  });

  it('returns null for an expired token without a refresh token', async () => {
    storeTokens({ accessToken: 'old', refreshToken: null, expiresAt: NOW });
    await expect(getValidAccessToken()).resolves.toBeNull();
  });

  it('returns null but keeps the stored tokens when the refresh fails', async () => {
    const tokens = { accessToken: 'old', refreshToken: 'refresh', expiresAt: NOW };
    storeTokens(tokens);
    respondWith({}, false);
    await expect(getValidAccessToken()).resolves.toBeNull();
    expect(storedTokens()).toEqual(tokens);
  });
});

it('signOut removes the stored tokens', async () => {
  storeTokens({ accessToken: 'a', refreshToken: 'r', expiresAt: null });
  await signOut();
  expect(storedTokens()).toBeNull();
});
