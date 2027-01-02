import { writeText } from '@tauri-apps/plugin-clipboard-manager';
import type { CollabDocumentState } from '@xcreener/collab-core';
import { canStartCheckout, isPaidPlan } from '@xcreener/team-core';
import { Button } from '@xcreener/ui';
import { useCallback, useEffect } from 'react';
import { isCloudConfigured } from '@/modules/cloud/config';
import { useCloudAuthStore } from '@/modules/cloud/store';
import { useExportRender } from '@/modules/export/hooks/useExportRender';
import { useTeamStore } from '@/modules/team/store';
import { createCollabDocument } from '../api';
import { useCollabStore } from '../store';
import { buildDocumentStateFromEditor } from '../syncAnnotations';

/** Who is in the live session, its link, and the way out of it. */
export function CollabSessionBar() {
  const document = useCollabStore((s) => s.document);
  const participants = useCollabStore((s) => s.participants);
  const connected = useCollabStore((s) => s.connected);
  const reconnecting = useCollabStore((s) => s.reconnecting);
  const statusMessage = useCollabStore((s) => s.statusMessage);
  const setDocumentId = useCollabStore((s) => s.setDocumentId);

  useEffect(() => {
    if (!statusMessage) {
      return;
    }
    const timer = setTimeout(() => useCollabStore.getState().setStatusMessage(null), 5000);
    return () => clearTimeout(timer);
  }, [statusMessage]);

  const copyLink = useCallback(async () => {
    const url = document?.collabUrl;
    if (!url) {
      return;
    }
    await writeText(url);
    useCollabStore.getState().setStatusMessage('Collaboration link copied');
  }, [document?.collabUrl]);

  const stopCollab = useCallback(() => {
    setDocumentId(null);
    useCollabStore.getState().reset();
  }, [setDocumentId]);

  const names = participants
    .map((participant) => participant.displayName ?? participant.email ?? 'Teammate')
    .join(', ');

  return (
    <div className="flex min-w-0 items-center gap-2 text-[13px]">
      <span className="truncate font-medium text-foreground" title={names}>
        {names}
      </span>
      <span className="shrink-0 text-muted" role="status">
        {reconnecting ? 'Reconnecting…' : (statusMessage ?? (connected ? '' : 'Not connected'))}
      </span>
      <Button
        type="button"
        size="sm"
        variant="secondary"
        className="h-6! px-2! text-[13px]"
        disabled={!document?.collabUrl}
        onClick={() => void copyLink()}
      >
        Copy web link
      </Button>
      <Button
        type="button"
        size="sm"
        variant="ghost"
        className="h-6! px-2! text-[13px]"
        onClick={stopCollab}
      >
        Stop
      </Button>
    </div>
  );
}

export function CollabBar() {
  const loading = useCollabStore((s) => s.starting);
  const statusMessage = useCollabStore((s) => s.statusMessage);
  const setDocumentId = useCollabStore((s) => s.setDocumentId);
  const startCheckout = useTeamStore((s) => s.startCheckout);
  const openBillingPortal = useTeamStore((s) => s.openBillingPortal);
  const billing = useTeamStore((s) => s.billing);
  const isAuthenticated = useCloudAuthStore((s) => s.isAuthenticated);
  const activeWorkspace = useTeamStore((s) =>
    s.workspaces.find((workspace) => workspace.id === s.activeWorkspaceId)
  );
  const { exportImage } = useExportRender();

  const startCollab = useCallback(async () => {
    if (!activeWorkspace || !isPaidPlan(activeWorkspace.plan)) {
      useCollabStore.getState().setStatusMessage('Collaboration requires a paid team workspace');
      return;
    }

    useCollabStore.setState({ starting: true });
    // Read before the first wait, with the image it goes with.
    const documentState = buildDocumentStateFromEditor() as CollabDocumentState;
    try {
      const { blob } = await exportImage('png', 0.92);
      const response = await createCollabDocument({
        screenshotBlob: blob,
        documentState,
        title: 'Collaboration session',
      });
      setDocumentId(response.id);
      useCollabStore.getState().setStatusMessage('Collaboration started');
    } catch (error) {
      useCollabStore
        .getState()
        .setStatusMessage(error instanceof Error ? error.message : 'Failed to start collaboration');
    } finally {
      useCollabStore.setState({ starting: false });
    }
  }, [activeWorkspace, exportImage, setDocumentId]);

  const upgrade = async (open: () => Promise<void>) => {
    try {
      await open();
    } catch (error) {
      useCollabStore
        .getState()
        .setStatusMessage(error instanceof Error ? error.message : 'Could not open billing');
    }
  };

  if (!isCloudConfigured() || !isAuthenticated) {
    return null;
  }

  return (
    <div className="space-y-2">
      <p className="text-sm font-medium text-foreground">Collaboration</p>

      {activeWorkspace && !isPaidPlan(activeWorkspace.plan) ? (
        <div className="space-y-2 rounded-md border border-border/80 bg-surface p-3">
          <p className="m-0 text-xs text-muted">
            Collaboration requires Team Starter or Team Pro. Upgrade your workspace in Settings,
            Plan and billing.
          </p>
          {activeWorkspace.role !== 'admin' ? null : canStartCheckout(
              activeWorkspace.plan,
              billing?.status
            ) ? (
            <Button
              type="button"
              size="sm"
              onClick={() => void upgrade(() => startCheckout('team_starter'))}
            >
              Upgrade workspace
            </Button>
          ) : (
            <Button type="button" size="sm" onClick={() => void upgrade(openBillingPortal)}>
              Manage subscription
            </Button>
          )}
        </div>
      ) : (
        <Button type="button" onClick={() => void startCollab()} disabled={loading}>
          {loading ? 'Starting…' : 'Start collaboration'}
        </Button>
      )}

      {statusMessage ? <p className="text-xs text-muted">{statusMessage}</p> : null}
    </div>
  );
}
