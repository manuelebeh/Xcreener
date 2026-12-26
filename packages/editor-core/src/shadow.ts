import { DEFAULT_SHADOW, type ShadowConfig } from './types';

/** Shadow for a single 0-100 strength. Blur and drop grow with it; 35 gives `DEFAULT_SHADOW`. */
export function shadowFromStrength(strength: number): ShadowConfig {
  const opacity = strength / 100;
  const ratio = opacity / DEFAULT_SHADOW.opacity;
  return {
    ...DEFAULT_SHADOW,
    opacity,
    blur: Math.round(DEFAULT_SHADOW.blur * ratio),
    offsetY: Math.round(DEFAULT_SHADOW.offsetY * ratio),
  };
}
