/**
 * HANDS2: the thumb and the four fingers as two parts. The realistic people have no finger bones, so a pinch (a flat thing between the thumb and
 * the fingers) and a cup are made at load from the hand's own vertices and the baked closed sets, and the place a held thing goes is measured
 * on each body's own hand. Arrays here are in the order of the baked vertex ids: the left hand's first, then the right's.
 */
import * as THREE from 'three';
import type { HandFrame } from './rocketHands';

/** the thickness a pinch holds (a few flyers, a phone), and how far a pinched thing may stand proud of it (m) */
export const PINCH_GAP = 0.01;
/** where a held thing sits, in the forearm bone's space: `palm` runs from the thumb to the fingers' side, `thumb` toward the thumb side */
export interface HoldFrame { at: THREE.Vector3; along: THREE.Vector3; palm: THREE.Vector3; thumb: THREE.Vector3; /** free room round the point (m) */ room: number }

export interface SideHand {
  side: 0 | 1;
  /** first and last (exclusive) of this hand in the baked order */
  from: number; to: number;
  wrist: THREE.Vector3; u: THREE.Vector3; n: THREE.Vector3; z: THREE.Vector3; length: number;
  /** how much of each vertex goes with the thumb (0 to 1), in the order of this side */
  thumb: Float32Array;
  tip: THREE.Vector3; root: THREE.Vector3; pad: number;
}

const sstep = (a: number, b: number, x: number): number => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
type V = THREE.Vector3;
const at = (p: Float32Array, i: number, out: V): V => out.set(p[i * 3], p[i * 3 + 1], p[i * 3 + 2]);

/** The thumb of one hand. `open` are the positions of this hand's vertices (baked order), `tris` its triangles in the same numbering. */
export function sideHand(open: Float32Array, tris: readonly number[], from: number, to: number, h: HandFrame): SideHand | null {
  // the hand's own wrist and direction, from its own vertices (findHand's wrist is well up the forearm)
  const count = to - from, P = new THREE.Vector3(), s = new Float32Array(count), wrist = new THREE.Vector3(), tipEnd = new THREE.Vector3();
  let low = Infinity, high = -Infinity;
  for (let i = from; i < to; i++) { low = Math.min(low, open[i * 3 + 1]); high = Math.max(high, open[i * 3 + 1]); }
  let top = 0, bottom = 0;
  for (let i = from; i < to; i++) {
    if (open[i * 3 + 1] > high - 0.25 * (high - low)) { wrist.add(at(open, i, P)); top++; }
    else if (open[i * 3 + 1] < low + 0.3 * (high - low)) { tipEnd.add(at(open, i, P)); bottom++; }
  }
  if (!top || !bottom) return null;
  wrist.divideScalar(top);
  const u = tipEnd.divideScalar(bottom).sub(wrist).normalize(), n = h.n.clone().addScaledVector(u, -h.n.dot(u)).normalize(), z = u.clone().cross(n).normalize();
  if (z.z > 0) z.negate();   // people face -z, and the thumb side is forward
  let length = 0;
  for (let i = 0; i < count; i++) { s[i] = at(open, from + i, P).sub(wrist).dot(u); length = Math.max(length, s[i]); }
  const weld = new Map<string, number>(), rep = new Int32Array(count);
  for (let i = 0; i < count; i++) { const k = [0, 1, 2].map((c) => Math.round(open[(from + i) * 3 + c] * 1e4)).join(); const r = weld.get(k) ?? i; weld.set(k, r); rep[i] = r; }
  // going from the wrist outward, the first cut that leaves a small separate piece which stops well short of the fingertips: the thumb
  let thumb: number[] | null = null;
  for (let cut = 0.15; cut < 0.55 && !thumb; cut += 0.02) {
    const par = Int32Array.from(rep), find = (a: number): number => { while (par[a] !== a) a = par[a] = par[par[a]]; return a; };
    const keep = (i: number): boolean => s[i] > cut * length;
    for (let t = 0; t < tris.length; t += 3) for (let e = 0; e < 3; e++) {
      const a = tris[t + e] - from, b = tris[t + (e + 1) % 3] - from;
      if (a < 0 || b < 0 || a >= count || b >= count || !keep(a) || !keep(b)) continue;
      par[find(rep[a])] = find(rep[b]);
    }
    const comps = new Map<number, number[]>();
    for (let i = 0; i < count; i++) if (keep(i)) { const r = find(rep[i]); (comps.get(r) ?? comps.set(r, []).get(r)!).push(i); }
    const short = [...comps.values()].filter((c) => c.length >= 8 && Math.max(...c.map((i) => s[i])) < 0.72 * length);
    if (comps.size >= 2 && short.length === 1) thumb = short[0];
  }
  if (!thumb) return null;
  const tip = new THREE.Vector3(), mid = new THREE.Vector3();
  let far = 0;
  for (const i of thumb) { at(open, from + i, P); mid.add(P); const d = P.distanceTo(wrist); if (d > far) { far = d; tip.copy(P); } }
  mid.divideScalar(thumb.length);
  const root = wrist.clone().addScaledVector(u, 0.2 * length).addScaledVector(z, 0.14 * length);
  const axis = tip.clone().sub(root), len2 = axis.lengthSq(), tipS = tip.clone().sub(wrist).dot(u);
  // the pad: how far the skin of the last joint stands from the thumb's middle line
  let pad = 0, np = 0;
  const line = axis.clone().normalize();
  for (const i of thumb) { at(open, from + i, P).sub(root); if (P.dot(line) > 0.7 * Math.sqrt(len2)) { pad += P.addScaledVector(line, -P.dot(line)).length(); np++; } }
  pad = np ? pad / np : 0.009;
  const w = new Float32Array(count), own = new Set(thumb);
  for (let i = 0; i < count; i++) {
    at(open, from + i, P).sub(root);
    const p = Math.min(1, Math.max(0, P.dot(axis) / len2)), d = P.addScaledVector(axis, -p).length();
    w[i] = own.has(i) ? sstep(0, 0.4, p) : s[i] < tipS + 0.1 * length ? sstep(0.02, 0.45, p) * (1 - sstep(0.13 * length, 0.22 * length, d)) : 0;
  }
  return { side: h.side, from, to, wrist, u, n, z, length, thumb: w, tip, root, pad };
}

