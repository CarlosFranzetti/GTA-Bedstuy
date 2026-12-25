/**
 * INSIDE1: what the shop rooms are built from. Everything static of a room goes into three merged meshes (painted solids with
 * baked face shade, the lettering and packet atlas, glass), so a whole shop is three draws plus its people.
 */
import * as THREE from 'three';
import type { Rng } from '@/core/Rng';
import type { HumanModel } from '@/entities/models/humanModel';
import { buildPerson, lookReady } from '@/entities/models/pedMesh';
import { pedPhone } from '@/entities/models/pedBodyHi';
import { PED_SPECS } from '@/textures/painters/ped';
import type { IMaterialLibrary } from '../../types';
import { RoomColliders, basic } from '../parts';
import type { RoomDeps } from '../rooms';
import type { RoomBlocker } from '@/core/RoomCamera';
import { atlasMaterial, uvOf, type AtlasDef } from './atlas';

type P = [number, number, number];
type Facing = 'n' | 's' | 'e' | 'w';

class Soup {
  pos: number[] = []; col: number[] = []; uv: number[] = [];
  /** the whole room is a little dim: nothing in it was cleaned or relamped lately */
  dim = 0.86;
  private readonly c = new THREE.Color();
  tri(a: P, b: P, c: P, color: string | number, shade: number, uv?: number[]): void {
    this.pos.push(...a, ...b, ...c);
    this.c.set(color).multiplyScalar(shade > 1.5 ? shade - 1 : shade * this.dim); // over 1.5: a lamp, drawn as painted
    for (let i = 0; i < 3; i++) this.col.push(this.c.r, this.c.g, this.c.b);
    if (uv) this.uv.push(...uv);
  }
  quad(a: P, b: P, c: P, d: P, color: string | number, shade: number, uv?: [number, number, number, number]): void {
    const u = uv ? [[uv[0], uv[1]], [uv[2], uv[1]], [uv[2], uv[3]], [uv[0], uv[3]]] : null;
    this.tri(a, b, c, color, shade, u ? [...u[0], ...u[1], ...u[2]] : undefined);
    this.tri(a, c, d, color, shade, u ? [...u[0], ...u[2], ...u[3]] : undefined);
  }
  mesh(mat: THREE.Material, name: string): THREE.Mesh | null {
    if (!this.pos.length) return null;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    if (this.uv.length) g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.computeBoundingSphere();
    const m = new THREE.Mesh(g, mat); m.name = name;
    return m;
  }
}

/** light on a box's faces: +x, -x, top, bottom, +z, -z (as parts.box) */
const SHADE = [0.76, 0.82, 1.0, 0.45, 0.9, 0.64];

export class ShopKit {
  readonly group = new THREE.Group();
  readonly solid = new Soup();
  readonly art = new Soup();
  readonly glass = new Soup();
  readonly blockers: RoomBlocker[] = [];
  readonly col: RoomColliders;
  readonly phone = pedPhone();
  readonly people: Array<{ m: HumanModel; seed: number; arms: number; sit?: { y: number; head: number; tilt: number } }> = [];
  /** people still to be built: one a frame, so no single frame builds a whole shop's worth */
  private readonly waiting: Array<() => void> = [];

  constructor(readonly name: string, readonly deps: RoomDeps, origin: { x: number; z: number }, private readonly atlas: AtlasDef) {
    this.group.name = `interior-${name}`;
    this.col = new RoomColliders(deps.world, origin.x, origin.z, name);
  }

  /** a box standing on y0 */
  box(x: number, y0: number, z: number, w: number, h: number, d: number, color: string | number, flat = false): void {
    const a: P = [x - w / 2, y0, z - d / 2], b: P = [x + w / 2, y0 + h, z + d / 2];
    const s = (i: number): number => (flat ? 2 : SHADE[i]);
    const S = this.solid;
    S.quad([b[0], a[1], b[2]], [b[0], a[1], a[2]], [b[0], b[1], a[2]], [b[0], b[1], b[2]], color, s(0));
    S.quad([a[0], a[1], a[2]], [a[0], a[1], b[2]], [a[0], b[1], b[2]], [a[0], b[1], a[2]], color, s(1));
    S.quad([a[0], b[1], b[2]], [b[0], b[1], b[2]], [b[0], b[1], a[2]], [a[0], b[1], a[2]], color, s(2));
    if (y0 > 1) S.quad([a[0], a[1], a[2]], [b[0], a[1], a[2]], [b[0], a[1], b[2]], [a[0], a[1], b[2]], color, s(3));
    S.quad([a[0], a[1], b[2]], [b[0], a[1], b[2]], [b[0], b[1], b[2]], [a[0], b[1], b[2]], color, s(4));
    S.quad([b[0], a[1], a[2]], [a[0], a[1], a[2]], [a[0], b[1], a[2]], [b[0], b[1], a[2]], color, s(5));
  }
  /** the soft dark where a thing meets the floor */
  contact(x: number, z: number, w: number, d: number): void {
    for (const [grow, y] of [[0.08, 0.008], [0.22, 0.009]]) {
      const x0 = x - w / 2 - grow, x1 = x + w / 2 + grow, z0 = z - d / 2 - grow, z1 = z + d / 2 + grow;
      this.glass.quad([x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], '#000000', 1);
    }
  }
  /** a box the player walks into; a tall one also keeps the camera out of it */
  block(x: number, z: number, w: number, d: number, top: number, color: string | number | null = null): void {
    this.contact(x, z, w, d);
    if (color !== null) this.box(x, 0, z, w, top, d, color);
    this.col.solid(x, z, w, d);
    if (top > 1.3) this.blockers.push({ x, z, w, d, top });
  }

