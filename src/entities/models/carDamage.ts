/**
 * DAMAGE: smooth, bent-metal car damage (owner, 1 Dec: "less polygon-like, make it like Vice").
 *
 * What it does. A car records its IMPACTS (a point on the body, the direction the metal was pushed, the share of its health
 * the hit took). The deformation is ONE smooth field of those impacts, a function of the vertex's car-space position only:
 *   - a soft crater (compact (1-q^2)^2 falloff) that pushes the skin along the hit direction, with a low rim bulge round it,
 *   - slow crease waves across the crater, and a buckle that lifts the upper edge of a nose or tail hit (the bonnet),
 *   - bumpers that sag and then hang from the side that was hit,
 *   - the cabin (glass box and everything above its sill), the wheel arches and the interior never move.
 * Because the field depends on position only, every mesh that carries the car (body, cargo box, bonnet, trim) moves as one
 * and a vertex shared by two triangles moves identically (no tears). Normals are the ORIGINAL normals pushed through the
 * field's Jacobian (finite differences), so shading stays as smooth as the undamaged car instead of going flat per triangle.
 * Panels get vertices to bend only once they are hit (one-off midpoint subdivision near an impact, full tier only).
 * Paint darkens round the dents through a vertex colour (no texture per car); lamps go dark and look broken; a windscreen
 * hit grows a star of crack ribbons merged into the trim mesh (no draw call). Everything is deterministic from the impact
 * list and the seed, so a re-streamed car looks the same. Driving feel is untouched: this file never reads or writes physics.
 *
 * Doors: any mesh in `model.paintMeshes` (also one under a pivot, e.g. the bonnet or a DOORS door) is deformed with the body
 * from its REST position (pivot offsets only, rotations ignored), so a door that is a paint mesh moves with the panel it sits
 * in and stays attached. A door that is not a paint mesh stays rigid.
 */
import * as THREE from 'three';
import { CAR_KINDS, type CarModel } from './carModel';

// ---------------------------------------------------------------- impacts

/** One hit, in car-local axes (x right, y up, z back: the car's nose is -z). `e` is the share of health the hit took (0..1). */
export interface DamageImpact {
  x: number; y: number; z: number;
  /** unit direction the metal was pushed (into the car) */
  dx: number; dy: number; dz: number;
  e: number;
}
export const MAX_IMPACTS = 8;
/** Hits closer than this (m) merge into one dent (a wall scrape re-touches every step). */
export const MERGE_DIST = 0.5;

export type DamageStage = 'clean' | 'scraped' | 'dented' | 'crumpled' | 'smoking' | 'burning';
/** Health lost (0..1, the vehicle's `damage`) to the visible stage. The wreck tint and bonnet lift start at 0.5 (Vehicle). */
export function damageStage(d: number): DamageStage {
  if (d < 0.03) return 'clean';
  if (d < 0.15) return 'scraped';
  if (d < 0.4) return 'dented';
  if (d < 0.75) return 'crumpled';
  if (d < 0.95) return 'smoking';
  return 'burning';
}

/** Adds a hit to the list, merging with a nearby one (energy adds, position and direction blend by energy). Returns the list. */
export function recordImpact(list: DamageImpact[], hit: DamageImpact): DamageImpact[] {
  if (!(hit.e > 0)) return list;
  let best = -1, bd = MERGE_DIST;
  for (let i = 0; i < list.length; i++) {
    const o = list[i];
    const d = Math.hypot(o.x - hit.x, o.y - hit.y, o.z - hit.z);
    if (d < bd) { bd = d; best = i; }
  }
  if (best < 0 && list.length >= MAX_IMPACTS) { // full: fold into the nearest
    bd = Infinity;
    for (let i = 0; i < list.length; i++) { const o = list[i]; const d = Math.hypot(o.x - hit.x, o.y - hit.y, o.z - hit.z); if (d < bd) { bd = d; best = i; } }
  }
  if (best < 0) { list.push({ ...hit }); return list; }
  const o = list[best];
  const t = hit.e / (o.e + hit.e);
  o.x += (hit.x - o.x) * t; o.y += (hit.y - o.y) * t; o.z += (hit.z - o.z) * t;
  let dx = o.dx + (hit.dx - o.dx) * t, dy = o.dy + (hit.dy - o.dy) * t, dz = o.dz + (hit.dz - o.dz) * t;
  const n = Math.hypot(dx, dy, dz) || 1; dx /= n; dy /= n; dz /= n;
  o.dx = dx; o.dy = dy; o.dz = dz;
  o.e = Math.min(1, o.e + hit.e);
  return list;
}

// ---------------------------------------------------------------- the field

export interface GlassBox { x0: number; x1: number; y0: number; y1: number; z0: number; z1: number }
export interface DamageDims {
  length: number; width: number; height: number;
  /** the greenhouse (glass bounding box, car space): never crushed */
  glass: GlassBox | null;
  wheels: { x: number; z: number; r: number }[];
  seed: number;
}

interface Prepared {
  c: DamageImpact;
  R: number; // support radius (m)
  D: number; // depth at the centre (m)
  phase: number;
  ax: number; az: number; // crease axis (horizontal, across the push)
  ramp: number; // crease strength 0..1
  frontBack: boolean;
  /** which end this hit is at: -1 nose, +1 tail, 0 flank */
  end: number;
}
export interface Field {
  dims: DamageDims;
  imp: Prepared[];
  maxDisp: number;
  /** bumper sag (m) at each end and the side (+1 right / -1 left) it hangs from */
  sag: { front: number; rear: number; sideF: number; sideR: number };
  yBumper: number;
  /** per-end energy sum */
  endE: { front: number; rear: number };
  any: boolean;
}

const sstep = (a: number, b: number, x: number): number => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
function hashf(n: number): number { let h = Math.imul(n | 0, 2654435761) ^ 0x9e3779b9; h = Math.imul(h ^ (h >>> 15), 2246822519); h ^= h >>> 13; return (h >>> 0) / 4294967296; }

/** Depth of a crater (m) from the health a hit took: a scrape is a few cm, a full hit about a tenth of the car's length. */
export function depthOf(e: number, length: number): number {
  return Math.min(0.075 * length + 0.05, 0.025 + 1.15 * e);
}

export function makeField(impacts: readonly DamageImpact[], dims: DamageDims): Field {
  const L = dims.length;
  const imp: Prepared[] = impacts.map((c, i) => {
    const R = Math.min(1.3, 0.55 + 1.0 * c.e) * Math.min(1.15, Math.max(0.85, dims.width / 1.95));
    const hz = Math.abs(c.dz) > 0.6 && Math.abs(c.dy) < 0.5;
    const hl = Math.hypot(c.dx, c.dz) || 1;
    return {
      c, R, D: depthOf(c.e, L),
      phase: hashf(dims.seed + i * 977) * 6.283,
      ax: -c.dz / hl, az: c.dx / hl,
      ramp: sstep(0.1, 0.4, c.e),
      frontBack: hz,
      end: hz ? (c.dz > 0 ? -1 : 1) : 0, // pushed backwards (+z) = hit on the nose
    };
  });
  let ef = 0, er = 0, sf = 0, sr = 0, bf = 0, br = 0;
  for (const p of imp) {
    if (p.end === -1) { ef += p.c.e; if (p.c.e > bf) { bf = p.c.e; sf = p.c.x >= 0 ? 1 : -1; } }
    else if (p.end === 1) { er += p.c.e; if (p.c.e > br) { br = p.c.e; sr = p.c.x >= 0 ? 1 : -1; } }
  }
  return {
    dims, imp,
    maxDisp: Math.max(0.2, 0.1 * L),
    sag: { front: 0.24 * sstep(0.2, 0.7, ef), rear: 0.24 * sstep(0.2, 0.7, er), sideF: sf || 1, sideR: sr || 1 },
    yBumper: Math.min(0.9, Math.max(0.5, 0.4 * dims.height)),
    endE: { front: ef, rear: er },
    any: imp.length > 0,
  };
}

