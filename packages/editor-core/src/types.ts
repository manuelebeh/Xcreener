import type { Annotation } from './annotations/types';

export interface ScreenshotDimensions {
  width: number;
  height: number;
}

export interface GradientStop {
  offset: number;
  color: string;
}

export interface GradientPreset {
  id: string;
  name: string;
  angle: number;
  stops: GradientStop[];
  /** Soft color spots over a base color. When set, it is drawn instead of the stops. */
  mesh?: { base: string; blobs: MeshBlob[] };
}

export interface MeshBlob {
  /** Center, as fractions of the canvas. */
  x: number;
  y: number;
  color: string;
  /** Where the color has faded out, as a fraction of the farthest-corner distance. */
  radius: number;
}

/** Window or device drawn around the screenshot. */
export type MockupStyle =
  | 'none'
  | 'macos-light'
  | 'macos-dark'
  | 'windows-light'
  | 'windows-dark'
  | 'stack-light'
  | 'stack-dark'
  | 'phone'
  | 'tablet'
  | 'laptop';

export interface MockupConfig {
  style: MockupStyle;
  /** Address shown in the title bar of window frames. Empty: no address bar. */
  url: string;
  /** `#rrggbb` body or title bar color. Unset: the frame's own. */
  color?: string;
  /** Multiplies the frame's thickness. 1 when unset. */
  bezel?: number;
  /** Dynamic Island drawn over the top of a phone's screen. */
  notch?: boolean;
}

export type BackgroundPattern = 'none' | 'waves' | 'dots' | 'grid' | 'circles';

/** Edge of the canvas the screenshot sticks to on each axis; 0 centers it. */
export interface Alignment {
  x: -1 | 0 | 1;
  y: -1 | 0 | 1;
}

/** User-picked two-color gradient. Colors are `#rrggbb`. */
export interface CustomGradient {
  from: string;
  to: string;
  /** Canvas degrees: 0 points right, 90 points down. */
  angle: number;
}

export type BackgroundConfig =
  /** `custom` is set only when `presetId` is `CUSTOM_GRADIENT_ID`. */
  | { type: 'gradient'; presetId: string; custom?: CustomGradient }
  | { type: 'solid'; color: string }
  | { type: 'image'; sourceId: string | null };

export interface ShadowConfig {
  opacity: number;
  blur: number;
  offsetX: number;
  offsetY: number;
  color: string;
}

/** Liquid glass bezel drawn in the padding, around the screenshot. */
export interface GlassBorderConfig {
  enabled: boolean;
  /** Bezel width in canvas pixels. */
  thickness: number;
}

export type AspectRatio = `${number}:${number}` | 'free';

export type PresetCategory = 'social' | 'standard' | 'custom';

export type SocialNetwork =
  | 'twitter'
  | 'linkedin'
  | 'instagram'
  | 'facebook'
  | 'youtube'
  | 'threads'
  | 'reddit'
  | 'pinterest'
  | 'snapchat'
  | 'producthunt'
  | 'dribbble';

export interface FramePreset {
  id: string;
  name: string;
  category: PresetCategory;
  width: number;
  height: number;
  aspectRatio: AspectRatio;
  icon?: string;
  network?: SocialNetwork;
}

export interface ScreenshotTransform {
  scale: number;
  offsetX: number;
  offsetY: number;
}

export const DEFAULT_TRANSFORM: ScreenshotTransform = {
  scale: 1,
  offsetX: 0,
  offsetY: 0,
};

export interface LayoutRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface ComputedLayout {
  canvasWidth: number;
  canvasHeight: number;
  screenshot: LayoutRect;
  content: LayoutRect;
}

export type WatermarkPosition = 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right';

export interface WatermarkConfig {
  enabled: boolean;
  logoPath?: string | null;
  displayName?: string | null;
  url?: string | null;
  position: WatermarkPosition;
  opacity: number;
}

export const DEFAULT_WATERMARK: WatermarkConfig = {
  enabled: true,
  logoPath: null,
  displayName: 'Xcreener',
  url: null,
  position: 'bottom-right',
  /** Percent (0-100), like the desktop setting; drawWatermark divides by 100. */
  opacity: 45,
};

export interface RenderInput {
  screenshot: ScreenshotDimensions;
  background: BackgroundConfig;
  padding: number;
  borderRadius: number;
  shadow: ShadowConfig;
  /** Omitted or disabled: no glass bezel. */
  glassBorder?: GlassBorderConfig;
  /** Window or device frame. Takes the place of the glass bezel. */
  mockup?: MockupConfig;
  backgroundPattern?: BackgroundPattern;
  alignment?: Alignment;
  frame: FramePreset | null;
  transform: ScreenshotTransform;
  annotations: Annotation[];
  selectedAnnotationId: string | null;
  watermark?: WatermarkConfig;
}

export const DEFAULT_BORDER_RADIUS = 12;

export const DEFAULT_MOCKUP: MockupConfig = { style: 'none', url: '' };
export const DEFAULT_ALIGNMENT: Alignment = { x: 0, y: 0 };

export const DEFAULT_GLASS_BORDER: GlassBorderConfig = {
  enabled: true,
  thickness: 16,
};

export const DEFAULT_SHADOW: ShadowConfig = {
  opacity: 0.35,
  blur: 24,
  offsetX: 0,
  offsetY: 8,
  color: '#000000',
};

export const DEFAULT_BACKGROUND: BackgroundConfig = {
  type: 'gradient',
  presetId: 'candy-sherbet',
};
