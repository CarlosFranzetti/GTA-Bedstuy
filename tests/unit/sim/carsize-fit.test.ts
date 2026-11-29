// CARSIZE: pack-size cars on the narrowest streets. Pure numbers (src/world/streetFit.ts + the real specs); no simulation.
import { describe, expect, it } from 'vitest';
import { VEHICLE_SPECS, OLD_VEHICLE_SPECS } from '@/entities/Vehicle';
import { laneOffsetFor, parkedCentreFor, CENTRE_MIN, LANE_CLEAR, KERB_EDGE } from '@/world/streetFit';
import { PACK_FACTORS } from '@/entities/carSize';

const sedanW = VEHICLE_SPECS.sedan.width;
const fit = (road: number, laneW = sedanW, parkW = sedanW) => {
  const off = laneOffsetFor(road);
  const pc = parkedCentreFor(road, parkW);
  return { off, centreGap: off - laneW / 2, clear: (pc - parkW / 2) - (off + laneW / 2), kerbOver: pc + parkW / 2 - road / 2 };
};

describe('pack size', () => {
  it('sedan is the pack sedan (the owner\'s numbers)', () => {
    const s = VEHICLE_SPECS.sedan;
    expect(s.length).toBeCloseTo(5.37, 2); expect(s.width).toBeCloseTo(2.06, 2); expect(s.height).toBeCloseTo(1.47, 2);
    expect(s.length / OLD_VEHICLE_SPECS.sedan.length).toBeCloseTo(PACK_FACTORS.L, 3);
  });
  it('SUVs and pickups are about 10 to 12 percent taller than the sedan', () => {
    for (const t of ['suv', 'bigsuv', 'copsuv', 'crossover', 'pickup', 'minitruck', 'wedgetruck'] as const) {
      const r = VEHICLE_SPECS[t].height / VEHICLE_SPECS.sedan.height;
      expect(r, t).toBeGreaterThan(1.09); expect(r, t).toBeLessThan(1.13);
    }
  });
});

describe('street fit', () => {
  it('9.1 m street: parked cars inside the kerb, a lane sedan clears a parked sedan; the shortfall is shared (4.87 m needed of 4.55 m)', () => {
    const f = fit(9.1);
    expect(f.kerbOver).toBeLessThanOrEqual(-KERB_EDGE + 1e-9);
    expect(f.clear).toBeGreaterThan(0.15);       // today: -0.28 (overlap)
    expect(f.centreGap).toBeGreaterThan(0.15);
    expect(Math.abs(f.clear - f.centreGap)).toBeLessThan(0.01); // shared equally
  });
  it('10 m grid street meets all three targets', () => {
    const f = fit(10);
    expect(f.clear).toBeGreaterThanOrEqual(LANE_CLEAR - 1e-9);
    expect(f.centreGap).toBeGreaterThanOrEqual(CENTRE_MIN - 1e-9);
    expect(f.kerbOver).toBeLessThanOrEqual(0);
  });
  it('wider streets keep the old 2.0 m lane offset', () => {
    expect(laneOffsetFor(12.2)).toBeCloseTo(2.0, 5);
    expect(laneOffsetFor(14)).toBeCloseTo(2.0, 5);
  });
  it('every type parks inside the kerb on every street 7.5 m and wider', () => {
    for (const road of [7.5, 8.5, 9.1, 9.8, 10, 10.4, 12.2, 14]) for (const t of Object.keys(VEHICLE_SPECS) as (keyof typeof VEHICLE_SPECS)[]) {
      const w = VEHICLE_SPECS[t].width;
      expect(parkedCentreFor(road, w) + w / 2, `${t} on ${road}`).toBeLessThanOrEqual(road / 2 + 1e-9);
    }
  });
});
