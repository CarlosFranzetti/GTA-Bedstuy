/**
 * CARSIZE (29 Nov 2026): how pack-size cars fit a street. Pure numbers, shared by the lane builders (Grid.ts, roadnet/lanes.ts),
 * the signal heads and the parked-car placement in TrafficSystem. `width` is always the kerb-to-kerb road width (m).
 *
 *   |<--- half street H --------------------->|
 *   centre | gap | lane car | clear | parked car | edge | kerb
 *
 * Rules, for the reference (sedan) car width: a lane car keeps CENTRE_MIN from the centre line and LANE_CLEAR from a car parked
 * beside it, and a parked car sits KERB_EDGE inside the kerb. On a street too narrow for all three (CARSIZE2: the 9.1 m real-map street
 * has 0.60 m to spare after two 1.958 m cars, not 0.75 m) the centre gap gives first, down to CENTRE_FLOOR 0.35 m, and the parked clearance
 * takes the rest (0.25 m): 0.35 m and 0.25 m on 9.1 m.
 */
import { PACK_FACTORS, STREET_FIT_SCALE } from '@/entities/carSize';

/** the reference (sedan) width: today's 1.83 m sedan at the final factors (1.958 m since CARSIZE2) */
export const REF_CAR_W = Math.round(1.83 * PACK_FACTORS.W * STREET_FIT_SCALE * 1000) / 1000;
/** wanted gap from a lane car to the centre line, and the least we accept on a street too narrow for it */
export const CENTRE_MIN = 0.5;
export const CENTRE_FLOOR = 0.35;
export const LANE_CLEAR = 0.25;
/** a parked car sits this far inside the kerb (CARSIZE2: 0.05 -> 0.03 so the 9.1 m street reaches 0.35 m and 0.25 m with 0.95) */
export const KERB_EDGE = 0.03;
/** the lane offset on a street with room (the value before CARSIZE: also the upper limit) */
export const LANE_OFFSET_MAX = 2.0;
/** on a wide street a parked car sits this far past the lane car's clearance rather than flush to the far kerb (m) */
export const PARK_WIDE_EXTRA = 0.35;

/** Offset of each lane from the centre line of a two-way street. */
export function laneOffsetFor(width: number): number {
  const half = width / 2;
  const hi = half - KERB_EDGE - REF_CAR_W - LANE_CLEAR - REF_CAR_W / 2;
  const lo = CENTRE_MIN + REF_CAR_W / 2;
  if (hi >= lo) return Math.min(LANE_OFFSET_MAX, Math.max(lo, Math.min(hi, LANE_OFFSET_MAX)));
  // too narrow for 0.5 + 0.25: centre gap = slack - 0.25 down to CENTRE_FLOOR (slack 0.6), below that in proportion (0.35 : 0.25)
  const slack = half - KERB_EDGE - 2 * REF_CAR_W;
  const centre = Math.min(CENTRE_MIN, Math.max(slack * (CENTRE_FLOOR / (CENTRE_FLOOR + LANE_CLEAR)), slack - LANE_CLEAR));
  return Math.max(0.2, centre + REF_CAR_W / 2);
}

/** Distance of a parked car's centre from the centre line (m), for a car of the given width. */
export function parkedCentreFor(width: number, carWidth: number): number {
  const flush = width / 2 - KERB_EDGE - carWidth / 2;
  const open = laneOffsetFor(width) + REF_CAR_W / 2 + LANE_CLEAR + carWidth / 2 + PARK_WIDE_EXTRA;
  return Math.min(flush, open);
}
