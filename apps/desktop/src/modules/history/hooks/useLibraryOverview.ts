import { useEffect, useState } from 'react';
import { listCaptures, listCapturesByCollection, type StoredCapture } from '@/db/captures';
import type { StoredCollection } from '@/db/collections';
import { useHistoryStore } from '../store';
import { isVideoCapture } from '../utils/format';

interface LibraryOverview {
  imageCount: number;
  recordingCount: number;
  tags: string[];
  /** Captures per collection id. */
  collectionCounts: Record<number, number>;
}

const EMPTY: LibraryOverview = { imageCount: 0, recordingCount: 0, tags: [], collectionCounts: {} };

/** Sidebar counts for the whole library, whatever filter the grid shows. */
export function useLibraryOverview(
  captures: StoredCapture[],
  collections: StoredCollection[]
): LibraryOverview {
  const [overview, setOverview] = useState(EMPTY);

  // biome-ignore lint/correctness/useExhaustiveDependencies: captures says when to recount.
  useEffect(() => {
    let cancelled = false;
    // Deleted captures stay in the database until the undo delay is over.
    const { hiddenIds } = useHistoryStore.getState();
    const visible = (list: StoredCapture[]) => list.filter(({ id }) => !hiddenIds.includes(id));
    void Promise.all([
      listCaptures(),
      Promise.all(
        collections.map(async ({ id }) => [id, visible(await listCapturesByCollection(id)).length])
      ),
    ])
      .then(([stored, counts]) => {
        const all = visible(stored);
        const recordingCount = all.filter((capture) => isVideoCapture(capture.format)).length;
        if (!cancelled) {
          setOverview({
            imageCount: all.length - recordingCount,
            recordingCount,
            tags: [...new Set(all.flatMap((capture) => capture.tags))].sort(),
            collectionCounts: Object.fromEntries(counts),
          });
        }
      })
      .catch((error) => console.error('[Xcreener] Failed to count captures', error));
    return () => {
      cancelled = true;
    };
  }, [captures, collections]);

  return overview;
}
