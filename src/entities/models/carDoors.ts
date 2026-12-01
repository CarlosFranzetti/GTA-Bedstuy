/**
 * DOORS: the front doors of a car as hinged parts, made on demand.
 *
 * A shut car is drawn exactly as before: the one body mesh and the one glass mesh with every triangle in them, no door meshes visible. The first
 * time a door opens the door is CUT from the shared body: the paint and the glass triangles whose side faces fall between the door's front and rear
 * edges (`CarParts.doors`) move to a door mesh on a pivot at the front edge; the body and glass meshes then draw a second geometry of the same
 * vertices without those triangles. Nothing is copied but index lists (cached per body, shared by every car of that body). When the last door is
 * shut again the body goes back to the full geometry, so a shut door is the body's own triangles and cannot show a seam.
 *
 * Cost while a door is open (one car at a time, the one being entered or left): +4 draw calls (door paint, door glass, door card, the far wall
 * liner) and about +24 triangles (the card and the liner, 12 each: the door's own triangles come out of the body). Shut: nothing.
 *
 * Style reference only (doors that swing on a front hinge, as on every car): no code or data from any game.
 */
import * as THREE from 'three';
import type { CarParts, DoorSpec } from './carBodies';

/** How far a door swings (rad), and the seconds it takes to open and to shut. */
export const DOOR_MAX_ANGLE = (65 * Math.PI) / 180;
export const DOOR_OPEN_S = 0.18;
export const DOOR_SHUT_S = 0.15;
/** A door nobody has asked to hold open for this long (s) shuts by itself (a player teleported or killed mid exit). */
const HOLD_S = 0.6;

const smooth = (k: number): number => { const t = Math.min(1, Math.max(0, k)); return t * t * (3 - 2 * t); };

/**
 * The opening (0..1 of the allowed angle) of a door `t` seconds into a move of `total` seconds: it starts opening at `openAt`, takes
 * DOOR_OPEN_S to open, holds, and shuts over the last DOOR_SHUT_S of the move.
 */
export function doorTimeline(t: number, total: number, openAt = 0): number {
  const o = smooth((t - openAt) / DOOR_OPEN_S);
  const c = 1 - smooth((t - (total - DOOR_SHUT_S)) / DOOR_SHUT_S);
  return Math.min(o, c);
}

export interface DoorSwing {
  /** car space: the hinge (x right, z back) at the outer skin, the door's length along the car and the largest angle (rad) */
  x: number; z: number; len: number; max: number;
}

export interface CarDoors {
  /** which sides have a door */
  has(side: number): boolean;
  /** current opening, 0 shut .. 1 at its limit */
  openOf(side: number): number;
  /** ask for an opening (0..1); it is clamped to the limit and moves at the door's own speed, or at once with `direct` (the caller times it). Calling it again keeps the door held open. */
  set(side: number, open: number, direct?: boolean): void;
  /** the largest opening (0..1 of DOOR_MAX_ANGLE) the door may reach (a wall or car in its swing); applies at once */
  setLimit(side: number, limit: number): void;
  /** shut every door at once (a car that drives off) */
  shutAll(): void;
  anyOpen(): boolean;
  /** the hinge and swing of a door, or null */
  swing(side: number): DoorSwing | null;
  /** the angle (rad) a door stands at now, signed as its rotation about y */
  angleOf(side: number): number;
  /** move the doors on by dt and keep the body geometry right (call every frame; nearly free while no door was ever opened) */
  update(dt: number): void;
  dispose(): void;
}

// ---------------------------------------------------------------- cut: which triangles belong to a door

const triVertex = (g: THREE.BufferGeometry, t: number, k: number): number => (g.index ? g.index.getX(t * 3 + k) : t * 3 + k);
const triCount = (g: THREE.BufferGeometry): number => (g.index ? g.index.count : g.getAttribute('position').count) / 3;

/** Triangles of `g` that are part of the side skin of `spec`'s door: facing out on its side and between its edges (and under `yMax`). */
function selectTriangles(g: THREE.BufferGeometry, spec: DoorSpec, yMax = Infinity): Uint32Array {
  const pos = g.getAttribute('position'), nor = g.getAttribute('normal');
  const out: number[] = [];
  const z0 = Math.min(spec.zF, spec.zR), z1 = Math.max(spec.zF, spec.zR);
  for (let t = 0, n = triCount(g); t < n; t++) {
    let cx = 0, cy = 0, cz = 0, nx = 0;
    for (let k = 0; k < 3; k++) {
      const v = triVertex(g, t, k);
      cx += pos.getX(v); cy += pos.getY(v); cz += pos.getZ(v); nx += nor.getX(v);
    }
    cx /= 3; cy /= 3; cz /= 3; nx /= 3;
    if (spec.side * cx > 0.3 && spec.side * nx > 0.4 && cz > z0 && cz < z1 && cy < yMax) out.push(t);
  }
  return Uint32Array.from(out);
}

