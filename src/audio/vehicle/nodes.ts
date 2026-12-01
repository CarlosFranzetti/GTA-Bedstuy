/**
 * Web Audio side of the vehicle sound model. Works on a live or offline context: everything is AudioParam
 * automation at an explicit time, no node creation per frame. Horn one-shots build nodes per press (rare).
 */
import { EngineSim, engineMix, distanceGain, dopplerRatio, pickNearest, engineVoiceFor, type EngineFrame, type EngineVoice } from './engineModel';
import { hornTones, sirenHz, sirenGateOpen, SIREN_SPAN, HORN_BEAT_CENTS, AIR_BEND, type HornSpec, type SirenMode } from './hornModel';

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

const aimed = new WeakMap<AudioParam, number>();
/**
 * setTargetAtTime that is skipped when the target has not moved: re-aiming at the same target with the same time constant
 * traces the same curve, so a still parameter needs no event. The vehicle layer writes about 30 parameters per frame at 60 fps;
 * every write takes the timeline lock the audio thread also wants, so quiet parameters are left alone.
 * `rel` is the relative change that still counts as a move (frequencies 0.0015 = under 3 cents, gains 0.01 = 0.09 dB).
 */
export function aim(p: AudioParam, v: number, t: number, tc: number, rel = 0.01): void {
  const prev = aimed.get(p);
  if (prev !== undefined && Math.abs(v - prev) <= Math.max(1e-6, Math.abs(prev) * rel)) return;
  aimed.set(p, v);
  p.setTargetAtTime(v, t, tc);
}
const glided = new WeakMap<AudioParam, { v: number; t: number; v0: number; t0: number; end: number; t1: number }>();
/**
 * Pitch that does not depend on the frame rate. The game writes engine state once per drawn frame; `aim` with a 30 ms time constant
 * then turns a rising note into a staircase when frames are slow and into a hold and a jump across a hitch. `glide` instead draws a
 * straight line from where the parameter is now to the new value over `span` (a little longer than the measured gap between frames),
 * aimed slightly ahead along the trend so a late frame finds the note still moving. It keeps its own account of the line it drew, so
 * "where the parameter is now" is exact and needs no `cancelAndHoldAtTime` (which returned wrong values in Chromium when the hold fell
 * on a ramp's end: measured 27 Nov, the value dropped to half for a frame).
 */
export function glide(p: AudioParam, v: number, t: number, span: number, rel = 0.0015): void {
  if (typeof p.linearRampToValueAtTime !== 'function' || typeof p.cancelScheduledValues !== 'function') { aim(p, v, t, Math.max(0.03, Math.min(0.09, span * 0.75)), rel); return; }
  const prev = glided.get(p);
  const H = Math.max(1 / 60, Math.min(0.15, span)) * 1.25;
  let end = v;
  if (prev && t > prev.t && t - prev.t < 0.3) {
    const slope = (v - prev.v) / (t - prev.t);
    end = v + Math.max(-Math.abs(v) * 0.04, Math.min(Math.abs(v) * 0.04, slope * H * 0.5));
  }
  const same = (x: number, y: number) => Math.abs(x - y) <= Math.max(1e-6, Math.abs(y) * rel);
  if (prev && same(end, prev.end) && same(v, prev.v)) return;
  // where the line drawn last time has got to
  const now = !prev ? v : t >= prev.t1 ? prev.end : t <= prev.t0 ? prev.v0 : prev.v0 + (prev.end - prev.v0) * (t - prev.t0) / (prev.t1 - prev.t0);
  glided.set(p, { v, t, v0: now, t0: t, end, t1: t + H });
  aimed.delete(p);
  p.cancelScheduledValues(t);
  p.setValueAtTime(now, t);
  p.linearRampToValueAtTime(end, t + H);
}
/** Forget the last aim of a parameter that was written some other way (cancelled, set directly), so the next aim always goes through. */
export function unaim(p: AudioParam): void { aimed.delete(p); }
const bump = (x: number, c: number, w: number) => Math.exp(-(((x - c) / w) ** 2));

const waves = new WeakMap<BaseAudioContext, Map<string, PeriodicWave>>();
/** Harmonic wavetable: amplitude k^-tilt, even harmonics scaled. Falls back to a sawtooth on contexts without PeriodicWave. */
export function harmonicWave(ctx: BaseAudioContext, h: [number, number, number]): PeriodicWave | null {
  if (typeof ctx.createPeriodicWave !== 'function') return null;
  let m = waves.get(ctx);
  if (!m) waves.set(ctx, (m = new Map()));
  const key = h.join();
  let w = m.get(key);
  if (!w) {
    const re = new Float32Array(h[2] + 1), im = new Float32Array(h[2] + 1);
    for (let k = 1; k <= h[2]; k++) im[k] = k ** -h[0] * (k % 2 === 0 ? h[1] : 1) * (k === 1 ? 0.8 : 1);
    m.set(key, (w = ctx.createPeriodicWave(re, im)));
  }
  return w;
}

