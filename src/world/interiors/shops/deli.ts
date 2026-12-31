/**
 * WAXSHOP: THE WAX MUSEUM, a record shop. Waist-high wooden bins (back wall, west wall, two islands) with sleeves edge-on, the
 * front ones leaning and a marker-pen card for each genre, a wall of sleeves to the ceiling, Odette's counter with two decks
 * and speakers behind it, the listening post by the east window. It was a deli: the old menu board and the slicer are what is
 * left. Sleeves are the shop panel's own (`ui/sleeve.ts`) for the records really on sale (`waxStock.ts`).
 */
import { Rng } from '@/core/Rng';
import { buildPerson } from '@/entities/models/pedMesh';
import { cameoFlyer } from './afterloftFlyer';
import type { RecordDef } from '@/game/records';
import { sleeveSvg } from '@/ui/sleeve';
import { INTERIORS } from '../defs';
import type { Room, RoomDeps, Spot } from '../rooms';
import { ShopKit } from './kit';
import { disc } from './extra';
import { uvOf, type AtlasDef, type Panel } from './atlas';
import { bakeLight, carton, cat, pendant, rod, roomShell, scuffs, solid, type Foot, type Lamp } from './retailParts';
import { handLetter, signLetter } from './handLetters';
import { paintSvg } from './svgPaint';
import { appLinks } from '@/game/appLinks';
import { POSTERS_ON, posterMesh } from '@/world/posters/posterSheet';
import { paintParodySleeve, type ParodySleeve } from './parodySleeves';
import { BIN_DEPTH, GENRE_CARD, NEW_CARD, ODD_CARD, ODD_SLEEVES, shelfPlan, shopStock, wallPlan, type Bin } from './waxStock';

const art = (w: number, h: number, paint: (g: CanvasRenderingContext2D, w: number, h: number) => void): Panel => ({ kind: 'art', w, h, paint });

/** px of one sleeve on the room's sheet: 68 of them have to fit beside everything else */
const COVER = 96;
const cover = (r: RecordDef): Panel => art(COVER, COVER, (g, w, h) => {
  g.fillStyle = r.colors[1]; g.fillRect(0, 0, w, h);
  if ('nodsTo' in r) paintParodySleeve(g, w, h, r as ParodySleeve); else paintSvg(g, sleeveSvg(r), w, h);
  g.strokeStyle = 'rgba(255,255,255,0.16)'; g.lineWidth = 1.5; g.beginPath(); g.arc(w * 0.54, h * 0.52, w * 0.43, 0, 7); g.stroke(); // the ring a record wears through
  g.strokeStyle = 'rgba(0,0,0,0.3)'; g.lineWidth = 2; g.strokeRect(1, 1, w - 2, h - 2);
});

/** a card written with a fat pen */
const card = (w: number, h: number, lines: string[], bg = '#efe6cc', fg = '#1d1a17', seed = 3): Panel => art(w, h, (g) => {
  g.fillStyle = bg; g.fillRect(0, 0, w, h);
  const each = (h - 6) / lines.length;
  lines.forEach((l, i) => handLetter(g, l, w / 2, 3 + each * (i + 0.5), each * 0.66, { color: fg, jitter: 0.035, weight: 0.12, maxW: w - 12, seed: seed + i * 31 + l.length }));
});

/** an invented gig flyer: a shape, a big word, two small ones */
const flyer = (top: string, mid: string, foot: string, bg: string, fg: string, seed: number): Panel => art(96, 136, (g, w, h) => {
  g.fillStyle = bg; g.fillRect(0, 0, w, h);
  g.fillStyle = 'rgba(0,0,0,0.22)';
  if (seed % 2) { g.beginPath(); g.arc(w / 2, h * 0.56, w * 0.34, 0, 7); g.fill(); g.fillStyle = bg; g.beginPath(); g.arc(w / 2, h * 0.56, w * 0.1, 0, 7); g.fill(); }
  else for (let i = 0; i < 6; i++) g.fillRect(8, h * 0.42 + i * 9, w - 16, 5 - i * 0.6);
  signLetter(g, top, w / 2, h * 0.17, h * 0.13, fg, bg, 'rgba(0,0,0,0.5)', w - 10);
  handLetter(g, mid, w / 2, h * 0.34, h * 0.075, { color: fg, maxW: w - 10, jitter: 0.02, seed });
  handLetter(g, foot, w / 2, h * 0.9, h * 0.065, { color: fg, maxW: w - 10, jitter: 0.02, seed: seed + 3 });
});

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

const CARDS = [...Object.values(GENRE_CARD), ODD_CARD, NEW_CARD];
const STOCK = shopStock();

