/**
 * GRIP: hands that close. The game rig has no finger bones (a hand is rigid on its forearm bone), so a fist or a grip is a second set of
 * vertex positions and normals for the same mesh: the fingers and thumb are bent about their knuckles once, on the CPU, and the result is kept
 * per person look. The extra geometry shares every other buffer (uv, colour, weights, index) with the open-handed one, so a closed hand costs no
 * draw call, no texture, no shader variant and no triangle; only people who make a fist or hold something ever build one.
 *
 * Hand space: origin at the wrist joint, metres, y up (the arm hangs along -y), z toward the back (-z is the thumb side), and `side` mirrors x so
 * that the palm always faces -x (the body), the back of the hand +x. Lengths are scaled by the hand's own length.
 */
import * as THREE from 'three';

export type HandPose = 'open' | 'fist' | 'grip' | 'gun' | 'cup' | 'block' | 'pinch' | 'phone';
export const HAND_POSES: readonly HandPose[] = ['open', 'fist', 'grip', 'gun', 'cup', 'block', 'pinch', 'phone'];

/** wrist to fingertip of the adult hand the numbers below were set on (m) */
export const HAND_REF = 0.198;
/** where the knuckles are along the resting hand, and how the resting finger runs there (its own slight curl) */
const KNUCKLE = [
  { p: [0.001, -0.106], dir: [-0.05, -1] },
  { p: [-0.007, -0.143], dir: [-0.42, -0.91] },
  { p: [-0.023, -0.168], dir: [-0.65, -0.76] },
] as const;
/** extra bend (rad) at the three knuckles, for the three gripping fingers and for the index finger, and which way the two halves of the thumb point */
const POSE: Record<Exclude<HandPose, 'open'>, { f: readonly number[]; i: readonly number[]; thumb: readonly number[]; end: readonly number[] }> = {
  fist: { f: [1.25, 1.35, 0.85], i: [1.25, 1.35, 0.85], thumb: [-0.5, -0.8, -0.2], end: [-0.25, -0.45, 0.85] },
  grip: { f: [0.95, 1.1, 0.6], i: [0.95, 1.1, 0.6], thumb: [-0.65, -0.7, -0.2], end: [-0.1, -0.75, 0.5] },
  gun: { f: [0.95, 1.1, 0.6], i: [0.3, 0.75, 0.3], thumb: [-0.62, -0.75, -0.2], end: [0.1, -1, 0] },
  block: { f: [0.12, 1.15, 0.45], i: [0.12, 1.15, 0.45], thumb: [-1, -0.22, -0.1], end: [-0.3, -1, 0.15] },
  cup: { f: [0.7, 0.75, 0.4], i: [0.6, 0.7, 0.35], thumb: [-0.35, -0.9, -0.3], end: [-0.1, -1, 0.05] },
  // HANDS2: the realistic people have a pinch of their own (rocketPinch.ts); this coarse hand only closes a little round a flat thing
  pinch: { f: [0.25, 0.25, 0.15], i: [0.25, 0.25, 0.15], thumb: [-0.55, -0.82, -0.15], end: [-0.45, -0.9, 0] },
  phone: { f: [0.25, 0.25, 0.15], i: [0.25, 0.25, 0.15], thumb: [-0.55, -0.82, -0.15], end: [-0.45, -0.9, 0] },
};
/** the resting thumb lies along the front of the palm (the baked one had been swung over the back of the hand, and was as long as the index finger) */
const THUMB_REST = [-0.24, -0.93, -0.28] as const, THUMB_LEN = 0.84;
const THUMB_ROOT = [-0.004, -0.028, -0.03] as const;

const sstep = (a: number, b: number, x: number): number => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** One hand of a mesh level: which vertices, how large, and how much of each belongs to the thumb, the fingers and the index finger. */
export interface HandMap { ids: Uint32Array; wrist: readonly number[]; side: 1 | -1; k: number; thumb: Float32Array; root: Float32Array; index: Float32Array; tris: Uint32Array; tip: number[]; /** BODY9: the coarse hand, folded as one mitten */ mitten?: boolean }

interface HandLod { position: Float32Array; index: Uint32Array; joints: ArrayLike<number>; weights: ArrayLike<number> }

