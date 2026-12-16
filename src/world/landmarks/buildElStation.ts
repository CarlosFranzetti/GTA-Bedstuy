/**
 * REALBLOCKS3 builder: the street entrance of an elevated station (`kind: 'elstation'`). The el's platform, canopy and name boards
 * already exist (src/world/roadnet/elStructureReal.ts); what was missing is the way up. Standing on the pavement at the kerb:
 * a brick fare booth with the station board and two green globe lamps at the foot, then a covered steel stair in two flights with a
 * landing (up along the road, back along it) that arrives at platform height beside the platform's outer edge. Local frame as
 * kit.ts: x along the road (the platform runs along x), z outward from the kerb (the roadway is at z < 0). `look.rise` is the
 * platform height above the pavement (m), `look.station` the invented station name.
 */
import type { BuildCtx } from './buildPark';
import { signBoard, windowBand } from './parts';

export function* buildElStation(c: BuildCtx): Generator<void> {
  const { k, row, detail } = c;
  const look = row.look;
  const RISE = Number(look.rise ?? 9.6), HALF = RISE / 2;
  const name = String(look.station ?? row.name).toUpperCase();
  const GREEN = 0x2d4a3b, GREEN_L = 0x3f6350, CONC = 0x8c8a82, IRON = 0x24282b;
  const lamp = parseInt(String(look.colour ?? '#3fae5c').slice(1), 16);
  const flat = k.flatM;
  const N = 24, TR = 0.32, RS = HALF / N;
  const ax0 = 1.0, ax1 = ax0 + N * TR; // x of the stair foot and of the landing
  const zA0 = 2.9, zA1 = 4.6, zB0 = 0.6, zB1 = 2.4; // flight A (up, outer) and flight B (back, inner)
  yield;
  // ---- flight A: ground to the landing, treads and risers as thin quads, a solid wedge under it
  for (let i = 0; i < N; i++) {
    const x = ax0 + i * TR, y = (i + 1) * RS;
    k.quad(flat, [x, y, zA0], [x + TR, y, zA0], [x + TR, y, zA1], [x, y, zA1], { hint: [0, 1, 0], color: CONC });
    k.quad(flat, [x, i * RS, zA1], [x, i * RS, zA0], [x, y, zA0], [x, y, zA1], { hint: [-1, 0, 0], color: 0x6f6d66 });
  }
  for (const z of [zA0, zA1]) k.quad(flat, [ax0, 0, z], [ax1, 0, z], [ax1, HALF, z], [ax0, RS, z], { hint: [0, 0, z === zA1 ? 1 : -1], color: GREEN });
  k.solidRect(ax0, zA0, ax1, zA1);
  // ---- the landing at mid height: a deck with a thick edge
  k.box(flat, ax1, HALF - 0.3, zB0, ax1 + 2.2, HALF, zA1, { color: CONC });
  // ---- flight B: back along the road, rising from the landing to the platform level; its underside is a steel soffit
  for (let j = 0; j < N; j++) {
    const x = ax1 - j * TR, y = HALF + (j + 1) * RS;
    k.quad(flat, [x - TR, y, zB0], [x, y, zB0], [x, y, zB1], [x - TR, y, zB1], { hint: [0, 1, 0], color: CONC });
    k.quad(flat, [x, y - RS, zB0], [x, y - RS, zB1], [x, y, zB1], [x, y, zB0], { hint: [1, 0, 0], color: 0x6f6d66 });
  }
  for (const z of [zB0, zB1]) k.quad(flat, [ax1, HALF - 0.3, z], [ax0, RISE - 0.3, z], [ax0, RISE, z], [ax1, HALF, z], { hint: [0, 0, z === zB1 ? 1 : -1], color: GREEN });
  k.quad(flat, [ax1, HALF - 0.3, zB0], [ax0, RISE - 0.3, zB0], [ax0, RISE - 0.3, zB1], [ax1, HALF - 0.3, zB1], { hint: [0, -1, 0], color: GREEN_L });
  // ---- the arrival deck beside the platform's outer edge (it runs along x just past the kerb, z about 0)
  k.box(flat, ax0 - 2.4, RISE - 0.3, -0.3, ax0, RISE, zB1, { color: CONC });
  k.solidRect(ax0 - 2.4, zB0, ax1 + 2.2, zB1);
  yield;
  // ---- railings: both flights and the landing, handrail plus a mid rail and posts every 2 m
  const rail = (x0: number, y0: number, z: number, x1: number, y1: number): void => {
    k.bar(flat, [x0, y0 + 1.0, z], [x1, y1 + 1.0, z], 0.06, { color: IRON });
    if (detail > 0) k.bar(flat, [x0, y0 + 0.5, z], [x1, y1 + 0.5, z], 0.04, { color: IRON });
    const n = Math.max(1, Math.round(Math.abs(x1 - x0) / 2));
    if (detail > 0) for (let i = 0; i <= n; i++) { const t = i / n; k.bar(flat, [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, z], [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t + 1.0, z], 0.05, { color: IRON }); }
  };
  rail(ax0, RS, zA0, ax1, HALF);
  rail(ax0, RS, zA1, ax1, HALF);
  rail(ax1, HALF + RS, zB0, ax0, RISE);
  rail(ax1, HALF + RS, zB1, ax0, RISE);
  rail(ax1, HALF, zA1, ax1 + 2.2, HALF); // landing outer
  k.bar(flat, [ax1 + 2.2, HALF + 1.0, zB0], [ax1 + 2.2, HALF + 1.0, zA1], 0.06, { color: IRON });
  // ---- the roof: a pitched steel canopy over each flight, on posts, so the climb reads as a station stair from the street
  if (detail > 0) {
    const ry = 2.6;
    k.quad(flat, [ax0, ry + RS, zA0 - 0.25], [ax1, ry + HALF, zA0 - 0.25], [ax1, ry + HALF, zA1 + 0.25], [ax0, ry + RS, zA1 + 0.25], { hint: [0, 1, 0], color: GREEN_L });
    k.quad(flat, [ax0, ry + RS, zA0 - 0.25], [ax0, ry + RS, zA1 + 0.25], [ax1, ry + HALF, zA1 + 0.25], [ax1, ry + HALF, zA0 - 0.25], { hint: [0, -1, 0], color: GREEN });
    k.quad(flat, [ax1 + 2.4, ry + HALF + RS, zB0 - 0.25], [ax0 - 2.6, ry + RISE, zB0 - 0.25], [ax0 - 2.6, ry + RISE, zB1 + 0.25], [ax1 + 2.4, ry + HALF + RS, zB1 + 0.25], { hint: [0, 1, 0], color: GREEN_L });
    k.quad(flat, [ax1 + 2.4, ry + HALF + RS, zB0 - 0.25], [ax1 + 2.4, ry + HALF + RS, zB1 + 0.25], [ax0 - 2.6, ry + RISE, zB1 + 0.25], [ax0 - 2.6, ry + RISE, zB0 - 0.25], { hint: [0, -1, 0], color: GREEN });
    for (const t of [0.3, 0.75]) {
      const xA = ax0 + (ax1 - ax0) * t, yA = RS + (HALF - RS) * t;
      for (const z of [zA0, zA1]) k.bar(flat, [xA, yA, z], [xA, ry + yA, z], 0.06, { color: IRON });
      const xB = ax1 - (ax1 - ax0) * t, yB = HALF + RS + (RISE - HALF - RS) * t;
      for (const z of [zB0, zB1]) k.bar(flat, [xB, yB, z], [xB, ry + yB, z], 0.06, { color: IRON });
    }
  }
  yield;
  // ---- the fare booth at the foot: brick, a flat roof, a window band and a station board over the door
  const bx0 = -5.4, bx1 = 0.5, bz0 = 0.8, bz1 = 4.6, bh = 3.2;
  k.box(k.m('brickRed'), bx0, 0, bz0, bx1, bh, bz1, { top: k.m('tarRoof', 1) });
  k.solidRect(bx0, bz0, bx1, bz1);
  k.box(k.m('cornice'), bx0 - 0.15, bh - 0.35, bz0 - 0.15, bx1 + 0.15, bh + 0.1, bz1 + 0.15, { noTop: false });
  windowBand(k, { x0: bx0, z0: bz0, dx: 1, dz: 0, len: bx1 - bx0, out: [0, -1], y0: 1.1, floors: 1, floorH: 1, w: 1.1, h: 1.2, pitch: 2.0, margin: 0.5, trim: null, detail, variant: () => 0 });
  k.quad(k.m('metalDark'), [bx1 - 1.9, 0, bz0 - 0.04], [bx1 - 0.7, 0, bz0 - 0.04], [bx1 - 0.7, 2.4, bz0 - 0.04], [bx1 - 1.9, 2.4, bz0 - 0.04], { hint: [0, 0, -1] });
  signBoard(k, name, (bx0 + bx1) / 2, bh + 0.15, bz0, [0, -1], 5.2, '#16302a', '#f2efe4', 0.1);
  // ---- two globe lamps at the booth corners (green: the entrance is open)
  for (const [x, z] of [[bx0 + 0.2, bz0 - 0.4], [bx1 + 0.4, bz0 - 0.4]] as Array<[number, number]>) {
    k.cyl(flat, x, z, 0.07, 0, 2.5, 6, { color: IRON });
    k.cone(flat, x, z, 0.16, 2.5, 2.78, 10, { color: lamp, r1: 0.3, rot: 0 });
    k.cone(flat, x, z, 0.3, 2.78, 3.06, 10, { color: lamp, r1: 0.18, rot: 0 });
    k.solidCircle(x, z, 0.2);
  }
  yield;
}
