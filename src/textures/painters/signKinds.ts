/**
 * SIGNS2: twelve kinds of shop sign, painted in code in the project's two fonts (Anton, Barlow Condensed) plus a dot-matrix
 * alphabet of our own. No logo, no lookalike of a real brand or of any game's sign. Every word drawn goes through `put` or a
 * per-letter layout that fits its box, so no lettering can run off its board (a test paints every kind and checks).
 *
 * The painters draw into (0, 0, w, h) of one atlas tile. Kinds that are lit at night are drawn on the storefront LIT sheet,
 * where the picture itself is the glow: what is painted dark stays dark after sunset (dead letters, unlit neon glass).
 */
import { Rng } from '@/core/Rng';

export type SignKind = 'lightbox' | 'painted' | 'channel' | 'awning' | 'neon' | 'led' | 'gold' | 'blade' | 'banner' | 'letters' | 'sheets' | 'planks';

export const SIGN_KINDS: readonly SignKind[] = ['lightbox', 'painted', 'channel', 'awning', 'neon', 'led', 'gold', 'blade', 'banner', 'letters', 'sheets', 'planks'];

/** Kinds drawn on the lit sheet (they glow after dark). */
export const LIT_KINDS: ReadonlySet<SignKind> = new Set<SignKind>(['lightbox', 'channel', 'neon', 'led', 'blade', 'letters', 'sheets', 'planks']);

export interface SignArt {
  /** the shop's name (no tagline) */
  name: string;
  /** a second line: the tagline, or the trade */
  tag: string;
  /** the trade ('pizzeria', 'bodega', ...): picks the painted goods and the small print */
  trade?: string;
  /** which of the kind's colourways */
  pal: number;
  /** [ground, lettering, accent] of a shop whose colours are fixed (described places); else the kind's colourway */
  colors?: readonly [string, string, string];
}

const ANTON = '"Anton", Impact, "Arial Narrow", sans-serif';
const BARLOW = '"Barlow Condensed", "Arial Narrow", sans-serif';

type G = CanvasRenderingContext2D;

/** [ground, lettering, accent] per kind: sun-faded, earned accents (DIRECTION.md). */
export const PALETTES: Record<SignKind, readonly (readonly [string, string, string])[]> = {
  lightbox: [['#e8e1c8', '#8e1b1b', '#d9a324'], ['#cfe0e4', '#163a63', '#c2412c'], ['#f0dca0', '#1f4d2b', '#b3261a'], ['#e6e6de', '#1b1b1f', '#c8372a'], ['#b9332c', '#fff1cf', '#f2c230']],
  painted: [['#2f4f46', '#efe3bd', '#b5532e'], ['#7a2e24', '#f2e2bd', '#1d1a17'], ['#d9c69a', '#3a2418', '#8a2f1d'], ['#27364f', '#e9dcc0', '#c99a2e'], ['#c58a2a', '#211a12', '#f4ecd2']],
  channel: [['#2a2d30', '#e8483a', '#f2f0e6'], ['#23262b', '#f2f0e6', '#4aa3d8'], ['#2b2a27', '#f2c94c', '#f2f0e6'], ['#1f2a26', '#6fd08a', '#f2f0e6']],
  awning: [['#8a3b32', '#efe6cf', '#c99a2e'], ['#38584a', '#ece4c8', '#b5532e'], ['#3d4f6b', '#e9e2cc', '#c2462f'], ['#9a7a3a', '#221c12', '#f0e8d0']],
  neon: [['#14121a', '#ff5a8a', '#59d8ff'], ['#101418', '#6ff0b0', '#ffd257'], ['#181014', '#ffb347', '#ff5a5a'], ['#0f1020', '#8fb4ff', '#ff79d8']],
  led: [['#0b0b0c', '#ff3b2f', '#e8e3d4'], ['#0b0b0c', '#ffb02e', '#cfe0e4'], ['#0b0b0c', '#ff3b2f', '#f2d36a']],
  gold: [['#111312', '#d9b25a', '#6b5326'], ['#10231b', '#e2c06a', '#7a6030'], ['#241016', '#d8b766', '#6e5128']],
  blade: [['#efe6cd', '#7a1f1f', '#1d1a17'], ['#1f3a5f', '#f4ead0', '#e3a33a'], ['#e3b23c', '#21180c', '#8a2f1d'], ['#2e2e33', '#f0ead8', '#5fbf7a']],
  banner: [['#f1efe6', '#c0231c', '#1d3f7a'], ['#f2d94a', '#15120e', '#c0231c'], ['#1f5fae', '#ffffff', '#f2d94a'], ['#c0231c', '#fff6dd', '#15120e']],
  letters: [['#e9e6da', '#17171a', '#c0231c'], ['#d8dde0', '#1d3f7a', '#15120e'], ['#1b1c1f', '#f1efe6', '#f2b62e']],
  // planks: [the dark board, its white capitals, the badge]
  planks: [['#1b1a19', '#f4f2ea', '#c9a24a']],
  // sheets: [packet band one, the slab lettering, packet band two]
  sheets: [['#5a2a86', '#ffd23f', '#f09a20'], ['#e8901c', '#ffe14a', '#6a2f92']],
};

