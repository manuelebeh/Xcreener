import { useCloudBackup } from '@/modules/export/hooks/useWhereabouts';
import { RecentCaptures } from '@/modules/history';
import { ImportButton } from '@/modules/import';
import { THIS_DEVICE } from '@/shared/lib/platform';
import { NewCaptureButton } from './NewCaptureButton';

const CORNERS = [
  'top-0 left-0 border-t-[3px] border-l-[3px]',
  'top-0 right-0 border-t-[3px] border-r-[3px]',
  'bottom-0 left-0 border-b-[3px] border-l-[3px]',
  'right-0 bottom-0 border-r-[3px] border-b-[3px]',
];

export function EditorEmptyState() {
  const backup = useCloudBackup();

  return (
    <div
      className="app-stage flex min-h-0 flex-1 overflow-auto p-6"
      data-testid="canvas-empty-state"
    >
      <div className="m-auto w-full max-w-[720px] space-y-5">
        <div className="relative flex flex-col items-center px-10 py-12 text-center">
          {CORNERS.map((corner) => (
            <span
              key={corner}
              aria-hidden="true"
              className={`absolute size-10 border-foreground ${corner}`}
            />
          ))}
          <h1 className="text-[28px] leading-[1.15] font-bold tracking-[-0.015em] text-foreground">
            Drop an image, or take a capture
          </h1>
          <p className="mt-4 mb-6 text-sm text-muted">
            Paste works too.{' '}
            {backup
              ? 'New captures are also saved to your cloud library.'
              : `The image stays on ${THIS_DEVICE}.`}
          </p>
          <div className="flex gap-2">
            <NewCaptureButton className="h-10 px-4" />
            <ImportButton className="h-10 bg-surface px-4 hover:bg-background" />
          </div>
        </div>
        <RecentCaptures />
      </div>
    </div>
  );
}