/** Protection mask 0..1: 0 inside the cabin and on the wheels, easing to 1 away from them. */
function maskAt(f: Field, x: number, y: number, z: number, kind: number): number {
  const d = f.dims;
  if (kind === CAR_KINDS.cabin) return 0;
  let m = 1;
  const g = d.glass;
  if (g) {
    const ox = Math.max(g.x0 - x, 0, x - g.x1);
    const oy = Math.max(g.y0 - 0.2 - y, 0); // the glass hangs below its box edge at the A pillar: keep the skin there still or the dark glass pokes out as a black wedge
    const oz = Math.max(g.z0 - 0.03 - z, 0, z - g.z1 - 0.03);
    m *= sstep(0, 0.3, Math.hypot(ox, oy, oz));
  }
  for (const w of d.wheels) {
    if (x * w.x <= 0 || Math.abs(x) < Math.abs(w.x) - 0.5) continue;
    const dd = Math.hypot(y - w.r, z - w.z);
    m *= sstep(w.r * 1.02, w.r * 1.55, dd);
  }
  return m;
}

/** Displacement (m) of the car-space point (x, y, z) of a mesh tagged `kind`; writes into `out` (3). Pure and continuous in (x, y, z). */
export function displaceAt(f: Field, x: number, y: number, z: number, kind: number, out: Float64Array | number[]): void {
  let ox = 0, oy = 0, oz = 0;
  for (const p of f.imp) {
    const c = p.c;
    const px = x - c.x, py = (y - c.y) / 0.85, pz = z - c.z;
    const q2 = (px * px + py * py + pz * pz) / (p.R * p.R);
    if (q2 >= 1) continue;
    const u = 1 - q2, w = u * u;
    const q = Math.sqrt(q2);
    let amp = w - 0.12 * Math.sin(Math.PI * q) * q * (1 - q);
    if (p.ramp > 0) amp += 0.11 * p.ramp * w * Math.sin(11 * (px * p.ax + pz * p.az) + 4.5 * py + p.phase);
    const a = p.D * amp;
    ox += c.dx * a; oy += c.dy * a; oz += c.dz * a;
    // metal bunches towards the centre of a heavy hit
    const pinch = 0.18 * w * Math.min(1, p.D / 0.3);
    ox -= px * pinch; oz -= pz * pinch;
    // a nose or tail hit buckles the upper edge up (the bonnet and boot lid rise)
    if (p.frontBack) oy += p.D * 0.3 * w * w * sstep(c.y - 0.05, c.y + 0.45, y);
  }
  // bumpers sag, then hang from the side that was hit
  const d = f.dims, half = d.length / 2;
  if (f.sag.front > 0 || f.sag.rear > 0) {
    const my = 1 - sstep(f.yBumper - 0.1, f.yBumper + 0.15, y);
    if (f.sag.front > 0) {
      const mz = sstep(0.45, 0.2, z + half); // 0 inside, 1 at the very nose
      const s = my * mz * f.sag.front;
      if (s > 0) { oy -= s * (0.5 + 0.5 * Math.tanh(f.sag.sideF * x / 0.5)); oz -= s * 0.25; }
    }
    if (f.sag.rear > 0) {
      const mz = sstep(0.45, 0.2, half - z);
      const s = my * mz * f.sag.rear;
      if (s > 0) { oy -= s * (0.5 + 0.5 * Math.tanh(f.sag.sideR * x / 0.5)); oz += s * 0.25; }
    }
  }
  const m = maskAt(f, x, y, z, kind);
  if (m <= 0) { out[0] = 0; out[1] = 0; out[2] = 0; return; }
  ox *= m; oy *= m; oz *= m;
  // soft cap on the total movement
  const mag = Math.hypot(ox, oy, oz);
  if (mag > 1e-9) {
    const cap = f.maxDisp, k = cap * Math.tanh(mag / cap) / mag;
    ox *= k; oy *= k; oz *= k;
  }
  // a flank dent eases off towards the unmoving cabin wall. It is a uniform SCALE of the inward travel, not a stop: a hard stop put the
  // paint, door seams and sills on one plane (z-fighting: hard black torn patches on the door), and a stop measured from each vertex's
  // own x moved the trim further than the skin it sits on. A scale keeps the order and the gaps between the layers of the skin.
  if (d.glass && ox !== 0 && kind !== CAR_KINDS.cabin) {
    const gx = Math.max(Math.abs(d.glass.x0), Math.abs(d.glass.x1)) * 0.97;
    const sgn = x > 0 ? 1 : -1;
    if (-sgn * ox > 0) ox *= 1 - 0.7 * sstep(0.28, 0.45, y) * sstep(gx - 0.05, gx + 0.05, Math.abs(x));
  }
  // nothing is pushed through the road
  if (y + oy < Math.min(y, 0.08)) oy = Math.min(y, 0.08) - y;
  out[0] = ox; out[1] = oy; out[2] = oz;
}

/** 0..1 scuffing (paint darkening) at a point: wider than the crater, softer. */
export function scuffAt(f: Field, x: number, y: number, z: number): number {
  let s = 0;
  for (const p of f.imp) {
    const c = p.c;
    const px = x - c.x, py = (y - c.y) / 0.85, pz = z - c.z;
    const R = p.R * 1.3;
    const q2 = (px * px + py * py + pz * pz) / (R * R);
    if (q2 >= 1) continue;
    const u = 1 - q2;
    s += u * u * Math.min(1, 0.4 + 3 * p.c.e);
  }
  return Math.min(1, s);
}

// ---------------------------------------------------------------- mesh work

/** Triangle soup with every attribute interleaved into one stride, so a midpoint is an average of two rows. */
interface Soup { names: string[]; sizes: number[]; stride: number; data: Float32Array; normalAt: number; kindAt: number }