/** What the box says besides the name: the "too much text" of a light box, by trade. */
const GOODS: Record<string, string> = {
  bodega: 'HOT COFFEE  ·  HEROES  ·  COLD DRINKS  ·  LOTTO  ·  ATM  ·  EBT',
  grocery: 'FRUIT  ·  PLANTAINS  ·  MILK  ·  EGGS  ·  FLOWERS  ·  EBT',
  deli: 'BACON EGG & CHEESE  ·  COLD CUTS  ·  ROLLS  ·  SOUP (SOMETIMES)',
  pizzeria: 'SLICES  ·  WHOLE PIES  ·  HEROES  ·  GARLIC KNOTS',
  chinese: 'LUNCH SPECIAL  ·  WINGS  ·  FRIED RICE  ·  WE DELIVER',
  chicken: 'WINGS  ·  WHITING  ·  BISCUITS  ·  FRIES',
  halal: 'CHICKEN OVER RICE  ·  GYRO  ·  BOTH SAUCES',
  dollar: 'PARTY HATS  ·  MOPS  ·  PHONE CASES  ·  TUPPER-ISH',
  laundromat: 'WASH  ·  DRY  ·  FOLD  ·  SOAP EXTRA  ·  QUARTERS',
  pharmacy: 'PRESCRIPTIONS  ·  COUGH DROPS  ·  CANES  ·  CARDS',
  phoneRepair: 'SCREENS  ·  BATTERIES  ·  UNLOCK  ·  CASES',
  cashing: 'CHECKS  ·  MONEY ORDERS  ·  NOTARY  ·  ID PLEASE',
};
const goodsLine = (t: string | undefined): string => GOODS[t ?? ''] ?? 'WE HAVE IT  ·  ASK INSIDE  ·  NO, THE OTHER ONE';
/** Phone-less nonsense painted small. */
const ASIDES = ['WE HAVE IT', 'ASK FOR SAL', 'SINCE BEFORE', 'NO, REALLY', 'COME IN ANYWAY', 'SAL IS BACK', 'ALSO KEYS', 'NOT THE OTHER ONE', 'BACK IN 5'];
const OLD_TRADES = ['SHOE REPAIR', 'VIDEO RENTAL', 'PAGERS & BEEPERS', 'TAILOR', 'TRAVEL AGENCY', 'TV REPAIR', 'PHOTO IN 1 HOUR', 'TYPEWRITERS'];

// ---------------------------------------------------------------------------------------------- text helpers

/** Largest font (<= maxPx) at which `text` is no wider than maxW. Returns the px. */
function fit(g: G, text: string, maxW: number, maxPx: number, family: string, weight: string): number {
  let px = Math.max(4, Math.floor(maxPx));
  g.font = `${weight} ${px}px ${family}`;
  const m = g.measureText(text).width;
  if (m > maxW) { px = Math.max(4, Math.floor((px * maxW) / m)); g.font = `${weight} ${px}px ${family}`; }
  while (px > 4 && g.measureText(text).width > maxW) { px -= 1; g.font = `${weight} ${px}px ${family}`; }
  return px;
}

/** centred (or aligned) text that fits maxW; returns the px used */
function put(g: G, text: string, x: number, y: number, maxW: number, maxPx: number, color: string, family = ANTON, weight = '400', align: CanvasTextAlign = 'center'): number {
  const px = fit(g, text, maxW, maxPx, family, weight);
  g.textAlign = align;
  g.textBaseline = 'middle';
  g.fillStyle = color;
  g.fillText(text, x, y);
  return px;
}

/** split a long name into two balanced lines when one line would come out under `minPx` */
function lines(g: G, text: string, maxW: number, maxPx: number, minPx: number, family = ANTON): string[] {
  const words = text.split(' ');
  if (words.length < 2 || fit(g, text, maxW, maxPx, family, '400') >= minPx) return [text];
  let best = 1, bd = 1e9;
  for (let i = 1; i < words.length; i++) { const d = Math.abs(words.slice(0, i).join(' ').length - words.slice(i).join(' ').length); if (d < bd) { bd = d; best = i; } }
  return [words.slice(0, best).join(' '), words.slice(best).join(' ')];
}

/** the name, one or two lines, filling the box; `draw` paints one line */
function nameBlock(g: G, text: string, x: number, y: number, bw: number, bh: number, family: string, draw: (line: string, lx: number, ly: number, px: number) => void): void {
  const ls = lines(g, text, bw, bh, bh * 0.55, family);
  const lh = bh / ls.length;
  const px = Math.min(...ls.map((l) => fit(g, l, bw, lh * 0.94, family, '400')));
  g.font = `400 ${px}px ${family}`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  ls.forEach((l, i) => { g.font = `400 ${px}px ${family}`; draw(l, x, y + lh * (i + 0.5), px); });
}

const fill = (g: G, c: string, x: number, y: number, w: number, h: number): void => { g.fillStyle = c; g.fillRect(x, y, w, h); };
const alpha = (g: G, a: number, f: () => void): void => { const o = g.globalAlpha; g.globalAlpha = o * a; f(); g.globalAlpha = o; };
const disc = (g: G, x: number, y: number, r: number, c: string): void => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); };

/** dirt running down and sun bleaching at the top */
function wear(g: G, w: number, h: number, rng: Rng, amount = 1): void {
  alpha(g, 0.1 * amount, () => fill(g, '#fff6e0', 0, 0, w, h * 0.35));
  for (let i = 0; i < 16; i++) alpha(g, rng.range(0.05, 0.16) * amount, () => fill(g, '#2a2116', rng.range(0, w - 3), 0, rng.range(1, h * 0.05), rng.range(h * 0.15, h * 0.9)));
  for (let i = 0; i < 60; i++) alpha(g, 0.22 * amount, () => fill(g, rng.chance(0.5) ? '#1c160f' : '#e9e2d0', rng.range(0, w - 3), rng.range(0, h - 3), rng.range(1, 3), rng.range(1, 3)));
}

// ---------------------------------------------------------------------------------------------- painted goods