  /** flat floor or ceiling tile */
  flat(x: number, y: number, z: number, w: number, d: number, color: string | number, up = true, shade = 1): void {
    const a: P = [x - w / 2, y, z + d / 2], b: P = [x + w / 2, y, z + d / 2], c: P = [x + w / 2, y, z - d / 2], e: P = [x - w / 2, y, z - d / 2];
    if (up) this.solid.quad(a, b, c, e, color, shade); else this.solid.quad(e, c, b, a, color, shade);
  }

  /** corners of an upright rectangle centred at (x, y, z) facing `f` (the direction it is seen from: 's' = seen from the south) */
  private upright(x: number, y: number, z: number, w: number, h: number, f: Facing): [P, P, P, P] {
    const [dx, dz] = f === 's' ? [1, 0] : f === 'n' ? [-1, 0] : f === 'e' ? [0, -1] : [0, 1];
    const at = (u: number, v: number): P => [x + dx * u * w / 2, y + v * h / 2, z + dz * u * w / 2];
    return [at(-1, -1), at(1, -1), at(1, 1), at(-1, 1)];
  }
  /** a painted rectangle on a wall */
  face(x: number, y: number, z: number, w: number, h: number, f: Facing, color: string | number, shade = 1): void {
    this.solid.quad(...this.upright(x, y, z, w, h, f), color, shade);
  }
  /** a panel of the atlas (lettering, packets) */
  label(key: string, x: number, y: number, z: number, w: number, h: number, f: Facing, shade = 1): void {
    this.art.quad(...this.upright(x, y, z, w, h, f), 0xffffff, shade, uvOf(this.atlas, key));
  }
  pane(x: number, y: number, z: number, w: number, h: number, f: Facing, color: string | number = '#bfe0ea'): void {
    this.glass.quad(...this.upright(x, y, z, w, h, f), color, 2);
  }
  /** a small round thing: an octahedron (fruit, a knob, a leaf clump) */
  ball(x: number, y: number, z: number, r: number, color: string | number): void {
    const t: P = [x, y + r, z], b: P = [x, y - r, z];
    const ring: P[] = [[x + r, y, z], [x, y, z - r], [x - r, y, z], [x, y, z + r]];
    for (let i = 0; i < 4; i++) {
      const p = ring[i], q = ring[(i + 1) % 4];
      this.solid.tri(t, p, q, color, [1, 0.9, 0.82, 0.92][i]);
      this.solid.tri(b, q, p, color, 0.55);
    }
  }
  /** an upright low-poly cylinder (jar, post, pot) */
  cyl(x: number, z: number, r: number, y0: number, y1: number, color: string | number, sides = 6): void {
    for (let i = 0; i < sides; i++) {
      const a = (i / sides) * Math.PI * 2, c = ((i + 1) / sides) * Math.PI * 2;
      const p: P = [x + Math.sin(a) * r, y0, z + Math.cos(a) * r], q: P = [x + Math.sin(c) * r, y0, z + Math.cos(c) * r];
      this.solid.quad(p, q, [q[0], y1, q[2]], [p[0], y1, p[2]], color, 0.68 + 0.24 * Math.max(0, Math.cos(a)));
      this.solid.tri([x, y1, z], [p[0], y1, p[2]], [q[0], y1, q[2]], color, 1);
    }
  }

