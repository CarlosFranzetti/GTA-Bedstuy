/**
 * DEKALB builder: the shops of DeKalb Avenue (rows in landmarks7.ts). Each building is its own lot (width and floors as the tax
 * lot), with a shopfront per trade: a name board, a blade sign, an awning, a painted window display, a glazed door and, where the
 * trade has one, goods on the pavement. ALL lettering, window displays and awning cloth are painted on ONE canvas atlas in the
 * project's own fonts (one material, one draw per site); at night the atlas lights itself (boards full, windows less, cloth
 * faintly), following the night state of the shared shop glass. Without a document (unit tests) a plain material stands in.
 * Local frame as kit.ts: x along the frontage, z into the site, the street faces [0, -1].
 */
import * as THREE from 'three';
import { LIT_KINDS, paintShopSign, type SignKind } from '@/textures/painters/signKinds';
import { loadSignFonts } from '@/textures/painters/signFonts';
import type { IMaterialLibrary } from '@/world/types';
import type { BuildCtx } from './buildPark';
import type { V3 } from './kit';
import { Kit, colorOf } from './kit';
import { band, windowBand } from './parts';
import { buildFacadeRun } from './facadeKit/build';
import { DEKALB_TODAY_ON } from './facadeKit/runs';
import { BIG_FRONTS as BIG, DEKALB_BUILDINGS, doorSpan, type Building, type Shop, type Trade } from './landmarks7';

// ----------------------------------------------------------------------------------------------- the atlas

const AW = 1024, AH = 2048;
type Rect = [number, number, number, number]; // x, y, w, h (canvas pixels, y down)
type Uv = [number, number, number, number]; // u0, v0, u1, v1

const TRADES: Trade[] = ['grocery', 'produce', 'brazil', 'dispensary', 'wine', 'diner', 'pizza', 'deli', 'salon', 'barber', 'electronics', 'dollar', 'coffee', 'catering', 'garage', 'smoke', 'laundry', 'takeout', 'streetwear', 'thrift', 'sneaker', 'hardware'];
/** extra flat boards: id -> [text, ground, lettering] */
const EXTRAS: Record<string, [string, string, string]> = {
  id21: ['21+ ONLY  ID AT THE DOOR', '#0b0b0b', '#ffd84a'],
  kushsub: ['LEGAL. WE CHECKED. TWICE.', '#0b1a10', '#c58bff'],
  poster1: ['BANANAS: CONFIDENT PRICES', '#ffe14a', '#8a1010'],
  poster2: ['MILK! IT EXISTS $3.99', '#ffffff', '#b3121c'],
  poster3: ['KALE $2 A BUNCH, NO REFUNDS', '#eaf6d8', '#1f5a26'],
  chalk: ['TODAY: CHEESE BREAD TOMORROW: SAME', '#22262a', '#f2f2ea'],
  open25: ['OPEN 25 HOURS', '#111111', '#ff6a4a'],
  chopped: ['CHOPPED CHEESE $7. HAS A PULSE.', '#fff1cf', '#a81f1c'],
};

/** SIGNS2: the kind each front wears (no two side by side the same) and, where the place is described, its own colours */
export const DEKALB_SIGNS: Record<string, readonly [SignKind, string?]> = {
  dekale: DEKALB_TODAY_ON ? ['channel', '#ffffff'] : ['painted', '#f2c230'], petiski: ['neon', '#ffffff'], hearty: ['letters'],
  brake: ['painted', '#c2412c'], swill: ['gold'], tenmin: ['lightbox', '#f2c230'], kush: ['neon', '#c58bff'],
  cornerm: ['banner', '#f2d94a'], troop: ['lightbox', '#f2b62e'], bravado: ['channel', '#ffd23f'],
  bros: ['led'], cardigan: ['painted', '#8a2f1d'], rocko: ['neon', '#ff5a5a'],
  blaze: ['neon', '#59d8ff'], chopper: ['gold'],
  spin: ['letters'], hollar: ['banner', '#15120e'], diaz: ['led'], mary: ['painted', '#8a2f1d'], nature: ['neon', '#ffd257'],
  sajo: ['lightbox', '#f2c230'], blossom: ['channel', '#ffffff'], crease: ['neon', '#ffffff'],
  hype: ['channel', '#ffffff'], brow: ['neon', '#59d8ff'], screws: ['painted', '#2b2a27'], dough: ['lightbox', '#c8372a'], nails: ['banner', '#1d3f7a'],
  liam: ['letters'], tired: ['painted', '#c99a2e'], tot: ['channel', '#f2c94c'],
  super: ['neon', '#ffb347'],
};
/** kinds whose ground and letters follow the shop's own colours (the rest keep their black glass, dots or letter board) */
const OWN_COLOURS: ReadonlySet<SignKind> = new Set<SignKind>(['painted', 'channel', 'neon', 'lightbox', 'banner']);

function signBoardOf(g: CanvasRenderingContext2D, [x, y, w, h]: Rect, sh: Shop): void {
  const [kind, accent] = DEKALB_SIGNS[sh.id] ?? ['painted'];
  const colors = OWN_COLOURS.has(kind) && kind !== 'channel' ? [sh.bg, sh.fg, accent ?? sh.fg] as const
    : kind === 'channel' ? [sh.bg, sh.fg, accent ?? '#ffffff'] as const : undefined;
  g.save();
  g.translate(x, y);
  paintShopSign(g, w, h, kind, { name: sh.name, tag: sh.tag, trade: sh.trade, pal: sh.id.length, colors }, sh.id.length * 7919 + sh.name.length);
  g.restore();
}

/** Corner the Market's windows: printed sheets in frames of bulbs, one word each */
const MARKET_WORDS = ['GROCERY', 'SNACKS', 'DRINKS'] as const;

function layout(): { rects: Map<string, Rect>; shops: Shop[] } {
  const shops: Shop[] = [];
  for (const list of DEKALB_BUILDINGS.values()) for (const b of list) shops.push(...b.shops, ...(b.side ? [b.side.shop] : []));
  const rects = new Map<string, Rect>();
  let x = 0, y = 0, rowH = 0;
  const put = (key: string, w: number, h: number): void => {
    if (x + w > AW) { x = 0; y += rowH; rowH = 0; }
    rects.set(key, [x, y, w, h]);
    x += w;
    rowH = Math.max(rowH, h);
  };
  const flush = (): void => { x = 0; y += rowH; rowH = 0; };
  for (const sh of shops) if (BIG.has(sh.id)) { put(`f:${sh.id}`, 1024, 128); flush(); }
  for (const sh of shops) if (!BIG.has(sh.id)) put(`f:${sh.id}`, 512, 56);
  flush();
  for (const sh of shops) if (sh.blade) put(`b:${sh.id}`, 170, 80);
  flush();
  for (const t of TRADES) if (shops.some((sh) => sh.trade === t)) put(`w:${t}`, 146, 120); // STORES3: only trades a front uses (SIGNS2: seven across, with the market sheets)
  for (let i = 0; i < MARKET_WORDS.length; i++) put(`m:${i}`, 146, 120); // the corner market's printed window sheets
  flush();
  for (const k of Object.keys(EXTRAS)) put(`x:${k}`, 256, 44);
  flush();
  for (const sh of shops) put(`a:${sh.id}`, 32, 32);
  return { rects, shops };
}

let LAY: ReturnType<typeof layout> | null = null;
const lay = (): ReturnType<typeof layout> => (LAY ??= layout());

/** uv rect of an atlas panel (a half pixel inside, so neighbours do not bleed) */
export function atlasUv(key: string): Uv {
  const r = lay().rects.get(key);
  if (!r) throw new Error(`dekalb atlas: no panel ${key}`);
  const [x, y, w, h] = r;
  return [(x + 1) / AW, 1 - (y + h - 1) / AH, (x + w - 1) / AW, 1 - (y + 1) / AH];
}
export function atlasHeightUsed(): number { let m = 0; for (const [, y, , h] of lay().rects.values()) m = Math.max(m, y + h); return m; }