export const DELI_ATLAS: AtlasDef = {
  name: 'waxdeli',
  panels: {
    ...Object.fromEntries([...STOCK, ...ODD_SLEEVES].map((r) => [`s:${r.id}`, cover(r)])),
    after: cameoFlyer ? art(96, 136, cameoFlyer) : flyer('ROOF', 'SLOW RECORDS', 'SUNDAY', '#3b2a5e', '#f6b45a', 4), fly1: flyer('BASEMENT', 'SOUNDS', '$5 TILL 12', '#e0447c', '#fff6ea', 1), fly2: flyer('DUB', 'ON THE ROOF', 'BRING A CHAIR', '#e9e0c4', '#1f3b2c', 2),
    fly3: flyer('DECKS', 'LESSONS', 'ASK INSIDE', '#2b6c9e', '#f4f4f0', 3), fly4: flyer('LOST CAT', 'NO, FOUND', 'HE LIVES HERE', '#e9e6da', '#22242a', 4),
    // the one thing left of the deli
    menu: art(256, 144, (g, w, h) => {
      g.fillStyle = '#173226'; g.fillRect(0, 0, w, h); g.strokeStyle = '#8a6a42'; g.lineWidth = 7; g.strokeRect(3.5, 3.5, w - 7, h - 7);
      signLetter(g, 'HEROES', w / 2, 28, 22, '#f4efdd', '#c9b79a', '#06140e', w - 30);
      for (const [i, l] of ['TURKEY - PROVOLONE  $7', 'HAM, NOT THAT ONE  $6', 'ROLL + BUTTER  $1.50'].entries()) {
        handLetter(g, l, w / 2, 58 + i * 24, 12, { color: '#d9d2bc', maxW: w - 34, jitter: 0.02, seed: i + 4 });
        handLetter(g, '-----------------', w / 2, 58 + i * 24, 8, { color: '#c8655a', maxW: w - 30, jitter: 0.12, seed: i + 40 });
      }
      handLetter(g, 'WE SELL WAX NOW', w / 2, 128, 13, { color: '#ffd23f', jitter: 0.05, weight: 0.15, maxW: w - 30, seed: 9 });
    }),
    post: card(192, 112, ['LISTENING', 'POST', 'GENTLY, PLEASE'], '#0f4156', '#eafcff', 11),
    ...Object.fromEntries(CARDS.map((c, i) => [`d:${c}`, card(112, 40, [c], c === NEW_CARD ? '#ffd23f' : '#efe6cc', '#1d1a17', 50 + i)])),
    counter: art(384, 72, (g, w, h) => {
      g.fillStyle = '#141414'; g.fillRect(0, 0, w, h); g.strokeStyle = '#d9b25a'; g.lineWidth = 2; g.strokeRect(4, 4, w - 8, h - 8);
      signLetter(g, 'THE WAX MUSEUM', w / 2, 29, 27, '#e8c25a', '#fff2c4', '#4a3410', w - 28);
      handLetter(g, 'NO FIGURES INSIDE', w / 2, 56, 11, { color: '#f4efdd', maxW: w - 30 });
    }),
    buy: card(160, 64, ['WE BUY CRATES', 'NOT ATTICS'], '#f4efdd', '#7a1f1f', 21),
    cards: card(160, 48, ['CARDS $8 MIN.'], '#f4efdd', '#1c1c1c', 22),
    cat: card(128, 64, ['THE CAT IS', 'NOT FOR SALE'], '#f4efdd', '#7a1f1f', 23),
    stick: card(128, 40, ['SUPPORT YOUR B-SIDES'], '#111111', '#8dff9a', 24),
    stick2: card(128, 40, ['PLAY IT LOUD-ISH'], '#ff70a6', '#1c1c1c', 25),
    out: card(96, 48, ['EXIT'], '#14703c', '#ffffff', 26),
    spines: lpSpines(41),
  },
};

const HUES = ['#d9822b', '#2b1b0e', '#b8323c', '#1d1d2c', '#356fb0', '#e9e2cd', '#c9588a', '#1f9d7a', '#8a2f6a', '#39434d', '#c7b27a', '#8a1f3d', '#e6dfcb'];
const WOOD = '#8a6238', WOOD_DARK = '#5a3d25', WOOD_EDGE = '#a67c4c';

/**
 * One run of bins at waist height: legs, a shelf of crates under it, a box of sleeves over it. Each section has its front sleeve
 * leaning back toward the customer, a row of edges behind it, a marker card standing up, and a second cover further in.
 */
