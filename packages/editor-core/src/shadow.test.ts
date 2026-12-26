import { describe, expect, it } from 'vitest';
import { shadowFromStrength } from './shadow';
import { DEFAULT_SHADOW } from './types';

describe('shadowFromStrength', () => {
  it('matches the default shadow at 35', () => {
    expect(shadowFromStrength(35)).toEqual(DEFAULT_SHADOW);
  });

  it('removes the shadow at 0', () => {
    expect(shadowFromStrength(0)).toMatchObject({ opacity: 0, blur: 0, offsetY: 0 });
  });

  it('grows blur and drop with the strength', () => {
    expect(shadowFromStrength(80)).toMatchObject({ opacity: 0.8, blur: 55, offsetY: 18 });
  });
});
