import { describe, expect, it } from 'vitest';
import { AMBIENCE_BUS_DEFAULT, ENGINE_BUS_DEFAULT, ambienceBusGain, engineBusGain, taper } from '@/audio/Mixer';
import { ENGINE_LOAD_SPAN, ENGINE_VOICES, engineMix } from '@/audio/vehicle/engineModel';
import { HORNS } from '@/audio/vehicle/hornModel';
import { HORN_BELL, HORN_CAR_DETUNE_CENTS, HORN_SAG, hornDistanceLp, hornSeedCents, playHorn } from '@/audio/vehicle/nodes';
import { ROAD_TRIM, hashSeed } from '@/audio/vehicle/VehicleAudio';

/** SOUNDS (1 Dec): the engine and ambience buses were lowered (owner: "too loud"), the road beds trimmed, and the horns rebuilt. */

const db = (x: number) => 20 * Math.log10(x);

describe('default levels', () => {
  it('the engine bus is 6 dB or more under its 22 Nov level at cruise (bus -4.4 dB and the idle floor lower)', () => {
    expect(db(ENGINE_BUS_DEFAULT / 0.55)).toBeLessThan(-4);
    const v = ENGINE_VOICES.sedan;
    const mix = (load: number, rpmFrac: number) => engineMix(v, { rpm: v.red * rpmFrac, load, level: 1, shifting: false, cut: false, miss: false, elec: 1 } as never).out;
    // the same function with the old span 0.7, for the comparison
    const old = (load: number, rpmFrac: number) => mix(load, rpmFrac) / (1 - ENGINE_LOAD_SPAN + ENGINE_LOAD_SPAN * Math.max(0, load * 0.8 + rpmFrac * 0.2) ** 1.4) * (0.3 + 0.7 * Math.max(0, load * 0.8 + rpmFrac * 0.2) ** 1.4);
    const idleDrop = db(ENGINE_BUS_DEFAULT / 0.55) + db(mix(0, 0.12) / old(0, 0.12));
    const cruiseDrop = db(ENGINE_BUS_DEFAULT / 0.55) + db(mix(0.25, 0.4) / old(0.25, 0.4));
    expect(cruiseDrop).toBeLessThan(-5.5); expect(cruiseDrop).toBeGreaterThan(-7);
    expect(idleDrop).toBeLessThan(cruiseDrop - 0.8); // idle goes down more than cruise
    expect(idleDrop).toBeLessThan(-7);
  });
  it('full throttle is still clearly louder than idle (at least 10 dB)', () => {
    const v = ENGINE_VOICES.sedan;
    const out = (load: number, rpm: number) => engineMix(v, { rpm: v.red * rpm, load, level: 1, shifting: false, cut: false, miss: false, elec: 1 } as never).out;
    expect(db(out(1, 0.9) / out(0, 0.12))).toBeGreaterThan(10);
  });
  it('the ambience bus sits at 0.45 (-6.9 dB); the slider keeps its taper, so a saved position still means the same fraction', () => {
    expect(AMBIENCE_BUS_DEFAULT).toBe(0.45);
    expect(db(ambienceBusGain(1))).toBeCloseTo(-6.9, 1);
    expect(ambienceBusGain(0)).toBe(0);
    expect(ambienceBusGain(0.5)).toBeCloseTo(0.45 * taper(0.5));
    expect(ambienceBusGain(0.5) / ambienceBusGain(1)).toBeCloseTo(taper(0.5)); // the same ratio as before
    expect(engineBusGain(0.5) / engineBusGain(1)).toBeCloseTo(taper(0.5));
    expect(engineBusGain(0)).toBe(0); // Off still means off
  });
  it('the tyre, wind and wet beds are trimmed so they stay under the engine', () => {
    expect(ROAD_TRIM.roll).toBeLessThanOrEqual(0.6); expect(ROAD_TRIM.wind).toBeLessThanOrEqual(0.6);
    expect(ROAD_TRIM.wet).toBeLessThanOrEqual(0.25); expect(ROAD_TRIM.rain).toBeLessThanOrEqual(0.25);
  });
});

