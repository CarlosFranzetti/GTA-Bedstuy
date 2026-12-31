/**
 * FACADEKIT fronts in metres (THROOP1). A record with `front` says where things ARE instead of counting bays: openings, bands,
 * piers, cornice, fire escapes and wall fittings, each at `a` metres from the viewer's LEFT end and `y` metres above the pavement.
 * For buildings whose windows do not line up, and for ornate ones. Every part is one small function, usable by any record.
 *
 * What is drawn per tier:
 *   phone  wall box, one pane per opening, cornice box, board, flat bands
 *   low    + heads and sills as flat strips, doors, awnings, gates as one plate, escape balconies
 *   medium and high: real openings cut in the wall (recess, arch), stone arches, brackets, iron rails, diamonds, meters
 * Nothing here is measured or sampled from a picture: sizes come from the lots, the rest from a description in words.
 */
import type * as THREE from 'three';
import { colorOf, type V3 } from '../kit';
import { Fac, type Hole } from '../koscKit';
import { signMaterial } from '../signs';
import { yardFitting, yardKinds } from './yard';
import { dekalbFitting, dekalbKinds } from './dekalbParts';
import { c2Fitting } from './coyotto2Art';
import { todayFitting } from './dekalbTodayArt';
import { throop2Fitting } from './throop2Art';
import { photoWall, type PhotoKey } from '@/textures/photoTiles';
import type { MaterialLibrary } from '@/textures/MaterialLibrary';

export type Head = 'none' | 'flat' | 'arch' | 'hood';
export type Fill = 'shop' | 'quad' | 'sash' | 'louvre' | 'glass' | 'black' | 'door' | 'dark' | 'garage';
export interface Opening {
  /** centre, sill (or threshold) height, width, height */ a: number; y: number; w: number; h: number;
  /** round top */ round?: boolean;
  /** what is over it: a flat stone, a broad rough stone arch with a keystone, a thin stone hood */ head?: Head;
  sill?: boolean; fill?: Fill; bars?: 'flat' | 'belly'; ac?: boolean;
  /** door leaf colour */ colour?: string;
  /** window frame colour (else the front's) */ frame?: string;
}
/** thin joint lines across the wall (mortar, clapboard, scored render); `block` adds staggered upright joints that far apart */
export interface Courses { y0: number; y1: number; pitch: number; colour: string; t?: number; block?: number }
export type StripKind = 'plain' | 'teeth' | 'beads' | 'soldier';
export interface Strip { y0: number; y1: number; a0?: number; a1?: number; out?: number; colour: string; kind?: StripKind; /** pitch of teeth, beads, bricks */ pitch?: number }
export interface Pier { a: number; w: number; y0: number; y1: number; out?: number; colour?: string }
export interface Diamond { a: number; y: number; r: number; colour: string }
export interface Quoins { end: 'left' | 'right'; y0: number; y1: number; colour: string }
export interface Blotch { a: number; y: number; w: number; h: number; colour: string }
export interface RichCornice { y: number; h: number; out: number; colour: string; /** centres of the large scroll brackets */ big?: number[]; /** pitch of the small ones */ small?: number; garland?: boolean }
export interface RoofRail { h: number; style: 'deck' | 'circles' | 'bars'; colour: string; /** brick piers between the rails */ piers?: number[]; a0?: number; a1?: number }
export interface Escape { a0: number; a1: number; /** balcony floors, bottom up */ ys: number[]; colour: string; /** bellied basket rails */ basket?: boolean; wreath?: boolean }
export type FitKind = 'meters' | 'pipe' | 'box' | 'vent' | 'gate' | 'scrollgate' | 'grille' | 'curvedAwning' | 'slopeAwning' | 'globe' | 'bell' | 'panel' | 'goose' | 'duct' | 'tag' | 'bin' | 'skip' | 'cellar' | 'grate' | 'basket' | 'fence' | 'dirt' | 'balcony' | 'planter'
  /* DEKALB2 */ | 'boxBalcony' | 'paneBand' | 'irongate' | 'roundpost' | 'potTree' | 'art' | 'bamboo' | 'blade' | 'shelf' | 'penthouse' | 'deck' | 'wedge' | 'drape' | 'plants' | 'fringe' | 'bottles' | 'throwup' | 'glazed' | 'flowers' | 'bench' | 'loggia' | 'baystack'
  | 'stair' | 'gable' | 'shrub' | 'car' | 'tarp' | 'column' | 'lancets' | 'crest' | 'gem' | 'shell' | 'stripes' | 'post' | 'hydrant' | 'dish' | 'paint' | 'tube' | 'key' | /* COYOTTO2 */ 'c2' | /* DEKALB3 */ 'd3' | /* THROOP2 */ 't2';
export interface Fitting { kind: FitKind; a: number; y?: number; w?: number; h?: number; colour?: string; colour2?: string; /** metres in front of the wall (things on the pavement) */ off?: number; /** THROOP2: which of its fittings, and the words on it */ what?: 'awning' | 'planks' | 'yard' | 'roofhut'; text?: string }
export interface Board { text: string; a: number; y: number; w: number; bg: string; fg: string; /** projecting board that hangs over the walk */ blade?: boolean; /** SIGNS2: painted as this kind of sign */ kind?: import('@/textures/painters/signKinds').SignKind }
export interface FrontStoop { a: number; w: number; steps: number; rise: number; colour: string; rail?: string }
/** DEKALB2: part of a wall in another photo tile */
export interface Patch { a0: number; a1: number; y0: number; y1: number; photo: PhotoKey }
export interface Flank { photo?: PhotoKey; tint?: string;  openings?: Opening[]; colour?: string; fittings?: Fitting[]; base?: { h: number; colour: string }; strips?: Strip[]; quoins?: Quoins[]; rail?: RoofRail; /** rain streaks down a plain wall (medium) */ streaks?: number;
  /** KOSC2: a second street face with real relief: openings cut in the wall like the front's; `a` from the viewer's left */ front?: FrontSpec }
export interface FrontSpec {
  openings: Opening[];
  /** DEKALB3: the walls start this high; what is under them (a shop) is drawn by others */ from?: number;
  /** DEKALB2: the wall in a photo tile (photoTiles.ts; a single file gets red brick), a second tile up to `base.h`, patches of others */
  photo?: PhotoKey; photoBase?: PhotoKey; patches?: Patch[];
  strips?: Strip[]; piers?: Pier[]; diamonds?: Diamond[]; quoins?: Quoins[]; blotches?: Blotch[];
  cornice?: RichCornice; rail?: RoofRail; escapes?: Escape[]; fittings?: Fitting[]; boards?: Board[]; stoop?: FrontStoop;
  /** colour of heads, sills and hoods */ stone?: string;
  /** colour of window frames (thin; iron-dark when absent) */ frame?: string;
  courses?: Courses[];
  /** draw stone, roof and trim as flat paint and one pane material: fewer draws per block (KOSC2) */ plain?: boolean;
  /** the viewer's right front corner cut across, this deep and wide, with a door in it */ cut?: { size: number; door?: string; windows?: number[] };
  /** rain streaks down a plain wall (medium) */ streaks?: number;
  /** a second brick colour behind the arches of a floor */ spandrel?: Blotch[];
  /** an exposed flank: openings with `a` from the viewer's left, and its plain wall colour when it differs */
  flank?: { left?: Flank; right?: Flank; back?: Flank };
  /** DEKALB4: multiplies a `photo` wall (a redder or greyer brick from the same tile) */ photoTint?: string;
  /** DEKALB4: new-house windows: white, cream and grey blinds and curtains, a colour rarely; wide upper glass is split into panes that reflect the sky */ quiet?: boolean;
  /** colour of the lowest `h` metres (a painted or rusticated base) */ base?: { h: number; colour: string };
}

