/**
 * INSIDE2: the roof of Pistachio Arms. Not a room off the map: the player stands on the built landmark in the street world, drawn at
 * roof height (`setGroundOver`), so the street, the neighbours and the sky are the real ones. While he is up there the building's solid
 * footprint is swapped for its outline, and walls of his own keep him off the edges. Leaving (by any road) puts the footprint back.
 */
import * as THREE from 'three';
import { setGroundOver } from '@/world/Ground';
import type { Body2D, IWorld2D, Polygon } from '../../types';
import type { Room, RoomDeps, Spot } from '../rooms';
import { ShopKit } from '../shops/kit';
import { basic } from '../parts';
import { ARMS_ATLAS } from './atlas';
import { ARMS } from './geometry';
import { rod } from './shell';
import { VIEW } from './lines';

const R = ARMS.roof;
export const ROOF = { origin: { x: (R.minX + R.maxX) / 2, z: (R.minZ + R.maxZ) / 2 }, w: R.maxX - R.minX, d: R.maxZ - R.minZ, h: 3 } as const;
/** the walk keeps this far inside the edges */
const EDGE = 0.25;

let lit: THREE.MeshLambertMaterial | null = null;

/** takes the landmark's footprint off the plane while someone stands on it, and puts it back exactly */
function footprintSwap(world: IWorld2D): { open(): void; close(): void } {
  let held: Body2D[] | null = null;
  const t = ARMS.trio;
  return {
    open() {
      if (held) return;
      const found: Body2D[] = [];
      for (const b of world.bodies()) {
        if (!b.id.startsWith('lm:pistachio-arms:') || b.shape.kind !== 'polygon') continue;
        const xs = b.shape.points.map((p) => p.x + b.pos.x), zs = b.shape.points.map((p) => p.z + b.pos.z);
        if (Math.min(...xs) <= ROOF.origin.x && Math.max(...xs) >= ROOF.origin.x && Math.min(...zs) <= ROOF.origin.z && Math.max(...zs) >= ROOF.origin.z) found.push(b);
      }
      held = found;
      for (const b of found) world.removeBody(b.id);
      const c = [{ x: t.minX, z: t.minZ }, { x: t.maxX, z: t.minZ }, { x: t.maxX, z: t.maxZ }, { x: t.minX, z: t.maxZ }];
      for (let i = 0; i < 4; i++) world.addStatic({ kind: 'segment', a: c[i], b: c[(i + 1) % 4] }, { x: 0, z: 0 }, `arms-outline${i}`);
    },
    close() {
      if (!held) return;
      for (let i = 0; i < 4; i++) world.removeBody(`arms-outline${i}`);
      for (const b of held) world.addStatic(b.shape as Polygon, b.pos, b.id);
      held = null;
    },
  };
}

