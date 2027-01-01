import { isLightBackground } from '@xcreener/render-core';
import { create } from 'zustand';
import { createTextAnnotation } from './annotations/create';
import type { Annotation, EditorTool, ToolDefaults } from './annotations/types';
import { DEFAULT_TOOL_DEFAULTS, HISTORY_MAX } from './annotations/types';
import { cloneAnnotations } from './annotations/utils';
import { autoPadding, computeLayout } from './engine/computeLayout';
import { followScene } from './engine/followScene';
import { DEFAULT_GRADIENT_PRESET_ID, DEFAULT_SOLID_COLOR } from './engine/gradients';
import {
  FREE_PRESET_ID,
  fitTransform,
  getPresetById,
  getPresetStyleDefaults,
  resolvePresetPadding,
} from './engine/presets';
import { type Template, templateTexts } from './engine/templates';
import type {
  Alignment,
  BackgroundConfig,
  BackgroundPattern,
  FramePreset,
  GlassBorderConfig,
  MockupConfig,
  RenderInput,
  ScreenshotTransform,
  ShadowConfig,
} from './types';
import {
  DEFAULT_ALIGNMENT,
  DEFAULT_BACKGROUND,
  DEFAULT_BORDER_RADIUS,
  DEFAULT_GLASS_BORDER,
  DEFAULT_MOCKUP,
  DEFAULT_SHADOW,
  DEFAULT_TRANSFORM,
} from './types';

export { DEFAULT_BACKGROUND, DEFAULT_BORDER_RADIUS, DEFAULT_SHADOW } from './types';

function closeBackgroundImage(background: BackgroundConfig): void {
  if (background.type === 'image' && background.source) {
    background.source.close();
  }
}

function resolveFrame(presetId: string | null, customPresets: FramePreset[]): FramePreset | null {
  if (!presetId || presetId === FREE_PRESET_ID) {
    return null;
  }
  return getPresetById(presetId, customPresets);
}

function computeInitialTransform(
  screenshot: ImageBitmap,
  presetId: string | null,
  customPresets: FramePreset[],
  padding: number
): ScreenshotTransform {
  const frame = resolveFrame(presetId, customPresets);
  const layout = computeLayout({
    screenshot,
    background: DEFAULT_BACKGROUND,
    padding,
    borderRadius: DEFAULT_BORDER_RADIUS,
    shadow: DEFAULT_SHADOW,
    frame,
    transform: DEFAULT_TRANSFORM,
    annotations: [],
    selectedAnnotationId: null,
  });
  return fitTransform(screenshot, layout.content);
}

/** What surrounds the screenshot, beyond background, padding and shadow. */
const SCENE_DEFAULTS = {
  glassBorder: DEFAULT_GLASS_BORDER,
  mockup: DEFAULT_MOCKUP,
  backgroundPattern: 'none' as BackgroundPattern,
  alignment: DEFAULT_ALIGNMENT,
};

/** What draws a capture: the open one, or one waiting in a tab. */
type SceneState = Pick<
  EditorState,
  | 'screenshot'
  | 'background'
  | 'padding'
  | 'borderRadius'
  | 'shadow'
  | 'glassBorder'
  | 'mockup'
  | 'backgroundPattern'
  | 'alignment'
  | 'selectedPresetId'
  | 'customPresets'
  | 'transform'
  | 'annotations'
>;

/** The scene fields every render input needs. */
export function selectScene(state: SceneState) {
  const { glassBorder, mockup, backgroundPattern, alignment } = state;
  return { glassBorder, mockup, backgroundPattern, alignment };
}

/** The current composition as a render input; null before a capture is open. */
export function selectRenderInput(state: SceneState): RenderInput | null {
  if (!state.screenshot) {
    return null;
  }
  return {
    screenshot: state.screenshot,
    background: state.background,
    padding: state.padding,
    borderRadius: state.borderRadius,
    shadow: state.shadow,
    ...selectScene(state),
    frame: getPresetById(state.selectedPresetId, state.customPresets),
    transform: state.transform,
    annotations: state.annotations,
    selectedAnnotationId: null,
  };
}

function emptyHistory() {
  return { past: [] as Annotation[][], future: [] as Annotation[][] };
}

