/**
 * ROOMS2: THE WAX MUSEUM. A corner deli at the front (cold cuts, coffee, rolls, the cat, lucky-number posters) and, past a waist-high
 * shelf of tins with a bead curtain in the gap, the record room: crates with dividers, parody sleeves on the wall, a worn rug.
 * Odette runs both from one counter. The listening post is in the front corner. Every title, artist and brand is invented.
 */
import { Rng } from '@/core/Rng';
import { buildPerson } from '@/entities/models/pedMesh';
import { PROCEDURAL_RECORDS } from '@/game/records';
import { INTERIORS } from '../defs';
import type { Room, RoomDeps, Spot } from '../rooms';
import { ShopKit } from './kit';
import { shopShell } from './shell';
import { beam, disc } from './extra';
import { uvOf, type AtlasDef, type Panel } from './atlas';

const sign = (w: number, h: number, t: string, bg: string, fg: string): Panel => ({ kind: 'sign', w, h, text: t, bg, fg });
const ANTON = '"Anton", Impact, "Arial Narrow", sans-serif';
const BARLOW = '"Barlow Condensed", "Arial Narrow", sans-serif';

/** a made-up sleeve: flat shapes and two lines of type, one of five layouts */
function sleeve(title: string, artist: string, a: string, b: string, style: number): Panel {
  return { kind: 'art', w: 128, h: 128, paint: (g, w, h) => {
    g.fillStyle = b; g.fillRect(0, 0, w, h);
    g.fillStyle = a; g.strokeStyle = a;
    if (style === 0) { g.beginPath(); g.arc(w * 0.5, h * 0.56, 40, 0, 7); g.fill(); g.fillStyle = b; g.beginPath(); g.arc(w * 0.5, h * 0.56, 12, 0, 7); g.fill(); }
    else if (style === 1) for (let i = 0; i < 6; i++) g.fillRect(0, 40 + i * 14, w, 6 - i * 0.5);
    else if (style === 2) { g.beginPath(); g.moveTo(10, h - 10); g.lineTo(w * 0.5, 34); g.lineTo(w - 10, h - 10); g.fill(); }
    else if (style === 3) for (let i = 0; i < 16; i++) g.fillRect(10 + (i % 4) * 29, 38 + Math.floor(i / 4) * 22, 20, 15 - (i % 3) * 3);
    else { g.lineWidth = 7; for (let r = 12; r < 62; r += 15) { g.beginPath(); g.arc(w * 0.5, h, r, Math.PI, 0); g.stroke(); } }
    g.textAlign = 'center'; g.textBaseline = 'middle';
    const line = (t: string, y: number, px: number, family: string): void => {
      let s = px; g.font = `${s}px ${family}`;
      while (s > 8 && g.measureText(t).width > w - 10) { s--; g.font = `${s}px ${family}`; }
      g.fillStyle = 'rgba(0,0,0,0.6)'; g.fillRect(3, y - px * 0.62, w - 6, px * 1.2);
      g.fillStyle = '#f7f1df'; g.fillText(t, w / 2, y + 1);
    };
    line(title.toUpperCase(), 18, 20, ANTON); line(artist, h - 12, 14, BARLOW);
    g.strokeStyle = 'rgba(255,255,255,0.18)'; g.lineWidth = 2; g.beginPath(); g.arc(w * 0.56, h * 0.5, 52, 0, 7); g.stroke(); // the ring a record wears through its sleeve
  } };
}

/** records on a shelf, spine out: thin uprights in worn colours, a few leaning */
export const lpSpines = (seed: number): Panel => ({ kind: 'art', w: 512, h: 80, paint: (g, w, h) => {
  let s = seed * 977 + 13;
  const rnd = (): number => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  const hues = ['#d8d0bc', '#1d1e24', '#8a3f34', '#33506a', '#b08a3c', '#4a6247', '#6a4a6e', '#c4b79a', '#2a2c30', '#a8572e', '#e6dfcb'];
  g.fillStyle = '#171310'; g.fillRect(0, 0, w, h);
  let x = 1;
  while (x < w - 3) {
    const sw = 3 + Math.floor(rnd() * 4), top = 4 + rnd() * 6, lean = rnd() < 0.04 ? 9 : 0;
    g.fillStyle = hues[Math.floor(rnd() * hues.length)];
    g.beginPath(); g.moveTo(x, h); g.lineTo(x + lean, top); g.lineTo(x + lean + sw, top); g.lineTo(x + sw, h); g.fill();
    if (rnd() < 0.3) { g.fillStyle = 'rgba(255,248,228,0.7)'; g.fillRect(x + 0.5 + lean * 0.5, h * (0.25 + rnd() * 0.3), sw - 1, 8 + rnd() * 18); }
    x += sw + 1 + lean;
  }
} });