/** faults of a front as plain sentences: everything must lie on the building */
export function validateFront(f: FrontSpec, width: number, height: number): string[] {
  const e: string[] = [];
  const HEX = /^#[0-9a-f]{6}$/i;
  f.openings.forEach((o, i) => {
    if (!(o.a - o.w / 2 >= 0 && o.a + o.w / 2 <= width)) e.push(`front.openings[${i}]: from ${(o.a - o.w / 2).toFixed(2)} to ${(o.a + o.w / 2).toFixed(2)} m on a ${width} m front`);
    if (!(o.y >= 0 && o.y + o.h <= height)) e.push(`front.openings[${i}]: top at ${(o.y + o.h).toFixed(2)} m, the wall ends at ${height.toFixed(2)} m`);
    f.openings.slice(0, i).forEach((p, j) => { if (Math.abs(p.a - o.a) < (p.w + o.w) / 2 - 1e-6 && p.y < o.y + o.h - 1e-6 && o.y < p.y + p.h - 1e-6) e.push(`front.openings[${i}]: overlaps openings[${j}]`); });
  });
  (f.boards ?? []).forEach((b, i) => { if (!b.text.trim()) e.push(`front.boards[${i}]: needs the invented wording`); if (b.text.length > 28) e.push(`front.boards[${i}]: ${b.text.length} letters, keep it to 28`); });
  for (const c of [...(f.strips ?? []), ...(f.diamonds ?? []), ...(f.quoins ?? []), ...(f.blotches ?? [])]) if (!HEX.test(c.colour)) e.push(`front: colour must look like #a1b2c3, got "${c.colour}"`);
  return e;
}

export interface Ctx { f: Fac; detail: number }
export const photoMat = (k: Fac['k'], key: PhotoKey): THREE.Material => photoWall(k.lib as MaterialLibrary, key);
const mul = (c: number, k: number): number => { const g = (s: number): number => Math.max(0, Math.min(255, Math.round(((c >> s) & 255) * k))); return (g(16) << 16) | (g(8) << 8) | g(0); };

/** DEKALB4: the top byte of a pane's seed goes to the glass shader (windowShader.ts): a quiet house window, or upper glass */
const QUIET_PANE = 254 * 2 ** 24, OFFICE_GLASS = 253 * 2 ** 24;

/** a pane, door or louvre filling an opening at `off` */
function fill(c: Ctx, o: Opening, off: number, i: number, frame = 0x1d2023, plain = false, quiet = false): void {
  const { f, detail } = c, k = f.k, a0 = o.a - o.w / 2, a1 = o.a + o.w / 2, y1 = o.y + o.h;
  const kind = o.fill ?? 'sash', fr = o.frame ? colorOf(o.frame) : frame;
  if (kind === 'garage') { // a sectional door: one leaf, its joints up close
    const col = colorOf(o.colour ?? '#e7e5de');
    f.st(a0, a1, o.y, y1, off, col);
    if (detail > 1) for (let y = o.y + 0.42; y < y1 - 0.1; y += 0.42) f.st(a0 + 0.05, a1 - 0.05, y, y + 0.025, off + 0.008, mul(col, 0.72));
    return;
  }
  if (kind === 'dark' || kind === 'door') {
    const col = colorOf(o.colour ?? (kind === 'door' ? '#3a2a22' : '#1c1f22'));
    f.st(a0, a1, o.y, y1, off, col);
    if (kind === 'door' && detail > 1) { // one or two leaves: a panel, a glazed top, a handle
      const g = 0.09, lite = mul(col, 0.62);
      for (const [p, q] of o.w > 1.25 ? [[a0 + g, o.a - g / 2], [o.a + g / 2, a1 - g]] : [[a0 + g, a1 - g]]) { f.st(p, q, o.y + 0.2, o.y + o.h * 0.36, off + 0.012, lite); f.st(p, q, o.y + o.h * 0.42, y1 - 0.12 - (o.round ? o.w * 0.22 : 0), off + 0.012, 0x20262b); }
      f.sbox(a1 - 0.2, a1 - 0.15, o.y + 0.95, o.y + 1.15, off, off + 0.05, 0xb59a5a);
    }
    return;
  }
  if (kind === 'louvre') {
    f.st(a0, a1, o.y, y1, off, 0x3b3d3d);
    if (detail > 1) for (let y = o.y + 0.06; y < y1 - 0.05; y += 0.13) k.quad(f.M.stucco, f.p(a0, y, off + 0.04), f.p(a1, y, off + 0.04), f.p(a1, y + 0.1, off + 0.005), f.p(a0, y + 0.1, off + 0.005), { hint: [f.outX, 0.6, f.outZ], color: 0x77797a });
    return;
  }
  if (kind === 'black') { // an unlit modern pane: dark glass, one soft band of sky, thin black frame
    f.st(a0, a1, o.y, y1, off, 0x1b242b); if (detail === 0) return;
    f.poly(f.M.stucco, [[a0 + o.w * 0.12, y1 - o.h * 0.62], [a1 - o.w * 0.1, y1 - o.h * 0.3], [a1 - o.w * 0.1, y1 - o.h * 0.08], [a0 + o.w * 0.12, y1 - o.h * 0.4]], off + 0.004, 0x34434e);
  } else if (quiet && kind === 'glass' && o.y >= 3.5 && detail > 0) { // DEKALB4: upper glass: a pane at a time, sky in the glass, blinds behind
    const n = Math.max(1, Math.round(o.w / 1.15));
    for (let j = 0; j < n; j++) {
      const p = a0 + (o.w * j) / n, q = a0 + (o.w * (j + 1)) / n;
      k.quad(k.m('window', 0), f.p(p, o.y, off), f.p(q, o.y, off), f.p(q, y1, off), f.p(p, y1, off), { seed: paneSeed(f, { a: (p + q) / 2, y: o.y }) + OFFICE_GLASS, hint: f.out, uv: [0.1, 0.13, 0.9, 0.93] });
    }
  } else k.quad(k.m('window', kind === 'shop' ? 2 : plain || quiet ? 0 : kind === 'glass' ? 2 : [0, 1, 1, 0, 1, 0, 0, 0, 1, 0, 0, 1, 0][i % 13]), f.p(a0, o.y, off), f.p(a1, o.y, off), f.p(a1, y1, off), f.p(a0, y1, off), { seed: (kind === 'glass' || kind === 'shop') && o.y < 3.5 ? undefined : paneSeed(f, o) + (quiet ? QUIET_PANE : 0), /* street glass is a lit shop, all of it */ hint: f.out, uv: detail > 0 ? kind === 'glass' || kind === 'shop' ? [0.14, 0.16, 0.86, 0.92] : [0.1, 0.13, 0.9, 0.93] : [0, 0, 1, 1] }); // the painted white frame is cut off: the iron-dark one below replaces it
  if (detail === 1 && kind !== 'black') f.st(a0 - 0.05, a1 + 0.05, o.y - 0.03, y1 + 0.05, off - 0.008, fr); // low: a dark frame is one quad behind the pane
  if (detail > 1) { // frame and meeting rail
    const t = kind === 'glass' || kind === 'shop' ? 0.085 : 0.05;
    f.sbox(a0, a0 + t, o.y, y1, off, off + 0.035, fr, 'rf'); f.sbox(a1 - t, a1, o.y, y1, off, off + 0.035, fr, 'lf'); f.sbox(a0, a1, o.y, o.y + t, off, off + 0.035, fr, 'tf');
    if (kind === 'sash') f.sbox(a0, a1, o.y + o.h * 0.5 - 0.045, o.y + o.h * 0.5 + 0.045, off, off + 0.05, fr, 'tbf');
    else if (kind === 'quad') { f.sbox(o.a - 0.04, o.a + 0.04, o.y, y1, off, off + 0.05, fr, 'lrf'); f.sbox(a0, a1, o.y + o.h * 0.36, o.y + o.h * 0.36 + 0.07, off, off + 0.05, fr, 'tbf'); }
    else if (kind === 'glass' || kind === 'shop') for (let a = a0 + 1.15; a < a1 - 0.5; a += 1.15) f.sbox(a - 0.03, a + 0.03, o.y, y1, off, off + 0.05, fr, 'lrf');
  }
}

