/**
 * SCHOOL: the lobby and corridor of Sparrowhawk Elementary on a weekend: a security desk with nobody at it, a trophy case, two
 * bulletin boards, a water fountain from the year the building opened, lockers, cubbies and the custodian. Street door in the
 * south wall, the gym doors in the north one. Adults only.
 */
import { Rng } from '@/core/Rng';
import type { Room, RoomDeps, Spot } from '../rooms';
import { ShopKit } from '../shops/kit';
import { disc, ring } from '../shops/extra';
import { SCHOOL_ATLAS } from './atlas';
import { BRASS, OAK, OAK_D, glazedWalls, heavyDoors, terrazzo } from './shell';
import { BOARD, CUSTODIAN, DESK, FOUNTAIN, LOCKER, TROPHIES } from './lines';

export const LOBBY = { w: 7, d: 16, h: 3.6, origin: { x: 3600, z: 3800 } } as const;

export function buildSchoolLobby(deps: RoomDeps): Room {
  const { w, d, h, origin } = LOBBY, hx = w / 2, hz = d / 2;
  const k = new ShopKit('sparrowhawk-lobby', deps, origin, SCHOOL_ATLAS);
  const rng = new Rng('school-lobby');
  k.solid.dim = 0.9;
  k.col.walls(w, d);
  terrazzo(k, rng, w, d, 700);
  glazedWalls(k, w, d, h, 1.8, '#c7c6a0', '#4f6a58', '#d8d2bd');
  k.flat(0, h, 0, w, d, '#cfc9b4', false);
  for (let z = -hz + 1; z < hz; z += 1.2) k.flat(0, h - 0.004, z, w, 0.025, '#a7a18d', false);
  // caged lamps down the middle
  for (let z = -5.6; z <= 6; z += 3.8) { k.box(0, h - 0.1, z, 0.34, 0.08, 1.3, '#e9e4d0', true); k.box(0, h - 0.115, z, 0.26, 0.015, 1.2, '#fff6d8', true); for (const s of [-0.19, 0.19]) k.box(s, h - 0.13, z, 0.012, 0.012, 1.36, '#55524a'); }

  // ---- the street doors (south) and the gym doors (north)
  heavyDoors(k, 0, hz, 'n', '#b9d0de');
  k.label('out', 0, 2.75, hz - 0.04, 0.5, 0.24, 'n');
  k.label('weekend', -2.3, 1.95, hz - 0.03, 1.1, 0.34, 'n');
  k.flat(0, 0.014, hz - 0.8, 2.2, 0.9, '#4a3f30');
  heavyDoors(k, 0, -hz, 's', '#e9d9a8');
  k.label('gym', 0, 3.05, -hz + 0.03, 3.6, 0.38, 's');
  k.label('name', 0, 3.17, hz - 0.035, 3.2, 0.4, 'n');

  // ---- the security desk (east of the door): the log, a monitor showing nothing, the chair pushed back
  const dx = 2.35, dz = 4.9;
  k.block(dx, dz, 1.5, 0.75, 1.05);
  k.box(dx, 0, dz, 1.5, 1.0, 0.72, OAK); k.box(dx, 1.0, dz, 1.6, 0.06, 0.82, OAK_D);
  for (let i = -1; i <= 1; i++) k.box(dx + i * 0.45, 0.12, dz + 0.37, 0.36, 0.72, 0.02, OAK_D);
  k.label('desk', dx - 0.15, 0.62, dz + 0.392, 0.96, 0.36, 's');
  k.box(dx - 0.4, 1.06, dz + 0.05, 0.42, 0.025, 0.3, '#f4efdd'); k.box(dx - 0.4, 1.085, dz + 0.05, 0.012, 0.005, 0.3, '#8a857a');
  for (let i = 0; i < 4; i++) k.box(dx - 0.5, 1.086, dz - 0.02 + i * 0.05, 0.14, 0.003, 0.008, '#2a3a6a');
  k.box(dx + 0.4, 1.06, dz - 0.15, 0.08, 0.1, 0.08, '#3a3f44'); k.box(dx + 0.4, 1.16, dz - 0.15, 0.46, 0.32, 0.06, '#2a2d30'); k.face(dx + 0.4, 1.32, dz - 0.118, 0.4, 0.26, 's', '#4a5a66', 1.5);
  k.cyl(dx + 0.05, dz - 0.1, 0.045, 1.06, 1.17, '#d8d0c0', 8);
  k.box(dx + 0.2, 0.45, dz - 0.85, 0.46, 0.07, 0.46, '#3a4a5a'); k.box(dx + 0.2, 0.55, dz - 1.07, 0.46, 0.5, 0.06, '#3a4a5a'); k.cyl(dx + 0.2, dz - 0.85, 0.04, 0, 0.45, '#2a2c30', 6);
  k.col.solid(dx + 0.2, dz - 0.85, 0.5, 0.5);
  k.label('back', hx - 0.04, 1.62, dz - 0.3, 0.9, 0.3, 'w');

  // ---- the trophy case (west, by the door): three modest trophies and their plates
  const tx = -hx + 0.28, tz = 4.6;
  k.block(tx, tz, 0.55, 2.6, 2.1);
  k.box(tx, 0, tz, 0.55, 0.8, 2.6, OAK); k.box(tx, 2.0, tz, 0.55, 0.14, 2.6, OAK); k.face(tx - 0.24, 1.4, tz, 2.6, 1.2, 'e', '#5a2a34');
  for (const s of [-1, 0, 1]) { if (s) k.box(tx, 0.8, tz + s * 1.27, 0.55, 1.2, 0.06, OAK); k.box(tx + 0.02, 1.3, tz, 0.46, 0.02, 2.5, '#d8e4e6', true); }
  const cup = (z: number, y: number, size: number, metal: string): void => {
    k.box(tx, y, z, 0.16 * size, 0.07 * size, 0.16 * size, '#3a2a1a'); k.cyl(tx, z, 0.02 * size, y + 0.07 * size, y + 0.17 * size, metal, 6);
    k.cyl(tx, z, 0.085 * size, y + 0.17 * size, y + 0.3 * size, metal, 9);
    for (const s of [-1, 1]) { k.box(tx, y + 0.24 * size, z + s * 0.11 * size, 0.02, 0.015, 0.05 * size, metal); k.box(tx, y + 0.19 * size, z + s * 0.135 * size, 0.02, 0.065 * size, 0.015, metal); }
  };
  cup(tz - 0.8, 1.32, 1, '#b9bcbe'); cup(tz, 1.32, 1.25, BRASS); cup(tz + 0.8, 1.32, 0.8, '#b0743a');
  // a bowling pin, a ribbon, a rosette
  k.cyl(tx, tz - 0.85, 0.065, 0.8, 1.02, '#efe9da', 8); k.cyl(tx, tz - 0.85, 0.032, 1.02, 1.14, '#efe9da', 8); k.cyl(tx, tz - 0.85, 0.036, 1.05, 1.08, '#b8342a', 8);
  disc(k, tx + 0.02, 1.08, tz + 0.1, 0.09, 'e', '#2b6c9e'); k.box(tx + 0.01, 0.84, tz + 0.06, 0.01, 0.18, 0.05, '#2b6c9e'); k.box(tx + 0.01, 0.84, tz + 0.15, 0.01, 0.18, 0.05, '#2b6c9e');
  disc(k, tx + 0.02, 1.1, tz + 0.75, 0.07, 'e', '#b8342a'); k.box(tx + 0.01, 0.9, tz + 0.75, 0.01, 0.14, 0.08, '#b8342a');
  for (const [key, z] of [['t1', tz - 0.8], ['t2', tz], ['t3', tz + 0.8]] as const) k.label(key, tx + 0.262, 1.26, z, 0.72, 0.13, 'e');
  k.pane(tx + 0.285, 1.4, tz, 2.5, 1.2, 'e');

  // ---- two bulletin boards: the drawings (west) and the notices (east)
  const by = 1.62;
  const cork = (x: number, z: number, len: number, f: 'e' | 'w'): void => { const o = f === 'e' ? 1 : -1; k.face(x + o * 0.03, by, z, len + 0.12, 1.36, f, OAK_D); k.face(x + o * 0.036, by, z, len, 1.24, f, '#b98a58'); };
  cork(-hx, 1.3, 2.4, 'e');
  k.label('boardT', -hx + 0.045, by + 0.5, 1.3, 1.5, 0.22, 'e');
  (['d1', 'd2', 'd3', 'd4', 'd5', 'd6'] as const).forEach((key, i) => k.label(key, -hx + 0.046 + i * 0.0004, by + (i < 3 ? 0.1 : -0.36) + rng.range(-0.025, 0.025), 2.05 - (i % 3) * 0.75, 0.42, 0.42, 'e'));
  cork(hx, -0.2, 1.9, 'w');
  k.label('notices', hx - 0.045, by + 0.02, -0.45, 1.2, 0.6, 'w');
  k.label('d4', hx - 0.045, by - 0.2, 0.45, 0.38, 0.38, 'w');

  // ---- the water fountain (east): porcelain bowl on a tired pipe, a brass button, a stain that has tenure
  const fz = 2.2;
  k.face(hx - 0.008, 1.0, fz, 0.8, 1.3, 'w', '#e8e6da');
  k.box(hx - 0.2, 0.86, fz, 0.4, 0.13, 0.52, '#efece0'); k.box(hx - 0.22, 0.99, fz, 0.3, 0.012, 0.4, '#b9b49c', true); k.box(hx - 0.14, 0.99, fz + 0.14, 0.05, 0.09, 0.05, BRASS); k.box(hx - 0.3, 0.99, fz - 0.14, 0.04, 0.04, 0.06, BRASS);
  k.box(hx - 0.14, 0.62, fz, 0.24, 0.24, 0.3, '#e3e0d2'); k.cyl(hx - 0.12, fz, 0.035, 0, 0.62, '#8d8a80', 6);
  k.face(hx - 0.012, 0.6, fz + 0.1, 0.07, 0.5, 'w', '#a8905a');
  k.label('water', hx - 0.014, 1.5, fz, 0.6, 0.2, 'w');
  k.block(hx - 0.2, fz, 0.42, 0.56, 1.0);

  // ---- lockers (east wall, north half): dented green, one left open
  const lockers = 12, lw = 0.42, lz0 = -6.9;
  k.block(hx - 0.24, lz0 + (lockers * lw) / 2, 0.48, lockers * lw, 1.95);
  k.box(hx - 0.22, 0, lz0 + (lockers * lw) / 2, 0.44, 0.12, lockers * lw, '#3a332b');
  for (let i = 0; i < lockers; i++) {
    const z = lz0 + (i + 0.5) * lw, c = rng.pick(['#5f7f68', '#577660', '#688a70']);
    k.box(hx - 0.23, 0.12, z, 0.45, 1.78, lw - 0.025, c);
    for (let v = 0; v < 3; v++) k.box(hx - 0.458, 1.62 + v * 0.055, z, 0.008, 0.018, lw * 0.55, '#2e4034');
    k.box(hx - 0.47, 1.05, z - lw * 0.28, 0.02, 0.12, 0.035, '#c9ccd0');
    k.box(hx - 0.459, 1.42, z, 0.006, 0.07, 0.11, '#e6e2d4');
    if (i === 7) { k.face(hx - 0.462, 1.0, z, lw - 0.07, 1.7, 'w', '#1c231e'); k.box(hx - 0.66, 0.14, z + lw / 2, 0.4, 1.72, 0.025, c); k.box(hx - 0.466, 1.1, z, 0.012, 0.02, lw - 0.1, '#8d9294'); k.box(hx - 0.466, 0.14, z, 0.02, 0.2, 0.2, '#8a5a32'); }
  }
  k.box(hx - 0.24, 1.9, lz0 + (lockers * lw) / 2, 0.5, 0.05, lockers * lw, '#3f5646');

  // ---- cubbies (west wall, north half) and the lost and found box
  const cz0 = -6.6, cols = 6, cw = 0.55;
  k.block(-hx + 0.22, cz0 + (cols * cw) / 2, 0.44, cols * cw, 1.5);
  for (let r = 0; r <= 3; r++) k.box(-hx + 0.22, r * 0.46 + 0.06, cz0 + (cols * cw) / 2, 0.42, 0.035, cols * cw, OAK);
  for (let i = 0; i <= cols; i++) k.box(-hx + 0.22, 0, cz0 + i * cw, 0.42, 1.48, 0.035, OAK);
  k.face(-hx + 0.03, 0.75, cz0 + (cols * cw) / 2, cols * cw, 1.45, 'e', '#4a3220');
  for (let i = 0; i < cols; i++) for (let r = 0; r < 3; r++) if (rng.chance(0.55)) {
    const z = cz0 + (i + 0.5) * cw, y = r * 0.46 + 0.095;
    k.box(-hx + 0.24, y, z, 0.28, rng.range(0.07, 0.24), rng.range(0.18, 0.4), rng.pick(['#b8342a', '#2b6c9e', '#d9a72a', '#35764a', '#e6dfcb', '#39434d']));
  }
  k.box(-hx + 0.42, 0, -2.6, 0.7, 0.45, 0.8, '#9a7a4e'); k.box(-hx + 0.42, 0.45, -2.66, 0.62, 0.09, 0.4, '#4a6a9a'); k.box(-hx + 0.5, 0.45, -2.4, 0.4, 0.14, 0.26, '#a83a5a');
  k.label('lost', -hx + 0.775, 0.24, -2.6, 0.6, 0.2, 'e');
  k.col.solid(-hx + 0.42, -2.6, 0.7, 0.8);

  // ---- the mop bucket, the wet floor sign, the custodian with his mop
  const mx = -1.15, mz = -1.2;
  k.flat(mx + 0.55, 0.01, mz + 0.2, 1.3, 1.5, '#8f9a9a');
  k.box(mx + 0.55, 0.06, mz - 0.15, 0.42, 0.32, 0.32, '#e8c32c'); k.box(mx + 0.55, 0.38, mz - 0.15, 0.36, 0.01, 0.26, '#6a7a78', true); for (const s of [-0.16, 0.16]) for (const t of [-0.11, 0.11]) k.box(mx + 0.55 + s, 0, mz - 0.15 + t, 0.05, 0.06, 0.05, '#26221c');
  k.cyl(mx + 0.34, mz + 0.05, 0.018, 0.08, 1.42, '#b59a6a', 6); k.box(mx + 0.34, 0, mz + 0.05, 0.3, 0.09, 0.16, '#cfc8b4');
  k.col.solid(mx + 0.55, mz - 0.15, 0.46, 0.36);
  k.box(1.0, 0, -2.5, 0.36, 0.62, 0.05, '#e8c32c'); k.label('wet', 1.0, 0.33, -2.47, 0.34, 0.5, 's'); k.col.solid(1.0, -2.5, 0.38, 0.2);
  k.person(new Rng('school-custodian'), mx, mz, Math.PI - 0.35, true, 0.45, 0, (s) => !s.top.long && (s.top.style === 'workshirt' || s.top.style === 'boiler' || s.top.kind === 'tee') && s.bottom.kind !== 'skirt' && s.bottom.kind !== 'shorts');
  k.col.solid(mx, mz, 0.5, 0.5);
  // a clock that has stopped, a radiator, a fire bell
  disc(k, hx - 0.02, 2.75, 5.0, 0.24, 'w', '#f4efdd', 16); ring(k, hx - 0.024, 2.75, 5.0, 0.22, 0.27, 'w', '#2a241e', 16); k.box(hx - 0.035, 2.73, 4.95, 0.006, 0.02, 0.13, '#2a241e'); k.box(hx - 0.035, 2.75, 5.0, 0.006, 0.18, 0.018, '#2a241e');
  for (let i = 0; i < 12; i++) k.box(-hx + 0.09, 0.14, -0.9 + i * 0.09, 0.12, 0.62, 0.055, '#c9c4b2');
  k.col.solid(-hx + 0.09, -0.4, 0.18, 1.1);
  k.box(-hx + 0.04, 1.95, -1.8, 0.07, 0.24, 0.18, '#a8302a'); k.box(-hx + 0.085, 2.02, -1.8, 0.02, 0.04, 0.1, '#e6e2d4');

  let c = 0, v = 0, t = 0, b = 0, f = 0, l = 0;
  const spots: Spot[] = [
    { id: 'exit', kind: 'exit', x: 0, z: hz - 0.7, r: 1.2, label: 'Leave' },
    { id: 'desk', kind: 'use', x: dx - 0.5, z: dz + 0.95, r: 0.9, label: 'Sign the visitor log', use: (a) => a.say(DESK[v++ % DESK.length]) },
    { id: 'trophies', kind: 'use', x: tx + 1.0, z: tz, r: 1.0, label: 'Look at the trophies', use: (a) => a.say(TROPHIES[t++ % TROPHIES.length]) },
    { id: 'board', kind: 'use', x: -hx + 0.9, z: 1.3, r: 0.95, label: 'Read the bulletin board', use: (a) => a.say(BOARD[b++ % BOARD.length]) },
    { id: 'fountain', kind: 'use', x: hx - 0.9, z: fz, r: 0.85, label: 'Try the water fountain', use: (a) => a.say(FOUNTAIN[f++ % FOUNTAIN.length]) },
    { id: 'custodian', kind: 'use', x: mx + 0.35, z: mz + 0.8, r: 0.9, label: 'Talk to the custodian', use: (a) => a.say(CUSTODIAN[c++ % CUSTODIAN.length]) },
    { id: 'locker', kind: 'use', x: hx - 1.1, z: lz0 + 7.5 * lw, r: 0.85, label: 'Look in the open locker', use: (a) => a.say(LOCKER[l++ % LOCKER.length]) },
    { id: 'gym', kind: 'go', x: 0, z: -hz + 0.8, r: 1.1, label: 'Go into the gym', to: 'school:gym', at: { x: 0, z: 7.2, heading: 0 } },
  ];
  return {
    id: 'school:lobby', group: k.finish(deps.materials), spawn: { x: 0, z: hz - 2.0, heading: 0 }, dancers: 0, spots,
    camera: { minX: -hx, maxX: hx, minZ: -hz, maxZ: hz, ceil: h, dist: 2.8, height: 2.4, look: 1.3, fov: 64, blockers: k.blockers },
    update(t) { k.idle(t); },
  };
}