function osc(ctx: BaseAudioContext, type: OscillatorType, h?: [number, number, number]): OscillatorNode {
  const o = ctx.createOscillator();
  const w = h ? harmonicWave(ctx, h) : null;
  if (w) o.setPeriodicWave(w); else o.type = h ? 'sawtooth' : type;
  return o;
}
function gain(ctx: BaseAudioContext, v: number, to?: AudioNode | AudioParam): GainNode {
  const g = ctx.createGain();
  g.gain.value = v;
  if (to) (g as GainNode).connect(to as AudioNode);
  return g;
}
function filt(ctx: BaseAudioContext, type: BiquadFilterType, hz: number, q = 0.7, to?: AudioNode): BiquadFilterNode {
  const f = ctx.createBiquadFilter();
  f.type = type; f.frequency.value = hz; f.Q.value = q;
  if (to) f.connect(to);
  return f;
}

const shaperCurves = new WeakMap<BaseAudioContext, Map<number, Float32Array>>();
/** tanh waveshaper curve for exhaust grit; drive 0..1. Cached per context. */
export function gritCurve(ctx: BaseAudioContext, drive: number): Float32Array {
  let m = shaperCurves.get(ctx);
  if (!m) shaperCurves.set(ctx, (m = new Map()));
  const key = Math.round(drive * 20);
  let c = m.get(key);
  if (!c) {
    const k = 1 + 7 * (key / 20), n = 257;
    c = new Float32Array(n);
    for (let i = 0; i < n; i++) { const x = (i / (n - 1)) * 2 - 1; c[i] = Math.tanh(k * x) / Math.tanh(k); }
    m.set(key, c);
  }
  return c;
}

/** Absolute levels (linear, before the vehicle bus) of the accessory layers; they do not follow the body gain, so a starter or a whistle is heard on its own terms. */
export const ACC = { starter: 0.03, turbo: 0.012, clat: 0.028, whine: 0.0065, ev: 0.025, ped: 0.007, rat: 0.016, pop: 0.08, bov: 0.08, rev: 0.008 } as const;

/** Mix of the two detuned firing oscillators of the player's engine (the chorus pair beats at rate = detune x pitch, so its level sets how deep the swell is). */
export const ENGINE_TUNING = { a: 0.55, chorus: 0.2 };

/** Full-quality engine for the player's car. */
export class EngineNodes {
  /** engine body; `acc` carries the accessories (starter, whistle, clatter, whine, pops) at their own level */
  readonly out: GainNode;
  readonly acc: GainNode;
  private readonly A: OscillatorNode; private readonly B: OscillatorNode; private readonly S: OscillatorNode;
  private readonly mix: GainNode; private readonly gS: GainNode; private readonly lp: BiquadFilterNode; private readonly ex: BiquadFilterNode;
  private readonly lim: GainNode; private readonly lope: OscillatorNode; private readonly lopeD: GainNode;
  private readonly bp: BiquadFilterNode; private readonly gAir: GainNode;
  private readonly oscs: AudioScheduledSourceNode[] = [];
  private sh: { o: OscillatorNode; g: GainNode; order: number; level: number }[] = [];
  private tur?: { o: OscillatorNode; g: GainNode };
  private clat?: { sq: OscillatorNode; d: GainNode; g: GainNode };
  private whn?: { o: OscillatorNode; o2: OscillatorNode; g: GainNode };
  private ped?: { o: OscillatorNode; g: GainNode };
  private rat?: { o: OscillatorNode; g: GainNode };
  private pop?: GainNode;
  private bov?: GainNode;
  private st?: { o: OscillatorNode; g: GainNode };
  private rev?: { o: OscillatorNode; g: GainNode };
  private spool = 0;
  /** when the last frame was applied, and the smoothed gap between frames (audio seconds) */
  private lastApply = -1; private gap = 1 / 60;