/** KOSC2: a pane's own number from where it is, so each room behind the glass, lit or not, is its own (windowShader.ts) */
export function paneSeed(f: Fac, o: { a: number; y: number }): number {
  const p = f.p(o.a, o.y, 0), w = f.k.toWorld(p[0], p[2]);
  let h = (Math.round(w.x * 10) * 374761393 + Math.round(w.z * 10) * 668265263 + Math.round(o.y * 10) * 2246822519) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) & 0xffffff) || 1;
}

/** joint lines: mortar, clapboard shadows, scored render. Medium and high; they stop at openings. */
function courses(c: Ctx, q: Courses, width: number, holes: readonly Hole[]): void {
  const col = q.colour, t = q.t ?? 0.018;
  for (let y = q.y0, j = 0; y < q.y1 - 0.02; y += q.pitch, j++) {
    strip(c, { y0: y, y1: y + t, colour: col, out: 0.006 }, width, holes);
    if (q.block) for (let a = (j % 2 ? q.block / 2 : q.block); a < width - 0.1; a += q.block) {
      const top = Math.min(q.y1, y + q.pitch);
      if (!holes.some((h) => a > h.a0 - 0.04 && a < h.a1 + 0.04 && h.y1 > y && h.y0 < top)) c.f.st(a, a + t, y + t, top, 0.007, colorOf(col));
    }
  }
}

/** stones along an arched head (the curve of Fac's arched holes): `n` blocks `th` thick, a taller keystone in the middle */
export function stoneArch(f: Fac, h: Hole, th: number, out: number, colour: number, n = 9, key = true, mat: THREE.Material = f.k.m('brownstone')): void {
  const w = h.a1 - h.a0, r = h.arch ?? 0;
  const at = (t: number, d: number): [number, number] => { const s = (-8 * r * (t - 0.5)) / w, L = Math.hypot(1, s); return [h.a0 + w * t - (s / L) * d, h.y1 - r * (2 * t - 1) ** 2 + d / L]; };
  for (let i = 0; i < n; i++) {
    const g = 0.006, t0 = i / n + g, t1 = (i + 1) / n - g, mid = i === (n - 1) / 2 && key, d = mid ? th * 1.35 : th, o = out + (mid ? 0.05 : i % 2 ? 0.02 : 0), col = mul(colour, [1, 0.93, 1.04][i % 3]);
    const A = at(t0, 0), B = at(t1, 0), C = at(t1, d), D = at(t0, d);
    f.poly(mat, [A, B, C, D], o, col);
    for (const [p, q, hint] of [[A, B, [0, -1, 0]], [D, C, [0, 1, 0]]] as Array<[[number, number], [number, number], V3]>) f.k.quad(mat, f.p(p[0], p[1], 0), f.p(q[0], q[1], 0), f.p(q[0], q[1], o), f.p(p[0], p[1], o), { hint, color: col });
  }
}

/** bars over an opening; 'belly' ones bulge at the foot */
export function windowBars(f: Fac, a0: number, a1: number, y0: number, y1: number, style: 'flat' | 'belly', colour = 0x191a1c): void {
  const n = Math.max(3, Math.round((a1 - a0) / 0.16)), o = 0.08, b = 0.24, ym = y0 + (y1 - y0) * 0.42;
  for (let i = 0; i <= n; i++) {
    const a = a0 + ((a1 - a0) * i) / n;
    if (style === 'flat') f.bar(a, y0, o, a, y1, o, 0.022, colour);
    else { f.bar(a, y0, o, a, y0 + 0.22, b, 0.022, colour); f.bar(a, y0 + 0.22, b, a, ym, b, 0.022, colour); f.bar(a, ym, b, a, ym + 0.25, o, 0.022, colour); f.bar(a, ym + 0.25, o, a, y1, o, 0.022, colour); }
  }
  for (const y of [y0 + 0.05, y1 - 0.08]) f.bar(a0, y, o, a1, y, o, 0.035, colour);
}

/** an iron fire escape: slatted balconies, basket or straight rails, steep stairs between them, a drop ladder */
export function fireEscape(c: Ctx, e: Escape): void {
  const { f, detail } = c, col = colorOf(e.colour), D = 1.05, w = e.a1 - e.a0;
  e.ys.forEach((y, i) => {
    f.sbox(e.a0, e.a1, y - 0.07, y, 0, D, mul(col, 0.8), 'lrtbf');
    if (detail < 2) { for (const h of [0.5, 0.95]) f.sbox(e.a0, e.a1, y + h - 0.03, y + h, D - 0.03, D, col, 'f'); return; }
    const n = Math.max(6, Math.round(w / 0.2)), bow = e.basket ? 0.2 : 0;
    const post = (a: number, o: number, da: number, dout: number): void => {
      if (!bow) { f.bar(a, y, o, a, y + 0.95, o, 0.022, col); return; }
      f.bar(a, y, o, a + da * bow, y + 0.3, o + dout * bow, 0.022, col); f.bar(a + da * bow, y + 0.3, o + dout * bow, a, y + 0.95, o, 0.022, col);
    };
    for (let j = 0; j <= n; j++) post(e.a0 + (w * j) / n, D, 0, 1);
    for (let j = 1; j < 5; j++) { post(e.a0, (D * j) / 5, -1, 0); post(e.a1, (D * j) / 5, 1, 0); }
    f.bar(e.a0, y + 0.95, D, e.a1, y + 0.95, D, 0.045, col);
    for (const a of [e.a0, e.a1]) { f.bar(a, y + 0.95, 0, a, y + 0.95, D, 0.045, col); f.bar(a, y - 0.75, 0.02, a, y - 0.05, D * 0.8, 0.04, col); }
    if (bow) f.bar(e.a0, y + 0.3, D + bow, e.a1, y + 0.3, D + bow, 0.03, col);
    if (i + 1 < e.ys.length) { // the stair up: two strings and treads
      const y2 = e.ys[i + 1], run = Math.min(w - 0.9, 2.1), s0 = i % 2 ? e.a1 - 0.35 : e.a0 + 0.35, s1 = s0 + (i % 2 ? -run : run), st = 9;
      for (const o of [0.28, 0.78]) { f.bar(s0, y, o, s1, y2, o, 0.05, col); f.bar(s0, y + 0.8, o, s1, y2 + 0.8, o, 0.028, col); }
      for (let j = 1; j < st; j++) { const t = j / st, a = s0 + (s1 - s0) * t, yy = y + (y2 - y) * t; f.sbox(a - 0.1, a + 0.1, yy - 0.02, yy, 0.28, 0.78, col, 'tbf'); }
    }
  });
  const y = e.ys[0], a = e.a1 - 0.95;
  for (const da of [0, 0.42]) f.bar(a + da, y + 0.9, D + 0.03, a + da, y - 1.35, D + 0.03, 0.03, col);
  if (detail > 1) for (let q = y - 1.2; q < y; q += 0.3) f.bar(a, q, D + 0.03, a + 0.42, q, D + 0.03, 0.022, col);
  if (e.wreath && detail > 1) ring(f, e.a0 + 0.8, y + 0.55, 0.22, D + 0.06, 0.09, 0x2f4a2c, 10);
}

