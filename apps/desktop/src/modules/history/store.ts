import { create } from 'zustand';
import type { StoredCapture } from '@/db/captures';
import type { StoredCollection } from '@/db/collections';

export type LibrarySourceFilter = 'all' | 'local' | 'cloud';

export type LibraryKind = 'all' | 'image' | 'recording';

export type LibraryFilter = Partial<
  Pick<HistoryState, 'sourceFilter' | 'kind' | 'activeTag' | 'activeCollectionId'>
>;

const NO_FILTER = {
  searchQuery: '',
  activeTag: null,
  activeCollectionId: null,
  sourceFilter: 'all' as LibrarySourceFilter,
  kind: 'all' as LibraryKind,
};

interface HistoryState {
  captures: StoredCapture[];
  cloudItems: Array<{
    id: string;
    title: string | null;
    ocrText: string | null;
    tags: string[];
    assetUrl: string;
    createdAt: string;
  }>;
  collections: StoredCollection[];
  searchQuery: string;
  activeTag: string | null;
  activeCollectionId: number | null;
  sourceFilter: LibrarySourceFilter;
  /** Images and recordings are both local, so a kind comes with the local source. */
  kind: LibraryKind;
  loading: boolean;
  error: string | null;
  selectedId: number | null;
  /** Deleted from the list but not yet from the database; reloads must not bring them back. */
  hiddenIds: number[];
  /** Bumped when a capture joins or leaves a collection, to reload what depends on it. */
  membershipRevision: number;
  setCaptures: (captures: StoredCapture[]) => void;
  setCloudItems: (items: HistoryState['cloudItems']) => void;
  setCollections: (collections: StoredCollection[]) => void;
  /** Searches the whole library: a tag or a collection would otherwise hide the query. */
  search: (searchQuery: string) => void;
  /** Shows one source, kind, tag or collection, dropping any other filter. */
  showOnly: (filter: LibraryFilter) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  setSelectedId: (id: number | null) => void;
  removeCaptureFromList: (id: number) => void;
  restoreCapture: (capture: StoredCapture) => void;
  releaseHidden: (id: number) => void;
}

export const useHistoryStore = create<HistoryState>((set) => ({
  captures: [],
  cloudItems: [],
  collections: [],
  ...NO_FILTER,
  loading: false,
  error: null,
  selectedId: null,
  hiddenIds: [],
  membershipRevision: 0,
  setCaptures: (captures) =>
    set((state) => ({
      captures: captures.filter((capture) => !state.hiddenIds.includes(capture.id)),
    })),
  setCloudItems: (cloudItems) => set({ cloudItems }),
  setCollections: (collections) => set({ collections }),
  search: (searchQuery) => set({ ...NO_FILTER, searchQuery }),
  showOnly: (filter) => set({ ...NO_FILTER, ...filter }),
  setLoading: (loading) => set({ loading }),
  setError: (error) => set({ error }),
  setSelectedId: (selectedId) => set({ selectedId }),
  removeCaptureFromList: (id) =>
    set((state) => ({
      captures: state.captures.filter((capture) => capture.id !== id),
      hiddenIds: [...state.hiddenIds, id],
      selectedId: state.selectedId === id ? null : state.selectedId,
    })),
  restoreCapture: (capture) =>
    set((state) => ({
      captures: [capture, ...state.captures.filter((item) => item.id !== capture.id)].sort((a, b) =>
        b.createdAt.localeCompare(a.createdAt)
      ),
      hiddenIds: state.hiddenIds.filter((id) => id !== capture.id),
    })),
  releaseHidden: (id) =>
    set((state) => ({ hiddenIds: state.hiddenIds.filter((hidden) => hidden !== id) })),
}));