/** a lump of stock-photo food, glossy and a little too perfect; drawn in the box centred on (x, y), size s */
function food(g: G, trade: string | undefined, x: number, y: number, s: number): void {
  const blob = (cx: number, cy: number, rx: number, ry: number, c: string): void => { g.save(); g.translate(x + cx * s, y + cy * s); g.scale(rx * s, ry * s); disc(g, 0, 0, 1, c); g.restore(); };
  alpha(g, 0.55, () => blob(0, 0, 0.62, 0.55, '#fffdf0'));
  blob(0, 0.28, 0.5, 0.1, 'rgba(0,0,0,0.25)');
  if (trade === 'pizzeria') {
    blob(0, 0, 0.46, 0.4, '#c98a3a'); blob(0, -0.01, 0.39, 0.33, '#f1cf62');
    for (const [a, b] of [[-0.2, -0.1], [0.14, -0.17], [0.2, 0.08], [-0.08, 0.14], [0.0, -0.02]]) blob(a, b, 0.075, 0.065, '#b02a1c');
  } else if (trade === 'coffee' || trade === 'bakery') {
    fill(g, '#f4efe2', x - 0.2 * s, y - 0.22 * s, 0.4 * s, 0.48 * s); fill(g, '#7a4a2a', x - 0.2 * s, y - 0.06 * s, 0.4 * s, 0.18 * s); blob(0, -0.23, 0.22, 0.05, '#4a2a16');
    for (let i = 0; i < 3; i++) alpha(g, 0.7, () => blob(-0.1 + i * 0.1, -0.34 - (i % 2) * 0.05, 0.03, 0.09, '#ffffff'));
  } else if (trade === 'grocery') {
    for (const [a, b, c] of [[-0.22, 0.1, '#d23a2a'], [0.02, 0.12, '#e8a020'], [0.24, 0.1, '#6fae2f'], [-0.1, -0.12, '#f2d23a'], [0.14, -0.12, '#d23a2a']] as const) { blob(a, b, 0.15, 0.15, c); blob(a - 0.05, b - 0.06, 0.04, 0.035, '#fff6d0'); }
  } else if (trade === 'chicken' || trade === 'chinese' || trade === 'halal' || trade === 'caribbean') {
    blob(0, 0.14, 0.46, 0.2, '#eae4d4'); blob(0, 0.08, 0.36, 0.13, '#e8c34a');
    for (const [a, b] of [[-0.17, -0.05], [0.1, -0.1], [0.19, 0.06]]) { blob(a, b, 0.16, 0.13, '#a85a1e'); blob(a - 0.03, b - 0.04, 0.09, 0.06, '#d98a32'); }
  } else {
    // the hero sandwich and its soda
    blob(-0.08, 0.14, 0.42, 0.13, '#b9772e'); blob(-0.08, 0.07, 0.43, 0.06, '#5a9a34'); blob(-0.08, 0.03, 0.4, 0.05, '#c8372a'); blob(-0.08, -0.01, 0.4, 0.05, '#f2c84a'); blob(-0.08, -0.1, 0.41, 0.14, '#d99a42');
    for (let i = 0; i < 6; i++) blob(-0.32 + i * 0.1, -0.16 + (i % 2) * 0.04, 0.012, 0.012, '#f8e4b0');
    fill(g, '#c0302a', x + 0.3 * s, y - 0.3 * s, 0.17 * s, 0.56 * s); fill(g, '#f4efe2', x + 0.3 * s, y - 0.12 * s, 0.17 * s, 0.12 * s); fill(g, '#dcdcd6', x + 0.36 * s, y - 0.42 * s, 0.025 * s, 0.14 * s);
  }
}

// ---------------------------------------------------------------------------------------------- dot matrix (our own 5 x 7)

const DOT: Record<string, string> = {
  A: '7E1111117E', B: '7F49494936', C: '3E41414122', D: '7F4141221C', E: '7F49494941', F: '7F09090901', G: '3E4149497A', H: '7F0808087F', I: '00417F4100', J: '2040413F01', K: '7F08142241', L: '7F40404040', M: '7F020C027F',
  N: '7F0408107F', O: '3E4141413E', P: '7F09090906', Q: '3E4151215E', R: '7F09192946', S: '4649494931', T: '01017F0101', U: '3F4040403F', V: '1F2040201F', W: '3F4038403F', X: '6314081463', Y: '0708700807', Z: '6151494543',
  0: '3E5149453E', 1: '00427F4000', 2: '4261514946', 3: '2141454B31', 4: '1814127F10', 5: '2745454539', 6: '3C4A494930', 7: '0171090503', 8: '3649494936', 9: '064949291E',
  '&': '3649552250', "'": '0005030000', '.': '0060600000', '-': '0808080808', $: '242A7F2A12', '!': '00005F0000', '?': '0201510906', ',': '0050300000', '·': '0000180000', '(': '001C224100', ')': '0041221C00', '/': '2010080402', ':': '0036360000',
};

/** a string in dots across the box; unlit dots show faintly, as on a real board */
function dots(g: G, text: string, x: number, y: number, bw: number, bh: number, color: string): void {
  const t = text.toUpperCase();
  const cols = Math.max(1, t.length * 6 - 1);
  const p = Math.min(bw / cols, bh / 7);
  const x0 = x + (bw - cols * p) / 2, y0 = y + (bh - 7 * p) / 2, d = Math.max(1, p * 0.78);
  for (let i = 0; i < t.length; i++) {
    const hex = DOT[t[i]];
    for (let c = 0; c < 5; c++) {
      const bits = hex ? parseInt(hex.slice(c * 2, c * 2 + 2), 16) : 0;
      for (let r = 0; r < 7; r++) fill(g, (bits >> r) & 1 ? color : '#2a1210', x0 + (i * 6 + c) * p, y0 + r * p, d, d);
    }
  }
}

