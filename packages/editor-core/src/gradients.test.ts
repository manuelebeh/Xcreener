import { describe, expect, it } from 'vitest';
import {
  CUSTOM_GRADIENT_ID,
  DEFAULT_GRADIENT_PRESET_ID,
  GRADIENT_PRESETS,
  GRADIENT_SWATCHES,
  getGradientPreset,
  MESH_SWATCHES,
  resolveGradient,
  SOLID_SWATCHES,
} from './gradients';

describe('GRADIENT_PRESETS', () => {
  it('provides at least 50 gradient presets', () => {
    expect(GRADIENT_PRESETS.length).toBeGreaterThanOrEqual(50);
  });

  it('uses unique preset ids', () => {
    const ids = GRADIENT_PRESETS.map((preset) => preset.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});

describe('swatches', () => {
  it('offers distinct swatches that resolve to themselves', () => {
    const swatches = [...GRADIENT_SWATCHES, ...MESH_SWATCHES];
    expect(new Set(swatches.map((preset) => preset.id)).size).toBe(swatches.length);
    for (const preset of swatches) {
      expect(getGradientPreset(preset.id)).toBe(preset);
    }
    expect(new Set(SOLID_SWATCHES).size).toBe(SOLID_SWATCHES.length);
    expect(MESH_SWATCHES.every((preset) => preset.mesh)).toBe(true);
  });
});

describe('resolveGradient', () => {
  it('builds a gradient from custom colors', () => {
    const custom = { from: '#112233', to: '#445566', angle: 45 };
    expect(
      resolveGradient({ type: 'gradient', presetId: CUSTOM_GRADIENT_ID, custom })
    ).toMatchObject({
      angle: 45,
      stops: [
        { offset: 0, color: '#112233' },
        { offset: 1, color: '#445566' },
      ],
    });
  });

  it('still resolves presets that the pickers no longer offer', () => {
    expect(resolveGradient({ type: 'gradient', presetId: 'indigo' })).toBe(
      getGradientPreset('indigo')
    );
  });

  it('falls back to the default for unknown ids and missing custom colors', () => {
    for (const presetId of ['nope', CUSTOM_GRADIENT_ID]) {
      expect(resolveGradient({ type: 'gradient', presetId }).id).toBe(DEFAULT_GRADIENT_PRESET_ID);
    }
  });
});
