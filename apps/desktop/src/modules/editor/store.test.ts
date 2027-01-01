import { beforeEach, describe, expect, it } from 'vitest';
import type { Annotation } from './annotations/types';
import { autoFramePadding, autoPadding, computeLayout } from './engine/computeLayout';
import { FREE_PRESET_ID, getPresetStyleDefaults } from './engine/presets';
import { TEMPLATES } from './engine/templates';
import {
  DEFAULT_BORDER_RADIUS,
  DEFAULT_SHADOW,
  selectPresetPreview,
  selectRenderInput,
  useEditorStore,
} from './store';
import { DEFAULT_TRANSFORM } from './types';

function createMockScreenshot(width: number, height: number): ImageBitmap {
  return { width, height, close: () => {} } as ImageBitmap;
}

beforeEach(() => {
  useEditorStore.getState().setScreenshot(null);
  useEditorStore.getState().setCustomPresets([]);
});

describe('useEditorStore', () => {
  it('applies beautification defaults when a screenshot is set', () => {
    const screenshot = createMockScreenshot(800, 600);

    useEditorStore.getState().setScreenshot(screenshot);

    expect(useEditorStore.getState()).toMatchObject({
      screenshot,
      background: { type: 'gradient', presetId: 'candy-sherbet' },
      borderRadius: DEFAULT_BORDER_RADIUS,
      shadow: DEFAULT_SHADOW,
      padding: autoPadding(screenshot),
      paddingTouched: false,
      selectedPresetId: null,
      transform: DEFAULT_TRANSFORM,
      annotations: [],
      selectedAnnotationId: null,
    });
  });

  it('merges partial shadow updates', () => {
    useEditorStore.getState().updateShadow({ blur: 10 });

    expect(useEditorStore.getState().shadow.blur).toBe(10);
    expect(useEditorStore.getState().shadow.offsetY).toBe(DEFAULT_SHADOW.offsetY);
  });

  it('keeps custom gradient colors and drops them when a preset is picked', () => {
    const custom = { from: '#112233', to: '#445566', angle: 45 };
    const { updateBackground } = useEditorStore.getState();

    updateBackground({ type: 'gradient', presetId: 'custom', custom });
    expect(useEditorStore.getState().background).toEqual({
      type: 'gradient',
      presetId: 'custom',
      custom,
    });

    updateBackground({ type: 'gradient', presetId: 'frost' });
    expect(useEditorStore.getState().background).toEqual({ type: 'gradient', presetId: 'frost' });
  });

  it('applies a template as editable texts and keeps the words the user typed', () => {
    const [invite, announce] = ['invite', 'announce'].map((id) =>
      TEMPLATES.find((entry) => entry.id === id)
    );
    if (!invite || !announce) {
      throw new Error('missing template');
    }
    useEditorStore.getState().setScreenshot(createMockScreenshot(800, 600));
    useEditorStore.getState().applyTemplate(invite);

    let state = useEditorStore.getState();
    expect(state.selectedPresetId).toBe('instagram-story');
    expect(state.mockup.style).toBe('phone');
    expect(state.transform.scale).toBe(invite.size);
    const [title] = state.annotations;
    expect(title).toMatchObject({ type: 'text', slot: 'title', x: 540, align: 'center' });

    state.updateAnnotation(title?.id ?? '', { text: 'My launch' });
    state.applyTemplate(announce);

    state = useEditorStore.getState();
    expect(state.annotations).toHaveLength(1);
    expect(state.annotations[0]).toMatchObject({ text: 'My launch', slot: 'title' });
  });

  it('keeps a blur mask on the capture when the capture moves or grows', () => {
    useEditorStore.getState().setScreenshot(createMockScreenshot(800, 600));
    const before = selectRenderInput(useEditorStore.getState());
    if (!before) {
      throw new Error('missing capture');
    }
    const from = computeLayout(before).screenshot;
    useEditorStore.getState().addAnnotation({
      type: 'blur',
      id: 'mask',
      x: from.x + from.width / 2,
      y: from.y + from.height / 2,
      width: 100,
      height: 50,
      mode: 'solid',
      intensity: 12,
    });
    useEditorStore.getState().pushHistory();

    useEditorStore.getState().updateMockup({ style: 'phone' });
    useEditorStore.getState().setTransform({ scale: 0.5, offsetX: 30 });

    const after = selectRenderInput(useEditorStore.getState());
    if (!after) {
      throw new Error('missing capture');
    }
    const to = computeLayout(after).screenshot;
    const { annotations, history } = useEditorStore.getState();
    for (const mask of [annotations[0], history.past.at(-1)?.[0]]) {
      expect(mask?.type).toBe('blur');
      if (mask?.type === 'blur') {
        expect((mask.x - to.x) / to.width).toBeCloseTo(0.5);
        expect((mask.y - to.y) / to.height).toBeCloseTo(0.5);
        expect(mask.width).toBeCloseTo(50);
      }
    }
  });

  it('marks padding as touched when adjusted manually', () => {
    useEditorStore.getState().setPadding(80);

    expect(useEditorStore.getState()).toMatchObject({
      padding: 80,
      paddingTouched: true,
    });
  });

  it('applies frame preset with frame-aware padding and style defaults', () => {
    const screenshot = createMockScreenshot(800, 600);
    useEditorStore.getState().setScreenshot(screenshot);

    useEditorStore.getState().setPreset('instagram');

    const state = useEditorStore.getState();
    const instagramDefaults = getPresetStyleDefaults('instagram');

    expect(state.selectedPresetId).toBe('instagram');
    expect(state.transform).toEqual(DEFAULT_TRANSFORM);
    expect(state.padding).toBe(autoFramePadding({ width: 1080, height: 1080 }));
    expect(state.borderRadius).toBe(instagramDefaults?.borderRadius);
    expect(state.shadow).toEqual(instagramDefaults?.shadow);
  });

  it('applies a network variant with its own size and the network style', () => {
    const screenshot = createMockScreenshot(800, 600);
    useEditorStore.getState().setScreenshot(screenshot);

    useEditorStore.getState().setPreset('instagram-story');

    const state = useEditorStore.getState();
    const instagramDefaults = getPresetStyleDefaults('instagram');

    expect(state.selectedPresetId).toBe('instagram-story');
    expect(state.padding).toBe(autoFramePadding({ width: 1080, height: 1920 }));
    expect(state.borderRadius).toBe(instagramDefaults?.borderRadius);
  });

  it('preserves manual padding when changing preset', () => {
    const screenshot = createMockScreenshot(800, 600);
    useEditorStore.getState().setScreenshot(screenshot);
    useEditorStore.getState().setPadding(100);

    useEditorStore.getState().setPreset('twitter');

    expect(useEditorStore.getState().padding).toBe(100);
  });

  it('restores free-mode padding and defaults when selecting libre', () => {
    const screenshot = createMockScreenshot(800, 600);
    useEditorStore.getState().setScreenshot(screenshot);
    useEditorStore.getState().setPreset('instagram');

    useEditorStore.getState().setPreset(FREE_PRESET_ID);

    expect(useEditorStore.getState()).toMatchObject({
      selectedPresetId: null,
      padding: autoPadding(screenshot),
      borderRadius: DEFAULT_BORDER_RADIUS,
      shadow: DEFAULT_SHADOW,
    });
  });

  it('clears preset when selecting free mode', () => {
    const screenshot = createMockScreenshot(800, 600);
    useEditorStore.getState().setScreenshot(screenshot);
    useEditorStore.getState().setPreset('twitter');

    useEditorStore.getState().setPreset(FREE_PRESET_ID);

    expect(useEditorStore.getState().selectedPresetId).toBeNull();
  });
});

describe('selectPresetPreview', () => {
  const blur: Annotation = {
    type: 'blur',
    id: 'mask',
    x: 50,
    y: 50,
    width: 40,
    height: 20,
    mode: 'gaussian',
    intensity: 12,
  };

  it('shows what applying the format will give, masks included', () => {
    useEditorStore.getState().setScreenshot(createMockScreenshot(800, 600));
    useEditorStore.setState({ annotations: [blur] });
    for (const presetId of ['twitter', 'instagram-story', 'ratio-4-3', null]) {
      const preview = selectPresetPreview(useEditorStore.getState(), presetId);
      useEditorStore.getState().setPreset(presetId);
      expect(preview).toEqual(selectRenderInput(useEditorStore.getState()));
    }
  });

  it('has nothing to show before a capture is open', () => {
    useEditorStore.setState({ screenshot: null });
    expect(selectPresetPreview(useEditorStore.getState(), 'twitter')).toBeNull();
  });
});