// ---------------------------------------------------------------------------------------------- letters one by one

/** widths of each character at the current font, scaled so the whole line fits maxW; returns the px */
function charRun(g: G, text: string, maxW: number, maxPx: number, family: string, gap: number): { px: number; widths: number[]; total: number } {
  let px = Math.max(4, Math.floor(maxPx));
  for (;;) {
    g.font = `400 ${px}px ${family}`;
    const widths = [...text].map((c) => g.measureText(c).width + px * gap);
    const total = widths.reduce((a, b) => a + b, 0);
    if (total <= maxW || px <= 4) return { px, widths, total };
    px = Math.min(px - 1, Math.max(4, Math.floor((px * maxW) / total)));
  }
}

// ---------------------------------------------------------------------------------------------- the ten kinds

type Paint = (g: G, w: number, h: number, a: SignArt, c: readonly [string, string, string], rng: Rng) => void;

/** 1: backlit vinyl box: stock-photo food at one end or both, the name, and far too much text */
const lightbox: Paint = (g, w, h, a, [bg, fg, acc], rng) => {
  fill(g, bg, 0, 0, w, h);
  for (let i = 0; i < 7; i++) alpha(g, 0.035, () => fill(g, '#ffffff', w * (0.1 + i * 0.04), h * i * 0.035, w * (0.8 - i * 0.08), h * (1 - i * 0.07)));
  const fw = Math.min(h * 1.05, w * 0.22);
  const both = w > h * 4.5;
  food(g, a.trade, fw * 0.55, h * 0.45, fw * 0.9);
  if (both) food(g, a.trade === 'pizzeria' ? 'pizzeria' : 'coffee', w - fw * 0.55, h * 0.45, fw * 0.85);
  const x0 = fw * 1.08, x1 = both ? w - fw * 1.08 : w - h * 0.12;
  const cx = (x0 + x1) / 2, bw = x1 - x0;
  nameBlock(g, a.name, cx, h * 0.04, bw, h * 0.56, ANTON, (l, x, y, px) => {
    g.lineWidth = px * 0.14; g.lineJoin = 'round'; g.strokeStyle = '#ffffff'; g.strokeText(l, x, y);
    g.fillStyle = fg; g.fillText(l, x, y);
  });
  fill(g, acc, 0, h * 0.65, w, h * 0.17);
  put(g, goodsLine(a.trade), w / 2, h * 0.74, w - h * 0.2, h * 0.14, '#ffffff', BARLOW, '700');
  put(g, `${a.tag}  ·  OPEN 24 HRS (ASK)`, w / 2, h * 0.91, w - h * 0.2, h * 0.14, fg === '#fff1cf' ? '#fff1cf' : '#1b1b1f', BARLOW, '700');
  g.strokeStyle = '#8d9296'; g.lineWidth = h * 0.035; g.strokeRect(1, 1, w - 2, h - 2);
  // a seam in the vinyl and a tired tube
  alpha(g, 0.18, () => fill(g, '#000000', w * rng.range(0.55, 0.8), 0, Math.max(1, h * 0.012), h));
  alpha(g, 0.14, () => fill(g, '#000000', rng.chance(0.5) ? 0 : w * 0.72, 0, w * 0.28, h));
  wear(g, w, h, rng, 0.45);
};

/** 2: an old hand-painted board: brush letters each a little off, drop shade, a ruled line */
const painted: Paint = (g, w, h, a, [bg, fg, acc], rng) => {
  fill(g, bg, 0, 0, w, h);
  for (let y = 0; y < h; y += h / 5) alpha(g, 0.25, () => fill(g, '#000000', 0, y, w, Math.max(1, h * 0.012)));
  for (let i = 0; i < 40; i++) alpha(g, 0.07, () => fill(g, i % 2 ? '#ffffff' : '#000000', rng.range(0, w * 0.8), rng.range(0, h), rng.range(w * 0.05, w * 0.2), Math.max(1, h * 0.02)));
  g.strokeStyle = fg; g.lineWidth = Math.max(1, h * 0.028);
  g.strokeRect(h * 0.08, h * 0.08, w - h * 0.16, h * 0.84);
  const text = a.name;
  const run = charRun(g, text, w - h * 0.7, h * 0.56, ANTON, 0.04);
  let x = (w - run.total) / 2;
  g.textAlign = 'center'; g.textBaseline = 'middle';
  [...text].forEach((ch, i) => {
    const cw = run.widths[i];
    g.save();
    g.translate(x + cw / 2, h * 0.4 + rng.range(-0.025, 0.025) * h);
    g.rotate(rng.range(-0.045, 0.045));
    g.transform(1, 0, -0.14, 1, 0, 0);
    g.font = `400 ${run.px}px ${ANTON}`;
    g.fillStyle = acc; g.fillText(ch, run.px * 0.09, run.px * 0.09);
    g.lineJoin = 'round'; g.lineWidth = run.px * 0.07; g.strokeStyle = fg; g.strokeText(ch, 0, 0);
    g.fillStyle = fg; g.fillText(ch, 0, 0);
    alpha(g, 0.3, () => { g.fillStyle = bg; g.fillRect(-cw * 0.3, -run.px * 0.3 + rng.range(0, run.px * 0.5), cw * 0.6, Math.max(1, run.px * 0.025)); });
    g.restore();
    x += cw;
  });
  put(g, a.tag, w / 2, h * 0.78, w - h * 0.6, h * 0.17, fg, BARLOW, '700');
  wear(g, w, h, rng, 1.2);
};

