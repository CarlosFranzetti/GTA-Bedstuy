/**
 * CARSIZE (29 Nov 2026): how pack-size cars fit a street. Pure numbers, shared by the lane builders (Grid.ts, roadnet/lanes.ts),
 * the signal heads and the parked-car placement in TrafficSystem. `width` is always the kerb-to-kerb road width (m).
 *
 *   |<--- half street H --------------------->|
 *   centre | gap | lane car | clear | parked car | edge | kerb
 *
 * Rules, for the reference (sedan) car width: a lane car keeps CENTRE_MIN from the centre line and LANE_CLEAR from a car parked
 * beside it, and a parked car sits KERB_EDGE inside the kerb. On a street too narrow for all three (the 9.1 m real-map street needs
 * 4.87 m of the 4.55 m half street for two 2.06 m cars) the shortfall is shared: the centre gap and the parked clearance come out equal (0.19 m each on the 9.1 m street).
 */
export const REF_CAR_W = 2.061;
export const CENTRE_MIN = 0.5;
export const LANE_CLEAR = 0.25;
export const KERB_EDGE = 0.05;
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
  return (half - KERB_EDGE - REF_CAR_W) / 2; // equal margins: the parked car's inner edge, halved
}

/** Distance of a parked car's centre from the centre line (m), for a car of the given width. */
export function parkedCentreFor(width: number, carWidth: number): number {
  const flush = width / 2 - KERB_EDGE - carWidth / 2;
  const open = laneOffsetFor(width) + REF_CAR_W / 2 + LANE_CLEAR + carWidth / 2 + PARK_WIDE_EXTRA;
  return Math.min(flush, open);
}
