/**
 * KOSCEAST builder: the rows of koscEast.ts, drawn with the facade kit and the Kit's existing materials (no new material class;
 * paint is the one flat vertex-coloured material). Front yards, stairs, fences, balconies and the three corner buildings the kit
 * cannot say are drawn here. Detail 0 (phone) and the far silhouette get massing, panes, cornices and signs only.
 */
import type * as THREE from 'three';
import type { BuildCtx } from '../buildPark';
import { Kit, colorOf, type V3 } from '../kit';
import { signBoard } from '../parts';
import { buildFacadeLot } from './build';
import { resolveFacade, type ResolvedFacade } from './record';
import { FIVE_GUTTERS, SALTBOX, STOOP_ROW, type EastLot } from './koscEast';

const HINT: V3 = [0, 0, -1];
const OUT: [number, number] = [0, -1];

/**
 * The same kit seen through a turned and moved frame: the child's (x, z) is (ox + ux x - uz z, oz + uz x + ux z) of the parent.
 * A pure rotation, so winding holds. Used for a front set back behind the building line and for a second street face.
 */
export function turned(k: Kit, ox: number, oz: number, ux = 1, uz = 0): Kit {
  const p = (v: V3): V3 => [ox + ux * v[0] - uz * v[2], v[1], oz + uz * v[0] + ux * v[2]];
  const p2 = (x: number, z: number): [number, number] => [ox + ux * x - uz * z, oz + uz * x + ux * z];
  const c = Object.create(k) as Kit;
  c.tri = (mat, a, b, d, o) => k.tri(mat, p(a), p(b), p(d), o?.hint ? { ...o, hint: [ux * o.hint[0] - uz * o.hint[2], o.hint[1], uz * o.hint[0] + ux * o.hint[2]] } : o);
  c.solidPoly = (pts) => k.solidPoly(pts.map((q) => p2(q[0], q[1])));
  c.solidSeg = (x0, z0, x1, z1) => k.solidSeg(...p2(x0, z0), ...p2(x1, z1));
  c.solidCircle = (x, z, r) => k.solidCircle(...p2(x, z), r);
  return c;
}

// ------------------------------------------------------------------ small parts on a face (front on z = 0, street toward -z)

/** flat paint on the face, `pr` proud of it */
function paint(k: Kit, x0: number, x1: number, y0: number, y1: number, hex: string, pr = 0.03): void {
  if (k.far) return;
  k.quad(k.flatM, [x0, y0, -pr], [x1, y0, -pr], [x1, y1, -pr], [x0, y1, -pr], { hint: HINT, color: colorOf(hex), ru: 1, rv: 1 });
}
function face(k: Kit, mat: THREE.Material, x0: number, x1: number, y0: number, y1: number, pr: number): void {
  if (k.far) return;
  k.quad(mat, [x0, y0, -pr], [x1, y0, -pr], [x1, y1, -pr], [x0, y1, -pr], { hint: HINT, ru: 1, rv: 1 });
}
function paintTri(k: Kit, a: [number, number], b: [number, number], c: [number, number], hex: string, pr: number): void {
  k.tri(k.flatM, [a[0], a[1], -pr], [b[0], b[1], -pr], [c[0], c[1], -pr], { hint: HINT, color: colorOf(hex) });
}
/** a box in flat paint */
function block(k: Kit, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, hex: string, bottom = false): void {
  k.box(k.flatM, x0, y0, z0, x1, y1, z1, { color: colorOf(hex), bottom });
}
function rail(k: Kit, a: V3, b: V3, t: number, hex = '#1b1c1e'): void { k.bar(k.flatM, a, b, t, { color: colorOf(hex) }); }
/** a window: a pane with a painted frame and, up close, glazing bars */
function win(k: Kit, detail: number, x0: number, x1: number, y0: number, y1: number, frame: string, cols = 2, pr = 0.04, rows = 2): void {
  if (k.far) return;
  face(k, k.m('window', Math.round(x0 * 3 + y0) & 1), x0, x1, y0, y1, pr);
  if (detail === 0) return;
  const t = 0.08, q = pr + 0.015;
  paint(k, x0 - t, x1 + t, y1, y1 + t, frame, q); paint(k, x0 - t, x1 + t, y0 - t, y0, frame, q);
  paint(k, x0 - t, x0, y0, y1, frame, q); paint(k, x1, x1 + t, y0, y1, frame, q);
  for (let i = 1; i < cols; i++) { const x = x0 + ((x1 - x0) * i) / cols; paint(k, x - 0.03, x + 0.03, y0, y1, frame, q); }
  if (detail > 1) for (let i = 1; i < rows; i++) { const y = y0 + ((y1 - y0) * i) / rows; paint(k, x0, x1, y - 0.025, y + 0.025, frame, q); }
}
/** iron fence along z, from x0 to x1: rails, pickets, posts; `sun` = fan panels */
function fence(k: Kit, detail: number, x0: number, x1: number, z: number, h: number, hex = '#141516', sun = false): void {
  if (k.far || detail === 0) return;
  rail(k, [x0, h, z], [x1, h, z], 0.05, hex);
  rail(k, [x0, 0.2, z], [x1, 0.2, z], 0.05, hex);
  const step = detail > 1 ? 0.3 : 0.75;
  for (let x = x0 + step / 2; x < x1; x += step) rail(k, [x, 0, z], [x, h + (detail > 1 ? 0.14 : 0), z], 0.03, hex);
  for (const x of [x0 + 0.05, x1 - 0.05]) rail(k, [x, 0, z], [x, h + 0.2, z], 0.09, hex);
  if (sun && detail > 1) for (let cx = x0 + 1; cx < x1 - 0.5; cx += 1.8) for (let i = 0; i < 5; i++) {
    const a = Math.PI * (0.15 + i * 0.175);
    rail(k, [cx, 0.25, z - 0.03], [cx + Math.cos(a) * 0.75, 0.25 + Math.sin(a) * 0.75, z - 0.03], 0.035, hex);
  }
}
function shrub(k: Kit, x: number, z: number, r: number, h: number, hex: string): void {
  if (k.far) return;
  k.cone(k.flatM, x, z, r, 0, h, 7, { color: colorOf(hex), r1: r * 0.35 });
}
function bin(k: Kit, x: number, z: number): void { block(k, x, 0, z, x + 0.6, 1.0, z + 0.65, '#8f9498'); }
/** a parked car as two boxes on four wheels, nose to the house */
function yardCar(k: Kit, cx: number, z0: number, z1: number, hex: string): void {
  if (k.far) return;
  block(k, cx - 0.85, 0.3, z0, cx + 0.85, 0.85, z1, hex, true);
  block(k, cx - 0.78, 0.85, z0 + (z1 - z0) * 0.28, cx + 0.78, 1.35, z0 + (z1 - z0) * 0.74, hex);
  for (const x of [cx - 0.9, cx + 0.68]) for (const z of [z0 + 0.35, z1 - 0.9]) block(k, x, 0, z, x + 0.22, 0.6, z + 0.55, '#161616');
}
function tags(k: Kit, x0: number, x1: number, n: number, y = 0.35): void {
  const cols = ['#4f5d6b', '#7a3f4a', '#3d5a4a', '#b9b4a4'];
  for (let i = 0; i < n; i++) { const x = x0 + ((i * 2.618) % 1) * Math.max(0.1, x1 - x0 - 1); paint(k, x, x + 0.7 + (i % 3) * 0.25, y + (i % 2) * 0.3, y + 0.8 + (i % 3) * 0.22, cols[i % 4], 0.045 + i * 0.001); }
}

