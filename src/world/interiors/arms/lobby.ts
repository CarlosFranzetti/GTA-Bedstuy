/** INSIDE2: the lobby of Pistachio Arms: vestibule, blank mailboxes, buzzer, parcels, a bike and the foot of the stair. */
import { Rng } from '@/core/Rng';
import type { Room, RoomDeps, Spot } from '../rooms';
import { uvOf } from '../shops/atlas';
import { ShopKit } from '../shops/kit';
import { ARMS_ATLAS } from './atlas';
import { tileFloor, paintedWalls, bike } from './shell';
import { BUZZ, HELLO, NOTICE, PARCELS } from './lines';

export const LOBBY = { origin: { x: 3600, z: 3280 }, w: 4, d: 5, h: 3 } as const;

export function buildLobby(deps: RoomDeps): Room {
  const { w, d, h, origin } = LOBBY, rng = new Rng(4121);
  const k = new ShopKit('arms-lobby', deps, origin, ARMS_ATLAS);
  k.col.walls(w, d);
  tileFloor(k, rng, w, d, 0.25);
  paintedWalls(k, w, d, h);
  // ---- the vestibule: a second door frame, propped open, glass either side
  const vz = 1.25;
  for (const s of [-1, 1]) {
    k.box(s * 0.9, 0, vz, 0.06, 2.0, 0.07, '#8a7460');
    k.box(s * 1.46, 0, vz, 1.08, 0.85, 0.05, '#8a7460');
    k.box(s * 1.46, 1.97, vz, 1.08, 0.04, 0.06, '#8a7460');
    k.pane(s * 1.46, 1.41, vz, 1.08, 1.12, 's'); k.pane(s * 1.46, 1.41, vz, 1.08, 1.12, 'n');
    k.col.solid(s * 1.46, vz, 1.08, 0.06);
  }
  // the street door behind: wood, a tall wired light each leaf
  const z = d / 2 - 0.02;
  k.face(0, 1.15, z, 1.5, 2.3, 'n', '#4a3626');
  for (const s of [-0.36, 0.36]) { k.face(s, 1.4, z - 0.008, 0.46, 1.5, 'n', '#a9c2cf', 1.6); for (let i = -2; i <= 2; i++) k.face(s, 1.4 + i * 0.26, z - 0.012, 0.46, 0.012, 'n', '#55646c'); }
  k.box(0.08, 1.02, z - 0.05, 0.03, 0.28, 0.05, '#c9b36a');
  k.label('exit', 0, 2.5, z - 0.01, 0.55, 0.2, 'n');
  k.flat(0, 0.012, 2.0, 1.3, 0.6, '#3d3b36'); // the mat
  // ---- buzzer by the door, in the vestibule
  k.label('buzzer', w / 2 - 0.012, 1.35, 1.85, 0.36, 0.6, 'w');
  // menus and a flyer on the floor
  for (const [x, mz, key, rw] of [[-0.95, 2.05, 'menuA', 0.22], [-0.7, 1.75, 'menuB', 0.2], [-1.15, 1.6, 'menuA', 0.2], [0.85, 1.55, 'menuB', 0.22]] as const) {
    const [u0, v0, u1, v1] = uvOf(ARMS_ATLAS, key); const y = 0.014 + rw * 0.02, l = rw * 1.3;
    k.art.quad([x - rw / 2, y, mz + l / 2], [x + rw / 2, y + 0.002, mz + l / 2 - 0.04], [x + rw / 2, y, mz - l / 2], [x - rw / 2, y, mz - l / 2 + 0.04], 0xffffff, 0.9, [u0, v0, u1, v1]);
  }
  // ---- mailboxes on the west wall, blank
  k.box(-w / 2 + 0.05, 0.95, -0.15, 0.1, 0.9, 1.42, '#7a6438');
  k.label('mail', -w / 2 + 0.102, 1.4, -0.15, 1.36, 0.86, 'e');
  k.label('board', -w / 2 + 0.012, 1.55, 0.86, 0.46, 0.46, 'e');
  // ---- parcel shelf, parcels, an angry note; radiator under it
  k.box(w / 2 - 0.2, 0.9, 0.15, 0.4, 0.05, 1.3, '#6d5443');
  for (const [pz, pw, ph, c] of [[-0.3, 0.34, 0.26, '#a8825a'], [0.12, 0.28, 0.42, '#b9966a'], [0.55, 0.4, 0.14, '#8f7350']] as const) { k.box(w / 2 - 0.2, 0.95, pz, 0.3, ph, pw, c); k.face(w / 2 - 0.352, 0.95 + ph / 2, pz, 0.12, 0.07, 'w', '#e6e2d4'); }
  k.label('bin', w / 2 - 0.012, 1.72, 0.15, 0.34, 0.34, 'w');
  for (let i = 0; i < 9; i++) k.box(w / 2 - 0.09, 0.15, -0.3 + i * 0.1, 0.1, 0.55, 0.055, '#c9c4b2');
  k.block(w / 2 - 0.16, 0.15, 0.32, 1.3, 0.95);
  // ---- a bike leaning on the east wall
  bike(k, w / 2 - 0.2, -1.15, '#2f6f8f');
  k.block(w / 2 - 0.2, -1.15, 0.36, 1.25, 1.0);
  // ---- the stair going up, west corner: five treads and the dark it goes into
  for (let i = 0; i < 6; i++) { const sz = -1.0 - i * 0.25; k.box(-1.35, 0, sz - 0.125, 1.3, 0.18 * (i + 1), 0.25, i % 2 ? '#8c887e' : '#96928a'); k.box(-1.35, 0.18 * (i + 1), sz - 0.02, 1.3, 0.015, 0.04, '#b8a25c'); }
  k.col.solid(-1.35, -1.78, 1.3, 1.5);
  k.face(-1.35, (1.08 + h) / 2, -d / 2 + 0.014, 1.3, h - 1.08, 's', '#8d8674');
  for (let i = 0; i < 6; i++) k.face(-1.35, 1.25 + i * 0.3, -d / 2 + 0.018, 1.3, 0.04, 's', '#6b6556'); // the flight going on up into the dark
  for (let i = 0; i < 6; i++) k.box(-0.68, 0.18 * (i + 1), -1.12 - i * 0.25, 0.035, 0.9, 0.035, '#33302a');
  for (let i = 0; i < 5; i++) k.box(-0.68, 1.08 + 0.18 * i, -1.12 - i * 0.25 - 0.125, 0.06, 0.06, 0.3, '#5a3f2a');
  k.label('note', -w / 2 + 0.012, 1.55, -1.25, 0.4, 0.4, 'e');
  // ---- the back door to the yard
  k.face(1.0, 1.1, -d / 2 + 0.014, 1.0, 2.2, 's', '#59605a'); k.face(1.0, 1.5, -d / 2 + 0.02, 0.45, 0.6, 's', '#9fb7a0', 1.55);
  k.box(1.32, 1.0, -d / 2 + 0.05, 0.14, 0.05, 0.06, '#c9ccd0');
  // ---- ceiling dome
  k.cyl(0, -0.2, 0.28, h - 0.1, h - 0.02, '#e9dfc0', 8); k.box(0, h - 0.12, -0.2, 0.3, 0.02, 0.3, '#fff0c4', true);
  // somebody who lives here
  k.person(rng, -1.25, -0.25, -Math.PI / 2 + 0.5, true, 0);
  k.col.solid(-1.25, -0.25, 0.4, 0.4);

  let b = 0, n = 0, p = 0, m = 0;
  const spots: Spot[] = [
    { id: 'exit', kind: 'exit', x: 0, z: d / 2 - 0.55, r: 0.9, label: 'Leave' },
    { id: 'buzz', kind: 'use', x: 1.45, z: 1.8, r: 0.85, label: 'Buzz a flat', use: (a) => a.say(BUZZ[b++ % BUZZ.length]) },
    { id: 'notice', kind: 'use', x: -1.45, z: 0.85, r: 0.75, label: 'Read the notice board', use: (a) => a.say(NOTICE[n++ % NOTICE.length]) },
    { id: 'parcels', kind: 'use', x: 1.3, z: 0.2, r: 0.8, label: 'Check for parcels', use: (a) => a.say(PARCELS[p++ % PARCELS.length]) },
    { id: 'hello', kind: 'use', x: -0.6, z: -0.2, r: 0.7, label: 'Say hello', use: (a) => a.say(HELLO[m++ % HELLO.length]) },
    { id: 'up', kind: 'go', x: -1.1, z: -0.75, r: 0.75, label: 'Go upstairs', to: 'arms:stair', at: { x: -0.65, z: 2.1, heading: 0 } },
    { id: 'yard', kind: 'go', x: 1.0, z: -1.9, r: 0.8, label: 'Out to the back yard', to: 'arms:yard', at: { x: -1.2, z: 2.2, heading: 0 } },
  ];
  return {
    id: 'arms:lobby', group: k.finish(deps.materials), spawn: { x: 0, z: 0.55, heading: 0 }, dancers: 0, spots,
    camera: { minX: -w / 2, maxX: w / 2, minZ: -d / 2, maxZ: d / 2, ceil: h, dist: 2.3, height: 2.35, look: 1.25, fov: 68, blockers: k.blockers },
    update(t) { k.idle(t); },
  };
}

