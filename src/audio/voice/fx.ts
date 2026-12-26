/**
 * Voice post-processing and effects, all WebAudio. Characters are told apart mainly by the model voice and speed;
 * the chain only adds the medium: studio mic EQ + compression + a touch of room, telephone band-pass for callers,
 * a tinny speaker for machines, and a brighter squashed sound for commercials.
 */
import type { FxPreset } from './types';

export interface FxHost { ctx: AudioContext; dest: AudioNode }

function impulse(ctx: AudioContext, seconds: number, decay: number): AudioBuffer {
  const n = Math.max(1, Math.floor(ctx.sampleRate * seconds));
  const buf = ctx.createBuffer(2, n, ctx.sampleRate);
  for (let c = 0; c < 2; c++) {
    const d = buf.getChannelData(c);
    let seed = 12345 + c * 777;
    for (let i = 0; i < n; i++) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      d[i] = ((seed / 0xffffffff) * 2 - 1) * Math.pow(1 - i / n, decay);
    }
  }
  return buf;
}

function biquad(ctx: AudioContext, type: BiquadFilterType, f: number, q = 0.7, gain = 0): BiquadFilterNode {
  const b = ctx.createBiquadFilter();
  b.type = type;
  b.frequency.value = f;
  b.Q.value = q;
  b.gain.value = gain;
  return b;
}

function compressor(ctx: AudioContext, threshold: number, ratio: number): DynamicsCompressorNode {
  const c = ctx.createDynamicsCompressor();
  c.threshold.value = threshold;
  c.knee.value = 10;
  c.ratio.value = ratio;
  c.attack.value = 0.006;
  c.release.value = 0.18;
  return c;
}

function chain(ctx: AudioContext, nodes: AudioNode[], out: AudioNode): AudioNode {
  for (let i = 0; i < nodes.length - 1; i++) nodes[i].connect(nodes[i + 1]);
  nodes[nodes.length - 1].connect(out);
  return nodes[0];
}

/**
 * VOICEPICK (15 Dec): the radio polish is ON by default in the hosted and native builds. The 30 Nov problem (matching the old studio chain's level
 * clipped) is solved by the limiter at the end of the chain (`RADIO_LEVEL`): measured offline in Chromium on 123 shipped clips (talk hosts and the
 * DJ and ad pack), level against the old studio chain on the same clip: mean -0.13 LU, range -0.82 to +0.40; loudest sample peak -1.52 dBFS
 * (sample peak, not true peak). `?voicefx=off` turns it off. Not measurable here: the browser's own speech voice.
 */
export const RADIO_POLISH_DEFAULT = true;
export function radioPolishOn(): boolean {
  try {
    if (typeof location !== 'undefined') {
      if (/[?&]voicefx=on\b/.test(location.search)) return true;
      if (/[?&]voicefx=off\b/.test(location.search)) return false;
    }
    return RADIO_POLISH_DEFAULT;
  } catch { return RADIO_POLISH_DEFAULT; }
}

/**
 * Chrome, Safari and Firefox put an automatic makeup gain after every DynamicsCompressorNode (the static curve's loss at 0 dB,
 * to the power 0.6). The de-esser subtracts the compressed sibilance from the dry band, so that gain is taken out again.
 * Valid for knee 0; checked in Chromium's OfflineAudioContext (docs/swarm/tasks/VOICEBAKE.md).
 */
export function compressorMakeup(thresholdDb: number, ratio: number): number {
  const lossDb = thresholdDb + (0 - thresholdDb) / ratio; // output level of a 0 dB input
  return 10 ** (-lossDb * 0.6 / 20);
}

/** Pre-delay of the browser's compressor (6 ms), which the de-esser's dry and subtraction paths copy so the band lines up. */
const COMP_LATENCY = 0.006;