function toSoup(g: THREE.BufferGeometry, wantColor: boolean): Soup {
  const src = g.index ? g.toNonIndexed() : g;
  const names: string[] = [], sizes: number[] = [];
  for (const n of ['position', 'normal', 'uv', 'uv1', 'color', 'carKind']) {
    const a = src.getAttribute(n);
    if (a) { names.push(n); sizes.push(a.itemSize); }
  }
  if (wantColor && !names.includes('color')) { names.push('color'); sizes.push(3); }
  const stride = sizes.reduce((s, v) => s + v, 0);
  const count = src.getAttribute('position').count;
  const data = new Float32Array(count * stride);
  let off = 0;
  for (let k = 0; k < names.length; k++) {
    const a = src.getAttribute(names[k]), size = sizes[k];
    // plain float attributes (every car's) are read straight from their array: this runs inside a crash's frame
    const raw = a && !(a as unknown as THREE.InterleavedBufferAttribute).isInterleavedBufferAttribute && !a.normalized && a.array instanceof Float32Array ? a.array : null;
    for (let i = 0; i < count; i++) {
      for (let c = 0; c < size; c++) data[i * stride + off + c] = raw ? raw[i * size + c] : a ? a.getComponent(i, c) : 1;
    }
    off += sizes[k];
  }
  if (src !== g) src.dispose();
  const at = (n: string): number => { let o = 0; for (let k = 0; k < names.length; k++) { if (names[k] === n) return o; o += sizes[k]; } return -1; };
  return { names, sizes, stride, data, normalAt: at('normal'), kindAt: at('carKind') };
}

// The loops of `fromSoupSteps`, as plain functions (see `deformer` for why).
function copyRows(arr: Float32Array, d: Float32Array, st: number, off: number, size: number, i0: number, i1: number): void {
  for (let i = i0; i < i1; i++) for (let c = 0; c < size; c++) arr[i * size + c] = d[i * st + off + c];
}
function boxRange(pos: Float32Array, j0: number, j1: number, bb: Float64Array): void {
  let x0 = bb[0], y0 = bb[1], z0 = bb[2], x1 = bb[3], y1 = bb[4], z1 = bb[5];
  for (let i = j0; i < j1; i += 3) {
    const x = pos[i], y = pos[i + 1], z = pos[i + 2];
    x0 = Math.min(x0, x); y0 = Math.min(y0, y); z0 = Math.min(z0, z); x1 = Math.max(x1, x); y1 = Math.max(y1, y); z1 = Math.max(z1, z);
  }
  bb[0] = x0; bb[1] = y0; bb[2] = z0; bb[3] = x1; bb[4] = y1; bb[5] = z1;
}
function farRange(pos: Float32Array, j0: number, j1: number, cx: number, cy: number, cz: number, far: number): number {
  for (let i = j0; i < j1; i += 3) {
    const dx = cx - pos[i], dy = cy - pos[i + 1], dz = cz - pos[i + 2];
    far = Math.max(far, dx * dx + dy * dy + dz * dz);
  }
  return far;
}
function scuffRows(scuff: Float32Array, data: Float32Array, stride: number, ca: number, off: readonly number[], f: Field, i0: number, i1: number): void {
  for (let i = i0; i < i1; i++) {
    const b = i * stride;
    scuff[i] = scuffAt(f, data[b] + off[0], data[b + 1] + off[1], data[b + 2] + off[2]);
    data[b + ca] = data[b + ca + 1] = data[b + ca + 2] = 1;
  }
}
function fromSoup(s: Soup): THREE.BufferGeometry { return runAll(fromSoupSteps(s)); }
function* fromSoupSteps(s: Soup): Generator<void, THREE.BufferGeometry> {
  const g = new THREE.BufferGeometry();
  const count = s.data.length / s.stride;
  let off = 0;
  for (let k = 0; k < s.names.length; k++) {
    const size = s.sizes[k], st = s.stride, d = s.data, arr = new Float32Array(count * size);
    for (let i0 = 0; i0 < count; i0 += PAUSE_COPY) {
      if (i0 > 0) yield;
      const i1 = Math.min(count, i0 + PAUSE_COPY);
      copyRows(arr, d, st, off, size, i0, i1);
    }
    g.setAttribute(s.names[k], new THREE.BufferAttribute(arr, size));
    off += s.sizes[k];
    yield;
  }
  yield;
  // The box and the sphere as three.js works them out (`computeBoundingBox`, `computeBoundingSphere`: the box, its centre, the
  // farthest corner), in one pass each with pause points; three.js walks the positions three times in one go.
  const pos = g.getAttribute('position').array as Float32Array, n3 = count * 3;
  const bb = new Float64Array([Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity]);
  for (let j0 = 0; j0 < n3; j0 += PAUSE_COPY * 3) {
    if (j0 > 0) yield;
    const j1 = Math.min(n3, j0 + PAUSE_COPY * 3);
    boxRange(pos, j0, j1, bb);
  }
  const x0 = bb[0], y0 = bb[1], z0 = bb[2], x1 = bb[3], y1 = bb[4], z1 = bb[5];
  if (count === 0 || !Number.isFinite(x0 + y0 + z0 + x1 + y1 + z1)) { g.computeBoundingBox(); g.computeBoundingSphere(); return g; } // empty or broken: three.js' own handling
  g.boundingBox = new THREE.Box3(new THREE.Vector3(x0, y0, z0), new THREE.Vector3(x1, y1, z1));
  yield;
  const cx = (x0 + x1) * 0.5, cy = (y0 + y1) * 0.5, cz = (z0 + z1) * 0.5;
  let far = 0;
  for (let j0 = 0; j0 < n3; j0 += PAUSE_COPY * 3) {
    if (j0 > 0) yield;
    const j1 = Math.min(n3, j0 + PAUSE_COPY * 3);
    far = farRange(pos, j0, j1, cx, cy, cz, far);
  }
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(cx, cy, cz), Math.sqrt(far));
  return g;
}

// ---------------------------------------------------------------- scratch buffers and pause points (STOPS4)

/** Corners bent and source triangles split between two pause points of a rebuild done in slices (`CarDamage.step`). */
const PAUSE_VERTS = 384, PAUSE_TRIS = 512, PAUSE_COPY = 8192;

/**
 * Work buffers of one rebuild, kept from one rebuild to the next (a rebuild used to allocate about 4 MB of tables and throw
 * them away). One rebuild holds the scratch from start to end; a second rebuild at the same time (a test, a repair while
 * another car's job is paused) gets its own.
 */
class Scratch {
  private _out = new Float32Array(0);
  private _slot = new Int32Array(0);
  private _px = new Int32Array(0);
  private _memo = new Float64Array(0);
  private _rows: Float64Array[] = [];
  /** the split's output; contents are whatever was left: the caller writes before it reads */
  out(n: number): Float32Array { if (this._out.length < n) this._out = new Float32Array(Math.ceil(n * 1.25)); return this._out; }
  /** the corner table, zeroed over its first `n` */
  slot(n: number): Int32Array { if (this._slot.length < n) this._slot = new Int32Array(n); else this._slot.fill(0, 0, n); return this._slot; }
  px(n: number): Int32Array { if (this._px.length < n) this._px = new Int32Array(Math.ceil(n * 1.25)); return this._px; }
  memo(n: number): Float64Array { if (this._memo.length < n) this._memo = new Float64Array(Math.ceil(n * 1.25)); return this._memo; }
  rows(stride: number, count: number): Float64Array[] {
    if (this._rows.length < count || (this._rows[0]?.length ?? 0) !== stride) { this._rows = []; for (let i = 0; i < count; i++) this._rows.push(new Float64Array(stride)); }
    return this._rows;
  }
}
let spareScratch: Scratch | null = null;
function takeScratch(): Scratch { const s = spareScratch ?? new Scratch(); spareScratch = null; return s; }
function giveScratch(s: Scratch): void { spareScratch = s; }
function runAll<T>(g: Generator<void, T>): T { let r = g.next(); while (!r.done) r = g.next(); return r.value; }

