/**
 * DEKALB2: the fittings of the DeKalb and Throop fronts (front.ts hands these kinds here) and their one painted canvas: sign bands,
 * the corner market's printed window sheets and a design studio's monogram. Everything on the canvas is drawn here: the products
 * are invented shapes with no brand on them. Same frame as front.ts: `a` along the wall from the viewer's left, `y` up, `off` out.
 */
import * as THREE from 'three';
import type { IMaterialLibrary } from '@/world/types';
import type { Ctx, FitKind, Fitting } from './front';
import { DEKALB2_SIGNS } from './dekalbSigns';
import { paintToday, TODAY_AH, TODAY_CELLS } from './dekalbTodayArt';
import { paintShopSign } from '@/textures/painters/signKinds';
import { loadSignFonts } from '@/textures/painters/signFonts';

export const dekalbKinds: ReadonlySet<FitKind> = new Set<FitKind>(['boxBalcony', 'paneBand', 'irongate', 'roundpost', 'potTree', 'art', 'bamboo', 'blade', 'shelf', 'penthouse', 'deck', 'wedge', 'drape', 'plants', 'fringe', 'bottles', 'throwup', 'glazed', 'flowers', 'bench', 'loggia', 'baystack']);

// ------------------------------------------------------------------------------------------------ the canvas
const AW = 1024, AH = TODAY_AH; // DEKALB3's cells are under DEKALB2's own 1152 rows
type Rect = [number, number, number, number];
const PANELS = ['GROCERY', 'SNACKS', 'DRINKS'] as const;
const signKey = (id: string): string => `sign:${id}`;
const rects = new Map<string, Rect>();
{
  let i = 0;
  for (const s of DEKALB2_SIGNS) if (s.id !== 'newnew' && !rects.has(signKey(s.id))) { rects.set(signKey(s.id), [(i % 2) * 512, Math.floor(i / 2) * 80, 512, 80]); i++; }
  PANELS.forEach((_, p) => rects.set(`panel${p}`, [p * 256, 560, 256, 456]));
  rects.set('mono', [768, 560, 256, 456]);
  rects.set('wash', [520, 320, 180, 236]);
  rects.set('services', [712, 320, 300, 200]);
  // DEKALB4: the plank fascia, the pictures behind the long building's shop glass, the bulb of a goose-neck lamp
  rects.set(signKey('newnew'), [0, 1024, 1024, 128]);
  rects.set('diner', [0, 408, 164, 148]);
  rects.set('wines', [168, 408, 164, 148]);
  rects.set('taqueria', [336, 408, 164, 148]);
  rects.set('bulb', [504, 408, 12, 12]);
  for (const [k, r] of TODAY_CELLS) rects.set(k, r);
}
export const dekalb2Cells = (): ReadonlyMap<string, Rect> => rects;
const uvOf = (key: string): [number, number, number, number] => {
  const [x, y, w, h] = rects.get(key)!;
  return [(x + 1) / AW, 1 - (y + h - 1) / AH, (x + w - 1) / AW, 1 - (y + 1) / AH];
};

const ANTON = '"Anton", Impact, "Arial Narrow", sans-serif';
function fit(g: CanvasRenderingContext2D, text: string, maxW: number, maxPx: number): void {
  let px = maxPx; g.font = `400 ${px}px ${ANTON}`;
  while (px > 8 && g.measureText(text).width > maxW) g.font = `400 ${--px}px ${ANTON}`;
}