function bins(k: ShopKit, rng: Rng, feet: Foot[], b: Bin): void {
  const D = BIN_DEPTH, L = b.len;
  // (u along the run, v from the customer's edge inward) to the room
  const at = (u: number, v: number): [number, number] => (b.face === 's' ? [b.x + u, b.z + D / 2 - v] : b.face === 'n' ? [b.x - u, b.z - D / 2 + v] : [b.x + D / 2 - v, b.z - u]);
  const p = (u: number, y: number, v: number): [number, number, number] => { const [x, z] = at(u, v); return [x, y, z]; };
  const box = (u: number, v: number, y: number, su: number, sh: number, sv: number, c: string): void => { const [x, z] = at(u, v); k.box(x, y, z, b.face === 'e' ? sv : su, sh, b.face === 'e' ? su : sv, c); };
  const n = b.sections.length, sw = L / n;
  for (let i = 0; i <= n; i++) {
    const u = -L / 2 + 0.035 + (i * (L - 0.07)) / n;
    for (const v of [0.05, D - 0.05]) box(u, v, 0, 0.06, 0.68, 0.06, WOOD_DARK);
    box(u, D / 2, 0.66, 0.025, 0.3, D - 0.04, WOOD); // the boards between sections
  }
  box(0, D / 2, 0.14, L - 0.04, 0.03, D - 0.08, WOOD_DARK);
  box(0, D / 2, 0.66, L, 0.04, D, WOOD);
  box(0, 0.015, 0.7, L, 0.16, 0.03, WOOD_EDGE);
  box(0, 0.012, 0.86, L, 0.018, 0.04, '#c29a66'); // the lip hands have polished
  box(0, D - 0.015, 0.7, L, 0.27, 0.03, WOOD);
  for (const s of [-1, 1]) box(s * (L / 2 - 0.015), D / 2, 0.66, 0.03, 0.3, D, WOOD_EDGE);
  for (let i = 0; i < n; i++) {
    const s = b.sections[i], u = -L / 2 + sw * (i + 0.5);
    const half = Math.min(0.158, sw / 2 - 0.03);
    // the front sleeve, leaning back, its cover to the customer
    const lean = 0.07 + rng.next() * 0.03, du = rng.range(-0.015, 0.015);
    const face = (rec: RecordDef, y0: number, v: number, tip: number, off: number): void => {
      k.art.quad(p(u + off - half, y0, v), p(u + off + half, y0, v), p(u + off + half, y0 + half * 2, v + tip), p(u + off - half, y0 + half * 2, v + tip), 0xffffff, 1, uvOf(DELI_ATLAS, `s:${rec.id}`));
      k.solid.quad(p(u + off - half, y0 + half * 2, v + tip), p(u + off + half, y0 + half * 2, v + tip), p(u + off + half, y0 + half * 2 + 0.006, v + tip + 0.012), p(u + off - half, y0 + half * 2 + 0.006, v + tip + 0.012), '#e9e2cd', 1);
      // its back, for whoever stands on the other side
      k.solid.quad(p(u + off + half, y0, v + 0.008), p(u + off - half, y0, v + 0.008), p(u + off - half, y0 + half * 2, v + tip + 0.008), p(u + off + half, y0 + half * 2, v + tip + 0.008), rec.colors[1], 0.8);
    };
    face(s.front, 0.72, 0.055, lean, du);
    // the sleeves behind it, packed: thin slabs, so the bin is full from every side
    const gap = k.phone ? 0.055 : 0.027;
    for (let v = 0.17; v < D - 0.06; v += gap) {
      const h = 0.985 + rng.range(-0.025, 0.015), col = rng.pick(HUES);
      box(u + rng.range(-0.012, 0.012), v, 0.7, (half - rng.next() * 0.008) * 2, h - 0.7, gap * 0.72, col);
      if (rng.chance(0.55)) box(u, v, h, half * 1.9, 0.004, gap * 0.3, '#e6dfcb'); // a white edge of inner sleeve
    }
    // the card, standing proud of the sleeves, and one somebody pulled up and left
    k.art.quad(p(u - 0.125, 1.035, 0.19), p(u + 0.125, 1.035, 0.19), p(u + 0.125, 1.125, 0.22), p(u - 0.125, 1.125, 0.22), 0xffffff, 1.08, uvOf(DELI_ATLAS, `d:${s.card}`));
    face(s.back, 0.76 + rng.next() * 0.02, 0.37 + rng.next() * 0.06, 0.05, rng.range(-0.02, 0.02));
    // price dot
    k.solid.quad(p(u + du + half - 0.07, 0.95, 0.048 + lean * 0.8), p(u + du + half - 0.025, 0.95, 0.048 + lean * 0.8), p(u + du + half - 0.025, 0.995, 0.048 + lean * 0.95), p(u + du + half - 0.07, 0.995, 0.048 + lean * 0.95), rng.pick(['#ffd23f', '#ff6b4a', '#8dff9a']), 1.1);
    // under it: a crate of the overflow
    if ((i + (b.id.length % 2)) % 3 !== 2) {
      const col = rng.pick(['#7a5c38', '#2b4f9e', '#9b3b2a', '#4c5a3a']), cw = Math.min(0.42, sw - 0.14), cu = u + rng.range(-0.05, 0.05);
      box(cu, D / 2, 0.17, cw, 0.2, 0.42, col); box(cu, D / 2 - 0.212, 0.3, cw * 0.4, 0.035, 0.004, '#171310');
      for (let j = 0; j < (k.phone ? 3 : 7); j++) box(cu, D / 2 - 0.17 + j * 0.052, 0.37, cw - 0.05, 0.06 + rng.next() * 0.035, 0.012, rng.pick(HUES));
    }
  }
  const [cx, cz] = at(0, D / 2);
  solid(k, feet, cx, cz, b.face === 'e' ? D : L, b.face === 'e' ? L : D, 1.15);
}

