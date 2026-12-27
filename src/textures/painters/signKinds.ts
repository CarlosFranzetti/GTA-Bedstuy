/**
 * SIGNS2 and SIGNS3: twelve kinds of shop sign, painted in code. The letters (painters/signFonts.ts) are seven open fonts plus
 * our own single-stroke neon tubes, stencil cuts and dot matrix, and each kind lays its name out in more than one way. No logo,
 * no lookalike of a real brand or of any game's sign. Every word goes through a layout that fits its box, so no lettering can
 * run off its board (a test paints every kind and checks).
 *
 * The painters draw into (0, 0, w, h) of one atlas tile. Kinds that are lit at night are drawn on the storefront LIT sheet,
 * where the picture itself is the glow: what is painted dark stays dark after sunset (dead letters, unlit neon glass).
 */
import { Rng } from '@/core/Rng';
import { FACES, type Lettering } from './signFonts';

export type SignKind = 'lightbox' | 'painted' | 'channel' | 'awning' | 'neon' | 'led' | 'gold' | 'blade' | 'banner' | 'letters' | 'sheets' | 'planks';

export const SIGN_KINDS: readonly SignKind[] = ['lightbox', 'painted', 'channel', 'awning', 'neon', 'led', 'gold', 'blade', 'banner', 'letters', 'sheets', 'planks'];

/** Kinds drawn on the lit sheet (they glow after dark). */
export const LIT_KINDS: ReadonlySet<SignKind> = new Set<SignKind>(['lightbox', 'channel', 'neon', 'led', 'blade', 'letters', 'sheets', 'planks']);

export interface SignArt {
  /** the shop's name (no tagline) */
  name: string;
  /** a second line: the tagline, or the trade */
  tag: string;
  /** the trade ('pizzeria', 'bodega', ...): picks the painted goods, the big word and the small print */
  trade?: string;
  /** which of the kind's colourways (and of its letterings) */
  pal: number;
  /** [ground, lettering, accent] of a shop whose colours are fixed (described places); else the kind's colourway */
  colors?: readonly [string, string, string];
}

/** The letters each kind may be done in; the colourway picks one. */
export const LETTERINGS: Record<SignKind, readonly Lettering[]> = {
  lightbox: ['round', 'grot', 'serifCaps', 'slab', 'round'],
  painted: ['brush', 'block', 'brush', 'stencil', 'block'],
  channel: ['grot', 'slab', 'round', 'roman'],
  awning: ['serifMixed', 'block', 'serifCaps', 'brush'],
  neon: ['tube'],
  led: ['serifCaps', 'grot', 'stencil'],
  gold: ['roman'],
  blade: ['slab', 'round', 'serifMixed', 'grot'],
  banner: ['stencil', 'grot', 'block', 'slab'],
  letters: ['board'],
  sheets: ['slab'],
  planks: ['slab'],
};

export type Layout = 'center' | 'side' | 'two' | 'arch' | 'slant' | 'under' | 'bigtop';

/** Shops the owner named: their letters and layout are chosen by hand. `top` = the words written large above the rest. */
export const FIXED: Record<string, { face?: Lettering; layout?: Layout; top?: string }> = {
  'NEW FRESH DELI': { face: 'round', layout: 'center' },
  'DELI A FRESH NEE II': { face: 'stencil', layout: 'center' },
  'MR. NEE FRESH DELI III': { face: 'board', layout: 'center' },
  'BODEGA KING II': { face: 'block', layout: 'bigtop', top: 'BODEGA' },
  'KING II BODEGA QUEENS ORGANIC': { face: 'grot', layout: 'bigtop', top: 'KING II' },
  'THE FRESH NEW NEW YORK DELI': { face: 'slab', layout: 'two' },
  'THE WAX MUSEUM': { face: 'roman', layout: 'center' },
};

const LAYOUTS: Partial<Record<SignKind, readonly Layout[]>> = {
  lightbox: ['center', 'side', 'two', 'arch', 'under'],
  painted: ['arch', 'slant', 'side', 'under', 'center'],
  channel: ['center', 'center', 'two'],
  awning: ['center', 'slant'],
  gold: ['arch', 'center', 'two'],
  blade: ['center', 'two'],
  banner: ['slant', 'center', 'under'],
};

const hashOf = (t: string): number => {
  let h = 2166136261;
  for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619);
  return h >>> 0;
};

export const letteringOf = (kind: SignKind, pal: number, name = ''): Lettering => FIXED[name]?.face ?? LETTERINGS[kind][pal % LETTERINGS[kind].length];