/** a pressed-metal cornice: a stepped shelf, large scroll brackets where the piers are, small ones between, hanging garlands */
export function richCornice(c: Ctx, a0: number, a1: number, q: RichCornice): void {
  const { f, detail } = c, col = colorOf(q.colour), top = q.y + q.h, dk = mul(col, 0.78), lt = mul(col, 1.18);
  if (detail === 0 || f.k.far) { f.sbox(a0, a1, q.y + q.h * 0.55, top, 0, q.out, col); f.st(a0, a1, q.y, q.y + q.h * 0.55, 0.05, dk); return; }
  f.sbox(a0, a1, q.y, top - 0.36, 0, 0.09, dk, 'lrbf');                // frieze
  f.sbox(a0, a1, q.y - 0.08, q.y + 0.04, 0, 0.17, col);                // foot moulding
  f.sbox(a0, a1, top - 0.36, top - 0.2, 0, q.out * 0.82, col);         // shelf, then its lip
  f.sbox(a0, a1, top - 0.2, top, 0, q.out, lt);
  if (detail < 2) return;
  const bracket = (a: number, w: number, d: number, h: number): void => { // a scroll: three steps out, a leaf on the face
    const y1 = top - 0.36;
    f.sbox(a - w / 2, a + w / 2, y1 - h * 0.3, y1, 0.09, d, col, 'lrbf'); f.sbox(a - w / 2, a + w / 2, y1 - h * 0.62, y1 - h * 0.3, 0.09, d * 0.72, lt, 'lrbf'); f.sbox(a - w / 2, a + w / 2, y1 - h, y1 - h * 0.62, 0.09, d * 0.45, col, 'lrbf');
    f.sbox(a - w * 0.3, a + w * 0.3, y1 - h * 0.52, y1 - h * 0.12, d * 0.7, d + 0.04, lt, 'lrf');
  };
  const big = q.big ?? [];
  for (const a of big) bracket(a, 0.34, q.out * 0.8, q.h * 0.95);
  if (q.small) for (let a = a0 + q.small / 2; a < a1; a += q.small) if (!big.some((b) => Math.abs(b - a) < 0.32)) bracket(a, 0.13, q.out * 0.6, q.h * 0.4);
  if (q.garland) for (let i = 0; i + 1 < big.length; i++) { // three swags between brackets
    const p = big[i] + 0.3, w = big[i + 1] - 0.3 - p, n = 3, yy = q.y + q.h * 0.42, sag = (t: number): number => yy - 0.2 * (1 - (2 * t - 1) ** 2);
    for (let s = 0; s < n; s++) for (let j = 0; j < 4; j++) f.bar(p + (w * (s + j / 4)) / n, sag(j / 4), 0.11, p + (w * (s + (j + 1) / 4)) / n, sag((j + 1) / 4), 0.11, 0.07, lt);
  }
}

/** a stepped diamond of brick ends: rows of growing and shrinking width, brick showing inside */
export function brickDiamond(f: Fac, d: Diamond): void {
  const rh = 0.1, n = Math.max(2, Math.round(d.r / rh)), col = colorOf(d.colour);
  for (let i = -n; i <= n; i++) {
    const w = (n + 1 - Math.abs(i)) * rh * 1.05, inner = (n - 1 - Math.abs(i)) * rh * 1.05, y = d.y + i * rh;
    if (inner <= 0) f.st(d.a - w, d.a + w, y, y + rh * 0.88, 0.012, col);
    else { f.st(d.a - w, d.a - inner, y, y + rh * 0.88, 0.012, col); f.st(d.a + inner, d.a + w, y, y + rh * 0.88, 0.012, col); }
  }
}

export function strip(c: Ctx, s: Strip, width: number, holes: readonly Hole[] = []): void {
  const hit = holes.find((h) => h.y1 > s.y0 + 0.02 && h.y0 < s.y1 - 0.02 && h.a1 > (s.a0 ?? 0) && h.a0 < (s.a1 ?? width));
  if (hit) { // a band stops at an opening and goes on behind it
    if (hit.a0 - (s.a0 ?? 0) > 0.05) strip(c, { ...s, a1: hit.a0 }, width, holes);
    if ((s.a1 ?? width) - hit.a1 > 0.05) strip(c, { ...s, a0: hit.a1 }, width, holes);
    return;
  }
  const { f, detail } = c, a0 = s.a0 ?? 0, a1 = s.a1 ?? width, out = s.out ?? 0.03, col = colorOf(s.colour), p = s.pitch ?? 0.24, h = s.y1 - s.y0;
  const kind = detail > 1 ? s.kind ?? 'plain' : 'plain';
  if (kind === 'plain') { if (detail > 1 && out > 0.02) f.sbox(a0, a1, s.y0, s.y1, 0, out, col); else f.st(a0, a1, s.y0, s.y1, Math.max(out, 0.02), col); return; }
  if (kind === 'soldier') { f.st(a0, a1, s.y0, s.y1, out * 0.4, mul(col, 0.72)); for (let a = a0; a < a1 - 0.05; a += p) f.st(a + 0.012, Math.min(a1, a + p - 0.012), s.y0 + 0.01, s.y1 - 0.01, out, mul(col, 0.95 + ((a * 37) % 1) * 0.1)); return; }
  f.sbox(a0, a1, s.y0 + h * 0.6, s.y1, 0, out, col); // teeth or beads hang under a thin course
  for (let a = a0 + p / 2; a < a1 - p * 0.2; a += p) f.sbox(a - p * 0.28, a + p * 0.28, s.y0 + (kind === 'beads' ? h * 0.18 : 0), s.y0 + h * 0.6, 0, kind === 'beads' ? out * 0.75 : out, kind === 'beads' ? mul(col, 1.1) : col, 'lrbf');
}

/** thin iron in the plane of a gate: uprights, and scrolls when `scroll` */
function ironGate(f: Fac, a0: number, a1: number, y0: number, y1: number, off: number, col: number, scroll: boolean): void {
  const n = Math.max(4, Math.round((a1 - a0) / 0.13));
  for (let i = 0; i <= n; i++) { const a = a0 + ((a1 - a0) * i) / n; f.bar(a, y0, off, a, y1, off, i === 0 || i === n ? 0.05 : 0.02, col); }
  for (const y of [y0 + 0.08, y0 + (y1 - y0) * 0.45, y1 - 0.04]) f.bar(a0, y, off, a1, y, off, 0.035, col);
  if (scroll) for (const s of [-1, 1]) for (const yc of [0.27, 0.7]) {
    const cx = (a0 + a1) / 2 + s * (a1 - a0) * 0.22, cy = y0 + (y1 - y0) * yc;
    let p: [number, number] | null = null;
    for (let i = 0; i <= 14; i++) { const t = (i / 14) * 9, r = 0.04 + 0.16 * (i / 14), q: [number, number] = [cx + s * Math.cos(t) * r, cy + Math.sin(t) * r]; if (p) f.bar(p[0], p[1], off + 0.02, q[0], q[1], off + 0.02, 0.022, col); p = q; }
  }
}

function ring(f: Fac, a: number, y: number, r: number, off: number, t: number, col: number, n = 8): void { for (let i = 0; i < n; i++) { const p = (i / n) * 6.2832, q = ((i + 1) / n) * 6.2832; f.bar(a + Math.cos(p) * r, y + Math.sin(p) * r, off, a + Math.cos(q) * r, y + Math.sin(q) * r, off, t, col); } }
function discOn(f: Fac, a: number, y: number, r: number, off: number, col: number, n = 10): void { const pts: [number, number][] = []; for (let i = 0; i < n; i++) pts.push([a + Math.cos((i / n) * 6.2832) * r, y + Math.sin((i / n) * 6.2832) * r]); f.poly(f.M.stucco, pts, off, col); }