/** Find the hand below a wrist: `bone` is its forearm bone, `side` +1 for the right hand (+x). Null when the level has no separate thumb (the coarse levels). */
export function mapHand(L: HandLod, wrist: readonly number[], bone: number, side: 1 | -1): HandMap | null {
  const n = L.position.length / 3, at = new Int32Array(n).fill(-1), ids: number[] = [];
  let low = 0;
  for (let i = 0; i < n; i++) {
    const y = L.position[i * 3 + 1] - wrist[1];
    if (y > 0.03) continue;
    let w = 0; for (let q = 0; q < 4; q++) if (L.joints[i * 4 + q] === bone) w += L.weights[i * 4 + q];
    if (w < 0.6) continue;
    at[i] = ids.length; ids.push(i); low = Math.min(low, y);
  }
  if (ids.length < 60) return null;
  const k = -low / HAND_REF, p = (j: number, c: number): number => (L.position[ids[j] * 3 + c] - wrist[c]) / k * (c === 0 ? side : 1);
  // vertices at one place (tile seams) count as one
  const weld = new Map<string, number>(), rep = ids.map((v, j) => { const key = [0, 1, 2].map((c) => Math.round(L.position[v * 3 + c] * 1e5)).join(); const r = weld.get(key) ?? j; weld.set(key, r); return r; });
  const tris: number[] = [];
  for (let t = 0; t < L.index.length; t += 3) { const a = at[L.index[t]], b = at[L.index[t + 1]], c = at[L.index[t + 2]]; if (a >= 0 && b >= 0 && c >= 0) tris.push(a, b, c); }
  // the thumb: going up from the fingertips, the smaller part that stays apart from the fingers longest
  let thumbSet: Set<number> | null = null, cutY = 0;
  for (let cut = -0.13; cut < -0.04; cut += 0.004) {
    const par = rep.map((_, j) => j), find = (a: number): number => { while (par[a] !== a) a = par[a]; return a; };
    const low2 = (j: number): boolean => p(rep[j], 1) < cut;
    for (let t = 0; t < tris.length; t += 3) for (const [a, b] of [[0, 1], [1, 2], [2, 0]]) { const q = tris[t + a], r = tris[t + b]; if (low2(q) && low2(r)) par[find(rep[q])] = find(rep[r]); }
    const comp = new Map<number, number[]>();
    for (let j = 0; j < ids.length; j++) if (rep[j] === j && low2(j)) { const f = find(j); (comp.get(f) ?? comp.set(f, []).get(f)!).push(j); }
    const list = [...comp.values()].filter((c) => c.length >= 5).sort((a, b) => a.length - b.length);
    if (list.length === 2) { thumbSet = new Set(list[0]); cutY = cut; } else if (thumbSet) break;
  }
  if (!thumbSet) return null;
  const m: HandMap = { ids: Uint32Array.from(ids), wrist, side, k, thumb: new Float32Array(ids.length), root: new Float32Array(ids.length), index: new Float32Array(ids.length), tris: Uint32Array.from(tris), tip: [0, 0, 0] };
  let ty = 0;
  for (let j = 0; j < ids.length; j++) {
    const x = p(j, 0), y = p(j, 1), z = p(j, 2), isT = thumbSet.has(rep[j]);
    m.thumb[j] = isT ? 1 : 0;
    // the ball of the thumb goes part of the way with it: the front edge of the palm between the wrist and where the thumb leaves the hand
    m.root[j] = isT ? 1 : 0.75 * sstep(-0.028, -0.05, z) * sstep(-0.012, -0.045, y) * (1 - sstep(cutY + 0.002, cutY - 0.012, y));
    m.index[j] = isT ? 0 : sstep(-0.03, -0.04, z);
    if (isT && y < ty) { ty = y; m.tip = [x, y, z]; }
  }
  return m;
}

/** BODY9: the hand of the mid level (about 35 vertices, no separate thumb): the same knuckles, thumb and fingers folding together into a closed mitten. Null when there is nothing to fold (the far level). */
export function mapMitten(L: HandLod, wrist: readonly number[], bone: number, side: 1 | -1): HandMap | null {
  const n = L.position.length / 3, at = new Int32Array(n).fill(-1), ids: number[] = [];
  let low = 0;
  for (let i = 0; i < n; i++) {
    const y = L.position[i * 3 + 1] - wrist[1];
    if (y > 0.03) continue;
    let w = 0; for (let q = 0; q < 4; q++) if (L.joints[i * 4 + q] === bone) w += L.weights[i * 4 + q];
    if (w < 0.6) continue;
    at[i] = ids.length; ids.push(i); low = Math.min(low, y);
  }
  if (ids.length < 12) return null;
  const tris: number[] = [];
  for (let t = 0; t < L.index.length; t += 3) { const a = at[L.index[t]], b = at[L.index[t + 1]], c = at[L.index[t + 2]]; if (a >= 0 && b >= 0 && c >= 0) tris.push(a, b, c); }
  const zero = (): Float32Array => new Float32Array(ids.length);
  return { ids: Uint32Array.from(ids), wrist, side, k: -low / HAND_REF, thumb: zero(), root: zero(), index: zero(), tris: Uint32Array.from(tris), tip: [0, 0, 0], mitten: true };
}