interface BodyCuts {
  /** per side index (0 = -1, 1 = +1) */
  paint: Uint32Array[]; glass: Uint32Array[];
  /** hinge x on the outer skin (positive magnitude), lowest and highest y of the door, y where the glass starts */
  hingeX: number[]; yMin: number[]; yMax: number[]; yGlass: number[];
  /** shared geometries drawing the body without the doors of a mask (bit 0: left door out, bit 1: right door out); index 0 is the full body */
  paintVar: (THREE.BufferGeometry | null)[]; glassVar: (THREE.BufferGeometry | null)[];
  /** the doors' own geometries (share the body's vertex arrays) */
  doorPaint: (THREE.BufferGeometry | null)[]; doorGlass: (THREE.BufferGeometry | null)[];
}
const cutCache = new WeakMap<CarParts, BodyCuts>();
/** the shared door-less body and glass geometries (a dented per car clone is none of these) */
const variantSet = new WeakSet<THREE.BufferGeometry>();
const sideIndex = (side: number): 0 | 1 => (side < 0 ? 0 : 1);

function indexOf(count: number): THREE.BufferAttribute {
  return new THREE.BufferAttribute(count > 65535 ? new Uint32Array(count) : new Uint16Array(count), 1);
}

/** A geometry sharing `src`'s vertex arrays and drawing only the triangles listed (in order). */
function subset(src: THREE.BufferGeometry, tris: ArrayLike<number>): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry();
  for (const name of Object.keys(src.attributes)) g.setAttribute(name, src.getAttribute(name));
  const idx = indexOf(tris.length * 3);
  for (let i = 0; i < tris.length; i++) for (let k = 0; k < 3; k++) idx.setX(i * 3 + k, triVertex(src, tris[i], k));
  g.setIndex(idx);
  g.boundingSphere = src.boundingSphere ? src.boundingSphere.clone() : null;
  if (!g.boundingSphere) { src.computeBoundingSphere(); g.boundingSphere = src.boundingSphere!.clone(); }
  return g;
}

function cutsFor(parts: CarParts): BodyCuts {
  let c = cutCache.get(parts);
  if (c) return c;
  const specs = parts.doors ?? [];
  c = { paint: [new Uint32Array(0), new Uint32Array(0)], glass: [new Uint32Array(0), new Uint32Array(0)], hingeX: [0, 0], yMin: [0, 0], yMax: [0, 0], yGlass: [0, 0], paintVar: [null, null, null, null], glassVar: [null, null, null, null], doorPaint: [null, null], doorGlass: [null, null] };
  const gpos = parts.glass.getAttribute('position'), ppos = parts.paint.getAttribute('position');
  for (const s of specs) {
    const i = sideIndex(s.side);
    const glass = selectTriangles(parts.glass, s);
    let top = -Infinity, gMin = Infinity;
    for (const t of glass) for (let k = 0; k < 3; k++) { const y = gpos.getY(triVertex(parts.glass, t, k)); if (y > top) top = y; if (y < gMin) gMin = y; }
    c.glass[i] = glass;
    c.paint[i] = selectTriangles(parts.paint, s, glass.length ? top + 0.005 : Infinity);
    // the hinge sits on the skin at the door's front edge; the door's height range comes from its own triangles
    let sumX = 0, nX = 0, lo = Infinity, hi = -Infinity;
    for (const t of c.paint[i]) for (let k = 0; k < 3; k++) {
      const v = triVertex(parts.paint, t, k), y = ppos.getY(v), z = ppos.getZ(v);
      if (y < lo) lo = y; if (y > hi) hi = y;
      if (Math.abs(z - s.zF) < 0.12) { sumX += Math.abs(ppos.getX(v)); nX++; }
    }
    c.hingeX[i] = nX ? sumX / nX : 0.9;
    c.yMin[i] = Number.isFinite(lo) ? lo : 0.4;
    c.yMax[i] = Number.isFinite(hi) ? hi : 1.2;
    c.yGlass[i] = Number.isFinite(gMin) ? gMin : c.yMin[i] + 0.55;
  }
  cutCache.set(parts, c);
  return c;
}

