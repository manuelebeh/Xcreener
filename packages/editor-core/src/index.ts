export {
  createAnnotationFromDrag,
  createTextAnnotation,
} from './annotations/create';
export {
  getResizeAnchor,
  moveAnnotation,
  resizeAnnotation,
} from './annotations/resize';
export {
  TEXT_LINE_HEIGHT,
  type TextBlock,
  textAnchor,
  textBlock,
  textFont,
} from './annotations/text';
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
  CUSTOM_GRADIENT_ID,
  DEFAULT_GRADIENT_PRESET_ID,
  DEFAULT_SOLID_COLOR,
  GRADIENT_PRESETS,
  GRADIENT_SWATCHES,
  getGradientPreset,
  MESH_SWATCHES,
  resolveGradient,
  SOLID_SWATCHES,
} from './gradients';
export {
  getResizeHandles,
  hitTestAnnotation,
  hitTestHandle,
  hitTestSingleAnnotation,
} from './hitTest';
export { type MockupInsets, mockupInsets, mockupOuterRect } from './mockup';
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
  STORE_PRESETS,
} from './presets';
export { shadowFromStrength } from './shadow';

export type {
  Alignment,
  AspectRatio,
  BackgroundConfig,
  BackgroundPattern,
  ComputedLayout,
  CustomGradient,
  FramePreset,
  GlassBorderConfig,
  GradientPreset,
  GradientStop,
  LayoutRect,
  MeshBlob,
  MockupConfig,
  MockupStyle,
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
  DEFAULT_ALIGNMENT,
  DEFAULT_BACKGROUND,
  DEFAULT_BORDER_RADIUS,
  DEFAULT_GLASS_BORDER,
  DEFAULT_MOCKUP,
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
