/**
 * SCHOOL: the room that is the gym, the lunchroom, the auditorium and, today, the polling place: a stage with a half-painted set,
 * one hoop, a scoreboard with one line stuck on, folding tables, a bake sale by the door and two privacy booths. Adults only.
 */
import { Rng } from '@/core/Rng';
import type { Room, RoomDeps, Spot } from '../rooms';
import { ShopKit } from '../shops/kit';
import { foldingChair } from '../shops/extra';
import { SCHOOL_ATLAS } from './atlas';
import { OAK_D, glazedWalls, heavyDoors } from './shell';
import { BALLOT, PARENT, POLL, SCORE, SET } from './lines';

export const GYM = { w: 15, d: 18, h: 6, origin: { x: 3600, z: 3880 } } as const;
export const BROWNIE = { price: 2, health: 10 }, CAKE = { price: 3, health: 15 }, COFFEE = { price: 1, health: 5 };

export function buildSchoolGym(deps: RoomDeps): Room {
  const { w, d, h, origin } = GYM, hx = w / 2, hz = d / 2;
  const k = new ShopKit('sparrowhawk-gym', deps, origin, SCHOOL_ATLAS);
  const rng = new Rng('school-gym');
  k.solid.dim = 0.92;
  k.col.walls(w, d);
  // ---- floor: strips of maple, a court painted on it
  for (let x = -hx; x < hx - 0.01; x += 0.5) {
    let z = -hz;
    while (z < hz - 0.01) { const l = Math.min(hz - z, rng.range(2.5, 6)); k.flat(x + 0.25, 0.002, z + l / 2, 0.49, l - 0.012, rng.pick(['#c39a62', '#b98f58', '#caa36c']), true, 0.9 + rng.next() * 0.14); z += l; }
  }
  k.flat(0, 0, 0, w, d, '#6b4a2c');
  const line = (x: number, z: number, lw: number, ld: number): void => k.flat(x, 0.006, z, lw, ld, '#2f5a46');
  line(-6.2, 1.2, 0.08, 13); line(6.2, 1.2, 0.08, 13); line(0, 7.7, 12.48, 0.08); line(0, -5.3, 12.48, 0.08); line(0, 0, 0.08, 10.6);
  line(3.9, -1.6, 4.6, 0.08); line(3.9, 0.8, 4.6, 0.08); line(1.6, -0.4, 0.08, 2.48);
  for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2; line(Math.sin(a) * 1.5, Math.cos(a) * 1.5, 0.3, 0.09); }
  glazedWalls(k, w, d, h, 2.4, '#b9bf9c', '#4f6a58', '#d6cdb2');
  k.flat(0, h, 0, w, d, '#8a8a80', false);
  for (let z = -6; z <= 8; z += 3.5) { k.box(0, h - 0.3, z, w, 0.22, 0.18, '#5f6a64'); }
  for (const x of [-3.6, 3.6]) for (let z = -4.3; z <= 6; z += 3.5) { k.cyl(x, z, 0.28, h - 0.55, h - 0.35, '#4a4f52', 9); k.box(x, h - 0.56, z, 0.32, 0.01, 0.32, '#fff6d8', true); k.box(x, h - 0.35, z, 0.03, 0.35, 0.03, '#3a3f42'); }
  // tall windows high on the east wall, wire over them
  for (const z of [-3.6, 2.6, 5.8]) {
    k.face(hx - 0.02, 4.1, z, 2.3, 2.0, 'w', '#4f6a58'); k.face(hx - 0.028, 4.1, z, 2.1, 1.82, 'w', '#cfe0e8', 1.75);
    for (let i = -3; i <= 3; i++) k.face(hx - 0.034, 4.1, z + i * 0.3, 0.02, 1.82, 'w', '#6a7678');
    k.face(hx - 0.034, 4.1, z, 2.1, 0.04, 'w', '#6a7678');
  }

  // ---- the stage across the north end, with the set that will be painted when the form comes back
  const sz = -hz + 1.6, front = -hz + 3.2;
  k.block(0, sz, 10, 3.2, 1.0);
  k.box(0, 0, sz, 10, 0.95, 3.2, '#7a4f2c'); k.box(0, 0.95, sz, 10.1, 0.06, 3.3, '#b08a58');
  for (let x = -4.8; x <= 4.81; x += 0.6) k.box(x, 0.08, front + 0.012, 0.04, 0.8, 0.02, OAK_D);
  for (let i = 0; i < 4; i++) k.box(-5.45, 0, front - 0.25 - i * 0.3, 0.8, 0.95 - i * 0.22, 0.3, '#8a6a42');
  k.col.solid(-5.45, front - 0.7, 0.8, 1.4);
  k.face(0, 3.0, -hz + 0.02, 10.2, 4.0, 's', '#2a2226');
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) k.box(s * (4.0 + i * 0.3), 1.0, front - 0.5 - (i % 2) * 0.14, 0.34, 3.7, 0.16, i % 2 ? '#7a1f2a' : '#8a2a34');
  k.box(0, 4.7, front - 0.55, 10.4, 0.75, 0.2, '#7a1f2a');
  for (let i = -8; i <= 8; i++) k.box(i * 0.6, 4.55, front - 0.55, 0.3, 0.16, 0.22, '#8a2a34');
  k.box(0, 4.86, front - 0.44, 10.4, 0.06, 0.02, '#c9a646');
  // two flats on braces, and the painting of them, which stopped partway
  k.box(0.2, 1.01, -hz + 0.55, 6.3, 2.2, 0.08, '#b59a6a'); k.label('set', 0.2, 2.11, -hz + 0.596, 6.2, 2.07, 's');
  for (const [x, c] of [[-2.0, '#79b4dc'], [-1.6, '#4f8a3a'], [2.4, '#b8342a'], [2.75, '#e9e4d6']] as const) { k.cyl(x, sz + 0.6, 0.13, 1.01, 1.28, '#b9bcbe', 8); k.cyl(x, sz + 0.6, 0.11, 1.28, 1.3, c, 8); }
  k.flat(-1.4, 1.014, sz + 0.5, 2.0, 1.4, '#d8d0bc'); k.box(-0.9, 1.02, sz + 0.7, 0.5, 0.04, 0.06, '#b59a6a');
  for (const s of [-0.22, 0.22]) k.box(3.6 + s, 1.01, sz, 0.06, 1.5, 0.08, '#c9ccd0'); for (let i = 1; i < 5; i++) k.box(3.6, 1.01 + i * 0.28, sz, 0.5, 0.05, 0.12, '#c9ccd0');
  k.label('name', 0, 5.45, front - 0.4, 4.6, 0.58, 's');

  // ---- the hoop (east wall) and the scoreboard (west wall)
  const hoopZ = -0.4;
  k.box(hx - 0.3, 3.25, hoopZ, 0.6, 0.08, 0.08, '#55585c'); k.box(hx - 0.3, 3.75, hoopZ, 0.6, 0.08, 0.08, '#55585c');
  k.box(hx - 0.64, 2.9, hoopZ, 0.07, 1.15, 1.7, '#e8eae4');
  for (const [y, z, bh, bw] of [[3.02, 0, 0.05, 0.62], [3.5, 0, 0.05, 0.62], [3.26, -0.3, 0.5, 0.05], [3.26, 0.3, 0.5, 0.05]] as const) k.face(hx - 0.68, y, hoopZ + z, bw, bh, 'w', '#b8342a');
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2, x = hx - 0.93 + Math.cos(a) * 0.24, z = hoopZ + Math.sin(a) * 0.24;
    k.box(x, 3.0, z, 0.09, 0.035, 0.09, '#d8601c'); k.box(hx - 0.93 + Math.cos(a) * 0.19, 2.66, hoopZ + Math.sin(a) * 0.19, 0.012, 0.34, 0.012, '#e8e8e0');
  }
  k.box(-hx + 0.1, 3.0, hoopZ, 0.18, 1.5, 3.7, '#2a2e30'); k.label('score', -hx + 0.2, 3.75, hoopZ, 3.5, 1.31, 'e', 1);

  // ---- folding lunch tables with their benches, and chairs stacked in the corner
  const table = (x: number, z: number, len: number): void => {
    k.block(x, z, len, 1.5, 0.78);
    k.box(x, 0.74, z, len, 0.05, 0.75, '#c9b08a');
    for (const s of [-0.62, 0.62]) { k.box(x, 0.44, z + s, len, 0.045, 0.26, '#8a9aa8'); for (const e of [-1, 0, 1]) k.box(x + e * (len / 2 - 0.2), 0, z + s, 0.04, 0.44, 0.04, '#55585c'); }
    for (const e of [-1, 0, 1]) { k.box(x + e * (len / 2 - 0.2), 0, z, 0.05, 0.74, 0.05, '#55585c'); k.box(x + e * (len / 2 - 0.2), 0.16, z, 0.06, 0.05, 1.24, '#55585c'); }
  };
  table(-3.8, -2.6, 2.8); table(-3.8, 0.6, 2.8); table(2.6, -2.9, 2.4);
  k.box(-3.2, 0.79, -2.6, 0.3, 0.015, 0.22, '#f4f4ee'); k.cyl(-4.5, -2.5, 0.05, 0.79, 0.91, '#d8d0c0', 8); k.box(3.1, 0.79, -2.85, 0.36, 0.1, 0.26, '#b59a6a');
  for (let i = 0; i < 8; i++) k.box(6.7, 0.42 + i * 0.08, -4.9, 0.44, 0.035, 0.44, '#77746a');
  for (const s of [-0.18, 0.18]) for (const t of [-0.18, 0.18]) k.box(6.7 + s, 0, -4.9 + t, 0.03, 1.0, 0.03, '#3c3d40');
  k.col.solid(6.7, -4.9, 0.5, 0.5);
  foldingChair(k, -6.6, -1.2, 'e'); k.col.solid(-6.6, -1.2, 0.45, 0.45); foldingChair(k, -6.5, 2.4, 'n'); k.col.solid(-6.5, 2.4, 0.45, 0.45);

  // ---- the bake sale, by the door on the west side
  const bx = -3.9, bz = 5.2;
  k.block(bx, bz, 2.6, 0.8, 0.82);
  k.box(bx, 0.78, bz, 2.7, 0.04, 0.9, '#f4f0e4');
  k.box(bx, 0.2, bz + 0.43, 2.7, 0.6, 0.02, '#f4f0e4'); for (let i = 0; i < 9; i++) k.box(bx - 1.2 + i * 0.3, 0.2, bz + 0.446, 0.1, 0.6, 0.006, '#d8547a');
  for (const e of [-1.2, 1.2]) k.box(bx + e, 0, bz, 0.06, 0.78, 0.7, '#55585c');
  k.label('bake', bx, 0.52, bz + 0.456, 1.3, 0.54, 's');
  // brownies on a tray, a pound cake under its dome, a frosted thing, the coffee urn, the cash tin
  k.box(bx - 0.9, 0.82, bz, 0.55, 0.025, 0.4, '#b9bcbe'); for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) k.box(bx - 1.08 + i * 0.12, 0.845, bz - 0.11 + j * 0.11, 0.09, 0.05, 0.08, '#4a2a18');
  k.cyl(bx - 0.2, bz, 0.2, 0.82, 0.835, '#e8eef0', 12); k.box(bx - 0.22, 0.835, bz, 0.26, 0.11, 0.16, '#e0b060'); k.box(bx - 0.22, 0.945, bz, 0.26, 0.015, 0.16, '#b97a34'); k.box(bx - 0.04, 0.835, bz + 0.03, 0.035, 0.11, 0.14, '#ecc878');
  k.cyl(bx + 0.3, bz - 0.05, 0.15, 0.82, 0.93, '#f0b8c4', 12); k.cyl(bx + 0.3, bz - 0.05, 0.155, 0.93, 0.95, '#fbe4e8', 12); k.ball(bx + 0.3, 0.98, bz - 0.05, 0.035, '#b8243a');
  k.cyl(bx + 0.85, bz - 0.08, 0.14, 0.82, 1.22, '#b9bcbe', 12); k.cyl(bx + 0.85, bz - 0.08, 0.15, 1.22, 1.25, '#2a2d30', 12); k.box(bx + 0.85, 0.9, bz + 0.08, 0.04, 0.04, 0.08, '#2a2d30');
  for (let i = 0; i < 3; i++) k.cyl(bx + 0.85 + (i - 1) * 0.09, bz + 0.24, 0.035, 0.82, 0.91, '#f4f4ee', 7);
  k.box(bx - 0.55, 0.82, bz + 0.22, 0.24, 0.09, 0.16, '#3a6a5a');

  // ---- the polling place, east side: the table with its two books, a ballot box, two booths
  const px = 4.1, pz = 5.0;
  k.block(px, pz, 2.2, 0.75, 0.82);
  k.box(px, 0.76, pz, 2.2, 0.05, 0.75, '#c9b08a'); for (const e of [-0.95, 0.95]) k.box(px + e, 0, pz, 0.05, 0.76, 0.6, '#55585c');
  k.label('vote', px, 0.48, pz + 0.39, 1.5, 0.5, 's');
  for (const e of [-0.55, -0.1]) { k.box(px + e, 0.81, pz, 0.34, 0.07, 0.42, '#1f3a6a'); k.box(px + e, 0.88, pz, 0.3, 0.008, 0.38, '#f4f4ee'); }
  k.box(px + 0.6, 0.81, pz, 0.42, 0.34, 0.4, '#8a8f94'); k.box(px + 0.6, 1.15, pz, 0.3, 0.012, 0.035, '#1b1d20', true);
  for (const bz2 of [0.9, 2.5]) {
    const x = hx - 0.55;
    k.block(x, bz2, 0.7, 0.95, 1.6);
    for (const s of [-0.46, 0.46]) k.box(x, 0.75, bz2 + s, 0.62, 0.85, 0.035, '#1f3a6a');
    k.box(x + 0.3, 0.75, bz2, 0.035, 0.85, 0.92, '#1f3a6a'); k.box(x, 0.95, bz2, 0.56, 0.04, 0.88, '#e8eae4');
    for (const s of [-0.4, 0.4]) for (const t of [-0.26, 0.26]) k.box(x + t, 0, bz2 + s, 0.035, 0.95, 0.035, '#8a8f94');
    k.label('booth', x - 0.02, 1.71, bz2, 0.84, 0.22, 'w'); k.box(x, 1.6, bz2, 0.035, 0.22, 0.86, '#1f3a6a');
  }

  // ---- the doors back to the lobby
  heavyDoors(k, 0, hz, 'n', '#d8d0b4');
  k.label('out', 0, 2.85, hz - 0.04, 0.6, 0.3, 'n');
  k.label('booth', 2.1, 1.9, hz - 0.03, 0.9, 0.3, 'n'); k.label('notices', -2.4, 1.6, hz - 0.03, 1.1, 0.55, 'n');

  // ---- the people
  k.person(new Rng('school-bake'), bx + 0.1, bz - 0.8, Math.PI, true, 0.5);
  k.col.solid(bx + 0.1, bz - 0.8, 0.5, 0.5);
  if (!k.phone) { k.person(new Rng('school-poll'), px - 0.2, pz - 0.75, Math.PI, false, 0.7); k.col.solid(px - 0.2, pz - 0.75, 0.5, 0.5); }

  let p = 0, q = 0, s = 0, t = 0, b = 0;
  const sell = (id: string, x: number, item: { price: number; health: number }, label: string, got: string): Spot =>
    ({ id, kind: 'use', x, z: bz + 1.0, r: 0.6, label: `${label} ($${item.price})`, use: (a) => {
      if (!a.spend(item.price)) { a.say(`Parent: "$${item.price}. The ceiling does not take IOUs."`); return; }
      a.eat(item.health); a.say(got);
    } });
  const spots: Spot[] = [
    { id: 'lobby', kind: 'go', x: 0, z: hz - 0.7, r: 1.1, label: 'Back to the lobby', to: 'school:lobby', at: { x: 0, z: -5.8, heading: Math.PI } },
    sell('brownie', bx - 1.0, BROWNIE, 'Brownie', 'Corner piece. $2. It was argued over at a meeting.'),
    sell('cake', bx - 0.05, CAKE, 'Pound cake', 'A slice of pound cake, $3. It weighs exactly what it says.'),
    sell('coffee', bx + 0.95, COFFEE, 'Coffee', 'Coffee from the urn, $1. The urn predates the fire code.'),
    { id: 'parent', kind: 'use', x: bx + 2.0, z: bz - 0.3, r: 0.9, label: 'Talk to the bake sale parent', use: (a) => a.say(PARENT[p++ % PARENT.length]) },
    { id: 'poll', kind: 'use', x: px - 0.2, z: pz + 1.0, r: 0.9, label: 'Talk to the poll worker', use: (a) => a.say(POLL[q++ % POLL.length]) },
    { id: 'ballot', kind: 'use', x: hx - 1.5, z: 1.7, r: 0.9, label: 'Look in a privacy booth', use: (a) => a.say(BALLOT[b++ % BALLOT.length]) },
    { id: 'score', kind: 'use', x: -hx + 1.0, z: hoopZ, r: 1.1, label: 'Look up at the scoreboard', use: (a) => a.say(SCORE[s++ % SCORE.length]) },
    { id: 'stage', kind: 'use', x: 0, z: front + 0.75, r: 1.2, label: 'Look at the set', use: (a) => a.say(SET[t++ % SET.length]) },
  ];
  // a basketball nobody put away
  k.ball(5.0, 0.13, -4.4, 0.13, '#c8642a');

  return {
    id: 'school:gym', group: k.finish(deps.materials), spawn: { x: 0, z: hz - 1.8, heading: 0 }, dancers: 0, spots: k.phone ? spots.filter((o) => o.id !== 'poll') : spots, // no poll worker built on phone
    camera: { minX: -hx, maxX: hx, minZ: -hz, maxZ: hz, ceil: h, dist: 3.4, height: 2.7, look: 1.3, fov: 64, blockers: k.blockers },
    update(time) { k.idle(time); },
  };
}
