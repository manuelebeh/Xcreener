import { useImportScreenshot } from '../hooks/useImportScreenshot';

export function ImportButton() {
  const { pickAndImport } = useImportScreenshot();

  return (
    <button
      type="button"
      className="sg-focus-ring rounded-[5px] px-3 py-1 text-[13px] font-medium text-muted transition-colors hover:text-foreground"
      title="Import a screenshot (or drop / paste an image)"
      data-testid="import-screenshot"
      onClick={() => void pickAndImport()}
    >
      Import
    </button>
  );
}