  constructor(readonly ctx: BaseAudioContext, readonly voice: EngineVoice, noise: AudioBuffer, dest: AudioNode, t0 = ctx.currentTime) {
    const v = voice;
    this.out = gain(ctx, 0, dest);
    this.acc = gain(ctx, 1, dest);
    this.lim = gain(ctx, 1, this.out);
    this.ex = filt(ctx, 'peaking', v.ex[0], v.ex[1], this.lim);
    this.ex.gain.value = v.ex[2];
    this.lp = filt(ctx, 'lowpass', v.tone, 0.8, this.ex);
    this.mix = gain(ctx, 1);
    if (v.drv && typeof ctx.createWaveShaper === 'function') {
      const ws = ctx.createWaveShaper();
      ws.curve = gritCurve(ctx, v.drv) as Float32Array<ArrayBuffer>;
      this.mix.connect(ws); ws.connect(this.lp);
    } else this.mix.connect(this.lp);
    this.A = osc(ctx, 'sawtooth', v.h); this.B = osc(ctx, 'sawtooth', v.h); this.S = osc(ctx, 'sine');
    this.B.detune.value = v.det;
    const gA = gain(ctx, ENGINE_TUNING.a, this.mix), gB = gain(ctx, ENGINE_TUNING.chorus, this.mix);
    this.gS = gain(ctx, v.sub * 0.8, this.mix);
    this.A.connect(gA); this.B.connect(gB); this.S.connect(this.gS);
    for (const [order, level] of v.sh ?? []) {
      const o = ctx.createOscillator(); o.type = 'sine';
      const g = gain(ctx, level * 0.5, this.mix);
      o.connect(g); this.sh.push({ o, g, order, level }); this.oscs.push(o);
    }
    this.lope = ctx.createOscillator(); this.lope.type = 'sine';
    this.lopeD = gain(ctx, v.lope * 0.5, this.mix.gain);
    this.lope.connect(this.lopeD);
    this.mix.gain.value = 1 - v.lope * 0.25;
    // intake roar bypasses the throttle lowpass
    const src = ctx.createBufferSource(); src.buffer = noise; src.loop = true;
    this.bp = filt(ctx, 'bandpass', 900, 0.8);
    this.gAir = gain(ctx, 0, this.out);
    src.connect(this.bp); this.bp.connect(this.gAir);
    this.oscs.push(this.A, this.B, this.S, this.lope, src as unknown as AudioScheduledSourceNode);
    if (v.turbo) { const o = ctx.createOscillator(); this.tur = { o, g: gain(ctx, 0, this.acc) }; o.connect(this.tur.g); this.oscs.push(o); }
    if (v.clat) {
      const n = ctx.createBufferSource(); n.buffer = noise; n.loop = true;
      const g = gain(ctx, 0, this.acc), sq = ctx.createOscillator(); sq.type = 'square';
      const d = gain(ctx, 0, g.gain);
      n.connect(filt(ctx, 'highpass', 1500, 0.7, g)); sq.connect(d);
      this.clat = { sq, d, g }; this.oscs.push(n as unknown as AudioScheduledSourceNode, sq);
    }
    if (v.whine) {
      const o = ctx.createOscillator(), o2 = ctx.createOscillator(), g = gain(ctx, 0, this.acc);
      o.connect(g); o2.connect(g); this.whn = { o, o2, g }; this.oscs.push(o, o2);
    }
    if (v.ped) {
      const o = ctx.createOscillator(), g = gain(ctx, 0, this.acc), lfo = ctx.createOscillator(), depth = gain(ctx, 70);
      o.type = 'triangle'; o.frequency.value = 760; lfo.frequency.value = 1.7;
      lfo.connect(depth); depth.connect(o.frequency); o.connect(g);
      this.ped = { o, g }; this.oscs.push(o, lfo);
    }
    if (v.rat) {
      const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = 83;
      const g = gain(ctx, 0, this.acc); o.connect(filt(ctx, 'bandpass', 2400, 2, g)); this.rat = { o, g }; this.oscs.push(o);
    }
    if (v.crack || v.turbo || v.lope > 0.15) {
      const n = ctx.createBufferSource(); n.buffer = noise; n.loop = true;
      this.pop = gain(ctx, 0.0001, this.acc); n.connect(filt(ctx, 'bandpass', 700, 0.9, this.pop)); this.oscs.push(n as unknown as AudioScheduledSourceNode);
    }
    if (v.turbo) {
      const n = ctx.createBufferSource(); n.buffer = noise; n.loop = true;
      this.bov = gain(ctx, 0.0001, this.acc); n.connect(filt(ctx, 'bandpass', 4200, 1.1, this.bov)); this.oscs.push(n as unknown as AudioScheduledSourceNode);
    }
    {
      const o = ctx.createOscillator(); o.type = 'sawtooth';
      const g = gain(ctx, 0, this.acc); o.connect(filt(ctx, 'bandpass', 900, 1.5, g)); this.st = { o, g }; this.oscs.push(o);
    }
    {
      const o = ctx.createOscillator(); o.type = 'sine'; const g = gain(ctx, 0, this.acc); o.connect(g); this.rev = { o, g }; this.oscs.push(o);
    }
    for (const s of this.oscs) (s as OscillatorNode).start(t0);
  }