/** one printed window sheet: sunset, a purple skyline, one fat word, slanted bands full of goods, a frame of bulbs in pairs */
function panel(g: CanvasRenderingContext2D, [x, y, w, h]: Rect, word: string, p: number): void {
  let seed = 131 + p * 977;
  const rnd = (): number => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const sky = g.createLinearGradient(0, y, 0, y + h * 0.3);
  sky.addColorStop(0, '#12808a'); sky.addColorStop(1, '#ef8a2c');
  g.fillStyle = sky; g.fillRect(x, y, w, h * 0.3);
  g.fillStyle = '#3d1c63';
  for (let a = 8; a < w - 8;) { const bw = 14 + rnd() * 22, bh = 20 + rnd() * 56; g.fillRect(x + a, y + h * 0.3 - bh, Math.min(bw, w - 8 - a), bh); a += bw + 2; }
  g.fillStyle = '#1c0f33'; g.fillRect(x, y + h * 0.3, w, h * 0.13);
  g.textAlign = 'center'; g.textBaseline = 'middle'; fit(g, word, w - 30, 58);
  g.lineWidth = 8; g.strokeStyle = '#7a2416'; g.strokeText(word, x + w / 2, y + h * 0.366); g.fillStyle = '#ffd23c'; g.fillText(word, x + w / 2, y + h * 0.366);
  g.save(); g.beginPath(); g.rect(x, y + h * 0.43, w, h * 0.57); g.clip();
  g.fillStyle = '#141014'; g.fillRect(x, y + h * 0.43, w, h * 0.57);
  for (let row = 0; row < 5; row++) {
    const base = y + h * 0.43 + 30 + row * 56;
    g.fillStyle = row % 2 ? '#e2a81e' : '#57247c';
    g.beginPath(); g.moveTo(x, base - 22); g.lineTo(x + w, base - 46); g.lineTo(x + w, base + 14); g.lineTo(x, base + 38); g.closePath(); g.fill();
    for (let i = 0; i < 9; i++) {
      const cx = x + 14 + i * 27 + rnd() * 6, cy = base - 2 - (i / 9) * 22, kind = (i + row + p) % 3;
      const col = ['#d8452f', '#2f7fc1', '#3f9a4c', '#e9e2d0', '#e0782a', '#8a2f6b'][Math.floor(rnd() * 6)];
      g.fillStyle = col;
      if (kind === 0) { g.fillRect(cx - 9, cy - 16, 18, 34); g.fillStyle = '#cfd3d6'; g.fillRect(cx - 9, cy - 20, 18, 5); }
      else if (kind === 1) { g.fillRect(cx - 7, cy - 10, 14, 30); g.fillRect(cx - 3, cy - 24, 6, 16); }
      else { g.beginPath(); g.moveTo(cx - 11, cy - 18); g.lineTo(cx + 11, cy - 15); g.lineTo(cx + 13, cy + 18); g.lineTo(cx - 13, cy + 15); g.closePath(); g.fill(); }
      g.fillStyle = 'rgba(255,255,255,0.65)'; g.fillRect(cx - 6, cy - 2, 12, 6);
    }
  }
  g.restore();
  g.fillStyle = '#17120e'; g.fillRect(x, y, w, 9); g.fillRect(x, y + h - 9, w, 9); g.fillRect(x, y, 9, h); g.fillRect(x + w - 9, y, 9, h);
  g.fillStyle = '#fff0c4';
  for (let a = 8; a < w - 8; a += 18) for (const by of [4, h - 5]) { g.beginPath(); g.arc(x + a, y + by, 3, 0, 7); g.arc(x + a + 7, y + by, 3, 0, 7); g.fill(); }
  for (let b = 16; b < h - 16; b += 18) for (const bx of [4, w - 5]) { g.beginPath(); g.arc(x + bx, y + b, 3, 0, 7); g.arc(x + bx, y + b + 7, 3, 0, 7); g.fill(); }
}

/** DEKALB4: three rooms seen from the walk: a restaurant under lamps, a wine shop's shelves, a taco counter; and a lamp bulb */
function windows(g: CanvasRenderingContext2D): void {
  const room = (key: string, wall: string, floor: string): Rect => {
    const r = rects.get(key)!, [x, y, w, h] = r;
    g.fillStyle = wall; g.fillRect(x, y, w, h); g.fillStyle = floor; g.fillRect(x, y + h * 0.72, w, h * 0.28);
    return r;
  };
  const dot = (cx: number, cy: number, rad: number, c: string): void => { g.fillStyle = c; g.beginPath(); g.arc(cx, cy, rad, 0, 7); g.fill(); };
  const box = (c: string, x: number, y: number, w: number, h: number): void => { g.fillStyle = c; g.fillRect(x, y, w, h); };
  {
    const [x, y, w] = room('diner', '#3b2a22', '#241a16');
    box('#57402f', x + 8, y + 40, w - 16, 46); // the back wall's pictures
    for (let i = 0; i < 5; i++) box(['#b98a4a', '#7a8c6a', '#a4553f'][i % 3], x + 16 + i * 29, y + 48, 17, 22);
    for (let i = 0; i < 3; i++) { const cx = x + 30 + i * 52; box('#1b1311', cx - 1, y, 2, 22); dot(cx, y + 26, 16, 'rgba(255,205,120,0.28)'); dot(cx, y + 26, 7, '#ffd58a'); }
    for (let i = 0; i < 2; i++) { // tables with a candle and two chair backs each
      const cx = x + 45 + i * 76;
      box('#1a1210', cx - 33, y + 94, 9, 34); box('#1a1210', cx + 24, y + 94, 9, 34);
      box('#c9b79a', cx - 24, y + 102, 48, 7); box('#2a1d17', cx - 3, y + 109, 6, 26); dot(cx, y + 97, 3, '#fff0c0'); box('#8d2f2a', cx + 8, y + 93, 4, 9);
    }
  }
  {
    const [x, y, w, h] = room('wines', '#2b221c', '#1a1512');
    for (let row = 0; row < 3; row++) {
      const base = y + 42 + row * 36;
      box('#7a5a3a', x + 6, base, w - 12, 4);
      for (let i = 0; i < 14; i++) { const bx = x + 11 + i * 10.4; box(['#3f6b45', '#7a2b32', '#c9b46a', '#2f4a63', '#8a5a2a'][(i * 3 + row) % 5], bx, base - 20, 7, 20); box('#141210', bx + 2, base - 26, 3, 6); box('#e8e2d0', bx, base - 13, 7, 6); }
    }
    box('#57402a', x + 10, y + h - 30, w - 20, 24); box('#e9c979', x + 10, y + h - 30, w - 20, 3); dot(x + w - 30, y + h - 38, 7, '#ffd58a');
  }
  {
    const [x, y, w, h] = room('taqueria', '#d9cfb8', '#4a3a30');
    box('#1d2a20', x + 14, y + 12, w - 28, 40); // the menu board
    for (let i = 0; i < 9; i++) box(i % 3 === 0 ? '#e9c979' : '#cfd3c8', x + 22 + (i % 3) * 42, y + 20 + Math.floor(i / 3) * 10, 30, 3);
    for (let i = 0; i < 6; i++) box(i % 2 ? '#b3261a' : '#1f6b45', x + i * (w / 6), y + 60, w / 6, 9);
    box('#8d9498', x + 8, y + 88, w - 16, 10); box('#b3261a', x + 8, y + 98, w - 16, h - 104);
    for (let i = 0; i < 6; i++) dot(x + 24 + i * 23, y + 84, 6, ['#d9a13a', '#6f9a44', '#b33a2a'][i % 3]);
    for (const cx of [x + 30, x + w - 30]) { dot(cx, y + 116, 9, '#2a1d17'); box('#2a1d17', cx - 2, y + 122, 4, 20); }
  }
  const [bx, by, bw, bh] = rects.get('bulb')!;
  box('#fff0cc', bx - 2, by - 2, bw + 4, bh + 4);
}

