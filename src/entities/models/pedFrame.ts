// BODY4 (24 Dec, owner: "the bodies have the same width shoulders and hips"): a per-person frame. Three width factors (shoulder, waist, hip)
// applied to the built surface in x only, plus the arm joints moved out with the shoulder. No new vertices; the leg joints stay (feet).
// Targets (docs/reference/anatomy-trunk.md, CHECKED-ANSUR medians): bideltoid over hip breadth about 1.48 men, 1.27 women; we aim a little short
// of that (civilians are heavier than soldiers, and the owner asked for conservative). Children are left alone, teenagers nearly so.
import type { PedSpec } from '@/textures/painters/ped';
import { bodyBuildOf, bodyTypeId } from './pedBodyTypes';

export interface Frame { sh: number; waist: number; hip: number; /** garment ease: 1 = the right size */ ease: number }
const ONE: Frame = { sh: 1, waist: 1, hip: 1, ease: 1 };
const cache = new Map<string, Frame>();
const clamp = (x: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, x));

export function frameOf(spec: PedSpec): Frame {
  const p = bodyBuildOf(spec), sx = spec.sex === 'f' ? 'f' : spec.sex === 'x' ? 'x' : 'm', type = bodyTypeId(spec), key = `${spec.seed ?? spec.id}|${type}|${sx}|${p.age}`;
  const hit = cache.get(key);
  if (hit) return hit;
  if (p.age === 'kid' || (import.meta.env?.VITE_NO_FRAME ?? '') === '1') return ONE;      // VITE_NO_FRAME=1: the "before" sheets
  let h = 2166136261;
  for (let i = 0; i < key.length; i++) { h ^= key.charCodeAt(i); h = Math.imul(h, 16777619); }
  const u = (): number => { h = Math.imul(h ^ (h >>> 15), 2246822519) ^ Math.imul(h ^ (h >>> 13), 3266489917); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
  const g = (): number => (u() + u() + u() - 1.5) * 2;      // about a normal draw, sd 1, within 3
  let f: Frame;
  if (p.age === 'teen') f = { sh: sx === 'm' ? 1.03 : 1.015, waist: 1, hip: sx === 'm' ? 0.96 : 0.98, ease: 1 };
  else {
    let sh = sx === 'm' ? 1.07 : sx === 'f' ? 1.035 : 1.06, waist = sx === 'm' ? 1.0 : sx === 'f' ? 0.905 : 0.96, hip = sx === 'm' ? 0.93 : sx === 'f' ? 0.97 : 0.945;
    // the person's own spread: shoulderK (SOMATO's draw), then waist and hip draws of their own
    sh += (p.shoulderK - 1) * 1.6; waist += g() * 0.035; hip += g() * 0.035;
    if (type === 'pear') { sh -= 0.04; hip += 0.075; }
    else if (type === 'broad') sh += 0.015;
    // apple and straight figures, among everyone: some carry the middle, some have little waist
    const fig = u();
    if (fig < 0.14) { waist += 0.07; hip -= 0.02; } else if (sx === 'f' && fig < 0.3) waist += 0.055;
    // a garment a size out on a few people (MEMORY: things are just slightly off sometimes)
    const z = u(), ease = z < 0.07 ? 1.9 : z < 0.13 ? 0.45 : 1;
    f = { sh: clamp(sh, 0.97, 1.12), waist: clamp(waist, 0.86, 1.1), hip: clamp(hip, 0.85, 1.07), ease };
  }
  if (cache.size > 4096) cache.clear();
  cache.set(key, f);
  return f;
}

/** how far the shoulder, elbow and wrist joints (and the arm's skin) move out from the body, metres per side */
export const armShift = (spec: PedSpec): number => (frameOf(spec).sh - 1) * 0.24;
/** extra resting arm clearance (rad) for a person whose hips are wide for their shoulders */
export const frameSplay = (spec: PedSpec): number => { const f = frameOf(spec); return Math.max(0, f.hip - f.sh) * 0.7; };

interface Skin { joints: ArrayLike<number>; weights: ArrayLike<number> }
const step = (a: number, b: number, x: number): number => { const t = Math.min(1, Math.max(0, (x - a) / (b - a || 1e-6))); return t * t * (3 - 2 * t); };

/** widen or narrow the built surface to the person's frame (bind pose, before the clothes) */
export function applyFrame(spec: PedSpec, L: Skin, pos: Float32Array, m: { shY: number; hipY: number; hipX: number; kneeY: number; neckY: number; K: number }): void {
  neckAndShoulders(spec, L, pos, m);
  const f = frameOf(spec);
  if (f.sh === 1 && f.waist === 1 && f.hip === 1) return;
  const { shY, hipY, hipX, kneeY, neckY, K } = m;
  const at = [kneeY + 0.04, hipY - 0.04 * K, hipY + 0.03 * K, hipY + 0.145 * K, shY - 0.14 * K, shY - 0.04 * K, neckY + 0.02];
  const k = [1, f.hip, f.hip, f.waist, 1 + (f.sh - 1) * 0.7, f.sh, 1], shift = armShift(spec);
  for (let i = 0, n = pos.length / 3; i < n; i++) {
    const x = pos[i * 3], y = pos[i * 3 + 1], side = Math.sign(x);
    let arm = 0, head = 0;
    for (let q = 0; q < 4; q++) { const j = L.joints[i * 4 + q]; if (j >= 4 && j <= 7) arm += L.weights[i * 4 + q]; else if (j === 3) head += L.weights[i * 4 + q]; }
    let s = 1;
    if (y >= at[at.length - 1] || y <= at[0]) s = 1;
    else for (let a = 1; a < at.length; a++) if (y <= at[a]) { s = k[a - 1] + (k[a] - k[a - 1]) * step(at[a - 1], at[a], y); break; }
    // round the hips and thighs only the outer side moves: the inner thighs keep their gap
    const outer = y < hipY + 0.03 * K ? step(hipX * 0.3, hipX * 1.5, Math.abs(x)) : 1;
    pos[i * 3] = x + (1 - Math.min(1, arm)) * (1 - head) * (s - 1) * x * outer + Math.min(1, arm) * side * shift;
  }
}
/**
 * BODY5: the shoulder line slopes from the neck to the point of the shoulder (the base mesh's flat, square-cornered trapezius read as padding once
 * dressed), and the person's neck girth draw (bodyBuildOf.neckCm, drawn since 23 Nov and unused) thickens or thins the neck. Grown people only.
 */
function neckAndShoulders(spec: PedSpec, L: Skin, pos: Float32Array, m: { shY: number; neckY: number; K: number }): void {
  const p = bodyBuildOf(spec);
  if (p.age === 'kid' || p.age === 'teen' || (import.meta.env?.VITE_NO_FRAME ?? '') === '1') return;
  const { shY, neckY, K } = m, sx = spec.sex === 'f' ? 0.6 : 1;
  const yn0 = shY + 0.055 * K, yn1 = neckY + 0.005;
  let z0 = Infinity, z1 = -Infinity, r = 0;
  for (let i = 0, n = pos.length / 3; i < n; i++) {
    const y = pos[i * 3 + 1];
    if (y > yn0 && y < yn1 && Math.abs(pos[i * 3]) < 0.09 * K) { z0 = Math.min(z0, pos[i * 3 + 2]); z1 = Math.max(z1, pos[i * 3 + 2]); r = Math.max(r, Math.abs(pos[i * 3])); }
  }
  const grow = r > 0.02 ? Math.max(-0.1, Math.min(0.11, (p.neckCm / (2 * Math.PI * 100)) / r)) : 0, cz = (z0 + z1) / 2;
  for (let i = 0, n = pos.length / 3; i < n; i++) {
    const x = pos[i * 3], y = pos[i * 3 + 1], ax = Math.abs(x);
    const nk = step(shY + 0.01 * K, yn0, y) * (1 - step(yn1, yn1 + 0.035, y)) * (1 - step(0.07 * K, 0.11 * K, ax));
    if (nk > 0 && grow !== 0) { pos[i * 3] = x * (1 + grow * nk); pos[i * 3 + 2] = cz + (pos[i * 3 + 2] - cz) * (1 + grow * nk); }
    const band = step(shY - 0.045 * K, shY + 0.025 * K, y) * (1 - step(neckY - 0.02, neckY + 0.03, y));
    if (band > 0 && ax > 0.055 * K) {
      pos[i * 3 + 1] = y - 0.022 * sx * K * step(0.055 * K, 0.21 * K, ax) * band;
      pos[i * 3] -= Math.sign(x) * 0.008 * sx * K * step(0.14 * K, 0.21 * K, ax) * step(shY - 0.01, shY + 0.04, y) * band;
    }
  }
}
