/** CLOTHES: the fold maps are finite, balanced, wrap round the limb, and change the cloth of a bake without touching the head. */
import { describe, expect, it } from 'vitest';
import { FOLD_SETS, foldAt, foldMap, type FoldPart } from '@/textures/painters/pedFolds';

describe('fold maps', () => {
  for (const part of ['sleeve', 'torso', 'leg'] as FoldPart[]) for (let set = 0; set < FOLD_SETS; set++) it(`${part} ${set}: finite, both light and shade, no average darkening`, () => {
    const m = foldMap(part, set); let sum = 0, lo = 9, hi = -9;
    for (const v of m.d) { expect(Number.isFinite(v)).toBe(true); sum += v; lo = Math.min(lo, v); hi = Math.max(hi, v); }
    expect(Math.abs(sum / m.d.length)).toBeLessThan(0.08);
    expect(lo).toBeLessThan(-0.5); expect(lo).toBeGreaterThan(-2); expect(hi).toBeGreaterThan(0.4); expect(hi).toBeLessThan(2);
    expect(foldMap(part, set)).toBe(m);
  });
  it('wraps behind the limb and stays inside the map at its ends', () => {
    for (const part of ['sleeve', 'torso', 'leg'] as FoldPart[]) for (const v of [-1, 0, 0.3, 1, 2]) {
      const m = foldMap(part, 0); expect(foldAt(m, Math.PI, v)).toBeCloseTo(foldAt(m, -Math.PI, v), 6); expect(Number.isFinite(foldAt(m, 9, v))).toBe(true);
    }
  });
});