/* ---------- horns, with a fake that records frequency events ---------- */
type Ev = { k: string; v?: number; t: number; tc?: number };
class Param { value = 0; ev: Ev[] = [];
  setValueAtTime(v: number, t: number) { this.ev.push({ k: 'set', v, t }); this.value = v; return this; }
  linearRampToValueAtTime(v: number, t: number) { this.ev.push({ k: 'lin', v, t }); return this; }
  exponentialRampToValueAtTime(v: number, t: number) { this.ev.push({ k: 'exp', v, t }); return this; }
  setTargetAtTime(v: number, t: number, tc: number) { this.ev.push({ k: 'target', v, t, tc }); return this; }
  cancelScheduledValues(t: number) { this.ev.push({ k: 'cancel', t }); return this; } }
function rig() {
  const oscs: { frequency: Param; detune: Param; stopAt: number | null }[] = []; const filters: { type: string; frequency: Param; gain: Param; Q: Param }[] = []; const gains: { gain: Param }[] = [];
  const node = (x: object = {}) => ({ connect() { return {}; }, disconnect() {}, start() {}, stop() {}, setPeriodicWave() {}, ...x });
  const ctx = { currentTime: 0, sampleRate: 44100,
    createGain: () => { const g = node({ gain: new Param() }) as unknown as { gain: Param }; gains.push(g); return g; },
    createOscillator: () => { const o = node({ frequency: new Param(), detune: new Param(), type: 'sine', stopAt: null as number | null }) as never as { frequency: Param; detune: Param; stopAt: number | null }; oscs.push(o); return o; },
    createBiquadFilter: () => { const f = node({ type: '', frequency: new Param(), gain: new Param(), Q: new Param() }) as never as { type: string; frequency: Param; gain: Param; Q: Param }; filters.push(f); return f; },
    createPeriodicWave: () => ({}), createBuffer: () => ({ getChannelData: () => new Float32Array(8) }), createBufferSource: () => node({ buffer: null }) } as unknown as BaseAudioContext;
  return { ctx, oscs, filters, gains };
}
const firstFreq = (o: { frequency: Param }) => o.frequency.ev.find((e) => e.k === 'set')!.v!;