/** The body (or glass) geometry that leaves out the doors of `mask`: shared, built once per body. */
function variant(parts: CarParts, c: BodyCuts, which: 'paint' | 'glass', mask: number): THREE.BufferGeometry {
  const full = which === 'paint' ? parts.paint : parts.glass;
  if (mask === 0) return full;
  const cache = which === 'paint' ? c.paintVar : c.glassVar;
  let g = cache[mask];
  if (g) return g;
  const drop = new Uint8Array(triCount(full));
  for (const i of [0, 1]) if (mask & (1 << i)) for (const t of (which === 'paint' ? c.paint : c.glass)[i]) drop[t] = 1;
  const keep: number[] = [];
  for (let t = 0; t < drop.length; t++) if (!drop[t]) keep.push(t);
  g = subset(full, keep);
  variantSet.add(g);
  cache[mask] = g;
  return g;
}

// ---------------------------------------------------------------- the door material (dark card and liner, shared by every car)

let cardMat: THREE.MeshStandardMaterial | null = null;
function cardMaterial(): THREE.MeshStandardMaterial {
  if (!cardMat) cardMat = new THREE.MeshStandardMaterial({ color: 0x2c2f34, roughness: 0.88, metalness: 0.05, name: 'carDoorCard' });
  return cardMat;
}

// ---------------------------------------------------------------- the rig of one car

export interface DoorHost {
  group: THREE.Group;
  parts: CarParts;
  body: THREE.Mesh;
  glass: THREE.Mesh;
}

interface Side {
  spec: DoorSpec;
  i: 0 | 1;
  open: number; target: number; limit: number; hold: number;
  pivot: THREE.Group | null;
  paint: THREE.Mesh | null; glass: THREE.Mesh | null; card: THREE.Mesh | null; liner: THREE.Mesh | null;
}

