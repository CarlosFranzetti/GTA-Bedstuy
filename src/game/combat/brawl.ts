/**
 * COMBAT3: street fighting as play. Pure helpers (no three.js, no world): the soft lock-on that picks who a blow is meant for, the
 * lunge that closes the last step, the guard of a person who fights back, and the hook other lanes use to say who stands with whom.
 * Our own numbers and poses; nothing from any game.
 */
import { angleDiff, headingFromVec, type Vec2 } from '@/core/Math2';

export const LOCK = {
  /** a person this near and inside the cone is the target of the next blow (m, degrees across) */
  reach: 1.9,
  coneDeg: 150,
  /** a person on the ground is a target only this close (a kick) */
  downReach: 1.5,
  /** the blow still connects on a locked target out to this distance (m): the body steps in to close the rest */
  hitReach: 1.75,
  /** the body swings toward the target at this rate while a blow winds up (rad/s) */
  turnRate: 14,
  /** the step-in toward a target further than the fist's own reach (m/s) and the stand-off it stops at (m) */
  lungeSpeed: 3.4,
  standOff: 0.95,
  /** a running attack reaches a little further */
  runReach: 2.2,
  /** sprinting: at least this speed (m/s) at the press */
  runSpeed: 4.8,
} as const;

/** What the lock-on reads of a person (a Pedestrian or an Officer has all of it). */
export interface Lockable {
  body: { pos: Vec2; vel: Vec2 };
  state: string;
  readonly isMinor?: boolean;
  /** MCBIBBIMS: a cameo nobody can hurt: no blow is aimed at them */
  readonly unhurtable?: boolean;
}

export const isMinorPerson = (v: { isMinor?: boolean }): boolean => v.isMinor === true;

/**
 * The person a blow is meant for: the nearest ADULT inside the cone in front of `origin` within `reach`; people on their feet come before
 * people on the ground (who count only inside `downReach`, for a kick). Children and teenagers are NEVER chosen (the lead's line): the
 * blow is not aimed at them, the body does not turn toward them.
 */
export function pickLockTarget<T extends Lockable>(origin: Vec2, heading: number, cands: Iterable<T>, reach: number = LOCK.reach, coneDeg: number = LOCK.coneDeg): T | null {
  let best: T | null = null, bestScore = Infinity;
  for (const c of cands) {
    if (isMinorPerson(c) || c.unhurtable) continue;
    const dx = c.body.pos.x - origin.x, dz = c.body.pos.z - origin.z, d = Math.hypot(dx, dz);
    const down = c.state === 'down';
    if (d > (down ? Math.min(reach, LOCK.downReach) : reach)) continue;
    if (d > 0.45 && Math.abs(angleDiff(heading, headingFromVec({ x: dx, z: dz }))) > (coneDeg * Math.PI) / 360) continue;
    const score = d + (down ? 1.2 : 0);
    if (score < bestScore) { bestScore = score; best = c; }
  }
  return best;
}

export function bearingTo(origin: Vec2, target: Vec2): number { return headingFromVec({ x: target.x - origin.x, z: target.z - origin.z }); }

/** Turn `heading` toward `want` by at most `rate * dt`. */
export function turnToward(heading: number, want: number, rate: number, dt: number): number {
  const d = angleDiff(heading, want), step = rate * dt;
  return heading + Math.max(-step, Math.min(step, d));
}

/** The speed the body steps in at, so that at the moment of impact the target is about `standOff` away. 0 when already close enough. */
export function lungeVelocity(origin: Vec2, target: Vec2, timeToImpact: number): Vec2 {
  const dx = target.x - origin.x, dz = target.z - origin.z, d = Math.hypot(dx, dz);
  if (d <= LOCK.standOff + 0.05 || timeToImpact <= 1e-3) return { x: 0, z: 0 };
  const need = d - LOCK.standOff;
  const v = Math.min(LOCK.lungeSpeed, need / Math.max(0.05, timeToImpact));
  return { x: (dx / d) * v, z: (dz / d) * v };
}

/** A hash of (id, n) in 0..1 that never changes: the same person guards the same blows every run. */
export function seeded(id: string, n: number): number {
  let h = 2166136261;
  const s = `${id}:guard:${n}`;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return (h >>> 0) / 4294967296;
}

/** The share of light blows a fighter who has the guard up (their wind-up, the tell) turns aside. */
export const GUARD_SHARE = 0.5;

// ------------------------------------------------------------------------------------------------ allies hook (NPCLIFE)

export type AllyProvider<T = unknown> = (victim: T) => readonly T[];
let provider: AllyProvider | null = null;

/** Another lane (NPCLIFE) says who stands with whom: `setAllyProvider((ped) => [...])`; pass null to remove it. */
export function setAllyProvider(p: AllyProvider | null): void { provider = p; }

/** The people who stand with `ped` (a crew, a family, a gang) and may join a fight against whoever hit them. None until a provider is set. */
export function alliesOf<T>(ped: T): readonly T[] {
  if (!provider) return [];
  try { return (provider(ped) as readonly T[]) ?? []; } catch { return []; }
}
