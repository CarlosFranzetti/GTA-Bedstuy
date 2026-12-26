/**
 * DEKALB2: the fittings of the DeKalb and Throop fronts (front.ts hands these kinds here) and their one painted canvas: sign bands,
 * the corner market's printed window sheets and a design studio's monogram. Everything on the canvas is drawn here: the products
 * are invented shapes with no brand on them. Same frame as front.ts: `a` along the wall from the viewer's left, `y` up, `off` out.
 */
import * as THREE from 'three';
import type { IMaterialLibrary } from '@/world/types';
import type { Ctx, FitKind, Fitting } from './front';
import { DEKALB2_SIGNS } from './dekalbSigns';

export const dekalbKinds: ReadonlySet<FitKind> = new Set<FitKind>(['boxBalcony', 'paneBand', 'irongate', 'roundpost', 'potTree', 'art', 'bamboo', 'blade', 'shelf', 'penthouse']);

// ------------------------------------------------------------------------------------------------ the canvas
const AW = 1024, AH = 1024;
type Rect = [number, number, number, number];
const PANELS = ['GROCERY', 'SNACKS', 'DRINKS'] as const;
const signKey = (id: string): string => `sign:${id}`;
const rects = new Map<string, Rect>();
{
  let i = 0;
  for (const s of DEKALB2_SIGNS) if (!rects.has(signKey(s.id))) { rects.set(signKey(s.id), [(i % 2) * 512, Math.floor(i / 2) * 80, 512, 80]); i++; }
  PANELS.forEach((_, p) => rects.set(`panel${p}`, [p * 256, 560, 256, 456]));
  rects.set('mono', [768, 560, 256, 456]);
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

function paint(g: CanvasRenderingContext2D): void {
  g.fillStyle = '#1b1c1e'; g.fillRect(0, 0, AW, AH);
  for (const s of DEKALB2_SIGNS) {
    const [x, y, w, h] = rects.get(signKey(s.id))!;
    g.fillStyle = s.bg; g.fillRect(x, y, w, h);
    g.fillStyle = s.fg; g.textAlign = 'center'; g.textBaseline = 'middle'; fit(g, s.name.toUpperCase(), w - 30, 54); g.fillText(s.name.toUpperCase(), x + w / 2, y + h / 2 + 2);
  }
  PANELS.forEach((word, p) => panel(g, rects.get(`panel${p}`)!, word, p));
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
  if (fonts?.load) void fonts.load('60px "Anton"').then(() => { paint(g); map.needsUpdate = true; done(); }).catch(done);
  else done();
  cache.set(lib, mat);
  return mat;
}

// ------------------------------------------------------------------------------------------------ the fittings
const IRON = 0x141517;

export function dekalbFitting(c: Ctx, t: Fitting, i: number): void {
  const { f, detail } = c, k = f.k, a = t.a, y = t.y ?? 0, w = t.w ?? 1, h = t.h ?? 1, a0 = a - w / 2, a1 = a + w / 2, fine = detail > 1;
  const col = t.colour?.startsWith('#') ? Number.parseInt(t.colour.slice(1), 16) : undefined;
  if (k.far && t.kind !== 'boxBalcony') return;
  switch (t.kind) {
    case 'art': // a painted panel from the canvas, a hand proud of the wall
      k.quad(dekalb2Material(k.lib), f.p(a0, y, t.off ?? 0.14), f.p(a1, y, t.off ?? 0.14), f.p(a1, y + h, t.off ?? 0.14), f.p(a0, y + h, t.off ?? 0.14), { hint: f.out, uv: uvOf(t.colour!) });
      return;
    case 'boxBalcony': { // a brown box slab with thin level black rails
      const o = t.off ?? 1.0, brown = col ?? 0x4d392c, rail = t.colour2 ? Number.parseInt(t.colour2.slice(1), 16) : IRON;
      f.sbox(a0, a1, y - 0.22, y + 0.12, 0, o, brown, detail > 0 ? 'ltrbf' : 'ftb');
      if (detail === 0) return;
      for (const q of fine ? [0.34, 0.56, 0.78, 1.06] : [1.06]) { f.bar(a0, y + q, o - 0.04, a1, y + q, o - 0.04, 0.03, rail); for (const p of [a0, a1]) f.bar(p, y + q, 0, p, y + q, o - 0.04, 0.03, rail); }
      const n = fine ? Math.max(2, Math.round(w / 0.8)) : 1;
      for (let j = 0; j <= n; j++) f.bar(a0 + (w * j) / n, y + 0.1, o - 0.04, a0 + (w * j) / n, y + 1.08, o - 0.04, 0.035, rail);
      return;
    }
    case 'paneBand': { // a long strip of small square panes in a metal grid
      const frame = col ?? 0x6a5c55;
      f.st(a0, a1, y, y + h, 0.02, 0x3d4f5c);
      if (detail === 0) return;
      const step = fine ? 0.46 : 1.38, rows = fine ? 3 : 1;
      for (let p = a0; p <= a1 + 0.01; p += step) f.sbox(p - 0.03, p + 0.03, y, y + h, 0, 0.06, frame, 'f');
      for (let r = 0; r <= rows; r++) f.sbox(a0, a1, y + (h * r) / rows - 0.022, y + (h * r) / rows + 0.022, 0, 0.065, frame, 'f');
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
      if (!fine) { f.st(a0, a1, y, y + h, t.off ?? 0.06, tan); return; }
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
