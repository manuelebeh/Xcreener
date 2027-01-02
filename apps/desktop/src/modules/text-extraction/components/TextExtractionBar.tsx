import { Button } from '@xcreener/ui';
import { useEditorStore } from '@/modules/editor/store';
import { useCopyExtractedText } from '../hooks/useCopyExtractedText';
import { useTextExtractionStore } from '../store';

export function TextExtractionBar() {
  const screenshot = useEditorStore((s) => s.screenshot);
  const status = useTextExtractionStore((s) => s.status);
  const lines = useTextExtractionStore((s) => s.lines);
  const error = useTextExtractionStore((s) => s.error);
  const lastCopiedText = useTextExtractionStore((s) => s.lastCopiedText);
  const { copyAll } = useCopyExtractedText();

  if (!screenshot) {
    return null;
  }

  const actions =
    lines.length > 0 ? (
      <Button
        type="button"
        size="sm"
        variant="secondary"
        className="text-[13px]"
        onClick={() => void copyAll()}
        data-testid="text-extraction-copy-all-button"
      >
        Copy all
      </Button>
    ) : null;

  return (
    <div className="w-full space-y-2" data-testid="text-extraction-bar">
      <div className="flex min-h-8 items-center justify-between gap-2">
        <h3 className="text-[13px] font-bold text-foreground">Text in the capture</h3>
        {actions}
      </div>

      {status === 'scanning' ? (
        <p className="text-[13px] text-muted" role="status">
          Reading text…
        </p>
      ) : null}

      {status === 'ready' && lines.length > 0 ? (
        <p className="text-[13px] text-muted" data-testid="text-extraction-count">
          {lines.length} line{lines.length === 1 ? '' : 's'} detected. Select text on the capture to
          copy part of it.
        </p>
      ) : null}

      {status === 'ready' && lines.length === 0 ? (
        <p className="text-[13px] text-muted">No text detected in this capture.</p>
      ) : null}

      {lastCopiedText ? (
        <p className="text-[13px] text-primary" data-testid="text-extraction-copy-status">
          Copied to clipboard
        </p>
      ) : null}

      {error ? (
        <p className="text-[13px] text-destructive" data-testid="text-extraction-error">
          {error}
        </p>
      ) : null}
    </div>
  );
}
