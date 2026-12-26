/**
 * RP-MOVE: hands for the Rocketbox people. Their fingers are rigid on the forearm bone (the bake merges every finger bone into it), so a
 * relaxed hand, a grip and a fist are vertex positions: the hand is bent along an arc toward the palm, once per body, and shared by every
 * person of that body. `RocketHands` looks like pedHands' `Hands`, so poses, the held bat and the left hand's reach work unchanged.
 */
import * as THREE from 'three';
import type { HandPose } from './pedHands';
import { BRICK_FIT, PISTOL_FIT, SHOTGUN_FIT, cup, fitItem, hollow, phoneShape, pinch, sideHand, thumbOn, type HoldFrame, type Shape, type SideHand } from './rocketPinch';

export type { HoldFrame } from './rocketPinch';

/** total bend (rad) from the knuckles to the fingertips; the thumb takes THUMB of it */
export const CURL = { relaxed: 0.55, grip: 2.5, fist: 3.3 } as const;
export type HandShape = 'open' | 'grip' | 'fist' | 'gun' | 'cup' | 'pinch' | 'phone';
const THUMB = 0.3, PHONE_HALF = 0.0045;
/** HANDS2: each pose has its own shape; the brick's 'block' is the wide cup */
export const shapeFor = (p: HandPose): HandShape => (p === 'block' ? 'cup' : p);

export interface HandFrame { side: 0 | 1; ids: number[]; wrist: THREE.Vector3; u: THREE.Vector3; n: THREE.Vector3; length: number; t0: number }

const P = new THREE.Vector3(), D = new THREE.Vector3(), sstep = (a: number, b: number, x: number): number => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** The hand on forearm bone(s) `bones` in a standing figure of height `height`; null when there is no hand-like cluster there. */
export function findHand(g: THREE.BufferGeometry, bones: ReadonlySet<number>, height: number, side: 0 | 1): HandFrame | null {
  const pos = g.getAttribute('position'), si = g.getAttribute('skinIndex'), sw = g.getAttribute('skinWeight');
  const arm: number[] = [];
  let low = Infinity;
  for (let i = 0; i < pos.count; i++) {
    let w = 0; for (let k = 0; k < 4; k++) if (bones.has(si.getComponent(i, k))) w += sw.getComponent(i, k);
    if (w < 0.6) continue;
    arm.push(i); low = Math.min(low, pos.getY(i));
  }
  const reach = 0.11 * height;   // wrist to fingertip
  const ids = arm.filter((i) => pos.getY(i) < low + reach);
  if (ids.length < 20) return null;
  const centre = (from: number, to: number): THREE.Vector3 => {
    const c = new THREE.Vector3(); let n = 0;
    for (const i of arm) { const y = pos.getY(i) - low; if (y >= from && y < to) { c.add(P.fromBufferAttribute(pos, i)); n++; } }
    return n ? c.divideScalar(n) : c.set(NaN, 0, 0);
  };
  const wrist = centre(reach * 0.85, reach * 1.15), tip = centre(0, reach * 0.3);
  if (!Number.isFinite(wrist.x) || !Number.isFinite(tip.x)) return null;
  const u = tip.clone().sub(wrist).normalize();
  // the palm faces the body
  const n = new THREE.Vector3(wrist.x < 0 ? 1 : -1, 0, 0);
  n.addScaledVector(u, -n.dot(u)).normalize();
  let length = 0, t0 = 0;
  for (const i of ids) { D.fromBufferAttribute(pos, i).sub(wrist); length = Math.max(length, D.dot(u)); t0 += D.dot(n); }
  return { side, ids, wrist, u, n, length, t0: t0 / ids.length };
}