  /** Schedule one frame of engine state at time t. `speed` m/s, `reverse` adds the reverse gear whine. */
  apply(f: EngineFrame, t: number, speed = 0, reverse = false): void {
    const v = this.voice;
    if (this.lastApply >= 0 && t > this.lastApply) this.gap += (Math.min(0.25, t - this.lastApply) - this.gap) * 0.3;
    if (t > this.lastApply) this.lastApply = t;
    const span = this.gap;
    const rn = clamp(f.rpm / v.red, 0, 1), L = f.load;
    const cents = f.wob;
    const el = f.elec;
    glide(this.A.frequency, Math.max(5, f.fire), t, span);
    glide(this.B.frequency, Math.max(5, f.fire), t, span);
    aim(this.A.detune, cents, t, 0.03, 0.02);
    glide(this.S.frequency, Math.max(3, f.fire / 2), t, span);
    glide(this.lope.frequency, Math.max(1, f.rev / 2), t, span);
    for (const h of this.sh) {
      glide(h.o.frequency, Math.max(1, f.rev * h.order), t, span);
      aim(h.g.gain, h.level * 0.5 * (0.6 + 0.4 * L), t, 0.08);
    }
    const mix = engineMix(v, f);
    aim(this.lopeD.gain, mix.lope, t, 0.08);
    aim(this.lp.frequency, mix.lpHz, t, 0.05, 0.0015);
    aim(this.ex.gain, mix.ex, t, 0.08);
    aim(this.lim.gain, mix.lim, t, f.miss ? 0.008 : 0.01, 0.004);
    aim(this.acc.gain, 1, t, 0.04); // after retire() zeroed it, the next frame of a running engine brings the accessories back
    aim(this.out.gain, mix.out, t, 0.04);
    aim(this.bp.frequency, 350 + 2300 * rn, t, 0.08, 0.0015);
    aim(this.gAir.gain, mix.air * el, t, 0.08);
    if (this.tur) {
      this.spool += (L * rn - this.spool) * 0.05;
      aim(this.tur.o.frequency, 2200 + 7000 * this.spool, t, 0.06, 0.0015);
      aim(this.tur.g.gain, (v.turbo ?? 0) * ACC.turbo * this.spool * f.level * el, t, 0.08);
    }
    if (this.clat) {
      const a = (v.clat ?? 0) * ACC.clat * (0.5 + 0.5 * L) * f.level * el;
      glide(this.clat.sq.frequency, Math.max(5, f.fire), t, span);
      aim(this.clat.d.gain, a * 0.5, t, 0.05);
      aim(this.clat.g.gain, a * 0.5, t, 0.05);
    }
    if (this.whn) {
      const sf = Math.min(1, Math.abs(speed) / v.vmax);
      // electric: inverter whine 1 to 8 kHz with speed; hybrid: a light motor whine that carries the car while the engine is off
      const w = v.ev ? 1000 + 7000 * sf : 320 + speed * 42 + rn * 500;
      aim(this.whn.o.frequency, w, t, 0.05, 0.0015);
      aim(this.whn.o2.frequency, w * 2.01, t, 0.05, 0.0015);
      const lvl = v.ev ? ACC.ev * (v.whine ?? 1) * 0.5 * Math.min(1, sf * 6) * (0.5 + 0.5 * L) : ACC.whine * (v.whine ?? 0) * (0.3 + 0.7 * L) * (1 + 2.5 * (1 - el)) * Math.min(1, Math.abs(speed) / 2);
      aim(this.whn.g.gain, lvl * (v.ev ? 1 : f.level), t, 0.06);
    }
    if (this.ped) {
      const sp = Math.abs(speed);
      aim(this.ped.g.gain, (v.ped ?? 0) * ACC.ped * clamp(1 - sp / 8.3, 0, 1) * clamp((sp - 0.15) / 0.5, 0, 1) * (f.running ? 1 : 0), t, 0.1);
    }
    if (this.rat) aim(this.rat.g.gain, (v.rat ?? 0) * ACC.rat * bump(f.rpm, 1900, 450) * f.level * el, t, 0.04);
    if (this.pop) {
      for (let i = 0; i < f.pops; i++) {
        const at = t + 0.03 + i * (0.05 + (i * 37 % 7) * 0.025);
        this.pop.gain.setValueAtTime(0.0001, at);
        this.pop.gain.linearRampToValueAtTime(ACC.pop * (0.5 + ((i * 53) % 5) / 8) * (0.5 + 0.5 * rn), at + 0.004);
        this.pop.gain.exponentialRampToValueAtTime(0.0001, at + 0.05);
      }
    }
    if (this.bov && f.blowoff) {
      // blow-off: a tssh with one or two flutters on the hard-boosting cars
      const k = v.turbo ?? 0.3, g = this.bov.gain, n = k > 0.8 ? 3 : 1;
      for (let i = 0; i < n; i++) {
        const at = t + 0.02 + i * 0.1;
        g.setValueAtTime(0.0001, at);
        g.linearRampToValueAtTime(ACC.bov * k * (1 - i * 0.28), at + 0.012);
        g.exponentialRampToValueAtTime(0.0001, at + (i === n - 1 ? 0.38 : 0.09));
      }
    }
    if (this.st) {
      aim(this.st.o.frequency, 60 + f.rpm * 0.25, t, 0.03, 0.0015);
      aim(this.st.g.gain, f.starter * ACC.starter, t, 0.03);
    }
    if (this.rev) {
      aim(this.rev.o.frequency, 380 + speed * 38, t, 0.05, 0.0015);
      aim(this.rev.g.gain, reverse && f.running && speed > 0.4 ? ACC.rev : 0, t, 0.08);
    }
  }

