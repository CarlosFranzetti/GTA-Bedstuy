/**
 * HERO art for the Kosciuszko block: everything here is painted in code (no photo, nothing traced or sampled).
 *   stucco   a tiling 3 m plaster tile (mottling, faint streaks), multiplied by vertex colour: stucco, trim, panels, metal, concrete, roofs
 *   atlas    one sheet of windows, doors, signs, tags and wire (alpha tested), with an emissive sheet for lit rooms at night
 * Two materials for a whole building keep the draw calls down. Canvases are emptied after the upload (iPhone Safari caps 2D canvas memory).
 * Without a document (unit tests) both are plain vertex-coloured materials.
 */
import * as THREE from 'three';
import type { IMaterialLibrary } from '@/world/types';
import { releaseCanvasAfterUpload, textureTier } from '@/textures/texTier';

/** cell sizes in pixels of the 2048 sheet */
const CELLS = {
  // trio: transom over two casements
  trioA: [196, 296], trioB: [196, 296], trioC: [196, 296], trioD: [196, 296], trioE: [196, 296],
  wideA: [380, 284], wideB: [380, 284],
  gridA: [296, 304], gridB: [296, 304], gridC: [296, 304],
  balcA: [248, 420], balcB: [248, 420],
  entry: [176, 392],
  // corner loft
  hungA: [184, 352], hungB: [184, 352], hungC: [184, 352], hungD: [184, 352], slim: [96, 176],
  scrollA: [240, 340], scrollB: [240, 340], loftDoor: [144, 300], glazA: [176, 364], glazB: [176, 364], slider: [330, 364], louvre: [176, 64],
  // residence
  resA: [240, 252], resB: [240, 252], resC: [240, 252], resDoor: [380, 380],
  // pipe shop
  block: [176, 332], blockMesh: [176, 332], ironDoor: [160, 340], shopWin: [220, 300], redDoor: [140, 300], shutter: [420, 110], dockDoor: [420, 420],
  interior: [440, 440], shopSign: [760, 400], board: [200, 400], faded: [440, 132], tagA: [420, 190], tagB: [420, 190], tagC: [300, 200], tagD: [420, 240], tagE: [220, 200],
  gate: [260, 430], wire: [512, 100], stain: [420, 90], bell: [56, 56], lamp: [56, 56], notice: [90, 60],
} as const;
export type CellId = keyof typeof CELLS;
/** the sheet in its own units: painted into a 2048 (phone 1024) canvas by one scale, so cells can grow without a second sheet */
export const ATLAS = 2240;
const GUT = 6;

/** shelf packing, tallest first: the same rectangles in every environment */
export const RECTS: Readonly<Record<CellId, { x: number; y: number; w: number; h: number }>> = (() => {
  const ids = (Object.keys(CELLS) as CellId[]).sort((a, b) => CELLS[b][1] - CELLS[a][1] || (a < b ? -1 : 1));
  const out = {} as Record<CellId, { x: number; y: number; w: number; h: number }>;
  let x = GUT, y = GUT, row = 0;
  for (const id of ids) {
    const [w, h] = CELLS[id];
    if (x + w + GUT > ATLAS) { x = GUT; y += row + GUT * 2; row = 0; }
    out[id] = { x, y, w, h };
    x += w + GUT * 2; row = Math.max(row, h);
  }
  return out;
})();
export const ATLAS_USED = Math.max(...Object.values(RECTS).map((r) => r.y + r.h));

/** [u0, v0, u1, v1] of a cell (v up) */
export function cellUv(id: CellId): [number, number, number, number] {
  const r = RECTS[id];
  return [(r.x + 0.5) / ATLAS, 1 - (r.y + r.h - 0.5) / ATLAS, (r.x + r.w - 0.5) / ATLAS, 1 - (r.y + 0.5) / ATLAS];
}
/** flat stand-in colours for the far silhouette */
export const FAR_CELL: Partial<Record<CellId, number>> = { shopSign: 0x9a4a38, board: 0xa9a592, faded: 0x6a5a38, block: 0xa39e8c, blockMesh: 0x86836f, dockDoor: 0x7c3426, gate: 0x7c3426 };

type G = CanvasRenderingContext2D;
type R = { x: number; y: number; w: number; h: number };
const mulberry = (a: number) => (): number => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const grad = (g: G, x0: number, y0: number, x1: number, y1: number, stops: Array<[number, string]>): CanvasGradient => { const l = g.createLinearGradient(x0, y0, x1, y1); for (const [o, c] of stops) l.addColorStop(o, c); return l; };
const FRAME = '#1b1d20', FRAME_HI = '#3a3e43';

