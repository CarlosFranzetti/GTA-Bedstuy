/**
 * DEKALB: the shops of DeKalb Avenue round Throop, on the real map, under invented names (24 Dec 2026). Plain data.
 *
 * Positions, widths and floor counts are the real tax lots' (NYC Open Data: MapPLUTO); which lot holds which trade comes from
 * open city and state business records. The real names are studio notes only (docs/swarm/tasks/DEKALB.md). No photograph was
 * used: every front is this project's own drawing of a shop of that trade.
 *
 * A few fronts are moved by up to 18 m from the lot's surveyed centre, into the gap the game itself leaves for that lot (the
 * generic buildings are packed along the block face, not placed at surveyed x): tests/unit/world/dekalb.test.ts.
 *
 * Frames (metres, grid frame, origin Throop x Kosciuszko): the north side of the avenue faces south, its local x runs WEST from
 * `ax`; the south side faces north, its local x runs EAST. The building lines are the block rings' (z = -93.1 and -71.8).
 */
import type { LandmarkRow } from './types';
import { DEKALB_TODAY_ON, DEKALB2_ON, FACADE_KIT_ON } from './facadeKit/runs';

/** what a shop sells: picks the window display painted in the atlas */
export type Trade = 'grocery' | 'produce' | 'brazil' | 'dispensary' | 'wine' | 'diner' | 'pizza' | 'deli' | 'salon' | 'barber' | 'electronics' | 'dollar' | 'coffee' | 'catering' | 'garage' | 'smoke' | 'laundry' | 'takeout' | 'streetwear' | 'thrift' | 'sneaker' | 'hardware';

export interface Shop {
  id: string;
  name: string;
  /** small line on the door board or blade */
  tag: string;
  trade: Trade;
  /** board and awning colour, lettering colour */
  bg: string; fg: string;
  /** metres along the building (share of its frontage) */
  share?: number;
  awning?: boolean;
  blade?: boolean;
}

export interface Building {
  /** tax lot */
  bbl: string;
  /** further lots whose generic buildings stand where this one does */
  also?: string[];
  /** site-local frontage from x0 to x1 (m) */
  x0: number; x1: number;
  floors: number;
  /** building depth (m) */
  depth: number;
  /** wall: brick, painted brick, smooth stone, clapboard siding or a modern panel front (DRESS below turns most of them off brick) */
  style: 'brick' | 'painted' | 'modern' | 'stone' | 'siding';
  /** the top of the front: flat cornice, a stepped parapet or a low pediment */
  roof?: 'flat' | 'stepped' | 'pediment';
  /** an iron fire escape, a projecting bay, a wooden water tank on the roof */
  escape?: boolean; bay?: boolean; tank?: boolean;
  /** wall colour */
  tint: string;
  shops: Shop[];
  /** the shop's name is also shown on the side street wall at this end: 'x0' or 'x1' */
  corner?: 'x0' | 'x1';
  /** FACADE2: the end that shows on a side street as a plain wall with windows: 'x0' or 'x1' */
  flank?: 'x0' | 'x1';
  /** a further shop whose whole front stands in the side street wall at x0, from z0 to z1 (m from the avenue's building line) */
  side?: { shop: Shop; z0: number; z1: number };
}

const SRC = [
  { what: 'MapPLUTO tax lot facts (class, floors, year, frontage)', url: 'https://data.cityofnewyork.us/resource/64uk-42ks.json', licence: 'NYC Open Data terms of use' },
  { what: 'restaurant inspections and business licences (which trade is on which lot)', url: 'https://data.cityofnewyork.us/resource/43nn-pn8j.json', licence: 'NYC Open Data terms of use' },
  { what: 'retail food stores, liquor, cannabis and salon licences (trade on the lot)', url: 'https://data.ny.gov/resource/9a8c-vfzj.json', licence: 'NY open data terms of use (public data)' },
];

const s = (id: string, name: string, tag: string, trade: Trade, bg: string, fg: string, o: Partial<Shop> = {}): Shop => ({ id, name, tag, trade, bg, fg, awning: true, ...o });

interface Def { /** DEKALB3: drawn by this facade run instead of the shop builder */ run?: string; id: string; name: string; blurb: string; side: 'n' | 's'; west: number; east: number; d: number; block: number; b: Array<Omit<Building, 'x0' | 'x1'> & { w: number; e: number }> }

