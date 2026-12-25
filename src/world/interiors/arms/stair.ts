/**
 * INSIDE2: the stair hall. One flight you really walk up (the drawn height follows the treads: `setGroundOver`), a landing at each end,
 * the switchback above seen but not walked, doors that stay shut.
 */
import { Rng } from '@/core/Rng';
import { setGroundOver } from '@/world/Ground';
import type { Room, RoomDeps, Spot } from '../rooms';
import { ShopKit } from '../shops/kit';
import { ARMS_ATLAS } from './atlas';
import { bike, paintedWalls, rod, tileFloor } from './shell';
import { MUSIC } from './lines';

export const STAIR = { origin: { x: 3600, z: 3340 }, w: 2.6, d: 6, h: 4.9, rise: 1.6, z0: 1.2, z1: -1.6 } as const;

/** floor height in the stair hall, in its own coordinates */
export function stairFloor(z: number): number {
  const { z0, z1, rise } = STAIR;
  return z >= z0 ? 0 : z <= z1 ? rise : (rise * (z0 - z)) / (z0 - z1);
}

export function buildStair(deps: RoomDeps): Room {
  const { w, d, h, rise, z0, z1, origin } = STAIR, rng = new Rng(4122);
  const k = new ShopKit('arms-stair', deps, origin, ARMS_ATLAS);
  k.col.walls(w, d);
  k.col.solid(w / 4, (z0 + z1) / 2, w / 2, z0 - z1); // beside the flight: under the next one
  paintedWalls(k, w, d, h);
  tileFloor(k, rng, w, d, 0.26, z0, d / 2);
  // the flight
  const n = 9, run = (z0 - z1) / n;
  for (let i = 0; i < n; i++) {
    const zc = z0 - (i + 0.5) * run, top = stairFloor(zc);
    k.box(-w / 4, 0, zc, w / 2, top, run, i % 2 ? '#86827a' : '#918d84');
    k.box(-w / 4, top, zc + run / 2 - 0.03, w / 2, 0.012, 0.05, '#b8a25c');
  }
  // the upper landing, on its own block
  k.box(0, 0, (z1 - d / 2) / 2, w, rise - 0.02, z1 + d / 2, '#77736a');
  tileFloor(k, rng, w, d, 0.26, -d / 2, z1, rise);
  // the dado again round the upper landing, and a window that looks at nothing much
  for (const [x, z, len, f] of [[0, -d / 2 + 0.008, w, 's'], [-w / 2 + 0.008, (z1 - d / 2) / 2, z1 + d / 2, 'e'], [w / 2 - 0.008, (z1 - d / 2) / 2, z1 + d / 2, 'w']] as const) {
    k.face(x, rise + 0.6, z, len, 1.2, f, '#6f8a74', f === 's' ? 1 : 0.86); k.face(x + (f === 'e' ? 0.004 : f === 'w' ? -0.004 : 0), rise + 1.22, z + (f === 's' ? 0.004 : 0), len, 0.05, f, '#4d6354');
  }
  k.face(-w / 2 + 0.014, 2.15, 0.2, 1.0, 1.3, 'e', '#5a5348'); k.face(-w / 2 + 0.02, 2.15, 0.2, 0.86, 1.16, 'e', '#b9d4e4', 1.6); k.face(-w / 2 + 0.026, 2.15, 0.2, 0.05, 1.16, 'e', '#5a5348'); k.face(-w / 2 + 0.028, 2.1, 0.2, 0.86, 0.05, 'e', '#5a5348');
  // painted pipe handrail up the open side, and newels
  for (let i = 0; i <= 4; i++) { const z = z0 - (i / 4) * (z0 - z1), y = stairFloor(z); k.box(0, y, z, 0.05, 0.95, 0.05, '#3d4a40'); }
  rod(k, 0, 0.95, z0, rise + 0.95, z1, 0.06, '#5a3f2a'); rod(k, 0, 0.55, z0, rise + 0.55, z1, 0.035, '#3d4a40');
  // the flight above, going back the other way: underside, treads' edges and its rail
  k.solid.quad([0, rise - 0.12, z1], [w / 2, rise - 0.12, z1], [w / 2, 2 * rise - 0.12, z0], [0, 2 * rise - 0.12, z0], '#a8a28e', 0.7);
  k.solid.quad([0, 2 * rise - 0.12, z0], [w / 2, 2 * rise - 0.12, z0], [w / 2, rise - 0.12, z1], [0, rise - 0.12, z1], '#8c877a', 1);
  rod(k, 0.02, rise - 0.12, z1, 2 * rise - 0.12, z0, 0.14, '#6b665b');
  rod(k, 0.02, rise + 0.9, z1, 2 * rise + 0.9, z0, 0.06, '#5a3f2a');
  for (let i = 1; i < 6; i++) { const t = i / 6; k.box(0.02, rise + rise * t - 0.1, z1 + (z0 - z1) * t, 0.04, 1.0, 0.04, '#3d4a40'); }
  // under it: a folded stroller and a plant somebody forgot
  k.box(0.75, 0.0, 0.55, 0.5, 0.12, 0.7, '#2c3340'); rod(k, 0.6, 0.12, 0.3, 0.95, 0.75, 0.045, '#8d9294'); rod(k, 0.9, 0.12, 0.3, 0.95, 0.75, 0.045, '#8d9294'); k.box(0.75, 0.93, 0.75, 0.34, 0.05, 0.05, '#222');
  k.cyl(0.95, -0.85, 0.17, 0, 0.32, '#9c5a3c'); for (const [x, y, z] of [[0.95, 0.48, -0.85], [0.85, 0.62, -0.8], [1.05, 0.56, -0.92]] as const) k.ball(x, y, z, 0.11, '#7a7a3e');
  // ---- doors to flats: shut, no numbers; a doormat each, no two alike
  const door = (x: number, y: number, z: number, f: 'e' | 'w', color: string): void => {
    const s = f === 'w' ? -1 : 1;
    k.face(x + s * 0.012, y + 1.08, z, 1.02, 2.16, f, '#3b352c'); k.face(x + s * 0.018, y + 1.05, z, 0.9, 2.08, f, color);
    for (const [py, ph] of [[1.55, 0.62], [0.6, 0.72]]) k.face(x + s * 0.024, y + py, z, 0.56, ph, f, color, 0.86);
    k.face(x + s * 0.03, y + 1.5, z, 0.04, 0.04, f, '#d8c48a'); k.face(x + s * 0.03, y + 1.02, z + (f === 'w' ? -0.32 : 0.32), 0.07, 0.07, f, '#d8c48a');
  };
  door(w / 2, 0, 2.05, 'w', '#7a3b32'); door(-w / 2, rise, -2.3, 'e', '#2f4a5c');
  k.flat(w / 2 - 0.3, 0.014, 2.05, 0.4, 0.75, '#8a6f45'); for (let i = -2; i <= 2; i++) k.flat(w / 2 - 0.3, 0.016, 2.05 + i * 0.14, 0.4, 0.05, '#4c3a24');
  k.flat(-w / 2 + 0.3, rise + 0.014, -2.3, 0.36, 0.55, '#56704a'); k.flat(-w / 2 + 0.3, rise + 0.016, -2.3, 0.2, 0.34, '#d6c9a0');
  // shoes by the downstairs door
  for (const [x, z, c] of [[1.12, 1.42, '#e6e2d8'], [1.12, 1.58, '#e6e2d8'], [1.1, 2.72, '#4a3426']] as const) k.box(x, 0, z, 0.26, 0.09, 0.11, c);
  // ---- the way down behind, the way up ahead
  k.face(-0.3, 1.05, d / 2 - 0.012, 1.1, 2.1, 'n', '#4b463d'); k.label('exit', -0.3, 2.35, d / 2 - 0.016, 0.45, 0.17, 'n');
  k.face(-0.45, rise + 1.08, -d / 2 + 0.012, 1.08, 2.16, 's', '#4a4f52'); k.face(-0.45, rise + 1.05, -d / 2 + 0.018, 0.94, 2.06, 's', '#8b949a');
  k.box(-0.14, rise + 1.0, -d / 2 + 0.07, 0.06, 0.2, 0.1, '#c9ccd0'); for (const y of [0.3, 1.8]) k.face(-0.45, rise + y, -d / 2 + 0.024, 0.9, 0.05, 's', '#666e74');
  k.label('roof', -0.45, rise + 2.35, -d / 2 + 0.02, 0.9, 0.22, 's');
  // radiator, extinguisher, a bike on the landing
  for (let i = 0; i < 7; i++) k.box(0.35 + i * 0.1, rise + 0.12, -d / 2 + 0.1, 0.06, 0.55, 0.1, '#c9c4b2');
  k.cyl(1.17, -1.75, 0.08, rise + 0.55, rise + 1.0, '#b3291f'); k.box(1.17, rise + 1.0, -1.75, 0.04, 0.08, 0.04, '#222');
  bike(k, 1.1, -2.35, '#a84a2a', rise); k.col.solid(1.1, -2.35, 0.3, 1.2);
  // light: a dome on each landing and the skylight
  k.box(0.65, 2.9, 2.2, 0.3, 0.05, 0.3, '#fff0c4', true);
  k.box(0, h - 0.03, -1.9, 1.5, 0.02, 1.5, '#cfe4ef', true); k.box(0, h - 0.045, -1.9, 0.05, 0.02, 1.5, '#55646c'); k.box(0, h - 0.045, -1.9, 1.5, 0.02, 0.05, '#55646c');
  k.glass.quad([-0.75, rise + 0.02, -1.6], [0.75, rise + 0.02, -1.6], [0.45, rise + 0.02, -2.9], [-0.45, rise + 0.02, -2.9], '#fff6d0', 2);

  let m = 0;
  const spots: Spot[] = [
    { id: 'down', kind: 'go', x: -0.5, z: d / 2 - 0.4, r: 0.8, label: 'Down to the lobby', to: 'arms:lobby', at: { x: -0.7, z: -0.45, heading: Math.PI } },
    { id: 'music', kind: 'use', x: 0.75, z: 2.05, r: 0.7, label: 'Listen at the door', use: (a) => a.say(MUSIC[m++ % MUSIC.length]) },
    { id: 'roof', kind: 'go', x: -0.45, z: -d / 2 + 0.6, r: 0.9, label: 'Open the roof door', to: 'arms:roof', at: { x: -4.0, z: 1.9, heading: Math.PI } },
  ];
  const floor = (_x: number, z: number): number => stairFloor(z);
  return {
    id: 'arms:stair', group: k.finish(deps.materials), spawn: { x: -0.65, z: 2.1, heading: 0 }, dancers: 0, spots,
    camera: { minX: -w / 2, maxX: w / 2, minZ: -d / 2, maxZ: d / 2, ceil: 3.1, dist: 2.3, height: 2.3, look: 1.2, fov: 70, blockers: k.blockers, floorAt: floor },
    enter() { setGroundOver((x, z) => (Math.abs(x - origin.x) <= w / 2 && Math.abs(z - origin.z) <= d / 2 ? stairFloor(z - origin.z) : null)); },
    leave() { setGroundOver(null); },
    update(t) { k.idle(t); },
  };
}