interface EditorState {
  padding: number;
  paddingTouched: boolean;
  screenshot: ImageBitmap | null;
  /** Bumped on every new capture, not when replaceScreenshot swaps the bitmap. */
  captureId: number;
  background: BackgroundConfig;
  borderRadius: number;
  shadow: ShadowConfig;
  glassBorder: GlassBorderConfig;
  mockup: MockupConfig;
  backgroundPattern: BackgroundPattern;
  alignment: Alignment;
  selectedPresetId: string | null;
  transform: ScreenshotTransform;
  /** On-screen zoom of the preview as a fraction of export size; null fits the stage. */
  viewZoom: number | null;
  customPresets: FramePreset[];
  activeTool: EditorTool;
  annotations: Annotation[];
  selectedAnnotationId: string | null;
  toolDefaults: ToolDefaults;
  history: { past: Annotation[][]; future: Annotation[][] };
  setPadding: (padding: number) => void;
  setScreenshot: (screenshot: ImageBitmap | null) => void;
  /** Swaps the bitmap of the current capture, keeping padding, transform and annotations. */
  replaceScreenshot: (screenshot: ImageBitmap) => void;
  updateBackground: (
    background: Partial<BackgroundConfig> & { type: BackgroundConfig['type'] }
  ) => void;
  setBorderRadius: (borderRadius: number) => void;
  updateShadow: (shadow: Partial<ShadowConfig>) => void;
  updateGlassBorder: (glassBorder: Partial<GlassBorderConfig>) => void;
  updateMockup: (mockup: Partial<MockupConfig>) => void;
  setBackgroundPattern: (backgroundPattern: BackgroundPattern) => void;
  /** Moves the screenshot to an edge or back to the center, dropping any manual drag. */
  setAlignment: (alignment: Alignment) => void;
  /** Adds a centered text on the canvas, ready to be moved and restyled. */
  addTitle: (kind: 'title' | 'subtitle') => void;
  applyTemplate: (template: Template) => void;
  resetStyle: () => void;
  setPreset: (presetId: string | null) => void;
  setTransform: (transform: Partial<ScreenshotTransform>) => void;
  resetTransform: () => void;
  setViewZoom: (viewZoom: number | null) => void;
  setCustomPresets: (presets: FramePreset[]) => void;
  addCustomPreset: (preset: FramePreset) => void;
  removeCustomPreset: (id: string) => void;
  applyCustomPresetStyle: (preset: FramePreset & { style?: CustomPresetStyle }) => void;
  setActiveTool: (tool: EditorTool) => void;
  setAnnotations: (annotations: Annotation[]) => void;
  addAnnotation: (annotation: Annotation) => void;
  updateAnnotation: (id: string, patch: Partial<Annotation>) => void;
  removeAnnotation: (id: string) => void;
  selectAnnotation: (id: string | null) => void;
  updateToolDefaults: (patch: Partial<ToolDefaults>) => void;
  pushHistory: () => void;
  commitHistory: () => void;
  undo: () => void;
  redo: () => void;
}

export interface CustomPresetStyle {
  background: BackgroundConfig;
  padding: number;
  borderRadius: number;
  shadow: ShadowConfig;
}

let lastCaptureId = 0;

export function nextCaptureId(): number {
  lastCaptureId += 1;
  return lastCaptureId;
}

/** A capture as it opens, before any change. */
export function captureDefaults(screenshot: ImageBitmap | null) {
  return {
    screenshot,
    background: DEFAULT_BACKGROUND as BackgroundConfig,
    borderRadius: DEFAULT_BORDER_RADIUS as number,
    shadow: DEFAULT_SHADOW,
    ...SCENE_DEFAULTS,
    padding: screenshot ? autoPadding(screenshot) : 40,
    paddingTouched: false,
    selectedPresetId: null as string | null,
    transform: DEFAULT_TRANSFORM,
    viewZoom: null as number | null,
    annotations: [] as Annotation[],
    selectedAnnotationId: null as string | null,
    history: emptyHistory(),
  };
}

/** What belongs to the open capture, as opposed to the tools and presets shared by all. */
export function takeCapture(state: EditorState) {
  const keys = Object.keys(captureDefaults(null)) as (keyof ReturnType<typeof captureDefaults>)[];
  const capture = Object.fromEntries(keys.map((key) => [key, state[key]]));
  return {
    ...(capture as ReturnType<typeof captureDefaults>),
    captureId: state.captureId,
  };
}