  /** Fades everything out over `tail` seconds (the engine of a car the player has left) and then silences the graph. */
  retire(t = this.ctx.currentTime, tail = 0.5): void {
    unaim(this.out.gain); unaim(this.acc.gain);
    this.out.gain.cancelScheduledValues(t); this.out.gain.setTargetAtTime(0, t, tail / 4);
    this.acc.gain.cancelScheduledValues(t); this.acc.gain.setTargetAtTime(0, t, tail / 4);
  }

  dispose(): void {
    for (const s of this.oscs) { try { (s as OscillatorNode).stop(); } catch { /* not started */ } }
    try { this.out.disconnect(); this.acc.disconnect(); } catch { /* already gone */ }
  }
}

/** Cheap AI engine: one oscillator through a lowpass, distance gain, Doppler, optional pan. */
export class CheapVoice {
  private readonly o: OscillatorNode; private readonly lp: BiquadFilterNode; private readonly g: GainNode; private readonly pan: StereoPannerNode | null;
  id: string | null = null;
  sim: EngineSim | null = null;
  /** a slot handed to a new car stays muted until this time so the old note fades before the new one starts (no pitch jump at full level) */
  private holdUntil = 0;
  private fresh = false;
  /** seconds since the car last moved; a voice is released a few seconds after its car stops (parked and waiting cars are silent) */
  still = 0;
  /** throttle as the voice hears it: the caller's value flips between two numbers at walking pace, which made a creeping car hunt between two revs */
  th = 0;
  constructor(ctx: BaseAudioContext, dest: AudioNode, t0 = ctx.currentTime) {
    this.g = gain(ctx, 0);
    this.pan = typeof ctx.createStereoPanner === 'function' ? ctx.createStereoPanner() : null;
    if (this.pan) { this.g.connect(this.pan); this.pan.connect(dest); } else this.g.connect(dest);
    this.lp = filt(ctx, 'lowpass', 900, 0.7, this.g);
    this.o = osc(ctx, 'sawtooth', [1.1, 1, 12]);
    this.o.connect(this.lp);
    this.o.start(t0);
  }
  assign(id: string, type: string, rand?: () => number, t = 0): void {
    this.id = id; this.still = 0; this.th = 0.2;
    this.fresh = true; this.holdUntil = t + 0.14;
    this.sim = new EngineSim(engineVoiceFor(type), rand);
    this.sim.startNow();
  }
  release(t: number): void {
    this.id = null; this.sim = null;
    unaim(this.g.gain);
    this.g.gain.setTargetAtTime(0, t, 0.08);
  }
  apply(t: number, f: EngineFrame, v: EngineVoice, level: number, doppler: number, pan: number): void {
    if (this.fresh) {
      unaim(this.g.gain); unaim(this.o.frequency);
      this.g.gain.cancelScheduledValues(t); this.g.gain.setTargetAtTime(0, t, 0.025); this.o.frequency.setValueAtTime(Math.max(5, f.fire * doppler), t + 0.1); this.fresh = false;
    }
    if (t < this.holdUntil) return;
    aim(this.o.frequency, Math.max(5, f.fire * doppler), t, 0.05, 0.0015);
    aim(this.lp.frequency, (v.tone * (0.5 + f.rpm / v.red) + v.open * f.load * 0.4) * clamp(level * 3, 0.35, 1), t, 0.08, 0.0015);
    aim(this.g.gain, 0.05 * v.g * level * (0.6 + 0.4 * f.load) * f.level * (0.15 + 0.85 * f.elec), t, 0.1);
    if (this.pan) aim(this.pan.pan, clamp(pan, -1, 1), t, 0.18, 0.02);
  }
  dispose(): void { try { this.o.stop(); } catch { /* not started */ } try { this.g.disconnect(); } catch { /* gone */ } }
}

export interface TrafficCar { id: string; type: string; x: number; z: number; vx: number; vz: number; speed: number; throttle: number }
export interface Listener { x: number; z: number; vx?: number; vz?: number; /** right-hand unit vector for panning */ rx?: number; rz?: number }

