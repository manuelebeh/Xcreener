import type { WorkspaceRole } from '@xcreener/team-core';
import { Select } from '@xcreener/ui';

const ROLE_LABELS: Record<WorkspaceRole, string> = {
  admin: 'Admin',
  editor: 'Editor',
  viewer: 'Viewer',
};

interface RoleSelectProps {
  value: WorkspaceRole;
  onChange: (role: WorkspaceRole) => void;
  disabled?: boolean;
  ariaLabel?: string;
}

export function RoleSelect({ value, onChange, disabled, ariaLabel }: RoleSelectProps) {
  return (
    <Select
      aria-label={ariaLabel}
      value={value}
      disabled={disabled}
      onChange={(event) => onChange(event.target.value as WorkspaceRole)}
    >
      {(Object.keys(ROLE_LABELS) as WorkspaceRole[]).map((role) => (
        <option key={role} value={role}>
          {ROLE_LABELS[role]}
        </option>
      ))}
    </Select>
  );
}