/** the two long fronts: a 1024 px board and a door in the middle */
export const BIG_FRONTS: ReadonlySet<string> = new Set(['bravado', 'dekale']);
/** where the glazed door of a shopfront stands on its frontage x0..x1 (site-local): left edge and width. INSIDE1 walks in by it. */
export function doorSpan(shopId: string, x0: number, x1: number): { dx: number; dw: number } {
  const sx0 = x0 + 0.3, sx1 = x1 - 0.3, big = BIG_FRONTS.has(shopId);
  const dw = big ? 3.2 : Math.min(1.25, (sx1 - sx0) * 0.34);
  return { dx: big ? (sx0 + sx1 - dw) / 2 : sx1 - dw - 0.1, dw };
}

/** what makes neighbours differ (not from a record: the game's own variety, so the avenue is not one wall of brick) */
const DRESS: Record<string, Partial<Pick<Building, 'style' | 'tint' | 'roof' | 'escape' | 'bay' | 'tank' | 'flank'>>> = {
  '3017767504': { tank: true },
  '3017760047': { roof: 'pediment' },
  '3017760046': FACADE_KIT_ON ? { style: 'painted', tint: '#e3e1db' } : { escape: true, flank: 'x0' }, // THROOP1: slate today; the facade run draws its upper floors and its Throop side, only the shop is left here
  '3017810030': { roof: 'stepped' },
  '3017820007': { style: 'stone', tint: '#b9ad97' },
  '3017820010': { roof: 'stepped' },
  '3017750046': { style: 'siding', tint: '#8fa3a8', roof: 'pediment' },
  '3017750045': { style: 'stone', tint: '#a9a08c' },
  '3017750044': { escape: true, roof: 'flat' },
  '3017770064': { bay: true, style: 'painted', tint: '#6f8a78' },
  '3017770061': { style: 'siding', tint: '#c9bfa6', roof: 'stepped' },
  '3017770045': { escape: true, style: 'stone', tint: '#9d8f80' },
  '3017770041': { style: 'siding', tint: '#7e93ad', bay: true },
  '3017770040': { escape: true },
  '3017770039': { style: 'stone', tint: '#b3a795', roof: 'pediment', tank: true },
  '3017827502': { style: 'stone', tint: '#a79c88', escape: true, tank: true },
  '3017820026': { style: 'siding', tint: '#c7c2b4', bay: true },
  '3017820030': { style: 'painted', tint: '#5f7d8c', roof: 'stepped' },
  '3017820035': { style: 'siding', tint: '#a7b59a', roof: 'pediment' },
  '3017820036': { bay: true },
  '3016010002': { style: 'painted', tint: '#b8a27c', escape: true },
};

/** DEKALB2 (behind its switch): the corner market lot is drawn whole by a facade run (facadeKit/dekalb.ts); the long brick
 *  building on the west corner keeps only its shops here, one floor of them, under the run's upper floors. */
function dekalb2(defs: Def[]): Def[] {
  return defs.map((d) => d.id === 'dekale-market' ? { ...d, b: d.b.map((b) => ({ ...b, floors: 1, style: 'painted' as const, tint: '#232427' })) } // DEKALB3: the floors over the shop are the facade run's
    : d.id === 'bravado-market' ? { ...d, west: 33.0, b: d.b.filter((b) => b.bbl !== '3017820007') }
    : d.id === 'brake-down-kush' ? { ...d, b: d.b.map((b) => (b.bbl === '3017810040' ? { ...b, floors: 1, style: 'painted' as const, tint: '#5a302b' } : b)) } : d);
}