const ANTON = '"Anton", Impact, "Arial Narrow", sans-serif';
const BARLOW = '"Barlow Condensed", "Arial Narrow", sans-serif';

function fit(g: CanvasRenderingContext2D, text: string, family: string, weight: string, maxW: number, maxPx: number): number {
  let px = maxPx;
  g.font = `${weight} ${px}px ${family}`;
  while (px > 8 && g.measureText(text).width > maxW) { px -= 1; g.font = `${weight} ${px}px ${family}`; }
  return px;
}

function board(g: CanvasRenderingContext2D, [x, y, w, h]: Rect, text: string, bg: string, fg: string): void {
  g.fillStyle = bg;
  g.fillRect(x, y, w, h);
  g.strokeStyle = fg; g.globalAlpha = 0.7; g.lineWidth = 3;
  g.strokeRect(x + 4, y + 4, w - 8, h - 8);
  g.globalAlpha = 1;
  g.fillStyle = fg;
  g.textAlign = 'center'; g.textBaseline = 'middle';
  fit(g, text, ANTON, '400', w - 24, Math.floor(h * 0.74));
  g.fillText(text, x + w / 2, y + h / 2 + h * 0.03);
}

/** two or three short lines on a small board (blade signs, chalk boards) */
function stack(g: CanvasRenderingContext2D, [x, y, w, h]: Rect, text: string, bg: string, fg: string): void {
  g.fillStyle = bg; g.fillRect(x, y, w, h);
  const words = text.split(' ');
  const lines: string[] = [];
  for (const wd of words) {
    const last = lines[lines.length - 1];
    if (last !== undefined && `${last} ${wd}`.length <= Math.max(9, Math.ceil(text.length / 3))) lines[lines.length - 1] = `${last} ${wd}`;
    else lines.push(wd);
  }
  g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
  const lh = (h - 8) / lines.length;
  lines.forEach((l, i) => { fit(g, l, ANTON, '400', w - 12, Math.floor(lh * 0.9)); g.fillText(l, x + w / 2, y + 4 + lh * (i + 0.5)); });
}