/** 3: raised channel letters on a metal band; some are dead at night */
const channel: Paint = (g, w, h, a, [bg, fg, acc], rng) => {
  fill(g, bg, 0, 0, w, h);
  for (let y = 2; y < h; y += 4) alpha(g, 0.07, () => fill(g, '#ffffff', 0, y, w, 1));
  for (let x = w * 0.03; x < w; x += Math.max(12, h * 1.9)) { disc(g, x, h * 0.09, Math.max(1, h * 0.025), '#6c7074'); disc(g, x, h * 0.91, Math.max(1, h * 0.025), '#6c7074'); }
  const run = charRun(g, a.name, w * 0.92, h * 0.74, ANTON, 0.1);
  const letters = [...a.name];
  // one or two dead letters
  const dead = new Set<number>();
  const live = letters.map((c, i) => (c === ' ' ? -1 : i)).filter((i) => i >= 0);
  if (live.length > 4) { dead.add(live[rng.int(0, live.length - 1)]); if (rng.chance(0.4)) dead.add(live[rng.int(0, live.length - 1)]); }
  let x = (w - run.total) / 2;
  g.textAlign = 'center'; g.textBaseline = 'middle';
  letters.forEach((ch, i) => {
    const cw = run.widths[i], cx = x + cw / 2, cy = h * 0.5, d = run.px * 0.07;
    g.font = `400 ${run.px}px ${ANTON}`;
    g.fillStyle = '#0a0a0b'; g.fillText(ch, cx + d, cy + d);
    g.fillStyle = '#54585c'; g.fillText(ch, cx + d * 0.5, cy + d * 0.5);
    g.fillStyle = dead.has(i) ? '#8f8a7e' : fg; g.fillText(ch, cx, cy);
    g.lineWidth = Math.max(1, run.px * 0.022); g.strokeStyle = dead.has(i) ? '#b4afa0' : acc; g.strokeText(ch, cx, cy);
    x += cw;
  });
  wear(g, w, h, rng, 0.35);
};

/** 4: the awning's own flap (its geometry is the storefront awning); kept here for the sheet and for flat rows */
const awning: Paint = (g, w, h, a, [bg, fg, acc], rng) => {
  fill(g, bg, 0, 0, w, h);
  for (let x = 0; x < w; x += h * 0.42) alpha(g, 0.16, () => fill(g, '#000000', x, 0, h * 0.08, h));
  put(g, a.name, w / 2, h * 0.46, w - h * 0.5, h * 0.6, fg);
  put(g, a.tag, w / 2, h * 0.86, w - h * 0.5, h * 0.18, acc, BARLOW, '700');
  fade(g, w, h, rng);
};

/** sun-fade and patches, over an awning's cloth (also used by the storefront awning of kind 4) */
export function fade(g: G, w: number, h: number, rng: Rng): void {
  alpha(g, 0.2, () => fill(g, '#efe4c8', 0, 0, w, h));
  for (let i = 0; i < 5; i++) {
    const pw = rng.range(h * 0.4, h * 1.2), px = rng.chance(0.5) ? rng.range(0, w * 0.12) : rng.range(w * 0.82, Math.max(w * 0.82, w - pw));
    const py = rng.range(0, h * 0.5), ph = rng.range(h * 0.25, h * 0.5);
    alpha(g, 0.85, () => fill(g, rng.pick(['#8a7f70', '#5f6a72', '#a4956e', '#7c5a4a']), px, py, Math.min(pw, w - px), ph));
    g.strokeStyle = '#2a2118'; g.lineWidth = 1;
    if (g.setLineDash) g.setLineDash([3, 3]);
    g.strokeRect(px + 1.5, py + 1.5, Math.min(pw, w - px) - 3, ph - 3);
    if (g.setLineDash) g.setLineDash([]);
  }
  wear(g, w, h, rng, 0.8);
}

/** 5: neon tubes on a dark board */
const neon: Paint = (g, w, h, a, [bg, fg, acc], rng) => {
  fill(g, bg, 0, 0, w, h);
  g.strokeStyle = '#33303a'; g.lineWidth = h * 0.05; g.strokeRect(h * 0.04, h * 0.04, w - h * 0.08, h * 0.92);
  const tube = (col: string, lw: number, f: () => void): void => {
    g.strokeStyle = col; g.lineJoin = 'round'; g.lineCap = 'round';
    alpha(g, 0.18, () => { g.lineWidth = lw * 4; f(); });
    alpha(g, 0.45, () => { g.lineWidth = lw * 2; f(); });
    g.lineWidth = lw; f();
    alpha(g, 0.75, () => { g.strokeStyle = '#ffffff'; g.lineWidth = lw * 0.35; f(); });
  };
  nameBlock(g, a.name, w / 2, h * 0.06, w - h * 0.9, h * 0.62, ANTON, (l, x, y, px) => tube(fg, Math.max(1, px * 0.035), () => g.strokeText(l, x, y)));
  const tagPx = put(g, a.tag, w / 2, h * 0.82, w - h * 1.2, h * 0.16, acc, BARLOW, '700');
  const tw = Math.min(w - h * 1.2, g.measureText(a.tag).width) + tagPx;
  for (const s of [-1, 1]) tube(acc, Math.max(1, h * 0.022), () => { g.beginPath(); g.moveTo(w / 2 + s * (tw / 2), h * 0.82); g.lineTo(w / 2 + s * Math.min(w / 2 - h * 0.15, tw / 2 + h * 0.45), h * 0.82); g.stroke(); });
  for (const x of [h * 0.28, w - h * 0.28]) tube(acc, Math.max(1, h * 0.025), () => { g.beginPath(); g.arc(x, h * 0.4, h * 0.14, rng.range(0, 1), Math.PI * 1.7); g.stroke(); });
};

