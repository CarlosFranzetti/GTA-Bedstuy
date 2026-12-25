/**
 * BODY8 (24 Dec): the seat of a pair of trousers as one cut piece. The player is always seen from behind, and what was there was the scrap left of the skin's pelvis: triangles of the thigh, the
 * hip and two tube tops lying over each other, each with its own piece of the painted map, so the seat was a patchwork of ragged dark shapes. Now the scrap goes and one closed panel runs
 * from the hem of the top down to the tops of the two legs, welded to them, with a small gusset between the legs. One chart of the pelvis tile, so belt, yoke and pockets are painted once.
 */
import type { MhLod } from './pedMesh';
import { rayHit } from './pedCuts';

const TAU = Math.PI * 2;
const sstep = (a: number, b: number, x: number): number => { const t = Math.min(1, Math.max(0, (x - a) / (b - a || 1e-6))); return t * t * (3 - 2 * t); };

type Arrays = Pick<MhLod, 'position' | 'normal' | 'uv' | 'joints' | 'weights' | 'index'>;
/**
 * Cut the triangles that pass `pick` along the line where f (one value per vertex) is zero. Returns the arrays with the new edge vertices appended, and per triangle which side it is on
 * (-1 below, 1 above, 0 not picked). `delta` (the face morph, one xyz per vertex) is carried along.
 */
export function splitBy(L: Arrays, f: Float32Array, pick: (a: number, b: number, c: number) => boolean, delta?: Float32Array): { L: Arrays; side: Int8Array; delta?: Float32Array } {
  const n = L.position.length / 3, idx: number[] = [], side: number[] = [], cache = new Map<number, number>();
  const np: number[] = [], nn: number[] = [], nu: number[] = [], nj: number[] = [], nw: number[] = [], nd: number[] = [];
  const mid = (a: number, b: number): number => {
    const lo = Math.min(a, b), hi = Math.max(a, b), key = lo * n + hi, had = cache.get(key); if (had !== undefined) return had;
    const t = f[lo] / (f[lo] - f[hi]), mix = (A: ArrayLike<number>, s: number, k: number): number => A[lo * s + k] + (A[hi * s + k] - A[lo * s + k]) * t;
    const v = n + np.length / 3;
    for (let k = 0; k < 3; k++) { np.push(mix(L.position, 3, k)); nn.push(mix(L.normal, 3, k)); if (delta) nd.push(mix(delta, 3, k)); }
    nu.push(mix(L.uv, 2, 0), mix(L.uv, 2, 1));
    const w = new Map<number, number>();
    for (const [q, s] of [[lo, 1 - t], [hi, t]] as const) for (let k = 0; k < 4; k++) { const ww = L.weights[q * 4 + k] * s; if (ww > 0) w.set(L.joints[q * 4 + k], (w.get(L.joints[q * 4 + k]) ?? 0) + ww); }
    const top = [...w.entries()].sort((p, q) => q[1] - p[1]).slice(0, 4), sum = top.reduce((p, q) => p + q[1], 0) || 1;
    for (let k = 0; k < 4; k++) { nj.push(top[k]?.[0] ?? 0); nw.push((top[k]?.[1] ?? 0) / sum); }
    cache.set(key, v); return v;
  };
  for (let t = 0; t < L.index.length; t += 3) {
    const v = [L.index[t], L.index[t + 1], L.index[t + 2]];
    if (!pick(v[0], v[1], v[2])) { idx.push(v[0], v[1], v[2]); side.push(0); continue; }
    const up = v.map((i) => f[i] >= 0), k = up.filter(Boolean).length;
    if (k === 0 || k === 3) { idx.push(v[0], v[1], v[2]); side.push(k ? 1 : -1); continue; }
    const lone = up.findIndex((u) => u === (k === 1)), a = v[lone], b = v[(lone + 1) % 3], c = v[(lone + 2) % 3], ab = mid(a, b), ac = mid(a, c), s = k === 1 ? 1 : -1;
    idx.push(a, ab, ac, ab, b, c, ab, c, ac); side.push(s, -s, -s);
  }
  const cat = <T extends Float32Array | Uint16Array>(A: T, B: number[]): T => { const o = new (A.constructor as new (m: number) => T)(A.length + B.length); o.set(A, 0); o.set(B, A.length); return o; };
  return {
    L: { position: cat(L.position, np), normal: cat(L.normal, nn), uv: cat(L.uv, nu), joints: cat(L.joints, nj), weights: cat(L.weights, nw), index: Uint32Array.from(idx) },
    side: Int8Array.from(side), delta: delta ? cat(delta, nd) : undefined,
  };
}

/** the skin of one point of a surface: up to four bones and their weights */
export type Skin = Array<[number, number]>;

/**
 * WAIST: the weights of the body's own cut edge at height `yTop` (the triangles `splitBy` left above it), as a lookup by place round the body. The seat panel ends on that edge: with the hips'
 * weights alone its top row stayed put while the body above leaned and twisted with the torso, and the street showed through in a slit along the waist in every walk and run.
 */