const EXTRA: Array<[string, string, string, string]> = [
  ['Rent Due Dub', 'Landlord Echo', '#e8c21a', '#22303a'], ['Two Transfers', 'The G Never Came', '#8ac926', '#2b1d3a'],
  ['Chopped & Spun', 'DJ Hero Roll', '#f4a261', '#3d1c10'], ['Quiet Hours', 'Upstairs Neighbor', '#cfe1ff', '#31456b'],
];
const COVERS: Panel[] = [
  ...PROCEDURAL_RECORDS.slice(0, 8).map((r, i) => sleeve(r.title, r.artist, r.colors[0], r.colors[1], i % 5)),
  ...EXTRA.map(([t, a, c, d], i) => sleeve(t, a, c, d, (i + 2) % 5)),
];

export const DELI_ATLAS: AtlasDef = {
  name: 'waxdeli',
  panels: {
    ...Object.fromEntries(COVERS.map((p, i) => [`c${i}`, p])),
    wax: sign(512, 112, 'THE WAX MUSEUM|no figures inside  ·  heroes  ·  no requests', '#141414', '#ffd23f'),
    what: sign(384, 80, 'RECORDS? WHAT RECORDS.', '#2a2016', '#f4efdd'),
    menu: sign(384, 224, 'HEROES|TURKEY & PROVOLONE  $7|HAM, "NOT THAT ONE"  $6|THE B-SIDE  $8|ROLL w/ BUTTER  $1.50', '#173226', '#f4efdd'),
    coffee: sign(192, 96, 'COFFEE $1.25|strong, then stronger', '#5a2f16', '#ffe9bf'),
    lucky: sign(192, 192, 'LUCKY|PIGEON|DRAWS NIGHTLY|maybe you', '#c8372a', '#fff4c8'),
    scratch: sign(192, 192, 'SCRATCH-A-LITTLE|$1|win up to|another ticket', '#1f6f4a', '#fff4c8'),
    cat: sign(192, 96, 'THE CAT IS NOT|FOR SALE', '#f4efdd', '#7a1f1f'),
    cards: sign(192, 64, 'CARDS $8 MIN. SORRY.', '#f4efdd', '#1c1c1c'),
    post: sign(256, 112, 'LISTENING POST|headphones down gently', '#0f4156', '#eafcff'),
    karma: sign(256, 64, 'NO REFUNDS. KARMA.', '#fff2b0', '#22242a'),
    out: sign(128, 64, 'EXIT', '#14703c', '#ffffff'),
    dHouse: sign(128, 40, 'HOUSE', '#f4efdd', '#1c1c1c'), dHip: sign(128, 40, 'HIP HOP', '#f4efdd', '#1c1c1c'), dSoul: sign(128, 40, 'SOUL-ISH', '#f4efdd', '#1c1c1c'),
    dNew: sign(128, 40, 'NEW IN', '#ffd23f', '#1c1c1c'), dOdd: sign(128, 40, 'ODD ONES', '#f4efdd', '#1c1c1c'), d2: sign(128, 40, '2 FOR $20', '#ff8a5c', '#1c1c1c'),
    fly1: sign(128, 176, 'BASEMENT|SOUNDS|saturday|$5 till 12', '#e0447c', '#fff6ea'),
    fly2: sign(128, 176, 'LOST CAT?|no, found.|HE LIVES HERE|NOW', '#e9e6da', '#222222'),
    fly3: sign(128, 176, 'DECK|LESSONS|patient-ish|ask inside', '#2b6c9e', '#f4f4f0'),
    stick: sign(160, 48, 'SUPPORT YOUR B-SIDES', '#111111', '#8dff9a'), stick2: sign(128, 48, 'PLAY IT LOUD-ISH', '#ff70a6', '#1c1c1c'),
    spines: lpSpines(41), cans: { kind: 'goods', w: 512, h: 80, what: 'can', seed: 42 },
    chips: { kind: 'goods', w: 512, h: 96, what: 'bag', seed: 43 }, soda: { kind: 'goods', w: 384, h: 96, what: 'bottle', seed: 44 },
  },
};

const SLEEVE_HUES = ['#d9822b', '#2b1b0e', '#e63946', '#1d1d2c', '#3a86ff', '#e9e2cd', '#ff70a6', '#06d6a0', '#f72585', '#39434d', '#c7b27a', '#8a1f3d'];
const DIVIDERS = ['dHouse', 'dHip', 'dSoul', 'dNew', 'dOdd', 'd2'];

/**
 * One record crate on legs, its sleeves leaning back in rows, seen from the south (`face` 's') or from the east ('e').
 * `span` is along the rows of sleeves' width, `deep` the way you flip.
 */