/**
 * The "radio voice" chain (samples of 27 Nov, picked by the owner on 29 Nov), in Web Audio:
 *   high-pass 90 Hz, +2 dB low shelf 170 Hz, +2.5 dB presence 3.2 kHz (Q 1), de-esser, compressor -24 dB 3:1 8 ms / 120 ms,
 *   0.28 s synthetic room at 10 percent wet. Level: `trim` brings the chain's loudness back to the dry clip's (measured offline).
 * De-esser: out = dry + compress(sib) - sib, with sib = the band above 5.5 kHz (threshold -32 dB, 6:1, 2 ms / 40 ms).
 */
export function radioChain(ctx: BaseAudioContext, dest: AudioNode): AudioNode {
  const gain = (v: number) => { const g = ctx.createGain(); g.gain.value = v; return g; };
  const bq = (type: BiquadFilterType, f: number, q: number, g = 0) => { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; b.gain.value = g; return b; };
  const comp = (thr: number, ratio: number, attack: number, release: number, knee: number) => {
    const c = ctx.createDynamicsCompressor(); c.threshold.value = thr; c.knee.value = knee; c.ratio.value = ratio; c.attack.value = attack; c.release.value = release; return c;
  };
  const hp = bq('highpass', 90, 0.7);
  const low = bq('lowshelf', 170, 0.7, 2);
  const pres = bq('peaking', 3200, 1, 2.5);
  hp.connect(low); low.connect(pres);
  // de-esser
  const sum = gain(1);
  const dryDelay = ctx.createDelay(0.05); dryDelay.delayTime.value = COMP_LATENCY;
  const sib = bq('highpass', 5500, 0.7);
  const sibDelay = ctx.createDelay(0.05); sibDelay.delayTime.value = COMP_LATENCY;
  const sibCut = gain(-1);
  const sibComp = comp(-32, 6, 0.002, 0.04, 0);
  const sibFix = gain(1 / compressorMakeup(-32, 6));
  pres.connect(dryDelay); dryDelay.connect(sum);
  pres.connect(sib); sib.connect(sibDelay); sibDelay.connect(sibCut); sibCut.connect(sum);
  sib.connect(sibComp); sibComp.connect(sibFix); sibFix.connect(sum);
  // gentle compression, level trim back to the dry clip's loudness
  const main = comp(-24, 3, 0.008, 0.12, 6);
  const trim = gain(RADIO_LEVEL.trim);
  sum.connect(main); main.connect(trim);
  // short room, 10 percent wet against 90 percent dry
  const dry = gain(0.9);
  const verb = ctx.createConvolver();
  verb.normalize = false;
  verb.buffer = radioRoom(ctx);
  const wet = gain(0.1);
  // VOICEPICK: a fast limiter last, so the level can sit with the old chain's without the loudest clip going over (see RADIO_LEVEL)
  const lim = comp(RADIO_LEVEL.threshold, RADIO_LEVEL.ratio, RADIO_LEVEL.attack, RADIO_LEVEL.release, 0);
  const out = gain(RADIO_LEVEL.ceiling);
  trim.connect(dry); dry.connect(lim);
  trim.connect(verb); verb.connect(wet); wet.connect(lim);
  lim.connect(out); out.connect(dest);
  return hp;
}

/**
 * Level of the radio chain: `trim` is the gain after the main compressor (1 = the dry clip's loudness; the old studio chain was about 1.32 above it
 * and clipped), then a fast compressor used as a limiter and a ceiling gain. Settled by measurement in Chromium (docs/swarm/tasks/VOICEPICK.md).
 * Mutable only so the offline tools can try values.
 */
export const RADIO_LEVEL = { trim: 1, threshold: -6, ratio: 20, attack: 0.001, release: 0.06, ceiling: 0.94 };