/** Bends the hand `h` by `angle` radians, in place (positions and normals). */
export function curlHand(pos: THREE.BufferAttribute, nrm: THREE.BufferAttribute | null, h: HandFrame, angle: number): void {
  if (angle === 0) return;
  const s0 = h.length * 0.48, k = angle / (h.length - s0), axis = h.u.clone().cross(h.n).normalize(), q = new THREE.Quaternion();
  for (const i of h.ids) {
    D.fromBufferAttribute(pos, i).sub(h.wrist);
    const s = D.dot(h.u), t = D.dot(h.n) - h.t0;
    if (s <= s0 - 0.01) continue;
    // the thumb stands forward of the fingers (people face -z) and starts nearer the wrist: it only closes a little
    const thumb = sstep(0.02, 0.038, -D.z) * (1 - sstep(h.length * 0.66, h.length * 0.8, s));
    const kk = k * (1 - (1 - THUMB) * thumb), bend = Math.max(0, s - s0), a = kk * bend;
    if (a < 1e-4) continue;
    const r = 1 / kk - t;
    const ds = r * Math.sin(a) - bend, dt = 1 / kk - r * Math.cos(a) - t;
    P.fromBufferAttribute(pos, i).addScaledVector(h.u, ds).addScaledVector(h.n, dt);
    pos.setXYZ(i, P.x, P.y, P.z);
    if (nrm) { q.setFromAxisAngle(axis, a); P.fromBufferAttribute(nrm, i).applyQuaternion(q); nrm.setXYZ(i, P.x, P.y, P.z); }
  }
}

/** What the hands need of one body mesh: its geometry with each hand in a shape. */
export interface HandShapes { get(left: HandShape, right: HandShape): THREE.BufferGeometry; readonly size: number; dispose(): void }

/** Closed hands a version 2 file carries as vertex sets (docs/swarm/tasks/RP-CAST.md): the first `n` of `ids` are the left hand. */
export interface BakedHands {
  ids: ArrayLike<number>; n: number; fist: [Float32Array, Float32Array]; grip: [Float32Array, Float32Array]; gun?: [Float32Array, Float32Array];
  /** HANDS2: made at load (withShapes) */
  pinch?: [Float32Array, Float32Array]; cup?: [Float32Array, Float32Array]; phone?: [Float32Array, Float32Array];
}

/** Where a thing sits in each shape of each hand, forearm bone space: [left, right]; null where it could not be measured. */
export type HoldKind = 'grip' | 'gun' | 'long' | 'cup' | 'pinch' | 'phone';
/** HANDS3: for 'gun', 'long' (the shotgun's rear hand) and 'cup' (the brick), `at` is where the item's origin goes, fitted to this hand */
export type HandHolds = Record<HoldKind, [HoldFrame | null, HoldFrame | null]>;

/**
 * What the slow searches found for one hand, model space (m): the closed hand's hollow (x y z, room; all 0: none), the pistol's place, the shotgun's, how far
 * the cup opens for a brick, the brick's place. Searching takes about half a second a hand, so it is done once per body file and kept in its index row
 * (`hold`: [left, right]; tests/unit/entities/rocket-hand-fit.test.ts writes and checks them). A body without a row is searched when it loads.
 */
export type HandFit = readonly number[];

/**
 * Makes the pinch and cup of one body and measures its hold points. `g` still has the baked resting hand; `frames` are its hands (findHand);
 * `elbows` the elbow joints' places. Returns the baked sets with the two new ones, and the table.
 */
