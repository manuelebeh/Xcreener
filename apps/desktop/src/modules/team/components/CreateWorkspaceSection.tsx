import { Button, Input } from '@xcreener/ui';
import { useState } from 'react';
import { SettingsGroup, SettingsRow } from '@/shared/components/SettingsGroup';
import { useTeamStore } from '../store';

export function CreateWorkspaceSection() {
  const createTeamWorkspace = useTeamStore((state) => state.createTeamWorkspace);
  const [newWorkspaceName, setNewWorkspaceName] = useState('');
  const [creating, setCreating] = useState(false);

  async function handleCreateWorkspace() {
    const name = newWorkspaceName.trim();
    if (!name) {
      return;
    }
    setCreating(true);
    try {
      await createTeamWorkspace(name);
      setNewWorkspaceName('');
    } catch (createError) {
      useTeamStore
        .getState()
        .setError(createError instanceof Error ? createError.message : String(createError));
    } finally {
      setCreating(false);
    }
  }

  return (
    <SettingsGroup description="Invite members and apply one brand kit to every export.">
      <SettingsRow label="Workspace name" htmlFor="new-workspace-name">
        <div className="w-60">
          <Input
            id="new-workspace-name"
            value={newWorkspaceName}
            onChange={(event) => setNewWorkspaceName(event.target.value)}
            placeholder="Acme Design"
          />
        </div>
        <Button
          type="button"
          size="sm"
          className="text-[13px]"
          disabled={creating || !newWorkspaceName.trim()}
          onClick={() => void handleCreateWorkspace()}
        >
          {creating ? 'Creating…' : 'Create'}
        </Button>
      </SettingsRow>
    </SettingsGroup>
  );
}
