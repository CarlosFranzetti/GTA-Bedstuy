/**
 * CLUB3: the big speakers at Aftersloth. Stand by one and you go dizzy, then slow and wobbly; stay at the cone and you fall,
 * and come to on a sofa a minute later. The state machine is plain numbers (tested without a room); `startSpeakerDaze` ties it to
 * the player through core/playerDaze.ts. Only the player: the DJ, Los, the bartender and the dancers never come through here.
 */
import type { Vec2 } from '@/core/Math2';
import { playerDaze } from '@/core/playerDaze';
import { playerSeat, type Seat } from '@/core/PlayerSeat';

/** the two stacks, in the room's own coordinates: centre x, the plane of the cones, and their size */
export const SPEAKER_X = [-5.6, 5.6] as const;
export const SPEAKER_Z = -5.75, SPEAKER_W = 1.5, SPEAKER_D = 1.0, SPEAKER_FRONT = SPEAKER_Z + SPEAKER_D / 2;

/** metres from (x, z) to the nearest cone face; behind a stack counts as three times as far */
export function speakerDistance(x: number, z: number): number {
  let best = Infinity;
  for (const sx of SPEAKER_X) {
    const dx = Math.max(0, Math.abs(x - sx) - SPEAKER_W * 0.35), dz = z - SPEAKER_FRONT;
    best = Math.min(best, Math.hypot(dx, dz >= 0 ? dz : dz * 3));
  }
  return best;
}

export const DAZE = {
  /** inside `near` the dose builds, twice as fast inside `close` */
  near: 2.5, close: 1.5,
  dizzyAt: 3, wobblyAt: 7, max: 8, recover: 2.2, steadyAt: 4, clearAt: 0.5,
  /** wobbly and inside `cone` this many seconds: he falls */
  cone: 1.2, fallAfter: 6,
  /** seconds on the floor in sight, seconds to black, seconds back */
  lie: 2.6, fade: 0.8,
  bruise: 8, minutesOut: 1,
} as const;

export type DazeStage = 'clear' | 'dizzy' | 'wobbly' | 'down';

export class SpeakerDaze {
  stage: DazeStage = 'clear';
  dose = 0;
  atCone = 0;
  private downFor = 0;
  private backFor = 0;
  t = 0;

  /** one step; 'wake' exactly once per fall, when the screen is black */
  step(dt: number, distance: number, loud = true): 'wake' | null {
    this.t += dt;
    this.backFor = Math.max(0, this.backFor - dt);
    if (this.stage === 'down') {
      this.downFor += dt;
      if (this.downFor < DAZE.lie + DAZE.fade) return null;
      this.reset(); this.backFor = DAZE.fade;
      return 'wake';
    }
    const near = loud && distance < DAZE.near;
    this.dose = near ? Math.min(DAZE.max, this.dose + dt * (distance < DAZE.close ? 2 : 1)) : Math.max(0, this.dose - dt * DAZE.recover);
    // coming on at one dose and going at a lower one, so a step back does not end it on the spot
    const was = this.stage as DazeStage;
    this.stage = this.dose >= DAZE.wobblyAt || (was === 'wobbly' && this.dose > DAZE.steadyAt) ? 'wobbly' : this.dose >= DAZE.dizzyAt || (was !== 'clear' && this.dose > DAZE.clearAt) ? 'dizzy' : 'clear';
    this.atCone = this.stage === 'wobbly' && near && distance < DAZE.cone ? this.atCone + dt : Math.max(0, this.atCone - dt * 2);
    if (this.atCone >= DAZE.fallAfter) { this.stage = 'down'; this.downFor = 0; }
    return null;
  }

  /** how black the screen is, 0..1 */
  get black(): number { return this.stage === 'down' ? Math.min(1, Math.max(0, (this.downFor - DAZE.lie) / DAZE.fade)) : this.backFor / DAZE.fade; }
  get speed(): number { return this.stage === 'wobbly' ? 0.5 : 1; }
  get weave(): number { return this.stage === 'wobbly' ? 0.5 * Math.sin(this.t * 2.2) + 0.22 * Math.sin(this.t * 3.9) : 0; }
  /** camera roll: nothing at all for somebody who asked for less motion */
  sway(still: boolean): number {
    if (still || this.stage === 'clear' || this.stage === 'down') return 0;
    return (this.stage === 'wobbly' ? 0.075 : 0.035) * Math.sin(this.t * 1.7);
  }
  reset(): void { this.stage = 'clear'; this.dose = 0; this.atCone = 0; this.downFor = 0; this.backFor = 0; }
}

// ---------------------------------------------------------------------------------------------------- the sound