export function edgeSkin(L: Arrays, side: Int8Array, yTop: number): (x: number, z: number) => Skin {
  const P = L.position, seg: Array<[number, number]> = [];
  for (let t = 0; t < side.length; t++) {
    if (side[t] <= 0) continue;
    const on = [L.index[t * 3], L.index[t * 3 + 1], L.index[t * 3 + 2]].filter((i) => Math.abs(P[i * 3 + 1] - yTop) < 1e-4);
    if (on.length === 2) seg.push([on[0], on[1]]);
  }
  return (x, z) => {
    let best = Infinity, A = -1, B = -1, u = 0;
    for (const [a, b] of seg) {
      const ax = P[a * 3], az = P[a * 3 + 2], dx = P[b * 3] - ax, dz = P[b * 3 + 2] - az, k = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
      const d = Math.hypot(x - ax - dx * k, z - az - dz * k);
      if (d < best) { best = d; A = a; B = b; u = k; }
    }
    if (A < 0) return [[1, 1]];
    const w = new Map<number, number>();
    for (const [v, s] of [[A, 1 - u], [B, u]] as const) for (let k = 0; k < 4; k++) { const ww = L.weights[v * 4 + k] * s; if (ww > 0) w.set(L.joints[v * 4 + k], (w.get(L.joints[v * 4 + k]) ?? 0) + ww); }
    return [...w.entries()];
  };
}

/** one point of the top edge of a leg: place, shading normal, map place */
export interface EdgePt { p: [number, number, number]; n: [number, number, number]; uv: [number, number] }
export interface SeatIn {
  /** outer half of each leg's top edge, front to back; and its inner side, back to front (the gusset runs between the two) */
  outer: [EdgePt[], EdgePt[]]; inner: [EdgePt[], EdgePt[]];
  /** the cut through the dressed body at a height (segments x0 z0 x1 z1), the height of the panel's top edge, the rows as shares of the way up */
  cut: (y: number) => number[]; yTop: number; rows: readonly number[];
  /** map place of the panel: u runs round the body from the front, v from 0 (legs) to 1 (top edge) */
  uv: (u: number, v: number) => [number, number];
  /** the body's weights along the top edge (`edgeSkin`): the upper rows of the panel move with the body above them */
  edge: (x: number, z: number) => Skin;
}
export interface SeatOut { pos: number[]; nrm: number[]; uv: number[]; jnt: number[]; wgt: number[]; idx: number[] }

/** the share of a leg bone in the seat at height y: all of it at the top of the leg, none at the panel's top edge */
export const seatLeg = (y: number, yLeg: number, yTop: number): number => sstep(yTop - 0.01, yLeg + 0.012, y);

