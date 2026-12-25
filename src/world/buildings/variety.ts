/**
 * FACADE2 (25 Dec): small differences between ordinary buildings, so a row does not read as one house stamped out and a flank is
 * not one flat sheet of brick. Every choice is a hash of the lot id (stable per visit) with its own stream, so the generators'
 * random streams are untouched. Only shared materials are used: no new draw calls. Triangles are few (a shade is 2, a vent 4).
 */
import { Rng } from '@/core/Rng';
import type { Lot } from '@/world/types';
import { observedFacade } from '@/world/data/facadeObserved';
import { INTERIORS, INTERIOR_IDS } from '../interiors/defs';
import { bayCentres, corniceOfKind, sideWallFrame, wallWithHoles, windows } from './facade';
import type { CorniceKind, Hole, LotBatch, LotCtx, Storeys } from './facade';
import type { LotLook } from './partyWall';
import type * as THREE from 'three';

export interface FrontVariety {
  /** drawn blinds and the odd sash off level (passed to `windows`) */
  shade: Rng;
  /** a painted ground floor (brick rows with no photo evidence only) */
  paintedGround: boolean;
  /** what stands over the upper windows: the stone lintel as built, or a course of brick on end */
  brickLintels: boolean;
  /** shape of the parapet where there is no cornice */
  parapet: 'flat' | 'centre' | 'ends';
}

export function frontVariety(lot: Lot, bbl: string | undefined): FrontVariety {
  const r = new Rng(Rng.hash(`${lot.id}:front`));
  const seen = !!observedFacade(bbl); // lots with a photo keep what the photo showed
  const p = r.next(), l = r.next(), t = r.next();
  return {
    shade: new Rng(Rng.hash(`${lot.id}:shade`)),
    paintedGround: !seen && p < 0.16,
    brickLintels: !seen && l < 0.28,
    parapet: seen || t < 0.45 ? 'flat' : t < 0.75 ? 'centre' : 'ends',
  };
}

/** A raised middle or two raised ends on a parapet that carries no cornice (12 to 24 triangles). */
export function parapetShape(b: LotBatch, wall: THREE.Material, cap: THREE.Material, W: number, H: number, z: number, shape: FrontVariety['parapet']): void {
  if (shape === 'flat' || W < 4) return;
  const spans = shape === 'centre' ? [[W * 0.28, W * 0.72]] : [[0.02, Math.min(1.1, W * 0.2)], [W - Math.min(1.1, W * 0.2), W - 0.02]];
  for (const [a, c] of spans) {
    b.box(wall, a, H + 0.7, z - 0.25, c, H + 1.15, z, 'frlb');
    b.box(cap, a - 0.05, H + 1.15, z - 0.3, c + 0.05, H + 1.26, z + 0.06, 'frlu');
  }
}

/** is an interior door standing on this flank? (then nothing is put at street level there) */
function doorOnFlank(c: LotCtx, ax: number, az: number, bx: number, bz: number): boolean {
  const dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz || 1;
  return INTERIOR_IDS.some((id) => {
    const d = INTERIORS[id].door;
    const t = Math.max(0, Math.min(1, ((d.x - ax) * dx + (d.z - az) * dz) / L2));
    return Math.hypot(d.x - ax - dx * t, d.z - az - dz * t) < 1.2;
  });
}

/**
 * The street flank of a corner row house: windows on every floor (one now and then bricked up), the basement's stone carried
 * round, and the cornice returned. Replaces the plain box face the builder used to leave there.
 * `frontZ` is the facade plane (-setback) and `front` the facade brick.
 */