/** A car slower than this (m/s) is not driving: parked kerb cars and cars waiting in a queue have no engine voice. */
export const TRAFFIC_MIN_SPEED = 0.5;
/** A voice outlives its car's stop by this long (s), so a car braking to a light does not cut out under you. */
export const TRAFFIC_STILL_GRACE = 3;

/**
 * The nearest few MOVING AI cars get an engine voice; slots are pooled so nothing is created or destroyed per frame.
 * AUDIOFIX: cars that are not moving never take a slot. `main.ts` hands over every nearby car, parked ones included, and picking by
 * distance alone gave the four idling voices to the kerb cars next to you (a drone that never went away) and starved the moving ones.
 */
export class TrafficEngines {
  private readonly slots: CheapVoice[] = [];
  private on = true;
  constructor(private readonly ctx: BaseAudioContext, private readonly dest: AudioNode, readonly cap = 4, private readonly maxDist = 70, private readonly rand: () => number = Math.random) {}
  get active(): number { return this.slots.filter((s) => s.id !== null).length; }
  get created(): number { return this.slots.length; }
  ids(): string[] { return this.slots.flatMap((s) => (s.id ? [s.id] : [])); }
  /** False (Engine sound off): no voice is created, and any that exist are released. */
  setEnabled(on: boolean): void { this.on = on; }
  get enabled(): boolean { return this.on; }

  update(dt: number, ls: Listener, cars: TrafficCar[], t = this.ctx.currentTime): void {
    const byId = new Map<string, { c: TrafficCar; d: number }>();
    if (this.on) for (const c of cars) byId.set(c.id, { c, d: Math.hypot(c.x - ls.x, c.z - ls.z) });
    const have0 = new Set(this.ids());
    for (const s of this.slots) {
      if (!s.id) continue;
      const e = byId.get(s.id);
      if (e && Math.abs(e.c.speed) >= TRAFFIC_MIN_SPEED) s.still = 0; else s.still += dt;
    }
    const cands = [...byId].filter(([id, e]) => Math.abs(e.c.speed) >= TRAFFIC_MIN_SPEED || (have0.has(id) && this.slots.find((s) => s.id === id)!.still < TRAFFIC_STILL_GRACE)).map(([id, e]) => ({ id, d: e.d }));
    const want = pickNearest(this.ids(), cands, this.cap, this.maxDist);
    const wantSet = new Set(want);
    for (const s of this.slots) if (s.id && !wantSet.has(s.id)) s.release(t);
    const have = new Set(this.ids());
    for (const id of want) {
      if (have.has(id)) continue;
      let s = this.slots.find((x) => x.id === null);
      if (!s && this.slots.length < this.cap) { s = new CheapVoice(this.ctx, this.dest, t); this.slots.push(s); }
      if (s) { s.assign(id, byId.get(id)!.c.type, this.rand, t); have.add(id); }
    }
    const k = 1 - Math.exp(-Math.max(0, dt) / 0.35);
    for (const s of this.slots) {
      if (!s.id || !s.sim) continue;
      const e = byId.get(s.id)!;
      s.th += (Math.min(1, Math.max(0, e.c.throttle)) - s.th) * k;
      const fr = s.sim.update(dt, e.c.speed, s.th);
      const dx = e.c.x - ls.x, dz = e.c.z - ls.z, d = Math.max(0.1, e.d);
      const closing = -(((e.c.vx - (ls.vx ?? 0)) * dx + (e.c.vz - (ls.vz ?? 0)) * dz) / d);
      s.apply(t, fr, s.sim.v, distanceGain(e.d, this.maxDist), dopplerRatio(closing), ((dx * (ls.rx ?? 0) + dz * (ls.rz ?? 0)) / d) * 0.9);
    }
  }
  dispose(): void { for (const s of this.slots) s.dispose(); this.slots.length = 0; }
}

export interface HornHandle { release(t?: number): void; readonly done: boolean }