/** world x of the west and east ends of each building; converted to site-local below */
const DEFS: Def[] = [
  {
    id: 'dekale-market', name: 'DeKale', side: 'n', west: -51.6, east: -23.3, d: 30, block: 380,
    blurb: 'A greengrocer under a seven-storey new build: crates of greens on the pavement and far too much kale.',
    b: [{ bbl: '3017767504', w: -51.6, e: -23.3, floors: 7, depth: 14.5, style: 'modern', tint: '#8d8880', shops: [s('dekale', 'DeKale Market', 'KALE YEAH. ORGANIC-ISH.', 'produce', '#2f6b33', '#f4f1d8', { blade: true })] }],
  },
  {
    id: 'petiski-brasiski', name: 'Petiski Brasiski', side: 'n', west: -23.3, east: -10.7, d: 28, block: 380,
    blurb: 'A Brazilian lunch counter in green and yellow, with cheese bread, and a tired grill next door.',
    b: [
      { bbl: '3017760047', w: -23.3, e: -17.4, floors: 3, depth: 12, style: 'painted', tint: '#e0b53a', shops: [s('petiski', 'Petiski Brasiski', 'PAO DE QUEIJO, FEIJOADA, NO REGRETS', 'brazil', '#14703c', '#ffdf2e', { blade: true })] },
      { bbl: '3017760046', w: -17.4, e: FACADE_KIT_ON ? -10.95 : -10.7, floors: FACADE_KIT_ON ? 1 : 3, depth: 14.5, style: 'brick', tint: '#8f4e3c', shops: [FACADE_KIT_ON ? s('hearty', 'The Barely Hearty Grill', 'PORTIONS UNDER REVIEW', 'diner', '#17181a', '#e9e0c6') : s('hearty', 'The Barely Hearty Grill', 'PORTIONS UNDER REVIEW', 'diner', '#7a2a1e', '#f7e6bf', { blade: true })] },
    ],
  },
  {
    id: 'brake-down-kush', name: 'Handy Kush Tush', side: 's', west: -61.3, east: -11.9, d: 32, block: 404,
    blurb: 'The avenue corner at Throop: a licensed dispensary for grown-ups, a wine shop, a Chinese takeout and a garage down the block.',
    b: [
      { bbl: '3017810030', w: -61.3, e: -43.4, floors: 1, depth: 24, style: 'painted', tint: '#9a968c', shops: [s('brake', 'Brake Down Auto', 'WE FOUND THE NOISE. IT IS EXPENSIVE.', 'garage', '#23344f', '#ffd84a', { awning: false, blade: true })] },
      {
        bbl: '3017810040', also: ['3017810034', '3017810036', '3017810037'], w: -36.6, e: -11.9, floors: 5, depth: 30, style: 'modern', tint: '#a8735a', corner: 'x1',
        shops: [
          s('swill', 'Swill & Testament Wines', 'PAIRS WELL WITH BAD NEWS', 'wine', '#5a1730', '#f1dfc0', { share: 8, blade: true }),
          s('tenmin', 'Ten More Minutes Kitchen', 'CHINESE TAKEOUT. IT IS COMING.', 'takeout', '#a5262a', '#fff4d8', { share: 7.5 }),
          s('kush', 'Handy Kush Tush', '21+ ONLY. NO ID, NO KUSH.', 'dispensary', '#14231a', '#8dff9a', { share: 9.2, blade: true, awning: false }),
        ],
      },
    ],
  },
  {
    id: 'bravado-market', name: 'Bravado', side: 's', west: 10.7, east: 78.6, d: 30, block: 405,
    blurb: 'The neighbourhood supermarket: one long storey, produce on the pavement, carts everywhere and enormous confidence.',
    b: [
      { bbl: '3017820007', w: 10.7, e: 33.0, floors: 5, depth: 29, style: 'modern', tint: '#8a5a46', corner: 'x0', shops: [s('cornerm', 'Corner the Market', 'TEMPORARY SINCE FOREVER', 'deli', '#1d3f7a', '#ffe9a8', { blade: true })],
        // FRONTS: Troop Deli, the first mission's door. Its spot on the pavement is z = -55.9 on Throop (places-real-r4.json, 'troop-deli'), 15.9 m down this wall
        side: { shop: s('troop', 'Troop Deli & Grocery', 'OPEN 25 HRS', 'deli', '#c22a26', '#fff1cf', { blade: true }), z0: 10.6, z1: 20.6 } },
      { bbl: '3017820010', w: 33.0, e: 78.6, floors: 1, depth: 29, style: 'painted', tint: '#d8d0bc', shops: [s('bravado', 'Bravado Market', 'FRESH-ISH. ALWAYS CONFIDENT.', 'grocery', '#b3121c', '#ffffff', { blade: true })] },
    ],
  },
  {
    id: 'rocko-corner', name: 'The Crusty Rocko', side: 'n', west: -275.2, east: -252.0, d: 28, block: 379,
    blurb: 'A slice counter and a two-brother deli past Tompkins.',
    b: [
      { bbl: '3017750046', w: -275.2, e: -267.6, floors: 3, depth: 15, style: 'brick', tint: '#7d4536', shops: [s('bros', 'Two Bros One Roll', 'DELI. ONLY ONE ROLL LEFT.', 'deli', '#b3261a', '#ffe9c2')] },
      { bbl: '3017750045', w: -267.6, e: -259.6, floors: 3, depth: 15, style: 'painted', tint: '#b8ab94', shops: [s('cardigan', "Dead Man's Cardigan", 'PRE-LOVED. SOME STILL GRIEVING.', 'thrift', '#4a3424', '#f0e2b4', { blade: true })] },
      { bbl: '3017750044', w: -259.6, e: -252.0, floors: 3, depth: 17, style: 'brick', tint: '#9a5a42', shops: [s('rocko', 'The Crusty Rocko', 'PIZZA. BRING YOUR OWN DENTIST.', 'pizza', '#1f5b35', '#fff2d0', { blade: true })] },
    ],
  },
  {
    id: 'blaze-row', name: 'Blaze It Bodega Row', side: 'n', west: 52.3, east: 81.0, d: 30, block: 381,
    blurb: 'Two narrow corner-shop fronts between the walk-ups.',
    b: [
      { bbl: '3017770064', w: 52.3, e: 60.2, floors: 4, depth: 18, style: 'brick', tint: '#8a4535', shops: [s('blaze', 'Blaze It Bodega', 'ROLLING PAPERS AND LIFE ADVICE', 'smoke', '#3a2766', '#ffd257', { blade: true })] },
      { bbl: '3017770061', w: 74.4, e: 81.0, floors: 3, depth: 11, style: 'painted', tint: '#b9b2a2', shops: [s('chopper', 'Fade to Broke Barbers', 'A CUT ABOVE YOUR BUDGET', 'barber', '#1d2a44', '#f2f2f2', { blade: true })] },
    ],
  },
  {
    id: 'hollar-row', name: 'Hollar Row', side: 'n', west: 140.0, east: 231.0, d: 26, block: 381,
    blurb: 'A long run of low stores and narrow walk-ups east of the next corner.',
    b: [
      { bbl: '3017770049', w: 140.0, e: 162.9, floors: 1, depth: 26, style: 'painted', tint: '#8f8b80', shops: [s('spin', 'Loads of Regret Laundry', 'SOCKS ENTER. SOCKS DO NOT LEAVE.', 'laundry', '#1f6f8b', '#eafcff', { awning: false })] },
      { bbl: '3017770046', w: 162.9, e: 184.1, floors: 1, depth: 26, style: 'painted', tint: '#b7a68a', shops: [s('hollar', 'Family Hollar', 'EVERYTHING $1.25. SORT OF.', 'dollar', '#c2410c', '#fff3d0')] },
      { bbl: '3017770045', w: 191.2, e: 198.8, floors: 4, depth: 20, style: 'brick', tint: '#7a3f33', shops: [s('diaz', 'Two Percent Battery', 'SCREENS. PORTS. PRAYERS.', 'electronics', '#141414', '#4ad8ff', { blade: true })] },
      { bbl: '3017770042', w: 200.6, e: 212.6, floors: 1, depth: 16, style: 'painted', tint: '#c8beac', shops: [s('mary', 'Mary Go Ground Coffee', 'ONE MORE FOR THE ROAD', 'coffee', '#4a2c1a', '#f5deb3', { share: 6.5, blade: true }), s('nature', "Nature's Back Alley", 'SMOKES. VERY NATURAL.', 'smoke', '#2f4a2f', '#e8e2c4', { share: 5.5 })] },
      { bbl: '3017770041', w: 212.8, e: 218.8, floors: 4, depth: 15, style: 'brick', tint: '#944f3e', shops: [s('sajo', 'Sajomama', 'MOM SAYS SIT DOWN', 'diner', '#a31621', '#fff0d6', { blade: true })] },
      { bbl: '3017770040', w: 219.0, e: 225.0, floors: 4, depth: 15, style: 'painted', tint: '#b56a45', shops: [s('blossom', 'Soul Survivor Kitchen', 'SEASONED SINCE FOREVER', 'diner', '#5b2a86', '#ffe27a', { blade: true })] },
      { bbl: '3017770039', w: 225.1, e: 231.0, floors: 4, depth: 15, style: 'brick', tint: '#7c4638', shops: [s('crease', 'Crease Anxiety', 'DO NOT BEND.', 'sneaker', '#1f2a3a', '#d8f04a', { awning: false })] },
    ],
  },
  {
    id: 'dough-row', name: "Doughmino's Row", side: 's', west: 101.3, east: 231.0, d: 30, block: 405,
    blurb: 'Pizza, nails, threading and a deli along the south side of the avenue.',
    b: [
      { bbl: '3017827502', w: 101.3, e: 122.2, floors: 6, depth: 24, style: 'brick', tint: '#8c4a38', shops: [s('hype', 'Hype Tax', 'PRICES INCLUDE THE WAIT', 'streetwear', '#141414', '#ff5a1f', { awning: false })] },
      { bbl: '3017820026', w: 144.7, e: 150.2, floors: 3, depth: 14, style: 'painted', tint: '#c3b59a', shops: [s('brow', 'Brow & Behold', 'THREADING. TEARS OPTIONAL.', 'salon', '#7b2d5e', '#ffe3f1', { blade: true })] },
      { bbl: '3017820030', w: 178.2, e: 193.0, floors: 2, depth: 30, style: 'brick', tint: '#7f4a3a', shops: [s('screws', 'Wrong Size Screws', 'BACK AGAIN? SURE.', 'hardware', '#8a2f1d', '#ffe27a', { blade: true })] },
      { bbl: '3017820032', w: 193.2, e: 212.9, floors: 1, depth: 30, style: 'painted', tint: '#dcd6c8', shops: [s('dough', "Doughmino's Pizza", 'DELIVERY IN 30 MINUTES. OR LATER.', 'pizza', '#1b4fa0', '#ffffff', { share: 11, blade: true }), s('nails', 'Maximum Nailage', 'NAILS. NO HAMMERS.', 'salon', '#e0447c', '#fff6fa', { share: 8.7 })] },
      { bbl: '3017820035', w: 213.0, e: 219.0, floors: 3, depth: 9, style: 'brick', tint: '#8a4a3c', shops: [s('liam', 'Liam, Not That One', 'DELI. NO, THE OTHER LIAM.', 'deli', '#c99a06', '#1b1300', { blade: true })] },
      { bbl: '3017820036', w: 219.1, e: 225.1, floors: 3, depth: 11, style: 'painted', tint: '#c7784f', shops: [s('tired', 'El Caminante Cansado', 'SIT. YOUR FEET AGREE.', 'diner', '#0f766e', '#fef3c7', { blade: true })] },
      { bbl: '3017820037', w: 225.1, e: 231.0, floors: 1, depth: 20, style: 'painted', tint: '#a7b0b4', shops: [s('tot', 'Cater Tot Events', 'WE BRING THE TRAY', 'catering', '#334155', '#f8fafc', { awning: false })] },
    ],
  },
  {
    id: 'supernatural-deli', name: 'Supernatural Deli', side: 's', west: 252.9, east: 259.4, d: 27, block: 397,
    blurb: 'A health deli on the far corner, open later than is healthy.',
    b: [{ bbl: '3016010002', w: 252.9, e: 259.4, floors: 4, depth: 26, style: 'brick', tint: '#85493a', shops: [s('super', 'Supernatural Deli', 'HAUNTED BY KOMBUCHA', 'deli', '#1d6b57', '#eafff5', { blade: true })] }],
  },
];