export function withShapes(g: THREE.BufferGeometry, baked: BakedHands, frames: ReadonlyArray<HandFrame | null>, elbows: readonly [THREE.Vector3, THREE.Vector3], stored?: ReadonlyArray<HandFit | null>): { baked: BakedHands; holds: HandHolds; fit: Array<HandFit | null> } {
  const fit: Array<HandFit | null> = [null, null], point = (a: HandFit, i: number): THREE.Vector3 => new THREE.Vector3(a[i], a[i + 1], a[i + 2]);
  const count = baked.ids.length, open: Shape = { pos: new Float32Array(count * 3), nrm: new Float32Array(count * 3) };
  const P = g.getAttribute('position'), N = g.getAttribute('normal'), slot = new Map<number, number>();
  for (let i = 0; i < count; i++) {
    const v = baked.ids[i]; slot.set(v, i);
    for (let c = 0; c < 3; c++) { open.pos[i * 3 + c] = P.getComponent(v, c); open.nrm[i * 3 + c] = N.getComponent(v, c); }
  }
  const tris: number[] = [], ix = g.getIndex();
  for (let t = 0; ix && t < ix.count; t += 3) { const a = slot.get(ix.getX(t)), b = slot.get(ix.getX(t + 1)), c = slot.get(ix.getX(t + 2)); if (a !== undefined && b !== undefined && c !== undefined) tris.push(a, b, c); }
  const grip: Shape = { pos: baked.grip[0], nrm: baked.grip[1] };
  // a hand with no thumb to be found keeps the grip for both new shapes
  const pinched: Shape = { pos: grip.pos.slice(), nrm: grip.nrm.slice() }, cupped: Shape = { pos: grip.pos.slice(), nrm: grip.nrm.slice() };
  const gun: Shape = { pos: (baked.gun?.[0] ?? grip.pos).slice(), nrm: (baked.gun?.[1] ?? grip.nrm).slice() };
  const phoned: Shape = { pos: grip.pos.slice(), nrm: grip.nrm.slice() };
  const holds: HandHolds = { grip: [null, null], gun: [null, null], long: [null, null], cup: [null, null], pinch: [null, null], phone: [null, null] };
  for (const side of [0, 1] as const) {
    // only the side and the palm's way are taken from it: where findHand saw no hand, the palm faces the body
    const f = frames[side] ?? { side, ids: [], wrist: new THREE.Vector3(), u: new THREE.Vector3(0, -1, 0), n: new THREE.Vector3(side ? -1 : 1, 0, 0), length: 0, t0: 0 };
    const h: SideHand | null = sideHand(open.pos, tris, side ? baked.n : 0, side ? count : baked.n, f);
    if (!h) continue;
    const frame = (p: { at: THREE.Vector3; room: number } | null): HoldFrame | null => p && { at: p.at.clone().sub(elbows[side]), along: h.u.clone(), palm: h.n.clone(), thumb: h.z.clone(), room: p.room };
    holds.pinch[side] = frame(pinch(h, open, grip, pinched));
    const kept = stored?.[side] ?? null, hole = kept ? (kept[3] > 0 ? { at: point(kept, 0), room: kept[3] } : null) : hollow(h, grip.pos);
    holds.grip[side] = frame(hole);
    // the gun hand: the baked one (index along), the pistol and the shotgun's wrist each fitted to it, the thumb laid along the far side
    const pistol = kept ? point(kept, 4) : fitItem(h, gun.pos, PISTOL_FIT).at, long = kept ? point(kept, 7) : fitItem(h, gun.pos, SHOTGUN_FIT).at;
    thumbOn(h, gun, pistol, PISTOL_FIT);
    holds.gun[side] = frame({ at: pistol, room: 0 }); holds.long[side] = frame({ at: long, room: 0 });
    // the brick: as far open as lets it lie in the hand with the least skin inside it
    let brick: { at: THREE.Vector3; score: number } | null = kept ? { at: point(kept, 11), score: 0 } : null, open2 = kept ? kept[10] : 0;
    if (!kept) for (const w of [0.1, 0.2, 0.3, 0.4, 0.5]) {
      cup(h, open, grip, cupped, w);
      const f2 = fitItem(h, cupped.pos, BRICK_FIT);
      if (!brick || f2.score > brick.score) { brick = f2; open2 = w; }
    }
    cup(h, open, grip, cupped, open2);
    thumbOn(h, cupped, brick!.at, BRICK_FIT);
    holds.cup[side] = frame({ at: brick!.at, room: 0 });
    fit[side] = kept ?? [...(hole ? [...hole.at.toArray(), hole.room] : [0, 0, 0, 0]), ...pistol.toArray(), ...long.toArray(), open2, ...brick!.at.toArray()].map((v) => Math.round(v * 1e4) / 1e4);
    holds.phone[side] = frame({ at: phoneShape(h, open, phoned), room: PHONE_HALF });
  }
  return { baked: { ...baked, gun: [gun.pos, gun.nrm], pinch: [pinched.pos, pinched.nrm], cup: [cupped.pos, cupped.nrm], phone: [phoned.pos, phoned.nrm] }, holds, fit };
}