// ------------------------------------------------------------------ the house lots

/** sill and head of a floor's windows as the kit draws them */
function winY(r: ResolvedFacade, f: number): [number, number] {
  const L = r.levels[f], y = L.y0 + Math.max(0.5, (L.h - L.win.h) * 0.42);
  return [y, y + L.win.h];
}

/** what one house has beyond the kit: `k` is already at its front, x 0..r.width, the yard at z -s..0 */
function dress(k: Kit, e: EastLot, r: ResolvedFacade, detail: number): void {
  if (k.far) return;
  const W = r.width, H = r.height, s = e.setback, zf = -s + 0.12;
  // records count bays from the left as seen from the street; local x runs right to left
  const bayX = (b: number): number => (r.bays - 1 - b) * (W / r.bays) + W / r.bays / 2;
  const door = r.door ? bayX(r.door.bay) : W / 2;
  if (s > 1.5) {
    k.floor(k.flatM, [[0, -s], [W, -s], [W, 0], [0, 0]], 0.02, { color: colorOf('#77746d') });
    k.solidSeg(0, zf, W, zf);
  }
  switch (e.style) {
    case 'whitepair': {
      paint(k, 0, W, 0, H + r.parapet - 0.3, '#e9e7e0', 0.008);
      for (let y = 0.45; y < H - 0.4; y += detail > 1 ? 0.38 : 0.76) paint(k, 0, W, y, y + 0.018, '#c4c2bb', 0.012);
      // the toothed strip along the shared edge
      if (detail > 0) for (let y = 0.3, i = 0; y < H - 0.5; y += 0.38, i++) paint(k, 0, i % 2 ? 0.22 : 0.4, y, y + 0.3, '#d3d0c6', 0.018);
      // barred basement window beside the stoop, shrubs and the fence
      const bx = door > W / 2 ? W * 0.28 : W * 0.72;
      win(k, detail, bx - 0.55, bx + 0.55, 0.35, 1.15, '#d8d6cf', 2, 0.03, 1);
      if (detail > 0) for (let x = bx - 0.45; x < bx + 0.5; x += 0.18) rail(k, [x, 0.3, -0.12], [x, 1.2, -0.12], 0.025);
      for (const dx of [-0.8, 0.1, 0.9]) shrub(k, bx + dx, -s + 0.8, 0.4, 0.75 + Math.abs(dx) * 0.4, '#2f4a2c');
      fence(k, detail, 0, W, zf, 1.1);
      break;
    }
    case 'clapboard': {
      paint(k, 0, W, r.baseH, H - 0.2, '#e2e0d8', 0.008);
      for (let y = r.baseH + 0.2; y < H - 0.4; y += detail > 1 ? 0.2 : 0.6) paint(k, 0, W, y, y + 0.02, '#b9b7ae', 0.012);
      paint(k, 0, W, 0, r.baseH, '#8a3a2c', 0.015);
      win(k, detail, W * 0.55, W * 0.55 + 1.1, 0.35, 1.0, '#e2e0d8', 2, 0.03, 1);
      // the oval glass of the brown door
      if (detail > 0) { const y = r.baseH + 1.65; for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2, b = ((i + 1) / 8) * Math.PI * 2; paintTri(k, [door, y], [door + Math.cos(a) * 0.24, y + Math.sin(a) * 0.45], [door + Math.cos(b) * 0.24, y + Math.sin(b) * 0.45], '#9fb3bd', 0.065); } }
      // roof deck
      if (detail > 0) { rail(k, [0.1, H + 1.1, 0.2], [W - 0.1, H + 1.1, 0.2], 0.06, '#d8d6cf'); for (let x = 0.15; x < W; x += detail > 1 ? 0.5 : 1.4) rail(k, [x, H + 0.1, 0.2], [x, H + 1.1, 0.2], 0.04, '#d8d6cf'); }
      // the big purple bush
      for (const [dx, dz, rr, h] of [[0.9, 0.9, 0.7, 1.5], [1.6, 1.3, 0.55, 1.15], [0.6, 1.7, 0.45, 0.9]]) shrub(k, dx, -s + dz, rr, h, '#74468f');
      fence(k, detail, 0, W, zf, 1.0);
      break;
    }
    case 'charcoal': {
      const pale = '#cfc8b6', xr = bayX(1), half = W / r.bays / 2;
      for (let f = 0; f < r.floors; f++) {
        const [y0, y1] = winY(r, f);
        if (detail > 0) block(k, bayX(0) - 0.12, y1, -0.17, bayX(0) + 0.12, y1 + 0.36, 0, pale);
        const fy = r.levels[f].y0;
        if (f === 0) { win(k, detail, xr - 0.8, xr + 0.8, fy + 0.3, fy + 2.5, '#101012', 2); continue; }
        win(k, detail, xr - 0.85, xr + 0.85, fy + 0.12, fy + 2.4, '#101012', 2, 0.04, 1);
        if (detail > 0) { paint(k, xr - 1.05, xr + 1.05, fy + 2.48, fy + 2.72, pale, 0.07); block(k, xr - 0.12, fy + 2.45, -0.17, xr + 0.12, fy + 2.8, 0, pale); }
        const out = f < 3 ? 0.95 : 0.12;
        if (f < 3) block(k, xr - half + 0.25, fy - 0.1, -out, xr + half - 0.25, fy + 0.1, 0, '#9b9993', true);
        const a = xr - half + 0.3, b = xr + half - 0.3;
        rail(k, [a, fy + 1.1, -out], [b, fy + 1.1, -out], 0.05);
        if (detail > 0) { for (let x = a; x <= b + 0.01; x += detail > 1 ? 0.22 : 0.9) rail(k, [x, fy + 0.1, -out], [x, fy + 1.1, -out], 0.025); if (f < 3) for (const x of [a, b]) rail(k, [x, fy + 1.1, -out], [x, fy + 1.1, 0], 0.04); }
        if (f === 1 && detail > 0) for (let i = 0; i < 5; i++) block(k, a + 0.15 + i * 0.5, fy + 0.1, -0.85 + (i % 2) * 0.3, a + 0.45 + i * 0.5, fy + 0.45 + (i % 3) * 0.25, -0.55 + (i % 2) * 0.3, i % 2 ? '#35603a' : '#4a7340');
      }
      // black tube lamps by the door
      for (const dx of [-0.9, 0.9]) if (detail > 1) k.cyl(k.flatM, door + dx, -0.12, 0.07, 1.6, 2.3, 6, { color: colorOf('#0c0c0d') });
      // side walls: pale panels in a grid
      for (const [ox, uz] of [[0, -1], [W, 1]] as const) {
        const d = Math.min(r.depth, 9);
        const side = turned(k, ox, uz < 0 ? d : 0, 0, uz);
        for (let y = 0.3; y + 1.3 < H; y += 1.45) for (let u = 0.15; u + 1.3 <= d; u += 1.45) paint(side, u, u + 1.32, y, y + 1.32, '#c9c6bc', 0.02);
      }
      fence(k, detail, 0, W, -s + 0.1, 0.9);
      break;
    }
    case 'peachfront': {
      const p = bayX(1), a = 0.35, b = W - 0.35;
      // the deep porch: a dark recess with its two doors, a slab over it
      paint(k, a, b, 0.1, 2.75, '#3a2c28', 0.015);
      paint(k, p - 0.5, p + 0.5, r.baseH, r.baseH + 2.3, '#6a5348', 0.055);
      paint(k, a, b, 2.75, 2.95, '#cbb8a4', 0.06);
      if (detail > 0) { block(k, a - 0.1, 2.75, -0.3, b + 0.1, 2.95, 0, '#bfa895', true); for (const x of [a, W / 2, b]) rail(k, [x, 0, -0.2], [x, 2.75, -0.2], 0.09, '#d8d2c6'); }
      for (const x of [W * 0.18, W * 0.57, W * 0.83]) paint(k, x, x + 0.14, H - 1.1, H, '#a97f6a', 0.02);
      break;
    }
    case 'peach': {
      const y = r.baseH + 2.45, w = 1.1;
      if (detail > 0) {
        const white = colorOf('#ecebe6');
        k.quad(k.flatM, [door - w, y, -0.55], [door, y + 0.55, -0.55], [door, y + 0.55, 0], [door - w, y, 0], { hint: [-1, 1, 0], color: white });
        k.quad(k.flatM, [door + w, y, -0.55], [door + w, y, 0], [door, y + 0.55, 0], [door, y + 0.55, -0.55], { hint: [1, 1, 0], color: white });
        paintTri(k, [door - w, y], [door + w, y], [door, y + 0.55], '#f1f0ea', 0.54);
        paint(k, door - 0.02, door + 0.02, r.baseH, r.baseH + 2.3, '#d8d2c6', 0.07);
        if (detail > 1) for (let x = door - 0.7; x <= door + 0.71; x += 0.17) rail(k, [x, r.baseH, -0.1], [x, r.baseH + 2.2, -0.1], 0.02);
      }
      // the yard: a car, bins, sacks; the gate is part of the fence
      const cx = door < W / 2 ? W - 1.5 : 1.5;
      yardCar(k, cx, -s + 0.35, -0.35, ['#9a9da1', '#27384f', '#7b2b25'][Math.round(e.rec.bbl.charCodeAt(9)) % 3]);
      bin(k, door < W / 2 ? 0.2 : W - 0.8, -1.1);
      if (detail > 1) { block(k, W / 2 - 0.3, 0, -1.0, W / 2 + 0.2, 0.45, -0.5, '#20211f'); block(k, W / 2 + 0.05, 0, -1.5, W / 2 + 0.45, 0.3, -1.1, '#7a6a52'); }
      fence(k, detail, 0, W, zf, 1.55);
      break;
    }
    case 'oldclap': {
      paint(k, 0, W, r.baseH, H - 0.15, '#b8c4b2', 0.008);
      for (let y = r.baseH + 0.2; y < H - 0.3; y += detail > 1 ? 0.2 : 0.6) paint(k, 0, W, y, y + 0.02, '#98a392', 0.012);
      // metal hood over the side door
      if (detail > 0) k.quad(k.flatM, [door - 0.8, r.baseH + 2.4, -0.7], [door + 0.8, r.baseH + 2.4, -0.7], [door + 0.8, r.baseH + 2.75, 0], [door - 0.8, r.baseH + 2.75, 0], { hint: [0, 1, -1], color: colorOf('#8d9296') });
      // a car under a tan cover beside it
      const cx = W - 1.4;
      block(k, cx - 0.9, 0.25, -s + 0.3, cx + 0.9, 0.95, -0.3, '#b59a73', true);
      block(k, cx - 0.72, 0.95, -s + 0.8, cx + 0.72, 1.4, -0.85, '#bea47d');
      fence(k, detail, 0, W, zf, 1.0, '#33302c');
      break;
    }
    case 'redfive':
    case 'redblack': {
      const black = e.style === 'redblack';
      const frame = black ? '#121213' : '#e8e6df';
      const gx = bayX(0), sx = bayX(1);
      // the garage door's slats
      if (detail > 1) for (let y = 0.45; y < 2.2; y += 0.42) paint(k, gx - 1.18, gx + 1.18, y, y + 0.02, black ? '#2c2c2e' : '#bdbab2', 0.075);
      // one wide triple window per floor
      for (const f of [1, 2]) {
        const c = f === 1 ? gx : W / 2, y0 = r.levels[f].y0 + 0.75;
        win(k, detail, c - 1.2, c + 1.2, y0, y0 + 1.5, frame, 3, 0.04, 1);
        if (detail > 0) { paint(k, c - 1.35, c + 1.35, y0 - 0.22, y0 - 0.08, '#b9a794', 0.07); paint(k, c - 1.35, c + 1.35, y0 + 1.58, y0 + 1.78, '#7c3428', 0.07); }
        if (e.mark === 'baywindow' && f === 1 && detail > 0) { block(k, c - 1.3, y0 - 0.15, -0.5, c + 1.3, y0 + 1.65, 0, frame, true); win(k, detail, c - 1.15, c + 1.15, y0, y0 + 1.5, frame, 3, 0.53, 1); }
      }
      // paired doors at the first floor, up a long straight steel stair
      const dy = r.levels[1].y0;
      paint(k, sx - 0.85, sx + 0.85, dy, dy + 2.35, frame, 0.04);
      for (const x of [sx - 0.76, sx + 0.06]) {
        paint(k, x, x + 0.7, dy, dy + 2.25, black ? '#0e0e0f' : '#4a2f27', 0.055);
        if (detail > 0) paint(k, x + 0.18, x + 0.52, dy + 1.45, dy + 1.95, '#8fa4b0', 0.065);
      }
      const steel = black ? '#1a1a1b' : '#3d4044', run = s - 0.3, n = detail > 1 ? 14 : 7;
      block(k, sx - 0.7, dy - 0.12, -0.65, sx + 0.7, dy, 0, steel, true);
      for (let i = 0; i < n; i++) { const t = i / n, y = dy * (1 - t) - dy / n, z = -0.65 - (run - 0.65) * t; block(k, sx - 0.6, y - 0.04, z - (run - 0.65) / n, sx + 0.6, y + 0.03, z, steel, true); }
      for (const x of [sx - 0.65, sx + 0.65]) {
        rail(k, [x, dy - 0.1, -0.65], [x, 0, -run], 0.09, steel);
        if (detail > 0) { rail(k, [x, dy + 0.9, -0.65], [x, 0.95, -run], 0.05, steel); rail(k, [x, dy, -0.65], [x, dy + 0.9, -0.65], 0.05, steel); rail(k, [x, 0, -run], [x, 0.95, -run], 0.06, steel); rail(k, [x, dy + 0.9, -0.65], [x, dy + 0.9, 0], 0.05, steel); }
      }
      // gutter along the low roof edge and a downpipe
      block(k, 0, H - 0.05, -0.16, W, H + 0.14, 0, frame, true);
      if (detail > 0) rail(k, [0.14, 0, -0.1], [0.14, H, -0.1], 0.1, frame);
      if (e.mark === 'slats') { if (detail > 0) for (let x = 0.1; x < W - 0.1; x += detail > 1 ? 0.22 : 0.6) block(k, x, 0.1, zf - 0.03, x + 0.14, 1.6, zf + 0.03, '#cfc8b8'); }
      else fence(k, detail, 0, W, zf, 1.75, '#111213', true);
      break;
    }
    case 'stooprow':
      fence(k, detail, 0, W, zf, 0.95);
      break;
  }
}

