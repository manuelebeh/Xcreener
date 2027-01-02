import type { StoredCapture } from '@/db/captures';
import { formatTime } from '../utils/format';
import { CaptureThumbnail } from './CaptureThumbnail';

interface HistoryCardProps {
  capture: StoredCapture;
  isSelected: boolean;
  onSelect: () => void;
  onOpen: () => void;
}

export function HistoryCard({ capture, isSelected, onSelect, onOpen }: HistoryCardProps) {
  return (
    <button
      type="button"
      className="sg-focus-ring block min-w-0 rounded-lg text-left text-[13px]"
      onClick={onSelect}
      onDoubleClick={onOpen}
      aria-pressed={isSelected}
      aria-label={`Show details of ${capture.filename}`}
      data-testid={`history-card-${capture.id}`}
    >
      <CaptureThumbnail capture={capture} selected={isSelected} />
      <span className="mt-2 flex items-baseline justify-between gap-2 px-0.5">
        <span className="truncate font-medium text-foreground">{capture.filename}</span>
        <span className="shrink-0 text-muted tabular-nums">{formatTime(capture.createdAt)}</span>
      </span>
      {capture.ocrSnippet ? (
        <span className="line-clamp-2 px-0.5 text-muted" data-testid="history-ocr-snippet">
          {capture.ocrSnippet}
        </span>
      ) : null}
    </button>
  );
}