const V = (a: readonly number[]): THREE.Vector3 => new THREE.Vector3(a[0], a[1], a[2]);
/** hinge order from the tip back, so each knuckle carries what is beyond it */
function bendFingers(q: THREE.Vector3, w: number, idx: number, f: readonly number[], i: readonly number[]): void {
  for (let h = 2; h >= 0; h--) {
    const K = KNUCKLE[h], l = Math.hypot(K.dir[0], K.dir[1]), r = h === 0 ? 0.012 : 0.007;
    const d = ((q.x - K.p[0]) * K.dir[0] + (q.y - K.p[1]) * K.dir[1]) / l;
    const a = -(f[h] + (i[h] - f[h]) * idx) * w * sstep(-r, r, d);
    if (!a) continue;
    const c = Math.cos(a), s = Math.sin(a), x = q.x - K.p[0], y = q.y - K.p[1];
    q.x = K.p[0] + x * c - y * s; q.y = K.p[1] + x * s + y * c;
  }
}

/** Bend one hand in place. `pos` is the level's rest positions (before any stoop); writes only this hand's vertices. */
export function poseHand(pos: Float32Array, m: HandMap, pose: HandPose): void {
  if (pose === 'open') return;
  const P = POSE[pose];
  if (!m.mitten) turnThumb(pos, m, P.thumb, P.end);
  const q = new THREE.Vector3();
  for (let j = 0; j < m.ids.length; j++) {
    if (m.thumb[j]) continue;
    const o = m.ids[j] * 3;
    q.set((pos[o] - m.wrist[0]) * m.side / m.k, (pos[o + 1] - m.wrist[1]) / m.k, (pos[o + 2] - m.wrist[2]) / m.k);
    if (m.mitten) {      // the few long fingertip triangles are spikes when bent: shorter fingers, and nothing sticks out past the sides of the palm
      const far = sstep(-0.055, -0.1, q.y), lim = 0.034;
      if (q.y < -0.1) q.y = -0.1 + (q.y + 0.1) * 0.72;
      q.z += (Math.max(-lim, Math.min(lim, q.z)) - q.z) * far;
    } else if (q.y > -0.085) continue;
    bendFingers(q, 1, m.index[j], P.f, P.i);
    pos[o] = m.wrist[0] + q.x * m.k * m.side; pos[o + 1] = m.wrist[1] + q.y * m.k; pos[o + 2] = m.wrist[2] + q.z * m.k;
  }
}

/** Swing the thumb about its root so it points along `dir` (hand space) and its outer half along `end`; `len1` shortens it. */
function turnThumb(pos: Float32Array, m: HandMap, dir: readonly number[], end: readonly number[], len1 = 1, nrm?: Float32Array): void {
  const root = V(THUMB_ROOT), from = V(m.tip).sub(root), len = from.length(); from.normalize();
  const to = V(dir).normalize(), full = new THREE.Quaternion().setFromUnitVectors(from, to), half = new THREE.Quaternion(), q = new THREE.Vector3();
  const joint = root.clone().addScaledVector(to, len * 0.55), bend = new THREE.Quaternion().setFromUnitVectors(to, V(end).normalize()), bq = new THREE.Quaternion(), I = new THREE.Quaternion();
  for (let j = 0; j < m.ids.length; j++) {
    if (m.root[j] <= 0) continue;
    const o = m.ids[j] * 3;
    q.set((pos[o] - m.wrist[0]) * m.side / m.k, (pos[o + 1] - m.wrist[1]) / m.k, (pos[o + 2] - m.wrist[2]) / m.k);
    half.copy(I).slerp(full, m.root[j]);
    q.sub(root).applyQuaternion(half).multiplyScalar(1 + (len1 - 1) * m.root[j] * Math.min(1, q.length() / 0.05));
    const along = q.dot(to);
    q.add(root);
    if (m.thumb[j]) { bq.copy(I).slerp(bend, sstep(len * 0.42, len * 0.68, along)); q.sub(joint).applyQuaternion(bq).add(joint); }
    pos[o] = m.wrist[0] + q.x * m.k * m.side; pos[o + 1] = m.wrist[1] + q.y * m.k; pos[o + 2] = m.wrist[2] + q.z * m.k;
    if (nrm) { q.set(nrm[o] * m.side, nrm[o + 1], nrm[o + 2]).applyQuaternion(half); nrm[o] = q.x * m.side; nrm[o + 1] = q.y; nrm[o + 2] = q.z; }
  }
}
/** At load: bring the resting thumb round from the back of the hand to the front of the palm. */
export function settleThumb(pos: Float32Array, m: HandMap, nrm?: Float32Array): void { turnThumb(pos, m, THUMB_REST, THUMB_REST, THUMB_LEN, nrm); }

// ---------------------------------------------------------------- the closed hands of a built person

/** the middle of a held handle, in hand space on the reference hand: between the palm and the curled fingers */
export const HOLD = [-0.03, -0.099, -0.016] as const;