/**
 * The undamaged soup of a geometry, kept for the next hit on a car of that type (every rebuild starts from the undamaged car,
 * and geometries are shared per type). A few entries, oldest out; an entry is dropped when its geometry's positions changed.
 * The soup handed out is shared: read it, never write it.
 */
const BASE_SOUPS = 10;
const baseSoups = new Map<THREE.BufferGeometry, { plain: Soup | null; color: Soup | null; pos: unknown; version: number }>();
function baseSoup(g: THREE.BufferGeometry, wantColor: boolean): Soup {
  const pos = g.getAttribute('position') as THREE.BufferAttribute;
  let e = baseSoups.get(g);
  if (e && (e.pos !== pos.array || e.version !== pos.version)) { baseSoups.delete(g); e = undefined; }
  if (!e) {
    e = { plain: null, color: null, pos: pos.array, version: pos.version };
    if (baseSoups.size >= BASE_SOUPS) baseSoups.delete(baseSoups.keys().next().value as THREE.BufferGeometry);
  } else baseSoups.delete(g); // put back last: the newest
  baseSoups.set(g, e);
  if (wantColor) return (e.color ??= toSoup(g, true));
  return (e.plain ??= toSoup(g, false));
}

/** Splits triangles near an impact (midpoints, up to `maxLevel` times) until their longest edge is at most `maxEdge`. Returns the soup and the triangles added. */
export function subdivideNear(s: Soup, off: readonly number[], f: Field, maxEdge: number, maxLevel: number, budget: number): { soup: Soup; added: number } {
  return runAll(subdivideNearSteps(s, off, f, maxEdge, maxLevel, budget, takeScratch(), true));
}
/** `subdivideNear` with pause points (every `PAUSE_TRIS` triangles of the source). `s` is only read. */
function* subdivideNearSteps(s: Soup, off: readonly number[], f: Field, maxEdge: number, maxLevel: number, budget: number, sc: Scratch, giveBack = false): Generator<void, { soup: Soup; added: number }> {
  const st = s.stride, d = s.data, tri0 = d.length / (st * 3);
  // a split adds three triangles and never goes past the budget, so the size of the result is bounded: one buffer, no growing lists
  const out = sc.out((tri0 + Math.max(0, budget)) * 3 * st);
  let at = 0, added = 0;
  const reachOf = (x: number, y: number, z: number): number => {
    let best = Infinity;
    for (const p of f.imp) {
      const dx = x - p.c.x, dy = (y - p.c.y) / 0.85, dz = z - p.c.z;
      best = Math.min(best, Math.sqrt(dx * dx + dy * dy + dz * dz) - p.R);
    }
    return best;
  };
  const len = (x: number, y: number, z: number): number => Math.sqrt(x * x + y * y + z * z);
  // Midpoints are worked in doubles (as they always were) in rows that are reused: three for the triangle being split and three
  // for each level of the split. A level's rows are free again once its four children are written out.
  const rows = sc.rows(st, (maxLevel + 1) * 3 + 3);
  const mid = (a: ArrayLike<number>, b: ArrayLike<number>, m: Float64Array): Float64Array => {
    for (let i = 0; i < st; i++) m[i] = (a[i] + b[i]) * 0.5;
    if (s.normalAt >= 0) { const n = len(m[s.normalAt], m[s.normalAt + 1], m[s.normalAt + 2]) || 1; m[s.normalAt] /= n; m[s.normalAt + 1] /= n; m[s.normalAt + 2] /= n; }
    if (s.kindAt >= 0) m[s.kindAt] = a[s.kindAt];
    return m;
  };
  const splits = (a: ArrayLike<number>, i: number, b: ArrayLike<number>, j: number, c: ArrayLike<number>, k: number): boolean => {
    const longest = Math.max(len(a[i] - b[j], a[i + 1] - b[j + 1], a[i + 2] - b[j + 2]), len(b[j] - c[k], b[j + 1] - c[k + 1], b[j + 2] - c[k + 2]), len(c[k] - a[i], c[k + 1] - a[i + 1], c[k + 2] - a[i + 2]));
    if (!(longest > maxEdge) || added + 3 > budget) return false;
    return reachOf((a[i] + b[j] + c[k]) / 3 + off[0], (a[i + 1] + b[j + 1] + c[k + 1]) / 3 + off[1], (a[i + 2] + b[j + 2] + c[k + 2]) / 3 + off[2]) < longest * 0.6;
  };
  const rec = (a: ArrayLike<number>, b: ArrayLike<number>, c: ArrayLike<number>, lvl: number): void => {
    if (lvl < maxLevel && splits(a, 0, b, 0, c, 0)) {
      const ab = mid(a, b, rows[lvl * 3 + 3]), bc = mid(b, c, rows[lvl * 3 + 4]), ca = mid(c, a, rows[lvl * 3 + 5]);
      added += 3;
      rec(a, ab, ca, lvl + 1); rec(ab, b, bc, lvl + 1); rec(ca, bc, c, lvl + 1); rec(ab, bc, ca, lvl + 1);
      return;
    }
    for (let i = 0; i < st; i++) { out[at + i] = a[i]; out[at + st + i] = b[i]; out[at + 2 * st + i] = c[i]; }
    at += 3 * st;
  };
  const ra = rows[0], rb = rows[1], rc = rows[2];
  // a plain function for the loop (see `deformer`)
  const run = (t0: number, t1: number): void => {
  for (let t = t0; t < t1; t++) {
    const i = t * 3 * st;
    // most of a car is nowhere near the hit: those triangles are copied as they are
    if (maxLevel > 0 && !(s.kindAt >= 0 && Math.round(d[i + s.kindAt]) === CAR_KINDS.cabin) && splits(d, i, d, i + st, d, i + 2 * st)) {
      for (let k = 0; k < st; k++) { ra[k] = d[i + k]; rb[k] = d[i + st + k]; rc[k] = d[i + 2 * st + k]; }
      rec(ra, rb, rc, 0);
      continue;
    }
    for (let k = 0; k < 3 * st; k++) out[at + k] = d[i + k];
    at += 3 * st;
  }
  };
  for (let t0 = 0; t0 < tri0; t0 += PAUSE_TRIS) { if (t0 > 0) yield; run(t0, Math.min(tri0, t0 + PAUSE_TRIS)); }
  // inside a rebuild the result stays in the scratch (bent in place, then copied out attribute by attribute): no 2 MB copy a part
  const res = { soup: { ...s, data: giveBack ? out.slice(0, at) : out.subarray(0, at) }, added };
  if (giveBack) giveScratch(sc);
  return res;
}