/** 6: a vinyl name strip over a red (or amber) dot board that says the rest */
const led: Paint = (g, w, h, a, [bg, fg, acc], rng) => {
  fill(g, bg, 0, 0, w, h);
  fill(g, acc, 0, 0, w, h * 0.46);
  put(g, a.name, w / 2, h * 0.24, w - h * 0.3, h * 0.4, '#17171a');
  wear(g, w, h * 0.46, rng, 0.5);
  fill(g, '#3a3c40', 0, h * 0.46, w, h * 0.05);
  const msg = `${a.tag} · ${ASIDES[rng.int(0, ASIDES.length - 1)]}`;
  dots(g, msg.length > 44 ? msg.slice(0, 44) : msg, h * 0.12, h * 0.56, w - h * 0.24, h * 0.38, fg);
  g.strokeStyle = '#55585c'; g.lineWidth = h * 0.035; g.strokeRect(1, 1, w - 2, h - 2);
};

/** 7: gold leaf on black glass, for the old trades */
const gold: Paint = (g, w, h, a, [bg, fg, acc], rng) => {
  fill(g, '#4a2f1c', 0, 0, w, h);
  const m = h * 0.09;
  fill(g, bg, m, m, w - 2 * m, h - 2 * m);
  alpha(g, 0.1, () => { g.fillStyle = '#cfe0ea'; g.beginPath(); g.moveTo(w * 0.62, m); g.lineTo(w * 0.78, m); g.lineTo(w * 0.62, h - m); g.lineTo(w * 0.46, h - m); g.closePath(); g.fill(); });
  g.strokeStyle = fg; g.lineWidth = Math.max(1, h * 0.018); g.strokeRect(m * 1.7, m * 1.7, w - m * 3.4, h - m * 3.4);
  nameBlock(g, a.name, w / 2, h * 0.14, w - h * 1.1, h * 0.52, ANTON, (l, x, y, px) => {
    g.fillStyle = '#000000'; g.fillText(l, x + px * 0.07, y + px * 0.07);
    g.fillStyle = acc; g.fillText(l, x + px * 0.035, y + px * 0.035);
    g.lineJoin = 'round'; g.lineWidth = px * 0.05; g.strokeStyle = '#2a1c08'; g.strokeText(l, x, y);
    const gr = g.createLinearGradient ? g.createLinearGradient(0, y - px / 2, 0, y + px / 2) : null;
    if (gr) { gr.addColorStop(0, '#f6e3a4'); gr.addColorStop(0.5, fg); gr.addColorStop(1, '#a07c34'); }
    g.fillStyle = gr ?? fg; g.fillText(l, x, y);
  });
  put(g, a.tag, w / 2, h * 0.76, w - h * 1.3, h * 0.15, fg, BARLOW, '700');
  g.strokeStyle = fg; g.lineWidth = Math.max(1, h * 0.022);
  for (const s of [-1, 1]) {
    const x = w / 2 + s * (w / 2 - h * 0.38);
    g.beginPath(); g.arc(x, h * 0.42, h * 0.11, 0, Math.PI * 1.6); g.stroke();
    g.beginPath(); g.arc(x, h * 0.42, h * 0.055, Math.PI, Math.PI * 2.5); g.stroke();
  }
  for (let i = 0; i < 90; i++) alpha(g, 0.5, () => fill(g, bg, rng.range(m, w - m - 3), rng.range(m, h - m - 3), rng.range(1, 2.5), rng.range(1, 2.5))); // leaf flaking
};

/** 8: a plain enamel board (the flat face of a shop with a projecting sign; also the projecting faces themselves) */
const blade: Paint = (g, w, h, a, [bg, fg, acc]) => {
  fill(g, bg, 0, 0, w, h);
  fill(g, acc, 0, 0, w, h * 0.1);
  fill(g, acc, 0, h * 0.9, w, h * 0.1);
  nameBlock(g, a.name, w / 2, h * 0.14, w - Math.min(w * 0.1, h * 0.3), h * (a.tag ? 0.52 : 0.72), ANTON, (l, x, y) => { g.fillStyle = fg; g.fillText(l, x, y); });
  if (a.tag) put(g, a.tag, w / 2, h * 0.77, w - Math.min(w * 0.1, h * 0.3), h * 0.18, fg, BARLOW, '700');
};

/** 9: a banner tied over the old sign, which shows round it */
const banner: Paint = (g, w, h, a, [bg, fg, acc], rng) => {
  // the sign underneath: another trade, years ago
  const old = rng.pick(OLD_TRADES);
  fill(g, '#8b9a93', 0, 0, w, h);
  put(g, old, w * 0.02, h * 0.1, w * 0.4, h * 0.2, '#43554f', ANTON, '400', 'left');
  put(g, old, w * 0.98, h * 0.9, w * 0.4, h * 0.2, '#43554f', ANTON, '400', 'right');
  wear(g, w, h, rng, 1.6);
  // the banner, hung a little askew, sagging in the middle
  const x0 = w * 0.045, x1 = w * 0.955, y0 = h * 0.19, y1 = h * 0.82, sag = h * 0.05, tilt = rng.range(-0.04, 0.04) * h;
  alpha(g, 0.3, () => { g.fillStyle = '#000000'; g.fillRect(x0 + h * 0.04, y0 + h * 0.08, x1 - x0, y1 - y0); });
  g.fillStyle = bg;
  g.beginPath();
  g.moveTo(x0, y0 + tilt); g.quadraticCurveTo(w / 2, y0 + sag * 2, x1, y0 - tilt); g.lineTo(x1, y1 - tilt); g.quadraticCurveTo(w / 2, y1 + sag * 2, x0, y1 + tilt); g.closePath(); g.fill();
  g.strokeStyle = '#3a3630'; g.lineWidth = Math.max(1, h * 0.012);
  for (const [x, y, dx, dy] of [[x0, y0 + tilt, 0, 0], [x1, y0 - tilt, w, 0], [x0, y1 + tilt, 0, h], [x1, y1 - tilt, w, h]]) {
    g.beginPath(); g.moveTo(x, y); g.lineTo(dx, dy); g.stroke();
    disc(g, x + (dx ? -h * 0.05 : h * 0.05), y + (dy ? -h * 0.05 : h * 0.05), h * 0.022, '#8d9296');
  }
  nameBlock(g, a.name, w / 2, h * 0.25, (x1 - x0) * 0.86, h * 0.36, ANTON, (l, x, y) => { g.fillStyle = fg; g.fillText(l, x, y); });
  put(g, `GRAND OPENING  ·  ${a.tag}`, w / 2, h * 0.73, (x1 - x0) * 0.86, h * 0.14, acc, BARLOW, '700');
  for (let i = 0; i < 9; i++) alpha(g, 0.1, () => fill(g, i % 2 ? '#ffffff' : '#000000', x0 + (x1 - x0) * rng.range(0.03, 0.95), y0, h * rng.range(0.02, 0.07), y1 - y0));
};