function paint(g: CanvasRenderingContext2D): void {
  g.fillStyle = '#1b1c1e'; g.fillRect(0, 0, AW, AH);
  {
    const [x, y, w, h] = rects.get(signKey('newnew'))!;
    g.save(); g.translate(x, y); paintShopSign(g, w, h, 'planks', { name: 'The Fresh New New York Deli', tag: 'Both news are intended', trade: 'deli', pal: 0 }, 86035); g.restore();
  }
  windows(g);
  paintToday(g);
  for (const s of DEKALB2_SIGNS) {
    if (s.id === 'newnew') continue;
    const [x, y, w, h] = rects.get(signKey(s.id))!;
    g.fillStyle = s.bg; g.fillRect(x, y, w, h);
    g.fillStyle = s.fg; g.textAlign = 'center'; g.textBaseline = 'middle'; fit(g, s.name.toUpperCase(), w - 30, 54); g.fillText(s.name.toUpperCase(), x + w / 2, y + h / 2 + 2);
  }
  PANELS.forEach((word, p) => panel(g, rects.get(`panel${p}`)!, word, p));
  { // the laundry's window poster: a green sheet with a row of washing machines
    const [x, y, w, h] = rects.get('wash')!;
    g.fillStyle = '#e8ece4'; g.fillRect(x, y, w, h); g.fillStyle = '#2e7d4f'; g.fillRect(x + 6, y + 6, w - 12, 60);
    g.fillStyle = '#ffffff'; g.textAlign = 'center'; g.textBaseline = 'middle'; fit(g, 'SPIN & FOLD', w - 24, 34); g.fillText('SPIN & FOLD', x + w / 2, y + 36);
    g.fillStyle = '#20563a';
    ['SELF SERVICE', 'DROP OFF', 'WE FOLD', 'OPEN LATE'].forEach((t, i) => { fit(g, t, w - 40, 20); g.fillText(t, x + w / 2, y + 84 + i * 23); });
    for (let i = 0; i < 3; i++) {
      const mx = x + 10 + i * 56;
      g.fillStyle = '#cfd4d6'; g.fillRect(mx, y + 170, 50, 60); g.fillStyle = '#8d959a'; g.fillRect(mx, y + 170, 50, 12);
      g.fillStyle = '#56646c'; g.beginPath(); g.arc(mx + 25, y + 206, 17, 0, 7); g.fill(); g.fillStyle = '#a9cfe0'; g.beginPath(); g.arc(mx + 25, y + 206, 11, 0, 7); g.fill();
    }
  }
  { // the lime board with the list of services
    const [x, y, w, h] = rects.get('services')!;
    g.fillStyle = '#9ccc3c'; g.fillRect(x, y, w, h); g.fillStyle = '#1d5a34'; g.fillRect(x, y, w, 46);
    g.fillStyle = '#ffffff'; g.textAlign = 'center'; fit(g, 'RINSE CYCLE CLUB', w - 30, 36); g.fillText('RINSE CYCLE CLUB', x + w / 2, y + 25);
    g.fillStyle = '#14351f'; g.textAlign = 'left';
    ['WASH & FOLD', 'DRY CLEANING', 'PICK UP & DELIVERY', 'ONE SOCK AMNESTY'].forEach((t, i) => { fit(g, t, w * 0.58, 27); g.fillText(t, x + 14, y + 72 + i * 33); });
    g.fillStyle = '#d5482f'; g.beginPath(); g.arc(x + w - 62, y + 122, 46, 0, 7); g.fill(); g.fillStyle = '#ffffff'; g.textAlign = 'center'; fit(g, '7 DAYS', 76, 30); g.fillText('7 DAYS', x + w - 62, y + 124);
  }
  // the monogram: thin white strokes on dark glass, with the studio's small line under it
  const [x, y, w, h] = rects.get('mono')!;
  g.fillStyle = '#232b30'; g.fillRect(x, y, w, h);
  g.strokeStyle = '#eef1f0'; g.lineWidth = 5; g.beginPath(); g.moveTo(x + 40, y + 300); g.lineTo(x + 100, y + 90); g.lineTo(x + 128, y + 230); g.lineTo(x + 156, y + 90); g.lineTo(x + 216, y + 300); g.stroke();
  g.beginPath(); g.ellipse(x + 128, y + 195, 100, 150, 0, 0, 7); g.lineWidth = 2; g.stroke();
  g.fillStyle = '#eef1f0'; g.textAlign = 'center'; fit(g, 'STEM & VARIATIONS', w - 20, 28); g.fillText('STEM & VARIATIONS', x + w / 2, y + 390);
}