/** Moves every vertex of the soup by the field and rebuilds its normals from the field's Jacobian. `off` is the mesh's rest offset into car space. */
/** `deep`: trim meshes (door seams, sills) sit just under the skin; a coarse skin triangle chords across a crater, so the trim is sunk `deep` times as far or it pokes through as a black wedge. */
export function deformSoup(s: Soup, off: readonly number[], f: Field, deep = 1): void {
  const sc = takeScratch();
  runAll(deformSoupSteps(s, off, f, deep, sc));
  giveScratch(sc);
}
/** `deformSoup` with pause points (every `PAUSE_VERTS` corners). */
function* deformSoupSteps(s: Soup, off: readonly number[], f: Field, deep: number, sc: Scratch): Generator<void, void> {
  const run = deformer(s, off, f, deep, sc), n = s.data.length / s.stride;
  for (let i0 = 0; i0 < n; i0 += PAUSE_VERTS) { if (i0 > 0) yield; run(i0, Math.min(n, i0 + PAUSE_VERTS)); }
}
/** The bend of corners `i0` to `i1` of the soup, to be called in order over the whole soup. A plain function on purpose: the long loop of a generator is not compiled by the fast compiler until it has been called many times. */
function deformer(s: Soup, off: readonly number[], f: Field, deep: number, sc: Scratch): (i0: number, i1: number) => void {
  const st = s.stride, n = s.data.length / st, d = s.data;
  const D0 = new Float64Array(3), Dx = new Float64Array(3), Dy = new Float64Array(3), Dz = new Float64Array(3);
  const H = 0.03, half = f.dims.length / 2;
  // The same corner is shared by several triangles, and its displacement and normal matrix depend on its place and kind only:
  // `slot` is an open-addressed table of the corners done so far, `memo` holds 13 numbers for each (has a matrix, 3 of displacement, 9 of matrix).
  let bits = 4; while ((1 << bits) < n * 2) bits++;
  // The tables are the scratch's, reused from one rebuild to the next: `slot` is cleared here, a `memo` row when it is taken.
  const mask = (1 << bits) - 1, slot = sc.slot(1 << bits);
  const raw = new Int32Array(d.buffer, d.byteOffset, d.length);
  const px = sc.px(n * 4), memo = sc.memo(n * 13);
  let seen = 0;
  return (i0: number, i1: number): void => {
  for (let i = i0; i < i1; i++) {
    const b = i * st;
    const x = d[b] + off[0], y = d[b + 1] + off[1], z = d[b + 2] + off[2];
    const near = nearField(f, x, y, z);
    // outside every crater (nearField reaches 10 cm past it) and off the sagging bumpers nothing moves and no normal turns
    if (!near && !(f.sag.front > 0 && z + half < 0.46) && !(f.sag.rear > 0 && half - z < 0.46)) continue;
    const kind = s.kindAt >= 0 ? Math.round(d[b + s.kindAt]) : -1;
    const ix = raw[b], iy = raw[b + 1], iz = raw[b + 2];
    let h = (Math.imul(ix, 73856093) ^ Math.imul(iy, 19349663) ^ Math.imul(iz, 83492791) ^ kind);
    h = (h ^ (h >>> 15)) & mask;
    let e = -1;
    while (slot[h] !== 0) {
      const q = slot[h] - 1;
      if (px[q * 4] === ix && px[q * 4 + 1] === iy && px[q * 4 + 2] === iz && px[q * 4 + 3] === kind) { e = q; break; }
      h = (h + 1) & mask;
    }
    if (e < 0) {
      e = seen++; slot[h] = e + 1;
      px[e * 4] = ix; px[e * 4 + 1] = iy; px[e * 4 + 2] = iz; px[e * 4 + 3] = kind;
      const m = e * 13;
      memo[m] = 0;
      displaceAt(f, x, y, z, kind, D0);
      memo[m + 1] = D0[0]; memo[m + 2] = D0[1]; memo[m + 3] = D0[2];
      if (s.normalAt >= 0 && (near || D0[0] !== 0 || D0[1] !== 0 || D0[2] !== 0)) {
        displaceAt(f, x + H, y, z, kind, Dx); displaceAt(f, x, y + H, z, kind, Dy); displaceAt(f, x, y, z + H, kind, Dz);
        // M = I + J, J[r][c] = d disp_r / d x_c ; n' = normalize(cofactor(M) n)
        const m00 = 1 + (Dx[0] - D0[0]) / H, m01 = (Dy[0] - D0[0]) / H, m02 = (Dz[0] - D0[0]) / H;
        const m10 = (Dx[1] - D0[1]) / H, m11 = 1 + (Dy[1] - D0[1]) / H, m12 = (Dz[1] - D0[1]) / H;
        const m20 = (Dx[2] - D0[2]) / H, m21 = (Dy[2] - D0[2]) / H, m22 = 1 + (Dz[2] - D0[2]) / H;
        memo[m] = 1;
        memo[m + 4] = m11 * m22 - m12 * m21; memo[m + 5] = m12 * m20 - m10 * m22; memo[m + 6] = m10 * m21 - m11 * m20;
        memo[m + 7] = m02 * m21 - m01 * m22; memo[m + 8] = m00 * m22 - m02 * m20; memo[m + 9] = m01 * m20 - m00 * m21;
        memo[m + 10] = m01 * m12 - m02 * m11; memo[m + 11] = m02 * m10 - m00 * m12; memo[m + 12] = m00 * m11 - m01 * m10;
      }
    }
    const m = e * 13;
    if (memo[m] === 1) {
      const nx = d[b + s.normalAt], ny = d[b + s.normalAt + 1], nz = d[b + s.normalAt + 2];
      let ax = memo[m + 4] * nx + memo[m + 5] * ny + memo[m + 6] * nz, ay = memo[m + 7] * nx + memo[m + 8] * ny + memo[m + 9] * nz, az = memo[m + 10] * nx + memo[m + 11] * ny + memo[m + 12] * nz;
      const l = Math.hypot(ax, ay, az);
      if (l > 1e-9 && Number.isFinite(l)) {
        ax /= l; ay /= l; az /= l;
        // never let the shading normal tip further than ~70 degrees from the original (keeps a fold from going black)
        if (ax * nx + ay * ny + az * nz > 0.34) {
          // ease half way back to the clean normal: a steep crease must not mirror the dark ground (it went flat black)
          ax = 0.6 * ax + 0.4 * nx; ay = 0.6 * ay + 0.4 * ny; az = 0.6 * az + 0.4 * nz;
          const l2 = Math.hypot(ax, ay, az) || 1;
          d[b + s.normalAt] = ax / l2; d[b + s.normalAt + 1] = ay / l2; d[b + s.normalAt + 2] = az / l2;
        }
      }
    }
    const k = deep !== 1 && kind === CAR_KINDS.trim ? deep : 1;
    d[b] += memo[m + 1] * k; d[b + 1] += memo[m + 2] * k; d[b + 2] += memo[m + 3] * k;
  }
  };
}
function nearField(f: Field, x: number, y: number, z: number): boolean {
  for (const p of f.imp) { const dx = x - p.c.x, dy = (y - p.c.y) / 0.85, dz = z - p.c.z; if (dx * dx + dy * dy + dz * dz < (p.R + 0.1) * (p.R + 0.1)) return true; }
  return false;
}

