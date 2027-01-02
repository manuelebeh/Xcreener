import type { WorkspaceRole } from '@xcreener/team-core';
import { Button, Input } from '@xcreener/ui';
import { useState } from 'react';
import { useTeamStore } from '../store';
import { RoleSelect } from './RoleSelect';

export function InviteMemberDialog() {
  const inviteMember = useTeamStore((state) => state.inviteMember);
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<WorkspaceRole>('viewer');
  const [inviteUrl, setInviteUrl] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleInvite() {
    setIsLoading(true);
    setError(null);
    try {
      const url = await inviteMember(email.trim() || undefined, role);
      setInviteUrl(url);
      await navigator.clipboard.writeText(url);
    } catch (inviteError) {
      setError(inviteError instanceof Error ? inviteError.message : String(inviteError));
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="space-y-2 text-[13px]">
      <div className="flex flex-wrap gap-2">
        <div className="w-70">
          <Input
            type="email"
            aria-label="Email, optional"
            title="Only this address will be able to accept the invite"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="name@example.com (optional)"
          />
        </div>
        <div className="w-28">
          <RoleSelect ariaLabel="Role" value={role} onChange={setRole} />
        </div>
        <Button
          type="button"
          size="sm"
          className="text-[13px]"
          disabled={isLoading}
          onClick={() => void handleInvite()}
        >
          {isLoading ? 'Creating link…' : 'Copy invite link'}
        </Button>
      </div>
      {inviteUrl ? (
        <p className="text-success" role="status">
          Invite link copied. Send it to the person you are inviting.
        </p>
      ) : null}
      {error ? (
        <p className="text-destructive" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