/** the floor: old boards laid front to back, paler where everyone walks */
function boards(k: ShopKit, rng: Rng, w: number, d: number): void {
  k.flat(0, 0, 0, w, d, '#2a1f16');
  const step = 0.2, n = Math.round(w / step);
  for (let i = 0; i < n; i++) {
    const x = -w / 2 + (i + 0.5) * step;
    let z = -d / 2;
    while (z < d / 2 - 0.01) {
      const len = Math.min(d / 2 - z, rng.range(0.6, 1.3));
      const worn = (Math.abs(x) < 0.9 && z > -0.5) || Math.abs(x + 2.2) < 0.4 ? 1.14 : 1;
      k.flat(x, 0.004, z + len / 2, step - 0.008, len - 0.008, rng.pick(['#7d5634', '#6d4a2d', '#8a623c', '#74502f', '#66432a']), true, worn * (0.92 + rng.next() * 0.14) * (rng.chance(0.025) ? 0.75 : 1));
      z += len;
    }
  }
}

/** a string of bulbs that sags between hooks */
function bulbs(k: ShopKit, x0: number, x1: number, z: number, y: number, spans: number): void {
  let px = x0, py = y;
  const n = spans * 6;
  for (let i = 1; i <= n; i++) {
    const u = i / n, x = x0 + (x1 - x0) * u, sag = y - 0.16 * Math.sin(((u * spans) % 1) * Math.PI);
    rod(k, [px, py, z], [x, sag, z], 0.008, '#1d1a17');
    if (i % 3 === 1 || i % 3 === 2) { k.box(x, sag - 0.04, z, 0.022, 0.03, 0.022, '#2a2c30'); k.box(x, sag - 0.085, z, 0.04, 0.048, 0.04, '#ffd98a', true); }
    px = x; py = sag;
  }
}

/** a studio monitor: cabinet, cone and tweeter, facing +z */
function speaker(k: ShopKit, x: number, y: number, z: number): void {
  k.box(x, y, z, 0.28, 0.44, 0.24, '#26211d');
  disc(k, x, y + 0.15, z + 0.125, 0.1, 's', '#0d0d0f', 14); disc(k, x, y + 0.15, z + 0.13, 0.075, 's', '#3a3f45', 14); disc(k, x, y + 0.15, z + 0.135, 0.026, 's', '#0d0d0f', 10);
  disc(k, x, y + 0.33, z + 0.125, 0.04, 's', '#8d9294', 10); disc(k, x, y + 0.33, z + 0.13, 0.016, 's', '#1b1b1f', 8);
  k.box(x + 0.09, y + 0.025, z + 0.122, 0.015, 0.015, 0.004, '#8dff9a', true);
}

/** a mixer between two decks: faders, knobs, a pair of meters */
function mixer(k: ShopKit, x: number, y: number, z: number): void {
  k.box(x, y, z, 0.36, 0.08, 0.36, '#1d1e22'); k.box(x, y + 0.08, z, 0.33, 0.004, 0.33, '#3a3d44');
  for (let c = 0; c < 3; c++) for (let r = 0; r < 3; r++) k.cyl(x - 0.1 + c * 0.1, z - 0.12 + r * 0.055, 0.014, y + 0.084, y + 0.11, r ? '#c9ccd0' : '#e63946', 6);
  for (const c of [-0.09, 0.09]) { k.box(x + c, y + 0.084, z + 0.085, 0.008, 0.002, 0.11, '#0b0b0d'); k.box(x + c, y + 0.086, z + 0.06 + c * 0.2, 0.045, 0.022, 0.022, '#e9e9e9'); }
  k.box(x, y + 0.084, z + 0.155, 0.12, 0.002, 0.008, '#0b0b0d'); k.box(x + 0.02, y + 0.086, z + 0.155, 0.022, 0.022, 0.035, '#e9e9e9');
  for (const c of [-0.012, 0.012]) for (let i = 0; i < 4; i++) k.box(x + c, y + 0.084, z + 0.03 - i * 0.02, 0.012, 0.003, 0.012, i === 3 ? '#ff5a4a' : '#8dff9a', true);
}

/** a paper bag with its two handles */
function bag(k: ShopKit, x: number, y: number, z: number, color: string): void {
  k.box(x, y, z, 0.24, 0.27, 0.1, color);
  for (const s of [-0.051, 0.051]) { rod(k, [x - 0.06, y + 0.27, z + s], [x - 0.03, y + 0.35, z + s], 0.01, '#5a4630'); rod(k, [x - 0.03, y + 0.35, z + s], [x + 0.03, y + 0.35, z + s], 0.01, '#5a4630'); rod(k, [x + 0.03, y + 0.35, z + s], [x + 0.06, y + 0.27, z + s], 0.01, '#5a4630'); }
}

