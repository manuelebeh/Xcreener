import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useBalanceStore } from '@/modules/balance/store';
import { useCollabStore } from '@/modules/collab/store';
import { computeLayout } from '@/modules/editor/engine/computeLayout';
import { selectRenderInput, useEditorStore } from '@/modules/editor/store';
import type { FramePreset } from '@/modules/editor/types';
import { useExportStore } from '@/modules/export/store';
import { useRedactionStore } from '@/modules/redaction/store';
import type { Detection } from '@/modules/redaction/types';
import { MAX_TABS, UNDO_CLOSE_MS, useTabsStore } from './store';

const bitmap = () => ({ width: 800, height: 600, close: vi.fn() }) as unknown as ImageBitmap;
const tabs = () => useTabsStore.getState();
const editor = () => useEditorStore.getState();
const open = (name: string, image = bitmap(), libraryId?: number) => {
  tabs().open({ bitmap: image, name, libraryId });
  return { image, id: tabs().tabs.find((tab) => tab.name === name)?.id ?? -1 };
};
const email = { id: 'a', kind: 'email', x: 1, y: 1, width: 5, height: 5 } as Detection;

beforeEach(() => {
  vi.useFakeTimers();
  useCollabStore.getState().reset();
  useCollabStore.setState({ starting: false });
  useExportStore.setState({ isExporting: false });
  editor().setCustomPresets([]);
  tabs().activate(null);
  useTabsStore.setState({ tabs: [], activeId: null, closed: null });
});