/** What a person's hands can do: made with the close level's geometry, shared by everyone with the same look. */
export class HandShapes {
  private readonly made = new Map<string, THREE.BufferGeometry>();
  /** `restore` finishes a pose the way the mesh was finished (the stoop baked into elders); it gets the level's positions and normals */
  constructor(private readonly geo: THREE.BufferGeometry, private readonly L: HandLod & { normal: Float32Array }, readonly hands: readonly [HandMap | null, HandMap | null], private readonly restore: (pos: Float32Array, nrm: Float32Array) => void) {}

  /** The mesh with the left and right hands in these poses. */
  get(left: HandPose, right: HandPose): THREE.BufferGeometry {
    if (left === 'open' && right === 'open') return this.geo;
    const key = `${left}:${right}`;
    let g = this.made.get(key);
    if (g) return g;
    const pos = new Float32Array(this.L.position), nrm = new Float32Array(this.L.normal);
    [left, right].forEach((pose, s) => { const m = this.hands[s]; if (m && pose !== 'open') { poseHand(pos, m, pose); handNormals(pos, nrm, m); } });
    this.restore(pos, nrm);
    g = new THREE.BufferGeometry();
    for (const [name, a] of Object.entries(this.geo.attributes)) g.setAttribute(name, a);
    const P = (this.geo.getAttribute('position') as THREE.BufferAttribute).clone(), N = (this.geo.getAttribute('normal') as THREE.BufferAttribute).clone();
    for (const m of this.hands) if (m) for (const v of m.ids) { P.setXYZ(v, pos[v * 3], pos[v * 3 + 1], pos[v * 3 + 2]); N.setXYZ(v, nrm[v * 3], nrm[v * 3 + 1], nrm[v * 3 + 2]); }
    g.setAttribute('position', P); g.setAttribute('normal', N); g.setIndex(this.geo.index);
    g.boundingBox = this.geo.boundingBox; g.boundingSphere = this.geo.boundingSphere;
    this.made.set(key, g);
    return g;
  }
}

/** smooth normals of a bent hand from its own triangles; the ring where it meets the sleeve keeps what it had */
function handNormals(pos: Float32Array, nrm: Float32Array, m: HandMap): void {
  const acc = new Map<string, THREE.Vector3>(), key = (v: number): string => `${Math.round(pos[v * 3] * 1e5)},${Math.round(pos[v * 3 + 1] * 1e5)},${Math.round(pos[v * 3 + 2] * 1e5)}`;
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), at = (v: number, o: THREE.Vector3): THREE.Vector3 => o.set(pos[v * 3], pos[v * 3 + 1], pos[v * 3 + 2]);
  for (let t = 0; t < m.tris.length; t += 3) {
    const i = [m.ids[m.tris[t]], m.ids[m.tris[t + 1]], m.ids[m.tris[t + 2]]];
    at(i[0], a); at(i[1], b).sub(a); at(i[2], c).sub(a); b.cross(c);
    for (const v of i) { const k = key(v); (acc.get(k) ?? acc.set(k, new THREE.Vector3()).get(k)!).add(b); }
  }
  for (const v of m.ids) {
    if (pos[v * 3 + 1] > m.wrist[1] - 0.03 * m.k) continue;
    const n = acc.get(key(v)); if (!n || n.lengthSq() < 1e-16) continue;
    a.copy(n).normalize(); nrm[v * 3] = a.x; nrm[v * 3 + 1] = a.y; nrm[v * 3 + 2] = a.z;
  }
}

/** One person's hands: which pose each is in now, where a handle sits in each (in its forearm bone's space), and how large they are. */
export class Hands {
  private key = 'open:open';
  /** BODY9: the coarser levels of the same person that can close their hands too */
  readonly also: Array<{ mesh: THREE.Mesh; shapes: HandShapes }> = [];
  /** the pose of the thing in the right hand (set by whoever puts it there), and of the left hand when it helps */
  held: HandPose | null = null;
  heldOff: HandPose = 'open';
  /** where the left hand goes on the thing held: a point on it, in world terms the place a handle would sit in the left hand */
  offTarget: THREE.Object3D | null = null;
  constructor(readonly mesh: THREE.Mesh, readonly shapes: HandShapes | null, readonly holdL: THREE.Vector3, readonly holdR: THREE.Vector3, readonly scale: number) {}
  get pose(): string { return this.key; }
  set(left: HandPose, right: HandPose): void {
    const key = `${left}:${right}`;
    if (key === this.key) return;
    this.key = key;
    if (this.shapes) this.mesh.geometry = this.shapes.get(left, right);
    for (const o of this.also) o.mesh.geometry = o.shapes.get(left, right);
  }
}
/** the hands of a built person (any object with the person's group), or null for the figures without skin */
export const handsOf = (group: THREE.Object3D | undefined | null): Hands | null => (group?.userData.hands as Hands | undefined) ?? null;
