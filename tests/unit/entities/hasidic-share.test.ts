// HASIDIC2: the neighbours' share of the street follows the place and the hour on the real-street map, and is unchanged without a place.
import { describe, expect, it } from 'vitest';
import { Rng } from '@/core/Rng';
import { hasidicFactor, pickPedVariant, resetPopulation, setPedPlace } from '@/entities/models/pedBody';
import { PED_SPECS } from '@/textures/painters/ped';

const share = (at: [number, number] | null, hour: number): { share: number; pairs: number } => {
  resetPopulation();
  const rng = new Rng(7), N = 20000;
  let n = 0, pairs = 0, prev = false;
  for (let i = 0; i < N; i++) {
    setPedPlace(at ? { x: at[0] + (i % 40) * 17, z: at[1] } : null);
    const h = PED_SPECS[pickPedVariant(rng, hour, false)].group === 'hj';
    if (h) n++;
    if (h && prev) pairs++;
    prev = h;
  }
  resetPopulation();
  return { share: n / N, pairs: pairs / Math.max(1, n) };
};

describe('where the neighbours are met', () => {
  it('keeps the street mix where no place is given', () => { expect(share(null, 13).share).toBeCloseTo(0.07, 2); });
  it('has more of them north of Myrtle Avenue, fewer to the south and at night, often two together', () => {
    const north = share([-300, -700], 13), south = share([-300, -50], 13), night = share([-300, -700], 2);
    expect(north.share).toBeGreaterThan(0.14);
    expect(north.share).toBeLessThan(0.3);
    expect(south.share).toBeLessThan(0.05);
    expect(night.share).toBeLessThan(north.share / 3);
    expect(north.pairs).toBeGreaterThan(0.2);
    expect(hasidicFactor(-300, -1100, 13)).toBeGreaterThan(hasidicFactor(-300, -300, 13));
  });
});