export function cornerFlank(c: LotCtx, o: { side: 'left' | 'right'; wall: THREE.Material; trim: THREE.Material; levels: Storeys; frontZ: number; cornice: CorniceKind; look: LotLook }): void {
  const { b, m, W, D, lot } = c;
  const { levels, wall, trim } = o;
  const { bh, floorY, H } = levels;
  const S = -o.frontZ;
  // the wall's x range in the side frame (x along the wall); the street front's corner is at x0 on the right, at x1 on the left
  const x0 = o.side === 'right' ? S : 0, x1 = o.side === 'right' ? D : D - S;
  const len = x1 - x0;
  if (len < 2) return;
  const rng = new Rng(Rng.hash(`${lot.id}:flank`));
  // where the flank stands in the world, for the door check
  const dirX = lot.frontB.x - lot.frontA.x, dirZ = lot.frontB.z - lot.frontA.z, dl = Math.hypot(dirX, dirZ) || 1;
  let ux = dirX / dl, uz = dirZ / dl, org = lot.frontA;
  if (-uz * lot.outward.x + ux * lot.outward.z < 0) { ux = -ux; uz = -uz; org = lot.frontB; }
  const lx = o.side === 'right' ? W : 0;
  const at = (z: number): [number, number] => [org.x + ux * lx + lot.outward.x * z, org.z + uz * lx + lot.outward.z * z];
  const [ax, az] = at(0), [bx, bz] = at(-D);
  const door = doorOnFlank(c, ax, az, bx, bz);
  const n = Math.max(1, Math.min(4, Math.floor((len - 0.4) / 3.6)));
  const xs = bayCentres(len, n).map((x) => x + x0);
  b.with(sideWallFrame(o.side, W, D), () => {
    const holes: Hole[] = [];
    const ww = Math.min(1.0, len / n - 0.8);
    for (let k = 0; k < floorY.length; k++) {
      const wy = floorY[k] + 0.55, wh = k === 0 ? 1.95 : 1.65;
      if (k === 0 && door) continue;
      for (const x of xs) {
        if (rng.chance(0.18)) { // bricked up
          b.rect(o.look.infill, [x - ww / 2, wy, 0.012], [ww, 0, 0], [0, wh, 0], { ru: ww / 3, rv: wh / 3 });
          b.box(trim, x - ww / 2 - 0.08, wy - 0.1, 0, x + ww / 2 + 0.08, wy, 0.08, 'fu');
          b.box(trim, x - ww / 2 - 0.08, wy + wh, 0, x + ww / 2 + 0.08, wy + wh + 0.14, 0.06, 'fd');
          continue;
        }
        windows(b, m, { xs: [x], y: wy, w: ww, h: wh, z: 0, holes, wall, sill: true, lintel: 'flat', noLedge: k >= 1, trim, rng, shade: rng });
      }
    }
    wallWithHoles(b, wall, x0, bh, x1, H, 0, holes);
    if (bh > 0) {
      wallWithHoles(b, m.stoop, x0, 0, x1, bh, 0, []);
      b.box(trim, x0, bh - 0.1, 0, x1, bh + 0.05, 0.07, 'fu');
    }
    corniceOfKind(b, m, x0, x1, H, 0, o.cornice === 'none' ? 'none' : 'plain', 0.45);
  });
}