/** 0.28 s of decaying noise (time constant 70 ms), low-passed at 4.5 kHz, 4 ms fade-in, unit energy: built in code, no bytes. */
export function radioRoom(ctx: BaseAudioContext): AudioBuffer {
  const sr = ctx.sampleRate;
  const n = Math.max(2, Math.floor(0.28 * sr));
  const buf = ctx.createBuffer(1, n, sr);
  const d = buf.getChannelData(0);
  let seed = 5;
  const rnd = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; let u = 0; for (let k = 0; k < 4; k++) { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; u += seed / 0xffffffff; } return (u - 2) * 1.732; };
  for (let i = 0; i < n; i++) d[i] = rnd() * Math.exp(-(i / sr) / 0.07);
  const fade = Math.floor(0.004 * sr);
  for (let i = 0; i < fade; i++) d[i] *= i / fade;
  const a = Math.exp(-2 * Math.PI * 4500 / sr); // one-pole low-pass
  let y = 0;
  for (let i = 0; i < n; i++) { y = (1 - a) * d[i] + a * y; d[i] = y; }
  let e = 0; for (let i = 0; i < n; i++) e += d[i] * d[i];
  const k = 1 / Math.sqrt(e || 1);
  for (let i = 0; i < n; i++) d[i] *= k;
  return buf;
}

/** Builds the input node of one preset's chain, ending in `dest`. */
export function buildFx(ctx: AudioContext, preset: FxPreset, dest: AudioNode, ir?: AudioBuffer, polish: boolean = radioPolishOn()): AudioNode {
  const gain = (v: number) => { const g = ctx.createGain(); g.gain.value = v; return g; };
  switch (preset) {
    case 'studio': {
      // hosted and native builds only: the single-file build is 46 kB from its size limit and keeps the old chain (the chain's code is then dropped)
      if (import.meta.env?.VITE_HOSTED === '1' && polish) return radioChain(ctx, dest);
      const makeup = gain(1.3);
      const input = chain(ctx, [biquad(ctx, 'highpass', 75), biquad(ctx, 'peaking', 3200, 0.9, 3), biquad(ctx, 'highshelf', 9000, 0.7, 2), compressor(ctx, -24, 3.5), makeup], dest);
      // Slight room: a short convolver, mixed low.
      const verb = ctx.createConvolver();
      verb.buffer = ir ?? impulse(ctx, 0.35, 3);
      const wet = gain(0.06);
      makeup.connect(verb); verb.connect(wet); wet.connect(dest);
      return input;
    }
    case 'phone': {
      const shaper = ctx.createWaveShaper();
      const curve = new Float32Array(256);
      for (let i = 0; i < 256; i++) { const x = (i / 255) * 2 - 1; curve[i] = Math.tanh(x * 2.2) * 0.9; }
      shaper.curve = curve;
      return chain(ctx, [biquad(ctx, 'highpass', 320, 0.8), biquad(ctx, 'lowpass', 3300, 0.8), biquad(ctx, 'peaking', 1800, 1, 4), shaper, compressor(ctx, -26, 4), gain(1.15)], dest);
    }
    case 'tinny':
      return chain(ctx, [biquad(ctx, 'highpass', 550, 0.8), biquad(ctx, 'lowpass', 4200, 0.8), biquad(ctx, 'peaking', 1500, 1.2, 5), compressor(ctx, -20, 3), gain(1.0)], dest);
    case 'ad':
      return chain(ctx, [biquad(ctx, 'highpass', 90), biquad(ctx, 'highshelf', 5000, 0.7, 4), compressor(ctx, -28, 6), gain(1.35)], dest);
    case 'street': {
      // Pedestrians outdoors: no low end, a rolled-off top, light compression and a little room (distance filtering is per voice).
      const makeup = gain(1.15);
      const input = chain(ctx, [biquad(ctx, 'highpass', 140), biquad(ctx, 'lowpass', 4200, 0.7), compressor(ctx, -22, 3), makeup], dest);
      const verb = ctx.createConvolver();
      verb.buffer = ir ?? impulse(ctx, 0.5, 2.5);
      const wet = gain(0.1);
      makeup.connect(verb); verb.connect(wet); wet.connect(dest);
      return input;
    }
    case 'booth':
      return chain(ctx, [biquad(ctx, 'highpass', 120), biquad(ctx, 'lowpass', 7000), compressor(ctx, -24, 3), gain(1.2)], dest);
    default: {
      const g = gain(1);
      g.connect(dest);
      return g;
    }
  }
}