/** how the name sits on the board; a short board only ever takes the plain layouts */
export function layoutOf(kind: SignKind, name: string, ratio: number): Layout {
  const fixed = FIXED[name]?.layout;
  if (fixed) return fixed;
  const list = LAYOUTS[kind];
  if (!list || ratio < 3.4) return name.includes(' ') && ratio < 3.4 ? 'two' : 'center';
  return list[(hashOf(`${name}|${kind}`) >>> 4) % list.length];
}

/** joke telephone lines: not one figure in any of them */
export const PHONES: readonly string[] = ['CALL: ASK YOUR COUSIN', 'TEL. YOU KNOW THE ONE', 'PHONE BROKEN, KNOCK', 'CALL US. WE WONT PICK UP', 'TEL. THE OLD ONE', 'TEXT SAL, NOT AFTER NINE'];

/** the one huge word over a small name */
export const BIG_WORD: Record<string, string> = {
  bodega: 'DELI', deli: 'DELI', grocery: 'GROCERY', pizzeria: 'PIZZA', chinese: 'WOK', chicken: 'WINGS', halal: 'HALAL', caribbean: 'JERK',
  bakery: 'BREAD', coffee: 'COFFE', liquor: 'WINE', bar: 'BAR', dollar: 'BARGAINS', pharmacy: 'DRUGS', laundromat: 'WASH', barber: 'CUTS',
  braiding: 'BRAIDS', beauty: 'BEAUTY', nails: 'NAILS', phoneRepair: 'FIXED', cashing: 'CHECKS', hardware: 'KEYS', autoRepair: 'BRAKES', garage: 'BRAKES',
};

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
  bodega: 'HOT COFFE  ·  SANDWHICHES  ·  COLD BEER  ·  LOTTO  ·  ATM  ·  EBT',
  grocery: 'FRESH VEGTABLES  ·  PLANTAINS  ·  MILK  ·  WE EXCEPT EBT',
  deli: 'BREKFAST ALL DAY  ·  COLD CUTS  ·  COLD BEER  ·  SOUP (SOMETIMES)',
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

// ---------------------------------------------------------------------------------------------- lettering

/** space between letters drawn one by one, and how far the drop shade falls, as shares of the letter size: the shade is well
 *  inside the space, so neighbouring letters never run together */
export const LETTER_GAP = 0.12;
export const SHADE = 0.05;

const fontOf = (l: Lettering, px: number): string => `${FACES[l].weight} ${px}px ${FACES[l].family}`;

const KEEP = new Set(['II', 'III', 'RX', 'NY', 'EBT', 'TV', 'ATM']);
const titleCase = (t: string): string => t.split(' ').map((w) => (KEEP.has(w) ? w : w.charAt(0) + w.slice(1).toLowerCase())).join(' ');

/** draws one glyph (or one joined word) centred on (0, 0) */
type Ink = (g: G, s: string, px: number) => void;
const flat = (color: string): Ink => (g, s) => { g.fillStyle = color; g.fillText(s, 0, 0); };
/** a drop shade first, clear of the letter's neighbours, then the letter itself with no fattening outline */
const shaded = (color: string, shade: string): Ink => (g, s, px) => {
  g.fillStyle = shade; g.fillText(s, px * SHADE, px * SHADE);
  g.fillStyle = color; g.fillText(s, 0, 0);
};

export interface Run { px: number; glyphs: string[]; widths: number[]; total: number }

/** the glyphs of one line and their widths, sized to fit maxW */
export function layRun(g: G, text: string, l: Lettering, maxW: number, maxPx: number): Run {
  const joined = !!FACES[l].joined;
  const glyphs = joined ? [text] : [...text];
  const gap = joined ? 0 : LETTER_GAP;
  let px = Math.max(4, Math.floor(maxPx));
  for (;;) {
    g.font = fontOf(l, px);
    const widths = glyphs.map((c) => g.measureText(c).width + px * gap);
    const total = widths.reduce((a, b) => a + b, 0);
    if (total <= maxW || px <= 4) return { px, glyphs, widths, total };
    px = Math.min(px - 1, Math.max(4, Math.floor((px * maxW) / total)));
  }
}

interface LineOpts {
  /** metres of rise at the middle, in px: letters stand on an arc */
  arch?: number;
  align?: 'left' | 'center';
  /** the board's own colour, for the cuts of a stencil */
  ground?: string;
}

