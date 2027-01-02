import { Image } from '@tauri-apps/api/image';
import { writeImage } from '@tauri-apps/plugin-clipboard-manager';
import { Button } from '@xcreener/ui';
import { useEffect, useState } from 'react';
import type { StoredCapture } from '@/db/captures';
import {
  addCaptureToCollection,
  getCaptureCollectionIds,
  removeCaptureFromCollection,
  type StoredCollection,
} from '@/db/collections';
import { useHistoryStore } from '../store';
import { readCaptureBytes } from '../utils/captureFiles';
import { formatCaptureDimensions, formatDay, formatTime, isVideoCapture } from '../utils/format';
import { CaptureThumbnail } from './CaptureThumbnail';

interface HistoryPreviewProps {
  capture: StoredCapture;
  collections: StoredCollection[];
  isOpening: boolean;
  onOpen: () => void;
  onDelete: () => void;
  onAddTag: (tag: string) => void;
}

/** Details of the selected capture. Mount it with the capture id as key. */
export function HistoryPreview({
  capture,
  collections,
  isOpening,
  onOpen,
  onDelete,
  onAddTag,
}: HistoryPreviewProps) {
  const [tagDraft, setTagDraft] = useState('');
  /** Null until read. A capture can be in several collections. */
  const [collectionIds, setCollectionIds] = useState<number[] | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const isVideo = isVideoCapture(capture.format);

  useEffect(() => {
    let cancelled = false;
    void getCaptureCollectionIds(capture.id)
      .then((ids) => {
        if (!cancelled) {
          setCollectionIds(ids);
        }
      })
      .catch((error) => console.error('[Xcreener] Failed to read collections', error));
    return () => {
      cancelled = true;
    };
  }, [capture.id]);

  const report = (error: unknown) =>
    setMessage(error instanceof Error ? error.message : String(error));

  async function handleCopy() {
    try {
      await writeImage(await Image.fromBytes(await readCaptureBytes(capture.filepath)));
      setMessage('Copied to clipboard');
    } catch (error) {
      report(error);
    }
  }

  async function toggleCollection(ids: number[], id: number) {
    try {
      if (ids.includes(id)) {
        await removeCaptureFromCollection(capture.id, id);
        setCollectionIds(ids.filter((item) => item !== id));
      } else {
        await addCaptureToCollection(capture.id, id);
        setCollectionIds([...ids, id]);
      }
      useHistoryStore.setState((state) => ({ membershipRevision: state.membershipRevision + 1 }));
    } catch (error) {
      report(error);
    }
  }

  return (
    <aside
      aria-label="Capture details"
      className="flex w-70 shrink-0 flex-col gap-4 overflow-y-auto border-l border-border bg-surface px-4 py-4 text-[13px] text-foreground"
      data-testid="history-preview"
    >
      <CaptureThumbnail capture={capture} fullSize />
      <div>
        <h2 className="text-sm font-bold break-words">{capture.filename}</h2>
        <p className="text-muted">
          {formatDay(capture.createdAt)} {formatTime(capture.createdAt)} ·{' '}
          {capture.format.toUpperCase()} · {formatCaptureDimensions(capture.width, capture.height)}
        </p>
      </div>
      <div className="flex gap-2">
        <Button
          type="button"
          className="h-9! flex-1 text-[13px]"
          disabled={isOpening}
          onClick={onOpen}
          data-testid="history-open-button"
        >
          {isOpening ? 'Opening…' : isVideo ? 'Open file' : 'Open in editor'}
        </Button>
        {isVideo ? null : (
          <Button
            type="button"
            variant="secondary"
            className="h-9! px-3 text-[13px]"
            onClick={() => void handleCopy()}
          >
            Copy
          </Button>
        )}
      </div>
      {message ? (
        <p className="text-muted" role="status">
          {message}
        </p>
      ) : null}

      {capture.ocrText?.trim() ? (
        <section className="space-y-2">
          <h3 className="font-bold">Text found</h3>
          <p className="line-clamp-6 leading-5 break-words text-muted select-text">
            {capture.ocrText}
          </p>
        </section>
      ) : null}

      <section className="space-y-2">
        <h3 className="font-bold">Tags</h3>
        <form
          className="flex flex-wrap items-center gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            if (tagDraft.trim()) {
              onAddTag(tagDraft.trim());
              setTagDraft('');
            }
          }}
        >
          {capture.tags.map((tag) => (
            <span
              key={tag}
              className="flex h-6 items-center rounded-sm bg-fill px-2 text-xs font-medium"
            >
              {tag}
            </span>
          ))}
          <input
            value={tagDraft}
            onChange={(event) => setTagDraft(event.target.value)}
            placeholder="Add a tag"
            aria-label="Add a tag"
            className="sg-focus-ring h-6! w-24 rounded-md border border-border bg-surface px-3 text-xs! placeholder:text-muted"
          />
        </form>
      </section>

      {collections.length > 0 && collectionIds ? (
        <fieldset className="mx-0 min-w-0 space-y-2 border-0 p-0">
          <legend className="mb-2 p-0 font-bold">Collections</legend>
          {collections.map((collection) => (
            <label key={collection.id} className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={collectionIds.includes(collection.id)}
                onChange={() => void toggleCollection(collectionIds, collection.id)}
                className="sg-focus-ring size-4 accent-primary"
              />
              <span className="truncate">{collection.name}</span>
            </label>
          ))}
        </fieldset>
      ) : null}

      <button
        type="button"
        className="sg-focus-ring mt-auto -ml-3 h-8 shrink-0 self-start rounded-md px-3 font-medium text-destructive hover:bg-destructive/10"
        onClick={onDelete}
        data-testid="history-delete-button"
      >
        Delete capture
      </button>
    </aside>
  );
}