const cache = new WeakMap<object, THREE.Material>();
/** the one material of every DEKALB2 board and window sheet; lights at night with the shared shop glass */
export function dekalb2Material(lib: IMaterialLibrary): THREE.Material {
  let m = cache.get(lib);
  if (m) return m;
  const c = typeof document === 'undefined' ? null : document.createElement('canvas');
  if (c) { c.width = AW; c.height = AH; }
  const g = c?.getContext('2d');
  if (!c || !g) { m = lib.sign('DeKalb and Throop', '#333333', '#ffffff'); cache.set(lib, m); return m; }
  paint(g);
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  const mat = new THREE.MeshStandardMaterial({ map, roughness: 0.6, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 0 });
  mat.name = 'lm:dekalb2-atlas';
  const glass = lib.get('storefrontGlass') as THREE.MeshStandardMaterial;
  mat.onBeforeRender = (): void => { mat.emissiveIntensity = (glass.emissiveIntensity ?? 0) > 0.05 ? 0.75 : 0; };
  const fonts = (document as Document & { fonts?: FontFaceSet }).fonts;
  const done = (): void => { map.onUpdate = () => { map.onUpdate = () => undefined; c.width = 1; c.height = 1; }; };
  if (fonts?.load) void Promise.all([fonts.load('60px "Anton"'), loadSignFonts()]).then(() => { paint(g); map.needsUpdate = true; done(); }).catch(done);
  else done();
  cache.set(lib, mat);
  return mat;
}

// ------------------------------------------------------------------------------------------------ the fittings
const IRON = 0x141517;

