import type { ApiKeyResponse, CreateApiKeyResponse } from '@xcreener/api-core';
import { hasApiAccess } from '@xcreener/team-core';
import { Button, Input } from '@xcreener/ui';
import { useCallback, useEffect, useState } from 'react';
import { SettingsGroup, SettingsRow } from '@/shared/components/SettingsGroup';
import { createApiKey, listApiKeys, revokeApiKey } from '../api-keys';
import { useTeamStore } from '../store';

export function ApiKeysSection() {
  const activeWorkspace = useTeamStore((state) =>
    state.workspaces.find((workspace) => workspace.id === state.activeWorkspaceId)
  );

  const [keys, setKeys] = useState<ApiKeyResponse[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [newKeyName, setNewKeyName] = useState('');
  const [creating, setCreating] = useState(false);
  const [revealedKey, setRevealedKey] = useState<CreateApiKeyResponse | null>(null);

  const loadKeys = useCallback(async () => {
    if (!activeWorkspace?.id || !hasApiAccess(activeWorkspace.plan)) {
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const items = await listApiKeys(activeWorkspace.id);
      setKeys(items);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : String(loadError));
    } finally {
      setLoading(false);
    }
  }, [activeWorkspace?.id, activeWorkspace?.plan]);

  useEffect(() => {
    void loadKeys();
  }, [loadKeys]);

  if (activeWorkspace?.role !== 'admin') {
    return null;
  }

  if (!hasApiAccess(activeWorkspace.plan)) {
    return (
      <SettingsGroup>
        <SettingsRow
          label="Available with Team Pro"
          hint="API keys connect the VS Code, Figma and Notion plugins."
        />
      </SettingsGroup>
    );
  }

  async function handleCreateKey() {
    const name = newKeyName.trim();
    if (!name || !activeWorkspace) {
      return;
    }
    setCreating(true);
    setError(null);
    try {
      const created = await createApiKey(activeWorkspace.id, name);
      setRevealedKey(created);
      setNewKeyName('');
      await loadKeys();
    } catch (createError) {
      setError(createError instanceof Error ? createError.message : String(createError));
    } finally {
      setCreating(false);
    }
  }

  async function handleRevoke(keyId: string) {
    if (!activeWorkspace) {
      return;
    }
    setError(null);
    try {
      await revokeApiKey(activeWorkspace.id, keyId);
      await loadKeys();
    } catch (revokeError) {
      setError(revokeError instanceof Error ? revokeError.message : String(revokeError));
    }
  }

  async function copyRevealedKey() {
    if (!revealedKey) {
      return;
    }
    await navigator.clipboard.writeText(revealedKey.key);
  }

  return (
    <div className="space-y-3 text-[13px] text-foreground">
      <p className="text-muted">
        Create keys for plugins and automation. The full key is shown once on creation.
      </p>

      {revealedKey ? (
        <div className="space-y-2 rounded-lg bg-soft p-4">
          <p className="m-0 text-xs font-medium text-foreground">
            New API key. Copy it now, it is shown once.
          </p>
          <code className="block select-text break-all rounded-sm bg-surface px-2 py-1 text-xs">
            {revealedKey.key}
          </code>
          <div className="flex gap-2">
            <Button type="button" size="sm" onClick={() => void copyRevealedKey()}>
              Copy key
            </Button>
            <Button
              type="button"
              size="sm"
              variant="secondary"
              onClick={() => setRevealedKey(null)}
            >
              Dismiss
            </Button>
          </div>
        </div>
      ) : null}

      <div className="flex flex-wrap items-end gap-2">
        <label htmlFor="api-key-name" className="flex-1 text-sm">
          Key name
          <Input
            id="api-key-name"
            value={newKeyName}
            onChange={(event) => setNewKeyName(event.target.value)}
            placeholder="VS Code on my laptop"
            className="mt-1"
          />
        </label>
        <Button
          type="button"
          size="sm"
          disabled={creating || !newKeyName.trim()}
          onClick={() => void handleCreateKey()}
        >
          {creating ? 'Creating…' : 'Create key'}
        </Button>
      </div>

      {loading ? <p className="text-xs text-muted">Loading keys…</p> : null}

      {keys.length > 0 ? (
        <SettingsGroup>
          {keys.map((key) => (
            <SettingsRow
              key={key.id}
              label={key.name}
              hint={`${key.keyPrefix}… · created ${new Date(key.createdAt).toLocaleDateString()}${
                key.lastUsedAt
                  ? ` · last used ${new Date(key.lastUsedAt).toLocaleDateString()}`
                  : ''
              }`}
            >
              <Button
                type="button"
                size="sm"
                variant="secondary"
                className="text-[13px]"
                aria-label={`Revoke ${key.name}`}
                onClick={() => void handleRevoke(key.id)}
              >
                Revoke
              </Button>
            </SettingsRow>
          ))}
        </SettingsGroup>
      ) : (
        !loading && <p className="text-xs text-muted">No API keys yet.</p>
      )}

      {error ? (
        <p className="text-xs text-destructive" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
