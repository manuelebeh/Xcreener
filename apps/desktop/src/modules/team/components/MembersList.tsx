import { can } from '@xcreener/team-core';
import { Button } from '@xcreener/ui';
import { useTeamStore } from '../store';
import { RoleSelect } from './RoleSelect';

export function MembersList() {
  const activeWorkspace = useTeamStore((state) =>
    state.workspaces.find((workspace) => workspace.id === state.activeWorkspaceId)
  );
  const members = useTeamStore((state) => state.members);
  const isLoading = useTeamStore((state) => state.isLoading);
  const error = useTeamStore((state) => state.error);
  const changeMemberRole = useTeamStore((state) => state.changeMemberRole);
  const removeTeamMember = useTeamStore((state) => state.removeTeamMember);
  const refreshMembers = useTeamStore((state) => state.refreshMembers);
  const isAdmin = activeWorkspace?.role === 'admin';

  if (!activeWorkspace) {
    return null;
  }

  return (
    <div className="space-y-2 text-[13px]">
      {members.length === 0 ? (
        <p className="text-muted">
          {isLoading ? 'Loading members…' : 'No members yet. Invite someone to get started.'}
        </p>
      ) : (
        <div className="overflow-hidden rounded-lg border border-border bg-surface">
          <table className="w-full text-left text-foreground">
            <thead className="bg-background text-muted">
              <tr>
                <th className="px-4 py-2 font-normal">Member</th>
                <th className="px-4 py-2 font-normal">Joined</th>
                <th className="px-4 py-2 font-normal">Role</th>
                <th className="px-4 py-2">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {members.map((member) => {
                const name = member.email ?? member.userId.slice(0, 8);
                const editable = isAdmin && can('admin', 'members:update');
                return (
                  <tr key={member.userId} className="h-13 border-t border-border">
                    <td className="max-w-80 truncate px-4 font-medium">{name}</td>
                    <td className="px-4 whitespace-nowrap">
                      {new Date(member.joinedAt).toLocaleDateString(undefined, {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </td>
                    <td className="w-40 px-4">
                      {editable ? (
                        <RoleSelect
                          ariaLabel={`Role of ${name}`}
                          value={member.role}
                          onChange={(role) => void changeMemberRole(member.userId, role)}
                        />
                      ) : (
                        <span className="capitalize">{member.role}</span>
                      )}
                    </td>
                    <td className="px-4 text-right">
                      {editable ? (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="text-[13px]"
                          aria-label={`Remove ${name}`}
                          onClick={() => void removeTeamMember(member.userId)}
                        >
                          Remove
                        </Button>
                      ) : null}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      {error ? (
        <div className="flex flex-wrap items-center gap-2">
          <p className="text-xs text-destructive" role="alert">
            {error}
          </p>
          <Button type="button" size="sm" variant="secondary" onClick={() => void refreshMembers()}>
            Retry
          </Button>
        </div>
      ) : null}
    </div>
  );
}