describe('capture tabs', () => {
  it('keeps the work of each capture apart', () => {
    const first = open('first');
    editor().setPadding(77);
    editor().addTitle('title');
    useBalanceStore.setState({
      status: 'ready',
      source: bitmap(),
      output: first.image,
      applied: { balance: false, inset: 9 },
    });
    useRedactionStore.getState().setDetections([email]);

    const second = open('second');
    expect(editor().screenshot).toBe(second.image);
    expect(editor().annotations).toEqual([]);
    expect(editor().padding).not.toBe(77);
    expect(useBalanceStore.getState()).toMatchObject({ inset: 0, source: null });
    expect(useRedactionStore.getState().detections).toEqual([]);

    tabs().activate(first.id);
    expect(editor()).toMatchObject({ screenshot: first.image, captureId: first.id, padding: 77 });
    expect(editor().annotations).toHaveLength(1);
    expect(editor().history.past).toHaveLength(1);
    expect(useBalanceStore.getState()).toMatchObject({ inset: 9, output: first.image });
    expect(useRedactionStore.getState().detections).toEqual([email]);
    expect(first.image.close).not.toHaveBeenCalled();
    expect(second.image.close).not.toHaveBeenCalled();
  });

  it('runs an interrupted automatic masking again on return', () => {
    const first = open('first');
    // Inset can reset the status while the old scan still runs.
    useRedactionStore.setState({ status: 'idle', autoCaptureId: first.id, autoPending: true });
    open('second');
    tabs().activate(first.id);
    expect(useRedactionStore.getState()).toMatchObject({ status: 'idle', autoCaptureId: null });
  });

  it('goes back to the tab of a library capture that is already open', () => {
    const first = open('first', bitmap(), 12);
    open('second');
    const copy = bitmap();
    tabs().open({ bitmap: copy, name: 'first again', libraryId: 12 });
    expect(tabs().activeId).toBe(first.id);
    expect(tabs().tabs).toHaveLength(2);
    expect(copy.close).toHaveBeenCalled();
  });

  it('closes an untouched capture at once and shows its neighbor', () => {
    const first = open('first');
    const second = open('second');
    tabs().close(second.id);
    expect(second.image.close).toHaveBeenCalled();
    expect(tabs().closed).toBeNull();
    expect(tabs().activeId).toBe(first.id);
    tabs().close(first.id);
    expect(tabs().activeId).toBeNull();
    expect(editor().screenshot).toBeNull();
  });

  it('lets a closed capture with changes come back for a while', () => {
    const first = open('first');
    editor().setBorderRadius(3);
    open('second');
    tabs().close(first.id);
    expect(first.image.close).not.toHaveBeenCalled();
    tabs().undoClose();
    expect(tabs().tabs.map((tab) => tab.name)).toEqual(['first', 'second']);
    expect(editor().borderRadius).toBe(3);

    tabs().close(first.id);
    vi.advanceTimersByTime(UNDO_CLOSE_MS);
    expect(first.image.close).toHaveBeenCalled();
    expect(tabs().closed).toBeNull();
  });

  it('never leaves the shared capture during a live session', () => {
    const first = open('first');
    useCollabStore.setState({ documentId: 'live' });
    const second = open('second');
    expect(tabs().activeId).toBe(first.id);
    tabs().activate(second.id);
    tabs().close(first.id);
    expect(editor().screenshot).toBe(first.image);

    useCollabStore.setState({ documentId: null });
    tabs().activate(second.id);
    expect(editor().screenshot).toBe(second.image);
  });

  it('makes room by closing the oldest untouched capture only', () => {
    const edited = open('edited');
    editor().setPadding(5);
    const untouched = open('untouched');
    for (let index = 2; index <= MAX_TABS; index++) {
      open(`capture ${index}`);
    }
    expect(tabs().tabs).toHaveLength(MAX_TABS);
    expect(untouched.image.close).toHaveBeenCalled();
    expect(edited.image.close).not.toHaveBeenCalled();
  });

  it('keeps a capture open until its export is done, then shows the one that waited', () => {
    const first = open('first');
    useExportStore.getState().setIsExporting(true);
    const second = open('second');
    tabs().activate(second.id);
    tabs().close(first.id);
    expect(editor().screenshot).toBe(first.image);
    expect(first.image.close).not.toHaveBeenCalled();

    useExportStore.getState().setIsExporting(false);
    expect(tabs().activeId).toBe(second.id);
  });

  it('keeps the capture a session is starting on', () => {
    const first = open('first');
    useCollabStore.setState({ starting: true });
    tabs().activate(null);
    expect(tabs().activeId).toBe(first.id);
  });

  it('remembers the margins the image was drawn with, not a redraw that was dropped', () => {
    const first = open('first');
    useBalanceStore.setState({
      status: 'ready',
      source: bitmap(),
      output: first.image,
      inset: 40,
      applied: { balance: false, inset: 8 },
    });
    open('second');
    tabs().activate(first.id);
    expect(useBalanceStore.getState().inset).toBe(8);
  });

  it('keeps masks on what they hide when the preset of a waiting capture is deleted', () => {
    const preset = {
      id: 'custom-1',
      name: 'Mine',
      category: 'custom',
      width: 2000,
      height: 500,
      aspectRatio: '4:1',
    } as FramePreset;
    editor().setCustomPresets([preset]);
    const first = open('first');
    editor().setPreset(preset.id);
    const place = () => {
      const input = selectRenderInput(editor());
      if (!input) {
        throw new Error('no capture');
      }
      return computeLayout(input).screenshot;
    };
    const before = place();
    editor().addAnnotation({
      type: 'blur',
      id: 'mask',
      x: before.x + before.width / 2,
      y: before.y + before.height / 2,
      width: before.width / 10,
      height: before.height / 10,
      mode: 'solid',
      intensity: 12,
    });
    open('second');
    editor().removeCustomPreset(preset.id);
    tabs().activate(first.id);

    const after = place();
    const [mask] = editor().annotations;
    expect(editor().selectedPresetId).toBeNull();
    expect(after.width).not.toBeCloseTo(before.width);
    expect(mask).toMatchObject({
      x: expect.closeTo(after.x + after.width / 2, 3),
      y: expect.closeTo(after.y + after.height / 2, 3),
      width: expect.closeTo(after.width / 10, 3),
    });
  });
});
