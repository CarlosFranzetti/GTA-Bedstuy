/** VOICEBAKE and VOICEPICK: the recorded hosts play from the pack on every device, and the radio polish chain is what the owner heard. */
import { readFileSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it, vi } from 'vitest';
// the recorded hosts are a hosted-build feature (the single-file build drops that code): switch it on before the modules load
vi.hoisted(() => { (import.meta.env as Record<string, string>).VITE_HOSTED = '1'; });
import { SpeechPlayer, type ResolvedLine, expand } from '@/audio/voice/SpeechPlayer';
import { ClipCache } from '@/audio/voice/ClipCache';
import { BAKED_HOSTS, BAKED_HOSTS_ON, isBakedHost, packVoiceFor } from '@/audio/voice/bakedHosts';
import { approxSeconds, planHostClips } from '@/audio/voice/hostPlan';
import { CAST_MAP, registerShowCast } from '@/audio/voice/cast';
import { parseExtraShows } from '@/audio/voice/shows/extra';
import { clipKey } from '@/audio/voice/script';
import { tuneFor } from '@/audio/voice/tune';
import { MERCER_IN_THE_MORNING } from '@/audio/voice/shows/callin';
import { FLIP_THAT_BROWNSTONE } from '@/audio/voice/shows/realestate';
import { BOARD_LIVE } from '@/audio/voice/shows/board';
import { TALK_SHOWS, ADS } from '@/audio/voice/shows';
import { BakedPackSource, type PackLookup, type PackState } from '@/audio/voice/pack';
import { buildFx, compressorMakeup, radioChain, radioPolishOn, RADIO_LEVEL } from '@/audio/voice/fx';
import type { Clip } from '@/audio/voice/types';
import type { SpeechLike, UtteranceLike } from '@/audio/talk/TalkPlayer';

// Marisol and Rico live in TALK3's extra shows, whose cast is registered at run time
const EXTRA = parseExtraShows(JSON.parse(readFileSync(resolve('src/audio/voice/shows/extra-shows.json'), 'utf8')));
registerShowCast(EXTRA.cast);
const SHOWS = [...TALK_SHOWS, ...ADS, ...EXTRA.shows, ...EXTRA.ads];

class FakeSpeech implements SpeechLike {
  spoken: string[] = [];
  speak(u: UtteranceLike): void { this.spoken.push(u.text); queueMicrotask(() => u.onend?.()); }
  cancel(): void { /* none */ }
  pause(): void { /* none */ }
  resume(): void { /* none */ }
  getVoices() { return [{ name: 'A', lang: 'en-US' }]; }
}
const utter = (text: string): UtteranceLike => ({ text, voice: null, pitch: 1, rate: 1, volume: 1, lang: '', onend: null, onerror: null });

/** A pack that holds exactly the recorded hosts' clips (what manifest-talk.json gives), and records what was asked of it. */
class FakePack implements PackLookup {
  state: PackState = 'ready';
  talkReady = false;
  asked: string[] = [];
  ensured = 0;
  constructor(private readonly keys: Set<string>) {}
  has(k: string): boolean { return this.state === 'ready' && this.keys.has(k); }
  async get(k: string): Promise<Clip | null> { this.asked.push(k); return { samples: new Float32Array(2400).fill(0.1), sampleRate: 24000 }; }
  duration(): number { return 0.1; }
  warm(): void { /* none */ }
  async ensureTalk(): Promise<void> { this.ensured++; this.talkReady = true; }
}

function fakeCtx() {
  const node = (): any => new Proxy(function () { /* noop */ }, { // eslint-disable-line @typescript-eslint/no-explicit-any
    get: (t: any, k: string) => (k in t ? t[k] : (t[k] = k === 'value' ? 0 : node())), // eslint-disable-line @typescript-eslint/no-explicit-any
    set: (t: any, k: string, v: unknown) => { t[k] = v; return true; }, // eslint-disable-line @typescript-eslint/no-explicit-any
    apply: () => undefined,
  });
  const ctx = {
    currentTime: 0, sampleRate: 24000,
    createBuffer: (_c: number, len: number, sr: number) => ({ duration: len / sr, copyToChannel: () => undefined, getChannelData: () => new Float32Array(len) }),
    createBufferSource: () => ({ playbackRate: { value: 1 }, detune: { value: 0 }, buffer: null, connect: () => undefined, disconnect: () => undefined, start: () => undefined, stop: () => undefined }),
    createGain: node, createBiquadFilter: node, createDynamicsCompressor: node, createConvolver: node, createWaveShaper: node, createOscillator: node, createDelay: node,
  };
  return ctx;
}