/** a shop window seen from the pavement: lit back wall, shelves or goods of the trade, mullions and a slant of reflection */
function display(g: CanvasRenderingContext2D, [x, y, w, h]: Rect, t: Trade): void {
  let seed = t.length * 977 + t.charCodeAt(0);
  const rnd = (): number => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const pick = (c: string[]): string => c[Math.floor(rnd() * c.length)];
  const back: Record<Trade, string> = { grocery: '#d9d3bd', produce: '#cdd8b4', brazil: '#d9b44a', dispensary: '#1d1230', wine: '#3a1c1c', diner: '#b98a55', pizza: '#c9894a', deli: '#cfc4a4', salon: '#e8c7d4', barber: '#b7c3cc', electronics: '#1a222c', dollar: '#e6dcc0', coffee: '#6e4a30', catering: '#c9c9c4', garage: '#4a4a48', smoke: '#2b2440', laundry: '#cfe0e4', takeout: '#e8ddc0', streetwear: '#d9d6cf', thrift: '#c2b497', sneaker: '#dfe2e4', hardware: '#c9c4ae' };
  g.fillStyle = back[t];
  g.fillRect(x, y, w, h);
  const rect = (rx: number, ry: number, rw: number, rh: number, c: string): void => { g.fillStyle = c; g.fillRect(x + rx, y + ry, rw, rh); };
  const disc = (cx: number, cy: number, r: number, c: string): void => { g.fillStyle = c; g.beginPath(); g.arc(x + cx, y + cy, r, 0, Math.PI * 2); g.fill(); };
  const shelves = (cols: string[], rows = 3, bw = 9, bh = 24): void => {
    for (let r = 0; r < rows; r++) {
      const base = 44 + r * 42;
      rect(0, base, w, 4, '#6b5238');
      for (let px = 6; px < w - 12; px += bw + 2) { const hh = bh * (0.6 + rnd() * 0.4); rect(px, base - hh, bw, hh, pick(cols)); rect(px + 2, base - hh * 0.65, bw - 4, hh * 0.25, '#f1ead6'); }
    }
  };
  const pile = (cx: number, cy: number, c: string, r: number, n: number): void => { for (let i = 0; i < n; i++) disc(cx + (rnd() - 0.5) * r * 6, cy - rnd() * r * 2.2, r, c); };
  switch (t) {
    case 'grocery':
      shelves(['#c0392b', '#2e86c1', '#f1c40f', '#27ae60', '#e67e22', '#ecf0f1'], 2, 12, 28);
      for (const [cx, c] of [[34, '#e74c3c'], [96, '#f39c12'], [160, '#7dbb42'], [222, '#f4d03f']] as const) { rect(cx - 28, 132, 56, 22, '#8a6236'); pile(cx, 134, c, 7, 22); }
      break;
    case 'produce':
      for (let r = 0; r < 3; r++) for (let i = 0; i < 4; i++) { const cx = 32 + i * 64, cy = 52 + r * 50; rect(cx - 30, cy, 60, 12, '#8a6236'); pile(cx, cy + 2, pick(['#2e7d32', '#558b2f', '#7cb342', '#1b5e20', '#c0392b', '#f39c12']), 8, 16); }
      break;
    case 'brazil':
      rect(0, 96, w, 64, '#14703c'); rect(0, 92, w, 8, '#f4ecd0');
      for (let i = 0; i < 3; i++) { rect(20 + i * 40, 60, 28, 32, '#b8bcc0'); rect(26 + i * 40, 50, 16, 10, '#333333'); }
      rect(150, 70, 90, 22, '#8a6236'); pile(196, 76, '#f0c46a', 9, 14);
      for (let i = 0; i < 6; i++) disc(28 + i * 40, 24, 9, i % 2 ? '#14703c' : '#1f4fa0');
      break;
    case 'dispensary':
      for (let r = 0; r < 3; r++) { rect(14, 46 + r * 40, w - 28, 3, '#b388ff'); for (let i = 0; i < 9; i++) { const px = 22 + i * 25; rect(px, 24 + r * 40, 16, 22, 'rgba(190,230,255,0.35)'); disc(px + 8, 38 + r * 40, 6, pick(['#4caf50', '#81c784', '#2e7d32', '#9ccc65'])); rect(px, 21 + r * 40, 16, 4, '#d8c27a'); } }
      break;
    case 'wine':
      for (let r = 0; r < 3; r++) { rect(0, 48 + r * 42, w, 4, '#8a5a34'); for (let px = 8; px < w - 10; px += 15) { const c = pick(['#23402a', '#5a1420', '#1c1c22', '#7a6a20']); rect(px, 20 + r * 42, 10, 28, c); rect(px + 3, 11 + r * 42, 4, 10, c); rect(px + 1, 30 + r * 42, 8, 9, '#e9dfc4'); } }
      break;
    case 'diner':
      rect(0, 110, w, 50, '#6b3b22');
      for (let i = 0; i < 4; i++) { const cx = 34 + i * 62; rect(cx - 2, 0, 3, 24, '#222222'); disc(cx, 30, 10, '#ffd98a'); rect(cx - 20, 100, 40, 8, '#c0392b'); rect(cx - 3, 108, 6, 30, '#999999'); disc(cx, 94, 8, '#f1ead6'); disc(cx, 92, 4, pick(['#d35400', '#c9a227', '#7a3f1d'])); }
      rect(18, 46, 70, 40, '#f4ecd8'); rect(24, 54, 56, 4, '#5a2a1a'); rect(24, 64, 44, 4, '#5a2a1a'); rect(24, 74, 50, 4, '#5a2a1a');
      break;
    case 'pizza':
      rect(0, 104, w, 56, '#8a2f1d'); rect(150, 24, 88, 62, '#3a2a22'); disc(194, 62, 24, '#ff9a3c');
      for (let i = 0; i < 3; i++) { const cx = 34 + i * 52; disc(cx, 96, 23, '#e8b25a'); disc(cx, 96, 18, '#f2d06b'); for (let j = 0; j < 7; j++) disc(cx + (rnd() - 0.5) * 26, 96 + (rnd() - 0.5) * 26, 3.4, '#a82a1a'); }
      break;
    case 'deli':
      shelves(['#c0392b', '#2e86c1', '#f1c40f', '#8e44ad', '#ecf0f1'], 2, 10, 24);
      rect(0, 110, w, 50, '#e8e2d0'); for (let i = 0; i < 7; i++) { rect(10 + i * 34, 118, 28, 14, pick(['#c46a5a', '#e0b96a', '#8a4a3a', '#d9d0b0'])); } rect(0, 140, w, 20, '#8a2f1d');
      break;
    case 'salon':
      for (let i = 0; i < 3; i++) { const cx = 46 + i * 80; rect(cx - 26, 18, 52, 70, '#dfeef4'); rect(cx - 22, 22, 44, 62, '#b9d4df'); rect(cx - 22, 100, 44, 34, '#7b2d5e'); rect(cx - 4, 134, 8, 20, '#999999'); }
      for (let i = 0; i < 16; i++) rect(8 + i * 15, 92, 7, 10, pick(['#e0447c', '#8e44ad', '#c0392b', '#f39c12', '#16a085']));
      break;
    case 'barber':
      rect(12, 8, 16, 144, '#f4f4f4'); for (let i = 0; i < 9; i++) rect(12, 10 + i * 16, 16, 7, i % 2 ? '#c0392b' : '#2455a4');
      for (let i = 0; i < 2; i++) { const cx = 90 + i * 100; rect(cx - 30, 16, 60, 70, '#dce8ee'); rect(cx - 24, 96, 48, 16, '#8a1c1c'); rect(cx - 18, 62, 36, 40, '#a82828'); rect(cx - 5, 112, 10, 34, '#aaaaaa'); }
      break;
    case 'electronics':
      for (let r = 0; r < 2; r++) for (let i = 0; i < 3; i++) { const px = 14 + i * 80, py = 16 + r * 70; rect(px, py, 68, 46, '#0a0a0a'); rect(px + 4, py + 4, 60, 38, pick(['#2a6fdb', '#19a974', '#d94f70', '#e0a800', '#6c5ce7'])); rect(px + 26, py + 46, 16, 6, '#555555'); }
      rect(0, 140, w, 20, '#333a44');
      break;
    case 'dollar':
      shelves(['#e74c3c', '#3498db', '#f1c40f', '#2ecc71', '#9b59b6', '#ff7aa2'], 3, 14, 30);
      disc(214, 34, 26, '#ffe14a'); g.fillStyle = '#8a1010'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `400 24px ${ANTON}`; g.fillText('WOW', x + 214, y + 36);
      break;
    case 'coffee':
      rect(0, 108, w, 52, '#3b2414'); rect(30, 56, 70, 52, '#c9ccd0'); rect(40, 66, 50, 8, '#333333'); rect(52, 86, 10, 14, '#222222'); rect(70, 86, 10, 14, '#222222');
      for (let i = 0; i < 5; i++) { rect(128 + i * 24, 92, 14, 16, '#f4ecd8'); rect(126 + i * 24, 88, 18, 5, '#5a3a24'); }
      for (let i = 0; i < 3; i++) disc(150 + i * 36, 36, 12, '#ffd98a');
      break;
    case 'catering':
      rect(10, 92, w - 20, 10, '#f4f4f0'); rect(14, 102, w - 28, 54, '#dcdcd6'); for (let i = 0; i < 4; i++) { rect(22 + i * 56, 74, 44, 18, '#aab2ba'); disc(44 + i * 56, 74, 14, '#c6ced6'); }
      break;
    case 'garage':
      for (let r = 0; r < 12; r++) rect(0, r * 14, w, 7, '#6c6c68');
      for (let i = 0; i < 4; i++) { disc(38 + i * 58, 130, 26, '#151515'); disc(38 + i * 58, 130, 11, '#9aa0a6'); }
      break;
    case 'laundry':
      for (let r = 0; r < 2; r++) for (let i = 0; i < 4; i++) { const px = 10 + i * 60, py = 22 + r * 66; rect(px, py, 52, 62, '#d8dcdc'); rect(px + 4, py + 3, 44, 9, '#5a6268'); disc(px + 26, py + 36, 21, '#aeb6bb'); disc(px + 26, py + 36, 16, '#1b2a34'); for (let j = 0; j < 4; j++) disc(px + 26 + (rnd() - 0.5) * 18, py + 39 + (rnd() - 0.5) * 14, 5, pick(['#c8372a', '#2b6c9e', '#e8c21a', '#f1ede0', '#35764a'])); }
      break;
    case 'takeout':
      for (let i = 0; i < 3; i++) { const px = 14 + i * 76; rect(px, 14, 66, 56, '#fff4d8'); rect(px, 14, 66, 12, '#a5262a'); for (let r = 0; r < 3; r++) { disc(px + 14, 35 + r * 12, 5, pick(['#c9772e', '#7a3f1d', '#3f7f2c'])); rect(px + 24, 33 + r * 12, 34, 4, '#5a2a1a'); } }
      rect(0, 108, w, 52, '#a5262a'); rect(0, 104, w, 6, '#b9bfc4'); for (let i = 0; i < 4; i++) { rect(20 + i * 54, 86, 22, 20, '#f7f3e6'); rect(22 + i * 54, 82, 18, 5, '#c8b890'); }
      break;
    case 'streetwear': case 'thrift': {
      // a rail of things on hangers, shoes or hats under it
      const cols = t === 'thrift' ? ['#8a7048', '#7a3028', '#5a7494', '#a89e88', '#4a5a48'] : ['#1c1c20', '#c4c4bc', '#4a5a48', '#8a4a32', '#243a52'];
      rect(8, 20, w - 16, 4, '#8a8f94');
      for (let i = 0; i < 12; i++) { const c = pick(cols); rect(14 + i * 19, 28, 16, 62 + rnd() * 14, c); rect(19 + i * 19, 23, 6, 8, c); }
      rect(0, 118, w, 42, t === 'thrift' ? '#6a5238' : '#3a3a3e');
      for (let i = 0; i < 6; i++) { if (t === 'thrift') { disc(24 + i * 42, 128, 10, pick(cols)); rect(10 + i * 42, 130, 28, 4, '#2a241e'); } else { rect(12 + i * 42, 130, 30, 10, pick(cols)); rect(12 + i * 42, 140, 32, 5, '#f1ede0'); } }
      break;
    }
    case 'sneaker':
      for (let r = 0; r < 3; r++) { rect(6, 52 + r * 42, w - 12, 4, '#232b3b'); for (let i = 0; i < 5; i++) { const px = 14 + i * 48, py = 30 + r * 42; rect(px, py + 14, 38, 7, '#f4f4ee'); const c = pick(['#8a3228', '#2a4a7a', '#1c1c20', '#cacac4', '#2d5a3a', '#9a8040']); rect(px + 2, py + 4, 22, 11, c); rect(px + 22, py + 9, 16, 6, c); } }
      break;
    case 'hardware':
      for (let r = 0; r < 3; r++) { rect(0, 48 + r * 42, w, 4, '#6b5238'); for (let px = 8; px < w - 22; px += 24) { rect(px, 24 + r * 42, 19, 24, pick(['#c8372a', '#2b6c9e', '#e8c21a', '#4f5a44', '#aab0b4'])); rect(px + 2, 32 + r * 42, 15, 7, '#f1ead6'); } }
      rect(20, 8, 4, 30, '#9a7448'); rect(12, 8, 20, 8, '#5a6268'); rect(60, 10, 40, 6, '#aab0b4'); rect(92, 10, 10, 18, '#8a2f1d');
      break;
    case 'smoke':
      shelves(['#e74c3c', '#ecf0f1', '#f1c40f', '#1abc9c', '#34495e'], 3, 8, 18);
      rect(150, 6, 96, 30, '#111111'); g.fillStyle = '#ff5ad0'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `400 22px ${ANTON}`; g.fillText('SNACKS', x + 198, y + 22);
      break;
  }
  // mullions and glass: a slant of sky reflected, dark frame lines
  g.fillStyle = 'rgba(210,228,240,0.14)';
  g.beginPath(); g.moveTo(x + w * 0.55, y); g.lineTo(x + w * 0.82, y); g.lineTo(x + w * 0.38, y + h); g.lineTo(x + w * 0.11, y + h); g.closePath(); g.fill();
  rect(0, 0, w, 5, '#15171a'); rect(0, h - 5, w, 5, '#15171a'); rect(0, 0, 5, h, '#15171a'); rect(w - 5, 0, 5, h, '#15171a'); rect(w / 2 - 2, 0, 4, h, '#15171a');
}