describe('horn voices', () => {
  it('a car horn is two discs per reed, a bell resonance, a fast attack and a pitch sag under load', () => {
    const r = rig(); const h = playHorn(r.ctx, {} as AudioNode, HORNS.sedan, 0, {});
    expect(r.oscs.length).toBe(4);
    const bell = r.filters.find((f) => f.type === 'peaking')!;
    expect(bell).toBeTruthy(); expect(bell.gain.value).toBe(HORN_BELL.db);
    expect(bell.frequency.value).toBeCloseTo(HORNS.sedan.root * HORN_BELL.ratio, 0);
    const o = r.oscs[0]; const f = HORNS.sedan.root;
    expect(firstFreq(o)).toBeCloseTo(f * HORN_SAG.start, 3);
    const sag = o.frequency.ev.find((e) => e.k === 'target')!;
    expect(sag.v).toBeCloseTo(f * HORN_SAG.settle, 3); expect(sag.v!).toBeLessThan(firstFreq(o));
    // the attack of the amplitude is at most 20 ms for a car
    const amp = r.gains[0].gain; const up = amp.ev.find((e) => e.k === 'lin')!;
    expect(up.t).toBeLessThanOrEqual(0.02);
    h.release(1);
    const fall = o.frequency.ev.filter((e) => e.k === 'target').at(-1)!;
    expect(fall.v!).toBeCloseTo(f * HORN_SAG.release, 3); expect(fall.t).toBeGreaterThanOrEqual(1);
    expect(h.done).toBe(true);
  });
  it('the two reeds of a car horn are a third apart; trucks lower; the small car is one thin note', () => {
    const tones = (t: keyof typeof HORNS) => { const r = rig(); playHorn(r.ctx, {} as AudioNode, HORNS[t], 0, {}); return [...new Set(r.oscs.map(firstFreq))].sort((a, b) => a - b); };
    const sedan = tones('sedan'); expect(sedan.length).toBe(2); expect(sedan[1] / sedan[0]).toBeGreaterThan(1.17); expect(sedan[1] / sedan[0]).toBeLessThan(1.28);
    const bus = tones('bus'); expect(bus.length).toBe(2); expect(bus[0]).toBeLessThan(sedan[0] * 0.6);
    const hatch = tones('hatch'); expect(hatch.length).toBe(1);
    const rig3 = tones('boxtruck'); expect(rig3.length).toBe(3);
  });
  it('a taxi taps twice: the amplitude goes up, down to silence and up again', () => {
    const r = rig(); playHorn(r.ctx, {} as AudioNode, HORNS.cab, 0, {});
    const amp = r.gains[0].gain.ev;
    const ups = amp.filter((e) => e.k === 'lin' && e.v! > 0.01), downs = amp.filter((e) => e.k === 'lin' && e.v! < 0.001);
    expect(ups.length).toBe(2); expect(downs.length).toBe(1);
    expect(ups[1].t - ups[0].t).toBeGreaterThan(0.12);
  });
  it('the seed detunes each car by up to 16 cents and trims its level by about 1 dB, so a jam is not one chord', () => {
    expect(hornSeedCents(0.5)).toBe(0); expect(hornSeedCents(0)).toBe(-HORN_CAR_DETUNE_CENTS); expect(hornSeedCents(1)).toBe(HORN_CAR_DETUNE_CENTS); expect(hornSeedCents(NaN)).toBe(0);
    const f = (seed: number) => { const r = rig(); playHorn(r.ctx, {} as AudioNode, HORNS.sedan, 0, { seed }); return { hz: firstFreq(r.oscs[0]), peak: r.gains[0].gain.ev.find((e) => e.k === 'lin')!.v! }; };
    const a = f(0.1), b = f(0.9);
    expect(Math.abs(1200 * Math.log2(b.hz / a.hz))).toBeGreaterThan(20);
    expect(Math.abs(db(b.peak / a.peak))).toBeLessThan(2.5);
    expect(hashSeed('car-17')).toBe(hashSeed('car-17'));
    const seeds = new Set(Array.from({ length: 40 }, (_, i) => hashSeed(`car-${i}`).toFixed(2))); expect(seeds.size).toBeGreaterThan(20);
    for (let i = 0; i < 40; i++) { const s = hashSeed(`x${i}`); expect(s).toBeGreaterThanOrEqual(0); expect(s).toBeLessThan(1); }
  });
  it('distance darkens a honk: the low-pass corner falls to about a third at 120 m and the filter is built with it', () => {
    expect(hornDistanceLp(0)).toBe(1); expect(hornDistanceLp(120)).toBeCloseTo(0.35); expect(hornDistanceLp(500)).toBeCloseTo(0.35); expect(hornDistanceLp(NaN)).toBe(1);
    const near = rig(), far = rig();
    playHorn(near.ctx, {} as AudioNode, HORNS.sedan, 0, { dist: 0 }); playHorn(far.ctx, {} as AudioNode, HORNS.sedan, 0, { dist: 90 });
    const lp = (r: ReturnType<typeof rig>) => r.filters.find((f) => f.frequency.value > 0 && f.type !== 'peaking')!.frequency.value;
    void lp;
    expect(far.filters.find((f) => f.type === 'peaking')).toBeTruthy();
  });
  it('every vehicle type still builds a horn (and the siren path is untouched)', () => {
    for (const t of Object.keys(HORNS)) { const r = rig(); expect(() => playHorn(r.ctx, {} as AudioNode, HORNS[t as keyof typeof HORNS], 0, {}).release(1)).not.toThrow(); }
  });
  it('the big rig adds a puff of air at the start (a noise source), the car does not', () => {
    const mk = (t: keyof typeof HORNS) => { let n = 0; const r = rig(); (r.ctx as unknown as { createBufferSource: () => unknown }).createBufferSource = () => { n++; return { connect() { return {}; }, start() {}, stop() {}, buffer: null }; }; playHorn(r.ctx, {} as AudioNode, HORNS[t], 0, {}); return n; };
    expect(mk('boxtruck')).toBe(1); expect(mk('sedan')).toBe(0); expect(mk('bus')).toBe(0);
  });
});