export const DEKALB_NORTH_Z = -93.1;
export const DEKALB_SOUTH_Z = -71.8;

/** DEKALB3 (31 Dec): the market's black band with white letters; Petiski and the grey house are a facade run (dekalbToday.ts),
 *  so their row ends where the Throop brick starts. Their shops stay listed: the Petiski door is found through them. */
function today(defs: Def[]): Def[] {
  return defs.map((d) => d.id === 'dekale-market' ? { ...d, b: d.b.map((b) => ({ ...b, shops: b.shops.map((h) => ({ ...h, bg: '#101113', fg: '#f4f2ea' })) })) }
    : d.id === 'petiski-brasiski' ? { ...d, east: -10.95, run: 'dekalb-petiski', blurb: 'A Brazilian lunch counter whose shutter is always down, and a dark grey house next door.' } : d);
}

const LAID: Def[] = DEKALB_TODAY_ON ? today(dekalb2(DEFS)) : DEKALB2_ON ? dekalb2(DEFS) : DEFS;

export const DEKALB_BUILDINGS: ReadonlyMap<string, readonly Building[]> = new Map(LAID.map((def) => {
  const ax = def.side === 'n' ? def.east : def.west;
  const list: Building[] = def.b.map(({ w, e, ...b }) => ({ ...b, ...(DEKALB2_ON && b.bbl === '3017767504' ? {} : DRESS[b.bbl]), x0: def.side === 'n' ? ax - e : w - ax, x1: def.side === 'n' ? ax - w : e - ax }));
  return [def.id, list.sort((a, b) => a.x0 - b.x0)];
}));

export const LANDMARKS7: readonly LandmarkRow[] = LAID.map((def): LandmarkRow => ({
  id: def.id, name: def.name, kind: 'avenue', district: def.name, blurb: def.blurb,
  lots: def.b.flatMap((b) => [b.bbl, ...(b.also ?? [])]),
  site: def.side === 'n'
    ? { ax: def.east, az: DEKALB_NORTH_Z, fx: -1, fz: 0, nx: 0, nz: -1, w: def.east - def.west, d: def.d, block: def.block }
    : { ax: def.west, az: DEKALB_SOUTH_Z, fx: 1, fz: 0, nx: 0, nz: 1, w: def.east - def.west, d: def.d, block: def.block },
  look: { style: 'dekalb', wall: def.b[0].tint, ...(def.run ? { run: def.run } : {}) },
  sources: SRC,
}));
