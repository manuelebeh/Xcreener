import { useCallback } from 'react';
import { type StoredCapture, updateCaptureTags } from '@/db/captures';
import { createCollection } from '@/db/collections';
import { useSettingsStore } from '@/modules/settings/store';
import { SearchField } from '@/shared/components/SearchField';
import { isMac } from '@/shared/lib/platform';
import { formatShortcut } from '@/shared/lib/shortcut';
import { useDeferredDelete } from '../hooks/useDeferredDelete';
import { useHistoryLoader } from '../hooks/useHistoryLoader';
import { useLibraryOverview } from '../hooks/useLibraryOverview';
import { useOpenCapture } from '../hooks/useOpenCapture';
import { useHistoryStore } from '../store';
import { isOfKind } from '../utils/format';
import { DeleteUndoToast } from './DeleteUndoToast';
import { HistoryGrid } from './HistoryGrid';
import { HistoryPreview } from './HistoryPreview';
import { LibrarySidebar } from './LibrarySidebar';

export function HistoryView() {
  useHistoryLoader();

  const loaded = useHistoryStore((s) => s.captures);
  const sourceFilter = useHistoryStore((s) => s.sourceFilter);
  const kind = useHistoryStore((s) => s.kind);
  const cloudItems = useHistoryStore((s) => s.cloudItems);
  const collections = useHistoryStore((s) => s.collections);
  const searchQuery = useHistoryStore((s) => s.searchQuery);
  const activeTag = useHistoryStore((s) => s.activeTag);
  const activeCollectionId = useHistoryStore((s) => s.activeCollectionId);
  const loading = useHistoryStore((s) => s.loading);
  const error = useHistoryStore((s) => s.error);
  const selectedId = useHistoryStore((s) => s.selectedId);
  const search = useHistoryStore((s) => s.search);
  const showOnly = useHistoryStore((s) => s.showOnly);
  const setSelectedId = useHistoryStore((s) => s.setSelectedId);
  const captureShortcut = useSettingsStore((s) => s.captureShortcut);

  const { openCapture, openingId, error: openError } = useOpenCapture();
  const { requestDelete, undoDelete, pendingCapture } = useDeferredDelete();
  const overview = useLibraryOverview(loaded, collections);
  const captures = loaded.filter((capture) => isOfKind(capture.format, kind));

  const selected = captures.find((capture) => capture.id === selectedId) ?? captures[0] ?? null;

  const handleOpen = useCallback((id: number) => void openCapture(id), [openCapture]);

  const handleAddTag = async (capture: StoredCapture, tag: string) => {
    const tags = [...new Set([...capture.tags, tag])];
    await updateCaptureTags(capture.id, tags);
    useHistoryStore.setState((state) => ({
      captures: state.captures.map((item) => (item.id === capture.id ? { ...item, tags } : item)),
    }));
  };

  const handleCreateCollection = async (name: string) => {
    const created = await createCollection(name);
    useHistoryStore.setState((state) => ({ collections: [...state.collections, created] }));
    showOnly({ activeCollectionId: created.id });
  };

  const hasResults = captures.length > 0 || cloudItems.length > 0;
  const filtered = Boolean(
    searchQuery.trim() || activeTag || activeCollectionId !== null || sourceFilter !== 'all'
  );

  return (
    <div className="flex min-h-0 flex-1">
      <LibrarySidebar overview={overview} onCreateCollection={handleCreateCollection} />

      <div className="min-w-0 flex-1 space-y-5 overflow-y-auto px-6 py-5 text-[13px]">
        <header className="flex min-h-8 items-center justify-between gap-4">
          <h1 className="text-xl leading-8 font-bold text-foreground">Library</h1>
          <SearchField
            label="Search the library"
            placeholder="Search words in captures"
            value={searchQuery}
            onChange={search}
            testId="library-search-input"
          />
        </header>

        {loading && !hasResults ? <p className="text-muted">Loading library…</p> : null}
        {error ? (
          <p className="text-destructive" data-testid="history-error">
            {error}
          </p>
        ) : null}
        {openError ? (
          <p className="text-destructive" data-testid="history-open-error">
            {openError}
          </p>
        ) : null}

        {!loading && !hasResults && filtered ? (
          <div className="px-6 py-20 text-center" data-testid="library-no-matches">
            <p className="text-sm font-bold text-foreground">No matches</p>
            <p className="mt-1 text-muted">
              {sourceFilter === 'cloud'
                ? 'Your cloud library is empty, or could not be reached.'
                : 'Try another search or filter.'}
            </p>
          </div>
        ) : null}
        {!loading && !hasResults && !filtered && !error ? (
          <div className="px-6 py-20 text-center" data-testid="history-empty">
            <p className="text-sm font-bold text-foreground">No captures yet</p>
            <p className="mt-1 text-muted">
              Press {formatShortcut(captureShortcut, isMac)} to take your first one.
            </p>
          </div>
        ) : null}

        {captures.length > 0 ? (
          <HistoryGrid
            captures={captures}
            selectedId={selected?.id ?? null}
            onSelect={setSelectedId}
            onOpen={handleOpen}
          />
        ) : null}

        {cloudItems.length > 0 ? (
          <section className="space-y-4">
            <h2 className="text-sm font-bold text-foreground">In your cloud library</h2>
            <ul className="divide-y divide-border rounded-lg border border-border bg-surface">
              {cloudItems.map((item) => (
                <li key={item.id} className="flex items-center justify-between gap-4 px-4 py-3">
                  <div className="min-w-0">
                    <p className="truncate font-medium">{item.title ?? 'Untitled'}</p>
                    {item.ocrText ? (
                      <p className="line-clamp-1 text-muted">{item.ocrText}</p>
                    ) : null}
                  </div>
                  <a
                    href={item.assetUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="shrink-0 font-medium text-primary"
                  >
                    Open
                  </a>
                </li>
              ))}
            </ul>
          </section>
        ) : null}
      </div>

      {selected ? (
        <HistoryPreview
          key={selected.id}
          capture={selected}
          collections={collections}
          isOpening={openingId === selected.id}
          onOpen={() => handleOpen(selected.id)}
          onDelete={() => requestDelete(selected)}
          onAddTag={(tag) => void handleAddTag(selected, tag)}
        />
      ) : null}

      <DeleteUndoToast capture={pendingCapture} onUndo={undoDelete} />
    </div>
  );
}
