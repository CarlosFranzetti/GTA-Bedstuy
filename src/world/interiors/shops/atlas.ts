/**
 * INSIDE1: one canvas per shop with every sign, price card and shelf of packets painted on it (project fonts, invented brands
 * only). Without a document (unit tests) a plain material stands in.
 */
import * as THREE from 'three';
import type { IMaterialLibrary } from '../../types';

export type Panel =
  /** lettering on a board */
  | { kind: 'sign'; w: number; h: number; text: string; bg: string; fg: string }
  /** a shelf of packets, cans or bottles seen from the front */
  | { kind: 'goods'; w: number; h: number; what: 'box' | 'can' | 'bottle' | 'bag' | 'pouch'; seed: number }
  /** a picture the shop paints itself */
  | { kind: 'art'; w: number; h: number; paint: (g: CanvasRenderingContext2D, w: number, h: number) => void };

export interface AtlasDef { name: string; panels: Record<string, Panel> }

export const ATLAS_W = 1024, ATLAS_H = 1024;
type Rect = [number, number, number, number];
const cache = new Map<string, Map<string, Rect>>();

export function layoutOf(a: AtlasDef): Map<string, Rect> {
  let rects = cache.get(a.name);
  if (rects) return rects;
  rects = new Map();
  let x = 0, y = 0, row = 0;
  for (const [key, p] of Object.entries(a.panels)) {
    if (x + p.w > ATLAS_W) { x = 0; y += row; row = 0; }
    rects.set(key, [x, y, p.w, p.h]);
    x += p.w; row = Math.max(row, p.h);
  }
  cache.set(a.name, rects);
  return rects;
}

export function uvOf(a: AtlasDef, key: string): [number, number, number, number] {
  const r = layoutOf(a).get(key);
  if (!r) throw new Error(`shop atlas ${a.name}: no panel ${key}`);
  const [x, y, w, h] = r;
  return [(x + 1) / ATLAS_W, 1 - (y + h - 1) / ATLAS_H, (x + w - 1) / ATLAS_W, 1 - (y + 1) / ATLAS_H];
}

const ANTON = '"Anton", Impact, "Arial Narrow", sans-serif';
const BARLOW = '"Barlow Condensed", "Arial Narrow", sans-serif';
const BRANDS = ['OATY', 'BLOOP', 'KRUNK', 'SUNNO', 'MEGA-O', 'PIPPO', 'ZAZZ', 'NOMZ', 'YUP', 'DOOZY', 'BRONX-ISH', 'FIZZLO'];
const HUES = ['#b8342a', '#2b6c9e', '#d9a72a', '#35764a', '#d2702c', '#e6dfcb', '#6a3f86', '#1f8f8a', '#8a1f3d', '#39434d'];

function text(g: CanvasRenderingContext2D, t: string, x: number, y: number, maxW: number, px: number, fg: string, family = ANTON): void {
  g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
  let s = px; g.font = `${s}px ${family}`;
  while (s > 7 && g.measureText(t).width > maxW) { s--; g.font = `${s}px ${family}`; }
  g.fillText(t, x, y);
}

function goods(g: CanvasRenderingContext2D, w: number, h: number, what: string, seed: number): void {
  let s = seed * 977 + 13;
  const rnd = (): number => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  g.fillStyle = '#2a2622'; g.fillRect(0, 0, w, h);
  let x = 2, hue = '', brand = '', tall = 0, run = 0;
  while (x < w - 8) {
    if (run-- <= 0) { hue = HUES[Math.floor(rnd() * HUES.length)]; brand = BRANDS[Math.floor(rnd() * BRANDS.length)]; tall = 0.62 + rnd() * 0.33; run = 1 + Math.floor(rnd() * 3); }
    const pw = what === 'bottle' ? h * 0.26 : what === 'can' ? h * 0.42 : h * (0.5 + 0.02 * run);
    const ph = (h - 4) * (what === 'can' ? tall * 0.7 : tall);
    const top = h - 2 - ph;
    g.fillStyle = hue;
    if (what === 'bottle') {
      g.fillRect(x, top + ph * 0.25, pw - 2, ph * 0.75); g.fillRect(x + pw * 0.3, top, pw * 0.34, ph * 0.3);
      g.fillStyle = '#e9e2cd'; g.fillRect(x, top + ph * 0.5, pw - 2, ph * 0.22);
    } else if (what === 'bag') {
      g.beginPath(); g.moveTo(x + 2, top); g.lineTo(x + pw - 4, top); g.lineTo(x + pw - 1, h - 2); g.lineTo(x, h - 2); g.closePath(); g.fill();
      g.fillStyle = '#f3ead2'; g.beginPath(); g.arc(x + pw / 2 - 1, top + ph * 0.6, pw * 0.26, 0, 7); g.fill();
      text(g, brand, x + pw / 2 - 1, top + ph * 0.28, pw - 6, h * 0.2, '#fff8e4');
    } else {
      g.fillRect(x, top, pw - 2, ph);
      g.fillStyle = 'rgba(255,248,228,0.88)'; g.fillRect(x + 2, top + ph * 0.34, pw - 6, ph * 0.34);
      text(g, brand, x + pw / 2 - 1, top + ph * 0.51, pw - 8, h * 0.22, '#2a2016');
    }
    g.fillStyle = 'rgba(0,0,0,0.28)'; g.fillRect(x + pw - 4, top + 2, 2, ph - 2);
    x += pw;
  }
}

function paint(g: CanvasRenderingContext2D, a: AtlasDef): void {
  const rects = layoutOf(a);
  g.fillStyle = '#333333'; g.fillRect(0, 0, ATLAS_W, ATLAS_H);
  for (const [key, p] of Object.entries(a.panels)) {
    const [x, y, w, h] = rects.get(key)!;
    g.save(); g.translate(x, y); g.beginPath(); g.rect(0, 0, w, h); g.clip();
    if (p.kind === 'goods') goods(g, w, h, p.what, p.seed);
    else if (p.kind === 'art') p.paint(g, w, h);
    else {
      g.fillStyle = p.bg; g.fillRect(0, 0, w, h);
      const lines = p.text.split('|');
      lines.forEach((l, i) => text(g, l, w / 2, ((i + 0.5) * h) / lines.length + 1, w - 14, Math.floor((h / lines.length) * 0.74), p.fg, i ? BARLOW : ANTON));
    }
    g.restore();
  }
}

const mats = new Map<string, THREE.Material>();

export function atlasMaterial(a: AtlasDef, lib: IMaterialLibrary, phone: boolean): THREE.Material {
  let m = mats.get(a.name);
  if (m) return m;
  if (typeof document === 'undefined') return lib.sign(a.name, '#333333', '#ffffff');
  const scale = phone ? 0.5 : 1;
  const c = document.createElement('canvas');
  c.width = ATLAS_W * scale; c.height = ATLAS_H * scale;
  const g = c.getContext('2d');
  if (!g) return lib.sign(a.name, '#333333', '#ffffff');
  const draw = (): void => { g.setTransform(scale, 0, 0, scale, 0, 0); paint(g, a); };
  draw();
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
  m = new THREE.MeshBasicMaterial({ map, vertexColors: true, fog: false });
  m.name = `shop-atlas:${a.name}`;
  // fonts load with the page: paint once more when they are in
  const fonts = (document as Document & { fonts?: FontFaceSet }).fonts;
  if (fonts && typeof fonts.load === 'function') void Promise.all([fonts.load('40px "Anton"'), fonts.load('40px "Barlow Condensed"')]).then(() => { draw(); map.needsUpdate = true; }).catch(() => undefined);
  mats.set(a.name, m);
  return m;
}