/** one line of lettering centred on (cx, cy) */
function line(g: G, text: string, l: Lettering, cx: number, cy: number, maxW: number, maxPx: number, ink: Ink, o: LineOpts = {}): Run {
  const t = FACES[l].caps ? text : titleCase(text);
  const run = layRun(g, t, l, maxW, maxPx);
  let x = o.align === 'left' ? cx : cx - run.total / 2;
  const x0 = x;
  run.glyphs.forEach((ch, i) => {
    const cw = run.widths[i];
    const u = run.total ? ((x + cw / 2 - x0) / run.total) * 2 - 1 : 0; // -1 .. 1 along the line
    g.save();
    g.translate(x + cw / 2, cy - (o.arch ?? 0) * (0.5 - u * u));
    if (o.arch) g.rotate(Math.atan((4 * o.arch * u) / run.total));
    g.font = fontOf(l, run.px);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    if (ch !== ' ') ink(g, ch, run.px);
    if (l === 'stencil' && o.ground && !' .\'·-IT1!'.includes(ch)) fill(g, o.ground, -run.px * 0.035, -run.px * 0.5, Math.max(1, run.px * 0.065), run.px);
    g.restore();
    x += cw;
  });
  return run;
}

/** centred small print in the narrow face that fits maxW */
function small(g: G, text: string, x: number, y: number, maxW: number, maxPx: number, color: string, l: Lettering = 'board'): Run {
  return line(g, text, l, x, y, maxW, maxPx, flat(color));
}

/** split a name into two balanced lines */
function halve(text: string): string[] {
  const words = text.split(' ');
  if (words.length < 2) return [text];
  let best = 1, bd = 1e9;
  for (let i = 1; i < words.length; i++) { const d = Math.abs(words.slice(0, i).join(' ').length - words.slice(i).join(' ').length); if (d < bd) { bd = d; best = i; } }
  return [words.slice(0, best).join(' '), words.slice(best).join(' ')];
}

interface Box { x: number; y: number; w: number; h: number }

/** the shop's name laid out in `box` */
function nameIn(g: G, a: SignArt, kind: SignKind, l: Lettering, box: Box, ink: Ink, layout: Layout, ground?: string): void {
  const cx = box.x + box.w / 2, { y, w, h } = box, name = a.name;
  const opts: LineOpts = { ground };
  const rows = (list: ReadonlyArray<readonly [string, number]>): void => {
    let top = y;
    for (const [text, share] of list) { line(g, text, l, cx, top + (h * share) / 2, w, h * share * 0.88, ink, opts); top += h * share; }
  };
  const top = FIXED[name]?.top;
  if (layout === 'bigtop' && top && name.includes(top)) {
    const rest = name.replace(top, '').trim();
    rows([[top, 0.57], [rest, 0.43]]);
    return;
  }
  // a trade without a word of its own gets none (a tyre shop once read DELI): it falls through to the plain layouts
  const big = layout === 'under' ? BIG_WORD[a.trade ?? 'bodega'] : undefined;
  if (big) { rows([[big, 0.66], [name, 0.34]]); return; }
  // one line, unless that leaves the letters small
  const one = layRun(g, FACES[l].caps ? name : titleCase(name), l, w, h * 0.9).px;
  if (name.includes(' ') && (layout === 'two' || one < h * 0.42)) { rows(halve(name).map((t) => [t, 0.5] as const)); return; }
  if (layout === 'arch') { line(g, name, l, cx, y + h * 0.54, w, h * 0.72, ink, { ...opts, arch: h * 0.2 }); return; }
  if (layout === 'slant') {
    g.save();
    g.translate(cx, y + h / 2);
    g.rotate(-Math.min(0.07, (h * 0.2) / w));
    line(g, name, l, 0, 0, w * 0.97, h * 0.74, ink, opts);
    g.restore();
    return;
  }
  line(g, name, l, cx, y + h / 2, w, h * 0.86, ink, opts);
}