/** a collider over a0..a1 along the wall, o0..o1 metres in front of it */
function solid(f: Fac, a0: number, a1: number, o0: number, o1: number): void { const p = f.p(a0, 0, o0), q = f.p(a1, 0, o1); f.k.solidRect(Math.min(p[0], q[0]), Math.min(p[2], q[2]), Math.max(p[0], q[0]), Math.max(p[2], q[2])); }

/** wall and pavement fittings. Things that stand on the walk collide; those flat on it or above it do not. */
export function fitting(c: Ctx, t: Fitting, i: number): void {
  const { f, detail } = c, k = f.k, a = t.a, y = t.y ?? 0, w = t.w ?? 1, h = t.h ?? 1, a0 = a - w / 2, a1 = a + w / 2, col = colorOf(t.colour ?? '#4a4c4e'), c2 = colorOf(t.colour2 ?? '#e8e4d8'), S = f.M.stucco;
  if (yardKinds.has(t.kind)) { yardFitting(c, t, i); return; }
  if (dekalbKinds.has(t.kind)) { dekalbFitting(c, t, i); return; }
  if (t.kind === 'c2') { c2Fitting(c, t); return; }
  if (t.kind === 'd3') { todayFitting(c, t); return; }
  if (t.kind === 't2') { throop2Fitting(c, t); return; }
  if (k.far || (detail === 0 && !['gate', 'grille', 'slopeAwning', 'curvedAwning', 'skip'].includes(t.kind))) return;
  const fine = detail > 1;
  switch (t.kind) {
    case 'meters': { // three round gas meters on black pipes
      const B = 0x1b1b1c;
      if (!fine) { f.sbox(a - 0.8, a + 0.8, 0.5, 1.0, 0, 0.25, 0x6f7374); return; }
      f.bar(a - 0.9, 0.42, 0.14, a + 0.9, 0.42, 0.14, 0.07, B); f.bar(a - 0.9, 0, 0.14, a - 0.9, 0.42, 0.14, 0.07, B); f.bar(a + 0.9, 0.42, 0.14, a + 0.9, 1.6, 0.05, 0.06, B);
      for (const d of [-0.55, 0, 0.55]) { f.bar(a + d - 0.12, 0.42, 0.14, a + d - 0.12, 0.72, 0.14, 0.04, B); f.sbox(a + d - 0.18, a + d + 0.18, 0.7, 1.08, 0.06, 0.24, 0x7d8182, 'lrtb'); discOn(f, a + d, 0.89, 0.21, 0.25, 0x8b8f8f); discOn(f, a + d, 0.96, 0.09, 0.262, 0xe2e0d6, 8); f.bar(a + d + 0.1, 1.08, 0.14, a + d + 0.1, 1.3, 0.14, 0.035, B); }
      f.bar(a - 0.6, 1.3, 0.14, a + 0.9, 1.3, 0.14, 0.05, B); return;
    }
    case 'pipe': f.bar(a, y, 0.09, a, y + h, 0.09, 0.1, col); if (fine) for (let q = y + 0.6; q < y + h; q += 2.4) f.sbox(a - 0.09, a + 0.09, q, q + 0.06, 0, 0.16, mul(col, 0.7)); return;
    case 'duct': f.sbox(a0, a1, y, y + h, 0.12, 0.12 + (t.off ?? 0.5), col); if (fine) for (let q = y + 1.1; q < y + h; q += 1.2) f.sbox(a0 - 0.03, a1 + 0.03, q, q + 0.05, 0, 0.17 + (t.off ?? 0.5), mul(col, 0.8)); return;
    case 'box': if ((t.off ?? 0.18) < 0) { f.st(a0, a1, y, y + h, fine ? t.off! : 0.05, col); return; } f.sbox(a0, a1, y, y + h, 0, t.off ?? 0.18, col); return; // behind the wall face (DEKALB3): flat, in front of the glass
    case 'vent': f.st(a0, a1, y, y + h, 0.02, 0x26282a); if (fine) for (let q = y + 0.04; q < y + h - 0.04; q += 0.09) f.sbox(a0, a1, q, q + 0.03, 0, 0.05, col, 'tbf'); return;
    case 'gate': case 'scrollgate': f.st(a0, a1, y, y + h, 0.015, 0x17191b); if (fine) ironGate(f, a0, a1, y, y + h, 0.07, col, t.kind === 'scrollgate'); return;
    case 'grille': // a see-through roller: the dark shop behind, links in front, the box above
      f.st(a0, a1, y, y + h, 0.015, 0x15181b); f.sbox(a0 - 0.05, a1 + 0.05, y + h, y + h + 0.32, 0, 0.28, mul(col, 0.8));
      if (fine) { for (let q = y + 0.1; q < y + h; q += 0.2) f.bar(a0, q, 0.07, a1, q, 0.07, 0.022, col); for (let p = a0; p <= a1 + 0.01; p += 0.24) f.bar(p, y, 0.07, p, y + h, 0.07, 0.018, col); f.sbox(a0, a1, y, y + 0.09, 0.04, 0.1, mul(col, 1.2)); for (const p of [a0, a1]) f.sbox(p - 0.05, p + 0.05, y, y + h, 0, 0.12, mul(col, 0.7)); }
      return;
    case 'curvedAwning': { // bent sheet metal: a quarter round, two stripes, a scalloped edge
      const n = fine ? 6 : 2, D = 0.95, P = (s: number): [number, number] => [y + h * Math.cos((s * Math.PI) / 2), D * Math.sin((s * Math.PI) / 2)];
      const cols: Array<[number, number, number]> = fine ? [[0, 0.2, col], [0.2, 0.3, c2], [0.3, 0.7, col], [0.7, 0.8, c2], [0.8, 1, col]] : [[0, 1, col]];
      for (let j = 0; j < n; j++) { const [y0, o0] = P(j / n), [y1, o1] = P((j + 1) / n); for (const [p, q, cc] of cols) for (const s of [1, -1]) k.quad(S, f.p(a0 + w * p, y0, o0), f.p(a0 + w * q, y0, o0), f.p(a0 + w * q, y1, o1), f.p(a0 + w * p, y1, o1), { hint: [f.outX * s, s, f.outZ * s], color: s > 0 ? cc : mul(cc, 0.6) }); }
      if (fine) for (let j = 0, m = Math.round(w / 0.18); j < m; j++) { const p = a0 + (w * j) / m, q = a0 + (w * (j + 1)) / m; f.poly(S, [[p, y], [q, y], [q - 0.03, y - 0.1], [(p + q) / 2, y - 0.14], [p + 0.03, y - 0.1]], D, col); }
      return;
    }
    case 'slopeAwning': for (const s of [1, -1]) k.quad(S, f.p(a0, y, 1.05), f.p(a1, y, 1.05), f.p(a1, y + h, 0.04), f.p(a0, y + h, 0.04), { hint: [f.outX * s, s, f.outZ * s], color: s > 0 ? col : mul(col, 0.55) }); f.st(a0, a1, y - 0.24, y, 1.05, t.colour2 ? c2 : col); return;
    case 'globe': if (fine) { const p = f.p(a, y, 0.24); f.bar(a, y, 0, a, y + 0.05, 0.22, 0.04, 0x202124); k.cyl(S, p[0], p[2], 0.13, y + 0.1, y + 0.28, 8, { color: 0xf2eee0 }); k.cone(S, p[0], p[2], 0.13, y + 0.28, y + 0.36, 8, { color: 0xf2eee0 }); k.cyl(S, p[0], p[2], 0.07, y + 0.02, y + 0.1, 6, { color: 0x202124 }); } return;
    case 'bell': discOn(f, a, y, 0.15, 0.1, 0xa02420); if (fine) { ring(f, a, y, 0.15, 0.05, 0.08, 0x7f1a18); discOn(f, a, y, 0.05, 0.13, 0x551010, 6); } return;
    case 'panel': { // a carved leaf panel: a raised field, a stem and pairs of leaves
      f.sbox(a0, a1, y, y + h, 0, 0.03, col); if (!fine) return;
      const lf = mul(col, 0.74), ym = y + h / 2; f.bar(a0 + 0.08, ym, 0.045, a1 - 0.08, ym, 0.045, 0.03, lf);
      for (let p = a0 + 0.1; p < a1 - 0.2; p += 0.2) for (const s of [-1, 1]) f.poly(S, [[p, ym], [p + 0.06, ym + s * h * 0.36], [p + 0.17, ym + s * h * 0.24]], 0.05, lf); return;
    }
    case 'goose': if (!fine) { f.sbox(a - 0.14, a + 0.14, y - 0.02, y + 0.14, 0.4, 0.62, 0x1b1c1e); f.sbox(a - 0.02, a + 0.02, y + 0.1, y + 0.15, 0, 0.42, 0x1b1c1e, 'ftb'); } else { const p = f.p(a, y, 0.55); f.bar(a, y, 0, a, y + 0.3, 0.25, 0.03, 0x1b1c1e); f.bar(a, y + 0.3, 0.25, a, y + 0.12, 0.55, 0.03, 0x1b1c1e); k.cone(S, p[0], p[2], 0.17, y - 0.02, y + 0.14, 8, { color: 0x1b1c1e }); } return;
    case 'tag': { // a looping scrawl, another hand each time
      const cc = [0x2c3a52, 0x6d2f3c, 0x1f1f22, 0x57534a][(i * 7 + Math.round(a * 3)) % 4], n = 34, s1 = 3 + ((a * 1.7) % 2), pt = (j: number): [number, number] => { const u = j / n; return [a0 + w * (u * 0.86 + 0.07 * (1 + Math.sin(u * 6.28 * s1 + a))), y + h * (0.5 + 0.42 * Math.sin(u * 6.28 * s1) * (0.55 + 0.45 * Math.sin(u * 9.1 + a * 2.3)))]; };
      if (fine) { for (let j = 0; j < n; j++) { const p = pt(j), q = pt(j + 1); f.bar(p[0], p[1], 0.012, q[0], q[1], 0.012, 0.028, cc); } f.bar(a0, y - 0.02, 0.012, a1 - w * 0.15, y + 0.06, 0.012, 0.025, cc); } return;
    }
    case 'dirt': f.st(a0, a1, y, y + h, 0.008, col); return;
    case 'bin': { const o = t.off ?? 0.45, p = f.p(a, 0, o); f.sbox(a - 0.29, a + 0.29, 0.08, 0.98, o - 0.3, o + 0.3, col); f.sbox(a - 0.32, a + 0.32, 0.98, 1.06, o - 0.33, o + 0.34, mul(col, 0.75)); if (fine) f.sbox(a - 0.29, a + 0.29, 0, 0.16, o - 0.28, o - 0.12, 0x151515); k.solidCircle(p[0], p[2], 0.34); return; }
    case 'basket': { const p = f.p(a, 0, t.off ?? 0.6); k.cyl(S, p[0], p[2], 0.24, 0.03, 0.8, 8, { color: 0x2a2c2d }); if (fine) for (let j = 0; j < 10; j++) { const s = (j / 10) * 6.2832; k.bar(S, [p[0] + Math.cos(s) * 0.27, 0, p[2] + Math.sin(s) * 0.27], [p[0] + Math.cos(s) * 0.33, 0.9, p[2] + Math.sin(s) * 0.33], 0.03, { color: 0x6f7476 }); } k.solidCircle(p[0], p[2], 0.33); return; }
    case 'skip': { // a black wheeled skip heaped with flattened boxes
      const o = t.off ?? 0.35; f.sbox(a0, a1, 0.15, 1.15, o, o + 0.95, col); f.sbox(a0 - 0.05, a1 + 0.05, 1.1, 1.2, o - 0.04, o + 1.0, mul(col, 1.4)); solid(f, a0, a1, o, o + 0.95);
      if (fine) { for (const p of [a0 + 0.12, a1 - 0.12]) f.sbox(p - 0.06, p + 0.06, 0, 0.15, o + 0.7, o + 0.85, 0x111111); for (let j = 0; j < 6; j++) { const p = a0 + 0.1 + (w - 0.7) * ((j * 0.38) % 1); f.sbox(p, p + 0.55, 1.12 + j * 0.02, 1.42 + ((j * 0.29) % 0.3), o + 0.12 + j * 0.12, o + 0.15 + j * 0.12, [0xa98458, 0x94714a, 0xb8935f][j % 3]); } }
      return;
    }
    case 'cellar': { const o = t.off ?? 0.25; f.sbox(a0, a1, 0, 0.05, o, o + 1.5, 0x73777a); if (fine) { f.sbox(a - 0.02, a + 0.02, 0.05, 0.062, o, o + 1.5, 0x2b2d2f); for (const s of [-0.25, 0.25]) f.bar(a + s - 0.08, 0.08, o + 0.8, a + s + 0.08, 0.08, o + 0.8, 0.025, 0x3a3c3e); } return; }
    case 'grate': { const o = t.off ?? 0.2; f.sbox(a0, a1, 0, 0.012, o, o + h, 0x1d1f20, 't'); if (fine) for (let p = a0 + 0.1; p < a1; p += 0.14) f.sbox(p, p + 0.04, 0, 0.022, o, o + h, 0x7a7d7e, 't'); return; }
    case 'balcony': { // a shallow iron balcony in front of a pair of doors
      f.sbox(a0, a1, y - 0.1, y, 0, 0.6, 0x1b1c1e); if (!fine) { f.sbox(a0, a1, y + 0.98, y + 1.02, 0.56, 0.6, 0x1b1c1e, 'f'); return; }
      const n = Math.round(w / 0.14); for (let j = 0; j <= n; j++) f.bar(a0 + (w * j) / n, y, 0.58, a0 + (w * j) / n, y + 1, 0.58, 0.018, 0x1b1c1e);
      for (const p of [a0, a1]) { f.bar(p, y + 1, 0, p, y + 1, 0.58, 0.035, 0x1b1c1e); for (const o of [0.2, 0.4]) f.bar(p, y, o, p, y + 1, o, 0.018, 0x1b1c1e); }
      f.bar(a0, y + 1, 0.58, a1, y + 1, 0.58, 0.035, 0x1b1c1e); return;
    }
    case 'planter': { // a long box of evergreens
      f.sbox(a0, a1, 0, 0.55, 0.25, 0.75, col, 'lrf'); f.sbox(a0 + 0.04, a1 - 0.04, 0.5, 0.56, 0.29, 0.71, 0x3a2e22, 't'); solid(f, a0, a1, 0.25, 0.75);
      if (fine) for (let p = a0 + 0.2, j = 0; p < a1 - 0.1; p += 0.32, j++) { const q = f.p(p, 0, 0.5); k.cone(S, q[0], q[2], 0.24, 0.5, 1.05 + ((j * 0.37) % 0.35), 6, { color: j % 2 ? 0x35502f : 0x46633a }); }
      return;
    }
    case 'fence': { // a wire fence round a low roof
      const n = Math.max(2, Math.round(w / 1.8)); for (let j = 0; j <= n; j++) f.bar(a0 + (w * j) / n, y, -0.2, a0 + (w * j) / n, y + h, -0.2, 0.05, col);
      f.bar(a0, y + h, -0.2, a1, y + h, -0.2, 0.04, col);
      if (fine) for (let p = a0 - h; p < a1; p += 0.3) for (const d of [1, -1]) { const lo = Math.max(a0, p), hi = Math.min(a1, p + h), yy = (q: number): number => (d > 0 ? y + (q - p) : y + h - (q - p)); if (hi - lo > 0.1) f.bar(lo, yy(lo), -0.2, hi, yy(hi), -0.2, 0.014, 0x8c9092); }
      return;
    }
  }
}

