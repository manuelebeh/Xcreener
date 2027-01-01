import { beforeEach, describe, expect, it } from 'vitest';
import { useEditorStore } from '@/modules/editor/store';
import { useRedactionStore } from '../store';
import type { Detection } from '../types';
import { keepIds, maskDetections, removeMasks, splitDetections } from './masks';

const detection = (id: string, kind: Detection['kind'], x = 0): Detection => ({
  id,
  kind,
  x,
  y: 0,
  width: 10,
  height: 10,
});

const email = detection('email', 'email');
const url = detection('url', 'url', 20);

function state() {
  const { detections, masks } = useRedactionStore.getState();
  const { open, masked } = splitDetections(
    detections,
    masks,
    useEditorStore.getState().annotations
  );
  return { open: open.map((item) => item.id), masked: masked.map((item) => item.id) };
}

describe('redaction masks', () => {
  beforeEach(() => {
    useRedactionStore.getState().clear();
    useEditorStore.setState({
      screenshot: { width: 100, height: 100 } as ImageBitmap,
      annotations: [],
      history: { past: [], future: [] },
    });
    useRedactionStore.getState().setDetections([email, url]);
  });

  it('lists data as visible again after an undo, and as masked after a redo', () => {
    maskDetections([email, url]);
    expect(state()).toEqual({ open: [], masked: ['email', 'url'] });

    useEditorStore.getState().undo();
    expect(state()).toEqual({ open: ['email', 'url'], masked: [] });

    useEditorStore.getState().redo();
    expect(state()).toEqual({ open: [], masked: ['email', 'url'] });
  });

  it('lists one item as visible when its mask is deleted', () => {
    maskDetections([email, url]);
    const [first] = useEditorStore.getState().annotations;
    useEditorStore.getState().removeAnnotation(first?.id ?? '');
    expect(state()).toEqual({ open: ['email'], masked: ['url'] });
  });

  it('removes every mask, and an undo brings them back', () => {
    maskDetections([email]);
    removeMasks();
    expect(useEditorStore.getState().annotations).toEqual([]);
    expect(state()).toEqual({ open: ['email', 'url'], masked: [] });

    useEditorStore.getState().undo();
    expect(state()).toEqual({ open: ['url'], masked: ['email'] });
  });

  it('recognizes the same data in a new scan, so it is not masked twice', () => {
    const again = keepIds([{ ...email, id: 'new' }, detection('other', 'phone')], [email, url]);
    expect(again.map((item) => item.id)).toEqual(['email', 'other']);
  });
});