export function dekalbFitting(c: Ctx, t: Fitting, i: number): void {
  const { f, detail } = c, k = f.k, a = t.a, y = t.y ?? 0, w = t.w ?? 1, h = t.h ?? 1, a0 = a - w / 2, a1 = a + w / 2, fine = detail > 1;
  const col = t.colour?.startsWith('#') ? Number.parseInt(t.colour.slice(1), 16) : undefined;
  if (k.far && t.kind !== 'boxBalcony' && t.kind !== 'baystack') return;
  /** behind the glass where the openings are cut (medium); on low the pane lies on the wall, so just in front of it */
  const z = (o: number, lift = 0.048): number => (fine || o > 0 ? o : lift);
  switch (t.kind) {
    case 'art': // a painted panel from the canvas, a hand proud of the wall
      k.quad(dekalb2Material(k.lib), f.p(a0, y, z(t.off ?? 0.14, 0.056)), f.p(a1, y, z(t.off ?? 0.14, 0.056)), f.p(a1, y + h, z(t.off ?? 0.14, 0.056)), f.p(a0, y + h, z(t.off ?? 0.14, 0.056)), { hint: f.out, uv: uvOf(t.colour!) });
      return;
    case 'boxBalcony': { // a box slab under level black rails (`h` = heavy rails) or thin upright bars
      const o = t.off ?? 1.0, brown = col ?? 0x4d392c, rail = t.colour2 ? Number.parseInt(t.colour2.slice(1), 16) : IRON, heavy = t.h;
      f.sbox(a0, a1, y - (heavy ? 0.3 : 0.22), y + 0.12, 0, o, brown, detail > 0 ? 'ltrbf' : 'ftb');
      if (detail === 0) return;
      const rt = heavy ?? 0.04;
      for (const q of heavy ? fine ? [0.34, 0.57, 0.8, 1.07] : [0.45, 0.76, 1.07] : [1.06]) { f.bar(a0, y + q, o - 0.04, a1, y + q, o - 0.04, q > 1 ? rt * 1.3 : rt, rail); for (const p of [a0, a1]) f.bar(p, y + q, 0, p, y + q, o - 0.04, rt, rail); }
      const n = heavy ? Math.max(2, Math.round(w / 1.2)) : fine ? Math.max(4, Math.round(w / 0.17)) : Math.max(3, Math.round(w / 0.5));
      for (let j = 0; j <= n; j++) f.bar(a0 + (w * j) / n, y + 0.1, o - 0.04, a0 + (w * j) / n, y + 1.08, o - 0.04, heavy ? rt : 0.025, rail);
      return;
    }
    case 'deck': { // a white steel deck: a thin slab and a rail of pale perforated sheet
      const o = t.off ?? 1.15, white = 0xeeede6, sheet = 0xc4c6c4;
      f.sbox(a0, a1, y - 0.16, y, 0, o, white, detail > 0 ? 'ltrbf' : 'ftb');
      if (detail === 0) return;
      for (const q of [0.14, 1.05]) { f.bar(a0, y + q, o - 0.03, a1, y + q, o - 0.03, 0.06, white); for (const p of [a0, a1]) f.bar(p, y + q, 0, p, y + q, o - 0.03, 0.05, white); }
      if (!fine) { f.st(a0, a1, y + 0.18, y + 0.98, o - 0.04, sheet); return; }
      for (let p = a0 + 0.07; p < a1; p += 0.11) f.st(p, p + 0.05, y + 0.16, y + 1.0, o - 0.04, sheet);
      for (let p = a0; p <= a1 + 0.01; p += w / 5) f.bar(p, y, o - 0.03, p, y + 1.07, o - 0.03, 0.06, white);
      return;
    }
    case 'wedge': // the clipped top corner of a recess: a triangle of the wall's colour
      k.tri(f.M.stucco, f.p(a, y, t.off ?? 0.06), f.p(a - w, y, t.off ?? 0.06), f.p(a, y - h, t.off ?? 0.06), { hint: f.out, color: col });
      return;
    case 'paneBand': { // a long strip of small panes in a metal grid: rooms with curtains, plum sheets between them
      const frame = col ?? 0x4a3f38;
      if (detail === 0) { f.st(a0, a1, y, y + h, 0.02, 0x6d5f5a); return; }
      const n = Math.max(2, Math.round(w / (fine ? 0.74 : 1.48))), pw = w / n, mid = y + h * 0.62;
      for (let j = 0; j < n; j++) {
        const p = a0 + j * pw, q = p + pw, group = Math.floor((j + Math.round(a)) / (fine ? 4 : 2));
        if (group % 3 === 2) { f.st(p, q, y, y + h, 0.02, group % 2 ? 0x6e4a4a : 0x5e4040); continue; } // a plum panel bay
        const seed = (j * 37 + Math.round(a) * 11) % 17;
        f.st(p, q, y, mid, 0.02, [0xd9d3c4, 0x8fa3ad, 0xcfc4b0, 0x47535b, 0xe6e2d6, 0x93a7b4, 0x394148][seed % 7]); // a curtain, a reflection, a dark room
        f.st(p, q, mid, y + h, 0.02, [0x9fb4c2, 0x7d93a2, 0xb9c8d2, 0x536571][seed % 4]); // the sky in the top light
        if (fine && seed % 5 === 0) f.st(p, p + pw * 0.4, y, mid, 0.024, 0xeeeadd);
      }
      for (let j = 0; j <= n; j++) f.sbox(a0 + j * pw - 0.028, a0 + j * pw + 0.028, y, y + h, 0, 0.06, frame, 'f');
      for (const q of [y, mid, y + h]) f.sbox(a0, a1, q - 0.028, q + 0.028, 0, 0.065, frame, 'f');
      return;
    }
    case 'glazed': { // a shop door: black stiles, glass leaves with the light on them, push bars
      const o = t.off ?? (fine ? -0.155 : 0.045), leaves = w > 1.3 ? 2 : 1, lw = w / leaves, frame = col ?? 0x202226;
      f.st(a0, a1, y, y + h, o, frame);
      if (detail === 0) return;
      for (let j = 0; j < leaves; j++) {
        const p = a0 + j * lw + 0.09, q = a0 + (j + 1) * lw - 0.09;
        f.st(p, q, y + 0.24, y + h - 0.45, o + 0.006, 0x6f8794); f.st(p, q, y + h - 0.36, y + h - 0.08, o + 0.006, 0x93a8b4);
        f.poly(f.M.stucco, [[p, y + h * 0.45], [q, y + h * 0.66], [q, y + h * 0.74], [p, y + h * 0.53]], o + 0.009, 0x9fb5bf);
        if (fine) { const x = leaves > 1 ? (j ? p + 0.06 : q - 0.06) : q - 0.08; f.bar(x, y + 0.9, o + 0.06, x, y + 1.45, o + 0.06, 0.045, 0xc7a75c); }
      }
      return;
    }
    case 'flowers': { // buckets of cut flowers on the walk
      if (detail === 0) return;
      for (let p = a0, j = 0; p < a1; p += 0.42, j++) {
        const q = f.p(p, 0, t.off ?? (j % 2 ? 0.55 : 0.35));
        k.cyl(f.M.stucco, q[0], q[2], 0.15, 0, 0.38 + (j % 3) * 0.08, 6, { color: 0x34383b });
        k.cone(f.M.stucco, q[0], q[2], 0.22, 0.36 + (j % 3) * 0.08, 0.78 + (j % 3) * 0.1, fine ? 7 : 4, { color: [0x3f6b3a, 0xb83a4a, 0xe0b23a, 0x8a58a8, 0xe8e2d4][j % 5] });
        k.solidCircle(q[0], q[2], 0.16);
      }
      return;
    }
    case 'bench': { // a plank bench against the wall
      if (detail === 0) return;
      f.sbox(a0, a1, 0.4, 0.48, 0.18, 0.62, 0x9a7446); f.sbox(a0, a1, 0.62, 0.95, 0.14, 0.2, 0xa98455);
      for (const p of [a0 + 0.08, a1 - 0.16]) { f.sbox(p, p + 0.08, 0, 0.4, 0.22, 0.58, IRON); f.sbox(p, p + 0.08, 0.4, 0.95, 0.12, 0.18, IRON); }
      const p = f.p(a0, 0, 0.14), q = f.p(a1, 0, 0.62);
      k.solidRect(Math.min(p[0], q[0]), Math.min(p[2], q[2]), Math.max(p[0], q[0]), Math.max(p[2], q[2]));
      return;
    }
    case 'loggia': { // a deep balcony: its door and window at the back, a black slab edge, a glass rail, a frosted screen (`h` = which side)
      if (detail === 0) { f.sbox(a0, a1, y - 0.22, y, 0, 0.4, 0x17181b, 'ftb'); return; }
      const o = fine ? -0.162 : 0.046, mid = a0 + w * (t.h ? 0.62 : 0.38);
      f.st(a0 + 0.2, mid - 0.1, y + 0.05, y + 2.35, o, 0x4d606d); f.st(mid + 0.1, a1 - 0.2, y + 0.75, y + 2.35, o, 0x6d8290);
      if (fine) for (const p of [a0 + 0.2, (a0 + 0.2 + mid - 0.1) / 2, mid - 0.1, mid + 0.1, a1 - 0.2]) f.st(p - 0.035, p + 0.035, y + 0.05, y + 2.35, o + 0.004, 0x3a3029);
      f.sbox(a0 - 0.08, a1 + 0.08, y - 0.24, y + 0.02, 0, 0.42, 0x17181b, 'ltrbf');
      // the rail: clear glass, so only its top, its posts and a few glints
      f.bar(a0, y + 1.07, 0.38, a1, y + 1.07, 0.38, 0.06, 0xd5dcde);
      for (let p = a0 + 0.05; p <= a1; p += (w - 0.1) / (fine ? 4 : 2)) f.bar(p, y, 0.38, p, y + 1.07, 0.38, 0.035, 0x8f999e);
      if (fine) for (let p = a0 + 0.25; p < a1 - 0.5; p += 0.95) f.bar(p, y + 0.15, 0.385, p + 0.35, y + 0.92, 0.385, 0.025, 0xaebfc7);
      const s = t.h ? a0 + 0.06 : a1 - 0.12;
      f.sbox(s, s + 0.06, y, y + 2.0, 0, 0.4, 0xc7d0d2, 'lrtf');
      return;
    }
    case 'baystack': { // a bay of light grey panels hung over the walk, three floors: two wide windows and a narrow one a floor
      const d = 0.6;
      f.sbox(a0, a1, y, y + h, 0, d, col ?? 0xc9cbc8, 'ltrbf');
      if (detail === 0) return;
      f.sbox(a0 - 0.06, a1 + 0.06, y - 0.12, y, 0, d + 0.06, 0x8d8f8c, 'ltrbf');
      for (let fl = 0; fl < 3; fl++) {
        const base = y + 0.1 + (h / 3) * fl;
        for (const [p, q] of [[a0 + 0.28, a0 + 1.78], [a0 + 2.14, a0 + 3.64], [a0 + 3.98, a0 + w - 0.22]]) {
          k.quad(k.m('window', (fl + Math.round(p)) % 2), f.p(p, base + 0.72, d + 0.012), f.p(q, base + 0.72, d + 0.012), f.p(q, base + 2.6, d + 0.012), f.p(p, base + 2.6, d + 0.012), { hint: f.out, uv: [0.1, 0.13, 0.9, 0.93] });
          if (fine) { for (const x of [p, q]) f.st(x - 0.04, x + 0.04, base + 0.68, base + 2.64, d + 0.018, 0x202124); for (const yy of [0.68, 1.62, 2.6]) f.st(p, q, base + yy, base + yy + 0.06, d + 0.018, 0x202124); }
        }
        if (fine) f.sbox(a0, a1, base + 2.95, base + 3.0, d, d + 0.03, 0x9fa29f, 'tbf');
      }
      return;
    }
    case 'drape': { // a curtain behind a pane (just in front of the recessed glass; on the flat glass on low)
      const o = fine ? -0.163 : 0.045;
      if (detail === 0) return;
      f.st(a0, a1, y, y + h, o, col ?? 0xe4ded0);
      if (fine) for (let p = a0 + 0.12; p < a1 - 0.04; p += 0.19) f.st(p, p + 0.045, y, y + h, o + 0.003, 0xc3bcae);
      return;
    }
    case 'plants': { // green leaves standing behind frosted or dark glass, their pots below
      if (detail === 0) return;
      const o = fine ? -0.16 : 0.05, n = Math.max(2, Math.round(w / 0.55));
      for (let j = 0; j < n; j++) {
        const x = a0 + 0.25 + ((w - 0.5) * j) / Math.max(1, n - 1), top = y + h * (0.55 + 0.45 * ((j * 0.618) % 1));
        f.st(x - 0.13, x + 0.13, y, y + 0.28, o, 0x7a5a46);
        for (let q = 0; q < (fine ? 9 : 4); q++) {
          const yy = y + 0.25 + ((top - y - 0.25) * q) / (fine ? 9 : 4), s = q % 2 ? 1 : -1, r = 0.26 - q * 0.012;
          k.tri(f.M.stucco, f.p(x, yy, o + 0.004), f.p(x + s * r, yy + 0.16, o + 0.004), f.p(x + s * r * 0.3, yy + 0.3, o + 0.004), { hint: f.out, color: [0x4f7a4a, 0x3d6640, 0x668f52][(q + j) % 3] });
        }
      }
      return;
    }
    case 'fringe': { // a straw fringe hung over a window
      if (detail === 0) return;
      const o = t.off ?? 0.1;
      f.st(a0, a1, y + h * 0.7, y + h, o + 0.01, 0x8c6f3a);
      if (!fine) { f.st(a0, a1, y + h * 0.2, y + h * 0.7, o, 0xb9975a); return; }
      for (let p = a0, j = 0; p < a1 - 0.03; p += 0.07, j++) f.st(p, p + 0.045, y + h * 0.3 * ((j * 0.618) % 1), y + h * 0.75, o, j % 3 ? 0xc4a262 : 0xa68649);
      return;
    }
    case 'bottles': { // two shelves of bottles behind the glass
      if (!fine) return;
      for (const [row, yy] of [[0, y], [1, y + h * 0.55]] as const) {
        f.st(a0, a1, yy - 0.05, yy, -0.155, 0x6b4a30);
        for (let p = a0 + 0.1, j = 0; p < a1 - 0.1; p += 0.17, j++) {
          const cc = [0x3f6b45, 0x6e2b2b, 0xc9b46a, 0x2f4a63, 0x8a5a2a][(j * 3 + row) % 5], tall = 0.3 + 0.08 * ((j * 0.618) % 1);
          f.st(p, p + 0.1, yy, yy + tall, -0.152, cc); f.st(p + 0.03, p + 0.07, yy + tall, yy + tall + 0.13, -0.152, cc); f.st(p, p + 0.1, yy + 0.08, yy + 0.18, -0.149, 0xe8e2d0);
        }
      }
      return;
    }
    case 'throwup': { // fat looping shapes on a shutter: a teal rim round black, no letters
      if (detail === 0) return;
      const o = z(t.off ?? -0.155), blob = (cx: number, cy: number, rx: number, ry: number, z: number, cc: number): void => {
        const pts: [number, number][] = [];
        for (let j = 0; j < 9; j++) { const th = (j / 9) * 6.2832, r = 1 + 0.18 * Math.sin(th * 3 + cx * 7); pts.push([cx + Math.cos(th) * rx * r, cy + Math.sin(th) * ry * r]); }
        f.poly(f.M.stucco, pts, z, cc);
      };
      for (let j = 0; j < 4; j++) { const cx = a0 + w * (0.17 + j * 0.22), cy = y + h * (j % 2 ? 0.55 : 0.45); blob(cx, cy, w * 0.17, h * 0.42, o + j * 0.002, col ?? 0xd08a3c); }
      for (let j = 0; j < 4; j++) { const cx = a0 + w * (0.17 + j * 0.22), cy = y + h * (j % 2 ? 0.55 : 0.45); blob(cx, cy, w * 0.115, h * 0.3, o + 0.012 + j * 0.002, 0x221d38); f.bar(cx - w * 0.07, cy - h * 0.12, o + 0.022, cx + w * 0.05, cy + h * 0.16, o + 0.022, 0.045, col ?? 0xd08a3c); f.bar(cx + w * 0.05, cy + h * 0.16, o + 0.022, cx + w * 0.08, cy - h * 0.05, o + 0.022, 0.04, 0xd9ddd8); }
      return;
    }
    case 'irongate': { // two leaves of black wrought iron with lattice, ball finials and big scrolls over them; a brick pier
      const p = f.p(a0, 0, -0.05), q = f.p(a1, 0, 0.12);
      k.solidRect(Math.min(p[0], q[0]), Math.min(p[2], q[2]), Math.max(p[0], q[0]), Math.max(p[2], q[2]));
      f.box(k.m('brickRed', 0), a1 - 0.45, a1, 0, h + 0.7, -0.1, 0.18);
      f.sbox(a1 - 0.49, a1 + 0.04, h + 0.7, h + 0.82, -0.14, 0.22, 0xb9b5a8);
      const g1 = a1 - 0.5;
      if (!fine) { f.sbox(a0, g1, 0.1, h, 0, 0.06, IRON, 'f'); return; }
      for (let x = a0; x <= g1 + 0.01; x += 0.16) f.bar(x, 0.06, 0.04, x, h, 0.04, 0.025, IRON);
      for (const yy of [0.12, 0.95, h - 0.45, h]) f.bar(a0, yy, 0.05, g1, yy, 0.05, 0.045, IRON);
      for (let x = a0; x < g1 - 0.3; x += 0.32) { f.bar(x, 0.14, 0.06, x + 0.32, 0.93, 0.06, 0.018, IRON); f.bar(x + 0.32, 0.14, 0.06, x, 0.93, 0.06, 0.018, IRON); }
      const mid = (a0 + g1) / 2; f.bar(mid, 0, 0.07, mid, h + 0.1, 0.07, 0.07, IRON);
      for (const x of [a0 + 0.04, mid, g1]) f.sbox(x - 0.06, x + 0.06, h + 0.04, h + 0.16, 0, 0.1, IRON);
      for (const s of [-1, 1]) { let prev: [number, number] | null = null; const cx = mid + s * (g1 - a0) * 0.22; for (let j = 0; j <= 14; j++) { const th = (j / 14) * 9, r = 0.05 + 0.3 * (j / 14), pt: [number, number] = [cx + s * Math.cos(th) * r, h + 0.36 + Math.sin(th) * r * 0.8]; if (prev) f.bar(prev[0], prev[1], 0.05, pt[0], pt[1], 0.05, 0.026, IRON); prev = pt; } }
      return;
    }
    case 'roundpost': { // a round column in front of the shops
      const o = t.off ?? 0.32, p = f.p(a, 0, o);
      k.cyl(f.M.stucco, p[0], p[2], w / 2, y, y + h, fine ? 8 : 5, { color: col ?? 0x3c3e42 });
      k.solidCircle(p[0], p[2], w / 2 + 0.02);
      return;
    }
    case 'potTree': { // a potted evergreen on a roof
      const p = f.p(a, 0, t.off ?? -0.6);
      k.cyl(f.M.stucco, p[0], p[2], 0.28, y, y + 0.5, 6, { color: 0x6a4434 });
      if (fine) k.cone(f.M.stucco, p[0], p[2], 0.42, y + 0.45, y + 1.9 + (i % 3) * 0.2, 7, { color: i % 2 ? 0x2f4a30 : 0x3a5a36 });
      else if (detail > 0) k.cone(f.M.stucco, p[0], p[2], 0.42, y + 0.45, y + 1.9, 4, { color: 0x2f4a30 });
      return;
    }
    case 'bamboo': { // a rolled bamboo blind behind the glass line
      const tan = col ?? 0xa9885a;
      if (!fine) { f.st(a0, a1, y, y + h, z(t.off ?? 0.06), tan); for (let q = y + 0.2; q < y + h; q += 0.34) f.st(a0, a1, q, q + 0.05, z(t.off ?? 0.06) + 0.004, 0x6f5530); return; }
      for (let q = y; q < y + h - 0.02; q += 0.085) f.st(a0, a1, q, q + 0.065, t.off ?? 0.06, ((q * 61) | 0) % 2 ? tan : 0x957448);
      return;
    }
    case 'blade': { // a round sign on an arm, seen along the walk
      const r = w / 2, n = fine ? 12 : 6, o = 0.12 + r, cc = col ?? IRON, two = t.colour2 ? Number.parseInt(t.colour2.slice(1), 16) : 0xb3261a;
      f.bar(a, y + r, 0, a, y + r, o - r * 0.8, 0.04, IRON);
      for (const [dx, rr, face] of [[0.03, r, cc], [0.045, r * 0.55, two]] as const) for (const d of [1, -1]) for (let j = 0; j < n; j++) {
        const p = (j / n) * 6.2832, q = ((j + 1) / n) * 6.2832;
        k.tri(f.M.stucco, f.p(a + d * dx, y, o), f.p(a + d * dx, y + Math.sin(p) * rr, o + Math.cos(p) * rr), f.p(a + d * dx, y + Math.sin(q) * rr, o + Math.cos(q) * rr), { hint: [f.dx * d, 0, f.dz * d], color: face });
      }
      return;
    }
    case 'shelf': { // what waits outside the empty shop: two wicker chairs and a pile of black bags
      if (detail === 0) return;
      for (const x of [a0 + 0.1, a0 + 0.9]) { f.sbox(x, x + 0.55, 0.36, 0.46, 0.2, 0.75, 0x9a7446); f.sbox(x, x + 0.55, 0.46, 0.98, 0.2, 0.3, 0xa98455); if (fine) for (const px of [x + 0.03, x + 0.47]) for (const po of [0.24, 0.66]) f.sbox(px, px + 0.05, 0, 0.36, po, po + 0.05, 0x6b4e2c); }
      const p = f.p(a1 - 0.5, 0, 0.5);
      for (const [dx, dz, r, hh] of [[0, 0, 0.36, 0.55], [0.5, 0.05, 0.3, 0.42], [0.2, 0.15, 0.24, 0.8]] as const) { const q = f.p(a1 - 0.5 + dx, 0, 0.5 + dz); k.cyl(f.M.stucco, q[0], q[2], r, 0, hh * 0.6, 6, { color: 0x17181b }); k.cone(f.M.stucco, q[0], q[2], r, hh * 0.6, hh, 6, { color: 0x1d1f23 }); }
      k.solidCircle(p[0], p[2], 0.55);
      return;
    }
    case 'penthouse': { // a floor set back behind the roof edge, a row of dark windows in it
      f.sbox(a0, a1, y, y + h, -7.5, -1.7, col ?? 0x6f6c68, detail > 0 ? 'ltrf' : 'f');
      if (detail > 0) for (let x = a0 + 0.7; x < a1 - 1.6; x += 2.6) f.st(x, x + 1.5, y + 0.5, y + h - 0.45, -1.69, 0x1e262c);
      return;
    }
    default: return;
  }
}
