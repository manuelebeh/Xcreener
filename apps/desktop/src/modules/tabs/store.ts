import { create } from 'zustand';
import { useBalanceStore } from '@/modules/balance/store';
import { useCollabStore } from '@/modules/collab/store';
import {
  captureDefaults,
  hasChanges,
  leavePreset,
  nextCaptureId,
  setCaptureOpener,
  takeCapture,
  useEditorStore,
} from '@/modules/editor/store';
import { useExportStore } from '@/modules/export/store';
import { useRedactionStore } from '@/modules/redaction/store';
import { useStyleSuggestionStore } from '@/modules/style-suggestion/store';

/** Each open capture keeps its full image in memory. */
export const MAX_TABS = 10;
export const UNDO_CLOSE_MS = 8000;

const BLANK_BALANCE = useBalanceStore.getInitialState();
const BLANK_REDACTION = useRedactionStore.getInitialState();
const BLANK_SUGGESTION = useStyleSuggestionStore.getInitialState();

/** Everything that belongs to one capture, across the stores that describe the open one. */
interface Snapshot {
  editor: ReturnType<typeof takeCapture>;
  balance: Pick<
    typeof BLANK_BALANCE,
    | 'status'
    | 'error'
    | 'balance'
    | 'inset'
    | 'insetColor'
    | 'source'
    | 'analysis'
    | 'output'
    | 'origin'
    | 'applied'
  >;
  redaction: Pick<
    typeof BLANK_REDACTION,
    'status' | 'detections' | 'masks' | 'error' | 'source' | 'autoCaptureId' | 'autoPending'
  >;
  suggestion: Pick<
    typeof BLANK_SUGGESTION,
    'status' | 'contentClass' | 'suggestion' | 'confidence' | 'error' | 'captureId'
  >;
}

export interface CaptureTab {
  /** The editor's `captureId`. */
  id: number;
  name: string;
  /** Library row it was opened from, to come back to this tab instead of opening a copy. */
  libraryId: number | null;
  /** Null while the capture is the open one: the stores hold it. */
  snapshot: Snapshot | null;
}

interface OpenInput {
  bitmap: ImageBitmap;
  name: string;
  libraryId?: number;
}

interface TabsState {
  tabs: CaptureTab[];
  activeId: number | null;
  /** Last tab closed with changes, until the undo delay is over. */
  closed: { tab: CaptureTab; index: number } | null;
  open: (input: OpenInput) => void;
  /** Null shows the empty editor, to open something new. */
  activate: (id: number | null) => void;
  rename: (id: number, name: string) => void;
  close: (id: number) => void;
  undoClose: () => void;
}

function readStores(): Snapshot {
  const balance = useBalanceStore.getState();
  const redaction = useRedactionStore.getState();
  const suggestion = useStyleSuggestionStore.getState();
  // Work in progress stops at the switch: leave it in a state that starts it again on return.
  const balanceStarted =
    balance.analysis !== null || balance.error !== null || balance.applied.inset > 0;
  const classifying = suggestion.status === 'classifying';

  return {
    editor: takeCapture(useEditorStore.getState()),
    balance: {
      status: balance.status,
      error:
        balanceStarted && !balance.analysis && !balance.error
          ? 'the analysis was interrupted'
          : balance.error,
      // A redraw still running is dropped: keep the values the image was drawn with.
      ...balance.applied,
      applied: balance.applied,
      insetColor: balance.insetColor,
      source: balance.source,
      analysis: balance.analysis,
      output: balanceStarted ? balance.output : null,
      origin: balance.origin,
    },
    redaction: {
      status: redaction.status === 'scanning' ? 'idle' : redaction.status,
      detections: redaction.detections,
      masks: redaction.masks,
      error: redaction.error,
      source: redaction.source,
      autoCaptureId: redaction.autoPending ? null : redaction.autoCaptureId,
      autoPending: false,
    },
    suggestion: {
      status: classifying ? 'idle' : suggestion.status,
      contentClass: suggestion.contentClass,
      suggestion: suggestion.suggestion,
      confidence: suggestion.confidence,
      error: suggestion.error,
      captureId: classifying ? null : suggestion.captureId,
    },
  };
}

function freshSnapshot(bitmap: ImageBitmap | null, captureId: number): Snapshot {
  return {
    editor: { ...captureDefaults(bitmap), captureId },
    balance: BLANK_BALANCE,
    redaction: BLANK_REDACTION,
    suggestion: BLANK_SUGGESTION,
  };
}

function writeStores({ editor, balance, redaction, suggestion }: Snapshot): void {
  // The user's choice of what to mask, and how, is not about one capture.
  const { enabledKinds, style } = useRedactionStore.getState();
  useBalanceStore.setState(balance);
  useRedactionStore.setState({ ...redaction, enabledKinds, style });
  useStyleSuggestionStore.setState(suggestion);
  useExportStore.setState({ lastMessage: null });
  useEditorStore.setState(editor);
}

function isUntouched({ editor, balance }: Snapshot): boolean {
  return !hasChanges(editor) && balance.inset === 0 && !balance.balance;
}

function release({ editor, balance }: Snapshot): void {
  editor.screenshot?.close();
  balance.source?.close();
  if (editor.background.type === 'image') {
    editor.background.source?.close();
  }
}

/**
 * The open capture cannot be left: a live session sends its annotations to others, and an export
 * or the start of a session is still reading it.
 */