/** the four fingers' mean place across the hand (toward the thumb), and the index finger's */
function across(pos: Float32Array, h: SideHand): { middle: number; index: number } {
  const P = new THREE.Vector3(), zs: number[] = [];
  for (let i = 0; i < h.to - h.from; i++) { if (h.thumb[i] > 0.05) continue; at(pos, h.from + i, P).sub(h.wrist); if (P.dot(h.u) > 0.62 * h.length) zs.push(P.dot(h.z)); }
  zs.sort((a, b) => a - b);
  const mean = zs.reduce((a, b) => a + b, 0) / Math.max(1, zs.length);
  return { middle: mean, index: zs[Math.floor(zs.length * 0.82)] ?? mean };
}

export interface Shape { pos: Float32Array; nrm: Float32Array }

/**
 * The pinch of one hand, written into `out`: fingers nearly straight and drawn together, the thumb swung so its pad lies `PINCH_GAP` off the palm
 * side of the index finger. Returns where the thing between them sits (model space). `open`/`grip` are the baked sets.
 */
export function pinch(h: SideHand, open: Shape, grip: Shape, out: Shape): { at: V; room: number } {
  const P = new THREE.Vector3(), Q = new THREE.Vector3(), N = new THREE.Vector3(), count = h.to - h.from;
  const STRAIGHT = 0.22, TOGETHER = 0.5;
  const zc = across(open.pos, h).middle;
  for (let i = 0; i < count; i++) {
    const k = (h.from + i) * 3, f = 1 - h.thumb[i];
    at(open.pos, h.from + i, P); at(grip.pos, h.from + i, Q); P.addScaledVector(Q.sub(P), -STRAIGHT * f);
    Q.copy(P).sub(h.wrist);
    const s = Q.dot(h.u) / h.length;
    P.addScaledVector(h.z, (zc - Q.dot(h.z)) * TOGETHER * sstep(0.5, 0.8, s) * f);
    at(open.nrm, h.from + i, N); Q.set(grip.nrm[k], grip.nrm[k + 1], grip.nrm[k + 2]); N.addScaledVector(Q.sub(N), -STRAIGHT * f).normalize();
    P.toArray(out.pos, k); N.toArray(out.nrm, k);
  }
  // the fingers' palm face along the index finger, and the place on it the thumb can just reach
  const { index } = across(out.pos, h), reach = h.tip.distanceTo(h.root);
  const face = (s: number): number => {
    let m = -Infinity;
    for (let i = 0; i < count; i++) { if (h.thumb[i] > 0.05) continue; at(out.pos, h.from + i, P).sub(h.wrist); if (Math.abs(P.dot(h.u) - s) < 0.07 * h.length && Math.abs(P.dot(h.z) - index) < 0.09 * h.length) m = Math.max(m, P.dot(h.n)); }
    return m;
  };
  const best = new THREE.Vector3(), surface = { s: 0, t: 0 };
  let err = Infinity;
  for (let f = 0.55; f <= 0.82; f += 0.01) {
    const s = f * h.length, t = face(s);
    if (!Number.isFinite(t)) continue;
    Q.copy(h.wrist).addScaledVector(h.u, s).addScaledVector(h.n, t + PINCH_GAP + h.pad).addScaledVector(h.z, index);
    const e = Math.abs(Q.distanceTo(h.root) - reach);
    if (e < err) { err = e; best.copy(Q); surface.s = s; surface.t = t; }
  }
  const from = h.tip.clone().sub(h.root), to = best.clone().sub(h.root);
  const turn = new THREE.Quaternion().setFromUnitVectors(from.clone().normalize(), to.clone().normalize()), rest = to.clone().sub(from.clone().applyQuaternion(turn)), q = new THREE.Quaternion(), I = new THREE.Quaternion();
  const len2 = from.lengthSq();
  for (let i = 0; i < count; i++) {
    const w = h.thumb[i];
    if (w <= 0) continue;
    const k = (h.from + i) * 3;
    at(out.pos, h.from + i, P).sub(h.root);
    const p = Math.min(1, Math.max(0, P.dot(from) / len2));
    q.copy(I).slerp(turn, w);
    P.applyQuaternion(q).add(h.root).addScaledVector(rest, w * p).toArray(out.pos, k);
    at(out.nrm, h.from + i, N).applyQuaternion(q).toArray(out.nrm, k);
  }
  const hold = h.wrist.clone().addScaledVector(h.u, surface.s).addScaledVector(h.n, surface.t + PINCH_GAP / 2).addScaledVector(h.z, index);
  return { at: hold, room: PINCH_GAP / 2 };
}