/** a sheet of glass: a sky reflection at the top falling to the dark of the room, with a few soft cloud or leaf shapes */
function glass(g: G, r: R, rnd: () => number, look: 'sky' | 'leaf' | 'dark'): void {
  g.save(); g.beginPath(); g.rect(r.x, r.y, r.w, r.h); g.clip();
  const c = look === 'dark' ? [[0, '#4a5560'], [0.5, '#2a3036'], [1, '#1b1f23']] : look === 'leaf' ? [[0, '#7f94a4'], [0.45, '#51606a'], [1, '#2b3236']] : [[0, '#9db4c6'], [0.55, '#7c92a4'], [1, '#4a5864']];
  g.fillStyle = grad(g, r.x, r.y, r.x + r.w * 0.2, r.y + r.h, c as Array<[number, string]>); g.fillRect(r.x, r.y, r.w, r.h);
  for (let i = 0; i < 9; i++) {
    g.fillStyle = look === 'leaf' ? `rgba(${36 + rnd() * 20 | 0},${50 + rnd() * 24 | 0},34,0.42)` : `rgba(222,232,240,${look === 'dark' ? 0.05 : 0.16})`;
    g.beginPath(); g.ellipse(r.x + rnd() * r.w, r.y + (look === 'leaf' ? 0.35 + rnd() * 0.65 : rnd() * 0.7) * r.h, r.w * (0.1 + rnd() * 0.22), r.h * (0.03 + rnd() * 0.07), rnd() - 0.5, 0, 7); g.fill();
  }
  g.restore();
}
/** hung cloth: vertical folds with a scalloped or straight hem */
function curtain(g: G, r: R, rnd: () => number, col: [number, number, number], hem = 0): void {
  g.save(); g.beginPath();
  g.moveTo(r.x, r.y); g.lineTo(r.x + r.w, r.y); g.lineTo(r.x + r.w, r.y + r.h - hem);
  if (hem > 0) { const n = 3; for (let i = n; i > 0; i--) { const xa = r.x + (r.w * i) / n, xb = r.x + (r.w * (i - 1)) / n; g.quadraticCurveTo((xa + xb) / 2, r.y + r.h + hem, xb, r.y + r.h - hem); } } else g.lineTo(r.x, r.y + r.h);
  g.closePath(); g.clip();
  g.fillStyle = `rgb(${col[0]},${col[1]},${col[2]})`; g.fillRect(r.x, r.y, r.w, r.h + hem);
  let x = r.x;
  while (x < r.x + r.w) {
    const w = 4 + rnd() * 9;
    g.fillStyle = grad(g, x, 0, x + w, 0, [[0, 'rgba(40,40,38,0.34)'], [0.45, 'rgba(255,255,250,0.16)'], [1, 'rgba(40,40,38,0.12)']]);
    g.fillRect(x, r.y, w, r.h + hem); x += w;
  }
  g.fillStyle = grad(g, 0, r.y, 0, r.y + r.h, [[0, 'rgba(20,22,26,0.32)'], [0.2, 'rgba(20,22,26,0)'], [1, 'rgba(20,22,26,0.16)']]); g.fillRect(r.x, r.y, r.w, r.h + hem);
  g.restore();
}
function bar(g: G, x: number, y: number, w: number, h: number, c = FRAME): void {
  g.fillStyle = c; g.fillRect(x, y, w, h);
  g.fillStyle = FRAME_HI; if (w > h) g.fillRect(x, y, w, Math.max(1, h * 0.18)); else g.fillRect(x, y, Math.max(1, w * 0.18), h);
}
/** black aluminium: outer frame, a transom light over `n` casements */
function casement(g: G, r: R, rnd: () => number, look: 'sky' | 'leaf' | 'dark', cloth: number, n: number, split = 0.31): void {
  glass(g, r, rnd, look);
  const f = Math.max(9, r.w * (n > 2 ? 0.035 : 0.058)), ty = r.y + r.h * split;
  const cream: [number, number, number] = [206, 200, 186], white: [number, number, number] = [220, 221, 216];
  if (cloth > 0) {
    g.globalAlpha = 0.86;
    curtain(g, { x: r.x + f, y: r.y + f, w: r.w - f * 2, h: ty - r.y - f }, rnd, cloth === 2 ? white : cream, cloth === 1 ? 5 : 0);
    const cw = (r.w - f * 2) / n;
    for (let i = 0; i < n; i++) {
      if (cloth === 3 && i === 1 && n > 1) continue;
      const open = cloth === 3 ? 0.55 : 1;
      curtain(g, { x: r.x + f + i * cw + (i > 0 && open < 1 ? cw * (1 - open) : 0), y: ty + f, w: cw * open, h: r.y + r.h - ty - f * 2 }, rnd, i % 2 ? white : cream, cloth === 1 ? 8 : 0);
    }
    g.globalAlpha = 1;
    // the pane still catches the sky over the cloth
    g.fillStyle = grad(g, r.x, r.y, r.x + r.w, r.y + r.h, [[0, 'rgba(190,208,222,0.26)'], [0.4, 'rgba(190,208,222,0.02)'], [0.6, 'rgba(190,208,222,0.13)'], [1, 'rgba(10,12,16,0.12)']]); g.fillRect(r.x, r.y, r.w, r.h);
  }
  bar(g, r.x, r.y, r.w, f); bar(g, r.x, r.y + r.h - f, r.w, f); bar(g, r.x, r.y, f, r.h); bar(g, r.x + r.w - f, r.y, f, r.h);
  bar(g, r.x, ty - f * 0.5, r.w, f * 1.15);
  for (let i = 1; i < n; i++) bar(g, r.x + (r.w * i) / n - f * 0.8, ty, f * 1.6, r.y + r.h - ty);
}
function secGrid(g: G, r: R, nx: number, ny: number): void {
  g.strokeStyle = 'rgba(232,232,226,0.8)'; g.lineWidth = 2.2; g.beginPath();
  for (let i = 1; i < nx; i++) { const x = r.x + (r.w * i) / nx; g.moveTo(x, r.y); g.lineTo(x, r.y + r.h); }
  for (let j = 1; j < ny; j++) { const y = r.y + (r.h * j) / ny; g.moveTo(r.x, y); g.lineTo(r.x + r.w, y); }
  g.stroke();
}
/** double hung sash in a bronze-dark frame, blind or curtain behind */
function hung(g: G, r: R, rnd: () => number, look: 'sky' | 'leaf' | 'dark', cloth: number, blind = 0, warm = false): void {
  glass(g, r, rnd, look);
  const f = Math.max(7, r.w * 0.06);
  if (cloth) {
    g.globalAlpha = 0.72;
    if (cloth === 1) curtain(g, { x: r.x + f, y: r.y + f, w: r.w - f * 2, h: r.h - f * 2 }, rnd, [196, 190, 176]);
    else for (const s of [0, 1]) { // tied back
      g.fillStyle = 'rgb(196,186,176)'; g.beginPath();
      const x0 = s ? r.x + r.w - f : r.x + f, d = s ? -1 : 1;
      g.moveTo(x0, r.y + f); g.lineTo(x0 + d * r.w * 0.44, r.y + f); g.quadraticCurveTo(x0 + d * r.w * 0.36, r.y + r.h * 0.45, x0 + d * r.w * 0.1, r.y + r.h * 0.62); g.lineTo(x0 + d * r.w * 0.16, r.y + r.h - f); g.lineTo(x0, r.y + r.h - f); g.fill();
    }
    g.globalAlpha = 1;
  }
  if (blind) { g.fillStyle = warm ? '#8a6335' : 'rgba(214,214,206,0.85)'; g.fillRect(r.x + f, r.y + f, r.w - f * 2, r.h * blind); }
  const c = '#3b3731';
  bar(g, r.x, r.y, r.w, f * 1.5, c); bar(g, r.x, r.y + r.h - f, r.w, f, c); bar(g, r.x, r.y, f, r.h, c); bar(g, r.x + r.w - f, r.y, f, r.h, c); bar(g, r.x, r.y + r.h * 0.5 - f * 0.5, r.w, f, c);
}
/** iron scrollwork over a window: a frame, bars, and mirrored spirals */
function scrolls(g: G, r: R): void {
  g.strokeStyle = '#15161a'; g.lineCap = 'round'; g.lineWidth = 6; g.strokeRect(r.x + 5, r.y + 5, r.w - 10, r.h - 10);
  g.lineWidth = 3.4;
  for (let i = 1; i < 6; i++) { const x = r.x + (r.w * i) / 6; g.beginPath(); g.moveTo(x, r.y + r.h * 0.34); g.lineTo(x, r.y + r.h * 0.74); g.stroke(); }
  for (const y of [0.34, 0.74]) { g.beginPath(); g.moveTo(r.x, r.y + r.h * y); g.lineTo(r.x + r.w, r.y + r.h * y); g.stroke(); }
  g.lineWidth = 5;
  const spiral = (cx: number, cy: number, rad: number, dir: number, a0: number): void => { g.beginPath(); for (let t = 0; t <= 26; t++) { const a = a0 + dir * t * 0.36, q = rad * (1 - t / 34); g.lineTo(cx + Math.cos(a) * q, cy + Math.sin(a) * q); } g.stroke(); };
  for (const s of [-1, 1]) for (const [fx, fy, fr] of [[0.24, 0.2, 0.17], [0.1, 0.1, 0.08], [0.24, 0.87, 0.14], [0.08, 0.86, 0.08]]) spiral(r.x + r.w * (0.5 + s * fx), r.y + r.h * fy, r.w * fr, s, s > 0 ? Math.PI : 0);
}
/** rolling bubble letters: a fat outline, a fill, a shine (invented words only) */
function bubble(g: G, r: R, word: string, fill: string, line: string, tilt: number, halo?: string): void {
  g.save(); g.translate(r.x + r.w / 2, r.y + r.h / 2); g.rotate(tilt); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  let px = r.h * 0.86; g.font = `900 ${px}px "Arial Rounded MT Bold", "Barlow Condensed", Arial, sans-serif`;
  const wd = g.measureText(word).width; px *= Math.min(1, (r.w * 0.84) / wd); g.font = `900 ${px}px "Arial Rounded MT Bold", "Barlow Condensed", Arial, sans-serif`;
  const n = word.length, step = (r.w * 0.84) / n;
  for (const [pass, i] of [...(halo ? Array.from({ length: n }, (_, j) => [0, j]) : []), ...Array.from({ length: n * 2 }, (_, j) => [1 + (j % 2), j >> 1])]) { // letter over letter, or the outlines drown in the next fill
    g.save(); g.translate(-r.w * 0.42 + step * (i + 0.5), Math.sin(i * 2.3) * r.h * 0.05); g.rotate(Math.sin(i * 1.7 + 1) * 0.13); g.scale(1.12, 1);
    if (pass === 0) { g.strokeStyle = halo!; g.lineWidth = px * 0.42; g.strokeText(word[i], 0, 0); }
    if (pass === 1) { g.strokeStyle = line; g.lineWidth = px * 0.24; g.strokeText(word[i], 0, 0); }
    if (pass === 2) { g.strokeStyle = fill; g.lineWidth = px * 0.05; g.strokeText(word[i], 0, 0); g.fillStyle = fill; g.fillText(word[i], 0, 0); }
    g.restore();
  }
  g.restore();
}
/** a quick marker hand: thin strokes for a word */
function scrawl(g: G, x: number, y: number, word: string, px: number, col: string, tilt = -0.06): void {
  g.save(); g.translate(x, y); g.rotate(tilt); g.transform(1, 0, -0.22, 1, 0, 0); g.strokeStyle = col; g.lineWidth = Math.max(3, px * 0.09); g.lineJoin = 'round'; g.lineCap = 'round';
  g.font = `400 ${px}px "Barlow Condensed", "Arial Narrow", sans-serif`; g.strokeText(word, 0, 0); g.restore();
}
function blockwork(g: G, r: R, rnd: () => number, base: [number, number, number]): void {
  g.fillStyle = 'rgb(116,112,100)'; g.fillRect(r.x, r.y, r.w, r.h);
  const bh = r.h / 11, bw = r.w / 2.6;
  for (let j = 0; j < 11; j++) for (let i = -1; i < 4; i++) {
    const x = r.x + (i + (j % 2) * 0.5) * bw, k = 0.88 + rnd() * 0.18;
    const xa = Math.max(r.x, x + 2), xb = Math.min(r.x + r.w, x + bw - 2); if (xb <= xa) continue;
    g.fillStyle = `rgb(${base[0] * k | 0},${base[1] * k | 0},${base[2] * k | 0})`; g.fillRect(xa, r.y + j * bh + 2, xb - xa, bh - 3);
  }
  g.fillStyle = grad(g, 0, r.y, 0, r.y + r.h, [[0, 'rgba(20,18,16,0.42)'], [0.12, 'rgba(20,18,16,0)'], [1, 'rgba(20,18,16,0.1)']]); g.fillRect(r.x, r.y, r.w, r.h);
}
/** hand-painted shop letters: red with a yellow edge, each a little off the line */
function handLetters(g: G, cx: number, y: number, word: string, px: number, maxW: number, rnd: () => number): void {
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  const step = Math.min(maxW / word.length, px * 0.62);
  for (const pass of [0, 1, 2]) for (let i = 0; i < word.length; i++) {
    const k = mulberry(i * 77 + word.length * 13);
    g.save(); g.translate(cx + (i - (word.length - 1) / 2) * step, y + (k() - 0.5) * px * 0.07); g.rotate((k() - 0.5) * 0.09);
    g.font = `700 ${px}px "Barlow Condensed", "Arial Narrow", Arial, sans-serif`; g.scale(1.12, 1);
    if (pass === 0) { g.strokeStyle = '#f2c62e'; g.lineWidth = px * 0.2; g.strokeText(word[i], 0, 0); }
    if (pass === 1) { g.strokeStyle = '#8c1f14'; g.lineWidth = px * 0.05; g.strokeText(word[i], 0, 0); }
    if (pass === 2) { g.fillStyle = '#d23a22'; g.fillText(word[i], 0, 0); }
    g.restore();
  }
  void rnd;
}
const rust = (g: G, r: R, rnd: () => number, n: number, a = 0.3): void => { for (let i = 0; i < n; i++) { const x = r.x + rnd() * r.w, y = r.y + rnd() * r.h * 0.7, h = r.h * (0.06 + rnd() * 0.3); g.fillStyle = grad(g, 0, y, 0, y + h, [[0, `rgba(84,40,22,${a})`], [1, 'rgba(84,40,22,0)']]); g.fillRect(x, y, 3 + rnd() * 9, Math.min(h, r.y + r.h - y)); } };