/** Harmonic recipe of a horn disc by class: [rolloff exponent, even-harmonic gain, harmonic count] for `osc()`: a reed buzz is rich in harmonics, a thin one has few. */
export const HORN_WAVES: Record<string, [number, number, number]> = { car: [0.85, 0.9, 18], truck: [0.75, 1, 20], air: [0.65, 1, 24], cab: [0.85, 0.95, 16], beep: [1.0, 0.5, 9], weak: [0.95, 0.7, 12] };
/** The bell (trumpet) resonance of a horn sits at this multiple of its root, in Hz, with this gain in dB. */
export const HORN_BELL = { ratio: 4.2, db: 5, q: 1.6 } as const;
/** Pitch under load: the disc starts about 1.2 percent sharp and sags to 1.2 percent flat as the coil draws current (time constant by class, s); on release it drops 4.5 percent. */
export const HORN_SAG = { start: 1.012, settle: 0.988, tau: { car: 0.15, truck: 0.2, air: 0.35, cab: 0.1, beep: 0.08, weak: 0.3 } as Record<string, number>, release: 0.955 } as const;
/** Per-car detune in cents at seed 0 and 1 (+-), so a jam of the same model is not one chord. */
export const HORN_CAR_DETUNE_CENTS = 16;
/** Overall horn level: the new horns have fewer low harmonics than the old square waves and measured 3 to 4 dB quieter at the same peak setting. */
export const HORN_LEVEL = 1.5;
/** Low-pass corner of a honk heard from `dist` metres, as a fraction of the horn's own (air absorption and the street's corners). */
export const hornDistanceLp = (dist: number): number => 1 - 0.65 * Math.min(1, Math.max(0, Number.isFinite(dist) ? dist : 0) / 120);
/** Cents of detune for a seed 0..1. */
export const hornSeedCents = (seed: number): number => (Math.min(1, Math.max(0, Number.isFinite(seed) ? seed : 0.5)) - 0.5) * 2 * HORN_CAR_DETUNE_CENTS;

/**
 * Plays a horn or siren. Held horns sustain until release(); the tail follows spec.rel. Novelty ooga on `novelty`.
 * Car horns (SOUNDS, 1 Dec): each tone is a pair of discs (a few cents apart: the beating buzz) in a harmonic-rich wave through a bell resonance and the
 * class's low-pass; a fast attack with a small blat that settles, a little pitch sag under load, a pitch fall on release; `seed` detunes the whole
 * horn by up to 16 cents and trims its level by about 1 dB so a jam is not one chord; `dist` darkens it. Trucks and buses are deeper pairs,
 * the big rigs a three-note air horn with a puff of air at the start, taxis a friendly double tap, small cars a thin single note.
 */