function isLocked(): boolean {
  const { documentId, starting } = useCollabStore.getState();
  return documentId !== null || starting || useExportStore.getState().isExporting;
}

/** Same as `isLocked`, for the interface. */
export function useTabLock(): 'live' | 'busy' | null {
  const live = useCollabStore((s) => s.documentId !== null);
  const starting = useCollabStore((s) => s.starting);
  const exporting = useExportStore((s) => s.isExporting);
  return live ? 'live' : starting || exporting ? 'busy' : null;
}

/** Opened while the current capture was locked: shown as soon as it is not. */
let waitingId: number | null = null;

let undoTimer: ReturnType<typeof setTimeout> | undefined;

export const useTabsStore = create<TabsState>((set, get) => {
  /** Tabs with the open capture's work stored in its tab, before something else is shown. */
  const stashed = () => {
    const { tabs, activeId } = get();
    return tabs.map((tab) => (tab.id === activeId ? { ...tab, snapshot: readStores() } : tab));
  };

  const show = (tabs: CaptureTab[], id: number | null) => {
    const next = tabs.find((tab) => tab.id === id);
    writeStores(next?.snapshot ?? freshSnapshot(null, nextCaptureId()));
    set({
      tabs: tabs.map((tab) => (tab.id === id ? { ...tab, snapshot: null } : tab)),
      activeId: next?.id ?? null,
    });
  };

  const forgetClosed = () => {
    clearTimeout(undoTimer);
    const { closed } = get();
    if (closed?.tab.snapshot) {
      release(closed.tab.snapshot);
    }
    set({ closed: null });
  };

  return {
    tabs: [],
    activeId: null,
    closed: null,

    open: ({ bitmap, name, libraryId }) => {
      const existing = get().tabs.find((tab) => libraryId != null && tab.libraryId === libraryId);
      if (existing) {
        bitmap.close();
        get().activate(existing.id);
        return;
      }

      const id = nextCaptureId();
      const tab = {
        id,
        name,
        libraryId: libraryId ?? null,
        snapshot: freshSnapshot(bitmap, id),
      };
      if (isLocked()) {
        waitingId = id;
        set({ tabs: [...get().tabs, tab] });
        return;
      }

      let tabs = stashed();
      if (tabs.length >= MAX_TABS) {
        const oldest = tabs.find((item) => item.snapshot && isUntouched(item.snapshot));
        if (oldest?.snapshot) {
          release(oldest.snapshot);
          tabs = tabs.filter((item) => item !== oldest);
        }
      }
      show([...tabs, tab], id);
    },

    activate: (id) => {
      if (id === get().activeId || isLocked()) {
        return;
      }
      waitingId = null;
      show(stashed(), id);
    },

    rename: (id, name) =>
      set({ tabs: get().tabs.map((tab) => (tab.id === id ? { ...tab, name } : tab)) }),

    close: (id) => {
      const { activeId } = get();
      if (isLocked() && id === activeId) {
        return;
      }
      const tabs = id === activeId ? stashed() : get().tabs;
      const index = tabs.findIndex((tab) => tab.id === id);
      const tab = tabs[index];
      if (!tab?.snapshot) {
        return;
      }

      const rest = tabs.filter((item) => item !== tab);
      if (id === activeId) {
        show(rest, (rest[index] ?? rest[index - 1])?.id ?? null);
      } else {
        set({ tabs: rest });
      }

      if (isUntouched(tab.snapshot)) {
        release(tab.snapshot);
        return;
      }
      forgetClosed();
      set({ closed: { tab, index } });
      undoTimer = setTimeout(forgetClosed, UNDO_CLOSE_MS);
    },

    undoClose: () => {
      const { closed } = get();
      if (!closed) {
        return;
      }
      clearTimeout(undoTimer);
      const { tabs } = get();
      set({
        closed: null,
        tabs: [...tabs.slice(0, closed.index), closed.tab, ...tabs.slice(closed.index)],
      });
      get().activate(closed.tab.id);
    },
  };
});

// Captures and imports reach the editor through `setScreenshot`: each one gets its tab.
setCaptureOpener((bitmap) => {
  const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  useTabsStore.getState().open({ bitmap, name: `Capture ${time}` });
});

function showWaiting(): void {
  const { tabs, activate } = useTabsStore.getState();
  if (waitingId === null || isLocked()) {
    return;
  }
  const id = waitingId;
  waitingId = null;
  if (tabs.some((tab) => tab.id === id)) {
    activate(id);
  }
}
useExportStore.subscribe(showWaiting);
useCollabStore.subscribe(showWaiting);

// The editor fixes the open capture when a saved preset goes away. The others are here.
useEditorStore.subscribe(({ customPresets }, { customPresets: previous }) => {
  const gone = previous.filter((preset) => !customPresets.some((item) => item.id === preset.id));
  if (gone.length === 0) {
    return;
  }
  const leave = (tab: CaptureTab): CaptureTab => {
    const { snapshot } = tab;
    return snapshot && gone.some((preset) => preset.id === snapshot.editor.selectedPresetId)
      ? { ...tab, snapshot: { ...snapshot, editor: leavePreset(snapshot.editor, previous) } }
      : tab;
  };
  useTabsStore.setState(({ tabs, closed }) => ({
    tabs: tabs.map(leave),
    closed: closed && { ...closed, tab: leave(closed.tab) },
  }));
});