const PAINT: Record<CellId, (g: G, r: R, rnd: () => number) => void> = {
  trioA: (g, r, n) => casement(g, r, n, 'sky', 1, 2), trioB: (g, r, n) => casement(g, r, n, 'sky', 2, 2), trioC: (g, r, n) => casement(g, r, n, 'sky', 0, 2), trioD: (g, r, n) => casement(g, r, n, 'leaf', 3, 2), trioE: (g, r, n) => casement(g, r, n, 'leaf', 0, 2),
  wideA: (g, r, n) => casement(g, r, n, 'sky', 1, 3), wideB: (g, r, n) => casement(g, r, n, 'leaf', 3, 3),
  gridA: (g, r, n) => { casement(g, r, n, 'dark', 2, 3); secGrid(g, r, 11, 10); }, gridB: (g, r, n) => { casement(g, r, n, 'leaf', 1, 3); secGrid(g, r, 11, 10); }, gridC: (g, r, n) => { casement(g, r, n, 'dark', 3, 3); secGrid(g, r, 11, 10); },
  balcA: (g, r, n) => balconyDoor(g, r, n, '#22262a', false), balcB: (g, r, n) => balconyDoor(g, r, n, '#5f9486', true),
  entry(g, r, n) {
    glass(g, r, n, 'dark'); const f = 12;
    g.fillStyle = 'rgba(214,170,92,0.35)'; g.beginPath(); g.ellipse(r.x + r.w * 0.5, r.y + 44, 22, 12, 0, 0, 7); g.fill();
    bar(g, r.x, r.y, r.w, f); bar(g, r.x, r.y, f, r.h); bar(g, r.x + r.w - f, r.y, f, r.h); bar(g, r.x, r.y + 78, r.w, 16); bar(g, r.x, r.y + r.h - 40, r.w, 40);
    bar(g, r.x + r.w * 0.24, r.y + 78, 10, r.h - 78);
    for (let j = 1; j < 4; j++) bar(g, r.x + r.w * 0.24, r.y + 94 + j * 66, r.w * 0.76, 9);
    bar(g, r.x + r.w * 0.6, r.y + 94, 9, r.h - 134);
    g.strokeStyle = '#b9bcbd'; g.lineWidth = 5; g.beginPath(); g.arc(r.x + r.w * 0.33, r.y + 226, 14, 1.8, 4.6); g.stroke();
    g.fillStyle = '#d6d5cc'; g.fillRect(r.x + 18, r.y + 130, 18, 13); g.fillRect(r.x + 18, r.y + 150, 18, 22); g.fillStyle = '#c23b2f'; g.fillRect(r.x + 18, r.y + 178, 18, 6);
  },
  hungA: (g, r, n) => hung(g, r, n, 'sky', 0), hungB: (g, r, n) => hung(g, r, n, 'dark', 1), hungC: (g, r, n) => hung(g, r, n, 'dark', 2), hungD: (g, r, n) => hung(g, r, n, 'sky', 0, 0.42, true), slim: (g, r, n) => hung(g, r, n, 'dark', 0),
  scrollA: (g, r, n) => { hung(g, r, n, 'dark', 1); scrolls(g, r); }, scrollB: (g, r, n) => { hung(g, r, n, 'leaf', 0); scrolls(g, r); },
  loftDoor(g, r, n) { glass(g, r, n, 'dark'); bar(g, r.x, r.y, r.w, 14); bar(g, r.x, r.y, 14, r.h); bar(g, r.x + r.w - 14, r.y, 14, r.h); bar(g, r.x, r.y + 60, r.w, 12); bar(g, r.x, r.y + r.h - 46, r.w, 46); for (let i = 1; i < 5; i++) bar(g, r.x + (r.w * i) / 5, r.y + 72, 4, r.h - 110); },
  glazA: (g, r, n) => { glass(g, r, n, 'sky'); const f = 10; g.globalAlpha = 0.7; curtain(g, { x: r.x + f, y: r.y + f, w: r.w * 0.42, h: r.h - f * 2 }, n, [224, 224, 220]); g.globalAlpha = 1; for (const [x, y, w, h] of [[0, 0, r.w, f], [0, r.h - 44, r.w, 44], [0, 0, f, r.h], [r.w - f, 0, f, r.h]]) bar(g, r.x + x, r.y + y, w, h); },
  glazB: (g, r, n) => { glass(g, r, n, 'dark'); const f = 10; for (const [x, y, w, h] of [[0, 0, r.w, f], [0, r.h - 44, r.w, 44], [0, 0, f, r.h], [r.w - f, 0, f, r.h]]) bar(g, r.x + x, r.y + y, w, h); },
  slider: (g, r, n) => { glass(g, r, n, 'sky'); const f = 11; g.globalAlpha = 0.6; curtain(g, { x: r.x + r.w * 0.55, y: r.y + f, w: r.w * 0.4, h: r.h - f * 2 }, n, [214, 214, 208]); g.globalAlpha = 1; for (const [x, y, w, h] of [[0, 0, r.w, f], [0, r.h - f, r.w, f], [0, 0, f, r.h], [r.w - f, 0, f, r.h], [r.w / 2 - f, 0, f * 2, r.h]]) bar(g, r.x + x, r.y + y, w, h); },
  louvre: (g, r) => { g.fillStyle = '#26272a'; g.fillRect(r.x, r.y, r.w, r.h); for (let y = 5; y < r.h - 3; y += 7) { g.fillStyle = '#4b4d50'; g.fillRect(r.x + 5, r.y + y, r.w - 10, 2.4); } },
  resA: (g, r, n) => paired(g, r, n, 'sky', 0), resB: (g, r, n) => paired(g, r, n, 'dark', 1), resC: (g, r, n) => paired(g, r, n, 'leaf', 2),
  resDoor(g, r, n) { glass(g, r, n, 'dark'); const f = 12; g.fillStyle = 'rgba(232,206,150,0.2)'; g.fillRect(r.x, r.y + 30, r.w, 60); for (const x of [0, 0.25, 0.5, 0.75]) bar(g, r.x + r.w * x, r.y, f, r.h); bar(g, r.x + r.w - f, r.y, f, r.h); bar(g, r.x, r.y, r.w, f); bar(g, r.x, r.y + 92, r.w, f); bar(g, r.x, r.y + r.h - 34, r.w, 34); g.fillStyle = '#c9ccce'; for (const x of [0.46, 0.55]) g.fillRect(r.x + r.w * x, r.y + 190, 5, 70); },
  block: (g, r, n) => { blockwork(g, r, n, [186, 178, 154]); scrawl(g, r.x + 26, r.y + r.h * 0.5, 'ZORP', 56, 'rgba(60,60,64,0.65)'); scrawl(g, r.x + 40, r.y + r.h * 0.72, 'OOF', 50, 'rgba(66,92,150,0.6)', 0.05); },
  blockMesh: (g, r, n) => { blockwork(g, r, n, [172, 164, 138]); g.strokeStyle = 'rgba(34,33,30,0.55)'; g.lineWidth = 1.8; g.save(); g.beginPath(); g.rect(r.x, r.y, r.w, r.h); g.clip(); g.beginPath(); for (let i = -r.h; i < r.w; i += 13) { g.moveTo(r.x + i, r.y); g.lineTo(r.x + i + r.h, r.y + r.h); g.moveTo(r.x + i + r.h, r.y); g.lineTo(r.x + i, r.y + r.h); } g.stroke(); g.restore(); g.strokeStyle = '#24221f'; g.lineWidth = 12; g.strokeRect(r.x + 6, r.y + 6, r.w - 12, r.h - 12); },
  ironDoor: (g, r, n) => { g.fillStyle = '#37302b'; g.fillRect(r.x, r.y, r.w, r.h); rust(g, r, n, 26, 0.55); scrawl(g, r.x + 26, r.y + r.h * 0.42, 'NOOK', 52, 'rgba(226,226,220,0.85)'); scrawl(g, r.x + 22, r.y + r.h * 0.62, 'wuz', 46, 'rgba(226,226,220,0.8)'); g.strokeStyle = '#1b1816'; g.lineWidth = 8; g.strokeRect(r.x + 4, r.y + 4, r.w - 8, r.h - 8); },
  shopWin: (g, r, n) => { glass(g, r, n, 'dark'); g.globalAlpha = 0.5; curtain(g, { x: r.x + 24, y: r.y + 30, w: r.w - 48, h: r.h - 60 }, n, [150, 146, 128]); g.globalAlpha = 1; g.strokeStyle = 'rgba(30,30,28,0.9)'; g.lineWidth = 4; g.beginPath(); for (let i = 1; i < 7; i++) { g.moveTo(r.x + (r.w * i) / 7, r.y); g.lineTo(r.x + (r.w * i) / 7, r.y + r.h); } g.stroke(); for (const [x, y, w, h] of [[0, 0, r.w, 20], [0, r.h - 22, r.w, 22], [0, 0, 18, r.h], [r.w - 18, 0, 18, r.h], [r.w / 2 - 9, 0, 18, r.h]]) { g.fillStyle = '#d9a52c'; g.fillRect(r.x + x, r.y + y, w, h); g.fillStyle = 'rgba(120,60,20,0.35)'; g.fillRect(r.x + x, r.y + y + h - 4, w, 4); } },
  redDoor: (g, r, n) => { g.fillStyle = '#8f2a20'; g.fillRect(r.x, r.y, r.w, r.h); rust(g, r, n, 8, 0.3); g.strokeStyle = '#5c1812'; g.lineWidth = 7; g.strokeRect(r.x + 4, r.y + 4, r.w - 8, r.h - 8); g.strokeRect(r.x + 24, r.y + 30, r.w - 48, r.h * 0.36); g.strokeRect(r.x + 24, r.y + r.h * 0.52, r.w - 48, r.h * 0.38); g.fillStyle = '#c9b98c'; g.fillRect(r.x + r.w - 28, r.y + r.h * 0.5, 12, 12); },
  shutter: (g, r, n) => { for (let y = 0; y < r.h; y += 11) { g.fillStyle = grad(g, 0, r.y + y, 0, r.y + y + 11, [[0, '#a5aaa6'], [0.6, '#7f8582'], [1, '#4f5452']]); g.fillRect(r.x, r.y + y, r.w, Math.min(11, r.h - y)); } rust(g, r, n, 10, 0.25); },
  dockDoor(g, r, n) {
    g.fillStyle = '#0d0c0c'; g.fillRect(r.x, r.y, r.w, r.h);
    g.fillStyle = 'rgba(210,216,220,0.16)'; for (let i = 0; i < 5; i++) g.fillRect(r.x + r.w * 0.68 + i * 22, r.y + 60 + i * 30, 26, 4);
    const w = r.w * 0.66; g.fillStyle = '#8a3b28'; g.fillRect(r.x, r.y, w, r.h); rust(g, { ...r, w }, n, 26, 0.42);
    g.strokeStyle = 'rgba(44,18,12,0.8)'; g.lineWidth = 4; g.strokeRect(r.x + 4, r.y + 4, w - 8, r.h - 8); g.beginPath(); g.moveTo(r.x + w / 2, r.y); g.lineTo(r.x + w / 2, r.y + r.h); g.stroke();
    g.fillStyle = 'rgba(30,12,8,0.24)'; g.fillRect(r.x, r.y + r.h * 0.72, w, r.h * 0.28); g.fillStyle = '#2b2420'; g.fillRect(r.x + w * 0.8, r.y + r.h * 0.47, 30, 16);
  },
  interior(g, r, n) {
    g.fillStyle = '#191513'; g.fillRect(r.x, r.y, r.w, r.h);
    for (let j = 0; j < 5; j++) { const y = r.y + 40 + j * 76; g.fillStyle = '#3a2f26'; g.fillRect(r.x + 10, y + 58, r.w - 20, 7); for (let i = 0; i < 16; i++) { const h = 14 + n() * 42, w = 9 + n() * 18; g.fillStyle = ['#5b4a3a', '#6e6a62', '#3f4a50', '#7a3a28', '#7f7443', '#2f3a34'][(n() * 6) | 0]; g.fillRect(r.x + 14 + i * 26, y + 58 - h, w, h); } }
    for (let i = 0; i < 12; i++) { g.strokeStyle = ['#6a6d6e', '#8a5a34', '#4b4f52'][i % 3]; g.lineWidth = 7; g.beginPath(); g.moveTo(r.x + 280 + i * 11, r.y + r.h); g.lineTo(r.x + 262 + i * 13, r.y + 70 + n() * 60); g.stroke(); }
    g.fillStyle = 'rgba(255,224,160,0.75)'; g.fillRect(r.x + 120, r.y + 10, 130, 7);
    g.fillStyle = grad(g, 0, r.y, 0, r.y + r.h, [[0, 'rgba(8,7,6,0.35)'], [1, 'rgba(8,7,6,0.1)']]); g.fillRect(r.x, r.y, r.w, r.h);
  },
  shopSign(g, r, n) {
    // an older silver piece by nobody in particular, with the shop's own lettering painted over it
    bubble(g, { x: r.x + 6, y: r.y + 10, w: r.w - 12, h: r.h - 20 }, 'BLORB', '#a9a5a2', '#26201f', -0.03);
    g.globalCompositeOperation = 'source-atop'; for (let i = 0; i < 70; i++) { g.strokeStyle = `rgba(${n() > 0.5 ? '232,228,224' : '110,84,78'},0.3)`; g.lineWidth = 3 + n() * 4; const x = r.x + n() * r.w, y = r.y + n() * r.h; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 40 + n() * 60, y - 30 - n() * 40); g.stroke(); } g.globalCompositeOperation = 'source-over';
    handLetters(g, r.x + r.w * 0.46, r.y + r.h * 0.34, 'PRETZEL', 158, r.w * 0.78, n); handLetters(g, r.x + r.w * 0.46, r.y + r.h * 0.7, 'PIPE SHOP', 142, r.w * 0.8, n);
  },
  board(g, r, n) {
    g.fillStyle = '#b9b49e'; g.fillRect(r.x, r.y, r.w, r.h); rust(g, r, n, 18, 0.22); g.strokeStyle = '#57503f'; g.lineWidth = 9; g.strokeRect(r.x + 5, r.y + 5, r.w - 10, r.h - 10);
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = 'rgba(40,40,38,0.84)'; g.font = '400 50px "Anton", Impact, sans-serif'; g.fillText('CLOGG', r.x + r.w / 2, r.y + 62, r.w - 40); g.fillText('& SONS', r.x + r.w / 2, r.y + 116, r.w - 40);
    // a bent pipe fitting, half flaked away
    g.strokeStyle = 'rgba(52,66,58,0.75)'; g.lineWidth = 34; g.beginPath(); g.moveTo(r.x + 56, r.y + 318); g.lineTo(r.x + 56, r.y + 236); g.quadraticCurveTo(r.x + 56, r.y + 186, r.x + 108, r.y + 186); g.lineTo(r.x + 152, r.y + 186); g.stroke();
    g.fillStyle = '#b9b49e'; for (let i = 0; i < 46; i++) g.fillRect(r.x + 28 + n() * 140, r.y + 160 + n() * 160, 4 + n() * 14, 3 + n() * 10);
    g.fillStyle = 'rgba(40,40,38,0.8)'; g.font = '700 32px "Barlow Condensed", sans-serif'; g.fillText('WHOLESALE', r.x + r.w / 2, r.y + 358, r.w - 36);
  },
  faded(g, r, n) {
    g.fillStyle = '#3a3018'; g.fillRect(r.x, r.y, r.w, r.h); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#a88a3c'; g.font = '400 50px "Anton", Impact, sans-serif'; g.fillText('ELBOW & TEE', r.x + r.w / 2, r.y + 38, r.w - 30); g.fillText('SUPPLY CO.', r.x + r.w / 2, r.y + 94, r.w - 80);
    for (let i = 0; i < 120; i++) { g.fillStyle = ['#3a3018', '#5d4d24', '#8a7a48', '#2a2416'][(n() * 4) | 0]; g.globalAlpha = 0.6; g.fillRect(r.x + n() * r.w * 0.96, r.y + n() * r.h * 0.94, 4 + n() * 18, 2 + n() * 8); } g.globalAlpha = 1; scrawl(g, r.x + 30, r.y + 90, 'MEEP', 60, 'rgba(232,232,226,0.9)');
  },
  tagA: (g, r) => bubble(g, r, 'NOODL', '#23262c', '#e8e8e4', -0.05), tagB: (g, r) => bubble(g, r, 'GLUBZ', '#e2e1dd', '#4a505a', 0.12),
  tagC: (g, r) => { scrawl(g, r.x + 16, r.y + 80, 'no sleep', 74, '#dcdbd6'); scrawl(g, r.x + 24, r.y + 160, 'til LUNCH', 70, '#dcdbd6'); }, tagD: (g, r) => bubble(g, r, 'SPUDZ', '#d3d0cc', '#6a625e', 0.02),
  tagE: (g, r) => { g.strokeStyle = '#e6e4df'; g.lineWidth = 7; g.lineCap = 'round'; for (const s of [0, 1]) { g.beginPath(); g.arc(r.x + 66 + s * 84, r.y + 74, 30, 0, 7); g.stroke(); } g.beginPath(); g.moveTo(r.x + 24, r.y + 130); for (let i = 0; i <= 7; i++) g.lineTo(r.x + 24 + i * 24, r.y + (i % 2 ? 176 : 130)); g.stroke(); },
  gate(g, r, n) { g.fillStyle = '#8b3a27'; g.fillRect(r.x, r.y, r.w, r.h); rust(g, r, n, 26, 0.4); g.strokeStyle = 'rgba(52,20,12,0.8)'; g.lineWidth = 7; g.strokeRect(r.x + 4, r.y + 4, r.w - 8, r.h - 8); g.beginPath(); g.moveTo(r.x + r.w / 2, r.y); g.lineTo(r.x + r.w / 2, r.y + r.h); g.stroke(); scrawl(g, r.x + 24, r.y + 96, 'FIZZ', 82, '#e6e4df'); scrawl(g, r.x + 60, r.y + 190, 'dumplin', 62, 'rgba(70,70,190,0.8)'); scrawl(g, r.x + 40, r.y + 290, 'HONK', 74, 'rgba(30,26,26,0.7)'); },
  wire(g, r) { // razor wire: overlapping loops with barbs, kept thick so it survives the mipmaps
    g.strokeStyle = '#8d9298'; g.lineWidth = 3.4; const R0 = 42; g.save(); g.beginPath(); g.rect(r.x, r.y, r.w, r.h); g.clip();
    for (let i = -1; i < 13; i++) { const cx = r.x + i * (r.w / 12), cy = r.y + r.h / 2; g.beginPath(); g.ellipse(cx, cy, R0, R0, 0, 0, 7); g.stroke(); for (let a = 0; a < 12; a++) { const t = (a / 12) * 6.283; g.beginPath(); g.moveTo(cx + Math.cos(t) * (R0 - 5), cy + Math.sin(t) * (R0 - 5)); g.lineTo(cx + Math.cos(t + 0.1) * (R0 + 5), cy + Math.sin(t + 0.1) * (R0 + 5)); g.stroke(); } }
    g.restore();
  },
  stain(g, r, n) { g.fillStyle = '#b3aea1'; g.fillRect(r.x, r.y, r.w, r.h); for (let i = 0; i < 60; i++) { const x = r.x + n() * r.w, h = r.h * (0.2 + n() * 0.8); g.fillStyle = grad(g, 0, r.y, 0, r.y + h, [[0, `rgba(58,56,46,${0.2 + n() * 0.4})`], [1, 'rgba(58,56,46,0)']]); g.fillRect(x, r.y, 4 + n() * 18, h); } },
  lamp(g, r) { g.fillStyle = '#e9d9ae'; g.fillRect(r.x, r.y, r.w, r.h); g.fillStyle = '#fff6da'; g.fillRect(r.x + 18, r.y + 12, 20, 34); },
  bell(g, r) { const cx = r.x + r.w / 2, cy = r.y + r.h / 2; g.fillStyle = '#7d4a30'; g.beginPath(); g.arc(cx, cy, 27, 0, 7); g.fill(); g.fillStyle = '#d9d6ca'; g.beginPath(); g.arc(cx, cy, 19, 0, 7); g.fill(); g.fillStyle = '#4c463c'; g.beginPath(); g.arc(cx, cy, 5, 0, 7); g.fill(); },
  notice(g, r, n) { g.fillStyle = '#e4e0d4'; g.fillRect(r.x, r.y, r.w, r.h); g.fillStyle = '#b83a2c'; g.fillRect(r.x + 6, r.y + 6, r.w - 12, 12); g.fillStyle = '#6a665e'; for (let j = 0; j < 4; j++) g.fillRect(r.x + 8, r.y + 26 + j * 8, (r.w - 16) * (0.5 + n() * 0.5), 3); },
};
function balconyDoor(g: G, r: R, n: () => number, leaf: string, open: boolean): void {
  glass(g, r, n, 'dark'); const f = 13, ty = r.y + r.h * 0.19;
  bar(g, r.x, ty - 8, r.w, 26); bar(g, r.x + r.w * 0.36, ty, f, r.h - (ty - r.y));
  // the door leaf at the right: glazed, a little ajar in one variant
  g.fillStyle = leaf; g.fillRect(r.x + r.w * 0.42, ty + 18, r.w * 0.54, r.y + r.h - ty - 18); const L = { x: r.x + r.w * 0.5, y: ty + 40, w: r.w * 0.38, h: r.h * 0.52 }; glass(g, L, n, open ? 'leaf' : 'dark');
  g.globalAlpha = 0.5; curtain(g, { ...L, w: L.w * (open ? 0.4 : 1) }, n, [212, 208, 196]); g.globalAlpha = 1;
  for (const [x, y, w, h] of [[0, 0, r.w, f], [0, 0, f, r.h], [r.w - f, 0, f, r.h], [0, r.h - f, r.w, f]]) bar(g, r.x + x, r.y + y, w, h);
}
/** two sashes side by side in one opening (the residence) */
function paired(g: G, r: R, n: () => number, look: 'sky' | 'leaf' | 'dark', cloth: number): void {
  const h = r.w / 2; hung(g, { ...r, w: h }, n, look, 0, cloth ? 0.3 + n() * 0.3 : 0); hung(g, { ...r, x: r.x + h, w: h }, n, look, 0, cloth === 1 ? 0.5 : 0);
}

