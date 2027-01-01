import { useCloudAuthStore } from '@/modules/cloud/store';
import { useEditorStore } from '@/modules/editor/store';
import { useSettingsStore } from '@/modules/settings/store';
import { useExportStore } from '../store';

/** New captures are uploaded to the user's cloud library as they are taken. */
export function useCloudBackup(): boolean {
  const enabled = useSettingsStore((s) => s.cloudLibrarySync);
  const signedIn = useCloudAuthStore((s) => s.isAuthenticated);
  return enabled && signedIn;
}

/** What we can say about the open capture. It may have left in an earlier session: never claim it did not. */
export function useWhereabouts(): 'shared' | 'backup' | 'local' {
  const captureId = useEditorStore((s) => s.captureId);
  const shared = useExportStore((s) => s.sharedCaptureIds.includes(captureId));
  const backup = useCloudBackup();
  return shared ? 'shared' : backup ? 'backup' : 'local';
}
