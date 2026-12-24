/**
 * Fists: a quick alternating left-right jab (0.35 s each); a third press inside a short window is a heavier, slower hit.
 * `FistCombo` is the timing (no world, no three.js); `inFistArc` is the reach test.
 */
import { angleDiff, forwardFromHeading, headingFromVec, type Vec2 } from '@/core/Math2';

export const FIST = {
  /** reach from the body centre to the target centre, metres */
  range: 1.2,
  /** total width of the cone in front of the body, degrees */
  arcDeg: 70,
  /** seconds per jab, and for the heavy hit */
  swing: 0.35,
  heavySwing: 0.5,
  /** the blow lands this far (fraction) into the swing */
  impactAt: 0.4,
  /** a press this soon after the previous swing ended continues the chain; the third in the chain is heavy */
  comboWindow: 0.55,
  /** inside this distance a target is hit whatever the angle (they are against the player's body) */
  closeRange: 0.45,
  /** COMBAT3: the finisher kick that can follow the heavy hit, the running attack and the kick at a person on the ground */
  kickSwing: 0.55,
  kickImpactAt: 0.45,
  runSwing: 0.5,
  runImpactAt: 0.45,
  groundSwing: 0.42,
  groundImpactAt: 0.4,
  /** seconds a blow stays "active" after it lands (the window in which it still counts as the same blow) */
  activeFor: 0.08,
} as const;

/** L jab, R cross, H hook (heavy), K finisher kick (fourth of a chain), S running attack, G kick at a person on the ground. */
export type Swing = 'L' | 'R' | 'H' | 'K' | 'S' | 'G';
export type SwingPhase = 'windup' | 'active' | 'recovery';
const SWING_TIMES: Record<Swing, { dur: number; at: number }> = {
  L: { dur: FIST.swing, at: FIST.impactAt }, R: { dur: FIST.swing, at: FIST.impactAt }, H: { dur: FIST.heavySwing, at: 0.5 },
  K: { dur: FIST.kickSwing, at: FIST.kickImpactAt }, S: { dur: FIST.runSwing, at: FIST.runImpactAt }, G: { dur: FIST.groundSwing, at: FIST.groundImpactAt },
};
/** Seconds into a swing at which it lands (the existing tests pin 0.4 of 0.35 for a jab and `heavySwing * impactAt` for the hook). */
export const impactTime = (s: Swing): number => (s === 'H' ? FIST.heavySwing * FIST.impactAt : SWING_TIMES[s].dur * SWING_TIMES[s].at);
/** How hard a blow reads (0..1): the weight of the sound, the camera nudge and the hit-stop. */
export const SWING_STRENGTH: Record<Swing, number> = { L: 0.3, R: 0.45, H: 1, K: 1, S: 0.9, G: 0.5 };
/** Blows that put a standing person down or that hurt like a heavy hit. */
export const isHeavySwing = (s: Swing): boolean => s === 'H' || s === 'K' || s === 'S';

/** True when `target` is within reach and inside the cone in front of a body at `origin` facing `heading`. */
export function inFistArc(origin: Vec2, heading: number, target: Vec2, range: number = FIST.range, arcDeg: number = FIST.arcDeg): boolean {
  const dx = target.x - origin.x, dz = target.z - origin.z;
  const d = Math.hypot(dx, dz);
  if (d > range) return false;
  if (d <= FIST.closeRange) return true;
  const off = Math.abs(angleDiff(heading, headingFromVec({ x: dx, z: dz })));
  return off <= (arcDeg * Math.PI) / 360;
}

/** The point a swing reaches (for the ray test against cars and walls). */
export function fistTip(origin: Vec2, heading: number, range: number = FIST.range): Vec2 {
  const f = forwardFromHeading(heading);
  return { x: origin.x + f.x * range, z: origin.z + f.z * range };
}

export interface FistImpact { swing: Swing; heavy: boolean; strength: number; kick: boolean }
export interface PressOpts { /** the player is sprinting: a fresh chain starts with the running attack */ running?: boolean; /** the person in front is on the ground: a fresh chain starts with a kick */ targetDown?: boolean }

export class FistCombo {
  /** The swing in progress, or null. */
  swing: Swing | null = null;
  /** seconds into the swing */
  t = 0;
  private hand: 'L' | 'R' = 'L';
  private chain = 0;
  private sinceEnd = 99;
  private queued = false;
  private landed = false;
  /** counts the blows begun (Combat reads it to notice a queued blow starting) */
  serial = 0;
  private queuedOpts: PressOpts = {};

  get duration(): number { return this.swing ? SWING_TIMES[this.swing].dur : FIST.swing; }
  /** wind-up (the arm or leg drawing back), active (the blow lands) and recovery (open to an answer). */
  get phase(): SwingPhase | null {
    if (!this.swing) return null;
    const at = impactTime(this.swing);
    return this.t < at ? 'windup' : this.t < at + FIST.activeFor ? 'active' : 'recovery';
  }
  /** 0..1 through the swing (0 when idle). */
  get progress(): number { return this.swing ? Math.min(1, this.t / this.duration) : 0; }
  get busy(): boolean { return this.swing !== null; }

  /** The action button went down. Starts a swing, or queues one that begins as the current swing ends. */
  press(opts: PressOpts = {}): void {
    if (this.swing) { this.queued = true; this.queuedOpts = opts; return; }
    this.begin(opts);
  }

  cancel(): void { this.swing = null; this.queued = false; this.chain = 0; this.sinceEnd = 99; this.hand = 'L'; }

  private begin(opts: PressOpts = {}): void {
    const inRhythm = this.sinceEnd <= FIST.comboWindow;
    this.chain = inRhythm ? this.chain + 1 : 1;
    if (this.chain === 1 && opts.targetDown) { this.swing = 'G'; this.chain = 0; }
    else if (this.chain === 1 && opts.running) { this.swing = 'S'; this.chain = 0; this.hand = 'L'; }
    else if (this.chain === 3) { this.swing = 'H'; this.hand = 'L'; }
    else if (this.chain >= 4) { this.swing = 'K'; this.chain = 0; this.hand = 'L'; }
    else { this.swing = this.hand; this.hand = this.hand === 'L' ? 'R' : 'L'; }
    this.t = 0;
    this.serial++;
    this.landed = false;
    this.queued = false;
  }

  /** Advance. Returns the impact on the frame the blow lands. */
  update(dt: number): FistImpact | null {
    if (!this.swing) { this.sinceEnd += dt; return null; }
    this.t += dt;
    let out: FistImpact | null = null;
    if (!this.landed && this.t >= impactTime(this.swing)) { this.landed = true; out = { swing: this.swing, heavy: isHeavySwing(this.swing), strength: SWING_STRENGTH[this.swing], kick: this.swing === 'K' || this.swing === 'G' }; }
    if (this.t >= this.duration) {
      this.swing = null; this.sinceEnd = 0;
      if (this.queued) this.begin(this.queuedOpts);
    }
    return out;
  }
}