export function playHorn(ctx: BaseAudioContext, dest: AudioNode, h: HornSpec, t: number, opts: { mode?: SirenMode; gain?: number; novelty?: boolean; tapMax?: number; seed?: number; dist?: number } = {}): HornHandle {
  const seed = Number.isFinite(opts.seed) ? Math.min(1, Math.max(0, opts.seed!)) : 0.5;
  const g = (opts.gain ?? 1) * HORN_LEVEL * 10 ** (((seed - 0.5) * 2 * 1) / 20);
  const amp = gain(ctx, 0.0001, dest);
  const lp = filt(ctx, 'lowpass', h.lp * (h.kind === 'siren' ? 1 : hornDistanceLp(opts.dist ?? 0)), 0.8, amp);
  const srcs: OscillatorNode[] = [];
  const tones: { o: OscillatorNode; f: number }[] = [];
  const peak = 0.09 * g * h.gain * (h.kind === 'siren' ? 1.7 : h.kind === 'beep' ? 1 : 0.6);
  const doubleTap = h.kind === 'cab';
  const blat = h.kind === 'siren' || h.kind === 'air' || h.kind === 'weak' ? 1 : 1.2;
  const blatTau = 0.06;
  const k = h.kind;
  if (h.kind === 'siren') {
    const o = osc(ctx, 'square', [1.3, 0.4, 10]);
    const mode = opts.mode ?? 'wail';
    for (let s = 0; s < SIREN_SPAN; s += mode === 'yelp' ? 0.065 : mode === 'whoop' ? 0.04 : mode === 'wail' ? 0.1 : 0.5) {
      const hz = sirenHz(mode, s) * h.root / 520;
      if (mode === 'wail' || mode === 'yelp') { if (s === 0) o.frequency.setValueAtTime(hz, t); else o.frequency.linearRampToValueAtTime(hz, t + s); }
      else o.frequency.setValueAtTime(hz > 0 ? hz : 380, t + s);
      if (mode === 'whoop' || mode === 'hilo' || mode === 'parody') amp.gain.setValueAtTime(hz > 0 ? peak : 0.0001, t + s);
    }
    o.connect(lp); o.start(t); srcs.push(o);
  } else if (opts.novelty) {
    // ah-OO-gah
    const o = ctx.createOscillator(); o.type = 'square';
    o.frequency.setValueAtTime(260, t); o.frequency.setValueAtTime(260, t + 0.14);
    o.frequency.exponentialRampToValueAtTime(520, t + 0.22); o.frequency.setValueAtTime(190, t + 0.4);
    o.frequency.exponentialRampToValueAtTime(150, t + 0.7);
    o.connect(lp); o.start(t); srcs.push(o);
  } else {
    const bell = filt(ctx, 'peaking', Math.min(7000, h.root * HORN_BELL.ratio), HORN_BELL.q, lp);
    bell.gain.value = HORN_BELL.db;
    const det = 2 ** (hornSeedCents(seed) / 1200);
    const wv = HORN_WAVES[k] ?? HORN_WAVES.car;
    const tau = HORN_SAG.tau[k] ?? 0.15;
    for (const f0 of hornTones(h)) {
      const f = f0 * det * (k === 'beep' ? 0.9 + 0.2 * seed : 1);
      for (const side of k === 'beep' ? [0] : [-1, 1]) {
        const o = osc(ctx, h.wave, wv);
        const fs = k === 'beep' ? f * 0.82 : k === 'air' ? f * AIR_BEND : f * HORN_SAG.start;
        o.frequency.setValueAtTime(fs, t);
        if (k === 'beep') { o.frequency.exponentialRampToValueAtTime(f, t + 0.03); o.frequency.setTargetAtTime(f * 0.99, t + 0.03, tau); }
        else if (k === 'air') { o.frequency.exponentialRampToValueAtTime(f, t + h.atk * 1.2); o.frequency.setTargetAtTime(f * 0.992, t + h.atk * 1.2, tau); }
        else if (k === 'weak') { o.frequency.setTargetAtTime(f * 0.93, t + 0.02, 0.3); }
        else o.frequency.setTargetAtTime(f * HORN_SAG.settle, t + 0.015, tau);
        o.detune.value = side * HORN_BEAT_CENTS * (1 + tones.length * 0.12);
        o.connect(bell); o.start(t); srcs.push(o); tones.push({ o, f });
      }
    }
    if (k === 'air' && ctx.createBufferSource && ctx.createBuffer) {
      // the puff of air as the diaphragm opens
      const n = Math.max(8, Math.floor((ctx.sampleRate || 44100) * 0.14)), nb = ctx.createBuffer(1, n, ctx.sampleRate || 44100), d = nb.getChannelData?.(0);
      let sd = 12345 + Math.floor(seed * 1000);
      if (d) for (let i = 0; i < n; i++) { sd = (Math.imul(sd, 1664525) + 1013904223) >>> 0; d[i] = (sd / 2147483648 - 1) * (1 - i / n); }
      const ns = ctx.createBufferSource(); ns.buffer = nb;
      const nbp = filt(ctx, 'bandpass', 1500, 0.8), ng = gain(ctx, peak * 0.3, dest);
      ns.connect(nbp); nbp.connect(ng); ns.start(t); ns.stop(t + 0.15);
    }
  }
  amp.gain.setValueAtTime(0.0001, t);
  let done = false;
  let tapEnd = t + h.atk + 0.15;
  /** Level the envelope has reached at `at` (the blat overshoot decays toward `peak`). */
  const levelAt = (at: number): number => peak * (1 + (blat - 1) * Math.exp(-Math.max(0, at - t - h.atk) / blatTau));
  if (doubleTap) {
    // friendly double tap: two short honks, 6 ms in, 8 ms out, the second a little longer
    const a1 = t + 0.006, e1 = t + 0.11, a2 = t + 0.19, e2 = t + 0.39;
    amp.gain.linearRampToValueAtTime(peak, a1); amp.gain.setValueAtTime(peak, e1); amp.gain.linearRampToValueAtTime(0.0001, e1 + 0.012);
    amp.gain.setValueAtTime(0.0001, a2 - 0.001); amp.gain.linearRampToValueAtTime(peak, a2 + 0.006); amp.gain.setValueAtTime(peak, e2);
    tapEnd = e2;
  } else {
    amp.gain.linearRampToValueAtTime(peak * blat, t + h.atk);
    if (blat > 1) amp.gain.setTargetAtTime(peak, t + h.atk, blatTau);
  }
  const sirenMode = h.kind === 'siren' ? (opts.mode ?? 'wail') : null;
  const stop = (at: number) => {
    done = true;
    amp.gain.cancelScheduledValues(at);
    // a siren released while its gate is closed stays closed (writing the open level here is a full-level click)
    const open = sirenMode === null || sirenGateOpen(sirenMode, at - t);
    amp.gain.setValueAtTime(open ? Math.max(0.0001, doubleTap ? peak : levelAt(at)) : 0.0001, at);
    amp.gain.exponentialRampToValueAtTime(0.0001, at + h.rel);
    // the disc slows as the current drops: the pitch falls away under the release
    for (const { o, f } of tones) { o.frequency.cancelScheduledValues(at); o.frequency.setTargetAtTime(f * HORN_SAG.release, at, h.rel * 0.7); }
    for (const o of srcs) o.stop(at + h.rel + 0.03);
  };
  return {
    release(at = ctx.currentTime) { if (!done) stop(Math.max(at, doubleTap ? tapEnd : t + h.atk + 0.08)); },
    get done() { return done; },
  };
}
