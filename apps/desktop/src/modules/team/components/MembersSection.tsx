import { INVITATION_EXPIRY_DAYS } from '@xcreener/team-core';
import { Button, Input } from '@xcreener/ui';
import { useState } from 'react';
import { SettingsGroup, SettingsRow } from '@/shared/components/SettingsGroup';
import { useTeamStore } from '../store';
import { InviteMemberDialog } from './InviteMemberDialog';
import { MembersList } from './MembersList';

export function MembersSection() {
  const activeWorkspace = useTeamStore((state) =>
    state.workspaces.find((workspace) => workspace.id === state.activeWorkspaceId)
  );
  const renameWorkspace = useTeamStore((state) => state.renameWorkspace);
  const [renameDraft, setRenameDraft] = useState('');
  const [renaming, setRenaming] = useState(false);

  async function handleRenameWorkspace() {
    const name = (renameDraft.trim() || activeWorkspace?.name || '').trim();
    if (!name) {
      return;
    }
    setRenaming(true);
    try {
      await renameWorkspace(name);
      setRenameDraft('');
    } catch (renameError) {
      useTeamStore
        .getState()
        .setError(renameError instanceof Error ? renameError.message : String(renameError));
    } finally {
      setRenaming(false);
    }
  }

  if (!activeWorkspace) {
    return null;
  }

  const name = renameDraft.trim() || activeWorkspace.name;
  const isAdmin = activeWorkspace.role === 'admin';

  return (
    <>
      {isAdmin ? <InviteMemberDialog /> : null}
      <MembersList />
      <p className="text-[13px] text-muted">
        Viewers are free and unlimited. Invites expire after {INVITATION_EXPIRY_DAYS} days.
      </p>
      {isAdmin ? (
        <SettingsGroup title="Workspace">
          <SettingsRow label="Name" htmlFor="rename-workspace">
            <div className="w-60">
              <Input
                id="rename-workspace"
                value={renameDraft || activeWorkspace.name}
                onChange={(event) => setRenameDraft(event.target.value)}
              />
            </div>
            <Button
              type="button"
              size="sm"
              variant="secondary"
              className="text-[13px]"
              disabled={renaming || name === activeWorkspace.name}
              onClick={() => void handleRenameWorkspace()}
            >
              {renaming ? 'Saving…' : 'Rename'}
            </Button>
          </SettingsRow>
        </SettingsGroup>
      ) : null}
    </>
  );
}
