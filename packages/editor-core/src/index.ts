export {
  createAnnotationFromDrag,
  createTextAnnotation,
} from './annotations/create';
export {
  getResizeAnchor,
  moveAnnotation,
  resizeAnnotation,
} from './annotations/resize';
export type {
  Annotation,
  AnnotationBounds,
  ArrowAnnotation,
  BlurAnnotation,
  BlurMode,
  EditorTool,
  EllipseAnnotation,
  HighlightAnnotation,
  LineAnnotation,
  RectAnnotation,
  ResizeHandle,
  ResizeHandleId,
  TextAnnotation,
  ToolDefaults,
} from './annotations/types';
export {
  DEFAULT_TOOL_DEFAULTS,
  HISTORY_MAX,
} from './annotations/types';
export {
  cloneAnnotations,
  createAnnotationId,
  getAnnotationBounds,
  isAnnotationTooSmall,
  isDrawTool,
  normalizeRect,
} from './annotations/utils';
export {
  clampBlurRect,
  gaussianBlurImageData,
  pixelateImageData,
} from './blur/pixelOps';
export {
  autoFramePadding,
  autoPadding,
  computeLayout,
  zoomTransformAtPointer,
} from './computeLayout';
export { fitGpuTextureSize, fitPreviewSize, MAX_GPU_TEXTURE_SIZE } from './fitPreviewSize';
export {
  DEFAULT_GRADIENT_PRESET_ID,
  DEFAULT_SOLID_COLOR,
  GRADIENT_PRESETS,
  getGradientPreset,
} from './gradients';
export {
  getResizeHandles,
  hitTestAnnotation,
  hitTestHandle,
  hitTestSingleAnnotation,
} from './hitTest';
export type { PresetStyleDefaults } from './presets';
export {
  BUILT_IN_PRESETS,
  FREE_PRESET_ID,
  fitTransform,
  getFreePreset,
  getNetworkPresets,
  getPresetById,
  getPresetLabel,
  getPresetStyleDefaults,
  PRESET_STYLE_DEFAULTS,
  resolvePresetPadding,
  SOCIAL_NETWORKS,
  SOCIAL_PRESETS,
  STANDARD_PRESETS,
} from './presets';

export type {
  AspectRatio,
  BackgroundConfig,
  ComputedLayout,
  FramePreset,
  GlassBorderConfig,
  GradientPreset,
  GradientStop,
  LayoutRect,
  PresetCategory,
  RenderInput,
  ScreenshotDimensions,
  ScreenshotTransform,
  ShadowConfig,
  SocialNetwork,
  WatermarkConfig,
  WatermarkPosition,
} from './types';
export {
  DEFAULT_BACKGROUND,
  DEFAULT_BORDER_RADIUS,
  DEFAULT_GLASS_BORDER,
  DEFAULT_SHADOW,
  DEFAULT_TRANSFORM,
  DEFAULT_WATERMARK,
} from './types';
export {
  computeWatermarkBox,
  WATERMARK_FONT_SIZE,
  WATERMARK_PADDING,
  type WatermarkBox,
  watermarkLabel,
} from './watermark';