/** Ignores what only affects the view: zoom and selection. */
export function hasChanges(capture: Omit<ReturnType<typeof takeCapture>, 'captureId'>): boolean {
  const initial = captureDefaults(capture.screenshot);
  const styleKeys = [
    'background',
    'borderRadius',
    'shadow',
    'glassBorder',
    'mockup',
    'backgroundPattern',
    'alignment',
    'padding',
    'selectedPresetId',
    'transform',
  ] as const;
  return (
    capture.annotations.length > 0 ||
    capture.history.past.length > 0 ||
    styleKeys.some((key) => capture[key] !== initial[key])
  );
}

let openCapture: ((screenshot: ImageBitmap) => void) | null = null;

/** Takes over `setScreenshot` for new captures, so they open beside the current one. */
export function setCaptureOpener(opener: (screenshot: ImageBitmap) => void): void {
  openCapture = opener;
}

/** What choosing a canvas size changes. */
function presetChanges(state: EditorState, presetId: string | null) {
  if (!state.screenshot) {
    return { selectedPresetId: presetId === FREE_PRESET_ID ? null : presetId };
  }

  const resolvedId = presetId === FREE_PRESET_ID ? null : presetId;
  const frame = resolveFrame(resolvedId, state.customPresets);
  const padding = resolvePresetPadding(
    frame,
    state.screenshot,
    state.paddingTouched,
    state.padding
  );

  let borderRadius = DEFAULT_BORDER_RADIUS;
  let shadow = DEFAULT_SHADOW;

  if (resolvedId) {
    const styleDefaults = getPresetStyleDefaults(resolvedId);
    if (styleDefaults) {
      borderRadius = styleDefaults.borderRadius;
      shadow = styleDefaults.shadow;
    }
  }

  const transform = computeInitialTransform(
    state.screenshot,
    resolvedId,
    state.customPresets,
    padding
  );

  return { selectedPresetId: resolvedId, transform, padding, borderRadius, shadow };
}

/** The composition as it would be after `setPreset`, for previews. */
export function selectPresetPreview(
  state: EditorState,
  presetId: string | null
): RenderInput | null {
  const after = { ...state, ...presetChanges(state, presetId) };
  const from = selectRenderInput(state);
  const to = selectRenderInput(after);
  if (!from || !to) {
    return null;
  }
  const newCanvas = after.selectedPresetId !== state.selectedPresetId;
  return {
    ...to,
    annotations: followScene(to.annotations, computeLayout(from), computeLayout(to), newCanvas),
  };
}

