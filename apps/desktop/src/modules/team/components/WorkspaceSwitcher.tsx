import { Select } from '@xcreener/ui';
import { useTeamStore } from '../store';

interface WorkspaceSwitcherProps {
  disabled?: boolean;
}

export function WorkspaceSwitcher({ disabled }: WorkspaceSwitcherProps) {
  const workspaces = useTeamStore((state) => state.workspaces);
  const activeWorkspaceId = useTeamStore((state) => state.activeWorkspaceId);
  const setActiveWorkspace = useTeamStore((state) => state.setActiveWorkspace);

  return (
    <Select
      aria-label="Active workspace"
      className="mb-1 font-medium"
      value={activeWorkspaceId ?? ''}
      disabled={disabled}
      onChange={(event) => void setActiveWorkspace(event.target.value || null)}
    >
      <option value="">Personal</option>
      {workspaces.map((workspace) => (
        <option key={workspace.id} value={workspace.id}>
          {workspace.name}
        </option>
      ))}
    </Select>
  );
}