/** Star of thin crack ribbons on the glass triangle nearest `target` that faces `facing`; appended to a soup as trim. Returns the triangles added. */
export function crackRibbons(glass: THREE.BufferGeometry, goff: readonly number[], target: [number, number, number], facing: [number, number, number], size: number, seed: number, outSoup: number[], stride: number, layout: { colorAt: number; normalAt: number; kindAt: number; names: string[]; sizes: number[] }): number {
  const pos = glass.getAttribute('position');
  const nT = pos.count / 3;
  let best = -1, bd = Infinity;
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), nrm = new THREE.Vector3(), cen = new THREE.Vector3();
  let bn: THREE.Vector3 | null = null, bc: THREE.Vector3 | null = null;
  const ca = new THREE.Vector3(), gv = new THREE.Vector3(goff[0], goff[1], goff[2]), bnV = new THREE.Vector3(), bcV = new THREE.Vector3();
  for (let t = 0; t < nT; t++) {
    a.fromBufferAttribute(pos, t * 3); b.fromBufferAttribute(pos, t * 3 + 1); c.fromBufferAttribute(pos, t * 3 + 2);
    nrm.copy(b).sub(a).cross(ca.copy(c).sub(a)); if (nrm.lengthSq() < 1e-12) continue; nrm.normalize();
    if (nrm.x * facing[0] + nrm.y * facing[1] + nrm.z * facing[2] < 0.25) continue;
    cen.copy(a).add(b).add(c).multiplyScalar(1 / 3).add(gv);
    const d = Math.hypot(cen.x - target[0], (cen.y - target[1]) * 0.6, cen.z - target[2]);
    if (d < bd) { bd = d; best = t; bn = bnV.copy(nrm); bc = bcV.copy(cen); }
  }
  if (best < 0 || !bn || !bc) return 0;
  // plane basis
  const up = Math.abs(bn.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
  const e1 = up.clone().cross(bn).normalize(), e2 = bn.clone().cross(e1).normalize();
  let tris = 0;
  const push = (p: THREE.Vector3): void => {
    const row = new Array<number>(stride).fill(0);
    let o = 0;
    for (let k = 0; k < layout.names.length; k++) {
      const nm = layout.names[k];
      if (nm === 'position') { row[o] = p.x - goff[0]; row[o + 1] = p.y - goff[1]; row[o + 2] = p.z - goff[2]; }
      else if (nm === 'normal') { row[o] = bn!.x; row[o + 1] = bn!.y; row[o + 2] = bn!.z; }
      else if (nm === 'color') { row[o] = 0.88; row[o + 1] = 0.92; row[o + 2] = 0.95; }
      o += layout.sizes[k];
    }
    outSoup.push(...row);
  };
  const lift = bn.clone().multiplyScalar(0.012);
  const rays = 7 + Math.floor(hashf(seed) * 3);
  const w0 = 0.0065;
  for (let r = 0; r < rays; r++) {
    const ang = (r / rays) * 6.283 + (hashf(seed + r * 31) - 0.5) * 0.5;
    const len = size * (0.55 + 0.6 * hashf(seed + r * 57));
    let px = 0, py = 0;
    const segs = 3;
    for (let sg = 0; sg < segs; sg++) {
      const a0 = ang + (hashf(seed + r * 13 + sg * 7) - 0.5) * 0.45 * sg;
      const l = len / segs;
      const nx = px + Math.cos(a0) * l, ny = py + Math.sin(a0) * l;
      const wd = w0 * (1 - sg * 0.25);
      const dxn = -Math.sin(a0) * wd, dyn = Math.cos(a0) * wd;
      const P = (u: number, v: number): THREE.Vector3 => bc!.clone().addScaledVector(e1, u).addScaledVector(e2, v).add(lift);
      const p0 = P(px + dxn, py + dyn), p1 = P(px - dxn, py - dyn), p2 = P(nx - dxn * 0.8, ny - dyn * 0.8), p3 = P(nx + dxn * 0.8, ny + dyn * 0.8);
      // both faces (the ribbon is seen from outside, but a flipped basis must not hide it)
      push(p0); push(p1); push(p2); push(p0); push(p2); push(p3);
      tris += 2;
      px = nx; py = ny;
    }
  }
  return tris;
}

// ---------------------------------------------------------------- the rig on one car

export type DamageLevel = 'full' | 'lite' | 'far';
/** Triangle caps (extra triangles one damaged car may add over its undamaged count), per level. The lite (phone and low) path adds none except cracks (none). */
export const DAMAGE_TRI_CAP: Record<DamageLevel, number> = { full: 5200, lite: 0, far: 0 };
/** Longest edge (m) a panel triangle may keep near a dent on the full path. */
export const DAMAGE_MAX_EDGE = 0.15;

interface Part { mesh: THREE.Mesh; orig: THREE.BufferGeometry; off: number[]; paint: boolean; scuffBase: Float32Array | null; own: boolean }

function restOffset(mesh: THREE.Object3D, root: THREE.Object3D): number[] {
  const o = [0, 0, 0];
  for (let n: THREE.Object3D | null = mesh; n && n !== root; n = n.parent) { o[0] += n.position.x; o[1] += n.position.y; o[2] += n.position.z; }
  return o;
}

interface Built { geoms: THREE.BufferGeometry[]; scuffs: (Float32Array | null)[]; extra: number; head: boolean; tail: boolean }
/** Work (ms) one step gives the rebuild of a dented car; the dent shows when the whole car is done. */
export const DENT_SLICE_MS = 3;
/** Calls from waiting cars after which they do the work of a car that is no longer stepped. */
const DENT_STARVE = 30;
/** Cars with a rebuild waiting or under way, in the order they asked; only the first is worked. */
const dentQueue: CarDamage[] = [];
let dentStarve = 0;
/** Finishes every rebuild now (tests, picture scripts). */
export function flushDents(): void { while (dentQueue.length > 0) dentQueue[0].pump(Infinity); }
const sigOf = (impacts: readonly DamageImpact[]): string => impacts.map((i) => `${i.x.toFixed(2)},${i.y.toFixed(2)},${i.z.toFixed(2)},${i.dx.toFixed(2)},${i.dz.toFixed(2)},${i.e.toFixed(3)}`).join('|');

export class CarDamage {
  private parts: Part[] = [];
  private glass: THREE.Mesh | null = null;
  private trim: Part | null = null;
  private dims: DamageDims;
  private level: DamageLevel;
  private sig = '';
  private tintSig = -1;
  private mats = new Map<THREE.Material, THREE.Material>();
  private readonly origMats = new Map<THREE.Mesh, THREE.Material>();
  /** extra triangles the current damage added (all meshes) */
  extraTris = 0;
  /** lamps are dark: front, rear */
  readonly lampsBroken = { head: false, tail: false };
  stage: DamageStage = 'clean';

  constructor(private readonly model: CarModel, spec: { length: number; width: number; height: number }, seed: number, private readonly ownMaterials: THREE.Material[]) {
    const root = model.group;
    this.level = ((root.userData.carLevel as DamageLevel | undefined) ?? 'full');
    for (const mesh of model.paintMeshes) this.addPart(mesh, true);
    root.traverse((o) => {
      if (!(o as THREE.Mesh).isMesh) return;
      const m = o as THREE.Mesh;
      if (m.name === 'glass') this.glass = m;
      else if (m.name === 'trim' && !(m as THREE.InstancedMesh).isInstancedMesh && m.geometry.getAttribute('carKind')) { this.addPart(m, false); this.trim = this.parts[this.parts.length - 1]; }
    });
    const wheels: DamageDims['wheels'] = [];
    root.traverse((o) => { if (o.name === 'steerPivot' || o.name === 'wheelMount') wheels.push({ x: o.position.x, z: o.position.z, r: model.wheelRadius }); });
    let glass: GlassBox | null = null;
    if (this.glass) {
      const g = this.glass.geometry; g.computeBoundingBox();
      const bb = g.boundingBox!, off = restOffset(this.glass, root);
      glass = { x0: bb.min.x + off[0], x1: bb.max.x + off[0], y0: bb.min.y + off[1], y1: bb.max.y + off[1], z0: bb.min.z + off[2], z1: bb.max.z + off[2] };
    }
    this.dims = { length: spec.length, width: spec.width, height: spec.height, glass, wheels, seed };
  }

