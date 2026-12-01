// SOUNDS (1 Dec): offline renders of the horns through the real playHorn (old tree via --src, new tree = src/). Each horn is rendered alone into a
// 44.1 kHz mono buffer at the effects-bus reference (gain 1), with LUFS over its sounding time. Bundled by scripts/sounds-render.mjs horns.
import { playHorn } from '@/audio/vehicle/nodes';
import { hornFor } from '@/audio/vehicle/hornModel';
import { distanceGain } from '@/audio/vehicle/engineModel';

const SR = 44100;
function kFilter(x: Float32Array): Float32Array {
  const biq = (b: number[], a: number[], inp: Float32Array) => { const o = new Float32Array(inp.length); let x1 = 0, x2 = 0, y1 = 0, y2 = 0; for (let i = 0; i < inp.length; i++) { const v = (b[0] * inp[i] + b[1] * x1 + b[2] * x2 - a[1] * y1 - a[2] * y2) / a[0]; x2 = x1; x1 = inp[i]; y2 = y1; y1 = v; o[i] = v; } return o; };
  const G = 3.99984385397, Q = 0.7071752369554193, fc = 1681.9744509555319;
  const A = 10 ** (G / 40); let w0 = 2 * Math.PI * fc / SR, al = Math.sin(w0) / (2 * Q), c = Math.cos(w0); const sA = 2 * Math.sqrt(A) * al;
  const hs = biq([A * ((A + 1) + (A - 1) * c + sA), -2 * A * ((A - 1) + (A + 1) * c), A * ((A + 1) + (A - 1) * c - sA)], [(A + 1) - (A - 1) * c + sA, 2 * ((A - 1) - (A + 1) * c), (A + 1) - (A - 1) * c - sA], x);
  w0 = 2 * Math.PI * 38.13547087613982 / SR; al = Math.sin(w0) / (2 * 0.5003270373238773); c = Math.cos(w0);
  return biq([(1 + c) / 2, -(1 + c), (1 + c) / 2], [1 + al, -2 * c, 1 - al], hs);
}
function b64wav(x: Float32Array): string {
  const buf = new ArrayBuffer(44 + x.length * 2), v = new DataView(buf);
  const w = (o: number, s: string) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
  w(0, 'RIFF'); v.setUint32(4, 36 + x.length * 2, true); w(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, SR, true); v.setUint32(28, SR * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); w(36, 'data'); v.setUint32(40, x.length * 2, true);
  for (let i = 0; i < x.length; i++) v.setInt16(44 + i * 2, Math.max(-1, Math.min(1, x[i])) * 32767, true);
  let s = ''; const u = new Uint8Array(buf); for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode(...u.subarray(i, i + 0x8000));
  return btoa(s);
}

interface One { type: string; at?: number; hold: number; seed?: number; dist?: number }
interface Case { name: string; honks: One[]; secs: number }

async function render(c: Case) {
  const ctx = new OfflineAudioContext(1, Math.ceil(c.secs * SR / 128) * 128, SR);
  for (const o of c.honks) {
    const g = o.dist ? distanceGain(o.dist, 90) * 1.4 : 1; // the AI honk path of VehicleAudio.honkAt; the player's own horn is gain 1
    const h = playHorn(ctx, ctx.destination, hornFor(o.type), o.at ?? 0.1, { gain: g, seed: o.seed, dist: o.dist } as any);
    h.release((o.at ?? 0.1) + o.hold);
  }
  const buf = await ctx.startRendering();
  const x = buf.getChannelData(0);
  const k = kFilter(x);
  // loudness over the sounding time: from the first honk's start to the last one's release
  const a = c.honks[0].at ?? 0.1, b = Math.max(...c.honks.map((o) => (o.at ?? 0.1) + o.hold));
  let s = 0, n = 0; for (let i = Math.floor(a * SR); i < Math.floor(b * SR); i++) { s += k[i] * k[i]; n++; }
  let pk = 0; for (const v of x) pk = Math.max(pk, Math.abs(v));
  // spectral centroid of the sounding part (rough brightness)
  return { name: c.name, lufs: +(-0.691 + 10 * Math.log10(s / Math.max(1, n) + 1e-12)).toFixed(1), peakDb: +(20 * Math.log10(pk + 1e-9)).toFixed(1), secs: c.secs, wav: b64wav(x) };
}

const solo = (name: string, type: string, hold: number, extra: Partial<One> = {}): Case => ({ name, honks: [{ type, hold, ...extra }], secs: hold + 0.9 });
const CASES: Case[] = [
  solo('sedan', 'sedan', 0.7), solo('suv', 'suv', 0.7), solo('pickup', 'pickup', 0.7), solo('muscle', 'muscle', 0.7), solo('luxury', 'luxury', 0.7),
  solo('compact_hatch', 'hatch', 0.5), solo('jdm_coupe', 'jdmcoupe', 0.5), solo('beater', 'beater', 0.9),
  solo('taxi', 'cab', 0.42), solo('bus', 'bus', 1.0), solo('garbage_truck', 'garbage', 1.0), solo('box_truck_air', 'boxtruck', 1.2), solo('tow_truck_air', 'towtruck', 1.2),
  { name: 'tap_sedan', honks: [{ type: 'sedan', hold: 0.18 }], secs: 1.1 },
  { name: 'jam_4_sedans', honks: [0.05, 0.31, 0.62, 0.9].map((seed, i) => ({ type: 'sedan', at: 0.1 + i * 0.07, hold: 0.9, seed })), secs: 2.0 },
  { name: 'sedan_5m', honks: [{ type: 'sedan', hold: 0.7, seed: 0.5, dist: 5 }], secs: 1.6 },
  { name: 'sedan_30m', honks: [{ type: 'sedan', hold: 0.7, seed: 0.5, dist: 30 }], secs: 1.6 },
  { name: 'sedan_80m', honks: [{ type: 'sedan', hold: 0.7, seed: 0.5, dist: 80 }], secs: 1.6 },
];

async function horns() {
  const out = [];
  for (const c of CASES) out.push(await render(c));
  return { horns: out };
}
(window as any).sounds = { horns };
