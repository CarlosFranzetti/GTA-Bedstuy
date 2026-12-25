/**
 * INSIDE4: DeKale Market inside, the ground floor of the new building: pale wood, poured concrete, produce in crates, bulk bins
 * along the east wall, a wall of kombucha on the west, a cheese and juice counter at the back and one bored cashier by the
 * door. Very serious, very expensive, and every sign has one vowel wrong. Door in the south wall.
 */
import { Rng } from '@/core/Rng';
import type { Room, RoomDeps, Spot } from '../rooms';
import { ShopKit } from './kit';
import { shopShell } from './shell';
import { disc } from './extra';
import type { AtlasDef, Panel } from './atlas';

export const DEKALE = { w: 11, d: 13, h: 4.0, origin: { x: 3600, z: 3640 } } as const;
export const JUICE = { price: 13, health: 25 }, CHEESE = { price: 16, health: 30 }, BOOCH = { price: 9, health: 12 };

const sign = (w: number, h: number, t: string, bg: string, fg: string): Panel => ({ kind: 'sign', w, h, text: t, bg, fg });
/** a price card: kraft paper, the thing, the price */
const card = (name: string, price: string): Panel => sign(160, 80, `${name}|${price}`, '#d9c39a', '#2a2016');
/** bottles of kombucha seen from the front: tall, cloudy, each with a little paper label */
const booch = (seed: number): Panel => ({ kind: 'art', w: 512, h: 80, paint: (g, w, h) => {
  g.fillStyle = '#22332f'; g.fillRect(0, 0, w, h);
  let s = seed;
  const rnd = (): number => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  const hues = ['#c96a5a', '#d9a043', '#8fae4a', '#b0527a', '#d8c25a', '#7a4f8f'];
  for (let x = 6; x < w - 24; x += 30) {
    const c = hues[Math.floor(rnd() * hues.length)];
    g.fillStyle = c; g.fillRect(x, 24, 22, 54); g.fillRect(x + 7, 8, 8, 18);
    g.fillStyle = '#3a2a1a'; g.fillRect(x + 6, 4, 10, 6);
    g.fillStyle = '#f4ecd8'; g.fillRect(x, 42, 22, 20);
    g.fillStyle = '#2a2016'; g.fillRect(x + 3, 47, 16, 3); g.fillRect(x + 5, 54, 12, 2);
  }
} });

export const DEKALE_ATLAS: AtlasDef = {
  name: 'dekale',
  panels: {
    name: sign(768, 96, 'DeKale MARKET', '#2f4a32', '#f1ead6'), organic: sign(512, 64, 'CERTIFIED ORGONIC · MOSTLY', '#d9c39a', '#2f4a32'),
    k: sign(512, 80, 'THE KOMBUCHE WALL', '#2a2a28', '#e8dcb8'), bulk: sign(512, 80, 'BALK BINS · BRING YOUR OWN JAR', '#2f4a32', '#f1ead6'),
    menu: { kind: 'art', w: 512, h: 224, paint: (g, w, h) => {
      g.fillStyle = '#23291f'; g.fillRect(0, 0, w, h); g.fillStyle = '#efe9d4'; g.textBaseline = 'middle'; g.textAlign = 'center';
      g.font = '34px "Anton", Impact, sans-serif'; g.fillText('CHEESA & JAICE', w / 2, 28);
      g.font = '25px "Barlow Condensed", "Arial Narrow", sans-serif';
      const rows: Array<[string, string]> = [['Cold-pressed Green Regrat (12 oz)', '$13'], ['Cheese board, three crumbs', '$16'], ['Wheatgrass shot, no chaser', '$7'], ['Aged Goude, aged here, by waiting', '$38/lb'], ['Oat milk, from a named oat', '$2 extra']];
      rows.forEach(([a, b], i) => { g.textAlign = 'left'; g.fillText(a, 24, 68 + i * 31); g.textAlign = 'right'; g.fillText(b, w - 24, 68 + i * 31); });
    } },
    b1: booch(11), b2: booch(29),
    kale: card('LOCEL KALE', '$7 A LEAF'), appla: card('APPLA', '$5 EACH'), tomata: card('HEIRLOOM TOMATA', '$11/LB'), avoc: card('AVOCADE', '$6 · FIRM VIBES'),
    leman: card('LEMAN', '2 FOR $5'), beat: card('GOLDEN BEATS', '$8 A BUNCH'), mush: card('MUSHRAMS', '$24/LB'), carrat: card('UGLY CARRATS', '$9'),
    oots: card('ROLLED OOTS', '$12/LB'), quin: card('QUINOE', '$14/LB'), gran: card('GRANOLE', '$18/LB'), almo: card('ALMANDS', '$21/LB'), lent: card('LENTELS', '$9/LB'), date: card('DETES', '$16/LB'),
    tote: sign(192, 128, 'I PAID|$38 FOR|THIS BAG', '#e8dfc8', '#2f4a32'), tip: sign(192, 128, 'TIP?|25 · 30 · 35%|no other options', '#101418', '#e9f4ff'),
    rule: sign(384, 96, 'PLEASE DO NOT SQUEEZE|THE PRODUCE OR THE STAFF', '#f4ecd8', '#7a2f1f'), out: sign(128, 64, 'EXIT', '#14703c', '#ffffff'),
  },
};