/** a run of house lots, `lots` left to right as seen from the street, filling `w` metres of the site from local x = at */
function* houses(c: BuildCtx, lots: readonly EastLot[], at: number, w: number): Generator<void> {
  const rs = lots.map((e) => resolveFacade(e.rec, e.lot));
  const scale = w / rs.reduce((n, r) => n + r.width, 0);
  let x = at;
  for (let i = lots.length - 1; i >= 0; i--) {
    const e = lots[i];
    const r = { ...rs[i], width: rs[i].width * scale };
    const k = turned(c.k, x, e.setback);
    buildFacadeLot(k, r, 0, c.detail);
    dress(k, e, r, c.detail);
    x += r.width;
    yield;
  }
}

// ------------------------------------------------------------------ the south-east corner: Gothic trim in pale terracotta

/** one street face of the Gothic block: `L` long, its corner end (chamfered) at x = 0 when `cornerLow`, else at x = L */
function gothicFace(k: Kit, detail: number, L: number, cut: number, cornerLow: boolean, pink: boolean): void {
  const trim = k.m('limestone');
  const x0 = cornerLow ? cut : 0, x1 = cornerLow ? L : L - cut;
  const n = Math.max(1, Math.round((x1 - x0) / 4.2)), p = (x1 - x0) / n;
  // street floor: black plinth, tall black-framed windows with white blinds; the east bays are pink and purple fronts
  paint(k, x0, x1, 0, 0.55, '#161417', 0.05);
  const lobby = cornerLow ? 1 : n - 2;
  for (let i = 0; i < n; i++) {
    const a = x0 + i * p + 0.45, b = x0 + (i + 1) * p - 0.45;
    if (pink && i >= n - 4) {
      paint(k, a - 0.45, b + 0.45, 0, 3.55, i % 2 ? '#d5679c' : '#7e4f97', 0.06);
      win(k, detail, a + 0.1, b - 0.1, 0.7, 2.7, i % 2 ? '#8f3e68' : '#4f2f63', 3, 0.075, 1);
      continue;
    }
    win(k, detail, a, b, 0.75, 3.5, '#17181a', 3, 0.04, 3);
    paint(k, a, b, 2.55, 3.5, '#e8e6e0', 0.05);
    if (i === lobby) {
      paint(k, a, b, 0, 2.9, '#141416', 0.065); win(k, detail, a + 0.5, b - 0.5, 0.1, 2.6, '#2a2b2e', 2, 0.08, 1);
      if (detail > 0) for (const x of [a + 0.1, b - 0.55]) { block(k, x, 0, -0.55, x + 0.45, 0.5, -0.1, '#232325'); shrub(k, x + 0.22, -0.32, 0.3, 1.3, '#355c33'); }
    }
  }
  if (pink) signBoard(k, 'PINK PELICAN NAILS', x0 + (n - 2) * p, 3.0, -0.07, OUT, 4.4, '#e58ab4', '#3a1430', 0.06);
  // the band of small pointed arches over the street floor
  face(k, trim, x0, x1, 4.6, 4.85, 0.16);
  face(k, trim, x0, x1, 3.75, 3.9, 0.12);
  if (detail > 0) {
    const m = Math.round((x1 - x0) / (detail > 1 ? 0.7 : 1.4)), q = (x1 - x0) / m;
    for (let i = 0; i < m; i++) {
      const a = x0 + i * q, mid = a + q / 2;
      k.bar(trim, [a + 0.05, 3.95, -0.09], [mid, 4.55, -0.09], 0.09);
      k.bar(trim, [mid, 4.55, -0.09], [a + q - 0.05, 3.95, -0.09], 0.09);
    }
  }
  // three upper floors: big black multi-pane windows, stone-framed brick panels between, thin twisted columns at the bays
  const floors = [4.95, 7.75, 10.55];
  for (let i = 0; i < n; i++) {
    const a = x0 + i * p + 0.55, b = x0 + (i + 1) * p - 0.55;
    floors.forEach((y, f) => {
      win(k, detail, a, b, y + 0.3, y + 2.1, '#141517', 3, 0.04, 3);
      if (detail > 0 && f < 2) {
        const py = y + 2.25, qy = y + 2.95;
        face(k, trim, a, b, py, py + 0.08, 0.07); face(k, trim, a, b, qy, qy + 0.08, 0.07);
        face(k, trim, a, a + 0.08, py, qy, 0.07); face(k, trim, b - 0.08, b, py, qy, 0.07);
      }
    });
  }
  for (let i = 0; i <= n; i++) {
    const x = Math.min(x1 - 0.1, Math.max(x0 + 0.1, x0 + i * p));
    if (detail > 1) {
      k.cyl(trim, x, -0.1, 0.09, 4.85, 12.8, 6, { noTop: true });
      for (let y = 5.0; y < 12.6; y += 0.55) k.bar(trim, [x - 0.11, y, -0.19], [x + 0.11, y + 0.3, -0.19], 0.05);
      for (const y of [7.6, 10.4, 12.7]) k.box(trim, x - 0.15, y, -0.24, x + 0.15, y + 0.18, 0);
    } else if (detail > 0) face(k, trim, x - 0.07, x + 0.07, 4.85, 12.8, 0.09);
  }
  // bracketed stone cornice, then the parapet: brick panels with small diamonds between arched stone crests
  k.box(trim, x0, 13.1, -0.5, x1, 13.42, 0, { bottom: true });
  if (detail > 1) for (let x = x0 + 0.3; x < x1 - 0.3; x += 0.7) k.box(trim, x, 12.8, -0.32, x + 0.18, 13.1, 0, { noTop: true, bottom: true });
  face(k, trim, x0, x1, 14.35, 14.5, 0.08);
  if (detail > 0) for (let i = 0; i < n; i++) {
    const mid = x0 + (i + 0.5) * p, y = 13.9;
    paintTri(k, [mid - 0.28, y], [mid, y + 0.3], [mid + 0.28, y], '#d8c6a8', 0.05);
    paintTri(k, [mid - 0.28, y], [mid, y - 0.3], [mid + 0.28, y], '#d8c6a8', 0.05);
    const cx = x0 + i * p + (i ? 0 : 0.6);
    const steps = detail > 1 ? 6 : 3;
    for (let j = 0; j < steps; j++) {
      const t0 = Math.PI * (j / steps), t1 = Math.PI * ((j + 1) / steps);
      paintTri(k, [cx, 14.45], [cx + Math.cos(t0) * 0.55, 14.45 + Math.sin(t0) * 0.65], [cx + Math.cos(t1) * 0.55, 14.45 + Math.sin(t1) * 0.65], '#d8c6a8', 0.09);
    }
  }
}