function crate(k: ShopKit, rng: Rng, x: number, z: number, span: number, deep: number, face: 's' | 'e', n: number): void {
  // (u across the sleeve, v back from the customer) to the room
  const at = (u: number, v: number): [number, number] => (face === 's' ? [x + u, z - v] : [x - v, z - u]);
  const box = (u: number, v: number, y: number, su: number, sh: number, sv: number, c: string): void => {
    const [px, pz] = at(u, v);
    k.box(px, y, pz, face === 's' ? su : sv, sh, face === 's' ? sv : su, c);
  };
  for (const su of [-1, 1]) for (const sv of [-1, 1]) box(su * (span / 2 - 0.05), sv * (deep / 2 - 0.05), 0, 0.06, 0.56, 0.06, '#4c3422');
  box(0, 0, 0.22, span - 0.08, 0.03, deep - 0.08, '#6b4a30');
  box(0, 0, 0.56, span, 0.04, deep, '#8a6a42');
  for (const su of [-1, 1]) box(su * (span / 2 - 0.015), 0, 0.6, 0.03, 0.2, deep, '#9a7848');
  box(0, deep / 2 - 0.015, 0.6, span, 0.26, 0.03, '#8f7044');
  box(0, -deep / 2 + 0.015, 0.6, span, 0.12, 0.03, '#a8844f');
  // under the crate, the overflow
  box(-span * 0.2, 0, 0.25, span * 0.45, 0.24, deep * 0.7, rng.pick(['#7a5c38', '#2b4f9e', '#5e432f']));
  const cols = Math.max(2, Math.floor(span / 0.36)), rows = Math.floor((deep - 0.16) / 0.055);
  const cw = (span - 0.08) / cols;
  for (let c = 0; c < cols; c++) {
    const u = -span / 2 + 0.04 + cw * (c + 0.5);
    const divider = 2 + Math.floor(rng.next() * (rows - 4));
    for (let r = 0; r < rows; r++) {
      const v = -deep / 2 + 0.07 + r * 0.055, lean = 0.05 + rng.next() * 0.035, hw = Math.min(0.155, cw / 2 - 0.01), top = 0.9 + rng.range(-0.012, 0.012);
      const q = (du: number, y: number, dv: number): [number, number, number] => { const [px, pz] = at(u + du, v + dv); return [px, y, pz]; };
      const col = rng.pick(SLEEVE_HUES);
      k.solid.quad(q(-hw, 0.62, 0), q(hw, 0.62, 0), q(hw, top, lean), q(-hw, top, lean), col, 0.92);
      k.solid.quad(q(-hw, top, lean), q(hw, top, lean), q(hw, top + 0.006, lean + 0.012), q(-hw, top + 0.006, lean + 0.012), '#e9e2cd', 1);
      if (r === 0) { // the front one shows its cover
        k.art.quad(q(-hw, 0.66, -0.006), q(hw, 0.66, -0.006), q(hw, top - 0.02, lean - 0.012), q(-hw, top - 0.02, lean - 0.012), 0xffffff, 1, uvOf(DELI_ATLAS, `c${(n * 3 + c) % COVERS.length}`));
      }
      if (r === divider) {
        const tab = hw * 0.55, off = (c % 2 ? 1 : -1) * (hw - tab);
        k.art.quad(q(off - tab, top - 0.03, lean - 0.004), q(off + tab, top - 0.03, lean - 0.004), q(off + tab, top + 0.065, lean + 0.02), q(off - tab, top + 0.065, lean + 0.02), 0xffffff, 1, uvOf(DELI_ATLAS, DIVIDERS[(n + c * 2) % DIVIDERS.length]));
      }
    }
  }
  const [wx, wz] = at(0, 0);
  k.contact(wx, wz, face === 's' ? span : deep, face === 's' ? deep : span);
  k.col.solid(wx, wz, face === 's' ? span : deep, face === 's' ? deep : span);
}
/** a turntable on a top at height y */
export function turntable(k: ShopKit, x: number, y: number, z: number, label: string): void {
  k.box(x, y, z, 0.42, 0.06, 0.34, '#c9ccd0');
  k.cyl(x - 0.04, z, 0.145, y + 0.06, y + 0.075, '#141416', 12);
  k.cyl(x - 0.04, z, 0.05, y + 0.075, y + 0.078, label, 8);
  k.cyl(x - 0.04, z, 0.006, y + 0.078, y + 0.1, '#e9e9e9', 4);
  k.box(x + 0.16, y + 0.06, z - 0.11, 0.05, 0.05, 0.05, '#6b7075');
  k.box(x + 0.14, y + 0.1, z - 0.02, 0.016, 0.012, 0.19, '#e4e6e8');
  k.box(x + 0.13, y + 0.085, z + 0.075, 0.03, 0.025, 0.04, '#222222');
  k.box(x + 0.16, y + 0.061, z + 0.12, 0.03, 0.008, 0.06, '#e63946', true);
}