/** rooms that are lit at night (warm panes in the emissive sheet), and how strongly */
const LIT: Partial<Record<CellId, [string, number]>> = {
  trioA: ['#e8b468', 0.9], trioD: ['#d99a52', 0.85], wideA: ['#e8bd78', 0.8], gridB: ['#e3ac60', 0.8], balcB: ['#e0a558', 0.8], entry: ['#f0d08c', 0.95], hungB: ['#e2a860', 0.85], hungD: ['#d98f44', 0.8], glazA: ['#ecca90', 0.8],
  lamp: ['#ffe0a0', 1], resB: ['#ead0a0', 0.8], resDoor: ['#f2e2bc', 1], interior: ['#8a6a3c', 0.7], loftDoor: ['#e8c078', 0.7], scrollA: ['#d9a052', 0.6],
};

/** cells with a transparent ground */
const SEE_THROUGH = /^(tag|wire|shopSign|bell)/;

export interface KoscMats { stucco: THREE.MeshStandardMaterial; atlas: THREE.MeshStandardMaterial }
const cache = new WeakMap<object, KoscMats>();

function paintAtlas(cv: HTMLCanvasElement, size: number): void {
  const g = cv.getContext('2d'); if (!g) return;
  g.setTransform(size / ATLAS, 0, 0, size / ATLAS, 0, 0); g.clearRect(0, 0, ATLAS, ATLAS);
  let i = 0;
  // the gutters round the opaque cells are opaque too, or the mipmaps would thin their edges through the alpha test
  g.fillStyle = FRAME;
  for (const id of Object.keys(PAINT) as CellId[]) if (!SEE_THROUGH.test(id)) { const r = RECTS[id]; g.fillRect(r.x - GUT, r.y - GUT, r.w + GUT * 2, r.h + GUT * 2); }
  for (const id of Object.keys(PAINT) as CellId[]) { g.save(); const r = RECTS[id]; g.beginPath(); g.rect(r.x - 1, r.y - 1, r.w + 2, r.h + 2); g.clip(); PAINT[id](g, r, mulberry(1000 + i++ * 97)); g.restore(); }
}
function paintGlow(cv: HTMLCanvasElement, size: number): void {
  const g = cv.getContext('2d'); if (!g) return;
  g.setTransform(size / ATLAS, 0, 0, size / ATLAS, 0, 0); g.fillStyle = '#000'; g.fillRect(0, 0, ATLAS, ATLAS);
  for (const id of Object.keys(LIT) as CellId[]) {
    const r = RECTS[id], [c, k] = LIT[id]!; g.save(); g.beginPath(); g.rect(r.x, r.y, r.w, r.h); g.clip(); g.globalAlpha = k; g.fillStyle = c; g.fillRect(r.x, r.y, r.w, r.h); g.globalAlpha = 1;
    g.fillStyle = grad(g, 0, r.y, 0, r.y + r.h, [[0, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,0.5)']]); g.fillRect(r.x, r.y, r.w, r.h);
    // frames stay dark: the same bars as the picture
    g.fillStyle = '#000'; const f = Math.max(9, r.w * 0.055); g.fillRect(r.x, r.y, r.w, f); g.fillRect(r.x, r.y + r.h - f, r.w, f); g.fillRect(r.x, r.y, f, r.h); g.fillRect(r.x + r.w - f, r.y, f, r.h);
    if (/^(trio|wide|grid)/.test(id)) { const n = id.startsWith('trio') ? 2 : 3; g.fillRect(r.x, r.y + r.h * 0.31 - f / 2, r.w, f); for (let i = 1; i < n; i++) g.fillRect(r.x + (r.w * i) / n - f * 0.7, r.y + r.h * 0.31, f * 1.4, r.h); } else if (/^(hung|scroll)/.test(id)) g.fillRect(r.x, r.y + r.h / 2 - f / 2, r.w, f);
    if (id.startsWith('scroll')) scrolls(g, r);
    // glazed doors: only the panes glow
    const b = (x: number, y: number, w: number, h: number): void => g.fillRect(r.x + x, r.y + y, w, h);
    if (id === 'entry') { b(0, 78, r.w, 16); b(0, r.h - 60, r.w, 60); b(r.w * 0.24, 78, 14, r.h); b(r.w * 0.6, 94, 12, r.h); for (let j = 1; j < 4; j++) b(r.w * 0.24, 94 + j * 66, r.w, 12); g.fillStyle = 'rgba(0,0,0,0.72)'; b(0, 94, r.w, r.h); }
    if (id === 'loftDoor') { b(0, 58, r.w, 18); b(0, r.h - 60, r.w, 60); g.fillStyle = 'rgba(0,0,0,0.75)'; b(0, 76, r.w, r.h); }
    if (id === 'resDoor') { for (const x of [0.25, 0.5, 0.75]) b(r.w * x, 0, 14, r.h); b(0, 90, r.w, 16); b(0, r.h - 44, r.w, 44); g.fillStyle = 'rgba(0,0,0,0.45)'; b(0, 106, r.w, r.h); }
    g.restore();
  }
}
function paintStucco(cv: HTMLCanvasElement, size: number): void {
  const g = cv.getContext('2d'); if (!g) return; const n = mulberry(4242);
  g.fillStyle = '#f1f1ef'; g.fillRect(0, 0, size, size);
  const wrap = (x: number, y: number, rx: number, ry: number, c: string): void => { g.fillStyle = c; for (const dx of [-size, 0, size]) for (const dy of [-size, 0, size]) { g.beginPath(); g.ellipse(x + dx, y + dy, rx, ry, 0, 0, 7); g.fill(); } };
  for (let i = 0; i < 90; i++) wrap(n() * size, n() * size, size * (0.02 + n() * 0.09), size * (0.02 + n() * 0.07), n() > 0.5 ? 'rgba(255,255,255,0.06)' : 'rgba(120,122,118,0.05)');
  for (let i = 0; i < 14; i++) { const x = n() * size, w = size * (0.004 + n() * 0.016), a = 0.015 + n() * 0.025; g.fillStyle = `rgba(92,94,88,${a})`; g.fillRect(x, 0, w, size); } // rain runs (full height, so the tile wraps)
  const im = g.getImageData(0, 0, size, size), d = im.data; for (let i = 0; i < d.length; i += 4) { const k = (n() - 0.5) * 13; d[i] += k; d[i + 1] += k; d[i + 2] += k; } g.putImageData(im, 0, 0);
}

/** the two shared materials of this block, one pair per material library */
export function koscMats(lib: IMaterialLibrary): KoscMats {
  let m = cache.get(lib); if (m) return m;
  const stucco = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, metalness: 0 }); stucco.name = 'lm:kosc:stucco';
  const atlas = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, metalness: 0, alphaTest: 0.4 }); atlas.name = 'lm:kosc:atlas';
  m = { stucco, atlas }; cache.set(lib, m);
  if (typeof document === 'undefined') return m;
  const tier = textureTier(), size = tier === 'phone' ? 1024 : 2048, S = tier === 'phone' ? 256 : 512;
  const mk = (s: number): HTMLCanvasElement => { const c = document.createElement('canvas'); c.width = c.height = s; return c; };
  const sc = mk(S); paintStucco(sc, S); const st = new THREE.CanvasTexture(sc); st.colorSpace = THREE.SRGBColorSpace; st.wrapS = st.wrapT = THREE.RepeatWrapping; st.anisotropy = 4; stucco.map = st; releaseCanvasAfterUpload(st, true);
  const ac = mk(size); paintAtlas(ac, size); const at = new THREE.CanvasTexture(ac); at.colorSpace = THREE.SRGBColorSpace; at.anisotropy = 8; atlas.map = at;
  const gc = mk(1024); paintGlow(gc, 1024); const gt = new THREE.CanvasTexture(gc); gt.colorSpace = THREE.SRGBColorSpace; atlas.emissiveMap = gt; atlas.emissive.setHex(0xffffff); releaseCanvasAfterUpload(gt, true);
  // the lit rooms follow the library's own windows (setNight): no second switch to forget
  const win = lib.get('window', 0) as THREE.MeshStandardMaterial;
  Object.defineProperty(atlas, 'emissiveIntensity', { configurable: true, get: () => win.emissiveIntensity ?? 0, set: () => undefined });
  // the lettering needs the page's fonts: repaint once they are there, then let the canvas go
  const free = (): void => { releaseCanvasAfterUpload(at, true); at.needsUpdate = true; };
  const fonts = (document as Document & { fonts?: FontFaceSet }).fonts;
  if (fonts && typeof fonts.load === 'function') void Promise.all([fonts.load('84px "Anton"'), fonts.load('700 50px "Barlow Condensed"')]).then(() => { paintAtlas(ac, size); free(); }).catch(free); else free();
  return m;
}
