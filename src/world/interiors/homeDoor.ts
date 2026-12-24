/**
 * FRONTS: the player's front door as seen from the street: a stone surround with a step, a panelled wooden door under a transom,
 * two lanterns and a short green awning (the tutorial and the first-spawn hint call home "the green awning") with one small sign.
 * All of it is ONE vertex-coloured mesh plus the sign plane: 2 draws. Every layer sits at its own depth, so no two faces share a plane.
 */
import * as THREE from 'three';
import type { DoorDef } from './defs';
import { Batch, doorMatrix } from '../venues/exterior';

const STONE = '#8f8069', STONE_LIGHT = '#a3937a', WOOD = '#4a2a1a', WOOD_LIGHT = '#63391f', RECESS = '#1c1612', GLASS = '#33434c', BRASS = '#b8934a', IRON = '#1d1d1f';
const CLOTH = '#24573d', CLOTH_DARK = '#1b4530';

let mat: THREE.MeshStandardMaterial | null = null;

/** the awning cloth: a slope, a hanging front edge and two cheeks */
function awning(m: THREE.Matrix4): THREE.BufferGeometry[] {
  const W = 1.12, y0 = 3.12, y1 = 2.74, y2 = 2.44, v0 = 0.05, v1 = 1.0, n = 7;
  const out: THREE.BufferGeometry[] = [];
  const quad = (a: number[], b: number[], c: number[], d: number[], color: string): void => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([...a, ...b, ...c, ...d]), 3));
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(8), 2));
    const k = new THREE.Color(color);
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array([k.r, k.g, k.b, k.r, k.g, k.b, k.r, k.g, k.b, k.r, k.g, k.b]), 3));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    g.computeVertexNormals();
    g.applyMatrix4(m);
    out.push(g);
  };
  for (let i = 0; i < n; i++) {
    const a = -W + (2 * W * i) / n, b = -W + (2 * W * (i + 1)) / n, c = i % 2 ? CLOTH_DARK : CLOTH;
    quad([a, y1, v1], [b, y1, v1], [b, y0, v0], [a, y0, v0], c);
    quad([a, y2, v1], [b, y2, v1], [b, y1, v1], [a, y1, v1], c);
  }
  quad([-W, y1, v0], [-W, y1, v1], [-W, y1, v1], [-W, y0, v0], CLOTH_DARK);
  quad([W, y1, v1], [W, y1, v0], [W, y0, v0], [W, y1, v1], CLOTH_DARK);
  return out;
}

/** `sign`: the lit sign material of the little HOME board on the awning's edge */
export function buildHomeDoor(door: DoorDef, sign: THREE.Material): THREE.Group {
  const M = doorMatrix(door), g = new THREE.Group(), s = new Batch(M);
  const b = (w: number, h: number, d: number, c: string, u: number, y: number, v: number): void => s.box(w, h, d, c, u, y, v, false);
  b(2.3, 0.1, 0.5, STONE_LIGHT, 0, 0.02, 0.22);                       // step
  b(1.3, 2.66, 0.1, RECESS, 0, 1.33, 0.0);                            // the dark of the opening, face at 0.05
  for (const e of [-1, 1]) {
    b(0.28, 2.42, 0.26, STONE, e * 0.76, 1.29, 0.06);                 // pilaster
    b(0.36, 0.34, 0.32, STONE_LIGHT, e * 0.76, 0.2, 0.08);            // its foot
    b(0.36, 0.14, 0.32, STONE_LIGHT, e * 0.76, 2.5, 0.08);            // its head
    b(0.12, 0.28, 0.12, '#e9cf95', e * 1.22, 1.98, 0.17);             // lantern: glass, cap, foot, arm
    b(0.18, 0.05, 0.18, IRON, e * 1.22, 2.145, 0.17);
    b(0.15, 0.04, 0.15, IRON, e * 1.22, 1.82, 0.17);
    b(0.04, 0.04, 0.14, IRON, e * 1.22, 2.2, 0.08);
  }
  b(1.94, 0.34, 0.3, STONE, 0, 2.74, 0.07);                           // lintel
  // the door: a slab, then stiles and rails standing 2 cm proud of it, glass above and wood panels below
  b(1.12, 2.1, 0.06, WOOD, 0, 1.12, 0.06);                            // face at 0.09
  for (const e of [-1, 1]) b(0.14, 2.1, 0.05, WOOD_LIGHT, e * 0.49, 1.12, 0.085); // face at 0.11
  for (const [y, h] of [[0.2, 0.26], [0.95, 0.2], [2.1, 0.14]] as const) b(0.84, h, 0.05, WOOD_LIGHT, 0, y, 0.085);
  b(0.1, 0.98, 0.05, WOOD_LIGHT, 0, 1.54, 0.085);
  b(0.1, 0.52, 0.05, WOOD_LIGHT, 0, 0.59, 0.085);
  for (const e of [-1, 1]) { b(0.35, 0.96, 0.02, GLASS, e * 0.225, 1.54, 0.086); b(0.25, 0.4, 0.02, WOOD_LIGHT, e * 0.235, 0.59, 0.09); } // faces at 0.096, 0.1
  b(1.12, 0.05, 0.12, STONE_LIGHT, 0, 2.2, 0.08);                     // transom bar and light
  b(1.06, 0.3, 0.04, '#9c8252', 0, 2.38, 0.055);
  for (const u of [-0.27, 0, 0.27]) b(0.04, 0.3, 0.03, WOOD, u, 2.38, 0.075);
  b(0.3, 0.055, 0.02, BRASS, 0, 0.96, 0.115);                         // mail slot, knob, kick plate
  b(0.07, 0.07, 0.07, BRASS, 0.49, 1.08, 0.14);
  b(0.8, 0.14, 0.012, BRASS, 0, 0.19, 0.122);
  s.geos.push(...awning(M));
  for (const e of [-1, 1]) b(0.03, 0.03, 0.95, IRON, e * 1.08, 2.7, 0.52);
  mat ??= Object.assign(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, side: THREE.DoubleSide }), { name: 'home-door' });
  const body = new THREE.Mesh(s.merged()!, mat);
  body.name = 'home-front'; body.receiveShadow = true;
  g.add(body);
  const p = new Batch(M);
  p.plane(0.96, 0.24, 0, 2.59, 1.012);
  const board = new THREE.Mesh(p.merged()!, sign);
  board.name = 'home-sign';
  g.add(board);
  return g;
}