function stripes(g: CanvasRenderingContext2D, [x, y, w, h]: Rect, sh: Shop): void {
  g.fillStyle = sh.bg; g.fillRect(x, y, w, h);
  g.fillStyle = sh.fg; g.globalAlpha = 0.75;
  for (let i = 0; i < w; i += 16) g.fillRect(x + i, y, 7, h);
  g.globalAlpha = 1;
  g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(x, y + h - 5, w, 5);
}

function paintAtlas(g: CanvasRenderingContext2D): void {
  const { rects, shops } = lay();
  g.fillStyle = '#222222'; g.fillRect(0, 0, AW, AH);
  for (const sh of shops) {
    const f = rects.get(`f:${sh.id}`)!;
    signBoardOf(g, f, sh);
    const a = rects.get(`a:${sh.id}`)!;
    stripes(g, a, sh);
    const b = rects.get(`b:${sh.id}`);
    if (b) stack(g, b, sh.name.toUpperCase(), sh.bg, sh.fg);
  }
  // the windows are drawn on a 256 x 160 sheet and set down in their panel
  for (const t of TRADES) {
    const [x, y, w, h] = rects.get(`w:${t}`)!;
    g.save(); g.translate(x, y); g.scale(w / 256, h / 160); display(g, [0, 0, 256, 160], t); g.restore();
  }
  MARKET_WORDS.forEach((word, i) => {
    const [x, y, w, h] = rects.get(`m:${i}`)!;
    g.save(); g.translate(x, y); paintShopSign(g, w, h, 'sheets', { name: word, tag: '', pal: i }, 4201 + i * 97); g.restore();
  });
  for (const [key, [text, bg, fg]] of Object.entries(EXTRAS)) (key === 'chalk' ? stack : board)(g, rects.get(`x:${key}`)!, text, bg, fg);
}

/** what glows at night: the same picture, boards nearly full, windows warm but lower, awning cloth barely */
function paintGlow(g: CanvasRenderingContext2D, src: HTMLCanvasElement, scale: number): void {
  g.fillStyle = '#000000'; g.fillRect(0, 0, g.canvas.width, g.canvas.height);
  for (const [key, [x, y, w, h]] of lay().rects) {
    // a painted board, a banner and gold leaf have no lamp of their own: they only catch the street
    const lamp = !key.startsWith('f:') || LIT_KINDS.has(DEKALB_SIGNS[key.slice(2)]?.[0] ?? 'painted');
    g.globalAlpha = key.startsWith('a:') ? 0.06 : key.startsWith('w:') ? 0.55 : key.startsWith('m:') ? 0.85 : lamp ? 0.85 : 0.3;
    g.drawImage(src, x * scale, y * scale, w * scale, h * scale, x * scale / 2, y * scale / 2, w * scale / 2, h * scale / 2);
  }
  g.globalAlpha = 1;
}

const cache = new WeakMap<object, THREE.Material>();
export const NIGHT_GLOW = 0.95;

/** the one material of every DeKalb sign, window and awning */
export function dekalbMaterial(lib: IMaterialLibrary, phone: boolean): THREE.Material {
  let m = cache.get(lib);
  if (m) return m;
  if (typeof document === 'undefined') {
    m = lib.sign('DeKalb shops', '#333333', '#ffffff');
    cache.set(lib, m);
    return m;
  }
  const scale = phone ? 0.5 : 1;
  const c = document.createElement('canvas'), e = document.createElement('canvas');
  c.width = AW * scale; c.height = AH * scale;
  e.width = c.width / 2; e.height = c.height / 2;
  const g = c.getContext('2d'), eg = e.getContext('2d');
  if (!g || !eg) return lib.sign('DeKalb shops', '#333333', '#ffffff');
  const draw = (): void => { g.setTransform(scale, 0, 0, scale, 0, 0); paintAtlas(g); g.setTransform(1, 0, 0, 1, 0, 0); paintGlow(eg, c, scale); };
  draw();
  const map = new THREE.CanvasTexture(c), glow = new THREE.CanvasTexture(e);
  for (const t of [map, glow]) { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; }
  const mat = new THREE.MeshStandardMaterial({ map, roughness: 0.6, emissive: 0xffffff, emissiveMap: glow, emissiveIntensity: 0 });
  mat.name = 'lm:dekalb-atlas';
  // night follows the shared shop glass, which the material library switches
  const glass = lib.get('storefrontGlass') as THREE.MeshStandardMaterial;
  mat.onBeforeRender = (): void => { mat.emissiveIntensity = (glass.emissiveIntensity ?? 0) > 0.05 ? NIGHT_GLOW : 0; };
  // fonts load with the page: repaint once, then free the canvases after the upload
  let ready = false;
  const free = (tex: THREE.CanvasTexture, cv: HTMLCanvasElement): void => { tex.onUpdate = () => { if (ready) { tex.onUpdate = () => undefined; cv.width = 1; cv.height = 1; } }; };
  free(map, c); free(glow, e);
  const fonts = (document as Document & { fonts?: FontFaceSet }).fonts;
  if (fonts && typeof fonts.load === 'function') {
    void Promise.all([fonts.load('60px "Anton"'), fonts.load('700 40px "Barlow Condensed"'), loadSignFonts()]).then(() => {
      if (c.width === AW * scale) { draw(); map.needsUpdate = true; glow.needsUpdate = true; }
      ready = true;
    }).catch(() => { ready = true; });
  } else ready = true;
  cache.set(lib, mat);
  return mat;
}

// ----------------------------------------------------------------------------------------------- geometry

const OUT: V3 = [0, 0, -1];

/** a flat panel on the facade plane z, facing the street, showing atlas panel `key` (the site's left is the viewer's left) */
function panel(k: Kit, m: THREE.Material, key: string, x0: number, x1: number, y0: number, y1: number, z: number): void {
  // looking at the front (into +z) the viewer's left is +x, so the picture starts at x1
  k.quad(m, [x1, y0, z], [x0, y0, z], [x0, y1, z], [x1, y1, z], { hint: OUT, uv: atlasUv(key) });
}

/** a panel on a side wall x, facing `dir` (-1 or 1 along x), from z0 to z1 */
function sidePanel(k: Kit, m: THREE.Material, key: string, x: number, dir: -1 | 1, z0: number, z1: number, y0: number, y1: number): void {
  // seen from outside, the viewer's left is z0 on the -x wall and z1 on the +x wall
  const l = dir < 0 ? z0 : z1, r = dir < 0 ? z1 : z0;
  k.quad(m, [x, y0, l], [x, y0, r], [x, y1, r], [x, y1, l], { hint: [dir, 0, 0], uv: atlasUv(key) });
}

