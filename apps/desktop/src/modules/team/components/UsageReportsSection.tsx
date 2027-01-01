import type { UsagePeriod, WorkspaceUsageResponse } from '@xcreener/team-core';
import { Button } from '@xcreener/ui';
import { useCallback, useEffect, useState } from 'react';
import { Segmented } from '@/shared/components/Segmented';
import { getWorkspaceUsage } from '../api';
import { useTeamStore } from '../store';

function formatBytes(bytes: number): string {
  if (bytes < 1024) {
    return `${bytes} B`;
  }
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }
  if (bytes < 1024 ** 3) {
    return `${(bytes / 1024 ** 2).toFixed(1)} MB`;
  }
  return `${(bytes / 1024 ** 3).toFixed(1)} GB`;
}

const PERIODS: { value: UsagePeriod; label: string }[] = [
  { value: '7d', label: '7 days' },
  { value: '30d', label: '30 days' },
  { value: '90d', label: '90 days' },
];

export function UsageReportsSection() {
  const activeWorkspace = useTeamStore((state) =>
    state.workspaces.find((workspace) => workspace.id === state.activeWorkspaceId)
  );

  const [period, setPeriod] = useState<UsagePeriod>('30d');
  const [usage, setUsage] = useState<WorkspaceUsageResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadUsage = useCallback(async () => {
    if (!activeWorkspace?.id) {
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const data = await getWorkspaceUsage(activeWorkspace.id, period);
      setUsage(data);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : String(loadError));
    } finally {
      setLoading(false);
    }
  }, [activeWorkspace?.id, period]);

  useEffect(() => {
    void loadUsage();
  }, [loadUsage]);

  if (activeWorkspace?.role !== 'admin') {
    return null;
  }

  const totals = usage
    ? [
        { label: 'Library captures', value: usage.totals.libraryCaptures },
        { label: 'Share links', value: usage.totals.shares },
        { label: 'API captures', value: usage.totals.apiCaptures },
        { label: 'Exports', value: usage.totals.exportCount },
        { label: 'Storage', value: formatBytes(usage.totals.storageBytes) },
      ]
    : [];

  return (
    <div className="space-y-4 text-[13px] text-foreground">
      <div className="w-70">
        <Segmented ariaLabel="Period" value={period} options={PERIODS} onChange={setPeriod} />
      </div>

      {loading && !usage ? <p className="text-muted">Loading usage…</p> : null}

      {usage ? (
        <>
          <dl className="grid grid-cols-5 rounded-lg border border-border bg-surface">
            {totals.map(({ label, value }) => (
              <div key={label} className="flex min-w-0 flex-col-reverse p-4">
                <dt className="text-muted">{label}</dt>
                <dd className="truncate text-xl font-bold tabular-nums">{value}</dd>
              </div>
            ))}
          </dl>

          {usage.byMember.length > 0 ? (
            <div className="overflow-hidden rounded-lg border border-border bg-surface">
              <table className="w-full text-right tabular-nums">
                <thead className="bg-background text-muted">
                  <tr>
                    <th className="px-4 py-2 text-left font-normal">Member</th>
                    <th className="px-4 py-2 font-normal">Captures</th>
                    <th className="px-4 py-2 font-normal">Links</th>
                    <th className="px-4 py-2 font-normal">Storage</th>
                  </tr>
                </thead>
                <tbody>
                  {usage.byMember.map((member) => (
                    <tr key={member.userId} className="border-t border-border">
                      <td className="px-4 py-2 text-left font-medium">
                        {member.email ?? member.userId.slice(0, 8)}
                      </td>
                      <td className="px-4 py-2">{member.libraryCaptures}</td>
                      <td className="px-4 py-2">{member.shares}</td>
                      <td className="px-4 py-2">{formatBytes(member.storageBytes)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-muted">No member activity in this period.</p>
          )}
        </>
      ) : null}

      {error ? (
        <div className="flex flex-wrap items-center gap-2">
          <p className="text-xs text-destructive" role="alert">
            {error}
          </p>
          <Button type="button" size="sm" variant="secondary" onClick={() => void loadUsage()}>
            Retry
          </Button>
        </div>
      ) : null}
    </div>
  );
}