/** the closed gap beside a building: painted boards or corrugated sheet between posts */
export function gapGate(f: Fac, a0: number, a1: number, kind: 'boards' | 'sheet', detail: number): void {
  const h = 2.35, w = a1 - a0, boards = kind === 'boards', white = 0xd9d6cc;
  solid(f, a0, a1, -0.14, -0.02);
  if (detail < 2 || f.k.far) { f.sbox(a0, a1, 0, h, -0.12, -0.04, boards ? white : 0x9aa0a2); return; }
  const n = Math.round(w / (boards ? 0.19 : 0.11));
  for (let i = 0; i < n; i++) {
    const x0 = a0 + (w * i) / n, x1 = a0 + (w * (i + 1)) / n, v = boards ? mul(white, 0.88 + ((i * 0.618) % 1) * 0.14) : i % 2 ? 0xa3a9ab : 0x7f8588;
    f.sbox(x0 + (boards ? 0.008 : 0), x1, 0.06, h - (boards ? ((i * 0.37) % 1) * 0.05 : 0), -0.12, boards || i % 2 ? -0.05 : -0.085, v, 'lrtf');
  }
  f.st(a0, a1, 0.06, h - 0.06, -0.115, 0x3a3631);
  for (const a of [a0 + 0.06, (a0 + a1) / 2, a1 - 0.06]) f.sbox(a - 0.05, a + 0.05, 0, h + 0.12, -0.14, -0.02, 0x5c5f60);
}