/** a small round thing (fruit, a head of kale): two caps of five sides */
function ball(k: Kit, x: number, y: number, z: number, r: number, color: number): void {
  k.cone(k.flatM, x, z, r, y, y + r, 5, { color });
  k.cone(k.flatM, x, z, r, y, y - r * 0.6, 5, { color });
}

/** a sloped stand of crates against the shopfront from x0 to x1, heaped with round goods */
function produceStand(c: BuildCtx, x0: number, x1: number, colours: number[]): void {
  const { k, rng, detail } = c;
  const wood = 0x8a6236;
  const crateW = 1.2;
  const n = Math.max(1, Math.floor((x1 - x0) / crateW));
  for (let i = 0; i < n; i++) {
    const a = x0 + i * crateW + 0.04, b = a + crateW - 0.08;
    k.box(k.flatM, a, 0, -1.25, b, 0.55, -0.3, { color: wood, noTop: true });
    k.quad(k.flatM, [a, 0.55, -1.25], [b, 0.55, -1.25], [b, 0.85, -0.3], [a, 0.85, -0.3], { hint: [0, 1, -0.4], color: 0x6b4a28 });
    const col = colours[i % colours.length];
    const rows = detail > 0 ? 3 : 2, per = detail > 0 ? 5 : 3;
    for (let r = 0; r < rows; r++) for (let j = 0; j < per; j++) {
      ball(k, a + 0.12 + j * ((b - a - 0.24) / (per - 1)) + rng.range(-0.02, 0.02), 0.63 + r * 0.095, -1.12 + r * 0.33, 0.11, col);
    }
  }
  k.solidRect(x0, -1.25, x0 + n * crateW, -0.3);
}

/** a wire shopping cart, nose toward +x */
function cart(k: Kit, x: number, z: number): void {
  const m = k.m('metalDark');
  const t = 0.035;
  const top: V3[] = [[x - 0.45, 1.0, z - 0.28], [x + 0.45, 1.0, z - 0.28], [x + 0.45, 1.0, z + 0.28], [x - 0.45, 1.0, z + 0.28]];
  const low: V3[] = [[x - 0.35, 0.55, z - 0.22], [x + 0.35, 0.55, z - 0.22], [x + 0.35, 0.55, z + 0.22], [x - 0.35, 0.55, z + 0.22]];
  for (let i = 0; i < 4; i++) { k.bar(m, top[i], top[(i + 1) % 4], t); k.bar(m, low[i], low[(i + 1) % 4], t); k.bar(m, top[i], low[i], t); k.bar(m, [low[i][0], 0.1, low[i][2]], low[i], t); }
  k.bar(m, [x - 0.55, 1.1, z - 0.3], [x - 0.55, 1.1, z + 0.3], 0.05);
  k.box(k.flatM, x - 0.57, 1.07, z - 0.3, x - 0.53, 1.14, z + 0.3, { color: 0xc0182a });
  k.solidRect(x - 0.55, z - 0.3, x + 0.45, z + 0.3);
}

/** a round cafe table with two stools */
function cafeTable(k: Kit, x: number, z: number, top: number): void {
  const m = k.m('metalDark');
  k.bar(m, [x, 0, z], [x, 0.74, z], 0.07);
  k.cyl(k.flatM, x, z, 0.36, 0.72, 0.77, 8, { color: top });
  for (const dx of [-0.6, 0.6]) { k.bar(m, [x + dx, 0, z], [x + dx, 0.46, z], 0.06); k.cyl(k.flatM, x + dx, z, 0.18, 0.44, 0.5, 6, { color: 0x2a2a2c }); }
  k.solidCircle(x, z, 0.7);
}

/** the shopfront of one shop between x0 and x1; returns where its door starts */
function front(c: BuildCtx, atlas: THREE.Material, sh: Shop, x0: number, x1: number): void {
  const { k, detail } = c;
  const dark = k.m('metalDark');
  const sx0 = x0 + 0.3, sx1 = x1 - 0.3, w = sx1 - sx0;
  if (k.far) return;
  const big = BIG.has(sh.id);
  // frame behind everything
  k.quad(dark, [sx0 - 0.08, 0, -0.03], [sx1 + 0.08, 0, -0.03], [sx1 + 0.08, 2.95, -0.03], [sx0 - 0.08, 2.95, -0.03], { hint: OUT });
  // door(s): in the middle of a long front, at one side of a narrow one
  const { dx, dw } = doorSpan(sh.id, x0, x1), dh = 2.45;
  const glass = k.m('storefrontGlass');
  // door glass shows the lit interior of the shared shop glass; a thin frame, a mid rail and a handle
  k.quad(glass, [dx, 0.05, -0.07], [dx + dw, 0.05, -0.07], [dx + dw, dh, -0.07], [dx, dh, -0.07], { hint: OUT, ru: 0.45, rv: 1 });
  for (const [a0, a1, b0, b1] of [[dx - 0.07, dx, 0, dh + 0.07], [dx + dw, dx + dw + 0.07, 0, dh + 0.07], [dx, dx + dw, dh, dh + 0.07], [dx, dx + dw, 0.98, 1.04], [dx + dw / 2 - 0.035, dx + dw / 2 + 0.035, 0, dh]])
    if (sh.id === 'dekale' && DEKALB_TODAY_ON) k.quad(k.flatM, [a0, b0, -0.085], [a1, b0, -0.085], [a1, b1, -0.085], [a0, b1, -0.085], { hint: OUT, color: 0x1f6b45 }); // DEKALB3: green doors
    else k.quad(dark, [a0, b0, -0.085], [a1, b0, -0.085], [a1, b1, -0.085], [a0, b1, -0.085], { hint: OUT });
  // window displays on either side of the door
  const spans: Array<[number, number]> = big ? [[sx0, dx - 0.15], [dx + dw + 0.15, sx1]] : [[sx0, dx - 0.15]];
  for (const [a, b] of spans) {
    if (b - a < 0.5) continue;
    const n = Math.max(1, Math.round((b - a) / 3));
    const pw = (b - a) / n;
    for (let i = 0; i < n; i++) panel(k, atlas, sh.id === 'cornerm' ? `m:${i % MARKET_WORDS.length}` : `w:${sh.trade}`, a + i * pw + 0.03, a + (i + 1) * pw - 0.03, 0.45, 2.72, -0.08);
    k.box(dark, a, 0, -0.16, b, 0.45, -0.04);
  }
  // the name board: what is read from across the street
  const bh = big ? 1.25 : Math.min(0.95, Math.max(0.6, (w + 0.3) / 7.2));
  const bw = big ? Math.min(w, bh * 8) : Math.min(w + 0.3, bh * 7.6);
  const cx = (x0 + x1) / 2;
  const by = 3.02;
  k.box(dark, cx - bw / 2 - 0.06, by - 0.04, -0.2, cx + bw / 2 + 0.06, by + bh + 0.04, -0.03);
  panel(k, atlas, `f:${sh.id}`, cx - bw / 2, cx + bw / 2, by, by + bh, -0.215);
  // a short awning under the board, its own cloth
  if (sh.awning && detail >= 0) {
    const uv = atlasUv(`a:${sh.id}`);
    const n = Math.max(1, Math.round(w / 1.6));
    const aw = w / n;
    for (let i = 0; i < n; i++) {
      const a = sx0 + i * aw, b = a + aw;
      k.quad(atlas, [a, 2.98, -0.2], [b, 2.98, -0.2], [b, 2.62, -1.0], [a, 2.62, -1.0], { hint: [0, 0.7, -0.7], uv });
      k.quad(atlas, [a, 2.62, -1.0], [b, 2.62, -1.0], [b, 2.46, -1.0], [a, 2.46, -1.0], { hint: OUT, uv });
      k.quad(atlas, [a, 2.97, -0.2], [b, 2.97, -0.2], [b, 2.61, -1.0], [a, 2.61, -1.0], { hint: [0, -0.7, 0.7], uv });
    }
  }
  // a blade sign hung at right angles, read by someone walking the pavement
  if (sh.blade) {
    const bx = x0 + 0.22, y0 = big ? 4.45 : 3.95, hh = 0.68;
    k.bar(dark, [bx, y0 + hh + 0.06, 0], [bx, y0 + hh + 0.06, -1.3], 0.05);
    sidePanel(k, atlas, `b:${sh.id}`, bx - 0.02, -1, -1.28, -0.12, y0, y0 + hh);
    sidePanel(k, atlas, `b:${sh.id}`, bx + 0.02, 1, -1.28, -0.12, y0, y0 + hh);
  }
}

