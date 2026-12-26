/**
 * NPCMIND: the small things street people carry or stand behind (a shopping bag, a dog, a phone, a vendor's table, a runaway hat), all
 * written into ONE mesh each frame: one draw call however many there are, none when there are none. Low counts and box shapes, so the
 * whole buffer is a few thousand vertices at most; the slots are capped (`cap`).
 */
import * as THREE from 'three';
import type { Pedestrian } from '@/entities/Pedestrian';
import { collarOf, dogShape, PHASES } from './dogShape';

export type PropKind = 'bag' | 'dog' | 'phone' | 'table' | 'hat';
export interface Prop {
  kind: PropKind; ped: Pedestrian | null; seed: number;
  /** a prop with no owner, or a table: where it stands, and its spin (a table: the way its front faces) */
  at: { x: number; y: number; z: number; spin: number } | null;
  t: number;
}

type Box = readonly [w: number, h: number, d: number, x: number, y: number, z: number, color: string, shade?: number];
const BAGS = ['#c9c4b6', '#3f5a46', '#8d3f35', '#4b5566', '#b98d4e'];
const GOODS = ['#a34a3a', '#c9a24a', '#4d6b7a', '#6f7f4a', '#8c6a8a', '#c8bfa8', '#3f4448'];

function boxes(kind: PropKind, seed: number): Box[] {
  const g = (i: number): string => GOODS[(seed + i * 3) % GOODS.length];
  switch (kind) {
    case 'bag': { const b = BAGS[seed % BAGS.length]; return [[0.26, 0.3, 0.13, 0, -0.28, 0, b], [0.02, 0.16, 0.02, -0.08, -0.06, 0, b, 0.8], [0.02, 0.16, 0.02, 0.08, -0.06, 0, b, 0.8], [0.08, 0.12, 0.06, 0.05, -0.1, 0.01, '#7d8b4a'], [0.05, 0.2, 0.05, -0.05, -0.08, 0, '#c39a5b']]; }
    case 'phone': return [[0.075, 0.15, 0.012, 0, 0.05, 0, '#1b1d20']];
    case 'hat': return [[0.34, 0.025, 0.32, 0, 0.02, 0, '#6d2f2a'], [0.21, 0.13, 0.2, 0, 0.09, 0, '#7a352e'], [0.215, 0.03, 0.205, 0, 0.045, 0, '#22201f']];
    case 'dog': return []; // dogShape.ts
    case 'table': {
      const out: Box[] = [[1.5, 0.04, 0.62, 0, 0.74, 0, '#8b8478'], [1.52, 0.2, 0.02, 0, 0.64, -0.31, g(1), 0.9], [0.04, 0.72, 0.04, -0.7, 0.36, -0.26, '#4a4845'], [0.04, 0.72, 0.04, 0.7, 0.36, -0.26, '#4a4845'], [0.04, 0.72, 0.04, -0.7, 0.36, 0.26, '#4a4845'], [0.04, 0.72, 0.04, 0.7, 0.36, 0.26, '#4a4845']];
      for (let i = 0; i < 9; i++) { const k = (seed * 7 + i * 13) % 10; const w = 0.1 + (k % 3) * 0.03, h = 0.06 + ((k * 7) % 5) * 0.045; out.push([w, h, 0.13, -0.62 + (i % 5) * 0.3 + (k % 2) * 0.03, 0.76 + h / 2, i < 5 ? -0.14 : 0.14, g(i)]); }
      out.push([0.22, 0.3, 0.02, 0.55, 0.92, 0.18, '#c8bfa8'], [0.16, 0.24, 0.022, 0.55, 0.92, 0.175, '#5b6d7c']);
      return out;
    }
  }
}

const VERTS_PER_BOX = 36;
interface Template { pos: Float32Array; nrm: Float32Array; col: Float32Array; n: number }
const cache = new Map<string, Template>();
function template(kind: PropKind, seed: number, phase = 0): Template {
  if (kind === 'dog') { const k = `dog:${seed % 36}:${phase}`; let d = cache.get(k); if (!d) cache.set(k, d = dogShape(seed % 36, phase)); return d; }
  const s = kind === 'hat' || kind === 'phone' ? 0 : seed % 30, key = `${kind}:${s}`;
  let t = cache.get(key);
  if (t) return t;
  const list = boxes(kind, s), n = list.length * VERTS_PER_BOX;
  t = { pos: new Float32Array(n * 3), nrm: new Float32Array(n * 3), col: new Float32Array(n * 3), n };
  let o = 0;
  const c = new THREE.Color();
  for (const [w, h, d, x, y, z, color, shade] of list) {
    const g = new THREE.BoxGeometry(w, h, d).toNonIndexed();
    g.translate(x, y, z);
    t.pos.set(g.getAttribute('position').array as Float32Array, o * 3); t.nrm.set(g.getAttribute('normal').array as Float32Array, o * 3);
    c.set(color).multiplyScalar(shade ?? 1);
    for (let i = 0; i < VERTS_PER_BOX; i++) { t.col[(o + i) * 3] = c.r; t.col[(o + i) * 3 + 1] = c.g; t.col[(o + i) * 3 + 2] = c.b; }
    o += VERTS_PER_BOX; g.dispose();
  }
  cache.set(key, t);
  return t;
}