/** Set by the host to the Sound Effects bus (`audio.sfxHost`); without it the speakers are silent here. */
export const speakerSound: { host: () => { ctx: AudioContext; dest: AudioNode } | null } = { host: () => null };

/** our own thump and ring: two oscillators, nothing sampled */
class Synth {
  private ring: { osc: OscillatorNode; gain: GainNode } | null = null;
  /** the ring holds only while it is fed, so a paused or left room falls quiet by itself */
  hold(level: number): void {
    const h = speakerSound.host();
    if (!h) return;
    if (!this.ring) {
      if (level <= 0) return;
      const osc = h.ctx.createOscillator(), gain = h.ctx.createGain();
      osc.frequency.value = 3150; gain.gain.value = 0; osc.connect(gain); gain.connect(h.dest); osc.start();
      this.ring = { osc, gain };
    }
    const g = this.ring.gain.gain, now = h.ctx.currentTime;
    g.cancelScheduledValues(now); g.setTargetAtTime(level, now, 0.15); g.setTargetAtTime(0, now + 0.3, 0.12);
  }
  thump(level: number): void {
    const h = speakerSound.host();
    if (!h || level <= 0) return;
    const now = h.ctx.currentTime, osc = h.ctx.createOscillator(), gain = h.ctx.createGain();
    osc.frequency.setValueAtTime(95, now); osc.frequency.exponentialRampToValueAtTime(42, now + 0.14);
    gain.gain.setValueAtTime(level, now); gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    osc.connect(gain); gain.connect(h.dest); osc.start(now); osc.stop(now + 0.25);
    osc.onended = () => gain.disconnect();
  }
  stop(): void {
    if (!this.ring) return;
    try { this.ring.osc.stop(); this.ring.gain.disconnect(); } catch { /* already gone */ }
    this.ring = null;
  }
}

// ---------------------------------------------------------------------------------------------------- the room

export interface DazeFx { fade(alpha: number): void; say(text: string): void; wait(hours: number): void }
export interface WakeAt { body: Vec2; heading: number; seat: Seat }

const reduced = (): boolean => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * Takes the player in hand while he is in the room. `origin` is where the room stands in the world, `wake` (room coordinates,
 * `seat` too) where he comes to. `loud` is false in a power cut.
 */
export function startSpeakerDaze(origin: Vec2, wake: WakeAt, fx: DazeFx | undefined, loud: () => boolean) {
  const daze = new SpeakerDaze(), synth = new Synth(), still = reduced();
  let at = { x: 0, z: -100 }, was: DazeStage = 'clear', black = 0;
  const rest = (): void => { playerDaze.speed = 1; playerDaze.weave = 0; playerDaze.sway = 0; playerDaze.down = false; };
  playerDaze.tick = (dt, body) => {
    at = { x: body.pos.x - origin.x, z: body.pos.z - origin.z };
    const woke = daze.step(dt, speakerDistance(at.x, at.z), loud());
    if (woke) {
      body.pos.x = origin.x + wake.body.x; body.pos.z = origin.z + wake.body.z; body.vel.x = 0; body.vel.z = 0; body.heading = wake.heading;
      playerSeat.current = { ...wake.seat, x: origin.x + wake.seat.x, z: origin.z + wake.seat.z };
      fx?.wait(DAZE.minutesOut / 60);
      playerDaze.bruise += DAZE.bruise;
      fx?.say('You come to on a sofa a minute later, ears ringing. Somebody has put your feet up.');
    }
    if (daze.stage !== was) {
      if (daze.stage === 'dizzy' && was === 'clear') fx?.say('Your ears ring. That speaker is very close.');
      if (daze.stage === 'wobbly') fx?.say('Your legs go soft. Back away.');
      was = daze.stage;
    }
    if (daze.black !== black) { black = daze.black; fx?.fade(black); }
    playerDaze.speed = daze.speed; playerDaze.weave = daze.weave; playerDaze.sway = daze.sway(still); playerDaze.down = daze.stage === 'down';
    synth.hold(daze.stage === 'clear' ? 0 : daze.stage === 'dizzy' ? 0.012 : 0.028);
  };
  return {
    daze,
    /** where the player was last seen, in the room's own coordinates */
    where: (): { x: number; z: number } => at,
    /** once a beat: the kick in the chest, stronger the nearer */
    beat(): void { if (loud()) synth.thump(0.28 * Math.max(0, 1 - speakerDistance(at.x, at.z) / 4.5)); },
    stop(): void {
      playerDaze.tick = null; rest(); synth.stop(); daze.reset();
      if (black) { black = 0; fx?.fade(0); }
    },
  };
}
