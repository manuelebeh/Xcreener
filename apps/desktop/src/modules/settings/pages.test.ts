import { describe, expect, it } from 'vitest';
import { resolvePage, workspacePages } from './pages';

describe('settings pages', () => {
  it('keeps billing, API keys and usage for admins', () => {
    expect(workspacePages({ role: 'admin' }, false)).toContain('billing');
    for (const role of ['editor', 'viewer'] as const) {
      expect(workspacePages({ role }, false)).toEqual(['members', 'brand-kit']);
    }
  });

  it('offers to create a workspace only to someone who has none', () => {
    expect(workspacePages(undefined, true)).toEqual(['workspace']);
    expect(workspacePages(undefined, false)).toEqual([]);
  });

  it('falls back to General for a page that is not available', () => {
    expect(resolvePage('billing', ['general', 'members'])).toBe('general');
    expect(resolvePage('members', ['general', 'members'])).toBe('members');
    expect(resolvePage(undefined, ['general'])).toBe('general');
  });
});