function* gothic(c: BuildCtx): Generator<void> {
  const { k, row, detail } = c;
  const W = row.site.w, D = row.site.d - 0.3, cut = 1.6;
  const brick = k.m('brickRed'), tint = colorOf('#4d362c');
  const plan: [number, number][] = [[cut, 0], [W, 0], [W, D], [0, D], [0, cut]];
  k.prism(brick, plan, 0, 14.4, { noTop: true, color: tint });
  k.floor(k.m('tarRoof'), plan, 13.4);
  k.solidPoly(plan);
  // the plain light grey storey, set back
  block(k, 2.4, 13.4, 2.4, W - 2, 16.4, D - 2, '#bcbcb6');
  if (k.far) return;
  for (let u = 4; u < W - 4; u += 4.2) win(turned(k, 0, 2.4), detail, u, u + 2.2, 13.9, 15.7, '#4a4c4f', 2, 0.03, 1);
  yield;
  gothicFace(k, detail, W, cut, true, true);
  yield;
  // Marcus Garvey: local x = 0, u from the south end to the corner
  gothicFace(turned(k, 0, D, 0, -1), detail, D, cut, false, false);
  yield;
  // the corner door, cut across
  const len = Math.hypot(cut, cut);
  const cd = turned(k, 0, cut, Math.SQRT1_2, -Math.SQRT1_2);
  paint(cd, 0.2, len - 0.2, 0, 3.4, '#141416', 0.05);
  win(cd, detail, len / 2 - 0.55, len / 2 + 0.55, 0.1, 2.5, '#3a3b3f', 2, 0.07, 1);
  face(cd, cd.m('limestone'), 0.1, len - 0.1, 3.5, 3.85, 0.14);
  for (const y of [5.25, 8.05, 10.85]) win(cd, detail, 0.45, len - 0.45, y, y + 1.8, '#141517', 2, 0.04, 3);
  // hydrant with its two yellow posts
  if (detail > 0) {
    k.cyl(k.flatM, 0.4, -1.6, 0.17, 0, 0.75, 7, { color: colorOf('#b63a2b') });
    for (const x of [-0.15, 0.95]) k.cyl(k.flatM, x, -1.6, 0.07, 0, 0.95, 6, { color: colorOf('#e0b62a') });
  }
}

