/**
 * Brownstone / brick rowhouse. Storey model: raised basement (stoop rise) -> 3.3 m parlour floor -> 2.9 m upper floors.
 * Rusticated basement with recessed windows and an areaway entry, stepped stoop with cheek walls and iron railings,
 * tall recessed double-hung parlour windows (stone hoods, or round-headed on some houses), string courses, bracketed /
 * dentil cornice with coping, roof clutter and drain pipes. Side walls are plain party-wall brick and the rear is
 * a bare brick shell (never seen from the street).
 *
 * Driven by `ctx.spec` (floors, family, stoop, cornice, bays, arched); without a spec every choice falls back to
 * the rng, exactly as before the data-driven pass.
 */
import {
  BASEMENT_H, CHAIN_TILE, IRON_H, IRON_TILE, PARLOUR_H, acUnits, bayCentres, bayCount, corniceOfKind, drainPipe, familyMats, fireEscape, ironFenceRun,
  revealFaces, roofClutter, roofWithParapet, storeyLevels, wallWithHoles, waterTank, windowAwning, windowBars, windows,
} from './facade';
import { lotLook, partyWallDetail, roofDetails } from './partyWall';
import { bayShell, cornerFlank, frontVariety, parapetShape } from './variety';
import { rowStyle } from './rowStyle';
import type { Hole, LotCtx, LotOutput, MaterialFamily, Storeys, V3 } from './facade';
import { DOOR_FENCE_GAP_HALF, doorLocalXs } from '../interiors/doorGaps';
import { ENV14_ON } from '@/world/data/env14';
/** Half width of the basement-entry gap in the areaway fence. 0.5 (a 1.0 m gate) let a wall-hugging player walk into the yard and not back out (H6 P1); 0.8 leaves 1.6 m. */
const ENTRY_GAP_HALF = 0.8;

export interface BrownstoneOpts {
  style: 'brownstone' | 'rowhouse';
  /** build the stoop (scaffolded houses skip it) */
  stoop?: boolean;
  /** distance the facade sits behind the building line (front yard holding the stoop) */
  setback?: number;
  /** force the floor count (otherwise spec.floors, else 3-4) */
  floors?: number;
  /** skip the fine detail (houses hidden behind scaffolding) */
  lite?: boolean;
}

export interface RowResult extends LotOutput { H: number; S: number; floors: number; levels: Storeys; family: MaterialFamily }

/** Pick the masonry family when there is no data: same odds as the original generator. */
function fallbackFamily(style: BrownstoneOpts['style'], r0: number): { family: MaterialFamily; variant: number } {
  if (style === 'brownstone') return r0 < 0.5 ? { family: 'brownstone', variant: 0 } : r0 < 0.85 ? { family: 'brownstone', variant: 1 } : { family: 'limestone', variant: 0 };
  return r0 < 0.3 ? { family: 'paintedBrick', variant: 0 } : r0 < 0.65 ? { family: 'brick', variant: 0 } : { family: 'tanBrick', variant: 0 };
}

