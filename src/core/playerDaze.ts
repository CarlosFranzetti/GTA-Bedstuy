/**
 * CLUB3: what a loud place does to the player, as plain numbers. Whoever makes him dizzy sets `tick` and fills the rest;
 * entities/Player.ts calls `tick` each of its own steps (so it stops with the game) and obeys `speed`, `weave` and `down`,
 * core/Camera.ts rolls the room camera by `sway`, and combat/vitals.ts takes `bruise` off the health once.
 * All at rest, nothing is changed.
 */
import type { Vec2 } from './Math2';

export const playerDaze = {
  tick: null as ((dt: number, body: { pos: Vec2; vel: Vec2; heading: number }) => void) | null,
  /** share of his walking speed */
  speed: 1,
  /** radians his path is bent off where he steers */
  weave: 0,
  /** camera roll, radians */
  sway: 0,
  /** he is on the floor */
  down: false,
  /** health still to be taken (never the last point) */
  bruise: 0,
};