// ------------------------------------------------------------------ the north-east corner and its stoop row

function* assembly(c: BuildCtx): Generator<void> {
  const { k, row, detail } = c;
  const W = row.site.w, D = row.site.d - 0.3, lw = 7, x0 = W - lw;
  yield* houses(c, STOOP_ROW, 0, x0);
  const wall = k.m('brickPainted'), H = 10.5;
  k.box(wall, x0, 0, 0, W, H, D, { noTop: true, color: colorOf('#c04f30') });
  k.floor(k.m('tarRoof'), [[x0, 0], [W, 0], [W, D], [x0, D]], 10.2);
  k.solidRect(x0, 0, W, D);
  if (k.far) return;
  // the two street faces: Kosciuszko (7 m) and Marcus Garvey (the long one, u = 0 at the corner of Kosciuszko)
  const faces: Array<[Kit, number, number, number]> = [[turned(k, x0, 0), lw, 3, 0], [turned(k, W, 0, 0, 1), D, 9, 1]];
  for (const [f, L, bays, garvey] of faces) {
    const p = L / bays;
    for (let i = 0; i < bays; i++) {
      const m = (i + 0.5) * p;
      for (const y of [4.55, 7.55]) {
        win(f, detail, m - 0.55, m + 0.55, y, y + 1.85, '#2a2b2e', 1, 0.04, 2);
        if (detail > 0) { face(f, f.m('limestone'), m - 0.72, m + 0.72, y + 1.93, y + 2.2, 0.1); face(f, f.m('limestone'), m - 0.68, m + 0.68, y - 0.22, y - 0.09, 0.1); }
      }
      if (detail > 1) for (const y of [3.95, 6.95]) { paint(f, m - p / 2 + 0.05, m - p / 2 + 0.2, y, y + 0.15, '#2e2622', 0.03); paint(f, m - 0.07, m + 0.07, y, y + 0.15, '#2e2622', 0.03); }
    }
    // heavy black bracketed cornice with a pale metal edge
    block(f, 0, 9.85, -0.6, L, 10.55, 0, '#151516', true);
    block(f, 0, 10.55, -0.66, L, 10.7, 0, '#b9bdbf', true);
    if (detail > 1) for (let x = 0.2; x < L - 0.2; x += 0.8) block(f, x, 9.3, -0.4, x + 0.2, 9.85, 0, '#151516', true);
    if (!garvey) { win(f, detail, 0.8, 2.6, 0.7, 2.8, '#2a2b2e', 2); paint(f, 4.3, 5.6, 0.1, 2.7, '#3a3734', 0.04); }
  }
  yield;
  // Marcus Garvey's street floor: the community group's office
  const g = faces[1][0];
  paint(g, 0.3, D - 0.3, 0, 3.0, '#3c3a37', 0.035);
  for (let u = 2.6; u + 2.6 < D; u += 3.2) {
    g.quad(g.m('metalDark'), [u, 0.1, -0.06], [u + 2.6, 0.1, -0.06], [u + 2.6, 2.75, -0.06], [u, 2.75, -0.06], { hint: HINT });
    if (detail > 1) for (let y = 0.3; y < 2.7; y += 0.24) paint(g, u, u + 2.6, y, y + 0.03, '#77787a', 0.07);
    // posters: no two shutters papered alike
    const j = Math.round(u / 3.2);
    if (detail > 0 && j % 3 !== 2) paint(g, u + 0.2 + (j % 3) * 0.5, u + 0.75 + (j % 3) * 0.5, 0.95 + (j % 2) * 0.3, 1.8 + (j % 2) * 0.2, ['#e3d8b8', '#b8443c', '#d9d9d4'][j % 3], 0.085);
    if (detail > 0 && j % 2) paint(g, u + 1.7, u + 2.15, 0.7, 1.3, ['#3f7d46', '#e2c04a', '#e3d8b8', '#5a6e9a'][j % 4], 0.086);
  }
  // the long white board, black letters
  paint(g, 2.6, D - 4, 3.05, 4.1, '#efede6', 0.09);
  signBoard(g, 'THE STOOP ASSEMBLY', D / 2 - 0.7, 3.06, 0, OUT, 4.0, '#efede6', '#141414', 0.11);
  // the square board on the corner, with a gold flourish
  paint(g, 0.25, 1.85, 2.9, 4.45, '#f2f0ea', 0.1);
  if (detail > 0) {
    const gold = '#c29a35';
    for (let i = 0; i < 14; i++) {
      const t = (i / 14) * Math.PI * 2.6, q = ((i + 1) / 14) * Math.PI * 2.6, ra = 0.58 - i * 0.033, rb = 0.58 - (i + 1) * 0.033;
      rail(g, [1.05 + Math.cos(t) * ra, 3.66 + Math.sin(t) * ra, -0.13], [1.05 + Math.cos(q) * rb, 3.66 + Math.sin(q) * rb, -0.13], 0.06, gold);
    }
  }
  tags(g, 3, D - 1, 7, 0.25);
  // grey corner post and steel crowd barriers against the wall
  block(k, W - 0.1, 0, -0.14, W + 0.14, 4.6, 0.1, '#8c9094');
  if (detail > 0) for (const u of [3.5, 6.0, 8.5]) {
    rail(g, [u, 1.05, -0.5], [u + 2.1, 1.05, -0.5], 0.06, '#aeb2b5'); rail(g, [u, 0.3, -0.5], [u + 2.1, 0.3, -0.5], 0.05, '#aeb2b5');
    for (let x = u; x <= u + 2.11; x += detail > 1 ? 0.21 : 0.7) rail(g, [x, 0.3, -0.5], [x, 1.05, -0.5], 0.03, '#aeb2b5');
    for (const x of [u + 0.1, u + 2.0]) rail(g, [x, 0, -0.5], [x, 0.3, -0.5], 0.06, '#aeb2b5');
  }
}