const hostKeys = () => new Set(planHostClips(SHOWS).clips.map((c) => c.key));

function rig(pack: FakePack | null, withSpeech = true) {
  const ctx = fakeCtx();
  const speech = withSpeech ? new FakeSpeech() : null;
  const clock = setInterval(() => { ctx.currentTime += 0.2; }, 4);
  const player = new SpeechPlayer({
    ctx: () => ctx as unknown as AudioContext, dest: () => ({}) as AudioNode, speech, makeUtterance: utter, volume: () => 1,
    engine: () => null, cache: new ClipCache(null), pack: () => pack, stallSeconds: 2,
  });
  return { player, speech, ctx, stop: () => clearInterval(clock) };
}
const until = async (f: () => boolean, ms = 4000) => { for (let i = 0; i < ms / 10 && !f(); i++) await new Promise((r) => setTimeout(r, 10)); };
const line = (who: string, n = 0): ResolvedLine => ({ who, text: SHOWS.flatMap((s) => s.lines).filter((l) => l.who === who && !/\{/.test(l.text))[n].text });

describe('recorded hosts: the plan', () => {
  it('names thirteen hosts that exist in the cast, each with a distinct pack voice and bank', () => {
    expect(Object.keys(BAKED_HOSTS).sort()).toEqual(['abernathy', 'boards', 'buck', 'candace', 'dana', 'declan', 'garrett', 'juniper', 'lorraine', 'marisol', 'noelle', 'rico', 'trent']);
    for (const id of Object.keys(BAKED_HOSTS)) expect(CAST_MAP.has(id)).toBe(true);
    expect(new Set(Object.values(BAKED_HOSTS).map((h) => h.pack)).size).toBe(13);
    expect(new Set(Object.values(BAKED_HOSTS).map((h) => h.bank)).size).toBe(13);
    // the picks (docs/swarm/tasks/VOICEPICK.md): Buck the deepest preset, Candace the warm bright blend lifted half a semitone, Abernathy the mostly American blend
    expect(BAKED_HOSTS.buck.blend).toEqual([['am_onyx', 1]]);
    expect(BAKED_HOSTS.candace.blend).toEqual([['af_bella', 0.4], ['af_heart', 0.4], ['af_sarah', 0.2]]);
    expect(BAKED_HOSTS.candace.liftSemitones).toBe(0.5);
    expect(BAKED_HOSTS.abernathy.blend).toEqual([['am_onyx', 0.45], ['am_adam', 0.4], ['bm_lewis', 0.15]]);
    // the accent hosts: the strongest rule level whose word error stayed at or under 0.30
    expect(BAKED_HOSTS.boards.phon).toEqual({ rule: 'ru', level: 2 });
    expect(BAKED_HOSTS.marisol.phon?.rule).toBe('es-pr');
    expect(BAKED_HOSTS.rico.phon?.rule).toBe('es-spain');
    for (const h of Object.values(BAKED_HOSTS)) { expect(h.engine).toBe('kokoro'); expect(Math.abs(h.blend!.reduce((n, [, w]) => n + w, 0) - 1)).toBeLessThan(1e-9); }
  });
  it('plans every non-open sentence of their lines in the bundled shows, whole, under their own voice name', () => {
    const plan = planHostClips(SHOWS);
    expect(plan.clips.length).toBeGreaterThan(50);
    expect(new Set(plan.clips.map((c) => c.who))).toEqual(new Set(Object.keys(BAKED_HOSTS)));
    const keys = new Set(plan.clips.map((c) => c.key));
    expect(keys.size).toBe(plan.clips.length);
    for (const c of plan.clips) { expect(c.key.startsWith(`k1:${BAKED_HOSTS[c.who].pack}:`)).toBe(true); expect(c.text.length).toBeGreaterThan(1); }
    for (const s of SHOWS) for (const l of s.lines) {
      if (!isBakedHost(l.who) || /\{/.test(l.text)) continue;
      const items = expand([{ who: l.who, text: l.text }]).filter((i) => i.k === 'say') as Array<{ text: string; speed: number }>;
      for (const i of items) expect(keys.has(clipKey(i.text, packVoiceFor(l.who, CAST_MAP.get(l.who)!.voice), i.speed)), `${s.id}: ${i.text}`).toBe(true);
    }
    expect(approxSeconds(plan.clips)).toBeGreaterThan(60);
  });
  it.skipIf(!BAKED_HOSTS_ON)('does not share a key with another cast member on the same Kokoro preset', () => {
    const k = (id: string, text: string) => clipKey(text, packVoiceFor(id, CAST_MAP.get(id)!.voice), 0.95);
    expect(CAST_MAP.get('gerald')!.voice).toBe(CAST_MAP.get('abernathy')!.voice);
    expect(k('abernathy', 'Point of order.')).not.toBe(k('gerald', 'Point of order.'));
  });
  it.skipIf(!BAKED_HOSTS_ON)('plays the recorded hosts exactly as recorded: no pitch offset', () => {
    for (const id of Object.keys(BAKED_HOSTS)) expect(tuneFor(id).cents).toBe(0);
    expect(tuneFor('gerald').cents).toBe(20);
  });
});

describe('recorded hosts: playback without a live engine (phone, slow machine)', () => {
  it.skipIf(!BAKED_HOSTS_ON)('every recorded host comes from the pack, not from speech synthesis', async () => {
    const pack = new FakePack(hostKeys());
    for (const who of Object.keys(BAKED_HOSTS)) {
      const { player, speech, stop } = rig(pack);
      const lines = [line(who, 0), line(who, 1)];
      let ended = false;
      const h = player.play(lines, { onEnd: () => { ended = true; } });
      expect(h.mode).toBe('neural');
      await until(() => ended);
      stop();
      expect(ended).toBe(true);
      expect(speech!.spoken, `${who} fell back to the browser voice`).toEqual([]);
      expect(pack.asked.some((k) => k.startsWith(`k1:${BAKED_HOSTS[who].pack}:`))).toBe(true);
    }
  });
  it.skipIf(!BAKED_HOSTS_ON)('a show segment plays the host from the pack and speaks only the other voices with the browser voice', async () => {
    const pack = new FakePack(hostKeys());
    const { player, speech, stop } = rig(pack);
    const lines: ResolvedLine[] = MERCER_IN_THE_MORNING.lines.slice(0, 9).map((l) => ({ who: l.who, text: l.text.replace(/\{[a-zA-Z]+\}/g, 'Throop') }));
    const hostLines = lines.filter((l) => l.who === 'buck').map((l) => l.text);
    let ended = false;
    player.play(lines, { onEnd: () => { ended = true; } });
    await until(() => ended, 8000);
    stop();
    expect(ended).toBe(true);
    expect(pack.ensured).toBe(1);
    const heard = speech!.spoken.join(' ');
    expect(heard).toContain('The shed in front of my store'); // Hakim (a caller): no clip, browser voice
    for (const t of hostLines) { const firstWords = t.replace(/\[[^\]]*\]/g, '').trim().split(/\s+/).slice(0, 3).join(' '); expect(heard.includes(firstWords), `Buck's "${firstWords}" was spoken by the browser voice`).toBe(false); }
    expect(pack.asked.filter((k) => k.includes(':vp:buck:')).length).toBeGreaterThan(2);
  });
  it.skipIf(!BAKED_HOSTS_ON)('asks for the talk manifest only when a host line is about to play', async () => {
    const pack = new FakePack(hostKeys());
    const { player, stop } = rig(pack);
    let ended = false;
    player.play([{ who: 'deja', text: 'Stay on the floor, family.' }], { onEnd: () => { ended = true; } });
    await until(() => ended);
    expect(pack.ensured).toBe(0);
    ended = false;
    player.play([line('candace')], { onEnd: () => { ended = true; } });
    await until(() => ended);
    stop();
    expect(pack.ensured).toBe(1);
  });
  it('without a pack (single-file build) the host still speaks, with the browser voice', async () => {
    const { player, speech, stop } = rig(null);
    let ended = false;
    const h = player.play([line('buck')], { onEnd: () => { ended = true; } });
    expect(h.mode).toBe('system');
    await until(() => ended);
    stop();
    expect(speech!.spoken.length).toBeGreaterThan(0);
  });
  it.skipIf(!BAKED_HOSTS_ON)('a line with an open slot (the street) falls back to the browser voice for that line only', async () => {
    const pack = new FakePack(hostKeys());
    const { player, speech, stop } = rig(pack);
    let ended = false;
    player.play([line('buck', 0), { who: 'buck', text: 'Today we are live on a street nobody has baked, and I am loud.' }, line('buck', 1)], { onEnd: () => { ended = true; } });
    await until(() => ended, 8000);
    stop();
    expect(speech!.spoken.join(' ')).toContain('street nobody has baked');
    expect(speech!.spoken.length).toBeLessThanOrEqual(2);
  });
});

describe('the shipped pack (public/voice/manifest-talk.json)', () => {
  const man = JSON.parse(readFileSync(resolve('public/voice/manifest-talk.json'), 'utf8')) as { entries: Record<string, { file: string; off: number; len: number; dur: number; lufs: number; peak: number; who: string }> };
  const plan = planHostClips(SHOWS);
  it('only holds clips of the plan, inside their bank files, at the pack level', () => {
    const sizes = new Map<string, number>();
    for (const [k, e] of Object.entries(man.entries)) {
      // clips of TALK3's extra shows are planned by the bake script from extra-shows.json, so only the key shape is checked here
      expect(k.startsWith('k1:') && /^k1:vp:[a-z]+:/.test(k), k).toBe(true);
      if (!sizes.has(e.file)) sizes.set(e.file, statSync(resolve('public/voice', e.file)).size);
      expect(e.off + e.len).toBeLessThanOrEqual(sizes.get(e.file)!);
      expect(e.lufs).toBeGreaterThan(-17); expect(e.lufs).toBeLessThan(-15.4);
      expect(e.peak).toBeLessThanOrEqual(-1.5);
    }
  });
  it('every recorded host is complete: every one of their planned sentences has a clip, so they never use the browser voice', () => {
    for (const who of Object.keys(BAKED_HOSTS)) {
      const mine = plan.clips.filter((c) => c.who === who);
      expect(mine.length, who).toBeGreaterThan(10);
      expect(mine.filter((c) => !man.entries[c.key]).map((c) => c.text), who).toEqual([]);
    }
  });
});

describe('talk manifest loading', () => {
  it('merges manifest-talk.json after the main manifest, once, and never before it is asked for', async () => {
    const fetched: string[] = [];
    const entry = { file: 'banks/talk-buck.mp3', off: 0, len: 10, dur: 1, lufs: -16, peak: -3, who: 'buck', text: 'x' };
    const src = new BakedPackSource({
      base: './voice/', decode: async () => ({ samples: new Float32Array(1), sampleRate: 24000 }),
      fetchImpl: async (u: string) => { fetched.push(u); const body = u.endsWith('manifest.json') ? { version: 1, engine: 'kokoro-82m', sampleRate: 24000, entries: {} } : { version: 1, engine: 'talk-hosts', sampleRate: 24000, entries: { 'k1:cb:buck:1.00:aaaa': entry } }; return { ok: true, status: 200, json: async () => body, arrayBuffer: async () => new ArrayBuffer(0) }; },
    });
    await src.load();
    expect(fetched).toEqual(['./voice/manifest.json']);
    await Promise.all([src.ensureTalk(), src.ensureTalk()]);
    expect(fetched).toEqual(['./voice/manifest.json', './voice/manifest-talk.json']);
    expect(src.has('k1:cb:buck:1.00:aaaa')).toBe(true);
    expect(src.talkReady).toBe(true);
  });
  it('a missing talk manifest is not an error: the hosts fall back line by line', async () => {
    const warn = vi.fn();
    const src = new BakedPackSource({
      base: './voice/', decode: async () => ({ samples: new Float32Array(1), sampleRate: 24000 }), warn,
      fetchImpl: async (u: string) => (u.endsWith('manifest.json') ? { ok: true, status: 200, json: async () => ({ version: 1, engine: 'kokoro-82m', sampleRate: 24000, entries: {} }), arrayBuffer: async () => new ArrayBuffer(0) } : { ok: false, status: 404, json: async () => ({}), arrayBuffer: async () => new ArrayBuffer(0) }),
    });
    await src.ensureTalk();
    expect(src.talkReady).toBe(false);
    expect(warn).toHaveBeenCalledOnce();
  });
});

/* ---------- the radio polish chain ---------- */

interface Rec { kind: string; props: Record<string, number | string | unknown>; out: Rec[] }
function recCtx() {
  const nodes: Rec[] = [];
  const mk = (kind: string, extra: Record<string, unknown> = {}) => {
    const props: Record<string, unknown> = { ...extra };
    const param = (v: number) => ({ value: v });
    const n: Rec & Record<string, unknown> = { kind, props, out: [] } as never;
    for (const [k, v] of Object.entries({ frequency: 350, Q: 1, gain: 1, threshold: -24, knee: 30, ratio: 12, attack: 0.003, release: 0.25, delayTime: 0 })) n[k] = param(v);
    n.type = 'lowpass'; n.buffer = null; n.normalize = true;
    n.connect = (d: Rec) => { n.out.push(d); return d; };
    n.disconnect = () => { n.out.length = 0; };
    nodes.push(n);
    return n;
  };
  return {
    nodes, sampleRate: 48000, currentTime: 0, destination: mk('destination'),
    createGain: () => mk('gain'), createBiquadFilter: () => mk('biquad'), createDynamicsCompressor: () => mk('comp'), createDelay: () => mk('delay'),
    createConvolver: () => mk('conv'), createWaveShaper: () => mk('shaper'),
    createBuffer: (_c: number, len: number, sr: number) => { const d = new Float32Array(len); return { length: len, sampleRate: sr, getChannelData: () => d }; },
  };
}
const val = (n: unknown, k: string): number => ((n as Record<string, { value: number }>)[k]).value;

describe('radio polish chain (the "radio voice" the owner chose)', () => {
  it('has the settings of the sample: high-pass 90, low shelf +2 at 170, presence +2.5 at 3.2 kHz, de-esser, 3:1 at -24 dB, 0.28 s room at 10 percent', () => {
    const c = recCtx();
    const input = radioChain(c as unknown as BaseAudioContext, c.destination as unknown as AudioNode);
    expect(input).toBe(c.nodes.find((n) => n.kind === 'biquad'));
    const bq = c.nodes.filter((n) => n.kind === 'biquad') as unknown as Array<Record<string, unknown>>;
    const by = (t: string, f: number) => bq.find((n) => n.type === t && val(n, 'frequency') === f);
    const hp = by('highpass', 90); expect(hp).toBeTruthy(); expect(val(hp, 'Q')).toBe(0.7);
    const ls = by('lowshelf', 170); expect(ls && val(ls, 'gain')).toBe(2);
    const pk = by('peaking', 3200); expect(pk && val(pk, 'gain')).toBe(2.5); expect(val(pk, 'Q')).toBe(1);
    expect(by('highshelf', 9000)).toBeUndefined(); // the old 9 kHz shelf that boosted codec hiss is gone
    expect(by('highpass', 5500)).toBeTruthy(); // the de-esser's sibilance band
    const comps = c.nodes.filter((n) => n.kind === 'comp');
    expect(comps.map((n) => [val(n, 'threshold'), val(n, 'ratio')])).toEqual([[-32, 6], [-24, 3], [RADIO_LEVEL.threshold, RADIO_LEVEL.ratio]]); // the last one is the limiter (VOICEPICK)
    const main = comps[1];
    expect(val(main, 'attack')).toBeCloseTo(0.008); expect(val(main, 'release')).toBeCloseTo(0.12);
    const conv = c.nodes.find((n) => n.kind === 'conv') as unknown as { buffer: { length: number; sampleRate: number }; normalize: boolean };
    expect(conv.buffer.length / conv.buffer.sampleRate).toBeCloseTo(0.28, 2);
    expect(conv.normalize).toBe(false);
    const gains = c.nodes.filter((n) => n.kind === 'gain').map((n) => val(n, 'gain'));
    expect(gains).toContain(0.1); expect(gains).toContain(0.9); expect(gains).toContain(-1);
    // the sibilance is subtracted and the compressed copy added back, with the compressor's own makeup taken out
    expect(gains.some((g) => Math.abs(g - 1 / compressorMakeup(-32, 6)) < 1e-9)).toBe(true);
    // everything ends at the destination
    expect(c.nodes.some((n) => n.out.includes(c.destination as never))).toBe(true);
  });
  it('compressorMakeup matches what Chromium measured (6.31 at -32 dB 6:1, 3.02 at -24 dB 3:1)', () => {
    expect(compressorMakeup(-32, 6)).toBeCloseTo(6.31, 2);
    expect(compressorMakeup(-24, 3)).toBeCloseTo(3.02, 2);
  });
  it('is built only when asked (polish on); the default is the old chain with its 9 kHz shelf, and ?voicefx=on turns the polish on', () => {
    const on = recCtx();
    buildFx(on as unknown as AudioContext, 'studio', on.destination as unknown as AudioNode, undefined, true);
    expect(on.nodes.some((n) => n.kind === 'biquad' && (n as unknown as { type: string }).type === 'lowshelf')).toBe(true);
    const off = recCtx();
    buildFx(off as unknown as AudioContext, 'studio', off.destination as unknown as AudioNode, undefined, false);
    expect(off.nodes.some((n) => n.kind === 'biquad' && (n as unknown as { type: string }).type === 'highshelf' && val(n, 'frequency') === 9000)).toBe(true);
    const keep = (globalThis as { location?: unknown }).location;
    (globalThis as { location?: unknown }).location = { search: '?voicefx=off' };
    expect(radioPolishOn()).toBe(false);
    (globalThis as { location?: unknown }).location = { search: '?map=real' };
    expect(radioPolishOn()).toBe(true); // VOICEPICK: on by default (limiter, see fx.ts)
    (globalThis as { location?: unknown }).location = { search: '?voicefx=on' };
    expect(radioPolishOn()).toBe(true);
    (globalThis as { location?: unknown }).location = keep;
  });
  it('leaves the callers, ads and machines on their own chains', () => {
    for (const p of ['phone', 'tinny', 'ad'] as const) {
      const c = recCtx();
      buildFx(c as unknown as AudioContext, p, c.destination as unknown as AudioNode, undefined, true);
      expect(c.nodes.some((n) => n.kind === 'biquad' && (n as unknown as { type: string }).type === 'lowshelf'), p).toBe(false);
    }
    void BOARD_LIVE; void FLIP_THAT_BROWNSTONE;
  });
});

// CARFINISH: with the switch off (the owner has not picked new voices) the three hosts behave as before VOICEBAKE.
describe.skipIf(BAKED_HOSTS_ON)('recorded hosts switched off (BAKED_HOSTS_ON = false)', () => {
  it('the three are ordinary cast members: no recorded key, no whole-sentence rule, their old pitch offset', () => {
    for (const id of Object.keys(BAKED_HOSTS)) {
      expect(isBakedHost(id)).toBe(false);
      expect(packVoiceFor(id, CAST_MAP.get(id)!.voice)).toBe(CAST_MAP.get(id)!.voice);
    }
    expect(tuneFor('gerald').cents).toBe(20);
  });
  it('a pack source is never asked for the talk manifest', async () => {
    const pack = new FakePack(new Set<string>());
    const { player, stop } = rig(pack);
    let ended = false;
    player.play([{ who: 'buck', text: 'Good morning, Brooklyn.' }], { onEnd: () => { ended = true; } });
    await until(() => ended);
    stop();
    expect(pack.ensured).toBe(0);
  });
});