function plant(k: ShopKit, rng: Rng, x: number, z: number): void {
  k.cyl(x, z, 0.19, 0, 0.36, '#9a4a2c', 10); k.cyl(x, z, 0.21, 0.32, 0.38, '#b35a36', 10);
  for (let i = 0; i < 16; i++) {
    const a = rng.range(0, Math.PI * 2), r = rng.range(0.08, 0.34), y = rng.range(0.62, 1.35), tip: [number, number, number] = [x + Math.sin(a) * r, y, z + Math.cos(a) * r];
    rod(k, [x, 0.38, z], tip, 0.012, '#3d5a2c');
    const s = 0.12, px = Math.cos(a) * s * 0.55, pz = -Math.sin(a) * s * 0.55, out: [number, number, number] = [tip[0] + Math.sin(a) * s, y - 0.04, tip[2] + Math.cos(a) * s];
    const l: [number, number, number] = [tip[0] + px + Math.sin(a) * s * 0.4, y + 0.02, tip[2] + pz + Math.cos(a) * s * 0.4], rr: [number, number, number] = [tip[0] - px + Math.sin(a) * s * 0.4, y + 0.02, tip[2] - pz + Math.cos(a) * s * 0.4];
    const col = rng.pick(['#4f7a3a', '#3f6b34', '#66894a']);
    k.solid.quad(tip, l, out, rr, col, 1); k.solid.quad(tip, rr, out, l, col, 0.8);
  }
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
  const rng = new Rng('waxshop');
  const hx = w / 2, hz = d / 2;
  const feet: Foot[] = [], lamps: Lamp[] = [];
  k.solid.dim = 0.9;
  roomShell(k, w, d, h, { wall: '#c7b48c', dado: '#2f4a44', dadoH: 0.95, rail: '#3b2a1a' }, '#8f8570');
  boards(k, rng, w, d);
  // a rug worn through in the middle, in front of the door
  for (const [y, rw, rd, col] of [[0.009, 2.7, 1.8, '#b8955a'], [0.01, 2.5, 1.6, '#6e2a30'], [0.011, 1.9, 1.05, '#24485c'], [0.012, 1.6, 0.75, '#7e3a38']] as const) k.flat(0.2, y, 2.25, rw, rd, col);
  for (let i = 0; i < 6; i++) k.flat(0.2 + rng.range(-0.45, 0.45), 0.0122 + i * 0.0001, 2.25 + rng.range(-0.35, 0.35), rng.range(0.2, 0.5), rng.range(0.14, 0.3), '#94685a');
  for (let i = 0; i < 18; i++) k.flat(-1.0 + i * 0.141, 0.013, i % 2 ? 3.2 : 1.3, 0.04, 0.12, '#d9c9a0');
  scuffs(k, rng, w, d, 46);

  // ---- the bins
  for (const b of shelfPlan(STOCK)) bins(k, rng, feet, b);

  // the dead corner behind the two runs: crates nobody has got to
  for (const [y, col] of [[0, '#4c5a3a'], [0.3, '#7a5c38'], [0.6, '#2b4f9e']] as const) { k.box(-hx + 0.35, y, -hz + 0.4, 0.56, 0.27, 0.56, col); k.box(-hx + 0.35, y + 0.19, -hz + 0.685, 0.2, 0.04, 0.004, '#171310'); }
  for (let j = 0; j < 9; j++) k.box(-hx + 0.35, 0.87, -hz + 0.22 + j * 0.045, 0.46, 0.05 + rng.next() * 0.06, 0.012, rng.pick(HUES));
  solid(k, feet, -hx + 0.35, -hz + 0.4, 0.58, 0.58, 1.0);

  // ---- the wall of sleeves, four ledges to the ceiling over the back bins
  const PER = 13, ROWS = 4, plan = wallPlan(STOCK, PER * ROWS);
  for (let r = 0; r < ROWS; r++) {
    const y = 2.86 - r * 0.47;
    k.box(-1.75, y - 0.228, -hz + 0.05, 6.1, 0.028, 0.09, WOOD_DARK);
    for (let i = 0; i < PER; i++) {
      const rec = plan[r * PER + i], x = -4.57 + i * 0.47 + rng.range(-0.012, 0.012), z = -hz + 0.035;
      k.art.quad([x - 0.205, y - 0.2, z + 0.045], [x + 0.205, y - 0.2, z + 0.045], [x + 0.205, y + 0.21, z], [x - 0.205, y + 0.21, z], 0xffffff, 1.05, uvOf(DELI_ATLAS, `s:${rec.id}`));
      if (rng.chance(0.55)) disc(k, x + 0.155, y - 0.15, z + 0.062, 0.024, 's', rng.pick(['#ffd23f', '#ff6b4a', '#8dff9a', '#f4efdd']), 8);
    }
  }

  // ---- behind the counter: two decks, a mixer, speakers; shelves of singles with the old slicer holding one row up
  const dz = -hz + 0.34, TOP = 0.9;
  k.box(3.2, TOP - 0.05, dz, 3.3, 0.05, 0.62, '#2f241b'); for (const x of [1.62, 3.2, 4.78]) k.box(x, 0, dz, 0.08, TOP - 0.05, 0.56, WOOD_DARK);
  k.box(3.2, 0.3, dz, 3.2, 0.03, 0.54, WOOD);
  for (const x of [2.0, 2.45, 2.9, 3.5, 3.95, 4.4]) { k.box(x, 0.33, dz, 0.36, 0.28, 0.4, rng.pick(['#7a5c38', '#2b4f9e', '#9b3b2a'])); k.label('spines', x, 0.62, dz + 0.19, 0.33, 0.07, 's'); }
  turntable(k, 2.45, TOP, dz, '#ffd23f'); mixer(k, 3.1, TOP, dz); turntable(k, 3.78, TOP, dz, '#2ec4b6');
  speaker(k, 1.82, TOP, dz - 0.06); speaker(k, 4.55, TOP, dz - 0.06);
  solid(k, feet, 3.2, dz, 3.36, 0.66, 1.3);
  for (const y of [1.68, 2.22]) {
    k.box(3.2, y, -hz + 0.19, 3.3, 0.035, 0.34, WOOD); for (const x of [1.75, 4.65]) k.box(x, y - 0.14, -hz + 0.08, 0.03, 0.14, 0.12, '#2a2c30');
  }
  k.label('spines', 3.55, 1.86, -hz + 0.27, 1.9, 0.3, 's'); k.label('spines', 2.75, 2.4, -hz + 0.27, 2.0, 0.3, 's');
  // the slicer, retired: a bookend
  k.box(2.3, 1.715, -hz + 0.2, 0.34, 0.07, 0.26, '#aeb4b8'); disc(k, 2.44, 1.9, -hz + 0.28, 0.13, 's', '#e4e6e8', 14); disc(k, 2.44, 1.9, -hz + 0.285, 0.03, 's', '#8d9294', 8); k.box(2.2, 1.785, -hz + 0.2, 0.1, 0.13, 0.2, '#b3261a'); rod(k, [2.2, 1.9, -hz + 0.3], [2.3, 2.02, -hz + 0.34], 0.025, '#1b1b1f');
  k.label('fly2', 1.52, 2.0, -hz + 0.03, 0.38, 0.54, 's'); k.label('after', 4.82, 2.0, -hz + 0.03, 0.34, 0.48, 's');

  // ---- the counter
  k.box(2.6, 0, -0.6, 3.2, 0.96, 0.78, '#6e4a2a'); k.box(2.6, 0.96, -0.6, 3.32, 0.055, 0.88, '#b98f5c'); solid(k, feet, 2.6, -0.6, 3.2, 0.8, 1.02);
  for (let i = 0; i < 17; i++) k.face(1.09 + i * 0.188, 0.5, -0.209, 0.012, 0.9, 's', '#4c3422');
  k.label('counter', 2.3, 0.68, -0.2, 1.55, 0.29, 's');
  k.label('cards', 3.55, 0.82, -0.2, 0.5, 0.15, 's'); k.label('stick', 3.6, 0.5, -0.199, 0.46, 0.145, 's'); k.label('stick2', 1.45, 0.3, -0.198, 0.4, 0.125, 's'); k.label('stick2', 3.98, 0.24, -0.197, 0.34, 0.11, 's', 0.8);
  k.label('after', 1.25, 0.66, -0.196, 0.24, 0.34, 's'); k.label('fly4', 3.95, 0.66, -0.195, 0.24, 0.34, 's'); k.label('fly1', 2.95, 0.26, -0.194, 0.22, 0.31, 's'); k.label('buy', 2.3, 0.3, -0.193, 0.52, 0.21, 's');
  // the till, with its drawer and a little green window
  k.box(3.55, 1.015, -0.62, 0.46, 0.1, 0.4, '#3a3d42'); k.box(3.55, 1.115, -0.67, 0.4, 0.13, 0.26, '#2a2c30'); k.box(3.55, 1.245, -0.76, 0.3, 0.16, 0.05, '#2a2c30'); k.face(3.55, 1.33, -0.734, 0.24, 0.09, 's', '#8dff9a', 1.9);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) k.box(3.43 + i * 0.075, 1.245, -0.72 + j * 0.06, 0.05, 0.015, 0.04, j ? '#c9ccd0' : '#b3261a');
  // new arrivals: a stack waiting for a price, and the top one face up
  for (let i = 0; i < 14; i++) k.box(1.45 + rng.range(-0.015, 0.015), 1.016 + i * 0.008, -0.55 + rng.range(-0.015, 0.015), 0.32, 0.007, 0.32, rng.pick(HUES));
  { const y = 1.13, x = 1.45, z = -0.55, s = 0.16; k.art.quad([x - s, y, z + s], [x + s, y, z + s], [x + s, y, z - s], [x - s, y, z - s], 0xffffff, 1, uvOf(DELI_ATLAS, `s:${STOCK[STOCK.length - 1].id}`)); }
  bag(k, 1.95, 1.015, -0.75, '#b08a58'); bag(k, 2.12, 1.015, -0.62, '#a57f4e');
  for (let i = 0; i < 3; i++) k.cyl(2.45 + i * 0.012, -0.38, 0.075, 1.015 + i * 0.022, 1.035 + i * 0.022, ['#ff70a6', '#8dff9a', '#ffd23f'][i], 10); // rolls of stickers
  cat(k, 3.02, 1.016, -0.5, 0.25); k.label('cat', 3.05, 0.93, -0.155, 0.36, 0.18, 's');
  // a green-shaded lamp on the end of the counter
  k.cyl(4.05, -0.45, 0.09, 1.015, 1.045, '#6b4a30', 8); k.cyl(4.05, -0.45, 0.015, 1.045, 1.34, '#c9a14a', 5); k.cyl(4.05, -0.45, 0.14, 1.34, 1.5, '#2f5d4a', 10); k.box(4.05, 1.328, -0.45, 0.17, 0.012, 0.17, '#fff1c4', true);
  lamps.push({ x: 4.0, y: 1.3, z: -0.4, r: 0.8, power: 0.55 });

  // ---- front: crates of dollar records on the floor, a stool, a plant, a carton of more
  for (const [i, z] of [1.75, 2.35].entries()) {
    const x = -hx + 0.36;
    k.box(x, 0.02, z, 0.48, 0.28, 0.5, i ? '#2b4f9e' : '#9b3b2a'); for (const s of [-0.245, 0.245]) k.box(x + s, 0.19, z, 0.006, 0.05, 0.2, '#171310');
    for (let j = 0; j < 11; j++) k.box(x, 0.3, z - 0.21 + j * 0.042, 0.42, 0.05 + rng.next() * 0.07, 0.012, rng.pick(HUES));
    solid(k, feet, x, z, 0.5, 0.52, 0.4);
  }
  k.label('buy', -hx + 0.63, 0.19, 2.05, 0.4, 0.16, 'e');
  plant(k, rng, -hx + 0.42, hz - 0.45); solid(k, feet, -hx + 0.42, hz - 0.45, 0.44, 0.44, 1.2);
  k.cyl(-3.55, 3.0, 0.18, 0.6, 0.66, '#b3261a', 10); for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI * 2 + 0.7; rod(k, [-3.55 + Math.sin(a) * 0.19, 0, 3.0 + Math.cos(a) * 0.19], [-3.55 + Math.sin(a) * 0.11, 0.6, 3.0 + Math.cos(a) * 0.11], 0.035, '#8d9294'); } feet.push({ x: -3.55, z: 3.0, w: 0.3, d: 0.3 });
  carton(k, hx - 0.5, -2.75, 0.5, 0.36, 0.42); for (let j = 0; j < 8; j++) k.box(hx - 0.5, 0.36, -2.9 + j * 0.045, 0.42, 0.06 + rng.next() * 0.05, 0.012, rng.pick(HUES)); solid(k, feet, hx - 0.5, -2.75, 0.52, 0.44, 0.4);

  // ---- walls: flyers and posters, the old menu board high up, the card over the door
  const E = -hx + 0.03, Wx = hx - 0.03;
  for (const [i, z] of [-2.55, -1.95, -1.3, -0.68, -0.05, 0.6].entries()) k.label(['after', 'fly1', 'fly3', 'fly2', 'fly4', 'after'][i], E + (i % 3) * 0.002, 1.72 + [0.02, -0.03, 0.04, 0, -0.02, 0.03][i], z, 0.44, 0.62, 'e');
  for (const [i, z] of [-2.3, -1.4, -0.5, 0.4].entries()) k.label(`s:${ODD_SLEEVES[i * 2 + 1].id}`, E + 0.004, 2.55, z, 0.56, 0.56, 'e', 1.05);
  k.label('menu', E + 0.005, 2.3, 2.35, 1.35, 0.76, 'e');
  for (const [i, z] of [-1.9, -1.35, -0.8].entries()) k.label(['fly3', 'after', 'fly1'][i], Wx - i * 0.002, 1.7, z, 0.44, 0.62, 'w');
  for (let i = 0; i < 6; i++) k.label(`s:${plan[i * 5 + 2].id}`, Wx - 0.004, 2.5 + (i % 2) * 0.04, -2.55 + i * 0.52, 0.44, 0.44, 'w', 1.05);
  k.label('out', 0, 2.8, hz - 0.05, 0.5, 0.25, 'n');
  k.label('fly2', -1.5, 1.75, hz - 0.055, 0.36, 0.5, 'n'); k.label('after', 1.45, 1.7, hz - 0.056, 0.36, 0.5, 'n');
  // the mat, and a sleeve or two standing in the windows with their backs to the room
  k.flat(0, 0.014, 3.55, 1.2, 0.55, '#2f3a30');
  for (const [i, x] of [-3.6, -2.7, 2.1].entries()) { k.box(x, 0.77, hz - 0.14, 0.36, 0.36, 0.012, HUES[i * 3 + 2]); k.box(x, 0.77, hz - 0.11, 0.05, 0.14, 0.05, WOOD_DARK); }

  // ---- the listening post: two decks, headphones on their hooks, a stool
  const lx = hx - 0.8, lz = 1.8;
  k.flat(lx - 0.75, 0.009, lz, 1.3, 1.5, '#2d3b4d'); k.flat(lx - 0.75, 0.01, lz, 1.1, 1.3, '#8a6a42');
  k.box(lx, 0.82, lz, 0.92, 0.06, 0.6, '#3b2a1a'); for (const s of [-1, 1]) for (const t of [-1, 1]) k.box(lx + s * 0.4, 0, lz + t * 0.24, 0.05, 0.82, 0.05, '#3b2a1a');
  k.box(lx, 0.3, lz, 0.84, 0.03, 0.5, '#5e432f'); k.label('spines', lx - 0.02, 0.48, lz + 0.26, 0.8, 0.3, 's'); k.label('spines', lx - 0.43, 0.48, lz, 0.48, 0.3, 'w');
  turntable(k, lx - 0.22, 0.88, lz, '#e63946'); turntable(k, lx + 0.23, 0.88, lz, '#2ec4b6');
  solid(k, feet, lx, lz, 0.9, 0.6, 0.95);
  k.box(hx - 0.03, 1.46, lz, 0.04, 0.07, 1.0, WOOD);
  for (const off of [-0.33, 0.33]) { k.box(hx - 0.08, 1.48, lz + off, 0.11, 0.025, 0.025, '#c9a14a'); headphones(k, hx - 0.13, 1.45, lz + off, true); }
  k.label('post', hx - 0.035, 1.98, lz, 0.86, 0.5, 'w');
  k.cyl(lx - 0.2, lz + 0.62, 0.17, 0.5, 0.56, '#b3261a', 9); k.cyl(lx - 0.2, lz + 0.62, 0.03, 0, 0.5, '#8d9294', 5); k.cyl(lx - 0.2, lz + 0.62, 0.16, 0, 0.03, '#2a2c30', 8);
  lamps.push({ x: hx - 0.45, y: 2.1, z: lz, r: 0.9, power: 0.65 });
  k.box(hx - 0.14, 2.34, lz, 0.2, 0.08, 0.5, '#2f5d4a'); k.box(hx - 0.14, 2.325, lz, 0.15, 0.015, 0.44, '#fff1c4', true);

  // ---- light: shaded lamps over the bins and the counter, bulbs on strings, the street through the windows
  for (const [x, z, drop, power] of [[-2.9, -2.45, 0.55, 0.85], [-0.4, -2.45, 0.55, 0.75], [-2.2, 0.73, 0.55, 0.85], [2.6, -0.75, 0.6, 0.7], [0.3, 2.2, 0.5, 0.45]] as const) lamps.push(pendant(k, x, z, h, drop, '#2f5d4a', power, 1.15));
  lamps.push({ x: 3.2, y: 2.0, z: -3.2, r: 0.8, power: 0.4 }, { x: 0, y: 1.9, z: hz - 0.5, r: 1.3, power: 0.5, color: [0.7, 0.85, 1] });
  bulbs(k, -hx + 0.1, hx - 0.1, -1.0, 2.98, 5); bulbs(k, -hx + 0.1, hx - 0.1, 1.55, 2.98, 5);
  // dust: a grey bloom in the corners
  for (const [x, z] of [[-hx + 0.3, -hz + 0.3], [hx - 0.3, -hz + 0.3], [hx - 0.3, hz - 0.3], [-hx + 0.3, hz - 0.3]]) for (let i = 0; i < 14; i++) k.flat(x + rng.range(-0.28, 0.28), 0.015 + i * 0.00005, z + rng.range(-0.28, 0.28), 0.018, 0.018, '#b9ac90');

  // ---- Odette, and somebody who has been deciding since noon
  const owner = buildPerson(deps.materials, new Rng('deli-owner'), { variant: 'odette' });
  owner.group.position.set(2.6, 0, -1.3); owner.group.rotation.y = -Math.PI;
  k.group.add(owner.group);
  k.people.push({ m: owner, seed: 1, arms: 0.7 });
  if (!k.phone) k.person(new Rng('deli-cust'), -3.2, -2.7, 0, false, 0.5);

  bakeLight(k, { w, d, h, ambient: [0.5, 0.45, 0.4], lamps, feet });
  const spots: Spot[] = [
    { id: 'exit', kind: 'exit', x: 0, z: d / 2 - 0.7, r: 1.3, label: 'Leave' },
    // H7: the north bins and the counter both offer "Browse the bins"
    { id: 'bins', kind: 'shop', x: -1.8, z: -1.4, r: 4.2, label: 'Browse the bins' },
    { id: 'counter', kind: 'shop', x: 1.2, z: 0.4, r: 1.5, label: 'Browse the bins' },
    { id: 'owner', kind: 'talk', x: 3.4, z: 0.5, r: 1.3, label: 'Talk to the owner' },
    { id: 'listen', kind: 'listen', x: w / 2 - 1.8, z: 1.8, r: 1.4, label: 'Use the listening station' },
  ];
  const group = k.finish(deps.materials);
  // POSTERS: the Discogs Stream poster, pasted up crooked on the east wall past the listening post (clear of the owner's and the post's own spots)
  if (POSTERS_ON && typeof document !== 'undefined') {
    const p = posterMesh('discogs', 0.72, -0.12);
    p.position.set(hx - 0.045, 1.55, 3.15); p.rotation.y = -Math.PI / 2; group.add(p);
    appLinks.add('deli-discogs', { app: 'discogs', x: def.origin.x + hx - 0.75, z: def.origin.z + 3.15, r: 0.7 });
  }
  return {
    id: 'deli', group, spawn: { x: 0, z: d / 2 - 1.5, heading: 0 }, dancers: 0, spots,
    camera: { minX: -hx, maxX: hx, minZ: -hz, maxZ: hz, ceil: h, dist: 2.7, height: 2.35, look: 1.25, fov: 68, blockers: k.blockers },
    update(t) { k.idle(t); },
  };
}