// ------------------------------------------------------------------ the south-west corner: the takeout

function* takeout(c: BuildCtx): Generator<void> {
  const { k, row, detail } = c;
  const W = row.site.w, D = row.site.d - 0.3;
  const brick = k.m('brickRed');
  k.box(brick, 0, 0, 0, W, 13.3, D, { noTop: true, color: colorOf('#5f2c26') });
  // tan rendered parapet
  block(k, 0, 13.3, 0, W, 14.7, 0.35, '#b59b78'); block(k, 0, 13.3, 0.35, 0.35, 14.7, D, '#b59b78'); block(k, W - 0.35, 13.3, 0.35, W, 14.7, D, '#a98f6e');
  k.floor(k.m('tarRoof'), [[0, 0], [W, 0], [W, D], [0, D]], 13.35);
  k.solidRect(0, 0, W, D);
  if (k.far) return;
  const stone = k.m('limestone');
  const north = turned(k, 0, D, 0, -1); // Kosciuszko: u = D is the corner with Marcus Garvey
  for (const [f, L, front] of [[k, W, true], [north, D, false]] as const) {
    const bays = front ? 12 : 9, p = L / bays;
    paint(f, 0, L, 0, 3.75, '#121213', 0.035);
    face(f, stone, 0, L, 9.95, 10.2, 0.14);
    for (let i = 0; i < bays; i++) {
      const m = (i + 0.5) * p, arched = front ? i < 4 : i > bays - 4;
      for (const [fl, y] of [[1, 4.55], [2, 7.6], [3, 10.65]] as const) {
        const h = 1.85, w = 0.55;
        win(f, detail, m - w, m + w, y, y + h, '#d9d5c9', 1, 0.04, 2);
        if (fl === 1 && arched) {
          // round arch with a carved shell
          const n = detail > 1 ? 7 : 4, cy = y + h + 0.06;
          for (let j = 0; j < n; j++) {
            const t0 = Math.PI * (j / n), t1 = Math.PI * ((j + 1) / n);
            paintTri(f, [m, cy], [m + Math.cos(t0) * 0.68, cy + Math.sin(t0) * 0.68], [m + Math.cos(t1) * 0.68, cy + Math.sin(t1) * 0.68], detail > 1 && j % 2 ? '#a8967a' : '#c3b193', 0.08);
          }
        } else if (detail > 0) {
          // splayed stone lintel and keystone
          const top = y + h + 0.06;
          f.quad(stone, [m - w - 0.08, top, -0.09], [m + w + 0.08, top, -0.09], [m + w + 0.24, top + 0.3, -0.09], [m - w - 0.24, top + 0.3, -0.09], { hint: HINT });
          f.box(stone, m - 0.1, top, -0.15, m + 0.1, top + 0.42, -0.08, { bottom: true });
        }
        if (detail > 0) face(f, stone, m - w - 0.1, m + w + 0.1, y - 0.16, y - 0.04, 0.09);
      }
    }
    yield;
  }
  // the rest of the black street floor: barred windows and two house doors
  for (const x of [8.2, 11.4, 18.0, 21.2, 27.4]) { win(k, detail, x, x + 1.5, 1.0, 2.7, '#2a2a2d', 2, 0.05, 1); }
  for (const x of [14.6, 24.4]) win(k, detail, x, x + 1.2, 0.05, 2.7, '#4a4a4e', 1, 0.055, 1);
  for (const x of [11, 14.4, 17.8, 21.2]) win(north, detail, x - 0.6, x + 0.6, 1.0, 2.7, '#2a2a2d', 2, 0.05, 1);
  // fire escape on the Marcus Garvey side
  if (detail > 1) {
    const a = 14, b = 20.5;
    for (const y of [4.3, 7.35, 10.4]) {
      block(k, a, y - 0.07, -1.0, b, y, 0, '#1a1a1b', true);
      rail(k, [a, y + 0.95, -1.0], [b, y + 0.95, -1.0], 0.05);
      for (let x = a; x <= b + 0.01; x += 0.65) rail(k, [x, y, -1.0], [x, y + 0.95, -1.0], 0.03);
      for (const x of [a, b]) rail(k, [x, y + 0.95, -1.0], [x, y + 0.95, 0], 0.04);
      if (y < 10) { const lx = y < 5 ? a + 0.6 : b - 1.4; rail(k, [lx, y, -0.75], [lx + 0.8, y + 3.05, -0.4], 0.09); }
    }
    rail(k, [a + 0.4, 4.3, -0.95], [a + 0.4, 2.8, -0.95], 0.06);
  } else if (detail > 0) for (const y of [4.3, 7.35, 10.4]) block(k, 14, y - 0.07, -0.9, 20.5, y, 0, '#1a1a1b', true);
  // the takeout at the corner: black board with cream letters, blue and white striped awning, food posters
  for (const [a, b] of [[0.5, 1.9], [4.0, 6.4]]) win(k, detail, a, b, 0.7, 2.55, '#2c2c2e', 2, 0.05, 1);
  win(k, detail, 2.3, 3.55, 0.05, 2.55, '#2c2c2e', 1, 0.055, 1);
  if (detail > 0) ['#d9822b', '#3f7d46', '#c4402f', '#e2c04a'].forEach((hex, i) => { const x = [0.65, 1.3, 4.25, 5.2][i]; paint(k, x, x + 0.5, 1.0, 1.65, '#ede5cf', 0.075); paint(k, x + 0.07, x + 0.43, 1.12, 1.5, hex, 0.08); });
  signBoard(k, 'AUNTIE PEPPERPOT KITCHEN', 3.45, 3.0, 0, OUT, 4.4, '#0e0e0f', '#f0e2b8', 0.09);
  const stripes = detail > 0 ? 14 : 4, sw = 6.4 / stripes;
  for (let i = 0; i < stripes; i++) {
    const a = 0.3 + i * sw, color = colorOf(i % 2 ? '#e9e7e0' : '#2456a6');
    k.quad(k.flatM, [a, 2.45, -1.0], [a + sw, 2.45, -1.0], [a + sw, 2.95, -0.08], [a, 2.95, -0.08], { hint: [0, 1, -1], color });
    if (detail > 0) paint(k, a, a + sw, 2.25, 2.45, i % 2 ? '#e9e7e0' : '#2456a6', 1.0);
  }
  // Kosciuszko: the tall black kitchen duct, and the carved black doorway with its pediment
  block(north, D - 9.4, 2.6, -0.55, D - 8.8, 15.6, 0, '#0f0f10', true);
  block(north, D - 9.5, 15.6, -0.65, D - 8.7, 15.9, 0.05, '#0f0f10', true);
  const u = 7;
  paint(north, u - 0.75, u + 0.75, 0, 2.9, '#1d1b1c', 0.06);
  paint(north, u - 0.5, u + 0.5, 0, 2.45, '#0a0a0b', 0.075);
  if (detail > 0) {
    block(north, u - 0.95, 2.9, -0.2, u + 0.95, 3.1, 0, '#262325', true);
    paintTri(north, [u - 0.95, 3.1], [u + 0.95, 3.1], [u, 3.6], '#262325', 0.1);
    for (const x of [u - 0.72, u + 0.6]) block(north, x, 0, -0.14, x + 0.12, 2.9, 0, '#262325');
  }
}

const PARTS: Record<string, (c: BuildCtx) => Generator<void>> = {
  gothic, assembly, takeout,
  saltbox: (c) => houses(c, SALTBOX, 0, c.row.site.w),
  *five(c) {
    yield* houses(c, FIVE_GUTTERS, 0, c.row.site.w);
    // the corner house: a plain brick flank on Marcus Garvey, with tags (local x = 0)
    const d = 13.7, flank = turned(c.k, 0, 3.5 + d, 0, -1);
    if (!c.k.far && c.detail > 0) tags(flank, 0.5, d - 0.5, 9, 0.3);
  },
};

/** a 'facade' site with `look.east` */
export function buildKoscEast(c: BuildCtx): Generator<void> {
  return PARTS[String(c.row.look.east)](c);
}
