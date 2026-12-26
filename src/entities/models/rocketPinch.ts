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

/** Turns the thumb of `out` about its root so its tip lies at `target` (model space), stretched or drawn in along its length to get there. */
export function swingThumb(h: SideHand, out: Shape, target: V): void {
  const P = new THREE.Vector3(), N = new THREE.Vector3();
  const from = h.tip.clone().sub(h.root), to = target.clone().sub(h.root);
  const turn = new THREE.Quaternion().setFromUnitVectors(from.clone().normalize(), to.clone().normalize()), rest = to.clone().sub(from.clone().applyQuaternion(turn)), q = new THREE.Quaternion(), I = new THREE.Quaternion();
  const len2 = from.lengthSq();
  for (let i = 0; i < h.to - h.from; i++) {
    const w = h.thumb[i];
    if (w <= 0) continue;
    const k = (h.from + i) * 3;
    at(out.pos, h.from + i, P).sub(h.root);
    const p = Math.min(1, Math.max(0, P.dot(from) / len2));
    q.copy(I).slerp(turn, w);
    P.applyQuaternion(q).add(h.root).addScaledVector(rest, w * p).toArray(out.pos, k);
    at(out.nrm, h.from + i, N).applyQuaternion(q).toArray(out.nrm, k);
  }
}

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
  swingThumb(h, out, best);
  const hold = h.wrist.clone().addScaledVector(h.u, surface.s).addScaledVector(h.n, surface.t + PINCH_GAP / 2).addScaledVector(h.z, index);
  return { at: hold, room: PINCH_GAP / 2 };
}