/** the goods and furniture a trade puts out on the pavement */
function outside(c: BuildCtx, atlas: THREE.Material, sh: Shop, x0: number, x1: number): void {
  const { k, detail } = c;
  if (k.far) return;
  const dark = k.m('metalDark');
  const cx = (x0 + x1) / 2;
  if (sh.id === 'bravado') {
    const mid = cx;
    produceStand(c, x0 + 1.4, mid - 4.6, [0xd63a2a, 0xf08c1e, 0xf2c92e, 0x6fae2f, 0x9b2d5c]);
    produceStand(c, mid + 4.6, mid + 12.4, [0xf2c92e, 0x3f8f36, 0xd63a2a, 0xf08c1e]);
    for (let i = 0; i < 4; i++) cart(k, mid + 13.8 + i * 1.3, -0.9);
    cart(k, mid - 3.4, -2.6);
    // price posters in the windows, a second line of boards over the doors
    for (const [px, key] of [[x0 + 4, 'poster1'], [x0 + 11, 'poster2'], [x1 - 11, 'poster1'], [x1 - 4.5, 'poster2']] as const) panel(k, atlas, `x:${key}`, px - 1.4, px + 1.4, 1.75, 2.45, -0.12);
    // two repeats of the name toward the ends of the long front, so it reads from either direction
    for (const px of [x0 + 7.5, x1 - 7.5]) { k.box(dark, px - 4.06, 2.98, -0.2, px + 4.06, 4.06, -0.03); panel(k, atlas, `f:${sh.id}`, px - 4, px + 4, 3.02, 4.02, -0.215); }
  } else if (sh.id === 'dekale') {
    produceStand(c, x0 + 1.2, cx - 2.6, [0x2e6b2a, 0x4f8f2f, 0x7fb53c, 0x2e6b2a, 0xb03a2e]);
    produceStand(c, cx + 2.6, x1 - 4.4, [0x3f7f2c, 0xf08c1e, 0x6aa53a, 0x6b2d6b]);
    for (let i = 0; i < 2; i++) cart(k, x1 - 3 + i * 1.3, -0.85);
    for (const px of [x0 + 5, x1 - 6]) panel(k, atlas, 'x:poster3', px - 1.5, px + 1.5, 1.8, 2.55, -0.12);
  } else if (sh.trade === 'brazil') {
    cafeTable(k, x0 + 1.3, -1.6, 0xf2c92e);
    cafeTable(k, x0 + 3.5, -1.6, 0x1f8a48);
    // a chalk A-board by the door
    for (const dz of [-0.28, 0.28]) k.quad(atlas, [dz < 0 ? x1 - 0.15 : x1 - 0.95, 0.05, -2.2 + dz], [dz < 0 ? x1 - 0.95 : x1 - 0.15, 0.05, -2.2 + dz], [dz < 0 ? x1 - 0.95 : x1 - 0.15, 1.0, -2.2], [dz < 0 ? x1 - 0.15 : x1 - 0.95, 1.0, -2.2], { hint: [0, 0.3, dz < 0 ? -1 : 1], uv: atlasUv('x:chalk') });
    k.solidRect(x1 - 0.95, -2.5, x1 - 0.15, -1.9);
  } else if (sh.trade === 'dispensary') {
    // 21+ at the door, a velvet rope, a second line under the name
    panel(k, atlas, 'x:id21', x1 - 2.9, x1 - 0.3, 2.5, 2.96, -0.23);
    panel(k, atlas, 'x:kushsub', x0 + 0.6, x0 + 4.6, 2.42, 2.96, -0.23);
    const gold = 0xc9a227;
    for (const px of [x1 - 2.2, x1 - 0.55]) for (const pz of [-0.55, -1.75]) { k.cyl(k.flatM, px, pz, 0.05, 0, 0.98, 5, { color: gold }); k.cyl(k.flatM, px, pz, 0.14, 0, 0.05, 6, { color: gold }); }
    for (const px of [x1 - 2.2, x1 - 0.55]) k.box(k.flatM, px - 0.03, 0.82, -1.75, px + 0.03, 0.9, -0.55, { color: 0x8a1030 });
  } else if (sh.trade === 'garage') {
    for (let i = 0; i < 3; i++) k.cyl(k.flatM, x0 + 1.1, -0.7, 0.42, i * 0.24, i * 0.24 + 0.2, 9, { color: 0x17171a });
    k.solidCircle(x0 + 1.1, -0.7, 0.45);
  } else if ((sh.trade === 'diner' || sh.trade === 'coffee' || sh.trade === 'pizza') && detail > 0 && x1 - x0 > 7) {
    cafeTable(k, x0 + 1.4, -1.3, 0xc9c2b0);
  } else if (sh.trade === 'deli' && detail > 0) {
    // an ice chest and a crate by the window
    k.box(k.flatM, x0 + 0.4, 0, -0.85, x0 + 1.7, 0.95, -0.2, { color: 0xe8eef2 });
    k.box(k.flatM, x0 + 0.5, 0.7, -0.87, x0 + 1.6, 0.85, -0.85, { color: 0x2455a4 });
    k.solidRect(x0 + 0.4, -0.85, x0 + 1.7, -0.2);
  }
}

/**
 * A kit turned a quarter: what is built in it stands on the side wall x = 0, facing -x, with its own x running from `z1` up toward the
 * avenue. Triangles and colliders go into `base`, so the side front adds no material and no draw of its own.
 */
class SideKit extends Kit {
  constructor(private readonly base: Kit, private readonly wallX: number, private readonly z1: number) { super(base.lib, base.frame, base.id, base.far); }
  private at(p: V3): V3 { return [this.wallX + p[2], p[1], this.z1 - p[0]]; }
  override tri(mat: THREE.Material, a: V3, b: V3, c: V3, o?: { hint?: V3; color?: number; uv?: [number, number][] }): void {
    this.base.tri(mat, this.at(a), this.at(b), this.at(c), { ...o, hint: o?.hint && [o.hint[2], o.hint[1], -o.hint[0]] });
  }
  override solidPoly(pts: ReadonlyArray<readonly [number, number]>): void { this.base.solidPoly(pts.map(([x, z]): [number, number] => [this.wallX + z, this.z1 - x])); }
  override solidCircle(x: number, z: number, r: number): void { this.base.solidCircle(this.wallX + z, this.z1 - x, r); }
}