export function createCarDoors(host: DoorHost): CarDoors | undefined {
  const specs = host.parts.doors;
  if (!specs || specs.length === 0) return undefined;
  const sides: Side[] = specs.map((spec) => ({ spec, i: sideIndex(spec.side), open: 0, target: 0, limit: 1, hold: 0, pivot: null, paint: null, glass: null, card: null, liner: null }));
  const by = (side: number): Side | undefined => sides.find((s) => s.spec.side === (side < 0 ? -1 : 1));
  let built = false;
  let cuts: BodyCuts | null = null;
  let mask = 0;
  /** the geometry the body and glass meshes had when the doors were last shut (what a per car clone is swapped back from) */
  const fullPaint = host.parts.paint, fullGlass = host.parts.glass;
  const shared = new Set<THREE.BufferGeometry>([fullPaint, fullGlass]);

  const build = (): void => {
    built = true;
    cuts = cutsFor(host.parts);
    const c = cuts;
    const y0 = host.body.position.y;
    for (const s of sides) {
      const i = s.i, side = s.spec.side;
      if (c.paint[i].length === 0) continue;
      const hx = side * c.hingeX[i];
      const pivot = new THREE.Group();
      pivot.name = side < 0 ? 'doorL' : 'doorR';
      pivot.position.set(hx, y0, s.spec.zF);
      pivot.visible = false;
      host.group.add(pivot);
      s.pivot = pivot;
      const make = (geo: THREE.BufferGeometry, mat: THREE.Material, name: string, at: THREE.Object3D): THREE.Mesh => {
        const m = new THREE.Mesh(geo, mat);
        m.name = name;
        m.position.set(-hx, 0, -s.spec.zF); // the geometry stays in car space, so every shader that reads the object position sees what the body sees
        m.castShadow = host.body.castShadow; m.receiveShadow = host.body.receiveShadow;
        m.layers.mask = host.body.layers.mask;
        at.add(m);
        return m;
      };
      c.doorPaint[i] ??= subset(host.parts.paint, c.paint[i]);
      s.paint = make(c.doorPaint[i]!, host.body.material as THREE.Material, 'doorPaint', pivot);
      if (c.glass[i].length > 0) {
        c.doorGlass[i] ??= subset(host.parts.glass, c.glass[i]);
        s.glass = make(c.doorGlass[i]!, host.glass.material as THREE.Material, 'doorGlass', pivot);
      }
      // the inner card: a slab just inside the skin from the door's lowest edge to the sill of its glass
      const zLo = Math.min(s.spec.zF, s.spec.zR) + 0.03, zHi = Math.max(s.spec.zF, s.spec.zR) - 0.03;
      const yLo = c.yMin[i] + 0.04, yHi = Math.max(yLo + 0.2, c.yGlass[i] - 0.02);
      const cardGeo = new THREE.BoxGeometry(0.035, yHi - yLo, zHi - zLo).translate(hx - side * 0.085, (yHi + yLo) / 2, (zHi + zLo) / 2);
      s.card = make(cardGeo, cardMaterial(), 'doorCard', pivot);
      // the far wall: what is seen through the doorway instead of the street (the opposite skin has no inside face)
      const linerGeo = new THREE.BoxGeometry(0.035, yHi + 0.3 - yLo, zHi - zLo).translate(-hx + side * 0.085, (yHi + 0.3 + yLo) / 2, (zHi + zLo) / 2);
      s.liner = new THREE.Mesh(linerGeo, cardMaterial());
      s.liner.name = 'doorLiner'; s.liner.position.y = y0; s.liner.visible = false; s.liner.castShadow = false;
      host.group.add(s.liner);
    }
  };

  /** the body mesh holds a geometry that is neither the shared body nor a copy of it (a crushed shell from carDamage.ts) */
  const bodyReplaced = (): boolean => {
    const g = host.body.geometry;
    return !shared.has(g) && !variantSet.has(g) && g.attributes.position.count !== fullPaint.attributes.position.count;
  };
  const wantedMask = (): number => { let m = 0; for (const s of sides) if (s.open > 1e-4 && s.pivot !== null) m |= 1 << s.i; return m; };

  /** the body and glass meshes draw the geometry for `m`; a per car clone (a dented body) keeps its own vertices and is re-indexed instead */
  const settled = (mesh: THREE.Mesh, want: THREE.BufferGeometry): boolean => {
    const cur = mesh.geometry;
    return cur === want || (!shared.has(cur) && !variantSet.has(cur) && (cur.index ?? null) === (want.index ?? null));
  };
  const applyMask = (m: number): void => {
    if (!cuts) return;
    for (const [mesh, which] of [[host.body, 'paint'], [host.glass, 'glass']] as const) {
      const want = variant(host.parts, cuts, which, m);
      if (settled(mesh, want)) continue;
      const cur = mesh.geometry;
      if (shared.has(cur) || variantSet.has(cur)) mesh.geometry = want;
      else if (cur.attributes.position.count === (which === 'paint' ? fullPaint : fullGlass).attributes.position.count) cur.setIndex(want.index ?? null);
    }
  };

  const sync = (): void => {
    const m = wantedMask();
    for (const s of sides) {
      if (!s.pivot) continue;
      const on = s.open > 1e-4;
      s.pivot.visible = on; if (s.liner) s.liner.visible = on;
      s.pivot.rotation.y = s.spec.side * s.open * DOOR_MAX_ANGLE;
      if (on && s.paint) s.paint.material = host.body.material; // a wreck darkens the body's paint: the door follows
    }
    if (m !== mask) mask = m;
    applyMask(mask); // every frame: a dent that began or ended since swaps the body's geometry under us
  };

  const api: CarDoors = {
    has: (side) => by(side) !== undefined,
    openOf: (side) => by(side)?.open ?? 0,
    set(side, open, direct = false) {
      const s = by(side); if (!s) return;
      if (!built) { if (open <= 0 || bodyReplaced()) return; build(); }
      if (bodyReplaced()) { s.target = 0; return; } // carDamage.ts swapped in its own shape for the body: no cut is possible, the doors stay shut
      s.target = Math.min(Math.max(0, open), s.limit);
      if (direct) s.open = s.target;
      s.hold = HOLD_S;
    },
    setLimit(side, limit) { const s = by(side); if (s) { s.limit = Math.min(1, Math.max(0, limit)); if (s.open > s.limit) s.open = s.limit; } },
    shutAll() { for (const s of sides) { s.open = 0; s.target = 0; s.hold = 0; } if (built) sync(); },
    anyOpen: () => sides.some((s) => s.open > 1e-4),
    swing(side) {
      const s = by(side); if (!s) return null;
      const c = cutsFor(host.parts);
      return { x: s.spec.side * c.hingeX[s.i], z: s.spec.zF, len: Math.abs(s.spec.zR - s.spec.zF), max: DOOR_MAX_ANGLE };
    },
    angleOf: (side) => { const s = by(side); return s ? s.spec.side * s.open * DOOR_MAX_ANGLE : 0; },
    update(dt) {
      if (!built) return;
      for (const s of sides) {
        if (s.hold > 0) { s.hold -= dt; if (s.hold <= 0) s.target = 0; }
        if (s.open !== s.target) {
          const rate = dt / (s.target > s.open ? DOOR_OPEN_S : DOOR_SHUT_S);
          s.open = s.target > s.open ? Math.min(s.target, s.open + rate) : Math.max(s.target, s.open - rate);
        }
      }
      sync();
    },
    dispose() {
      for (const s of sides) {
        s.pivot?.removeFromParent(); s.liner?.removeFromParent();
        s.card?.geometry.dispose(); s.liner?.geometry.dispose();
      }
    },
  };
  return api;
}