/** The wide hand round a cup or a bottle's body: the baked grip taken half way, the thumb less, so it stands against the fingers. */
export function cup(h: SideHand, open: Shape, grip: Shape, out: Shape, closed = 0.4): void {
  const P = new THREE.Vector3(), Q = new THREE.Vector3();
  for (let i = 0; i < h.to - h.from; i++) {
    const w = closed * (1 - 0.55 * h.thumb[i]);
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

// HANDS3: a held thing's handle as blocks in the item's own space (weaponModels.ts has the same numbers), and the hand fitted round it.

/** a block of the thing: centre, size, and its turn about x (rad) */
export interface Block { c: readonly [number, number, number]; size: readonly [number, number, number]; rx?: number }
export interface Fit {
  blocks: readonly Block[];
  /** the whole item's turn about x in the hand while it is used (weaponModels `use`) */
  tilt: number;
  /** where the index finger's end goes (item space), and where the thumb's tip goes: x is measured toward the palm's side */
  trigger?: readonly [number, number, number];
  thumb: readonly [number, number, number];
}
export const PISTOL_FIT: Fit = {
  blocks: [{ c: [0, 0.004, 0.006], size: [0.028, 0.044, 0.105], rx: 0.22 }, { c: [0, -0.066, -0.058], size: [0.027, 0.188, 0.034] }],
  tilt: 0, trigger: [0.004, -0.042, -0.022], thumb: [0.021, -0.022, -0.036],
};
export const SHOTGUN_FIT: Fit = {
  blocks: [{ c: [0, 0.012, -0.022], size: [0.029, 0.05, 0.075], rx: 0.6 }, { c: [0, -0.085, -0.055], size: [0.034, 0.19, 0.062] }],
  // no trigger aim: the wrist of the stock comes first, and a straight index finger then lies along the receiver above the guard
  tilt: -0.6, thumb: [0.022, -0.012, -0.05],
};
export const BRICK_FIT: Fit = { blocks: [{ c: [0, 0, 0], size: [0.05, 0.088, 0.19] }], tilt: 0, thumb: [0.033, -0.006, -0.07] };
/** the skin gives this much before a block counts as being inside it (m) */
export const SKIN = 0.004;

/** How deep `p` (item space, before the block's own turn) lies inside the block; negative: the distance outside, roughly. */
export function depthIn(b: Block, p: V): number {
  const c = Math.cos(b.rx ?? 0), s = Math.sin(b.rx ?? 0), x = p.x - b.c[0], y = p.y - b.c[1], z = p.z - b.c[2];
  return Math.min(b.size[0] / 2 - Math.abs(x), b.size[1] / 2 - Math.abs(y * c + z * s), b.size[2] / 2 - Math.abs(z * c - y * s));
}
const turned = (p: readonly [number, number, number], rx: number, out: V): V => out.set(p[0], p[1] * Math.cos(rx) - p[2] * Math.sin(rx), p[1] * Math.sin(rx) + p[2] * Math.cos(rx));

/**
 * Where the item's origin goes so that the hand of `shape` lies round it: skin against the blocks and none deep inside them, and with a
 * trigger the index finger's end on it. The thumb is left out here: it is swung clear afterwards.
 */
export function fitItem(h: SideHand, pos: Float32Array, fit: Fit): { at: V; score: number } {
  const P = new THREE.Vector3(), fingers: V[] = [], index: V[] = [], { index: ix } = across(pos, h);
  for (let i = 0; i < h.to - h.from; i++) {
    if (h.thumb[i] > 0.3) continue;
    at(pos, h.from + i, P).sub(h.wrist);
    const s = P.dot(h.u);
    if (s < 0.2 * h.length) continue;
    fingers.push(P.clone());
    if (fit.trigger && s > 0.8 * h.length && P.dot(h.z) > ix - 0.008) index.push(P.clone());
  }
  const tip = new THREE.Vector3(), trig = new THREE.Vector3(), o = new THREE.Vector3(), q = new THREE.Vector3(), best = new THREE.Vector3();
  if (index.length) { for (const p of index) tip.add(p); tip.divideScalar(index.length); }
  if (fit.trigger) turned(fit.trigger, fit.tilt, trig);
  const flip = h.n.x > 0 ? -1 : 1, { middle } = across(pos, h), c = Math.cos(-fit.tilt), sn = Math.sin(-fit.tilt);
  let score = -Infinity;
  const tryAt = (s: number, t: number, z: number): void => {
    o.set(0, 0, 0).addScaledVector(h.u, s).addScaledVector(h.n, t).addScaledVector(h.z, z);
    let touch = 0, deep = 0, worst = 0, palmFace = 0, farFace = 0, round = 0;
    for (const p of fingers) {
      q.copy(p).sub(o);
      q.set(q.x * flip, q.y * c - q.z * sn, q.y * sn + q.z * c);   // into the item's own space
      let d = -Infinity;
      for (const b of fit.blocks) d = Math.max(d, depthIn(b, q));
      if (d > SKIN) { deep += d - SKIN; worst = Math.max(worst, d); }
      else if (d > -0.007) { touch++; if (q.x > 0.008) palmFace++; else if (q.x < -0.008) farFace++; }
      // the handle proper (the first block) wants to be in the middle of the closed hand
      if (depthIn(fit.blocks[0], q) > -0.012) round++;
    }
    // the thing wants skin on both of its sides, not only lying on a flat palm
    let v = touch + 2 * Math.min(palmFace, farFace) + (fit.trigger ? 0 : round) - 3000 * deep - 2000 * Math.max(0, worst - 0.008);
    if (fit.trigger) v -= 6000 * q.copy(tip).sub(o).distanceTo(trig);
    if (v > score) { score = v; best.copy(o); }
  };
  const L = h.length;
  for (let s = 0.3 * L; s <= 0.95 * L; s += 0.005) for (let t = -0.02; t <= 0.075; t += 0.004)
    for (let z = middle - 0.05; z <= middle + (fit.trigger ? 0.06 : 0.012); z += 0.008) tryAt(s, t, z);
  return { at: best.add(h.wrist), score };
}

/** The thumb of `out` laid on its place beside the item whose origin is at `origin`. */
export function thumbOn(h: SideHand, out: Shape, origin: V, fit: Fit): void {
  const t = turned(fit.thumb, fit.tilt, new THREE.Vector3());
  if (h.n.x > 0) t.x = -t.x;
  swingThumb(h, out, t.add(origin));
}

/** A hand round a phone lying flat on the palm, long side toward the thumb: fingers bent over its far edge, the thumb along the near one. */
export function phoneShape(h: SideHand, open: Shape, out: Shape): V {
  const P = new THREE.Vector3(), N = new THREE.Vector3(), L = h.length, { middle, index } = across(open.pos, h);
  const sc = 0.55 * L, edge = sc + 0.036;
  let face = -Infinity, axis = 0, na = 0;
  for (let i = 0; i < h.to - h.from; i++) {
    if (h.thumb[i] > 0.05) continue;
    at(open.pos, h.from + i, P).sub(h.wrist);
    const s = P.dot(h.u);
    if (Math.abs(s - sc) < 0.2 * L) face = Math.max(face, P.dot(h.n));
    if (s > edge - 0.012 && s < edge + 0.008) { axis += P.dot(h.n); na++; }
  }
  const t0 = na ? axis / na : face - 0.012, s0 = Math.min(edge - 0.004, 0.82 * L), angle = 1.7, k = angle / Math.max(0.02, L - s0);
  const bend = h.u.clone().cross(h.n).normalize(), q = new THREE.Quaternion();
  for (let i = 0; i < h.to - h.from; i++) {
    at(open.pos, h.from + i, P); at(open.nrm, h.from + i, N);
    const s = P.clone().sub(h.wrist).dot(h.u), b = Math.max(0, s - s0), a = k * b * (1 - h.thumb[i]);
    if (a > 1e-4) {
      const t = P.clone().sub(h.wrist).dot(h.n) - t0, kk = a / b, r = 1 / kk - t;
      P.addScaledVector(h.u, r * Math.sin(a) - b).addScaledVector(h.n, 1 / kk - r * Math.cos(a) - t);
      N.applyQuaternion(q.setFromAxisAngle(bend, a));
    }
    // drawn together
    P.addScaledVector(h.z, (middle - P.clone().sub(h.wrist).dot(h.z)) * 0.7 * sstep(0.55 * L, 0.8 * L, s) * (1 - h.thumb[i]));
    P.toArray(out.pos, (h.from + i) * 3); N.toArray(out.nrm, (h.from + i) * 3);
  }
  const hold = h.wrist.clone().addScaledVector(h.u, sc).addScaledVector(h.n, face + 0.0045).addScaledVector(h.z, index - 0.02);
  swingThumb(h, out, h.wrist.clone().addScaledVector(h.u, sc - 0.042).addScaledVector(h.n, face + 0.008).addScaledVector(h.z, index + 0.012));
  return hold;
}