/** the corner deli's pavement: ice, crates of fruit, a stack of milk crates and two boards in the window. The middle, where the mission is given, stays clear. */
function troopOutside(k: Kit, atlas: THREE.Material, w: number, detail: number): void {
  if (k.far) return;
  panel(k, atlas, 'x:open25', w - 1.62, w - 0.42, 2.16, 2.4, -0.1);
  panel(k, atlas, 'x:chopped', 0.6, 2.9, 2.2, 2.62, -0.1);
  // the ice freezer: white chest, blue band, dark lid seam
  k.box(k.flatM, 0.45, 0.08, -0.95, 1.95, 1.28, -0.22, { color: 0xe4eaee });
  k.box(k.flatM, 0.43, 0.62, -0.97, 1.97, 1.0, -0.21, { color: 0x2a5fa8 });
  k.box(k.flatM, 0.45, 0, -0.9, 1.95, 0.08, -0.25, { color: 0x2b2c2e, noTop: true });
  k.solidRect(0.45, -0.95, 1.95, -0.22);
  // fruit on two crates
  const cols = [0xf08c1e, 0xd9b52a];
  for (let i = 0; i < 2; i++) {
    const a = 2.25 + i * 0.95, b = a + 0.85;
    k.box(k.flatM, a, 0, -0.95, b, 0.55, -0.24, { color: 0x8a6236, noTop: true });
    k.quad(k.flatM, [a, 0.52, -0.95], [b, 0.52, -0.95], [b, 0.74, -0.24], [a, 0.74, -0.24], { hint: [0, 1, -0.4], color: 0x6b4a28 });
    const per = detail > 0 ? 4 : 3;
    for (let r = 0; r < 2; r++) for (let j = 0; j < per; j++) ball(k, a + 0.12 + (j * 0.61) / (per - 1), 0.62 + r * 0.1, -0.78 + r * 0.32, 0.1, cols[i]);
  }
  k.solidRect(2.25, -0.95, 4.05, -0.24);
  if (detail > 0) for (let i = 0; i < 3; i++) k.box(k.flatM, w - 0.2, i * 0.29, -0.55, w + 0.15, i * 0.29 + 0.27, -0.15, { color: [0x2455a4, 0xb3261a, 0x2455a4][i] });
}

/** what stands proud of the front or breaks the roof line, and the small things that are never quite straight */
function dress(c: BuildCtx, b: Building, H: number, GH: number, FH: number, depth: number, wall: THREE.Material, tint: number): void {
  const { k, detail, rng } = c;
  if (k.far) return;
  const dark = k.m('metalDark'), cornice = k.m('cornice');
  const bw = b.x1 - b.x0, mid = (b.x0 + b.x1) / 2;
  if (b.style === 'siding') for (let y = GH + 0.3; y < H - 0.4; y += detail > 0 ? 0.42 : 0.84) k.box(k.flatM, b.x0, y, -0.02, b.x1, y + 0.035, 0, { color: 0x6d6a63, noTop: true });
  if (b.style === 'stone') for (let y = GH + FH; y < H - 0.5; y += FH) band(k, cornice, b.x0, 0, b.x1, 0, y - 0.35, 0.18, 0.08, [0, -1]);
  if (b.roof === 'stepped') {
    const n = 5, sw = bw / n;
    for (let i = 0; i < n; i++) { const h = [0.35, 0.75, 1.25, 0.75, 0.35][i]; k.box(wall, b.x0 + i * sw, H, 0, b.x0 + (i + 1) * sw, H + h, 0.35, { color: tint }); k.box(k.flatM, b.x0 + i * sw, H + h, -0.06, b.x0 + (i + 1) * sw, H + h + 0.09, 0.4, { color: 0xb9b2a0 }); }
  } else if (b.roof === 'pediment') {
    const top = H + Math.min(1.5, bw * 0.18);
    k.tri(wall, [b.x0, H, -0.04], [b.x1, H, -0.04], [mid, top, -0.04], { hint: OUT, color: tint });
    k.bar(cornice, [b.x0, H, -0.08], [mid, top, -0.08], 0.22);
    k.bar(cornice, [mid, top, -0.08], [b.x1, H, -0.08], 0.22);
  }
  if (b.bay && b.floors > 1) {
    // a three-sided bay standing out over the shop, a window in each face
    const a = mid - Math.min(1.5, bw * 0.3), z = mid + Math.min(1.5, bw * 0.3), y0 = GH + 0.15, y1 = H - 0.8;
    k.prism(wall, [[a, 0], [a + 0.5, -0.65], [z - 0.5, -0.65], [z, 0]], y0, y1, { color: tint });
    const glass = k.m('window', 0);
    for (let f = 0; f < b.floors - 1; f++) { const y = GH + 0.7 + f * FH; k.quad(glass, [a + 0.62, y, -0.68], [z - 0.62, y, -0.68], [z - 0.62, y + 1.8, -0.68], [a + 0.62, y + 1.8, -0.68], { hint: OUT, ru: 1, rv: 1 }); }
    for (const y of [y0 - 0.12, y1]) k.box(k.flatM, a - 0.05, y, -0.75, z + 0.05, y + 0.14, 0, { color: 0x8f8676 });
  }
  if (b.escape && b.floors > 2 && detail > 0) {
    const a = b.x0 + bw * 0.18, z = b.x0 + bw * 0.82;
    for (let f = 1; f < b.floors; f++) {
      const y = GH + (f - 1) * FH + 0.55;
      k.box(dark, a, y, -1.0, z, y + 0.07, -0.05, { bottom: true });
      for (const ry of [0.55, 1.0]) k.bar(dark, [a, y + ry, -1.0], [z, y + ry, -1.0], 0.04);
      for (let x = a; x <= z + 0.01; x += (z - a) / 4) k.bar(dark, [x, y, -1.0], [x, y + 1.0, -1.0], 0.035);
      // the stair down to the landing below, alternating sides
      if (f > 1) k.bar(dark, [f % 2 ? a + 0.2 : z - 0.2, y, -0.55], [f % 2 ? z - 0.6 : a + 0.6, y - FH, -0.55], 0.12);
    }
  }
  // window units and a sheet of plywood, never two the same
  if (b.floors > 1 && !b.escape) {
    const cols = Math.max(1, Math.floor(bw / 2.4));
    for (let f = 0; f < b.floors - 1; f++) for (let i = 0; i < cols; i++) {
      const roll = rng.next();
      if (roll > 0.22) continue;
      const x = b.x0 + ((i + 0.5) * bw) / cols + rng.range(-0.15, 0.15), y = GH + (b.style === 'modern' ? 0.45 : 0.75) + f * FH;
      if (roll < 0.035) k.box(k.flatM, x - 0.5, y + 0.05, -0.12, x + 0.5, y + 1.7, -0.07, { color: 0x9c7b4f });
      else k.box(k.flatM, x - 0.34, y - 0.02, -0.34, x + 0.34, y + 0.4, -0.05, { color: roll < 0.14 ? 0xb8bbb6 : 0x8d8f8a, bottom: true });
    }
  }
  // a downpipe with its rust run, and one patch of newer mortar or paint over an old tag
  if (detail > 0 && b.floors > 1) {
    const px = b.x1 - 0.18;
    k.bar(dark, [px, 3.9, -0.09], [px, H - 0.2, -0.09], 0.09);
    const x = b.x0 + rng.range(0.3, Math.max(0.4, bw - 1.6)), y = rng.range(GH + 0.1, Math.max(GH + 0.2, H - 2));
    k.quad(k.flatM, [x, y, -0.012], [x + rng.range(0.5, 1.3), y, -0.012], [x + 1.0, y + rng.range(0.25, 0.55), -0.012], [x + 0.1, y + 0.4, -0.012], { hint: OUT, color: rng.chance(0.5) ? 0x8a8276 : 0x74564a });
  }
  if (b.tank && detail > 0) {
    const x = mid - 1, z = Math.min(depth * 0.55, depth - 2.5);
    for (const dx of [-1, 1]) for (const dz of [-1, 1]) k.bar(dark, [x + dx * 0.9, H, z + dz * 0.9], [x + dx * 0.9, H + 2.1, z + dz * 0.9], 0.12);
    k.cyl(k.flatM, x, z, 1.35, H + 2.1, H + 4.6, 10, { color: 0x6e5a46 });
    k.cone(k.flatM, x, z, 1.5, H + 4.6, H + 5.5, 10, { color: 0x4a423a, rot: 0 });
  }
}

