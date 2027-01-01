import { clsx } from 'clsx';
import { useImportScreenshot } from '../hooks/useImportScreenshot';

export function ImportButton({
  className = 'h-8 px-3 hover:bg-foreground/[0.06]',
}: {
  className?: string;
}) {
  const { pickAndImport } = useImportScreenshot();

  return (
    <button
      type="button"
      className={clsx(
        'sg-focus-ring rounded-md text-[13px] font-medium text-foreground transition-colors',
        className
      )}
      title="Import a screenshot (or drop / paste an image)"
      data-testid="import-screenshot"
      onClick={() => void pickAndImport()}
    >
      Import
    </button>
  );
}
