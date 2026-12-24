/**
 * CARFIRE: the sound of a car blowing up, made in code (no sample). Pure numbers here; AudioSystem.playExplosion draws the graph.
 * Levels (SOUNDS set the street's levels: an impact peaks at 0.6 on the effects bus, the radio sits at 0.7 x its own level):
 * the boom peaks at 0.4 beside the car and falls with distance like a point source, so across a block it is a thump under the radio, not on top of it.
 */
export const BOOM_PEAK = 0.4;
/** Distance (m) at which the boom has fallen by half. */
export const BOOM_HALF = 22;
/** Heard at all inside this many metres. */
export const BOOM_AUDIBLE = 260;

/** Peak gain 0..BOOM_PEAK for a listener `dist` metres from the blast. */
export function boomLevel(dist: number): number {
  if (!(dist >= 0) || dist > BOOM_AUDIBLE) return 0;
  return BOOM_PEAK / (1 + dist / BOOM_HALF);
}
/** Low-pass cutoff (Hz) of the blast's crack: far away it is all rumble. */
export function boomBrightness(dist: number): number { return Math.max(260, 3200 / (1 + dist / 18)); }