/** What a long party wall collects over ninety years: an old neighbour's outline, a flue, vents, a few odd small windows. */
export function partyExtras(b: LotBatch, c: { m: LotCtx['m'] }, look: LotLook, o: { x: number; nx: number; zA: number; zB: number; y0: number; topY: number; plain: boolean }): void {
  const { m } = c;
  const rng = look.wall;
  const { x, nx, zA, zB, y0, topY } = o;
  const span = zB - zA, height = topY - y0;
  const u = (len: number): [number, number, number] => [0, 0, nx < 0 ? len : -len];
  const rect = (mat: THREE.Material, z0: number, len: number, y: number, h: number, off: number): void => {
    b.rect(mat, [x + nx * off, y, nx < 0 ? z0 : z0 + len], u(len), [0, h, 0], { ru: len / 3, rv: h / 3, hint: [nx, 0, 0] });
  };
  // where a lower neighbour once stood: only the dark mortar line of its roof and back wall, down to the ground (a filled patch read as a floating band)
  if (rng.chance(0.18)) {
    const len = span * rng.range(0.35, 0.8), front = rng.chance(0.5), z0 = front ? zB - len : zA, h = height * rng.range(0.35, 0.7);
    rect(m.stoop, z0, len, y0 + h, 0.13, 0.014);
    rect(m.stoop, front ? z0 : z0 + len - 0.13, 0.13, 0, y0 + h, 0.014);
  }
  // a flue built out from the wall, standing above the parapet
  if (rng.chance(0.13) && span > 5) {
    const z = zA + rng.range(1, span - 1.8), w = 0.75;
    const xa = nx < 0 ? x - 0.14 : x, xc = nx < 0 ? x : x + 0.14;
    b.box(look.party, xa, y0, z, xc, topY + 0.95, z + w, nx < 0 ? 'lfbu' : 'rfbu');
  }
  // small openings cut in later at no particular height and since bricked up (a party wall carries no glass)
  if (o.plain && rng.chance(0.3) && span > 6) {
    const n = rng.int(1, 2);
    for (let i = 0; i < n; i++) {
      const w = rng.range(0.55, 0.8), h = rng.range(0.7, 1.1);
      const zc = zA + 0.8 + ((span - 1.6) * (i + rng.range(0.25, 0.75))) / n;
      const y = Math.max(y0 + 0.3, topY - 2.9 * rng.int(1, Math.max(1, Math.floor(height / 2.9))) + rng.range(0.6, 1.1));
      if (y + h > topY - 0.4) continue;
      rect(look.infill, zc - w / 2, w, y, h, 0.02);
      const xa = nx < 0 ? x - 0.08 : x, xc = nx < 0 ? x : x + 0.08;
      b.box(m.limestone, xa, y - 0.09, zc - w / 2 - 0.08, xc, y, zc + w / 2 + 0.08, nx < 0 ? 'lu' : 'ru');
      b.box(m.limestone, xa, y + h, zc - w / 2 - 0.08, xc, y + h + 0.12, zc + w / 2 + 0.08, nx < 0 ? 'l' : 'r');
    }
  }
  // vents and a pipe stub
  if (rng.chance(0.2)) {
    const n = rng.int(1, 2);
    for (let i = 0; i < n; i++) {
      const z = zA + rng.range(0.4, span - 0.8), y = y0 + rng.range(0.4, Math.max(0.5, height - 0.8));
      const xa = nx < 0 ? x - 0.12 : x, xc = nx < 0 ? x : x + 0.12;
      b.box(m.stoop, xa, y, z, xc, y + 0.25, z + 0.35, nx < 0 ? 'lu' : 'ru');
    }
  }
}

/**
 * ROWS: the shell of a shallow box bay standing `p` m proud of the facade plane `z`, from y0 to y1: front wall with the caller's
 * openings, the two returns, the soffit on two stone corbels, a lid and a sill course under each floor line. About 30 triangles.
 */
export function bayShell(b: LotBatch, wall: THREE.Material, trim: THREE.Material, x0: number, x1: number, y0: number, y1: number, z: number, p: number, holes: Hole[], floors: readonly number[]): void {
  const zf = z + p;
  wallWithHoles(b, wall, x0, y0, x1, y1, zf, holes);
  b.box(wall, x0, y0, z, x1, y1, zf, 'rl');
  b.box(trim, x0 - 0.05, y0 - 0.16, z, x1 + 0.05, y0, zf + 0.05, 'frld');
  for (const x of [x0 + 0.18, x1 - 0.18]) b.box(trim, x - 0.09, y0 - 0.55, z, x + 0.09, y0 - 0.16, z + p * 0.6, 'frl');
  b.rect(trim, [x0, y1, zf], [x1 - x0, 0, 0], [0, 0, -p], { hint: [0, 1, 0] });
  for (const y of floors) if (y > y0 + 1 && y < y1 - 1) b.box(trim, x0 - 0.03, y - 0.12, zf, x1 + 0.03, y + 0.04, zf + 0.06, 'fud');
}