const CASHIER = [
  'Cashier: "Do you have our app." Not a question. She has already looked away.',
  'Cashier: "The receipt is compostable. So is the total, if you think about it long enough."',
  'Cashier: "My shift ends at six. It has been about to end at six since noon."',
];
const SHOPPER = [
  'Shopper: "I came in for one lemon. This basket is forty-one dollars and there is no lemon in it."',
  'Shopper: "My scoby has a name now. I did not want it to come to that."',
  'Shopper: "The kale is from a roof. Not this roof. A better roof, apparently."',
];
const MONGER = [
  'Cheesemonger: "This one is washed in cider by a man named Elias. I have met Elias. He is very tired."',
  'Cheesemonger: "You can have a sample. The sample is the size of the word sample."',
  'Cheesemonger: "If it smells like a gym bag, that is the rind. If it smells more like a gym bag, that is the good one."',
];

const WOOD = '#cfae7c', WOOD_D = '#a98659', CRATE = '#c09a66', STEEL = '#aeb4b8';

export function buildDekale(deps: RoomDeps): Room {
  const { w, d, h, origin } = DEKALE;
  const k = new ShopKit('dekale', deps, origin, DEKALE_ATLAS);
  const rng = new Rng('inside4-dekale');
  shopShell(k, rng, w, d, h, { wall: '#e6e0d0', dado: '#d3b98c', floorA: '#9b9a93', floorB: '#94938c', tile: 1.8, ceil: '#77766f', grid: '#6a6963', window: '#cfe0dc' });
  const hx = w / 2, hz = d / 2;
  k.solid.dim = 0.92;
  // pale boards over the dado, two exposed ducts, a sprinkler run
  for (let z = -hz + 0.25; z < hz - 0.2; z += 0.5) for (const s of [-1, 1]) k.box(s * (hx - 0.025), 1.1, z, 0.03, 0.04, 0.34, WOOD_D);
  for (const x of [-2.2, 2.6]) { k.box(x, h - 0.42, 0, 0.42, 0.34, d - 0.4, '#b9bcbc'); for (let z = -hz + 0.8; z < hz; z += 1.3) k.box(x, h - 0.44, z, 0.46, 0.38, 0.05, '#8f9294'); }
  k.box(0.2, h - 0.12, 0, 0.04, 0.04, d - 0.4, '#a0392c');
  // a slatted pale oak panel behind the counter, where the light is flattering
  for (let x = -1.6; x <= 3.5; x += 0.22) k.box(x, 1.15, -hz + 0.015, 0.14, 1.65, 0.02, rng.pick(['#cfae7c', '#c5a271', '#d8ba8a']));
  k.label('organic', -3.4, 3.0, -hz + 0.03, 3.0, 0.38, 's'); k.label('name', 0.9, 3.1, -hz + 0.03, 3.8, 0.48, 's');
  k.label('out', 0, 2.85, hz - 0.05, 0.7, 0.35, 'n');

  // ---- the wall of kombucha (west): a cooler the length of the wall, five shelves of it
  const kx = -hx + 0.32, kz0 = -4.0, kz1 = 2.0, klen = kz1 - kz0, kc = (kz0 + kz1) / 2;
  k.block(kx, kc, 0.62, klen, 2.75);
  k.box(kx - 0.28, 0, kc, 0.06, 2.75, klen, '#2a2e30'); k.box(kx, 0, kc, 0.62, 0.3, klen, '#2a2e30'); k.box(kx, 2.55, kc, 0.62, 0.2, klen, '#2a2e30');
  k.face(kx - 0.24, 1.42, kc, klen, 2.25, 'e', '#2c3f3a');
  for (let s = 0; s < 5; s++) {
    k.box(kx, 0.32 + s * 0.45, kc, 0.46, 0.025, klen, '#e8eef0', true);
    for (let i = 0; i < 3; i++) k.label(s % 2 ? 'b2' : 'b1', kx + 0.2, 0.53 + s * 0.45, kz0 + (i + 0.5) * (klen / 3), klen / 3 - 0.06, 0.38, 'e', 1);
  }
  for (let i = 0; i <= 5; i++) k.box(kx + 0.32, 0.3, kz0 + i * (klen / 5), 0.05, 2.25, 0.05, WOOD);
  for (let i = 0; i < 5; i++) k.pane(kx + 0.33, 1.42, kz0 + (i + 0.5) * (klen / 5), klen / 5 - 0.06, 2.2, 'e');
  k.label('k', -hx + 0.66, 3.0, kc, 3.2, 0.5, 'e');

  // ---- bulk bins (east): two rows of clear hoppers over wooden drawers, a scoop and a card each
  const bx = hx - 0.3, grains = ['#d9c08a', '#e8dcc0', '#8a5a32', '#b98a52', '#9a6a3a', '#5e3320', '#c9a24a', '#a8b06a', '#d8b48a', '#7a3f2a', '#e3cf9a', '#6b7040'];
  const bz0 = -3.6, bn = 6, bw = 0.86;
  k.block(bx, bz0 + (bn * bw) / 2, 0.58, bn * bw, 1.9);
  k.box(bx + 0.04, 0, bz0 + (bn * bw) / 2, 0.5, 0.75, bn * bw, WOOD);
  k.box(bx + 0.26, 0.75, bz0 + (bn * bw) / 2, 0.06, 1.25, bn * bw, WOOD_D);
  for (let i = 0; i < bn; i++) {
    const z = bz0 + (i + 0.5) * bw;
    for (let row = 0; row < 2; row++) {
      const y = 0.8 + row * 0.6, fill = 0.22 + rng.next() * 0.2;
      k.box(bx - 0.02, y, z, 0.4, fill, bw - 0.14, grains[(i * 2 + row) % grains.length]);
      k.box(bx - 0.02, y + 0.46, z, 0.44, 0.04, bw - 0.08, WOOD_D);
      for (const s of [-1, 1]) k.box(bx - 0.22, y, z + s * (bw / 2 - 0.07), 0.025, 0.46, 0.025, STEEL);
      k.pane(bx - 0.23, y + 0.24, z, bw - 0.14, 0.46, 'w');
      k.box(bx - 0.3, y + 0.02, z + 0.24, 0.1, 0.05, 0.07, STEEL);
    }
    k.label(['oots', 'quin', 'gran', 'almo', 'lent', 'date'][i], bx - 0.22, 0.5, z, 0.52, 0.26, 'w');
    k.box(bx - 0.23, 0.22, z, 0.03, 0.04, 0.16, '#3a3f44');
  }
  k.label('bulk', hx - 0.04, 2.45, bz0 + (bn * bw) / 2, 3.4, 0.53, 'w');

  // ---- produce: two islands of wooden crates, two by three, tipped toward whoever is judging them
  const crate = (x: number, z: number, fruit: string, shape: 'ball' | 'leaf' | 'long'): void => {
    k.box(x, 0.66, z, 0.66, 0.04, 0.8, CRATE);
    for (const s of [-1, 1]) { k.box(x + s * 0.32, 0.7, z, 0.035, 0.09, 0.8, CRATE); k.box(x + s * 0.32, 0.82, z, 0.035, 0.07, 0.8, WOOD); k.box(x, 0.7, z + s * 0.39, 0.66, 0.09, 0.035, CRATE); }
    for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) {
      const px = x - 0.2 + i * 0.2 + rng.range(-0.03, 0.03), pz = z - 0.28 + j * 0.19 + rng.range(-0.03, 0.03);
      if (shape === 'long') k.box(px, 0.74 + rng.range(0, 0.04), pz, 0.07, 0.07, 0.2, fruit);
      else { k.ball(px, 0.78 + rng.range(0, 0.03), pz, shape === 'leaf' ? 0.13 : 0.085, fruit); if (shape === 'leaf') k.ball(px + 0.05, 0.86, pz - 0.03, 0.08, '#4f8a3a'); }
    }
  };
  const isle = (x: number, list: Array<[string, string, 'ball' | 'leaf' | 'long']>): void => {
    k.block(x, -0.9, 1.5, 2.6, 0.95);
    for (let i = 0; i < 2; i++) for (let j = 0; j < 3; j++) {
      const [key, c, shape] = list[j * 2 + i], cx = x - 0.37 + i * 0.74, cz = -1.75 + j * 0.85;
      crate(cx, cz, c, shape);
      k.label(key, cx + (i ? 0.355 : -0.355), 0.5, cz, 0.48, 0.24, i ? 'e' : 'w');
    }
    // trestle legs and a stack of empties underneath
    for (const sx of [-0.66, 0.66]) for (const sz of [-1.2, 0, 1.2]) k.box(x + sx, 0, -0.9 + sz, 0.08, 0.66, 0.08, WOOD_D);
    for (let i = 0; i < 3; i++) { k.box(x, i * 0.18, -1.7 + i * 0.08, 0.6, 0.16, 0.5, i % 2 ? CRATE : WOOD_D); }
    k.box(x, 0.3, -0.9, 1.3, 0.04, 2.4, WOOD);
  };
  isle(-2.0, [['kale', '#2f6b2a', 'leaf'], ['appla', '#b8342a', 'ball'], ['beat', '#d9a02a', 'ball'], ['carrat', '#d8701c', 'long'], ['mush', '#b79c7a', 'ball'], ['leman', '#e8d22c', 'ball']]);
  isle(1.6, [['tomata', '#c8432a', 'ball'], ['avoc', '#3f5a2a', 'ball'], ['leman', '#e8d22c', 'ball'], ['kale', '#3f7f2c', 'leaf'], ['carrat', '#d8701c', 'long'], ['appla', '#8fae3a', 'ball']]);

  // ---- the cheese and juice counter across the back
  const cz = -hz + 1.5, cx = 0.9;
  k.block(cx, cz, 5.4, 0.8, 1.05);
  k.box(cx, 0, cz, 5.4, 0.92, 0.76, WOOD); for (let x = cx - 2.6; x <= cx + 2.6; x += 0.2) k.box(x, 0.06, cz + 0.39, 0.09, 0.8, 0.025, '#dcc193');
  k.box(cx, 0.92, cz, 5.5, 0.07, 0.86, '#d9d6cc');
  // the case: cheese under glass
  for (let i = 0; i < 9; i++) {
    const x = cx - 2.3 + i * 0.32, c = ['#e8c860', '#f1e6c0', '#d99a3a', '#efe2a8'][i % 4];
    if (i % 3 === 2) { disc(k, x, 1.09, cz + 0.2, 0.09, 's', c, 10); k.cyl(x, cz + 0.08, 0.11, 0.99, 1.1, c, 10); }
    else k.box(x, 0.99, cz + 0.08 + rng.range(-0.05, 0.05), 0.22, 0.09 + rng.next() * 0.07, 0.2, c);
    k.box(x, 0.99, cz + 0.29, 0.1, 0.06, 0.008, '#23291f', true);
  }
  for (const x of [cx - 2.55, cx + 0.55]) k.box(x, 0.99, cz + 0.15, 0.04, 0.42, 0.5, STEEL);
  k.box(cx - 1.0, 1.4, cz + 0.15, 3.1, 0.035, 0.52, STEEL); k.pane(cx - 1.0, 1.2, cz + 0.4, 3.1, 0.42, 's');
  // the juice end: a press, jars of greens, a bowl of citrus, cups
  k.box(cx + 1.35, 0.99, cz - 0.05, 0.36, 0.5, 0.34, '#3a3f44'); k.cyl(cx + 1.35, cz - 0.05, 0.13, 1.49, 1.66, STEEL, 9); k.box(cx + 1.35, 1.12, cz + 0.15, 0.08, 0.05, 0.1, STEEL);
  for (let i = 0; i < 3; i++) { k.cyl(cx + 1.8 + i * 0.24, cz + 0.08, 0.09, 0.99, 1.27, ['#6fae2f', '#e8861c', '#8a1f4a'][i], 9); k.cyl(cx + 1.8 + i * 0.24, cz + 0.08, 0.095, 1.27, 1.3, WOOD_D, 9); }
  for (let i = 0; i < 8; i++) k.ball(cx + 0.85 + rng.range(-0.14, 0.14), 1.05 + (i > 4 ? 0.09 : 0), cz + 0.1 + rng.range(-0.1, 0.1), 0.06, i % 3 ? '#e8d22c' : '#e8861c');
  k.label('menu', cx - 0.6, 2.15, -hz + 0.03, 2.9, 1.27, 's');
  for (let s = 0; s < 2; s++) { const y = 1.5 + s * 0.45; k.box(cx + 2.2, y, -hz + 0.18, 1.3, 0.04, 0.3, WOOD); for (let i = 0; i < 6; i++) k.cyl(cx + 1.7 + i * 0.2, -hz + 0.18, 0.07, y + 0.04, y + 0.26, ['#d9a043', '#8fae4a', '#b0527a'][(i + s) % 3], 8); }

  // ---- the till by the door, on the west side: tablet turned round to ask for a tip
  const tx = -3.5, tz = 4.1;
  k.block(tx, tz, 1.9, 0.75, 1.0);
  k.box(tx, 0, tz, 1.9, 0.95, 0.72, WOOD); k.box(tx, 0.95, tz, 2.0, 0.06, 0.8, '#d9d6cc');
  for (let x = tx - 0.85; x <= tx + 0.86; x += 0.17) k.box(x, 0.06, tz + 0.37, 0.08, 0.83, 0.025, '#dcc193');
  k.box(tx + 0.45, 1.01, tz, 0.06, 0.16, 0.06, '#3a3f44'); k.box(tx + 0.45, 1.16, tz + 0.02, 0.42, 0.3, 0.035, '#1b1e22'); k.label('tip', tx + 0.45, 1.31, tz + 0.041, 0.38, 0.26, 's', 1.6);
  k.cyl(tx - 0.1, tz + 0.1, 0.08, 1.01, 1.18, '#e8eef0', 9); k.box(tx - 0.65, 1.01, tz + 0.05, 0.3, 0.1, 0.26, CRATE); for (let i = 0; i < 4; i++) k.ball(tx - 0.72 + i * 0.05, 1.15, tz + 0.05, 0.045, '#c9a24a');
  // tote bags on pegs, the rule
  for (let i = 0; i < 3; i++) { const z = 3.0 + i * 0.55; k.box(-hx + 0.08, 1.35, z, 0.06, 0.48, 0.42, '#e8dfc8'); k.box(-hx + 0.08, 1.83, z - 0.1, 0.02, 0.2, 0.02, '#c9bfa6'); k.box(-hx + 0.08, 1.83, z + 0.1, 0.02, 0.2, 0.02, '#c9bfa6'); k.label('tote', -hx + 0.115, 1.6, z, 0.34, 0.23, 'e'); }
  k.label('rule', hx - 0.04, 1.75, 3.0, 1.8, 0.45, 'w');

  // ---- the door side: burlap sacks, flower buckets, a potted fig, baskets, the mat
  for (const [i, x] of [[0, hx - 0.55], [1, hx - 1.15], [2, hx - 0.7]] as const) { const z = 4.5 + (i === 2 ? 0.55 : 0); k.cyl(x, z, 0.27, 0, 0.55, '#b59a6a', 8); k.cyl(x, z, 0.29, 0.55, 0.62, '#c9b083', 8); for (let n = 0; n < 6; n++) k.ball(x + rng.range(-0.14, 0.14), 0.64, z + rng.range(-0.14, 0.14), 0.07, ['#8a5a32', '#c9a24a', '#d9c08a'][i]); k.col.solid(x, z, 0.55, 0.55); }
  for (let i = 0; i < 4; i++) { const x = 2.1 + i * 0.4, z = hz - 0.4; k.cyl(x, z, 0.15, 0, 0.42, '#8f969b', 8); for (let n = 0; n < 5; n++) { const fx = x + rng.range(-0.1, 0.1), fz = z + rng.range(-0.08, 0.08), top = 0.6 + rng.range(0, 0.2); k.box(fx, 0.4, fz, 0.02, top - 0.4, 0.02, '#5f8a45'); k.ball(fx, top, fz, 0.05, ['#e8b32c', '#d8547a', '#f4f0e4', '#8f6fc0'][i]); } }
  k.col.solid(2.7, hz - 0.4, 1.6, 0.36);
  k.cyl(-hx + 0.55, -hz + 0.55, 0.26, 0, 0.5, '#e6dfcb', 9); k.box(-hx + 0.55, 0.45, -hz + 0.55, 0.06, 1.0, 0.06, '#7a5c3c'); for (let n = 0; n < 16; n++) k.ball(-hx + 0.55 + rng.range(-0.3, 0.35), 1.3 + rng.range(-0.2, 0.6), -hz + 0.55 + rng.range(-0.3, 0.3), rng.range(0.1, 0.17), n % 2 ? '#4c7a3d' : '#3f6b34'); k.col.solid(-hx + 0.55, -hz + 0.55, 0.55, 0.55);
  for (let i = 0; i < 4; i++) k.box(-1.6, i * 0.11, hz - 0.4, 0.5, 0.09, 0.36, WOOD_D);
  k.flat(0, 0.012, hz - 0.8, 1.8, 0.8, '#5a5340');

  // ---- pendant lamps on long cords, warm
  for (const [x, z] of [[-2.0, -1.7], [-2.0, 0.1], [1.6, -1.7], [1.6, 0.1], [-0.6, -hz + 1.6], [1.0, -hz + 1.6], [2.6, -hz + 1.6], [-3.5, 4.1], [0, 3.0]] as const) {
    k.box(x, 2.85, z, 0.012, h - 2.85, 0.012, '#2a2a28'); k.cyl(x, z, 0.2, 2.68, 2.86, '#2f4a32', 9); k.cyl(x, z, 0.14, 2.66, 2.68, '#fff0c4', 9); k.box(x, 2.655, z, 0.18, 0.01, 0.18, '#fff6d8', true);
    k.flat(x, 0.01, z, 0.9, 0.9, '#a5a398');
  }

  // ---- the people: the cashier, the cheesemonger, one shopper in front of the kombucha
  k.person(new Rng('dekale-cashier'), tx - 0.1, tz - 0.72, Math.PI, true, 0.35);
  k.col.solid(tx - 0.1, tz - 0.72, 0.5, 0.5);
  k.person(new Rng('dekale-monger'), 0.3, -hz + 0.6, Math.PI, false, 0.8);
  if (!k.phone) { k.person(new Rng('dekale-shopper'), -3.9, -0.4, -Math.PI / 2, false, 0.6); k.col.solid(-3.9, -0.4, 0.5, 0.5); }

  let c = 0, s = 0, m = 0;
  const spots: Spot[] = [
    { id: 'exit', kind: 'exit', x: 0, z: hz - 0.7, r: 1.2, label: 'Leave' },
    { id: 'cashier', kind: 'use', x: tx, z: tz + 1.0, r: 1.0, label: 'Talk to the cashier', use: (a) => a.say(CASHIER[c++ % CASHIER.length]) },
    { id: 'juice', kind: 'use', x: cx + 1.6, z: cz + 1.0, r: 0.95, label: `Green juice ($${JUICE.price})`, use: (a) => {
      if (!a.spend(JUICE.price)) { a.say(`Cheesemonger: "$${JUICE.price}. The celery had a long journey."`); return; }
      a.eat(JUICE.health); a.say(`You drink a Green Regrat for $${JUICE.price}. It tastes like a lawn with ambitions.`);
    } },
    { id: 'cheese', kind: 'use', x: cx - 1.1, z: cz + 1.0, r: 1.0, label: `Cheese board ($${CHEESE.price})`, use: (a) => {
      if (!a.spend(CHEESE.price)) { a.say(`Cheesemonger: "$${CHEESE.price}. You may look at the cheese. Gently."`); return; }
      a.eat(CHEESE.health); a.say(`Three crumbs, a fig and a paragraph about the goat. $${CHEESE.price}.`);
    } },
    { id: 'monger', kind: 'use', x: cx - 2.9, z: cz + 1.0, r: 0.9, label: 'Ask about the cheese', use: (a) => a.say(MONGER[m++ % MONGER.length]) },
    { id: 'booch', kind: 'use', x: -hx + 1.3, z: 1.2, r: 0.95, label: `Take a kombucha ($${BOOCH.price})`, use: (a) => {
      if (!a.spend(BOOCH.price)) { a.say(`A bottle is $${BOOCH.price}. The mother stays in the fridge.`); return; }
      a.eat(BOOCH.health); a.say(`Ginger Hibiscus Something, $${BOOCH.price}. It fizzes like it has a complaint.`);
    } },
    { id: 'shopper', kind: 'use', x: -3.2, z: -0.4, r: 0.95, label: 'Chat with a shopper', use: (a) => a.say(SHOPPER[s++ % SHOPPER.length]) },
  ];

  return {
    id: 'shop:dekale', group: k.finish(deps.materials), spawn: { x: 0, z: hz - 2.0, heading: 0 }, dancers: 0, spots: k.phone ? spots.filter((q) => q.id !== 'shopper') : spots, // no shopper built on phone
    camera: { minX: -hx, maxX: hx, minZ: -hz, maxZ: hz, ceil: h, dist: 2.8, height: 2.45, look: 1.3, fov: 64, blockers: k.blockers },
    update(t) { k.idle(t); },
  };
}