export interface FrontCtx { from?: number; width: number; height: number; detail: number; wall: THREE.Material; wallColour: number | undefined }

/** the whole front of one building; the wall box behind it is the caller's (without its street face on medium and high) */
export function buildFront(f: Fac, s: FrontSpec, o: FrontCtx): void {
  const k = f.k, detail = k.far ? 0 : o.detail, W = o.width, c: Ctx = { f, detail };
  const stone = colorOf(s.stone ?? '#cdc4b0'), rough = s.plain ? f.M.stucco : k.m('brownstone'), RE = 0.17, cut = detail > 1;
  const holes = s.openings.map((q): Hole => ({ a0: q.a - q.w / 2, a1: q.a + q.w / 2, y0: q.y, y1: q.y + q.h, arch: q.round ? q.w * 0.46 : undefined }));
  const inBox = (b: Blotch): Hole[] => (cut ? holes.filter((h) => h.y1 > b.y && h.y0 < b.y + b.h && h.a1 > b.a - b.w / 2 && h.a0 < b.a + b.w / 2) : []);
  const bh = s.base?.h ?? 0;
  if (cut) {
    const clip = (lo: number, hi: number): Hole[] => holes.filter((h) => h.y1 > lo && h.y0 < hi).map((h) => (h.y1 <= hi ? h : { ...h, arch: undefined }));
    if (bh > 0) f.wall(s.photoBase ? photoMat(k, s.photoBase) : o.wall === f.M.stucco ? k.m('brickPainted') : o.wall, 0, W, 0, bh, clip(0, bh), s.photoBase ? undefined : colorOf(s.base!.colour)); // a brick foot under smooth render
    f.wall(o.wall, 0, W, s.from ?? bh, o.height, clip(s.from ?? bh, o.height), o.wallColour);
  } else if (bh > 0) f.rect(s.photoBase ? photoMat(k, s.photoBase) : o.wall, 0, W, 0, bh, 0.015, s.photoBase ? undefined : colorOf(s.base!.colour));
  if (!k.far) for (const p of s.patches ?? []) f.wall(photoMat(k, p.photo), p.a0, p.a1, p.y0, p.y1, cut ? holes.filter((h) => h.a1 > p.a0 && h.a0 < p.a1 && h.y1 > p.y0 && h.y0 < p.y1) : [], undefined, 0.006);
  if (detail > 0) {
    for (const b of s.spandrel ?? []) f.wall(o.wall, b.a - b.w / 2, b.a + b.w / 2, b.y, b.y + b.h, inBox(b), colorOf(b.colour), 0.007);
    for (const b of s.blotches ?? []) f.wall(o.wall, b.a - b.w / 2, b.a + b.w / 2, b.y, b.y + b.h, inBox(b), colorOf(b.colour), 0.005);
  }
  s.openings.forEach((q, i) => {
    const h = holes[i], x0 = h.a0, x1 = h.a1, stony = q.head === 'arch' || q.head === 'hood';
    fill(c, q, cut ? -RE : 0.03, i, s.frame ? colorOf(s.frame) : undefined, s.plain, s.quiet);
    if (detail === 0) return;
    if (cut) f.reveal(h, RE, stony ? rough : o.wall, stony ? mul(stone, 0.85) : o.wallColour);
    if (q.sill ?? !(q.fill === 'door' || q.fill === 'dark' || q.fill === 'louvre' || q.fill === 'garage')) { if (cut) f.box(rough, x0 - 0.12, x1 + 0.12, q.y - 0.15, q.y, -0.02, 0.12, stone); else f.st(x0 - 0.1, x1 + 0.1, q.y - 0.14, q.y, 0.04, stone); }
    if (q.head && q.head !== 'none') {
      if (!cut) f.st(x0 - 0.12, x1 + 0.12, h.y1, h.y1 + (q.head === 'arch' ? 0.34 : 0.24), 0.04, stone);
      else if (q.head === 'flat') f.box(rough, x0 - 0.14, x1 + 0.14, h.y1, h.y1 + 0.26, 0, 0.07, stone);
      else if (h.arch) stoneArch(f, h, q.head === 'arch' ? 0.32 : 0.24, q.head === 'arch' ? 0.09 : 0.15, stone, q.head === 'arch' ? 9 : 7, true, rough);
      else { f.box(rough, x0 - 0.2, x1 + 0.2, h.y1, h.y1 + 0.34, 0, 0.08, stone); f.box(rough, q.a - 0.16, q.a + 0.16, h.y1 - 0.04, h.y1 + 0.5, 0.02, 0.15, mul(stone, 1.05)); }
    }
    if (q.bars && cut) windowBars(f, x0 + 0.03, x1 - 0.03, q.y, h.y1 - (h.arch ?? 0) * 0.35, q.bars);
    if (q.ac && cut) { f.sbox(q.a - 0.31, q.a + 0.31, q.y, q.y + 0.42, -0.1, 0.33, 0xc4c1b7); for (let y = q.y + 0.08; y < q.y + 0.38; y += 0.08) f.st(q.a - 0.26, q.a + 0.26, y, y + 0.035, 0.333, 0x6d6c67); }
  });
  if (cut) for (const p of s.piers ?? []) f.box(o.wall, p.a - p.w / 2, p.a + p.w / 2, p.y0, p.y1, 0, p.out ?? 0.12, p.colour ? colorOf(p.colour) : o.wallColour, 'lrtf');
  if (!k.far) for (const b of s.strips ?? []) strip(c, b, W, holes);
  if (cut) for (const q of s.courses ?? []) courses(c, q, W, holes);
  if (detail > 0) for (const d of s.diamonds ?? []) if (cut) brickDiamond(f, d); else f.poly(f.M.stucco, [[d.a - d.r, d.y], [d.a, d.y - d.r], [d.a + d.r, d.y], [d.a, d.y + d.r]], 0.02, colorOf(d.colour));
  if (cut) for (const q of s.quoins ?? []) quoinRun(f, q, W);
  if (cut && s.streaks) wallStreaks(f, W, o.height, o.wallColour ?? 0xffffff, s.streaks, holes, 0.006);
  if (s.cornice) richCornice(c, 0, W, s.cornice);
  if (detail > 0) for (const e of s.escapes ?? []) fireEscape(c, e);
  (s.fittings ?? []).forEach((t, i) => fitting(c, t, i));
  if (s.rail && detail > 0) roofRail(c, s.rail, W, o);
  if (!k.far) for (const b of s.boards ?? []) board(c, b);
  if (s.stoop && detail > 0) frontStoop(c, s.stoop, rough);
}