export function buildBrownstone(c: LotCtx, opts: BrownstoneOpts): RowResult {
  const { b, m, rng, W, D, spec, lot } = c;
  const lite = !!opts.lite;
  const r0 = rng.next();
  const fam = spec ? { family: spec.family, variant: r0 < 0.5 ? 0 : 1 } : fallbackFamily(opts.style, r0);
  const { front: frontMat, trim } = familyMats(m, fam.family, fam.variant);

  // ---- storeys
  const bh = spec ? (spec.stoop.present ? Math.max(0.6, Math.min(2.2, spec.stoop.heightM)) : 0) : BASEMENT_H;
  const floors = Math.max(2, Math.min(6, Math.round(opts.floors ?? spec?.floors ?? (opts.style === 'rowhouse' ? (rng.chance(0.25) ? 4 : 3) : rng.int(3, 4)))));
  // ROWS: paint, age and a few shape defaults that set this house apart from the one next door (rowStyle.ts)
  const rs = rowStyle(spec?.bbl, fam.family);
  const stood = storeyLevels(bh, floors);
  const levels = { ...stood, H: stood.H + (lite ? 0 : rs?.lift ?? 0) };
  const { H, floorY } = levels;
  const paint = rs?.frame;
  const S = opts.setback ?? (bh > 0 ? 3.0 : 0.35);
  const wantStoop = opts.stoop !== false && bh > 0;

  // shell: brick back/sides (plain party walls); the front wall is built below with its openings cut out
  const look = lotLook(m, lot);
  // FACADE2: a corner house's street flank is a wall with windows (cornerFlank below), not a plain box face
  const cs = lite ? null : c.cornerSide;
  b.box(look.party, 0, 0, -D, W, H, -S, cs === 'left' ? 'rb' : cs === 'right' ? 'lb' : 'rlb');
  const vary = frontVariety(lot, spec?.bbl);

  const bays = bayCount(W, spec);
  const xs = bayCentres(W, bays);
  const doorRoll = rng.chance(0.5); // always drawn: the random stream must not change when the data decides
  const doorBay = (spec?.doorLeft ?? doorRoll) ? 0 : bays - 1;
  const entryBay = doorBay === 0 ? bays - 1 : 0;
  const doorX = xs[doorBay], entryX = xs[entryBay];
  const stoopW = 1.5;
  const stoops: LotOutput['stoops'] = [];
  const fences: NonNullable<LotOutput['fences']> = [];
  const baseHoles: Hole[] = [];
  const upHoles: Hole[] = [];
  const parlourY = floorY[0];

  // ---- raised basement: rusticated dark stone band, recessed windows (barred or grilled), areaway entry beside the stoop
  if (bh > 0) {
    const bwH = Math.min(0.8, bh - 0.55);
    const bsX = xs.filter((x) => x !== doorX && x !== entryX);
    if (bwH > 0.3) {
      windows(b, m, { xs: bsX, y: 0.3, w: 0.9, h: bwH, z: -S, holes: baseHoles, wall: m.stoop, depth: 0.2, sill: true, trim, rng });
      const barred = rng.chance(0.55);
      for (const x of bsX) {
        if (barred) windowBars(b, m, x, 0.3, 0.9, bwH, -S);
        else b.rect(m.chain, [x - 0.45, 0.3, -S + 0.05], [0.9, 0, 0], [0, bwH, 0], { ru: 0.9 / CHAIN_TILE, rv: bwH / CHAIN_TILE });
      }
    }
    const eh = Math.max(0.7, bh - 0.3);
    const entry: Hole = { x0: entryX - 0.45, x1: entryX + 0.45, y0: 0, y1: eh };
    baseHoles.push(entry);
    revealFaces(b, m.stoop, entry, -S, 0.25, false);
    b.rect(m.metal, [entry.x0, 0, -S - 0.25], [0.9, 0, 0], [0, eh, 0], { ru: 0.4, rv: 0.4 });
    b.box(trim, entry.x0 - 0.1, entry.y1, -S, entry.x1 + 0.1, entry.y1 + 0.12, -S + 0.08, 'fd');
    if (rng.chance(0.4)) b.rect(m.rollGate, [entry.x0, 0, -S + 0.06], [0.9, 0, 0], [0, eh - 0.17, 0], { ru: 0.9 / 1.5, rv: 0.85 / 1.5 });
    else b.rect(m.chain, [entry.x0, 0, -S + 0.06], [0.9, 0, 0], [0, eh, 0], { ru: 0.9 / CHAIN_TILE, rv: eh / CHAIN_TILE });
    wallWithHoles(b, m.stoop, 0, 0, W, bh, -S, baseHoles);
  }

  // ---- parlour floor: tall recessed double-hung windows, stone hoods and pale frames; round-headed on some houses
  const arched = spec?.arched ?? (fam.family === 'brownstone' && rng.chance(0.18));
  const masonry = fam.family === 'brick' || fam.family === 'tanBrick';
  const groundMat = !lite && vary.paintedGround && masonry && floors >= 2 ? m.brickPainted : frontMat;
  const parlourXs = xs.filter((_, i) => i !== doorBay);
  const fit = (w: number): number => Math.min(W / bays - 0.45, w * (rs?.ww ?? 1));
  const pw = fit(Math.min(1.1, W / bays - 0.7));
  // ROWS: a box bay over the windows beside the door (rows with a front yard to stand over)
  const bay = !lite && !!rs?.bay && bays >= 3 && bh > 0 && S >= 2;
  const bayX0 = !bay ? 0 : doorBay === 0 ? (xs[0] + xs[1]) / 2 : 0; // to the party line: a set-in bay left a slot of sky
  const bayX1 = !bay ? 0 : doorBay === 0 ? W : (xs[bays - 2] + xs[bays - 1]) / 2;
  const BAY_P = 0.55;
  const inBay = (x: number): boolean => bay && x > bayX0 && x < bayX1;
  const bayHoles: Hole[] = [];
  const pH = arched ? PARLOUR_H - 0.5 - pw / 2 - 0.55 : 2.35;
  windows(b, m, {
    xs: parlourXs, y: parlourY + 0.5, w: pw, h: pH, z: bay ? -S + BAY_P : -S, holes: bay ? bayHoles : upHoles, wall: groundMat, sill: true,
    lintel: 'hood', frame: !lite, arch: arched, trim, rng, shade: vary.shade, paint,
  });

  // ---- upper floors: double-hung windows with flat stone lintels and sills
  const acSpots: { x: number; y: number }[] = [];
  const awningFloor = !lite && rng.chance(0.22) ? rng.int(1, floors - 1) : -1;
  // ROWS: now and then two wide windows where the house next door has three
  const two = !bay && !!rs?.wide && bays === 3 && W >= 5.4;
  const upXs = two ? [W * 0.29, W * 0.71] : xs;
  const uw = two ? Math.min(1.45, W * 0.27) : fit(Math.min(1.0, W / bays - 0.7));
  const lintelMat = rs?.lintel === 'wall' ? frontMat : vary.brickLintels && masonry ? (fam.family === 'brick' ? m.brickAlt : m.brickRed) : undefined;
  for (let k = 1; k < floors; k++) {
    const top = k === floors - 1;
    const wy = floorY[k] + 0.55, wh = (top ? 1.65 : 1.8) * (rs?.wh ?? 1);
    const row = {
      y: wy, w: uw, h: wh, wall: frontMat, sill: true,
      lintel: rs?.lintel === 'hood' || (k === 1 && fam.family === 'brownstone') ? 'hood' as const : 'flat' as const,
      frame: !lite && top, noLedge: k >= 2, trim, rng, shade: vary.shade, paint, lintelTrim: lintelMat,
    };
    windows(b, m, { ...row, xs: upXs.filter((x) => !inBay(x)), z: -S, holes: upHoles });
    if (bay) windows(b, m, { ...row, xs: upXs.filter(inBay), z: -S + BAY_P, holes: bayHoles });
    if (k === awningFloor) {
      const ax = upXs[Math.min(upXs.length - 1, rng.int(0, bays - 1))];
      windowAwning(b, m.darkAwning, ax, wy + wh + 0.12, uw, inBay(ax) ? -S + BAY_P : -S);
    } else {
      for (const x of upXs) if (!inBay(x)) acSpots.push({ x, y: wy });
    }
  }

  // ---- entrance: recessed door, pilasters, hood
  const dh = 2.35;
  const door: Hole = { x0: doorX - 0.55, x1: doorX + 0.55, y0: parlourY, y1: parlourY + dh };
  upHoles.push(door);
  revealFaces(b, groundMat, door, -S, 0.3, false);
  b.doorLeaf(m.metal, door.x0, door.y0, -S - 0.28, 1.1, dh);
  b.rect(m.window, [door.x0 + 0.2, door.y0 + 1.25, -S - 0.26], [0.7, 0, 0], [0, 0.85, 0], { ru: 1, rv: 1, uvRect: [0.1, 0.55, 0.9, 0.9] });
  b.box(trim, doorX - 0.75, parlourY, -S, doorX - 0.55, parlourY + dh, -S + 0.12, 'fl');
  b.box(trim, doorX + 0.55, parlourY, -S, doorX + 0.75, parlourY + dh, -S + 0.12, 'fr');
  b.box(trim, doorX - 0.85, parlourY + dh, -S, doorX + 0.85, parlourY + dh + 0.32, -S + 0.28, 'frlud');
  // (behind a bay there is no wall: the bay closes the house there)
  const wx0 = bay && doorBay !== 0 ? bayX1 : 0, wx1 = bay && doorBay === 0 ? bayX0 : W;
  if (groundMat === frontMat) wallWithHoles(b, frontMat, wx0, parlourY, wx1, H, -S, upHoles);
  else {
    wallWithHoles(b, groundMat, wx0, parlourY, wx1, floorY[1], -S, upHoles);
    wallWithHoles(b, frontMat, wx0, floorY[1], wx1, H, -S, upHoles);
  }
  if (bay) bayShell(b, frontMat, trim, bayX0, bayX1, parlourY, H, -S, BAY_P, bayHoles, floorY);
  if (bh === 0) b.box(m.stoop, doorX - 0.75, 0, -S, doorX + 0.75, 0.17, -S + 0.4, 'fru'); // flush row: one stone step

  // ---- string courses, water table and quoins
  if (!lite) {
    if (bh > 0) {
      b.box(trim, 0, bh - 0.1, -S, Math.max(0.01, doorX - 0.75), bh + 0.05, -S + 0.07, 'fu');
      b.box(trim, doorX + 0.75, bh - 0.1, -S, W, bh + 0.05, -S + 0.07, 'fu');
    }
    if (fam.family === 'brownstone' || fam.family === 'limestone' || rng.chance(0.5)) {
      for (let k = 1; k < floors; k++) b.box(trim, 0, floorY[k] - 0.12, -S, W, floorY[k] + 0.04, -S + 0.07, 'fud');
    }
    if (rng.chance(opts.style === 'rowhouse' ? 0.6 : 0.25)) {
      b.box(trim, 0, parlourY, -S, 0.34, H - 0.55, -S + 0.05, 'fr');
      b.box(trim, W - 0.34, parlourY, -S, W, H - 0.55, -S + 0.05, 'fl');
    }
  }

  // ---- stoop: stone treads, sloped cheek walls, iron railings
  if (wantStoop) {
    const x0 = doorX - stoopW / 2, x1 = doorX + stoopW / 2, cw = 0.15;
    const xt0 = x0 + cw, xt1 = x1 - cw;
    const landing = 0.9;
    const steps = Math.max(3, Math.min(7, Math.round(bh / 0.21) - 1));
    const run = Math.min(0.32, (S - landing - 0.1) / steps), rise = bh / (steps + 1);
    const zLand = -S + landing, zEnd = zLand + run * steps;
    b.box(m.stoop, xt0, 0, -S, xt1, bh, zLand, 'fu');
    for (let i = 0; i < steps; i++) {
      const zf = zLand + run * (steps - i);
      b.box(m.stoop, xt0, 0, zf - run, xt1, rise * (i + 1), zf, 'fu');
    }
    const yF = rise + 0.4, yL = bh + 0.4;
    for (const s of [-1, 1]) {
      const xo = s < 0 ? x0 : x1, xi = s < 0 ? xt0 : xt1;
      const xa = Math.min(xo, xi);
      const prof: [number, number][] = [[zEnd, 0], [zEnd, yF], [zLand, yL], [-S, yL], [-S, 0]];
      b.polyFacing(m.stoop, prof.map(([z, y]): V3 => [xo, y, z]), [s, 0, 0]);
      b.polyFacing(m.stoop, prof.map(([z, y]): V3 => [xi, y, z]), [-s, 0, 0]);
      b.rect(m.stoop, [xa, yF, zEnd], [cw, 0, 0], [0, yL - yF, zLand - zEnd], { hint: [0, 1, 0] });
      b.rect(m.stoop, [xa, yL, zLand], [cw, 0, 0], [0, 0, -landing], { hint: [0, 1, 0] });
      b.rect(m.stoop, [xa, 0, zEnd], [cw, 0, 0], [0, yF, 0], { hint: [0, 0, 1] });
      // railing on the cheek: newel posts, handrail on top of a cast-iron strip (stoop-railing variant) that follows the slope
      const rx = (xo + xi) / 2, rh = IRON_H;
      b.bar(m.metal, [rx, yF, zEnd - 0.05], [rx, yF + rh + 0.04, zEnd - 0.05], 0.07);
      b.bar(m.metal, [rx, yL, -S + 0.08], [rx, yL + rh + 0.04, -S + 0.08], 0.07);
      b.bar(m.metal, [rx, yF + rh + 0.03, zEnd - 0.05], [rx, yL + rh + 0.03, zLand], 0.05);
      b.bar(m.metal, [rx, yL + rh + 0.03, zLand], [rx, yL + rh + 0.03, -S + 0.08], 0.05);
      const slopeLen = Math.hypot(zLand - zEnd, yL - yF);
      b.rect(m.ironStoop, [rx, yF, zEnd - 0.05], [0, yL - yF, zLand - zEnd + 0.05], [0, rh, 0], { ru: slopeLen / IRON_TILE, rv: 1 });
      b.rect(m.ironStoop, [rx, yL, zLand], [0, 0, -(landing - 0.08)], [0, rh, 0], { ru: (landing - 0.08) / IRON_TILE, rv: 1 });
    }
    stoops.push({ x0, x1, z0: -S, z1: zEnd });
    // areaway fence along the building line (spear variant), open at the stoop foot and the basement entry
    if (!lite && S >= 2) {
      // a shop door on this building line (The Wax Museum) opens a third gap so the doorstep is walkable
      const doorGaps = doorLocalXs(lot).map((dx) => [dx - DOOR_FENCE_GAP_HALF, dx + DOOR_FENCE_GAP_HALF]);
      const gaps = [[x0 - 0.05, x1 + 0.05], [entryX - ENTRY_GAP_HALF, entryX + ENTRY_GAP_HALF], ...doorGaps].sort((p, q) => p[0] - q[0]);
      let cx = 0.05;
      const run = (x0f: number, x1f: number): void => {
        if (x1f - x0f < 0.05) return; // same cut-off as ironFenceRun: no quad, no collider
        ironFenceRun(b, m.ironAreaway, x0f, x1f, -0.1);
        fences.push({ x0: x0f, x1: x1f, z: -0.1 });
      };
      for (const [g0, g1] of gaps) { run(cx, Math.min(g0, W - 0.05)); cx = Math.max(cx, g1); }
      run(cx, W - 0.05);
      for (const px of [0.05, x0 - 0.05, x1 + 0.05, W - 0.05]) b.box(m.metal, px - 0.05, 0, -0.15, px + 0.05, IRON_H + 0.1, -0.05, 'fru');
    }
  }

  // ---- yard dressing: trash cans and a planter beside the entry, cellar doors set into the ground
  if (!lite && bh > 0) {
    const inward = entryBay === 0 ? 1 : -1;
    const cans = rng.int(1, 2);
    for (let i = 0; i < cans; i++) {
      const cx = entryX + inward * (0.85 + i * 0.5);
      b.box(m.metal, cx - 0.22, 0, -S + 0.12, cx + 0.22, 0.75, -S + 0.56, 'frlu');
    }
    if (rng.chance(0.5)) {
      const px = doorX + (doorBay === 0 ? 1 : -1) * 1.35;
      if (px > 0.6 && px < W - 0.6) {
        b.box(m.stoop, px - 0.4, 0, -S + 0.1, px + 0.4, 0.42, -S + 0.5, 'frlu');
        b.rect(m.roof, [px - 0.34, 0.43, -S + 0.46], [0.68, 0, 0], [0, 0, -0.32], { ru: 0.2, rv: 0.1 });
      }
    }
    if (rng.chance(0.22)) {
      for (const dx of [-0.46, 0.46]) b.box(m.metal, entryX + dx - 0.42, 0, -S + 0.9, entryX + dx + 0.42, 0.07, -S + 1.9, 'fu');
    }
  }

  // ---- cornice, parapet, roof
  const kind = lite ? 'plain' : spec ? spec.cornice : rng.chance(0.55) ? 'dentil' : 'bracket';
  const proud = rs?.proud ?? 0.6;
  if (bay) {
    corniceOfKind(b, m, wx0 || 0, wx1, H, -S, kind, proud);
    corniceOfKind(b, m, bayX0, bayX1, H, -S + BAY_P, kind, proud);
    if (kind === 'none') b.box(trim, bayX0 - 0.05, H - 0.05, -S + BAY_P, bayX1 + 0.05, H + 0.12, -S + BAY_P + 0.08, 'frlu');
  } else corniceOfKind(b, m, 0, W, H, -S, kind, proud);
  roofWithParapet(b, m, { x0: 0, x1: W, zBack: -D, zFront: -S, y: H, frontMat, sideMat: look.party, coping: m.limestone, roof: look.roof, exposeL: cs === 'left', exposeR: cs === 'right' });
  if (kind === 'none') parapetShape(b, frontMat, m.limestone, W, H, -S, vary.parapet);
  if (cs) cornerFlank(c, { side: cs, wall: masonry || fam.family === 'paintedBrick' ? frontMat : look.party, trim, levels, frontZ: -S, cornice: kind, look });
  partyWallDetail(b, m, look, { W, D, y0: bh + PARLOUR_H, topY: H, zFront: -S, cornerSide: c.cornerSide });
  if (!lite) roofDetails(b, m, look, { x0: 0, x1: W, zBack: -D, zFront: -S, y: H });
  if (!lite) roofClutter(b, m, rng, { x0: 0, x1: W, zBack: -D, zFront: -S, y: H, brick: look.party, chimney: 0.45, skylight: 0.25, bulkhead: floors >= 4 ? 0.3 : 0.12, dishes: 0.3 });
  // NYC water tanks stand on buildings of about six storeys and up (pressure); a four-storey flat rarely has one
  if (floors >= 4 && rng.chance(!ENV14_ON ? 0.6 : floors >= 6 ? 0.9 : floors >= 5 ? 0.4 : 0.08)) waterTank(b, m, W * 0.5, H, -D + 2.4);
  const feChance = spec ? (floors >= 4 && bays >= 3 ? 0.3 : 0.08) : 0.25;
  if (floors >= 3 && bays >= 2 && rng.chance(feChance) && !bay && !two) {
    const ys = floorY.slice(1).map((y) => y + 0.55);
    const bx = [xs[0] - 0.7, xs[1] + 0.7];
    fireEscape(b, m, Math.max(0.15, bx[0]), Math.min(W - 0.15, bx[1]), -S, ys);
  } else {
    acUnits(b, m, rng, acSpots, -S);
  }
  if (!lite && rng.chance(0.4)) drainPipe(b, m, rng.chance(0.5) ? 0.14 : W - 0.14, 0.2, H - 0.4, -S);

  return { body: [{ x0: 0, x1: W, z0: -D, z1: -S }], stoops, fences, H, S, floors, levels, family: fam.family };
}