  private addPart(mesh: THREE.Mesh, paint: boolean): void {
    if (this.parts.some((p) => p.mesh === mesh)) return;
    const pos = mesh.geometry.getAttribute('position');
    if (!pos || (pos as THREE.InterleavedBufferAttribute).isInterleavedBufferAttribute) return;
    this.parts.push({ mesh, orig: mesh.geometry, off: restOffset(mesh, this.model.group), paint, scuffBase: null, own: false });
  }

  /** the rebuild in progress (done in slices by `step`), the hit list waiting for the next one, and the health to tint with when it lands */
  private job: Generator<void, Built> | null = null;
  private next: DamageImpact[] | null = null;
  private wantDamage = 0;
  private queued = false;
  /** Tools and picture scripts: `request` does the whole rebuild at once (as `apply`). */
  static immediate = false;

  /** Brings the meshes to the damage of `impacts` at health lost `damage` (0..1), all of it now. Cheap when nothing changed. Drops any rebuild still waiting. */
  apply(impacts: readonly DamageImpact[], damage: number): void {
    this.stage = damageStage(damage);
    this.cancel();
    const sig = sigOf(impacts);
    if (sig !== this.sig) {
      this.sig = sig;
      if (impacts.length === 0) this.restore(); else this.commit(runAll(this.rebuildSteps(impacts)));
    }
    this.tint(damage);
  }

  /**
   * `apply` spread over the coming steps (STOPS4: a rebuild in a crash's own frame was the worst stop of a drive). The hit list
   * is COPIED now (later hits change its objects in place). The car's own `step` then does the work a slice at a time and all
   * parts change together in one call, so no frame shows half a car. A newer request replaces one still waiting (several hits
   * in a moment make one rebuild); a rebuild already under way finishes first. The shape reached is the one `apply` gives for
   * the last list asked. An empty list (a repair) is done at once.
   */
  request(impacts: readonly DamageImpact[], damage: number): void {
    if (CarDamage.immediate || impacts.length === 0) { this.apply(impacts, damage); return; }
    this.stage = damageStage(damage);
    this.wantDamage = damage;
    const sig = sigOf(impacts);
    if (sig !== this.sig) {
      this.sig = sig;
      this.next = impacts.map((i) => ({ ...i }));
      if (!this.queued) { this.queued = true; dentQueue.push(this); }
    }
    if (!this.queued) this.tint(damage);
  }

  /** A rebuild is waiting or under way. */
  get pending(): boolean { return this.queued; }

  /**
   * One slice (about `ms` of work) of the rebuild asked by `request`; call every step, it costs nothing when nothing waits.
   * One car is worked at a time in the whole game, in the order asked. A car whose turn it is but which is no longer stepped
   * does not hold the others up for long: after `DENT_STARVE` calls from the others, they do its work, a slice a call.
   */
  step(ms = DENT_SLICE_MS): void {
    if (!this.queued) return;
    const head = dentQueue[0];
    if (head === this) dentStarve = 0;
    else if (dentStarve < DENT_STARVE) { dentStarve++; return; } // else: the first car is not being stepped; every waiting car's step does a slice of its work until it is done
    head.pump(ms);
  }

  /** @internal the head of the queue works for `ms` */
  pump(ms: number): void {
    if (!this.job) { const imp = this.next!; this.next = null; this.job = this.rebuildSteps(imp); }
    const t0 = performance.now();
    let r = this.job.next();
    while (!r.done && performance.now() - t0 < ms) r = this.job.next();
    if (!r.done) return;
    this.job = null;
    this.commit(r.value);
    this.tint(this.wantDamage);
    dentQueue.shift(); dentStarve = 0;
    if (this.next) dentQueue.push(this); else this.queued = false;
  }

  /** Drops the rebuild waiting or under way (the meshes stay as they are). */
  private cancel(): void {
    if (!this.queued) return;
    this.queued = false;
    const i = dentQueue.indexOf(this);
    if (i >= 0) dentQueue.splice(i, 1);
    if (this.job) { this.job.return(undefined as never); this.job = null; }
    this.next = null;
    this.sig = '?'; // what was asked was never built: the next list is built whatever it is
  }

  /** Back to the undamaged car (a repair). */
  restore(): void {
    this.cancel();
    this.sig = '';
    for (const p of this.parts) {
      if (p.own) { const g = p.mesh.geometry; p.mesh.geometry = p.orig; g.dispose(); p.own = false; }
      p.scuffBase = null;
    }
    for (const [m, o] of this.origMats) m.material = o;
    this.origMats.clear();
    this.lampsBroken.head = false; this.lampsBroken.tail = false;
    this.extraTris = 0; this.tintSig = -1;
  }

  dispose(): void { this.restore(); this.mats.clear(); }

  /** The new geometry of every part goes on in one call. */
  private commit(b: Built): void {
    for (let i = 0; i < this.parts.length; i++) {
      const p = this.parts[i];
      if (p.own) p.mesh.geometry.dispose();
      p.mesh.geometry = b.geoms[i]; p.own = true; p.scuffBase = b.scuffs[i];
    }
    this.lampsBroken.head = b.head; this.lampsBroken.tail = b.tail;
    this.extraTris = b.extra;
    this.tintSig = -1;
  }

  /** The rebuild, with pause points. Reads the car, changes nothing on it: `commit` puts the result on. */
  private *rebuildSteps(impacts: readonly DamageImpact[]): Generator<void, Built> {
    const sc = takeScratch();
    try {
      const f = makeField(impacts, this.dims);
      const cap = DAMAGE_TRI_CAP[this.level];
      let budget = cap;
      let before = 0, after = 0;
      const geoms: THREE.BufferGeometry[] = [], scuffs: (Float32Array | null)[] = [];
      // parts, biggest panels first so the budget goes to the body
      for (const p of this.parts) {
        const g0 = p.orig;
        const tris0 = (g0.index ? g0.index.count : g0.getAttribute('position').count) / 3;
        before += tris0;
        const base = baseSoup(g0, p.paint); // shared and kept: never written
        yield;
        let soup: Soup;
        if (cap > 0 && budget > 0) {
          const r = yield* subdivideNearSteps(base, p.off, f, DAMAGE_MAX_EDGE, 3, budget, sc);
          soup = r.soup; budget -= r.added;
        } else { const o = sc.out(base.data.length); o.set(base.data); soup = { ...base, data: o.subarray(0, base.data.length) }; }
        yield;
        yield* deformSoupSteps(soup, p.off, f, 1, sc);
        if (!p.paint) this.breakLamps(soup, f, p);
        yield;
        // scuff: the paint's colour attribute (1 = clean)
        let scuff: Float32Array | null = null;
        if (p.paint) {
          const n = soup.data.length / soup.stride;
          const ca = colorAt(soup);
          scuff = new Float32Array(n);
          for (let i0 = 0; i0 < n; i0 += PAUSE_VERTS * 8) {
            if (i0 > 0) yield;
            const i1 = Math.min(n, i0 + PAUSE_VERTS * 8);
            scuffRows(scuff, soup.data, soup.stride, ca, p.off, f, i0, i1);
          }
        }
        if (!p.paint && cap > 0) soup = this.addCracks(soup, f, p, impacts);
        yield;
        geoms.push(yield* fromSoupSteps(soup)); scuffs.push(scuff);
        after += soup.data.length / (soup.stride * 3);
        yield;
      }
      return { geoms, scuffs, extra: Math.max(0, after - before), head: f.endE.front >= 0.25, tail: f.endE.rear >= 0.25 };
    } finally { giveScratch(sc); }
  }