/** headphones lying flat, or hung on a peg (`hang`) */
export function headphones(k: ShopKit, x: number, y: number, z: number, hang = false): void {
  const pts: Array<[number, number]> = [[-0.1, 0], [-0.095, 0.08], [-0.05, 0.125], [0.05, 0.125], [0.095, 0.08], [0.1, 0]];
  pts.forEach(([a, b], i) => {
    if (!i) return;
    const [pa, pb] = pts[i - 1], n = 4;
    for (let j = 0; j <= n; j++) { const u = pa + (a - pa) * (j / n), v = pb + (b - pb) * (j / n); if (hang) k.box(x, y + v, z + u, 0.025, 0.025, 0.03, '#1b1b1f'); else k.box(x + u, y, z - v, 0.03, 0.022, 0.03, '#1b1b1f'); }
  });
  for (const s of [-0.1, 0.1]) { if (hang) k.box(x, y - 0.07, z + s, 0.075, 0.095, 0.04, '#b3261a'); else k.box(x + s, y, z + 0.01, 0.045, 0.045, 0.09, '#b3261a'); }
}

export function buildDeli(deps: RoomDeps): Room {
  const def = INTERIORS.deli; const { w, d, h } = def;
  const k = new ShopKit('deli', deps, def.origin, DELI_ATLAS);
  const rng = new Rng('rooms2-deli');
  k.solid.dim = 0.84;
  shopShell(k, rng, w, d, h, { wall: '#d8c7a3', dado: '#3f6b58', floorA: '#c9b79a', floorB: '#7d3b32', tile: 0.5, ceil: '#bdb4a1', grid: '#8a8272', window: '#bfd8e0' });
  const hx = w / 2, hz = d / 2;

  // ---- the record room: old boards over the deli's tiles, a rug worn through in the middle
  for (let i = 0; i < 20; i++) {
    let z = -hz;
    while (z < 0.02) { const len = Math.min(0.02 - z, rng.range(0.8, 2.2)); k.flat(-hx + 0.25 + i * 0.5, 0.007, z + len / 2, 0.488, len - 0.012, rng.pick(['#6b4a30', '#5e3f28', '#735034', '#64452c']), true, 0.95); z += len; }
  }
  k.flat(-0.6, 0.009, -1.75, 3.6, 1.9, '#d9b36a');
  k.flat(-0.6, 0.01, -1.75, 3.4, 1.7, '#7a2a2e');
  k.flat(-0.6, 0.011, -1.75, 2.7, 1.15, '#22506a');
  k.flat(-0.6, 0.012, -1.75, 2.4, 0.9, '#8c3b3b');
  for (let i = 0; i < 7; i++) k.flat(-0.6 + rng.range(-0.5, 0.5), 0.013 + i * 0.0002, -1.75 + rng.range(-0.3, 0.3), rng.range(0.25, 0.6), rng.range(0.15, 0.4), '#9a6a52');
  for (let i = 0; i < 24; i++) k.flat(-2.4 + i * 0.155, 0.014, i % 2 ? -0.74 : -2.76, 0.05, 0.14, '#d9c9a0');

  // ---- the shelf that half hides it: tins and crisps on the deli side, posters on the record side
  const pz = 0.2;
  const run = (x0: number, x1: number): void => {
    const len = x1 - x0, cx = (x0 + x1) / 2;
    k.box(cx, 0, pz, len, 0.1, 0.36, '#3b2a1a');
    k.box(cx, 0.1, pz - 0.02, len, 1.36, 0.06, '#5e432f');
    for (const y of [0.52, 0.98, 1.44]) k.box(cx, y, pz + 0.04, len, 0.035, 0.3, '#8a6a42');
    k.box(x0 + 0.02, 0.1, pz, 0.04, 1.4, 0.36, '#5e432f'); k.box(x1 - 0.02, 0.1, pz, 0.04, 1.4, 0.36, '#5e432f');
    k.block(cx, pz, len, 0.36, 1.5);
  };
  run(-hx, -1.2);
  for (const [i, key] of ['cans', 'chips', 'cans'].entries()) k.label(key, -2.0, 0.33 + i * 0.46, pz + 0.11, 1.55, i === 1 ? 0.34 : 0.3, 's');
  k.label('fly1', -4.5, 0.95, pz - 0.055, 0.44, 0.6, 'n'); k.label('fly3', -3.95, 0.9, pz - 0.056, 0.44, 0.6, 'n'); k.label('fly2', -3.4, 0.98, pz - 0.057, 0.4, 0.55, 'n');
  k.label('stick', -2.4, 1.2, pz - 0.058, 0.6, 0.18, 'n'); k.label('stick2', -1.7, 0.72, pz - 0.058, 0.46, 0.17, 'n'); k.label('stick', -1.75, 1.05, pz - 0.059, 0.5, 0.15, 'n', 0.8);
  // the way through: two posts, a lintel, a bead curtain tied back, and a card that denies everything
  for (const x of [-1.24, 0.82]) { k.box(x, 0, pz, 0.08, h, 0.1, '#3b2a1a'); k.col.solid(x, pz, 0.1, 0.36); }
  k.box(-0.21, 2.72, pz, 2.14, h - 2.72, 0.07, '#d8c7a3'); k.box(-0.21, 2.66, pz, 2.14, 0.06, 0.11, '#3b2a1a');
  k.label('what', -0.21, 2.95, pz + 0.042, 1.3, 0.24, 's');
  for (const [x0, dir] of [[-1.17, 1], [0.75, -1]] as const) for (let i = 0; i < 3; i++) {
    let px = x0 + dir * i * 0.055, py = 2.66;
    for (let j = 1; j <= 20; j++) {
      const y = 2.66 - j * 0.085, x = x0 + dir * (i * 0.055 + Math.max(0, y - 1.3) * i * 0.03 + Math.min(0, y - 1.3) * 0.06);
      beam(k, [px, py, pz + (i % 2) * 0.025], [x, y, pz + (i % 2) * 0.025], 0.008, '#6b4a30');
      k.ball(x, y, pz + (i % 2) * 0.025, 0.019, ['#b3261a', '#d9a72a', '#2b6c9e', '#e9e4d4'][(i + Math.floor(j / 3)) % 4]);
      px = x; py = y;
    }
  }

  // ---- crates: three along the back wall, three down the west side
  for (let i = 0; i < 3; i++) crate(k, rng, -1.2 + i * 1.7, -hz + 0.62, 1.2, 0.8, 's', i);
  for (const [i, z] of [-3.02, -1.82, -0.62].entries()) crate(k, rng, -hx + 0.5, z, 1.1, 0.8, 'e', i + 3);
  // the wall of sleeves, on two picture rails, and the name over it
  for (let r = 0; r < 2; r++) {
    const y = 1.45 + r * 0.58;
    k.box(-0.85, y - 0.29, -hz + 0.05, 5.6, 0.035, 0.09, '#3b2a1a');
    for (let i = 0; i < 9; i++) k.label(`c${(i + r * 5) % COVERS.length}`, -3.3 + i * 0.61, y, -hz + 0.04 + (i % 3) * 0.002, 0.5, 0.5, 's', r ? 0.96 : 1);
  }
  k.label('wax', -0.85, 2.72, -hz + 0.04, 2.3, 0.5, 's', 1.5);
  k.label('fly1', -hx + 0.03, 1.75, -0.6, 0.5, 0.68, 'e'); k.label('c2', -hx + 0.03, 1.75, -1.55, 0.5, 0.5, 'e'); k.label('c5', -hx + 0.03, 1.72, -2.15, 0.5, 0.5, 'e'); k.label('c9', -hx + 0.03, 1.77, -2.75, 0.5, 0.5, 'e'); k.label('karma', -hx + 0.03, 2.35, -1.8, 1.2, 0.3, 'e');
  // behind the counter: a shelf of singles, Odette's own deck
  for (const y of [1.15, 1.75]) { k.box(3.95, y, -hz + 0.2, 1.7, 0.035, 0.36, '#5e432f'); k.label('spines', 3.95, y + 0.17, -hz + 0.28, 1.62, 0.28, 's'); }
  turntable(k, 3.55, 1.79, -hz + 0.2, '#ffd23f'); k.cyl(4.4, -hz + 0.2, 0.09, 1.785, 2.05, '#9ec4a0', 7); k.ball(4.4, 2.12, -hz + 0.2, 0.13, '#3f7f3c');
  k.box(3.9, 0, -hz + 0.35, 1.5, 0.75, 0.6, '#6b4a30'); k.col.solid(3.9, -hz + 0.35, 1.6, 0.65);

  // ---- the counter
  k.box(2.6, 0, -0.6, 3.2, 0.96, 0.78, '#6e4a2a'); k.box(2.6, 0.96, -0.6, 3.3, 0.06, 0.86, '#c9b79a'); k.block(2.6, -0.6, 3.2, 0.8, 1.02);
  for (let i = 0; i < 9; i++) k.face(1.15 + i * 0.36, 0.5, -0.2 + 0.001, 0.02, 0.9, 's', '#4c3422');
  k.label('wax', 2.15, 0.66, -0.2 + 0.006, 1.3, 0.3, 's'); k.label('cards', 3.45, 0.8, -0.2 + 0.006, 0.7, 0.22, 's'); k.label('stick', 3.5, 0.38, -0.2 + 0.007, 0.55, 0.17, 's'); k.label('fly2', 1.3, 0.3, -0.2 + 0.007, 0.26, 0.36, 's');
  k.box(3.55, 1.02, -0.62, 0.46, 0.2, 0.36, '#2a2c30'); k.box(3.55, 1.22, -0.72, 0.3, 0.2, 0.05, '#2a2c30'); k.face(3.55, 1.32, -0.69, 0.24, 0.12, 's', '#8dff9a', 1.9); // the till
  k.box(1.5, 1.02, -0.55, 0.62, 0.07, 0.42, '#4c3422'); for (let i = 0; i < 8; i++) k.box(1.27 + i * 0.065, 1.09, -0.55, 0.045, 0.1, 0.32, SLEEVE_HUES[(i * 5) % SLEEVE_HUES.length]); // a box of new arrivals
  k.cyl(2.25, -0.45, 0.09, 1.02, 1.24, '#bfd3da', 8); for (let i = 0; i < 9; i++) k.ball(2.25 + rng.range(-0.05, 0.05), 1.05 + rng.range(0, 0.12), -0.45 + rng.range(-0.05, 0.05), 0.028, rng.pick(['#e63946', '#ffd60a', '#06d6a0']));
  for (let i = 0; i < 2; i++) { k.cyl(2.65 + i * 0.25, -0.42, 0.012, 1.02, 1.32, '#8d9294', 4); k.ball(2.65 + i * 0.25, 1.33, -0.42, 0.03, '#e8c21a'); } // tip flags
  // the warm lamp on the end of the counter
  k.cyl(4.05, -0.45, 0.09, 1.02, 1.05, '#6b4a30', 8); k.cyl(4.05, -0.45, 0.015, 1.05, 1.34, '#c9a14a', 5); k.cyl(4.05, -0.45, 0.14, 1.34, 1.52, '#ffcf7a', 9); k.box(4.05, 1.33, -0.45, 0.16, 0.012, 0.16, '#fff1c4', true);
  for (const r of [0.45, 0.8]) pool(k, 4.05, 1.035 + r * 0.004, -0.55, r * 0.5, '#ffb347');

  // ---- the deli: the cold case down the west wall, with the cat on it
  const cx = -hx + 0.45;
  k.box(cx, 0, 2.2, 0.8, 0.72, 2.0, '#d8d4ca'); k.box(cx + 0.405, 0.1, 2.2, 0.012, 0.16, 1.9, '#b3261a', true);
  k.box(cx - 0.05, 0.72, 2.2, 0.66, 0.02, 1.9, '#aeb4b8');
  const meats = ['#c8655a', '#e3a08a', '#e8c98a', '#f1dfa0', '#9a3f36', '#d98a6a'];
  for (let i = 0; i < 6; i++) { const z = 1.38 + i * 0.33; k.box(cx - 0.02, 0.74, z, 0.46, 0.04, 0.28, '#f4f4f0'); for (let j = 0; j < 3; j++) k.box(cx - 0.12 + j * 0.13, 0.78, z + rng.range(-0.02, 0.02), 0.11, 0.07 + rng.next() * 0.09, 0.22, meats[(i + j) % 6]); k.box(cx + 0.24, 0.74, z, 0.02, 0.1, 0.1, '#fff2b0', true); }
  k.pane(cx + 0.4, 0.92, 2.2, 2.0, 0.42, 'e'); k.box(cx - 0.02, 1.13, 2.2, 0.82, 0.04, 2.04, '#c9ccd0');
  for (const z of [1.2, 3.2]) k.box(cx + 0.38, 0.72, z, 0.04, 0.42, 0.04, '#c9ccd0');
  k.block(cx, 2.2, 0.82, 2.04, 1.15);
  // slicer, bread
  k.box(cx - 0.05, 1.17, 1.45, 0.34, 0.08, 0.3, '#aeb4b8'); disc(k, cx + 0.02, 1.36, 1.45, 0.13, 'e', '#e4e6e8', 10); k.box(cx - 0.12, 1.25, 1.45, 0.1, 0.12, 0.22, '#8d9294');
  // the cat: a loaf with ears, on the warm end of the case
  const cz = 2.85;
  k.box(cx + 0.02, 1.15, cz, 0.22, 0.1, 0.36, '#d98a3a'); k.ball(cx + 0.02, 1.27, cz - 0.1, 0.14, '#d98a3a'); k.ball(cx + 0.02, 1.28, cz + 0.02, 0.16, '#cf8334'); k.ball(cx + 0.02, 1.26, cz + 0.14, 0.13, '#c97a2e'); for (const sd of [-0.07, 0.07]) k.box(cx + 0.15, 1.15, cz - 0.14 + sd, 0.11, 0.045, 0.05, '#f4e0d0');
  const hx0 = cx + 0.13, hz0 = cz - 0.2; // the head turned to the room
  k.ball(hx0, 1.41, hz0, 0.11, '#e29a4a'); for (const sd of [-1, 1]) { k.box(hx0, 1.48, hz0 + sd * 0.06, 0.035, 0.08, 0.045, '#c9762a'); k.box(hx0 + 0.105, 1.425, hz0 + sd * 0.037, 0.006, 0.014, 0.028, '#1c2a10', true); }
  k.ball(hx0 + 0.09, 1.385, hz0, 0.035, '#f4e0d0');
  for (let i = 0; i < 6; i++) k.ball(cx - 0.02, 1.3 + i * 0.06, cz + 0.22 + Math.sin(i * 0.7) * 0.05, 0.042, i % 2 ? '#c9762a' : '#e29a4a'); // tail up
  k.label('menu', -hx + 0.035, 2.2, 2.2, 1.7, 1.0, 'e'); k.label('cat', -hx + 0.036, 1.56, 1.95, 0.55, 0.28, 'e');
  // coffee and rolls against the back of the shelf
  k.box(-3.2, 0, 0.62, 1.5, 0.9, 0.46, '#4c3422'); k.box(-3.2, 0.9, 0.62, 1.56, 0.04, 0.5, '#aeb4b8'); k.col.solid(-3.2, 0.62, 1.56, 0.5);
  for (const x of [-3.75, -3.42]) { k.cyl(x, 0.6, 0.13, 0.94, 1.32, '#c9ccd0', 9); k.cyl(x, 0.6, 0.1, 1.32, 1.37, '#2a2c30', 9); k.box(x, 1.04, 0.75, 0.04, 0.04, 0.05, '#b3261a'); }
  for (let i = 0; i < 4; i++) { k.cyl(-3.12 + (i % 2) * 0.1, 0.55 + Math.floor(i / 2) * 0.14, 0.038, 0.94, 1.08, '#f4f0e4', 6); }
  k.box(-2.7, 0.94, 0.62, 0.42, 0.07, 0.34, '#9a7448'); for (let i = 0; i < 7; i++) k.ball(-2.84 + (i % 4) * 0.1, 1.05 + (i > 3 ? 0.06 : 0), 0.55 + (i % 3) * 0.07, 0.065, i % 2 ? '#d9a55a' : '#c98f45');
  k.label('coffee', -3.5, 1.56, pz + 0.19, 0.6, 0.3, 's', 1.4);
  // the drinks cooler, front east
  k.box(hx - 0.3, 0, 3.15, 0.55, 2.05, 1.0, '#8a1f24'); k.face(hx - 0.578, 1.08, 3.15, 0.9, 1.7, 'w', '#dff0f4', 1.85);
  for (let s = 0; s < 4; s++) { k.box(hx - 0.6, 0.32 + s * 0.4, 3.15, 0.04, 0.02, 0.9, '#b9bfc4'); k.label('soda', hx - 0.605, 0.49 + s * 0.4, 3.15, 0.86, 0.3, 'w'); }
  k.pane(hx - 0.63, 1.08, 3.15, 0.9, 1.72, 'w'); k.block(hx - 0.3, 3.15, 0.6, 1.02, 2.05);
  // the street beyond the windows: the houses across the way, low and pale, behind the glazing bars
  const wide = hx - 1.25;
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) {
    const x = s * (1.16 + (wide - 0.12) * (i + 0.5) / 6), top = [1.62, 1.9, 1.74, 1.55, 1.84, 1.68][(i + (s > 0 ? 3 : 0)) % 6];
    k.face(x, (0.86 + top) / 2, hz - 0.029, (wide - 0.12) / 6, top - 0.86, 'n', ['#a9735c', '#b98a6a', '#8f6a62'][i % 3], 1);
    for (let j = 0; j < 2; j++) k.face(x, 1.12 + j * 0.3, hz - 0.031, 0.16, 0.18, 'n', '#5d6c78', 1);
  }
  for (const s of [-1, 1]) for (let i = 1; i < 3; i++) k.face(s * (1.1 + wide / 2) - wide / 2 + (wide * i) / 3, 1.7, hz - 0.034, 0.05, 1.68, 'n', '#2b2f33');
  // lucky numbers in the windows, a mat, the way out
  k.label('lucky', -3.5, 1.7, hz - 0.045, 0.62, 0.62, 'n'); k.label('scratch', -2.55, 1.55, hz - 0.046, 0.52, 0.52, 'n'); k.label('lucky', 2.4, 1.45, hz - 0.045, 0.44, 0.44, 'n'); k.label('fly1', 3.6, 1.8, hz - 0.046, 0.46, 0.63, 'n');
  k.flat(0, 0.012, 3.45, 1.5, 0.7, '#2f3a30'); k.label('out', 0, 2.8, hz - 0.05, 0.6, 0.3, 'n');

  // ---- the listening post: two decks, headphones, a stool, its own lamp
  const lx = hx - 0.8, lz = 1.8;
  k.flat(lx - 0.75, 0.009, lz, 1.3, 1.5, '#2d3b4d'); k.flat(lx - 0.75, 0.01, lz, 1.1, 1.3, '#8a6a42');
  k.box(lx, 0.82, lz, 0.92, 0.06, 0.6, '#3b2a1a'); for (const s of [-1, 1]) for (const t of [-1, 1]) k.box(lx + s * 0.4, 0, lz + t * 0.24, 0.05, 0.82, 0.05, '#3b2a1a');
  k.box(lx, 0.3, lz, 0.84, 0.03, 0.5, '#5e432f'); k.label('spines', lx - 0.02, 0.48, lz + 0.26, 0.8, 0.3, 's'); k.label('spines', lx - 0.43, 0.48, lz, 0.48, 0.3, 'w');
  turntable(k, lx - 0.22, 0.88, lz, '#e63946'); turntable(k, lx + 0.23, 0.88, lz, '#2ec4b6');
  k.block(lx, lz, 0.9, 0.6, 0.95);
  k.box(hx - 0.06, 1.42, lz, 0.1, 0.03, 0.03, '#c9a14a'); headphones(k, hx - 0.12, 1.4, lz, true);
  k.label('post', hx - 0.03, 1.95, lz, 1.0, 0.44, 'w');
  k.cyl(lx - 0.2, lz + 0.62, 0.17, 0.5, 0.56, '#b3261a', 9); k.cyl(lx - 0.2, lz + 0.62, 0.03, 0, 0.5, '#8d9294', 5); k.cyl(lx - 0.2, lz + 0.62, 0.16, 0, 0.03, '#2a2c30', 8);

  // ---- ceiling: tubes over the deli, two shaded bulbs over the records with their pools of light
  for (const x of [-2.4, 2.4]) { k.box(x, h - 0.09, 2.2, 0.3, 0.08, 1.5, '#d9d6cc'); k.box(x, h - 0.11, 2.2, 0.18, 0.03, 1.4, '#f4fbff', true); }
  for (const x of [-2.2, 1.0]) {
    k.box(x, 2.82, -1.7, 0.012, h - 2.82, 0.012, '#1c1c1c'); k.cyl(x, -1.7, 0.2, 2.68, 2.82, '#2f5d4a', 9); k.box(x, 2.66, -1.7, 0.2, 0.012, 0.2, '#ffe2a0', true);
    for (const r of [1.3, 0.85]) pool(k, x, 0.016 + r * 0.002, -1.7, r, '#ffc470');
  }

  // ---- Odette, and somebody who has been deciding since noon
  const owner = buildPerson(deps.materials, new Rng('deli-owner'), { variant: 'odette' });
  owner.group.position.set(2.6, 0, -1.3); owner.group.rotation.y = -Math.PI;
  k.group.add(owner.group);
  k.people.push({ m: owner, seed: 1, arms: 0.7 });
  if (!k.phone) k.person(new Rng('deli-cust'), -2.7, -1.65, -Math.PI / 2, false, 0.5);

  const spots: Spot[] = [
    { id: 'exit', kind: 'exit', x: 0, z: d / 2 - 0.7, r: 1.3, label: 'Leave' },
    // H7: the north crates and the counter gave no prompt (the old 2.6 m spot ended before the middle crates)
    { id: 'bins', kind: 'shop', x: -1.8, z: -1.4, r: 4.2, label: 'Browse the bins' },
    { id: 'counter', kind: 'shop', x: 1.2, z: 0.4, r: 1.5, label: 'Browse the bins' },
    { id: 'owner', kind: 'talk', x: 3.4, z: 0.5, r: 1.3, label: 'Talk to the owner' },
    { id: 'listen', kind: 'listen', x: w / 2 - 1.8, z: 1.8, r: 1.4, label: 'Use the listening station' },
  ];
  const group = k.finish(deps.materials);
  return {
    id: 'deli', group, spawn: { x: 0, z: d / 2 - 1.5, heading: 0 }, dancers: 0, spots,
    camera: { minX: -hx, maxX: hx, minZ: -hz, maxZ: hz, ceil: h, dist: 2.7, height: 2.35, look: 1.25, fov: 68, blockers: k.blockers },
    update(t) { k.idle(t); },
  };
}

/** a flat round pool of light (drawn with the glass, so it only tints what is under it) */
function pool(k: ShopKit, x: number, y: number, z: number, r: number, color: string): void {
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2, b = ((i + 1) / 12) * Math.PI * 2;
    k.glass.tri([x, y, z], [x + Math.sin(a) * r, y, z + Math.cos(a) * r], [x + Math.sin(b) * r, y, z + Math.cos(b) * r], color, 2);
  }
}
