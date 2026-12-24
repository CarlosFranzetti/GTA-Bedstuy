// CARSIZE: pack-size cars on the narrowest streets. Pure numbers (src/world/streetFit.ts + the real specs); no simulation.
import { describe, expect, it } from 'vitest';
import { VEHICLE_SPECS, OLD_VEHICLE_SPECS } from '@/entities/Vehicle';
import { laneOffsetFor, parkedCentreFor, CENTRE_MIN, CENTRE_FLOOR, LANE_CLEAR, KERB_EDGE } from '@/world/streetFit';
import { FINAL_FACTORS, STREET_FIT_SCALE, HEAVY_AT_PACK_SCALE } from '@/entities/carSize';

const sedanW = VEHICLE_SPECS.sedan.width;
const fit = (road: number, laneW = sedanW, parkW = sedanW) => {
  const off = laneOffsetFor(road);
  const pc = parkedCentreFor(road, parkW);
  return { off, centreGap: off - laneW / 2, clear: (pc - parkW / 2) - (off + laneW / 2), kerbOver: pc + parkW / 2 - road / 2 };
};

describe('pack size, shrunk to the street (CARSIZE2)', () => {
  it('the shrink is at most 5 percent and the sedan is 5.10 x 1.96 x 1.40', () => {
    expect(STREET_FIT_SCALE).toBeGreaterThanOrEqual(0.95);
    const s = VEHICLE_SPECS.sedan;
    expect(s.length).toBeCloseTo(5.1, 2); expect(s.width).toBeCloseTo(1.958, 2); expect(s.height).toBeCloseTo(1.397, 2);
    expect(s.length / OLD_VEHICLE_SPECS.sedan.length).toBeCloseTo(FINAL_FACTORS.L, 3);
  });
  it('trucks and the bus are at today\'s size', () => {
    expect(HEAVY_AT_PACK_SCALE).toBe(false);
    for (const t of ['boxtruck', 'bus', 'garbage', 'schoolbus', 'flatbed'] as const) {
      expect(VEHICLE_SPECS[t].width, t).toBe(OLD_VEHICLE_SPECS[t].width);
      expect(VEHICLE_SPECS[t].length, t).toBe(OLD_VEHICLE_SPECS[t].length);
    }
  });
  it('SUVs and pickups are about 10 to 12 percent taller than the sedan', () => {
    for (const t of ['suv', 'bigsuv', 'copsuv', 'crossover', 'pickup', 'minitruck', 'wedgetruck'] as const) {
      const r = VEHICLE_SPECS[t].height / VEHICLE_SPECS.sedan.height;
      expect(r, t).toBeGreaterThan(1.09); expect(r, t).toBeLessThan(1.13);
    }
  });
});

describe('street fit', () => {
  it('9.1 m street: 0.35 m to the centre line and 0.25 m to a parked sedan, parked cars inside the kerb', () => {
    const f = fit(9.1);
    expect(f.kerbOver).toBeLessThanOrEqual(-KERB_EDGE + 1e-9);
    expect(f.clear).toBeGreaterThanOrEqual(0.25 - 0.005);
    expect(f.centreGap).toBeGreaterThanOrEqual(CENTRE_FLOOR - 0.005);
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