/** floors above the shops: windows in the rhythm of the lot's width and age, a cornice or a flat modern parapet */
function upper(c: BuildCtx, b: Building, H: number, GH: number, FH: number): void {
  const { k, detail } = c;
  const bw = b.x1 - b.x0;
  const cornice = k.m('cornice'), trim = k.m('limestone');
  if (b.floors > 1) {
    const modern = b.style === 'modern';
    const pitch = modern ? Math.max(3, bw / Math.max(2, Math.round(bw / 3.4))) : Math.max(1.8, bw / Math.max(2, Math.round(bw / 2.1)));
    windowBand(k, { x0: b.x0, z0: 0, dx: 1, dz: 0, len: bw, out: [0, -1], y0: GH + (modern ? 0.45 : 0.75), floors: b.floors - 1, floorH: FH, w: modern ? 2.1 : 1.05, h: modern ? 2.2 : 1.85, pitch, margin: 0.35, trim: modern ? null : trim, detail, variant: () => 0 });
    band(k, cornice, b.x0, 0, b.x1, 0, GH - 0.1, 0.28, 0.18, [0, -1]);
    if (modern) {
      for (let f = 2; f < b.floors; f++) band(k, trim, b.x0, 0, b.x1, 0, GH + (f - 1) * FH - 0.1, 0.14, 0.05, [0, -1]);
      band(k, k.m('metalDark'), b.x0, 0, b.x1, 0, H - 0.25, 0.25, 0.12, [0, -1]);
    } else {
      band(k, cornice, b.x0, 0, b.x1, 0, H - 0.75, 0.75, 0.45, [0, -1]);
      if (detail > 0 && !k.far) for (let x = b.x0 + 0.3; x < b.x1 - 0.4; x += 0.8) k.box(cornice, x, H - 1.05, -0.22, x + 0.18, H - 0.75, 0);
    }
  } else {
    band(k, cornice, b.x0, 0, b.x1, 0, H - 0.3, 0.3, 0.14, [0, -1]);
  }
}

export function* buildDekalb(c: BuildCtx): Generator<void> {
  const { k, row, detail, rng } = c;
  if (row.look.run) { yield* buildFacadeRun(c); return; } // DEKALB3: Petiski and the grey house
  const buildings = DEKALB_BUILDINGS.get(row.id) ?? [];
  const atlas = k.far ? k.flatM : dekalbMaterial(k.lib, detail === 0);
  const brick = k.m('brickRed', 0), painted = k.m('brickPainted', 0), roof = k.m('tarRoof', 1);
  const GH = 4.55, FH = 3.15;
  yield;
  for (const b of buildings) {
    const H = b.floors <= 1 ? 4.7 : GH + (b.floors - 1) * FH + 0.6;
    const depth = Math.min(row.site.d - 0.5, b.depth);
    const wall = b.style === 'brick' ? brick : b.style === 'stone' ? k.m('limestone') : painted;
    k.box(wall, b.x0, 0, 0, b.x1, H, depth, { top: roof, color: colorOf(b.tint) });
    k.solidRect(b.x0, 0, b.x1, depth);
    upper(c, b, H, GH, FH);
    dress(c, b, H, GH, FH, depth, wall, colorOf(b.tint));
    // roof furniture: a bulkhead or cooling units
    if (!k.far && detail > 0) {
      const n = b.x1 - b.x0 > 20 ? 4 : 1;
      for (let i = 0; i < n; i++) {
        const x = b.x0 + 1 + ((b.x1 - b.x0 - 4) * (i + 0.5)) / n, z = rng.range(depth * 0.3, depth * 0.7);
        k.box(k.flatM, x, H, z, x + 2.2, H + 0.9, z + 1.6, { color: 0x9da3a6 });
      }
    }
    // shopfronts, side by side along the lot
    const total = b.shops.reduce((a, s) => a + (s.share ?? 1), 0);
    let x = b.x0;
    for (const sh of b.shops) {
      const w = ((b.x1 - b.x0) * (sh.share ?? 1)) / total;
      front(c, atlas, sh, x, x + w);
      outside(c, atlas, sh, x, x + w);
      x += w;
    }
    // the corner shop also shows its name and a window on the side street
    if (b.corner && !k.far) {
      const sh = b.corner === 'x0' ? b.shops[0] : b.shops[b.shops.length - 1];
      const sx = b.corner === 'x0' ? b.x0 : b.x1, dir = b.corner === 'x0' ? -1 : 1;
      const at = sx + dir * 0.09;
      sidePanel(k, atlas, `f:${sh.id}`, at, dir, 0.6, 6.2, 3.02, 3.77);
      sidePanel(k, atlas, `w:${sh.trade}`, at, dir, 0.7, 3.4, 0.45, 2.72);
      sidePanel(k, atlas, `w:${sh.trade}`, at, dir, 3.5, 6.2, 0.45, 2.72);
      if (b.floors > 1) windowBand(k, { x0: sx, z0: 0, dx: 0, dz: 1, len: depth, out: [dir, 0], y0: GH + 0.75, floors: b.floors - 1, floorH: FH, w: 1.2, h: 1.85, pitch: 3, margin: 1, trim: null, detail, variant: () => 0 });
    }
    // FACADE2: a side wall on a side street with no shop front in it still has windows (the start corner was one bare sheet)
    if (b.flank && !k.far) {
      const sx = b.flank === 'x0' ? b.x0 : b.x1, out: [number, number] = [b.flank === 'x0' ? -1 : 1, 0], trim = k.m('limestone');
      if (b.floors > 1) windowBand(k, { x0: sx, z0: 0, dx: 0, dz: 1, len: depth, out, y0: GH + 0.75, floors: b.floors - 1, floorH: FH, w: 1.05, h: 1.85, pitch: 3.1, margin: 1.1, trim, detail, variant: () => 0, skip: (i, f) => i === 2 && f === 0 });
      // two high windows toward the back; the front five metres stay clear (a door may stand there)
      windowBand(k, { x0: sx, z0: 6.4, dx: 0, dz: 1, len: depth - 6.4, out, y0: 1.5, floors: 1, floorH: FH, w: 0.95, h: 1.4, pitch: 3.6, margin: 0.8, trim, detail, variant: () => 0 });
      band(k, k.m('cornice'), sx, 0, sx, depth, GH - 0.1, 0.22, 0.1, out);
      band(k, k.m('cornice'), sx, 0, sx, depth, H - 0.6, 0.6, 0.2, out);
    }
    // far: the same flank as flat dark panes (the box stands for the first seconds of a game, 3 m from the player)
    if (b.flank && k.far) {
      const x = b.flank === 'x0' ? b.x0 - 0.04 : b.x1 + 0.04, hint: V3 = [b.flank === 'x0' ? -1 : 1, 0, 0];
      for (let f = 0; f < b.floors - 1; f++) for (let z = 1.4; z + 1.05 < depth - 1; z += 3.1) {
        const y = GH + 0.75 + f * FH;
        k.quad(k.flatM, [x, y, z], [x, y, z + 1.05], [x, y + 1.85, z + 1.05], [x, y + 1.85, z], { hint, color: 0x3a4550 });
      }
      // the grey foot of the wall and the two high windows of the near build, what is at eye level from the doorstep
      k.quad(k.flatM, [x, 0, 0.05], [x, 0, depth], [x, 1.35, depth], [x, 1.35, 0.05], { hint, color: 0x6d6f68 });
      const xo = x + (b.flank === 'x0' ? -0.03 : 0.03);
      for (let z = 7.2; z + 0.95 < depth - 0.8; z += 3.6) k.quad(k.flatM, [xo, 1.5, z], [xo, 1.5, z + 0.95], [xo, 2.9, z + 0.95], [xo, 2.9, z], { hint, color: 0x3a4550 });
    }
    if (b.side) {
      const w = b.side.z1 - b.side.z0, sk = new SideKit(k, b.x0, b.side.z1);
      front({ ...c, k: sk }, atlas, b.side.shop, 0, w);
      troopOutside(sk, atlas, w, detail);
    }
    yield;
  }
}