function quoinRun(f: Fac, q: Quoins, W: number): void { for (let y = q.y0, j = 0; y < q.y1 - 0.1; y += 0.36, j++) { const w = j % 2 ? 0.34 : 0.56, e = q.end === 'left'; f.box(f.k.m('brownstone'), e ? 0 : W - w, e ? w : W, y + 0.012, Math.min(q.y1, y + 0.348), 0, 0.05, colorOf(q.colour)); } }

function roofRail(c: Ctx, r: RoofRail, W: number, o: FrontCtx): void {
  const { f, detail } = c, col = colorOf(r.colour), y = o.height, a0 = r.a0 ?? 0.1, a1 = r.a1 ?? W - 0.1, ps = r.piers ?? [], circ = r.style === 'circles';
  for (const p of ps) f.box(o.wall, p - 0.28, p + 0.28, y, y + r.h + 0.12, -0.56, 0, o.wallColour);
  for (const q of r.style === 'bars' ? [0.18, 0.45, 0.72, r.h] : circ ? [0.12, r.h - 0.26, r.h] : [0.1, r.h]) f.bar(a0, y + q, -0.25, a1, y + q, -0.25, 0.04, col);
  if (detail > 1) for (let a = a0; a <= a1; a += circ ? 0.26 : r.style === 'bars' ? 1.6 : 0.2) {
    if (ps.some((p) => Math.abs(p - a) < 0.3)) continue;
    f.bar(a, y + 0.1, -0.25, a, y + r.h - (circ ? 0.26 : 0), -0.25, 0.02, col);
    if (circ) ring(f, a, y + r.h - 0.13, 0.09, -0.25, 0.022, col, 6);
  }
}

function board(c: Ctx, b: Board): void {
  const { f, detail } = c, mat = signMaterial(f.k.lib, b.text, b.bg, b.fg, b.kind), h = b.w / 4, uv: [number, number, number, number] = [0, 0, 1, 1];
  if (b.blade) {
    for (const d of [1, -1]) { const x = b.a + d * 0.05, L = d > 0 ? 0.15 + b.w : 0.15, R = d > 0 ? 0.15 : 0.15 + b.w; f.k.quad(mat, f.p(x, b.y, L), f.p(x, b.y, R), f.p(x, b.y + h, R), f.p(x, b.y + h, L), { hint: [f.dx * d, 0, f.dz * d], uv }); }
    f.bar(b.a, b.y + h, 0, b.a, b.y + h, 0.15 + b.w, 0.05, 0x222326); return;
  }
  if (detail > 0) f.sbox(b.a - b.w / 2 - 0.04, b.a + b.w / 2 + 0.04, b.y - 0.04, b.y + h + 0.04, 0, 0.13, colorOf(b.bg));
  f.k.quad(mat, f.p(b.a - b.w / 2, b.y, 0.14), f.p(b.a + b.w / 2, b.y, 0.14), f.p(b.a + b.w / 2, b.y + h, 0.14), f.p(b.a - b.w / 2, b.y + h, 0.14), { hint: f.out, uv });
}

/** solid steps from the walk to the door, iron rails */
function frontStoop(c: Ctx, st: FrontStoop, mat: THREE.Material): void {
  const { f, detail } = c, col = colorOf(st.colour), a0 = st.a - st.w / 2, a1 = st.a + st.w / 2, tr = 0.27, D = st.steps * tr, H = st.steps * st.rise;
  for (let i = 0; i < st.steps; i++) f.box(mat, a0, a1, i * st.rise, (i + 1) * st.rise, 0, D - i * tr, mul(col, i % 2 ? 0.95 : 1), 'lrtf');
  solid(f, a0, a1, 0, D);
  if (!st.rail || detail < 2) return;
  const rc = colorOf(st.rail);
  for (const a of [a0 + 0.06, a1 - 0.06]) {
    f.bar(a, H + 0.9, 0.05, a, 0.98, D - 0.1, 0.045, rc); f.bar(a, 0, D - 0.08, a, 1.08, D - 0.08, 0.06, rc);
    for (let i = 0; i < st.steps; i++) { const o = D - (i + 0.5) * tr, foot = (i + 1) * st.rise; f.bar(a, foot, o, a, 0.98 + ((H - 0.08) * (D - 0.1 - o)) / (D - 0.15), o, 0.022, rc); }
  }
}

/** rain and soot marks on a plain rendered wall: narrow runs from the roof edge, soft joints; keeps off the openings given */
export function wallStreaks(f: Fac, w: number, h: number, colour: number, n: number, holes: readonly Hole[] = [], off = 0.016): void {
  for (let i = 0; i < n; i++) {
    const u = (i * 0.618 + 0.13) % 1, a = 0.15 + u * (w - 0.5), t = 0.06 + ((i * 0.37) % 1) * 0.16, len = h * (0.12 + ((i * 0.71) % 1) * 0.38), top = h - 0.02;
    const lim = holes.filter((q) => q.a1 + 0.1 > a && q.a0 - 0.1 < a + t && q.y0 < top).reduce((m, q) => Math.max(m, q.y1 + 0.3), top - len);
    if (top - lim < 0.3) continue;
    f.st(a, a + t, lim + (top - lim) * 0.45, top, off, mul(colour, 0.9)); f.st(a + t * 0.25, a + t * 0.8, lim, lim + (top - lim) * 0.45, off, mul(colour, 0.95));
  }
}

/** an exposed flank: a plain wall colour over the box, and its own openings (flat on every tier) */
export function buildFlank(f: Fac, s: Flank, o: FrontCtx & { stone: string }): void {
  if (s.photo && !f.k.far) f.rect(photoMat(f.k, s.photo), 0, o.width, o.from ?? 0, o.height, 0.012, s.tint ? colorOf(s.tint) : undefined); // DEKALB4: a brick flank
  else if (s.colour) f.st(0, o.width, o.from ?? 0, o.height, 0.012, colorOf(s.colour)); // smooth render
  const detail = f.k.far ? 0 : o.detail, st = colorOf(o.stone), c: Ctx = { f, detail };
  if (!f.k.far) for (const b of s.strips ?? []) strip(c, b, o.width);
  if (detail > 1) for (const q of s.quoins ?? []) quoinRun(f, q, o.width);
  if (s.rail && detail > 0) roofRail(c, s.rail, o.width, o);
  if (detail > 1 && s.streaks && s.colour) wallStreaks(f, o.width, o.height, colorOf(s.colour), s.streaks);
  if (s.base) f.rect(f.k.m('brickPainted'), 0, o.width, 0, s.base.h, 0.014, colorOf(s.base.colour));
  (s.fittings ?? []).forEach((t, i) => fitting({ f, detail }, t, i));
  (s.openings ?? []).forEach((q, i) => {
    fill({ f, detail }, q, 0.03, i);
    if (detail > 0 && q.fill !== 'door' && q.fill !== 'louvre' && q.fill !== 'garage') {
      const a0 = q.a - q.w / 2, a1 = q.a + q.w / 2, y1 = q.y + q.h;
      if (q.sill !== false) f.sbox(a0 - 0.1, a1 + 0.1, q.y - 0.12, q.y, 0, 0.1, st, detail > 1 ? 'ltrbf' : 'f');
      if (q.head) f.sbox(a0 - 0.12, a1 + 0.12, y1, y1 + 0.22, 0, 0.08, st, detail > 1 ? 'ltrbf' : 'f');
    }
  });
}