/** 10: a letter board whose replacement letters come from three other sets */
const letters: Paint = (g, w, h, a, [bg, fg, acc], rng) => {
  fill(g, bg, 0, 0, w, h);
  const rails = [h * 0.11, h * 0.62, h * 0.69, h * 0.93];
  for (const y of rails) alpha(g, 0.28, () => fill(g, '#55585a', 0, y, w, Math.max(1, h * 0.018)));
  const row = (text: string, cy: number, maxPx: number, odd: number): void => {
    const run = charRun(g, text, w - h * 0.25, maxPx, ANTON, 0.1);
    let x = (w - run.total) / 2;
    g.textAlign = 'center'; g.textBaseline = 'middle';
    [...text].forEach((ch, i) => {
      const cw = run.widths[i];
      const r = rng.next();
      g.save();
      g.translate(x + cw / 2, cy + (r < odd ? rng.range(-0.04, 0.04) * h : 0));
      if (r < odd && !' .I1'.includes(ch)) { // never a thin one: a card round an I hides its neighbours, and III must read
        // a letter from another set: another colour on its own card, smaller, sometimes slipped or upside down
        g.rotate(rng.chance(0.15) ? Math.PI : rng.range(-0.16, 0.16));
        const card = Math.max(cw * 0.92, run.px * 0.56); // a narrow letter still wants a card round it
        fill(g, rng.pick(['#c0231c', '#1d3f7a', '#17171a', '#2f6b3a']), -card / 2, -run.px * 0.52, card, run.px * 1.04);
        g.font = `700 ${Math.floor(run.px * 0.82)}px ${BARLOW}`;
        g.fillStyle = '#fff6dd';
      } else {
        g.font = `400 ${run.px}px ${ANTON}`;
        g.fillStyle = fg;
      }
      if (ch !== ' ') g.fillText(ch, 0, 0);
      g.restore();
      x += cw;
    });
  };
  row(a.name, h * 0.37, h * 0.55, 0.16);
  put(g, `${a.tag}  ·  ${ASIDES[rng.int(0, ASIDES.length - 1)]}`, w / 2, h * 0.81, w - h * 0.4, h * 0.17, acc, BARLOW, '700');
  g.strokeStyle = '#6c7074'; g.lineWidth = h * 0.045; g.strokeRect(1, 1, w - 2, h - 2);
  wear(g, w, h, rng, 0.4);
};

/** 11: a printed window sheet in a frame of warm white bulbs: a sunset, a purple skyline, one fat yellow slab word, and
 *  slanted bands of cans and packets (invented goods, no lettering on any of them) */