/** The wide hand round a cup or a bottle's body: the baked grip taken half way, the thumb less, so it stands against the fingers. */
export function cup(h: SideHand, open: Shape, grip: Shape, out: Shape): void {
  const P = new THREE.Vector3(), Q = new THREE.Vector3();
  for (let i = 0; i < h.to - h.from; i++) {
    const w = 0.4 - 0.22 * h.thumb[i];
    for (const [a, b, o, unit] of [[open.pos, grip.pos, out.pos, false], [open.nrm, grip.nrm, out.nrm, true]] as const) {
      at(a, h.from + i, P); at(b, h.from + i, Q); P.lerp(Q, w); if (unit) P.normalize(); P.toArray(o, (h.from + i) * 3);
    }
  }
}

/**
 * The hollow of a closed hand: in the plane along and through the palm, the point among the fingers (between the knuckles and the thumb) that
 * has the most room round it and is shut in on at least three sides.
 */
export function hollow(h: SideHand, pos: Float32Array): { at: V; room: number } | null {
  const P = new THREE.Vector3(), pts: Array<[number, number, number]> = [];
  for (let i = 0; i < h.to - h.from; i++) { at(pos, h.from + i, P).sub(h.wrist); pts.push([P.dot(h.u), P.dot(h.n), h.thumb[i]]); }
  const { middle } = across(pos, h), L = h.length, near = 0.32 * L;
  // shut on all four sides is inside the curl (a point outside the fingers has nothing on the palm's far side); three will do if nothing is
  let best = -1, bs = 0, bt = 0, bestShut = 0;
  for (let s = 0.36 * L; s <= 0.72 * L; s += 0.0015) for (let t = -0.06 * L; t <= 0.42 * L; t += 0.0015) {
    let min = Infinity, sides = 0;
    for (const [ps, pt] of pts) {
      const ds = ps - s, dt = pt - t, d = Math.hypot(ds, dt);
      if (d < min) min = d;
      if (d < near) sides |= Math.abs(ds) > Math.abs(dt) ? (ds > 0 ? 1 : 2) : (dt > 0 ? 4 : 8);
    }
    const shut = (sides & 1) + ((sides >> 1) & 1) + ((sides >> 2) & 1) + ((sides >> 3) & 1);
    if (shut < 3 || min < 0.004) continue;
    if (shut > bestShut || (shut === bestShut && min > best)) { bestShut = shut; best = min; bs = s; bt = t; }
  }
  if (best < 0) return null;
  return { at: h.wrist.clone().addScaledVector(h.u, bs).addScaledVector(h.n, bt).addScaledVector(h.z, middle), room: best };
}