export const useEditorStore = create<EditorState>((set, get) => ({
  padding: 40,
  paddingTouched: false,
  screenshot: null,
  captureId: 0,
  background: DEFAULT_BACKGROUND,
  borderRadius: DEFAULT_BORDER_RADIUS,
  shadow: DEFAULT_SHADOW,
  ...SCENE_DEFAULTS,
  selectedPresetId: null,
  transform: DEFAULT_TRANSFORM,
  viewZoom: null,
  customPresets: [],
  activeTool: 'select',
  annotations: [],
  selectedAnnotationId: null,
  toolDefaults: DEFAULT_TOOL_DEFAULTS,
  history: emptyHistory(),

  setPadding: (padding) => set({ padding, paddingTouched: true }),

  setScreenshot: (screenshot) => {
    if (screenshot && openCapture) {
      openCapture(screenshot);
      return;
    }
    const previous = get();
    if (previous.screenshot && previous.screenshot !== screenshot) {
      previous.screenshot.close();
    }
    closeBackgroundImage(previous.background);
    set({ ...captureDefaults(screenshot), captureId: nextCaptureId() });
  },

  replaceScreenshot: (screenshot) => {
    const previous = get().screenshot;
    if (previous && previous !== screenshot) {
      previous.close();
    }
    set({ screenshot });
  },

  updateBackground: (background) => {
    const current = get().background;
    if (background.type === 'image' && current.type === 'image' && current.source) {
      if (background.source !== current.source) {
        current.source.close();
      }
    } else if (background.type !== 'image' && current.type === 'image' && current.source) {
      current.source.close();
    }

    if (background.type === 'gradient') {
      set({
        background: {
          type: 'gradient',
          presetId: background.presetId ?? DEFAULT_GRADIENT_PRESET_ID,
          ...(background.custom && { custom: background.custom }),
        },
      });
      return;
    }

    if (background.type === 'solid') {
      set({
        background: {
          type: 'solid',
          color: background.color ?? DEFAULT_SOLID_COLOR,
        },
      });
      return;
    }

    set({
      background: {
        type: 'image',
        source: background.source ?? null,
      },
    });
  },

  setBorderRadius: (borderRadius) => set({ borderRadius }),

  updateShadow: (shadow) =>
    set((state) => ({
      shadow: { ...state.shadow, ...shadow },
    })),

  updateGlassBorder: (glassBorder) =>
    set((state) => ({
      glassBorder: { ...state.glassBorder, ...glassBorder },
    })),

  resetStyle: () =>
    set({
      background: DEFAULT_BACKGROUND,
      borderRadius: DEFAULT_BORDER_RADIUS,
      shadow: DEFAULT_SHADOW,
      ...SCENE_DEFAULTS,
      paddingTouched: false,
    }),

  updateMockup: (mockup) => set((state) => ({ mockup: { ...state.mockup, ...mockup } })),

  setBackgroundPattern: (backgroundPattern) => set({ backgroundPattern }),

  setAlignment: (alignment) =>
    set((state) => ({
      alignment,
      transform: { ...state.transform, offsetX: 0, offsetY: 0 },
    })),

  addTitle: (kind) => {
    const input = selectRenderInput(get());
    if (!input) {
      return;
    }
    const { canvasWidth, canvasHeight } = computeLayout(input);
    const title = kind === 'title';
    get().pushHistory();
    get().addAnnotation({
      ...createTextAnnotation(
        get().toolDefaults,
        Math.round(canvasWidth / 2),
        Math.round(canvasHeight * (title ? 0.04 : 0.12)),
        title ? 'Your title' : 'Your subtitle'
      ),
      fontSize: Math.round(canvasWidth * (title ? 0.05 : 0.028)),
      fontWeight: title ? 700 : 400,
      align: 'center',
      color: isLightBackground(get().background) ? '#14141a' : '#ffffff',
      backgroundColor: null,
    });
    set({ activeTool: 'select' });
  },

  applyTemplate: (template) => {
    get().pushHistory();
    // Sets the canvas size first: it resets radius, shadow and transform.
    get().setPreset(template.presetId);
    get().updateBackground(template.background);
    set((state) => ({
      mockup: { style: template.mockup, url: state.mockup.url },
      glassBorder: { ...state.glassBorder, enabled: false },
      backgroundPattern: template.pattern,
      padding: template.padding,
      paddingTouched: true,
      borderRadius: template.borderRadius,
      alignment: template.alignment,
      transform: { scale: template.size, offsetX: 0, offsetY: 0 },
    }));

    const input = selectRenderInput(get());
    if (!input) {
      return;
    }
    const { canvasWidth, canvasHeight } = computeLayout(input);
    const previous = get().annotations.filter((a) => a.type === 'text' && a.slot);
    set({
      annotations: [
        ...get().annotations.filter((annotation) => !previous.includes(annotation)),
        ...templateTexts(
          template,
          { width: canvasWidth, height: canvasHeight },
          previous.filter((a) => a.type === 'text')
        ),
      ],
      selectedAnnotationId: null,
    });
  },

  setPreset: (presetId) => set(presetChanges(get(), presetId)),

  setTransform: (transform) =>
    set((state) => ({
      transform: { ...state.transform, ...transform },
    })),

  resetTransform: () => {
    const state = get();
    if (!state.screenshot) {
      set({ transform: DEFAULT_TRANSFORM });
      return;
    }

    const transform = computeInitialTransform(
      state.screenshot,
      state.selectedPresetId,
      state.customPresets,
      state.padding
    );
    set({ transform });
  },

  setViewZoom: (viewZoom) => set({ viewZoom }),

  setCustomPresets: (presets) => set({ customPresets: presets }),

  addCustomPreset: (preset) =>
    set((state) => ({
      customPresets: [...state.customPresets, preset],
    })),

  removeCustomPreset: (id) =>
    set((state) => ({
      customPresets: state.customPresets.filter((p) => p.id !== id),
      selectedPresetId: state.selectedPresetId === id ? null : state.selectedPresetId,
    })),

  applyCustomPresetStyle: (preset) => {
    const style = preset.style;
    if (!style) {
      get().setPreset(preset.id);
      return;
    }

    closeBackgroundImage(get().background);
    set({
      selectedPresetId: preset.id,
      background: style.background,
      padding: style.padding,
      paddingTouched: true,
      borderRadius: style.borderRadius,
      shadow: style.shadow,
    });

    const screenshot = get().screenshot;
    if (screenshot) {
      const transform = computeInitialTransform(
        screenshot,
        preset.id,
        get().customPresets,
        style.padding
      );
      set({ transform });
    }
  },

  setActiveTool: (tool) => set({ activeTool: tool }),

  setAnnotations: (annotations) => set({ annotations }),

  addAnnotation: (annotation) =>
    set((state) => ({
      annotations: [...state.annotations, annotation],
      selectedAnnotationId: annotation.id,
    })),

  updateAnnotation: (id, patch) =>
    set((state) => ({
      annotations: state.annotations.map((annotation) =>
        annotation.id === id ? ({ ...annotation, ...patch } as Annotation) : annotation
      ),
    })),

  removeAnnotation: (id) =>
    set((state) => ({
      annotations: state.annotations.filter((annotation) => annotation.id !== id),
      selectedAnnotationId: state.selectedAnnotationId === id ? null : state.selectedAnnotationId,
    })),

  selectAnnotation: (id) => set({ selectedAnnotationId: id }),

  updateToolDefaults: (patch) =>
    set((state) => ({
      toolDefaults: { ...state.toolDefaults, ...patch },
    })),

  pushHistory: () => {
    const { annotations, history } = get();
    const snapshot = cloneAnnotations(annotations);
    const past = [...history.past, snapshot].slice(-HISTORY_MAX);
    set({
      history: {
        past,
        future: [],
      },
    });
  },

  commitHistory: () => {
    get().pushHistory();
  },

  undo: () => {
    const { annotations, history } = get();
    if (history.past.length === 0) {
      return;
    }

    const previous = history.past[history.past.length - 1];
    const past = history.past.slice(0, -1);
    const current = cloneAnnotations(annotations);

    set({
      annotations: cloneAnnotations(previous ?? []),
      selectedAnnotationId: null,
      history: {
        past,
        future: [current, ...history.future],
      },
    });
  },

  redo: () => {
    const { annotations, history } = get();
    if (history.future.length === 0) {
      return;
    }

    const next = history.future[0];
    const future = history.future.slice(1);
    const current = cloneAnnotations(annotations);

    set({
      annotations: cloneAnnotations(next ?? []),
      selectedAnnotationId: null,
      history: {
        past: [...history.past, current].slice(-HISTORY_MAX),
        future,
      },
    });
  },
}));