/** a dog's corners, rounded up, and the lead's (two four-sided pieces) */
const DOG_VERTS = 2250, LEAD_VERTS = 48;
/** How far from the player a prop is still written (m). */
const DRAW_RANGE = 60;

export class NpcProps {
  readonly mesh: THREE.Mesh;
  private readonly list: Prop[] = [];
  private readonly geo = new THREE.BufferGeometry();
  private readonly pos: THREE.BufferAttribute;
  private readonly nrm: THREE.BufferAttribute;
  private readonly col: THREE.BufferAttribute;
  private readonly max: number;
  private readonly m = new THREE.Matrix4();
  private readonly v = new THREE.Vector3();
  private readonly e = new THREE.Euler(0, 0, 0, 'YXZ');

  constructor(private readonly scene: THREE.Object3D, readonly cap: number) {
    this.max = cap * 420 + 4 * (DOG_VERTS + LEAD_VERTS);
    this.pos = new THREE.BufferAttribute(new Float32Array(this.max * 3), 3); this.nrm = new THREE.BufferAttribute(new Float32Array(this.max * 3), 3); this.col = new THREE.BufferAttribute(new Float32Array(this.max * 3), 3);
    for (const a of [this.pos, this.nrm, this.col]) a.setUsage(THREE.DynamicDrawUsage);
    this.geo.setAttribute('position', this.pos); this.geo.setAttribute('normal', this.nrm); this.geo.setAttribute('color', this.col);
    this.mesh = new THREE.Mesh(this.geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, metalness: 0 }));
    this.mesh.name = 'npcProps'; this.mesh.frustumCulled = false; this.mesh.visible = false; this.mesh.castShadow = false; this.mesh.receiveShadow = true;
    scene.add(this.mesh);
  }

  get count(): number { return this.list.length; }
  countOf(kind: PropKind): number { let n = 0; for (const p of this.list) if (p.kind === kind) n++; return n; }

  add(kind: PropKind, ped: Pedestrian | null, seed: number, at: Prop['at'] = null): Prop | null {
    if (this.list.length >= this.cap) return null;
    const p: Prop = { kind, ped, seed: Math.abs(Math.floor(seed)), at, t: 0 };
    this.list.push(p);
    return p;
  }
  remove(p: Prop | null): void { if (!p) return; const i = this.list.indexOf(p); if (i >= 0) this.list.splice(i, 1); }

  /** Once a frame: every prop near the player at its owner's hand, side or front. */
  update(dt: number, player: { x: number; z: number }): void {
    if (!this.list.length) { this.mesh.visible = false; return; }
    let o = 0;
    for (const p of this.list) {
      p.t += dt;
      if (!this.place(p, player)) continue;
      const walking = p.kind === 'dog' && p.ped?.pose === 'walk';
      const t = template(p.kind, p.seed, walking ? 1 + Math.floor((p.t * 1.7 % 1) * (PHASES - 1)) : 0);
      if (o + t.n + (p.kind === 'dog' ? LEAD_VERTS : 0) > this.max) break;
      this.write(t, o); o += t.n;
      if (p.kind === 'dog') o += this.lead(p, o);
    }
    this.mesh.visible = o > 0;
    this.geo.setDrawRange(0, o);
    for (const a of [this.pos, this.nrm, this.col]) { a.clearUpdateRanges(); a.addUpdateRange(0, o * 3); a.needsUpdate = true; }
  }

  private place(p: Prop, player: { x: number; z: number }): boolean {
    const e = this.e, ped = p.ped;
    if (!ped) {
      if (!p.at || Math.hypot(p.at.x - player.x, p.at.z - player.z) > DRAW_RANGE) return false;
      this.m.makeRotationFromEuler(e.set(p.at.spin * 0.7, p.at.spin * 0.4, 0)).setPosition(p.at.x, p.at.y, p.at.z);
      return true;
    }
    if (ped.npcInside || !ped.object3D.parent) return false;
    const b = ped.body, g = ped.object3D.position;
    if (Math.hypot(b.pos.x - player.x, b.pos.z - player.z) > DRAW_RANGE) return false;
    // the figure's own frame: forward is -z turned by the heading (0 = -z), so the yaw of the mesh is minus the heading
    const yaw = -b.heading, s = Math.sin(b.heading), c = Math.cos(b.heading);
    const put = (right: number, fwd: number, y: number, rx = 0): void => { this.m.makeRotationFromEuler(e.set(rx, yaw, 0)).setPosition(b.pos.x + c * right + s * fwd, y, b.pos.z + s * right - c * fwd); };
    if (p.kind === 'dog') {
      const moving = ped.pose === 'walk';
      put(0.62, 0.45, g.y + (moving ? Math.abs(Math.sin(p.t * 1.7 * Math.PI * 2)) * 0.012 : 0));
      return true;
    }
    if (p.kind === 'table') {
      if (!p.at) put(1.2, -0.3, g.y);
      else this.m.makeRotationFromEuler(e.set(0, -p.at.spin, 0)).setPosition(p.at.x, p.at.y, p.at.z);
      return true;
    }
    const elbow = ped.npcElbow(1);
    if (!elbow) { put(0.28, 0, g.y + 0.72); return true; }
    elbow.updateWorldMatrix(true, false);
    this.v.set(0, p.kind === 'phone' ? -0.33 : -0.3, 0).applyMatrix4(elbow.matrixWorld);
    this.m.makeRotationFromEuler(e.set(0, yaw + (p.kind === 'bag' ? Math.PI / 2 : 0), 0)).setPosition(this.v.x, this.v.y, this.v.z);
    return true;
  }

  /** The lead: from the hand to the collar, hanging a little. Returns the corners written. */
  private lead(p: Prop, o: number): number {
    const elbow = p.ped!.npcElbow(1);
    if (!elbow) return 0;
    elbow.updateWorldMatrix(true, false);
    const a = new THREE.Vector3(0, -0.3, 0).applyMatrix4(elbow.matrixWorld), k = collarOf(p.seed % 36), b = new THREE.Vector3(0, k.y, k.z).applyMatrix4(this.m);
    const mid = a.clone().add(b).multiplyScalar(0.5); mid.y -= 0.1;
    const P = this.pos.array as Float32Array, N = this.nrm.array as Float32Array, C = this.col.array as Float32Array, w = 0.007;
    let i = o * 3;
    const put = (v: THREE.Vector3, x: number, y: number, nx: number, ny: number, nz: number): void => { P[i] = v.x + x; P[i + 1] = v.y + y; P[i + 2] = v.z; N[i] = nx; N[i + 1] = ny; N[i + 2] = nz; C[i] = 0.035; C[i + 1] = 0.03; C[i + 2] = 0.03; i += 3; };
    for (const [u, v] of [[a, mid], [mid, b]] as const) for (const [x0, y0, x1, y1, nx, ny] of [[-w, -w, w, w, 0.7, -0.7], [w, w, -w, -w, -0.7, 0.7], [-w, w, w, -w, 0.7, 0.7], [w, -w, -w, w, -0.7, -0.7]] as const) { put(u, x0, y0, nx, ny, 0); put(u, x1, y1, nx, ny, 0); put(v, x1, y1, nx, ny, 0); put(u, x0, y0, nx, ny, 0); put(v, x1, y1, nx, ny, 0); put(v, x0, y0, nx, ny, 0); }
    return (i / 3) - o;
  }

  private write(t: Template, o: number): void {
    const m = this.m.elements, P = this.pos.array as Float32Array, N = this.nrm.array as Float32Array;
    for (let i = 0, k = o * 3; i < t.n * 3; i += 3, k += 3) {
      const x = t.pos[i], y = t.pos[i + 1], z = t.pos[i + 2], a = t.nrm[i], b = t.nrm[i + 1], c = t.nrm[i + 2];
      P[k] = m[0] * x + m[4] * y + m[8] * z + m[12]; P[k + 1] = m[1] * x + m[5] * y + m[9] * z + m[13]; P[k + 2] = m[2] * x + m[6] * y + m[10] * z + m[14];
      N[k] = m[0] * a + m[4] * b + m[8] * c; N[k + 1] = m[1] * a + m[5] * b + m[9] * c; N[k + 2] = m[2] * a + m[6] * b + m[10] * c;
    }
    (this.col.array as Float32Array).set(t.col, o * 3);
  }

  dispose(): void { this.list.length = 0; this.mesh.removeFromParent(); this.geo.dispose(); (this.mesh.material as THREE.Material).dispose(); }
}
