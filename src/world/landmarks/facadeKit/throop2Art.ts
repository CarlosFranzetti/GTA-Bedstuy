/** THROOP2's own fittings (`kind: 't2'`): a deep lettered awning, a weathered plank fascia, and a fenced empty lot with a bus stop. */
import { colorOf, type V3 } from '../kit';
import { signMaterial } from '../signs';
import type { Ctx, Fitting } from './front';

const OUT_SIGN = 1.08;

/** words on a 4:1 board standing `off` metres in front of the wall, centred at (a, y) */
function words(c: Ctx, text: string, a: number, y: number, w: number, off: number, bg: string, fg: string): void {
  const { f } = c, h = w / 4, mat = signMaterial(f.k.lib, text, bg, fg);
  // local x grows to the viewer's left, `a` to his right: (a - w/2) is the text's left edge
  f.k.quad(mat, f.p(a - w / 2, y, off), f.p(a + w / 2, y, off), f.p(a + w / 2, y + h, off), f.p(a - w / 2, y + h, off), { hint: f.out, uv: [0, 0, 1, 1] });
}

/** a deep sloped awning with its valance lettered: `y` is the valance's foot, `colour` the cloth, `text` in `colour2` */
function awning(c: Ctx, t: Fitting): void {
  const { f, detail } = c, k = f.k, w = t.w ?? 3, a0 = t.a - w / 2, a1 = t.a + w / 2, y = t.y ?? 2.7, col = colorOf(t.colour ?? '#5e1620');
  const V = 0.66, dark = colorOf('#2b0a0f'), top = y + V + 0.45;
  for (const s of [1, -1]) k.quad(f.M.stucco, f.p(a0, y + V, OUT_SIGN - 0.03), f.p(a1, y + V, OUT_SIGN - 0.03), f.p(a1, top, 0.04), f.p(a0, top, 0.04), { hint: [f.outX * s, s, f.outZ * s] as V3, color: s > 0 ? col : dark });
  f.st(a0, a1, y, y + V, OUT_SIGN - 0.03, col);
  for (const a of [a0, a1]) f.poly(f.M.stucco, [[a, y], [a + 0.001, y], [a + 0.001, y + V], [a, y + V]], OUT_SIGN - 0.03, col);
  if (detail > 1 && t.text && !k.far) words(c, t.text, t.a, y + 0.01, Math.min(w - 0.15, V * 4), OUT_SIGN, t.colour ?? '#5e1620', t.colour2 ?? '#d9b45a');
}

/** a shop fascia of upright weathered planks, lettered */
function planks(c: Ctx, t: Fitting): void {
  const { f, detail } = c, w = t.w ?? 3, h = t.h ?? 0.8, a0 = t.a - w / 2, y = t.y ?? 3.2;
  const n = detail > 0 ? Math.round(w / 0.17) : 1, TONE = [0x8a7a66, 0x6f604e, 0x9a8a74, 0x7b6a55, 0x655646];
  for (let i = 0; i < n; i++) f.st(a0 + (w * i) / n + (n > 1 ? 0.006 : 0), a0 + (w * (i + 1)) / n, y - ((i * 7) % 3) * 0.012, y + h + ((i * 5) % 4) * 0.01, 0.06, TONE[(i * 3) % 5]);
  if (detail > 1 && t.text && !f.k.far) words(c, t.text, t.a, y + h / 2 - 0.26, 2.1, 0.085, '#2c2620', '#eadfc4');
}

/** an empty lot before a blank wall: a slab, a wooden picket fence with a steel gate on the building line, a bus stop pole. `a` is its
 *  left end, `off` how far in front of the wall the building line is */
function yard(c: Ctx, t: Fitting): void {
  const { f, detail } = c, k = f.k, a0 = t.a, a1 = a0 + (t.w ?? 6), ga = a0 + 1.1, gb = ga + 1.3, H = 1.75, O = t.off ?? 9;
  f.sbox(a0, a1, -0.02, 0.025, 0, O, 0x6d6a64, 't');
  const post = (p: number, q: number): void => { const u = f.p(p, 0, O), v = f.p(q, 0, O); k.solidSeg(u[0], u[2], v[0], v[2]); };
  post(a0, a1);
  if (k.far) return;
  const WOOD = [0x8b7658, 0x7d694e, 0x96815f];
  const pitch = detail > 1 ? 0.14 : detail > 0 ? 0.28 : 1.4;
  for (let p = a0 + 0.05, i = 0; p < a1 - 0.1; p += pitch, i++) {
    if (p + 0.1 > ga && p < gb) continue;
    const top = H + ((i * 3) % 5) * 0.012, w = Math.min(0.1, a1 - p), col = WOOD[i % 3];
    f.st(p, p + w, 0.06, top, O + 0.02, col);
    if (detail > 1) f.poly(f.M.stucco, [[p, top], [p + w, top], [p + w / 2, top + 0.08]], O + 0.02, col);
  }
  for (const y of [0.35, H - 0.35]) { f.st(a0, ga, y, y + 0.09, O + 0.035, 0x6b5941); f.st(gb, a1, y, y + 0.09, O + 0.035, 0x6b5941); }
  // the steel gate: a dull plate in a frame, a handle
  f.st(ga, gb, 0.05, H + 0.15, O + 0.025, 0x7d8386);
  if (detail > 0) { for (const p of [ga, gb - 0.07]) f.sbox(p, p + 0.07, 0, H + 0.22, O, O + 0.08, 0x3b4043); f.sbox(ga, gb, H + 0.14, H + 0.22, O, O + 0.08, 0x3b4043); f.sbox(gb - 0.3, gb - 0.2, 0.95, 1.1, O + 0.02, O + 0.07, 0x222426); f.st(ga + 0.2, gb - 0.2, 1.3, 1.34, O + 0.03, 0x595e61); }
  // the bus stop: a grey pole at the kerb with a blue disc and a white plate
  const bp = a1 - 1.2, p = f.p(bp, 0, O + 2.1);
  k.cyl(k.flatM, p[0], p[2], 0.045, 0, 2.9, 6, { color: 0x7b8084 });
  k.solidCircle(p[0], p[2], 0.08);
  f.st(bp - 0.22, bp + 0.22, 2.45, 2.9, O + 2.15, 0x1f4f8f);
  f.st(bp - 0.18, bp + 0.18, 2.0, 2.4, O + 2.15, 0xe9e8e2);
  if (detail > 1) words(c, 'BUS. EVENTUALLY.', bp, 2.55, 0.42, O + 2.16, '#1f4f8f', '#ffffff');
}

/** a plain hut set back on the roof deck */
function roofhut(c: Ctx, t: Fitting): void {
  const w = t.w ?? 3, y = t.y ?? 11;
  if (c.detail > 0) c.f.sbox(t.a - w / 2, t.a + w / 2, y, y + (t.h ?? 2), -(t.off ?? 3) - 2.4, -(t.off ?? 3), colorOf(t.colour ?? '#8e9496'));
}

export function throop2Fitting(c: Ctx, t: Fitting): void {
  if (t.what === 'awning') awning(c, t); else if (t.what === 'planks') planks(c, t); else if (t.what === 'roofhut') roofhut(c, t); else yard(c, t);
}