/** One chain per preset per audio context, built on first use. */
export class FxBank {
  private readonly inputs = new Map<FxPreset, AudioNode>();
  private ir: AudioBuffer | undefined;
  constructor(private readonly host: FxHost) {}
  input(preset: FxPreset): AudioNode {
    let n = this.inputs.get(preset);
    if (!n) {
      if ((preset === 'studio' || preset === 'street') && !this.ir) this.ir = impulse(this.host.ctx, 0.35, 3);
      n = buildFx(this.host.ctx, preset, this.host.dest, this.ir);
      this.inputs.set(preset, n);
    }
    return n;
  }
}

/** Procedural effects named in `[sfx name]` directions; each returns its length in seconds. */
export function playSfx(host: FxHost, name: string, at?: number): number {
  const { ctx, dest } = host;
  const t = at ?? ctx.currentTime;
  const tone = (type: OscillatorType, f: number, start: number, dur: number, peak: number) => {
    const o = ctx.createOscillator(); const g = ctx.createGain();
    o.type = type; o.frequency.value = f;
    g.gain.setValueAtTime(0.0001, t + start);
    g.gain.exponentialRampToValueAtTime(peak, t + start + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + start + dur);
    o.connect(g); g.connect(dest); o.start(t + start); o.stop(t + start + dur + 0.02);
  };
  const noise = (start: number, dur: number, peak: number, hz: number, q = 0.8) => {
    const n = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buf = ctx.createBuffer(1, n, ctx.sampleRate);
    const d = buf.getChannelData(0);
    let s = 99;
    for (let i = 0; i < n; i++) { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; d[i] = ((s / 0xffffffff) * 2 - 1) * (1 - i / n); }
    const src = ctx.createBufferSource(); src.buffer = buf;
    const f = biquad(ctx, 'bandpass', hz, q); const g = ctx.createGain();
    g.gain.value = peak;
    src.connect(f); f.connect(g); g.connect(dest); src.start(t + start);
  };
  switch (name) {
    case 'airhorn': tone('sawtooth', 466, 0, 0.7, 0.16); tone('sawtooth', 622, 0, 0.7, 0.16); tone('square', 933, 0.02, 0.6, 0.05); return 0.75;
    case 'gavel': tone('sine', 110, 0, 0.18, 0.5); noise(0, 0.08, 0.5, 1800, 1.5); return 0.3;
    case 'buzz': tone('square', 120, 0, 0.4, 0.14); return 0.45;
    case 'phone': for (let i = 0; i < 2; i++) { tone('sine', 1400, i * 0.45, 0.14, 0.12); tone('sine', 1100, i * 0.45 + 0.15, 0.14, 0.12); } return 1.0;
    case 'cash': tone('triangle', 2093, 0, 0.12, 0.12); tone('triangle', 3136, 0.1, 0.35, 0.12); return 0.5;
    case 'static': noise(0, 0.5, 0.2, 2500, 0.5); return 0.5;
    case 'sting': [523, 659, 784, 1047].forEach((f, i) => tone('square', f, i * 0.12, i === 3 ? 0.4 : 0.14, 0.1)); return 0.9;
    default: return 0; // the shows' themes and effects are files (themes/player.ts); the single-file build has none
  }
}

/** A short crowd-laugh burst (noise bursts through a vocal-ish band), used for [laugh]. */
export function playLaugh(host: FxHost, at?: number): number {
  const { ctx, dest } = host;
  const t = at ?? ctx.currentTime;
  for (let i = 0; i < 6; i++) {
    const n = Math.floor(ctx.sampleRate * 0.12);
    const buf = ctx.createBuffer(1, n, ctx.sampleRate);
    const d = buf.getChannelData(0);
    let s = 7 + i * 31;
    for (let k = 0; k < n; k++) { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; d[k] = ((s / 0xffffffff) * 2 - 1) * Math.sin((k / n) * Math.PI); }
    const src = ctx.createBufferSource(); src.buffer = buf;
    const f = biquad(ctx, 'bandpass', 900 + (i % 3) * 300, 1.2); const g = ctx.createGain();
    g.gain.value = 0.22 * (1 - i * 0.1);
    src.connect(f); f.connect(g); g.connect(dest); src.start(t + i * 0.13);
  }
  return 0.85;
}