  private breakLamps(soup: Soup, f: Field, p: Part): void {
    if (soup.kindAt < 0 || soup.names.indexOf('color') < 0) return;
    const ca = colorAt(soup), n = soup.data.length / soup.stride;
    const half = f.dims.length / 2;
    for (let i = 0; i < n; i++) {
      const b = i * soup.stride, k = Math.round(soup.data[b + soup.kindAt]);
      if (k !== CAR_KINDS.head && k !== CAR_KINDS.tail) continue;
      const z = soup.data[b + 2] + p.off[2], x = soup.data[b] + p.off[0];
      // the lamp on the hit side goes dark (and the other too when the hit is heavy)
      let broke = false;
      for (const im of f.imp) {
        if (Math.abs(z - im.c.z) < 1.2 && Math.abs(Math.abs(z) - half) < 0.9 && im.c.e >= 0.12 && (Math.abs(x - im.c.x) < 0.5 + im.c.e * 2.2)) broke = true;
      }
      if (!broke) continue;
      soup.data[b + soup.kindAt] = CAR_KINDS.trim; // no emission any more
      soup.data[b + ca] = 0.16; soup.data[b + ca + 1] = 0.18; soup.data[b + ca + 2] = 0.2;
    }
  }

  private addCracks(soup: Soup, f: Field, p: Part, impacts: readonly DamageImpact[]): Soup {
    if (!this.glass || p !== this.trim || soup.names.indexOf('color') < 0) return soup;
    const goff = restOffset(this.glass, this.model.group);
    const extra: number[] = [];
    const layout = { colorAt: colorAt(soup), normalAt: soup.normalAt, kindAt: soup.kindAt, names: soup.names, sizes: soup.sizes };
    let centres = 0;
    for (const im of impacts) {
      if (centres >= 2) break;
      const end = Math.abs(im.dz) > 0.6 && Math.abs(im.dy) < 0.5 ? (im.dz > 0 ? -1 : 1) : 0;
      const E = end === -1 ? f.endE.front : end === 1 ? f.endE.rear : im.e;
      if (E < (end === 0 ? 0.2 : 0.3)) continue;
      const gb = this.dims.glass; if (!gb) continue;
      const facing: [number, number, number] = [-im.dx, 0.2, -im.dz];
      const tgt: [number, number, number] = end === 0 ? [im.x, (gb.y0 + gb.y1) / 2, im.z] : [im.x * 0.8, (gb.y0 + gb.y1) / 2, end === -1 ? gb.z0 + 0.2 : gb.z1 - 0.2];
      if (end === 0 && Math.abs(im.z) > (gb.z1 + gb.z0) / 2 + (gb.z1 - gb.z0) / 2 + 0.8) continue;
      const t = crackRibbons(this.glass.geometry, goff, tgt, facing, 0.22 + 0.4 * Math.min(1, E), this.dims.seed + centres * 101, extra, soup.stride, layout);
      if (t > 0) centres++;
    }
    if (extra.length === 0) return soup;
    const data = new Float32Array(soup.data.length + extra.length);
    data.set(soup.data); data.set(extra, soup.data.length);
    return { ...soup, data };
  }

  /** Global wreck tint on top of the local scuffs (starts at half health, deepest by 0.85). Cheap: a colour pass over the paint meshes. */
  private tint(damage: number): void {
    const step = Math.round(Math.min(1, Math.max(0, (damage - 0.5) / 0.35)) * 20) + 1000 * Math.round(damage * 25);
    if (step === this.tintSig) return;
    this.tintSig = step;
    const wreck = 1 - 0.3 * sstep(0.5, 0.85, damage);
    for (const p of this.parts) {
      if (!p.paint || !p.scuffBase) continue;
      const g = p.mesh.geometry, col = g.getAttribute('color') as THREE.BufferAttribute | undefined;
      if (!col) continue;
      const arr = col.array as Float32Array, sc = p.scuffBase;
      for (let i = 0; i < sc.length; i++) {
        const k = (1 - 0.66 * sc[i]) * wreck;
        arr[i * 3] = k; arr[i * 3 + 1] = k * 0.96; arr[i * 3 + 2] = k * 0.92;
      }
      col.needsUpdate = true;
      this.paintMaterial(p.mesh);
    }
  }

  /** A per-car clone of the paint material with vertex colours on (the shared paint is never touched). */
  private paintMaterial(mesh: THREE.Mesh): void {
    const cur = mesh.material as THREE.Material;
    if (this.origMats.has(mesh)) return;
    let c = this.mats.get(cur);
    if (!c) {
      c = cur.clone();
      (c as THREE.MeshStandardMaterial).vertexColors = true;
      this.mats.set(cur, c);
      this.ownMaterials.push(c);
    }
    this.origMats.set(mesh, cur);
    mesh.material = c;
  }
}

function colorAt(s: Soup): number { let o = 0; for (let k = 0; k < s.names.length; k++) { if (s.names[k] === 'color') return o; o += s.sizes[k]; } return -1; }

// ---------------------------------------------------------------- helpers for the vehicle

/**
 * Car-local impact from a world contact. `dx, dz`: contact point minus the car centre; `nx, nz`: unit normal pointing at the
 * other body; `f` and `r`: the car's forward and right unit vectors (world xz). The metal is pushed away from the other body.
 */
export function localImpact(dx: number, dz: number, nx: number, nz: number, f: { x: number; z: number }, r: { x: number; z: number }, dims: { length: number; width: number; height: number }, e: number): DamageImpact {
  const hl = dims.length / 2, hw = dims.width / 2;
  let x = dx * r.x + dz * r.z, z = -(dx * f.x + dz * f.z);
  // the push, in car axes (z back): away from the other body
  let px = -(nx * r.x + nz * r.z), pz = (nx * f.x + nz * f.z);
  const pl = Math.hypot(px, pz) || 1; px /= pl; pz /= pl;
  // snap the point onto the body outline on the side the push comes from
  x = Math.max(-hw, Math.min(hw, x)); z = Math.max(-hl, Math.min(hl, z));
  if (Math.abs(pz) >= Math.abs(px) * 0.8) z = pz > 0 ? -hl : hl; else x = px > 0 ? -hw : hw;
  const y = Math.min(0.85, Math.max(0.45, 0.38 * dims.height));
  return { x, y, z, dx: px, dy: 0, dz: pz, e };
}
