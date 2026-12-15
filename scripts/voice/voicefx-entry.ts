/** Bundled by voicefx-render.mjs into Chromium: renders mono clips through the game's real voice chains in an OfflineAudioContext. */
import { buildFx, radioChain, RADIO_LEVEL } from '../../src/audio/voice/fx';

const b64 = (f: Float32Array): string => { let s = ''; const u = new Uint8Array(f.buffer, f.byteOffset, f.byteLength); for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode(...u.subarray(i, i + 0x8000)); return btoa(s); };
const unb64 = (t: string): Float32Array => { const s = atob(t); const u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return new Float32Array(u.buffer); };

(window as unknown as { vfx: unknown }).vfx = {
  /** Overrides RADIO_LEVEL fields (offline experiments). */
  set(o: Partial<typeof RADIO_LEVEL>): void { Object.assign(RADIO_LEVEL, o); },
  /** mode: 'radio' | 'legacy' (old studio chain) | 'dry'. `rate` is the context rate (the game's is 44100 or 48000). */
  async render(samples: string, srcRate: number, mode: string, rate = 48000, tail = 0.6): Promise<string> {
    const x = unb64(samples);
    const dur = x.length / srcRate + tail;
    const ctx = new OfflineAudioContext(1, Math.ceil(dur * rate), rate);
    const buf = ctx.createBuffer(1, x.length, srcRate);
    buf.copyToChannel(x as Float32Array<ArrayBuffer>, 0);
    const src = ctx.createBufferSource(); src.buffer = buf;
    if (mode === 'radio') src.connect(radioChain(ctx, ctx.destination));
    else if (mode === 'legacy') src.connect(buildFx(ctx as unknown as AudioContext, 'studio', ctx.destination, undefined, false));
    else src.connect(ctx.destination);
    src.start(0);
    const out = await ctx.startRendering();
    return b64(out.getChannelData(0));
  },
  /** Gain of a compressor-only path at a low level (makeup check): a 1 kHz tone at `db` through a compressor with `thr`/`ratio`, knee 0. */
  async makeup(thr: number, ratio: number, db = -70, rate = 48000): Promise<number> {
    const ctx = new OfflineAudioContext(1, rate, rate);
    const o = ctx.createOscillator(); o.frequency.value = 1000;
    const g = ctx.createGain(); g.gain.value = 10 ** (db / 20);
    const c = ctx.createDynamicsCompressor(); c.threshold.value = thr; c.knee.value = 0; c.ratio.value = ratio; c.attack.value = 0.002; c.release.value = 0.04;
    o.connect(g); g.connect(c); c.connect(ctx.destination); o.start();
    const out = (await ctx.startRendering()).getChannelData(0);
    let e = 0; for (let i = rate / 2; i < rate; i++) e += out[i] * out[i];
    const rms = Math.sqrt(e / (rate / 2)); return rms / (10 ** (db / 20) / Math.SQRT2);
  },
};