  /** an adult standing at (x, z) facing `heading` (0 north); `near` keeps the close level of detail (the one behind a counter) */
  person(rng: Rng, x: number, z: number, heading: number, near = false, pose = 0, y = 0): void {
    this.waiting.push(() => this.build(rng, x, z, heading, near, pose, y));
  }
  /**
   * ROOMS2: an adult sitting on a seat whose top is `seatY`, hips over (x, z), facing `heading`, the pose set once: thighs on
   * the seat, shins down to the floor. `asleep` drops the chin. Nobody in a skirt or a long coat (the cloth would not fold).
   */
  sit(rng: Rng, x: number, z: number, heading: number, seatY = 0.47, asleep = false, near = false): void {
    this.waiting.push(() => { this.build(rng, x, z, heading, near, 0, 0, true); this.seat(this.people[this.people.length - 1], seatY, asleep); });
  }
  private seat(p: ShopKit['people'][number], seatY: number, asleep: boolean): void {
    const m = p.m, k = m.group.scale.y || 1;
    const hip = m.legs[0].position.y, thigh = Math.max(0.2, -m.knees[0].position.y), ankle = m.ankles?.[0];
    const shin = ankle && ankle.position.length() > 0.1 ? -ankle.position.y : thigh * 0.92;
    const sole = Math.max(0.03, hip - thigh - shin); // ankle bone over the floor
    const want = (seatY + 0.085) / k; // the hip joint sits a thigh's flesh over the seat
    const swing = Math.acos(Math.min(1, Math.max(-0.2, (want - sole - shin) / thigh)));
    for (let i = 0; i < 2; i++) {
      m.legs[i].rotation.set(swing, 0, i ? 0.03 : -0.03);
      m.knees[i].rotation.x = -swing;
      if (ankle) m.ankles![i].rotation.x = 0;
      m.arms[i].rotation.x = 0.28 + (i ? 0.04 : 0);
      m.elbows[i].rotation.x = 0.85 + (i ? 0 : 0.12);
    }
    p.sit = { y: want - hip, head: asleep ? -0.42 : 0, tilt: asleep ? 0.2 : 0 };
    m.rig.position.y = p.sit.y; m.torso.rotation.x = 0.06;
    m.head.rotation.x = p.sit.head; m.head.rotation.z = p.sit.tilt;
    m.group.traverse((o) => { o.frustumCulled = false; }); // the skin's bounds are a standing body's
  }
  private build(rng: Rng, x: number, z: number, heading: number, near: boolean, pose: number, y: number, seated = false): void {
    const adults: number[] = [];
    PED_SPECS.forEach((s, i) => { if (s.role === 'civilian' && (s.age === 'adult' || s.age === 'old') && s.build !== 'kid') adults.push(i); });
    // INSIDE2: somebody whose look the street has already made: painting a new one behind the black screen was the first room's long step
    const fit = seated ? adults.filter((i) => PED_SPECS[i].bottom.kind !== 'skirt' && !PED_SPECS[i].top.long) : adults;
    const made = fit.filter((i) => lookReady(this.deps.materials, i)), from = made.length ? made : fit;
    const variant = from[Math.floor(rng.next() * from.length)] ?? 0;
    const m = buildPerson(this.deps.materials, rng, { variant });
    m.group.position.set(x, y, z); m.group.rotation.y = -heading;
    const lod = m.group.getObjectByName('pedLod') as THREE.LOD | undefined;
    if (lod && lod.levels.length > 1) {
      // one level, chosen once: a room is small enough that distance says nothing, and the triangles are counted
      lod.autoUpdate = false;
      const want = near || this.phone ? 0 : 1;
      lod.levels.forEach((l, i) => { l.object.visible = i === want; });
    }
    const splay = (m.group.userData.splay as number | undefined) ?? 0.06;
    m.arms[0].rotation.z = -splay; m.arms[1].rotation.z = splay;
    this.group.add(m.group);
    this.people.push({ m, seed: rng.next() * 9, arms: pose });
  }

  /** breathing and looking about; `arms` above 0 keeps the hands forward (on a till, holding a basket) */
  idle(t: number): void {
    this.waiting.shift()?.();
    for (const p of this.people) {
      if (p.sit) { // breathing only; a sleeper's head rolls a little
        p.m.rig.position.y = p.sit.y + Math.sin(t * 1.3 + p.seed) * 0.003;
        p.m.torso.rotation.y = Math.sin(t * 0.23 + p.seed) * 0.03;
        p.m.head.rotation.y = p.sit.tilt ? 0 : Math.sin(t * 0.31 + p.seed * 2) * 0.25;
        p.m.head.rotation.x = p.sit.head + Math.sin(t * 1.3 + p.seed) * (p.sit.tilt ? 0.03 : 0);
        continue;
      }
      p.m.rig.position.y = Math.sin(t * 1.6 + p.seed) * 0.006;
      p.m.torso.rotation.y = Math.sin(t * 0.37 + p.seed) * 0.08;
      p.m.head.rotation.y = Math.sin(t * 0.5 + p.seed * 2) * 0.35;
      if (p.arms > 0) { for (let i = 0; i < 2; i++) { p.m.arms[i].rotation.x = -0.35 * p.arms; p.m.elbows[i].rotation.x = 0.55 * p.arms + Math.sin(t * 2.3 + p.seed + i * 2) * 0.06; } }
    }
  }

  /** `solidMat`: a lit material for a room that stands out in the weather (normals are made for it) */
  finish(materials: IMaterialLibrary, solidMat?: THREE.Material): THREE.Group {
    const meshes = [
      this.solid.mesh(solidMat ?? basic({ vertexColors: true }), 'solid'),
      this.art.mesh(atlasMaterial(this.atlas, materials, this.phone), 'art'),
      this.glass.mesh(basic({ vertexColors: true, opacity: 0.16 }), 'glass'),
    ];
    if (solidMat) meshes[0]?.geometry.computeVertexNormals();
    for (const m of meshes) if (m) this.group.add(m);
    return this.group;
  }
}