export function buildRoof(deps: RoomDeps): Room {
  const { w, d, origin } = ROOF, Y = R.y, hw = w / 2, hd = d / 2;
  const k = new ShopKit('arms-roof', deps, origin, ARMS_ATLAS);
  k.solid.dim = 1;
  k.col.walls(w - EDGE * 2, d - EDGE * 2);
  const local = (b: { minX: number; maxX: number; minZ: number; maxZ: number }) => ({ x: (b.minX + b.maxX) / 2 - origin.x, z: (b.minZ + b.maxZ) / 2 - origin.z, w: b.maxX - b.minX, d: b.maxZ - b.minZ });
  for (const b of ARMS.bulkheads) { const q = local(b); k.col.solid(q.x, q.z, q.w, q.d); k.blockers.push({ ...q, top: 2.9 }); }
  if (!k.phone) for (const b of ARMS.units) { const q = local(b); k.col.solid(q.x, q.z, q.w, q.d); }
  const box = (x: number, y: number, z: number, bw: number, bh: number, bd: number, c: string): void => k.box(x, y, z, bw, bh, bd, c, true);
  // ---- the parapet: a coping and a painted rail on all four sides
  for (const [x, z, len, along] of [[0, hd - 0.07, w, 'x'], [0, -hd + 0.07, w, 'x'], [-hw + 0.07, 0, d, 'z'], [hw - 0.07, 0, d, 'z']] as const) {
    const ax = along === 'x';
    box(x, 0, z, ax ? len : 0.14, 0.34, ax ? 0.14 : len, '#b9b7ae'); box(x, 0.34, z, ax ? len : 0.22, 0.05, ax ? 0.22 : len, '#d2cfc4');
    box(x, 1.02, z, ax ? len : 0.06, 0.05, ax ? 0.06 : len, '#57606a'); box(x, 0.7, z, ax ? len : 0.035, 0.03, ax ? 0.035 : len, '#57606a');
    const n = Math.round(len / 1.45);
    for (let i = 0; i <= n; i++) { const s = -len / 2 + 0.05 + ((len - 0.1) * i) / n; box(x + (ax ? s : 0), 0.38, z + (ax ? 0 : s), 0.05, 0.66, 0.05, '#57606a'); }
  }
  // ---- the steel door on the middle bulkhead's west face
  const bh = local(ARMS.bulkheads[1]), face = bh.x - bh.w / 2 - 0.02;
  k.face(face, 1.12, bh.z + 0.7, 1.12, 2.24, 'e', '#43484c'); k.face(face - 0.012, 1.08, bh.z + 0.7, 0.96, 2.14, 'e', '#7d868c');
  for (const y of [0.35, 1.75]) k.face(face - 0.018, y, bh.z + 0.7, 0.92, 0.06, 'e', '#5b6368');
  k.face(face - 0.022, 1.05, bh.z + 0.36, 0.1, 0.18, 'e', '#d0d3d6'); box(face - 0.22, 0, bh.z + 0.7, 0.42, 0.06, 1.2, '#8f8c82'); box(face - 0.06, 2.4, bh.z + 0.7, 0.12, 0.14, 0.2, '#2b2b2d');
  // ---- tar patches, seams, a puddle that keeps the sky
  for (let x = -hw + 2.2; x < hw; x += 2.2) k.flat(x, 0.012, 0, 0.03, d - 0.4, '#8b8b86');
  for (const [x, z, pw, pd] of [[-7.6, 3.9, 1.5, 0.8], [6.2, -3.3, 1.1, 1.6], [9.4, 2.6, 0.7, 0.9], [-4.6, -4.1, 1.9, 0.6]] as const) k.flat(x, 0.014, z, pw, pd, '#4a4845');
  for (const [r, c] of [[0.75, '#56585a'], [0.5, '#687784']] as const) for (let i = 0; i < 9; i++) { const a = (i / 9) * 6.283, b = ((i + 1) / 9) * 6.283, cx = 0.6, cz = 4.0, y = 0.016 + (0.85 - r) * 0.012; k.solid.tri([cx, y, cz], [cx + Math.cos(b) * r, y, cz + Math.sin(b) * r * 0.55], [cx + Math.cos(a) * r, y, cz + Math.sin(a) * r * 0.55], c, 2); }
  // ---- two lawn chairs facing the street, a milk crate between them
  const chair = (x: number, z: number, c: string): void => {
    for (const sx of [-0.27, 0.27]) { rod(k, x + sx, 0, z - 0.3, 0.42, z + 0.22, 0.035, '#c9ccd0'); rod(k, x + sx, 0, z + 0.28, 0.42, z - 0.22, 0.035, '#c9ccd0'); rod(k, x + sx, 0.4, z - 0.22, 1.02, z - 0.46, 0.035, '#c9ccd0'); box(x + sx, 0.6, z - 0.02, 0.06, 0.035, 0.46, '#c9ccd0'); }
    for (let i = 0; i < 4; i++) box(x, 0.4, z - 0.18 + i * 0.12, 0.54, 0.02, 0.09, i % 2 ? '#e6e2d4' : c);
    for (let i = 0; i < 4; i++) box(x, 0.56 + i * 0.12, z - 0.29 - i * 0.047, 0.54, 0.09, 0.02, i % 2 ? '#e6e2d4' : c);
    k.col.solid(x, z - 0.05, 0.6, 0.6); k.contact(x, z, 0.5, 0.5);
  };
  chair(2.4, 4.2, '#2f7f6a'); chair(3.85, 4.2, '#b0563c');
  box(3.12, 0, 4.35, 0.36, 0.32, 0.36, '#c2402f'); box(3.12, 0.32, 4.35, 0.4, 0.02, 0.4, '#a3341f'); k.cyl(3.05, 4.3, 0.04, 0.34, 0.46, '#d8d5ca'); box(3.2, 0.34, 4.42, 0.14, 0.02, 0.1, '#5a4a3a');
  // cooler, a taped speaker, a lost flip-flop, a tennis ball, a cigarette tin, the extension cord
  box(5.0, 0, 4.5, 0.62, 0.34, 0.4, '#2e6fb0'); box(5.0, 0.34, 4.5, 0.66, 0.08, 0.44, '#e9e6dc'); k.col.solid(5.0, 4.5, 0.62, 0.4);
  box(1.35, 0, 4.7, 0.34, 0.24, 0.2, '#26262a'); box(1.35, 0.1, 4.59, 0.36, 0.05, 0.01, '#c9a24a'); for (const sx of [-0.09, 0.09]) k.cyl(1.35 + sx, 4.6, 0.05, 0.1, 0.2, '#57575c');
  box(-0.9, 0.012, 3.7, 0.12, 0.02, 0.26, '#d9a72a'); k.ball(6.4, 0.05, 3.4, 0.045, '#c6d63a'); box(3.45, 0.012, 4.75, 0.09, 0.04, 0.06, '#8a8f93');
  for (const [x, z, pw, pd] of [[1.35, 3.4, 0.03, 2.4], [-0.65, 2.2, 4.0, 0.03]] as const) box(x, 0.012, z, pw, 0.015, pd, '#d2702c');
  // ---- tomato pots and a herb box along the west rail
  for (let i = 0; i < 4; i++) {
    const x = -hw + 0.6, z = 1.0 + i * 0.95;
    k.cyl(x, z, 0.22, 0, 0.36, i % 2 ? '#a4603c' : '#8d5238'); rod(k, x, 0.36, z, 1.15, z, 0.025, '#8a6f45');
    for (const [dx, dy, dz, r] of [[0, 0.55, 0, 0.19], [0.08, 0.76, 0.07, 0.13], [-0.06, 0.92, -0.05, 0.1]] as const) k.ball(x + dx, dy, z + dz, r, '#4f7440');
    for (const [dx, dy, dz] of [[0.17, 0.55, 0.05], [0.12, 0.74, -0.08], [0.02, 0.62, 0.19]] as const) k.ball(x + dx, dy, z + dz, 0.045, '#c23a28');
    k.col.solid(x, z, 0.44, 0.44);
  }
  // ---- back strip: skylight, vents under mushroom caps, a dish, the brick chimney, pigeons
  box(1.4, 0, -3.6, 1.7, 0.3, 1.2, '#8c8880'); box(1.4, 0.3, -3.6, 1.55, 0.06, 1.05, '#a9c6d6'); box(1.4, 0.36, -3.6, 0.05, 0.02, 1.05, '#55646c'); k.col.solid(1.4, -3.6, 1.7, 1.2);
  for (const [x, z, vh] of [[-6.4, -3.2, 0.5], [-5.9, -4.0, 0.34], [4.2, -2.6, 0.62], [9.0, -4.1, 0.45]] as const) { k.cyl(x, z, 0.09, 0, vh, '#9aa0a3'); k.cyl(x, z, 0.19, vh, vh + 0.09, '#b4b9bc', 8); k.col.solid(x, z, 0.3, 0.3); }
  box(-9.6, 0, -3.8, 0.9, 1.5, 0.7, '#8d5b48'); box(-9.6, 1.5, -3.8, 1.02, 0.1, 0.82, '#b9b7ae'); k.col.solid(-9.6, -3.8, 0.9, 0.7);
  rod(k, 8.0, 0, -4.4, 0.8, -4.4, 0.06, '#57606a'); for (let i = 0; i < 10; i++) { const a = (i / 10) * 6.283, b = ((i + 1) / 10) * 6.283; const at = (t: number): [number, number, number] => [8.0 + Math.cos(t) * 0.42, 0.95 + Math.sin(t) * 0.42, -4.3 + Math.sin(t) * 0.1]; k.solid.tri([8.0, 0.95, -4.42], at(a), at(b), '#cfd2d4', 2); k.solid.tri([8.0, 0.95, -4.42], at(b), at(a), '#8d9294', 2); }
  for (const [x, z, s] of [[-1.6, -5.25, 1], [-1.1, -5.28, 0.9], [4.9, 5.32, 1]] as const) { const y = z > 0 ? 1.07 : 1.07; k.ball(x, y + 0.08, z, 0.09 * s, '#7c828a'); k.ball(x + 0.07, y + 0.19, z, 0.045 * s, '#5f6670'); box(x - 0.1, y + 0.05, z, 0.1, 0.03, 0.05, '#4d535c'); }
  // ---- string lights between two poles, over the chairs
  const bulbs: THREE.Vector3[] = [];
  const P: Array<[number, number, number]> = [[-1.5, 3.25, 3.05], [1.6, 3.1, 5.2], [5.9, 3.25, 3.1]];
  for (const [x, y, z] of [P[0], P[2]]) { box(x, 0, z, 0.07, y, 0.07, '#5a4a3a'); box(x, 0, z, 0.3, 0.14, 0.3, '#8c8880'); k.col.solid(x, z, 0.2, 0.2); }
  box(P[1][0], 0.38, P[1][2], 0.06, P[1][1] - 0.38, 0.06, '#57606a');
  for (let s = 0; s < 2; s++) {
    const a = P[s], b = P[s + 1], n = 9;
    let px = a[0], py = a[1], pz = a[2];
    for (let i = 1; i <= n; i++) {
      const t = i / n, x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t - Math.sin(Math.PI * t) * 0.35, z = a[2] + (b[2] - a[2]) * t;
      k.solid.quad([px, py, pz], [x, y, z], [x, y - 0.018, z], [px, py - 0.018, pz], '#222224', 2);
      k.solid.quad([x, y, z], [px, py, pz], [px, py - 0.018, pz], [x, y - 0.018, z], '#222224', 2);
      if (i < n) bulbs.push(new THREE.Vector3(x, y - 0.08, z));
      px = x; py = y; pz = z;
    }
  }

  lit ??= new THREE.MeshLambertMaterial({ vertexColors: true });
  const group = new THREE.Group(); group.name = 'interior-arms-roof-root';
  const inner = k.finish(deps.materials, lit); inner.position.y = Y; group.add(inner);
  // bulbs: unlit, so they burn at night; with them a warm patch on the deck under each
  const bulbMat = new THREE.MeshBasicMaterial({ color: '#b9ab86' });
  const bulbGeo = new THREE.OctahedronGeometry(0.038);
  const bulbMesh = new THREE.InstancedMesh(bulbGeo, bulbMat, bulbs.length);
  const m = new THREE.Matrix4();
  bulbs.forEach((p, i) => bulbMesh.setMatrixAt(i, m.makeTranslation(p.x, p.y, p.z)));
  inner.add(bulbMesh);
  const glowPos: number[] = [], glowCol: number[] = [];
  for (const p of bulbs) for (let i = 0; i < 8; i++) {
    const a = (i / 8) * 6.283, b = ((i + 1) / 8) * 6.283, r = 0.85;
    glowPos.push(p.x, 0.02, p.z, p.x + Math.cos(b) * r, 0.02, p.z + Math.sin(b) * r, p.x + Math.cos(a) * r, 0.02, p.z + Math.sin(a) * r);
    glowCol.push(0.16, 0.1, 0.04, 0, 0, 0, 0, 0, 0);
  }
  const glowGeo = new THREE.BufferGeometry();
  glowGeo.setAttribute('position', new THREE.Float32BufferAttribute(glowPos, 3)); glowGeo.setAttribute('color', new THREE.Float32BufferAttribute(glowCol, 3));
  const glow = new THREE.Mesh(glowGeo, basic({ vertexColors: true, additive: true })); glow.name = 'glow';
  inner.add(glow);
  const night = (): boolean => { const h = deps.getHour?.() ?? 15; return h < 6.25 || h >= 18.25; };
  let was: boolean | null = null;
  const light = (): void => { const n = night(); if (n === was) return; was = n; bulbMat.color.set(n ? '#ffe2a0' : '#b9ab86'); bulbMat.color.multiplyScalar(n ? 2.2 : 1); glow.visible = n; };
  light();

  const swap = footprintSwap(deps.world);
  let v = 0;
  const spots: Spot[] = [
    { id: 'inside', kind: 'go', x: face - 0.5, z: bh.z + 0.7, r: 0.85, label: 'Back inside', to: 'arms:stair', at: { x: -0.45, z: -2.2, heading: Math.PI } },
    { id: 'sit', kind: 'wait', x: 3.12, z: 3.55, r: 0.95, label: 'Sit a while (an hour passes)', hours: 1, seat: { x: 2.4, z: 4.15, heading: Math.PI, y: 0.42 }, say: 'You take a lawn chair. An hour goes by without asking you for anything.' },
    { id: 'view', kind: 'use', x: -4.0, z: hd - 0.7, r: 1.2, label: 'Look over the rail', use: (a) => a.say(VIEW[v++ % VIEW.length]) },
  ];
  const inside = (x: number, z: number): number | null => (x >= R.minX && x <= R.maxX && z >= R.minZ && z <= R.maxZ ? Y : null);
  return {
    id: 'arms:roof', group, spawn: { x: -4.0, z: 1.9, heading: Math.PI }, dancers: 0, spots,
    camera: { minX: -hw - 2, maxX: hw + 2, minZ: -hd - 2, maxZ: hd + 2, ceil: 12, dist: 3.7, height: 2.55, look: 1.35, fov: 64, blockers: k.blockers, floorAt: () => Y, peek: { minX: -hw, maxX: hw, minZ: -hd, maxZ: hd } },
    enter() { swap.open(); setGroundOver(inside); light(); },
    leave() { swap.close(); setGroundOver(null); },
    update() { light(); },
  };
}