/** Annotations and undo steps moved with the capture, or null when nothing has to follow. */
function followPlacement(
  prev: SceneState,
  state: SceneState & Pick<EditorState, 'history'>
): Pick<EditorState, 'annotations' | 'history'> | null {
  const newCanvas = state.selectedPresetId !== prev.selectedPresetId;
  const follows = (annotation: Annotation) =>
    annotation.type === 'blur' || (newCanvas && annotation.type === 'text');
  const lists = [state.annotations, ...state.history.past, ...state.history.future];
  if (!lists.some((list) => list.some(follows))) {
    return null;
  }
  const before = selectRenderInput(prev);
  const after = selectRenderInput(state);
  if (!before || !after) {
    return null;
  }
  const from = computeLayout(before);
  const to = computeLayout(after);
  const move = (list: Annotation[]) => followScene(list, from, to, newCanvas);
  return {
    annotations: move(state.annotations),
    history: { past: state.history.past.map(move), future: state.history.future.map(move) },
  };
}

/** Takes a capture that is not open off a saved preset that no longer exists, masks included. */
export function leavePreset<T extends ReturnType<typeof takeCapture>>(
  capture: T,
  customPresets: FramePreset[]
): T {
  const before = { ...capture, customPresets };
  const after = { ...before, selectedPresetId: null };
  return { ...capture, selectedPresetId: null, ...followPlacement(before, after) };
}

/** What can move the capture or resize the canvas. */
const PLACEMENT_KEYS = [
  'padding',
  'transform',
  'alignment',
  'mockup',
  'selectedPresetId',
  'customPresets',
] as const;

// Blur masks are placed on the canvas, so they have to follow the capture when it moves,
// in the history too. A new bitmap is Balance's job, which shifts annotations itself.
useEditorStore.subscribe((state, prev) => {
  if (!state.screenshot || state.screenshot !== prev.screenshot) {
    return;
  }
  if (PLACEMENT_KEYS.every((key) => state[key] === prev[key])) {
    return;
  }
  const moved = followPlacement(prev, state);
  if (moved) {
    useEditorStore.setState(moved);
  }
});