/** the side column of a board laid out to one side: a joke telephone line over an aside */
function sideColumn(g: G, a: SignArt, x: number, y: number, w: number, h: number, color: string, accent: string): void {
  const [p, q] = halve(PHONES[hashOf(a.name) % PHONES.length]);
  fill(g, accent, x, y, Math.max(1, h * 0.03), h);
  small(g, p, x + w / 2 + h * 0.03, y + h * 0.3, w * 0.86, h * 0.34, color, 'serifCaps');
  if (q) small(g, q, x + w / 2 + h * 0.03, y + h * 0.72, w * 0.86, h * 0.34, color, 'serifCaps');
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

// ---------------------------------------------------------------------------------------------- neon tubes (our own single strokes)

/** polylines on a 4 x 6 grid, "xy" points, strokes split by | */
const TUBE: Record<string, string> = {
  A: '06 02 11 20 31 42 46|03 43', B: '00 06 36 45 44 33 03|00 30 41 42 33', C: '41 30 10 01 05 16 36 45', D: '00 06 26 44 42 20 00', E: '40 00 06 46|03 33', F: '40 00 06|03 33',
  G: '41 30 10 01 05 16 36 45 43 23', H: '00 06|40 46|03 43', I: '10 30|20 26|16 36', J: '40 45 36 16 05', K: '00 06|40 03 46', L: '00 06 46', M: '06 00 23 40 46', N: '06 00 46 40',
  O: '10 30 41 45 36 16 05 01 10', P: '06 00 30 41 42 33 03', Q: '10 30 41 45 36 16 05 01 10|24 46', R: '06 00 30 41 42 33 03|23 46', S: '41 30 10 01 02 13 33 44 45 36 16 05',
  T: '00 40|20 26', U: '00 05 16 36 45 40', V: '00 26 40', W: '00 16 23 36 40', X: '00 46|40 06', Y: '00 23 40|23 26', Z: '00 40 06 46',
  '&': '46 11 10 20 31 04 05 16 26 44', "'": '20 21', '.': '26 26', '-': '13 33', ',': '25 16', '!': '20 24|26 26', '?': '01 10 30 41 23 24|26 26', '·': '23 23',
};

export const TUBE_CHARS: ReadonlySet<string> = new Set(Object.keys(TUBE));

/** the name in bent tubes; returns the px height used */
export function tubeLine(g: G, text: string, cx: number, cy: number, maxW: number, maxH: number, draw: (path: () => void, px: number) => void): number {
  const n = text.length;
  const unit = Math.min(maxH / 6, maxW / (n * 5.6)); // 4 units of letter and 1.6 of dark glass
  const x0 = cx - (n * 5.6 - 1.6) * unit / 2, y0 = cy - 3 * unit;
  draw(() => {
    g.beginPath();
    for (let i = 0; i < n; i++) {
      for (const s of (TUBE[text[i]] ?? '').split('|')) {
        if (!s) continue;
        s.split(' ').forEach((p, k) => {
          const x = x0 + (i * 5.6 + Number(p[0])) * unit, y = y0 + Number(p[1]) * unit;
          if (k === 0) g.moveTo(x, y); else g.lineTo(x, y);
        });
      }
    }
    g.stroke();
  }, unit * 6);
  return unit * 6;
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

// ---------------------------------------------------------------------------------------------- the kinds

type Paint = (g: G, w: number, h: number, a: SignArt, c: readonly [string, string, string], rng: Rng, l: Lettering, lay: Layout) => void;

/** 1: backlit vinyl box: stock-photo food, the name, and far too much text */
const lightbox: Paint = (g, w, h, a, [bg, fg, acc], rng, l, lay) => {
  fill(g, bg, 0, 0, w, h);
  for (let i = 0; i < 7; i++) alpha(g, 0.035, () => fill(g, '#ffffff', w * (0.1 + i * 0.04), h * i * 0.035, w * (0.8 - i * 0.08), h * (1 - i * 0.07)));
  const fw = Math.min(h * 1.05, w * 0.22);
  const big = lay === 'bigtop';
  const both = !big && lay !== 'side' && w > h * 6;
  if (!big) food(g, a.trade, fw * 0.55, h * 0.42, fw * 0.9);
  if (both) food(g, a.trade === 'pizzeria' ? 'pizzeria' : 'coffee', w - fw * 0.55, h * 0.42, fw * 0.85);
  let x1 = both ? w - fw * 1.08 : w - h * 0.14;
  if (lay === 'side') { const cw = w * 0.24; sideColumn(g, a, x1 - cw, h * 0.1, cw, h * 0.5, '#1b1b1f', acc); x1 -= cw + h * 0.1; }
  const x0 = big ? h * 0.14 : fw * 1.14;
  nameIn(g, a, 'lightbox', l, { x: x0, y: h * 0.03, w: x1 - x0, h: h * (big ? 0.82 : 0.64) }, flat(fg), lay, bg);
  if (!big) {
    fill(g, acc, 0, h * 0.69, w, h * 0.15);
    small(g, goodsLine(a.trade), w / 2, h * 0.765, w - h * 0.2, h * 0.13, '#ffffff');
  }
  small(g, big ? a.tag : `${a.tag}  ·  OPEN 24 HRS (ASK)`, w / 2, h * 0.92, w - h * 0.2, h * 0.13, '#1b1b1f');
  g.strokeStyle = '#8d9296'; g.lineWidth = h * 0.035; g.strokeRect(1, 1, w - 2, h - 2);
  // a seam in the vinyl and a tired tube
  alpha(g, 0.18, () => fill(g, '#000000', w * rng.range(0.55, 0.8), 0, Math.max(1, h * 0.012), h));
  alpha(g, 0.1, () => fill(g, '#000000', rng.chance(0.5) ? 0 : w * 0.72, 0, w * 0.28, h));
  wear(g, w, h, rng, 0.3);
};

/** 2: an old hand-painted board: a casual script, a brush block or stencil, thin strokes and a shade that stays outside */
const painted: Paint = (g, w, h, a, [bg, fg, acc], rng, l, lay) => {
  fill(g, bg, 0, 0, w, h);
  for (let y = 0; y < h; y += h / 5) alpha(g, 0.14, () => fill(g, '#000000', 0, y, w, Math.max(1, h * 0.012)));
  for (let i = 0; i < 30; i++) alpha(g, 0.05, () => fill(g, i % 2 ? '#ffffff' : '#000000', rng.range(0, w * 0.8), rng.range(0, h), rng.range(w * 0.05, w * 0.2), Math.max(1, h * 0.02)));
  g.strokeStyle = fg; g.lineWidth = Math.max(1, h * 0.022);
  g.strokeRect(h * 0.07, h * 0.07, w - h * 0.14, h * 0.86);
  let x0 = h * 0.3, x1 = w - h * 0.3;
  if (lay === 'side') { const cw = w * 0.26; sideColumn(g, a, x1 - cw, h * 0.18, cw, h * 0.64, fg, acc); x1 -= cw + h * 0.15; }
  const tall = lay === 'bigtop' || lay === 'under';
  nameIn(g, a, 'painted', l, { x: x0, y: h * 0.09, w: x1 - x0, h: h * (tall ? 0.82 : 0.62) }, shaded(fg, acc), lay, bg);
  if (!tall) small(g, a.tag, (x0 + x1) / 2, h * 0.8, x1 - x0, h * 0.15, fg, 'serifCaps');
  wear(g, w, h, rng, 0.55);
};

/** 3: raised channel letters on a metal band; some are dead at night */
const channel: Paint = (g, w, h, a, [bg, fg, acc], rng, l, lay) => {
  fill(g, bg, 0, 0, w, h);
  for (let y = 2; y < h; y += 4) alpha(g, 0.07, () => fill(g, '#ffffff', 0, y, w, 1));
  for (let x = w * 0.03; x < w; x += Math.max(12, h * 1.9)) { disc(g, x, h * 0.07, Math.max(1, h * 0.022), '#6c7074'); disc(g, x, h * 0.93, Math.max(1, h * 0.022), '#6c7074'); }
  const letters = a.name.replace(/ /g, '').length;
  const dead = letters > 4 ? [rng.int(0, letters - 1), rng.chance(0.4) ? rng.int(0, letters - 1) : -1] : [];
  let k = 0;
  nameIn(g, a, 'channel', l, { x: w * 0.04, y: h * 0.08, w: w * 0.92, h: h * 0.84 }, (c, s, px) => {
    const out = dead.includes(k++), d = px * 0.07;
    c.fillStyle = '#0a0a0b'; c.fillText(s, d, d);
    c.fillStyle = '#54585c'; c.fillText(s, d * 0.5, d * 0.5);
    c.fillStyle = out ? '#8f8a7e' : fg; c.fillText(s, 0, 0);
    c.lineWidth = Math.max(1, px * 0.022); c.strokeStyle = out ? '#b4afa0' : acc; c.strokeText(s, 0, 0);
  }, lay);
  wear(g, w, h, rng, 0.3);
};

/** 4: the awning's own flap (its geometry is the storefront awning); kept here for the sheet and for flat rows */
const awning: Paint = (g, w, h, a, [bg, fg, acc], rng, l, lay) => {
  fill(g, bg, 0, 0, w, h);
  for (let x = 0; x < w; x += h * 0.42) alpha(g, 0.12, () => fill(g, '#000000', x, 0, h * 0.08, h));
  nameIn(g, a, 'awning', l, { x: h * 0.25, y: h * 0.05, w: w - h * 0.5, h: h * 0.7 }, flat(fg), lay, bg);
  small(g, a.tag, w / 2, h * 0.87, w - h * 0.5, h * 0.17, acc);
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

/** 5: neon tubes bent letter by letter on a dark board */
const neon: Paint = (g, w, h, a, [bg, fg, acc], rng) => {
  fill(g, bg, 0, 0, w, h);
  g.strokeStyle = '#33303a'; g.lineWidth = h * 0.05; g.strokeRect(h * 0.04, h * 0.04, w - h * 0.08, h * 0.92);
  const tube = (col: string, lw: number, f: () => void): void => {
    g.strokeStyle = col; g.lineJoin = 'round'; g.lineCap = 'round';
    alpha(g, 0.14, () => { g.lineWidth = lw * 3; f(); });
    alpha(g, 0.4, () => { g.lineWidth = lw * 1.8; f(); });
    g.lineWidth = lw; f();
    alpha(g, 0.7, () => { g.strokeStyle = '#ffffff'; g.lineWidth = lw * 0.3; f(); });
  };
  const x = w / 2, bw = w - h * 0.8;
  const two = a.name.includes(' ') && a.name.length * 5.6 * ((h * 0.56) / 6) > bw * 1.25;
  const rows = two ? halve(a.name) : [a.name];
  rows.forEach((t, i) => tubeLine(g, t, x, h * (two ? 0.23 + i * 0.34 : 0.39), bw, h * (two ? 0.27 : 0.52), (path, px) => tube(fg, Math.max(1.4, px * 0.09), path)));
  const run = small(g, a.tag, x, h * 0.84, w - h * 1.2, h * 0.15, acc);
  const tw = Math.min(w - h * 1.2, run.total) + run.px;
  for (const s of [-1, 1]) tube(acc, Math.max(1, h * 0.02), () => { g.beginPath(); g.moveTo(w / 2 + s * (tw / 2), h * 0.84); g.lineTo(w / 2 + s * Math.min(w / 2 - h * 0.15, tw / 2 + h * 0.45), h * 0.84); g.stroke(); });
  for (const cx of [h * 0.24, w - h * 0.24]) tube(acc, Math.max(1, h * 0.022), () => { g.beginPath(); g.arc(cx, h * 0.4, h * 0.11, rng.range(0, 1), Math.PI * 1.7); g.stroke(); });
};

/** 6: a vinyl name strip over a red (or amber) dot board that says the rest */
const led: Paint = (g, w, h, a, [bg, fg, acc], rng, l) => {
  fill(g, bg, 0, 0, w, h);
  fill(g, acc, 0, 0, w, h * 0.54);
  nameIn(g, a, 'led', l, { x: h * 0.15, y: h * 0.03, w: w - h * 0.3, h: h * 0.48 }, flat('#17171a'), 'center', acc);
  wear(g, w, h * 0.54, rng, 0.4);
  fill(g, '#3a3c40', 0, h * 0.54, w, h * 0.04);
  const msg = `${a.tag} · ${ASIDES[rng.int(0, ASIDES.length - 1)]}`;
  dots(g, msg.length > 44 ? msg.slice(0, 44) : msg, h * 0.12, h * 0.62, w - h * 0.24, h * 0.33, fg);
  g.strokeStyle = '#55585c'; g.lineWidth = h * 0.035; g.strokeRect(1, 1, w - 2, h - 2);
};

/** 7: gold leaf on black glass, an old Roman with gilt edges */
const gold: Paint = (g, w, h, a, [bg, fg, acc], rng, l, lay) => {
  fill(g, '#4a2f1c', 0, 0, w, h);
  const m = h * 0.08;
  fill(g, bg, m, m, w - 2 * m, h - 2 * m);
  alpha(g, 0.1, () => { g.fillStyle = '#cfe0ea'; g.beginPath(); g.moveTo(w * 0.62, m); g.lineTo(w * 0.78, m); g.lineTo(w * 0.62, h - m); g.lineTo(w * 0.46, h - m); g.closePath(); g.fill(); });
  g.strokeStyle = fg; g.lineWidth = Math.max(1, h * 0.018); g.strokeRect(m * 1.7, m * 1.7, w - m * 3.4, h - m * 3.4);
  nameIn(g, a, 'gold', l, { x: h * 0.55, y: h * 0.13, w: w - h * 1.1, h: h * 0.58 }, (c, s, px) => {
    c.fillStyle = acc; c.fillText(s, px * 0.045, px * 0.045);
    const gr = c.createLinearGradient ? c.createLinearGradient(0, -px / 2, 0, px / 2) : null;
    if (gr) { gr.addColorStop(0, '#fbeebc'); gr.addColorStop(0.5, fg); gr.addColorStop(1, '#a07c34'); }
    c.fillStyle = gr ?? fg; c.fillText(s, 0, 0);
  }, lay);
  small(g, a.tag, w / 2, h * 0.79, w - h * 1.3, h * 0.13, fg, 'roman');
  g.strokeStyle = fg; g.lineWidth = Math.max(1, h * 0.022);
  for (const s of [-1, 1]) {
    const x = w / 2 + s * (w / 2 - h * 0.34);
    g.beginPath(); g.arc(x, h * 0.45, h * 0.1, 0, Math.PI * 1.6); g.stroke();
    g.beginPath(); g.arc(x, h * 0.45, h * 0.05, Math.PI, Math.PI * 2.5); g.stroke();
  }
  for (let i = 0; i < 90; i++) alpha(g, 0.4, () => fill(g, bg, rng.range(m, w - m - 3), rng.range(m, h - m - 3), rng.range(1, 2.5), rng.range(1, 2.5))); // leaf flaking
};

/** 8: a plain enamel board (the flat face of a shop with a projecting sign; also the projecting faces themselves) */
const blade: Paint = (g, w, h, a, [bg, fg, acc], _rng, l, lay) => {
  fill(g, bg, 0, 0, w, h);
  fill(g, acc, 0, 0, w, h * 0.08);
  fill(g, acc, 0, h * 0.92, w, h * 0.08);
  const pad = Math.min(w * 0.05, h * 0.15);
  nameIn(g, a, 'blade', l, { x: pad, y: h * 0.12, w: w - 2 * pad, h: h * (a.tag ? 0.58 : 0.76) }, flat(fg), lay, bg);
  if (a.tag) small(g, a.tag, w / 2, h * 0.8, w - 2 * pad, h * 0.17, fg);
};

/** 9: a banner of cut vinyl tied over the old sign, which shows round it */
const banner: Paint = (g, w, h, a, [bg, fg, acc], rng, l, lay) => {
  // the sign underneath: another trade, years ago
  const old = rng.pick(OLD_TRADES);
  fill(g, '#8b9a93', 0, 0, w, h);
  line(g, old, 'serifCaps', h * 0.1, h * 0.09, w * 0.4, h * 0.17, flat('#43554f'), { align: 'left' });
  line(g, old, 'serifCaps', w * 0.76, h * 0.91, w * 0.4, h * 0.17, flat('#43554f'));
  wear(g, w, h, rng, 1.4);
  // the banner, hung a little askew, sagging in the middle
  const x0 = w * 0.04, x1 = w * 0.96, y0 = h * 0.17, y1 = h * 0.85, sag = h * 0.035, tilt = rng.range(-0.025, 0.025) * h;
  alpha(g, 0.3, () => { g.fillStyle = '#000000'; g.fillRect(x0 + h * 0.04, y0 + h * 0.08, x1 - x0, y1 - y0); });
  g.fillStyle = bg;
  g.beginPath();
  g.moveTo(x0, y0 + tilt); g.quadraticCurveTo(w / 2, y0 + sag * 2, x1, y0 - tilt); g.lineTo(x1, y1 - tilt); g.quadraticCurveTo(w / 2, y1 + sag * 2, x0, y1 + tilt); g.closePath(); g.fill();
  g.strokeStyle = '#3a3630'; g.lineWidth = Math.max(1, h * 0.012);
  for (const [x, y, dx, dy] of [[x0, y0 + tilt, 0, 0], [x1, y0 - tilt, w, 0], [x0, y1 + tilt, 0, h], [x1, y1 - tilt, w, h]]) {
    g.beginPath(); g.moveTo(x, y); g.lineTo(dx, dy); g.stroke();
    disc(g, x + (dx ? -h * 0.05 : h * 0.05), y + (dy ? -h * 0.05 : h * 0.05), h * 0.022, '#8d9296');
  }
  nameIn(g, a, 'banner', l, { x: w * 0.06, y: h * 0.21, w: w * 0.88, h: h * 0.47 }, flat(fg), lay, bg);
  small(g, `GRAND OPENING  ·  ${a.tag}`, w / 2, h * 0.75, (x1 - x0) * 0.86, h * 0.13, acc);
  for (let i = 0; i < 9; i++) alpha(g, 0.07, () => fill(g, i % 2 ? '#ffffff' : '#000000', x0 + (x1 - x0) * rng.range(0.03, 0.95), y0, h * rng.range(0.02, 0.07), y1 - y0));
};

/** 10: a letter board: capitals on rails, some replaced from other sets, the wrong size, the wrong way up */
const letters: Paint = (g, w, h, a, [bg, fg, acc], rng, l) => {
  fill(g, bg, 0, 0, w, h);
  for (const y of [h * 0.1, h * 0.62, h * 0.7, h * 0.94]) alpha(g, 0.28, () => fill(g, '#55585a', 0, y, w, Math.max(1, h * 0.018)));
  line(g, a.name, l, w / 2, h * 0.37, w - h * 0.3, h * 0.5, (c, s, px) => {
    if (rng.next() >= 0.24 || '.I1'.includes(s)) { flat(fg)(c, s, px); return; } // never a thin one: III must read
    const size = rng.pick([0.66, 0.8, 1.16]);
    c.rotate(rng.chance(0.2) ? Math.PI : rng.range(-0.14, 0.14));
    c.font = `700 ${Math.floor(px * size)}px ${FACES[rng.pick(['serifCaps', 'slab', 'roman'] as const)].family}`;
    const cw = Math.max(0.5 * px, c.measureText(s).width + 0.12 * px); // measured in its own face, or an M loses its legs
    if (size < 1) fill(c, rng.pick(['#c0231c', '#1d3f7a', '#2f6b3a']), -cw / 2, -px * 0.45, cw, px * 0.9);
    c.fillStyle = size < 1 ? '#fff6dd' : fg;
    c.fillText(s, 0, rng.range(-0.04, 0.08) * px);
  });
  small(g, `${a.tag}  ·  ${ASIDES[rng.int(0, ASIDES.length - 1)]}`, w / 2, h * 0.82, w - h * 0.4, h * 0.16, acc);
  g.strokeStyle = '#6c7074'; g.lineWidth = h * 0.045; g.strokeRect(1, 1, w - 2, h - 2);
  wear(g, w, h, rng, 0.35);
};

/** 11: a printed window sheet in a frame of warm white bulbs: a sunset, a purple skyline, one fat yellow slab word, and
 *  slanted bands of cans and packets (invented goods, no lettering on any of them) */
const sheets: Paint = (g, w, h, a, [band, fg, other], rng, l) => {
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
  nameIn(g, a, 'sheets', l, { x: m + iw * 0.04, y: m + skyH * 0.06, w: iw * 0.92, h: skyH * 0.88 }, (c, s, px) => {
    c.lineJoin = 'round'; c.lineWidth = px * 0.09; c.strokeStyle = '#4a160a'; c.strokeText(s, 0, 0);
    c.fillStyle = fg; c.fillText(s, 0, 0);
  }, 'center');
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

/** 12: a fascia of weathered brown planks with a dark board fixed to it: fat cream capitals and a small badge (its
 *  goose-neck lamps are geometry; the light they throw is painted) */
const planks: Paint = (g, w, h, a, [bg, fg, acc], rng, l, lay) => {
  const n = 5;
  for (let i = 0; i < n; i++) {
    const y = (h * i) / n;
    fill(g, rng.pick(['#5d4330', '#6b4e37', '#53392a', '#745640']), 0, y, w, h / n + 1);
    alpha(g, 0.6, () => fill(g, '#1f150d', 0, y, w, Math.max(1, h * 0.012)));
    for (let k = 0; k < 14; k++) alpha(g, rng.range(0.1, 0.25), () => fill(g, rng.chance(0.5) ? '#2a1b10' : '#a98a68', rng.range(0, w * 0.9), y + rng.range(h * 0.02, h / n - 2), rng.range(w * 0.03, w * 0.14), 1));
    const seam = rng.range(w * 0.1, w * 0.9);
    fill(g, '#24180f', seam, y, Math.max(1, h * 0.015), h / n);
  }
  const bx = w * 0.015, by = h * 0.06, bw = w - 2 * bx, bh = h * 0.88;
  alpha(g, 0.45, () => fill(g, '#000000', bx + h * 0.03, by + h * 0.04, bw, bh));
  fill(g, bg, bx, by, bw, bh);
  g.strokeStyle = acc; g.lineWidth = Math.max(1, h * 0.018); g.strokeRect(bx + 3, by + 3, bw - 6, bh - 6);
  const r = bh * 0.2, cx = bx + r + h * 0.09, cy = by + bh / 2;
  disc(g, cx, cy, r, acc); disc(g, cx, cy, r * 0.8, bg);
  small(g, 'NY', cx, cy, r * 1.3, r * 1.1, acc, 'slab');
  const x0 = cx + r + h * 0.08, x1 = bx + bw - h * 0.1;
  nameIn(g, a, 'planks', l, { x: x0, y: by + bh * 0.04, w: x1 - x0, h: bh * 0.78 }, shaded(fg, '#000000'), lay, bg);
  small(g, a.tag, (x0 + x1) / 2, by + bh * 0.9, x1 - x0, bh * 0.12, '#c9c4b8');
  // the pools under the lamps
  const lamps = w > h * 6 ? 3 : 2;
  for (let i = 0; i < lamps; i++) {
    const x = ((i + 0.5) * w) / lamps;
    for (const [rr, al] of [[0.95, 0.07], [0.6, 0.08], [0.3, 0.1]] as const) alpha(g, al, () => { g.fillStyle = '#ffd58c'; g.beginPath(); g.arc(x, 0, h * rr, 0, Math.PI); g.fill(); });
  }
  wear(g, w, h, rng, 0.35);
};

const PAINTERS: Record<SignKind, Paint> = { lightbox, painted, channel, awning, neon, led, gold, blade, banner, letters, sheets, planks };

/** Paint one sign of `kind` into (0, 0, w, h). Deterministic from the art, size and seed. */
export function paintShopSign(g: G, w: number, h: number, kind: SignKind, art: SignArt, seed: number): void {
  const rng = new Rng(seed >>> 0);
  const set = PALETTES[kind];
  const a = { ...art, name: art.name.toUpperCase(), tag: art.tag.toUpperCase() };
  g.save();
  g.beginPath(); g.rect(0, 0, w, h); g.clip();
  PAINTERS[kind](g, w, h, a, art.colors ?? set[art.pal % set.length], rng, letteringOf(kind, art.pal, a.name), layoutOf(kind, a.name, w / Math.max(1, h)));
  g.restore();
}