const sheets: Paint = (g, w, h, a, [band, fg, other], rng) => {
  fill(g, '#0c0b0e', 0, 0, w, h);
  const m = Math.max(3, Math.min(h * 0.09, w * 0.05));
  const skyH = (h - 2 * m) * 0.56, x0 = m, x1 = w - m, iw = x1 - x0;
  // teal to orange
  ['#1d6f78', '#3f8f86', '#8aa888', '#e0b063', '#ee8a3a', '#e8662a'].forEach((c, i) => fill(g, c, x0, m + (i * skyH) / 6, iw, skyH / 6 + 1));
  for (let x = x0; x < x1; ) {
    const bw = Math.min(x1 - x, rng.range(h * 0.07, h * 0.2)), bh = rng.range(skyH * 0.14, skyH * 0.42);
    fill(g, rng.pick(['#3b1f5c', '#4a2670', '#2e1848']), x, m + skyH - bh, bw, bh);
    for (let k = 0; k < 4; k++) alpha(g, 0.7, () => fill(g, '#ffd98a', x + rng.range(1, Math.max(1, bw - 3)), m + skyH - rng.range(2, bh - 2), 2, 2));
    x += bw + 1;
  }
  nameBlock(g, a.name, w / 2, m + skyH * 0.06, iw * 0.92, skyH * 0.8, ANTON, (l, x, y, px) => {
    g.lineJoin = 'round'; g.lineWidth = px * 0.16; g.strokeStyle = '#7a2a14'; g.strokeText(l, x, y);
    g.fillStyle = fg; g.fillText(l, x, y);
  });
  // the goods, on slanted bands with black gaps
  const top = m + skyH, gh = h - m - top;
  fill(g, '#0c0b0e', x0, top, iw, gh);
  g.save();
  g.beginPath(); g.rect(x0, top, iw, gh); g.clip();
  const bw = Math.max(10, gh * 1.3);
  for (let x = x0 - bw, i = 0; x < x1 + bw; x += bw, i++) {
    g.fillStyle = i % 2 ? other : band;
    g.beginPath(); g.moveTo(x + gh * 0.45, top); g.lineTo(x + bw * 0.88 + gh * 0.45, top); g.lineTo(x + bw * 0.88, top + gh); g.lineTo(x, top + gh); g.closePath(); g.fill();
    for (let j = 0; j < 4; j++) {
      const px = x + gh * 0.25 + j * bw * 0.19, ph = gh * rng.range(0.45, 0.72), col = rng.pick(['#e03a2f', '#2f9e5a', '#f4f0e4', '#2a6fd0', '#f2c230', '#1c1c22', '#e0447c']);
      fill(g, col, px, top + gh - ph - gh * 0.06, bw * 0.13, ph);
      alpha(g, 0.55, () => fill(g, '#ffffff', px + bw * 0.02, top + gh - ph, bw * 0.025, ph * 0.7));
      fill(g, j % 2 ? '#f4f0e4' : '#22222a', px, top + gh - ph * 0.62, bw * 0.13, ph * 0.18);
    }
  }
  g.restore();
  // the frame of bulbs, in pairs
  const r = Math.max(1, m * 0.28), step = m * 2.3;
  const bulb = (x: number, y: number): void => { alpha(g, 0.35, () => disc(g, x, y, r * 1.8, '#ffdf9a')); disc(g, x, y, r, '#fff3d0'); };
  for (let x = m * 0.9; x < w - m * 0.5; x += step) for (const d of [0, r * 2.2]) { bulb(x + d, m * 0.5); bulb(x + d, h - m * 0.5); }
  for (let y = m * 1.8; y < h - m * 1.4; y += step) for (const d of [0, r * 2.2]) { bulb(m * 0.5, y + d); bulb(w - m * 0.5, y + d); }
};

/** 12: a fascia of weathered brown planks with a dark board fixed to it: white capitals and a small badge (its goose-neck
 *  lamps are geometry; the wash they throw is painted) */
const planks: Paint = (g, w, h, a, [bg, fg, acc], rng) => {
  const n = 5;
  for (let i = 0; i < n; i++) {
    const y = (h * i) / n;
    fill(g, rng.pick(['#5d4330', '#6b4e37', '#53392a', '#745640']), 0, y, w, h / n + 1);
    alpha(g, 0.6, () => fill(g, '#1f150d', 0, y, w, Math.max(1, h * 0.012)));
    for (let k = 0; k < 14; k++) alpha(g, rng.range(0.1, 0.25), () => fill(g, rng.chance(0.5) ? '#2a1b10' : '#a98a68', rng.range(0, w * 0.9), y + rng.range(h * 0.02, h / n - 2), rng.range(w * 0.03, w * 0.14), 1));
    const seam = rng.range(w * 0.1, w * 0.9);
    fill(g, '#24180f', seam, y, Math.max(1, h * 0.015), h / n);
  }
  const bx = w * 0.04, by = h * 0.13, bw = w - 2 * bx, bh = h * 0.74;
  alpha(g, 0.45, () => fill(g, '#000000', bx + h * 0.04, by + h * 0.05, bw, bh));
  fill(g, bg, bx, by, bw, bh);
  g.strokeStyle = '#4a4540'; g.lineWidth = Math.max(1, h * 0.015); g.strokeRect(bx + 2, by + 2, bw - 4, bh - 4);
  for (const x of [bx + h * 0.07, bx + bw - h * 0.07]) for (const y of [by + h * 0.07, by + bh - h * 0.07]) disc(g, x, y, Math.max(1, h * 0.018), '#8d8880');
  // the badge at the left
  const r = bh * 0.3, cx = bx + r + h * 0.14, cy = by + bh / 2;
  disc(g, cx, cy, r, acc); disc(g, cx, cy, r * 0.78, bg);
  put(g, 'NY', cx, cy, r * 1.2, r * 1.1, acc);
  const x0 = cx + r + h * 0.1, x1 = bx + bw - h * 0.14;
  nameBlock(g, a.name, (x0 + x1) / 2, by + bh * 0.08, x1 - x0, bh * 0.62, ANTON, (l, x, y) => { g.fillStyle = fg; g.fillText(l, x, y); });
  put(g, a.tag, (x0 + x1) / 2, by + bh * 0.84, x1 - x0, bh * 0.17, '#c9c4b8', BARLOW, '700');
  for (let i = 0; i < 3; i++) alpha(g, 0.05, () => { g.fillStyle = '#ffdca0'; g.beginPath(); g.arc(w * (0.2 + i * 0.3), 0, h * (0.9 - i * 0.05), 0, Math.PI); g.fill(); });
  wear(g, w, h, rng, 0.5);
};

const PAINTERS: Record<SignKind, Paint> = { lightbox, painted, channel, awning, neon, led, gold, blade, banner, letters, sheets, planks };

/** Paint one sign of `kind` into (0, 0, w, h). Deterministic from the art, size and seed. */
export function paintShopSign(g: G, w: number, h: number, kind: SignKind, art: SignArt, seed: number): void {
  const rng = new Rng(seed >>> 0);
  const set = PALETTES[kind];
  g.save();
  g.beginPath(); g.rect(0, 0, w, h); g.clip();
  PAINTERS[kind](g, w, h, { ...art, name: art.name.toUpperCase(), tag: art.tag.toUpperCase() }, art.colors ?? set[art.pal % set.length], rng);
  g.restore();
}