/** The same as RocketHandShapes, from the baked sets instead of a bend made here. */
export class BakedHandShapes implements HandShapes {
  private readonly made = new Map<string, THREE.BufferGeometry>();
  constructor(readonly open: THREE.BufferGeometry, private readonly baked: BakedHands) {}
  get size(): number { return this.made.size; }
  get(left: HandShape, right: HandShape): THREE.BufferGeometry {
    if (left === 'open' && right === 'open') return this.open;
    const key = `${left}:${right}`;
    let g = this.made.get(key);
    if (g) return g;
    g = new THREE.BufferGeometry();
    // positions and normals are copied out to plain floats (the loaded ones may be interleaved); everything else is shared
    for (const [name, a] of Object.entries(this.open.attributes)) g.setAttribute(name, a);
    for (const name of ['position', 'normal']) {
      const a = this.open.getAttribute(name), out = new Float32Array(a.count * 3);
      for (let i = 0; i < a.count; i++) for (let c = 0; c < 3; c++) out[i * 3 + c] = a.getComponent(i, c);
      g.setAttribute(name, new THREE.BufferAttribute(out, 3));
    }
    g.setIndex(this.open.getIndex());
    const pos = g.getAttribute('position').array as Float32Array, nrm = g.getAttribute('normal').array as Float32Array;
    const { ids, n } = this.baked;
    [left, right].forEach((shape, side) => {
      if (shape === 'open') return;
      const [p, q] = this.baked[shape] ?? this.baked.grip;
      for (let i = side ? n : 0; i < (side ? ids.length : n); i++) for (let c = 0; c < 3; c++) { pos[ids[i] * 3 + c] = p[i * 3 + c]; nrm[ids[i] * 3 + c] = q[i * 3 + c]; }
    });
    g.boundingSphere = this.open.boundingSphere;
    this.made.set(key, g);
    return g;
  }
  dispose(): void { for (const g of this.made.values()) g.dispose(); this.made.clear(); }
}

/** The closed-hand copies of one body mesh, made on first use and shared by everybody who wears that body. */
export class RocketHandShapes implements HandShapes {
  private readonly made = new Map<string, THREE.BufferGeometry>();
  /** `open` is the mesh's own geometry, already relaxed; `hands` are its left and right hand. */
  constructor(readonly open: THREE.BufferGeometry, private readonly hands: Array<HandFrame | null>) {}
  get size(): number { return this.made.size; }
  get(left: HandShape, right: HandShape): THREE.BufferGeometry {
    if (left === 'open' && right === 'open') return this.open;
    const key = `${left}:${right}`;
    let g = this.made.get(key);
    if (g) return g;
    g = new THREE.BufferGeometry();
    for (const [name, a] of Object.entries(this.open.attributes)) g.setAttribute(name, name === 'position' || name === 'normal' ? a.clone() : a);
    g.setIndex(this.open.getIndex());
    const pos = g.getAttribute('position') as THREE.BufferAttribute, nrm = (g.getAttribute('normal') ?? null) as THREE.BufferAttribute | null;
    [left, right].forEach((shape, i) => { const h = this.hands[i]; if (h && shape !== 'open') curlHand(pos, nrm, h, CURL[shape === 'fist' ? 'fist' : 'grip'] - CURL.relaxed); });
    this.made.set(key, g);
    return g;
  }
  dispose(): void { for (const g of this.made.values()) g.dispose(); this.made.clear(); }
}

/** One person's hands: the same members pedHands' `Hands` has, so `poseHands`, `reachOff` and the combat view drive them. */
export class RocketHands {
  private key = 'open:open';
  held: HandPose | null = null;
  heldOff: HandPose = 'open';
  offTarget: THREE.Object3D | null = null;
  constructor(private readonly meshes: Array<{ mesh: THREE.Mesh; shapes: HandShapes }>, readonly holdL: THREE.Vector3, readonly holdR: THREE.Vector3, readonly scale: number, readonly holds: HandHolds | null = null) {}
  /** where a thing sits in this hand in that shape (forearm bone space) */
  frame(pose: HandPose | 'long', side: 0 | 1): HoldFrame | null { const s = pose === 'long' ? pose : shapeFor(pose); return this.holds && s !== 'open' && s !== 'fist' ? this.holds[s][side] : null; }
  get pose(): string { return this.key; }
  set(left: HandPose, right: HandPose): void {
    const key = `${left}:${right}`;
    if (key === this.key) return;
    this.key = key;
    // the hand that supports a gun closes on it with a grip, not the wide cup
    const l = left === 'cup' && right === 'gun' ? 'grip' : shapeFor(left);
    for (const m of this.meshes) m.mesh.geometry = m.shapes.get(l, shapeFor(right));
  }
}