export function seatPanel(o: SeatIn): SeatOut {
  // the ring of columns: left leg front to back by the outside, then the right leg back to front; the first column is repeated at the end (the seam is in front)
  const ring = [...o.outer[0], ...o.outer[1].slice().reverse()], m = ring.length, half = o.outer[0].length, yLeg = ring[0].p[1], H = o.yTop - yLeg;
  const c0 = o.cut(o.yTop); let x0 = 9, x1 = -9, z0 = 9, z1 = -9;
  for (let i = 0; i < c0.length; i += 2) { x0 = Math.min(x0, c0[i]); x1 = Math.max(x1, c0[i]); z0 = Math.min(z0, c0[i + 1]); z1 = Math.max(z1, c0[i + 1]); }
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, rb = ring.map((e) => Math.hypot(e.p[0] - cx, e.p[2] - cz));
  const topA = (i: number): number => TAU / 4 + ((i + 0.5) / m) * TAU;
  const botA = ring.map((e, i) => { let a = Math.atan2(-(e.p[2] - cz), e.p[0] - cx); while (a < topA(i) - Math.PI) a += TAU; while (a > topA(i) + Math.PI) a -= TAU; return a; });
  const pos: number[] = [], nrm: number[] = [], uv: number[] = [], jnt: number[] = [], wgt: number[] = [], idx: number[] = [], R = o.rows.length, S = m + 1;
  let below = rb;
  o.rows.forEach((t, r) => {
    const y = yLeg + H * t, e = sstep(0, 0.55, t), segs = t > 0 ? o.cut(y) : [];
    const ang = botA.map((a, i) => a + (topA(i) - a) * e);
    let rad = rb.slice();
    if (t > 0) {
      const at = (a: number): number => { let q = 0; const dx = Math.cos(a), dz = -Math.sin(a); for (let i = 0; i < segs.length; i += 4) q = Math.max(q, rayHit(cx, cz, dx, dz, segs[i], segs[i + 1], segs[i + 2], segs[i + 3])); return q; };
      const raw = ang.map((a, i) => Math.max(at(a), at(a - 0.05) * 0.985, at(a + 0.05) * 0.985) || below[i]);
      // cloth spans the hollows of the body: each column takes a share of its neighbours (not at the top edge, which must lie on the body)
      const soft = raw.map((q, i) => 0.5 * q + 0.25 * (raw[(i + 1) % m] + raw[(i + m - 1) % m])), w = sstep(1, 0.7, t);
      rad = raw.map((q, i) => (q + (Math.max(soft[i], q - 0.003) - q) * w) * sstep(0, 0.3, t) + below[i] * (1 - sstep(0, 0.3, t)) + 0.0015);
    }
    below = rad;
    for (let i = 0; i <= m; i++) {
      // WAIST: the top row is tucked 7 mm up behind the edge of the body, so the chords of the two outlines never open a crack between them
      const k = i % m, tuck = r === R - 1 ? 1 : 0, q = rad[k] - 0.003 * tuck;
      const p = r === 0 ? ring[k].p : [cx + q * Math.cos(ang[k]), y + 0.007 * tuck, cz - q * Math.sin(ang[k])];
      pos.push(p[0], p[1], p[2]); uv.push(...o.uv(i / m, t));
      const leg = r === 0 ? 1 : seatLeg(y, yLeg, o.yTop), hw = 0.004 + 0.075 * sstep(0, 0.6, t), L = r === 0 ? (k < half ? 1 : 0) : 1 - sstep(-hw, hw, p[0]);
      // WAIST: the top row has the weights of the body's edge, the rows under it a falling share of them
      const up = sstep(0.3, 1, t), mix = new Map<number, number>([[1, (1 - leg) * (1 - up)], [8, leg * L * (1 - up)], [10, leg * (1 - L) * (1 - up)]]);
      if (up > 0) for (const [j, w] of o.edge(p[0], p[2])) mix.set(j, (mix.get(j) ?? 0) + w * up);
      const by = [...mix.entries()].sort((p1, p2) => p2[1] - p1[1]).slice(0, 4), sum = by.reduce((q, e) => q + e[1], 0) || 1;      // the strongest bone first, as on the skin itself
      for (let n = 0; n < 4; n++) { jnt.push(by[n]?.[0] ?? 0); wgt.push((by[n]?.[1] ?? 0) / sum); }
    }
  });
  for (let r = 0; r + 1 < R; r++) for (let i = 0; i < m; i++) { const a = r * S + i, b = a + 1, c = a + S, d = c + 1; idx.push(a, b, c, b, d, c); }
  // winding: outward (a point on the first column's quad, seen from the middle of the body)
  const P = (v: number): number[] => pos.slice(v * 3, v * 3 + 3), face = (a: number, b: number, c: number): number[] => { const A = P(a), B = P(b), C = P(c), u = B.map((q, k) => q - A[k]), w = C.map((q, k) => q - A[k]); return [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; };
  const q0 = (R - 2) * S + Math.floor(m / 4), f0 = face(q0, q0 + 1, q0 + S), p0 = P(q0);
  if (f0[0] * (p0[0] - cx) + f0[2] * (p0[2] - cz) < 0) for (let i = 0; i < idx.length; i += 3) { const s = idx[i + 1]; idx[i + 1] = idx[i + 2]; idx[i + 2] = s; }
  // normals: averaged faces, the seam's two columns as one; the bottom row has the leg's own normal and the seat is lit as an upright wall, so light runs on from seat to thigh (the round of the seat faces the ground: a dark skirt edge)
  const N = new Float64Array(pos.length);
  for (let i = 0; i < idx.length; i += 3) { const n = face(idx[i], idx[i + 1], idx[i + 2]); for (let k = 0; k < 3; k++) for (let q = 0; q < 3; q++) N[idx[i + k] * 3 + q] += n[q]; }
  for (let r = 0; r < R; r++) {
    for (let q = 0; q < 3; q++) { const s = N[r * S * 3 + q] + N[(r * S + m) * 3 + q]; N[r * S * 3 + q] = N[(r * S + m) * 3 + q] = s; }
    for (let i = 0; i <= m; i++) {
      const v = (r * S + i) * 3, l = Math.hypot(N[v], N[v + 1], N[v + 2]) || 1, g = [N[v] / l, N[v + 1] / l, N[v + 2] / l];
      g[1] *= 0.35; if (r < 2) for (let q = 0; q < 3; q++) g[q] = r ? g[q] * 0.65 + ring[i % m].n[q] * 0.35 : ring[i % m].n[q];
      const l2 = Math.hypot(g[0], g[1], g[2]) || 1; nrm.push(g[0] / l2, g[1] / l2, g[2] / l2);
    }
  }
  // the gusset between the legs, facing the ground
  const g0 = pos.length / 3, ni = o.inner[0].length;
  for (let k = 0; k < ni; k++) for (let s = 0; s < 2; s++) { const e = o.inner[s][k]; pos.push(...e.p); uv.push(...e.uv); nrm.push(0, -1, 0); jnt.push(1, 8, 10, 0); wgt.push(0, s ? 0 : 1, s ? 1 : 0, 0); }
  for (let k = 0; k + 1 < ni; k++) { const a = g0 + k * 2, tri = [a, a + 1, a + 2, a + 1, a + 3, a + 2]; if (face(a, a + 1, a + 2)[1] > 0) tri.splice(0, 6, a, a + 2, a + 1, a + 1, a + 2, a + 3); idx.push(...tri); }
  return { pos, nrm, uv, jnt, wgt, idx };
}
