/**
 * DEKALB2: DeKalb Avenue round Throop as it looks today, from the words of docs/swarm/tasks/DEKALB2.md (the lead's look at the
 * owner's own photos) and the city's open lot data for sizes. Nothing is measured from a picture; every name on a board is
 * invented. Fronts are in metres (front.ts): `a` from the viewer's left. Behind DEKALB2_ON (runs.ts; on by default).
 *   dekalb2-corner  south-east corner: a new five-storey off-white and brown block, the corner market, an iron gate to Throop
 *   dekalb2-long    Throop's west side: the long deep red and charcoal brick building, the white fence and the pink house
 */
import type { LandmarkRow, SourceNote } from '../types';
import type { FacadeRunEntry } from './build';
import type { Fitting, FrontSpec, Opening, Strip } from './front';
import { signsOn, type SignBand } from './dekalbSigns';

const W = (a: number, y: number, w: number, h: number, o: Partial<Opening> = {}): Opening => ({ a, y, w, h, ...o });
const boards = (run: SignBand['run'], face: SignBand['face']): Fitting[] => signsOn(run, face).flatMap((s): Fitting[] => [
  { kind: 'box', a: s.a, y: s.y - 0.05, w: s.w + 0.1, h: s.h + 0.1, off: 0.12, colour: s.bg },
  { kind: 'art', a: s.a, y: s.y, w: s.w, h: s.h, off: 0.135, colour: `sign:${s.id}` },
]);

// ---------------------------------------------------------------------------------------------- the corner block, south-east
const BROWN = '#4d382b', BRONZE = '#2b2520', WARM = '#e6dcc2';
const FLOORS = [4.4, 7.7, 11.0];
const BANDS: Strip[] = [4.1, 7.4, 10.7, 14.0, 17.6].map((y0) => ({ y0, y1: y0 + 0.45, colour: BROWN, out: 0.04 }));

/** three floors of two-over-two windows, a brown box balcony in every other bay, staggered floor by floor */
function stacks(bays: readonly number[], shift: number): { openings: Opening[]; fittings: Fitting[] } {
  const openings: Opening[] = [], fittings: Fitting[] = [];
  FLOORS.forEach((y, f) => bays.forEach((a, i) => {
    const out = (f + i + shift) % 2 === 0;
    openings.push(out ? W(a, y + 0.16, 1.7, 2.45, { fill: 'quad', sill: false }) : W(a, y + 0.8, 1.6, 1.95, { fill: 'quad' }));
    if (out) fittings.push({ kind: 'boxBalcony', a, y: y + 0.05, w: 2.6, h: 0.065, colour: '#3c2b20' });
  }));
  return { openings, fittings };
}
const pots = (at: readonly number[]): Fitting[] => at.map((a): Fitting => ({ kind: 'potTree', a, y: 18.05, off: -0.8 }));
/** the market's printed sheets, each in its frame of bulbs */
const sheets = (at: readonly number[], from: number): Fitting[] => at.map((a, i): Fitting => ({ kind: 'art', a, y: 0.55, w: 1.82, h: 2.82, off: 0.1, colour: `panel${(i + from) % 3}` }));

const cornerDekalb = ((): FrontSpec => {
  const s = stacks([2.3, 5.8, 9.3, 12.8, 16.3, 20.1], 0);
  return {
    photo: 'stuccoCream', plain: true, quiet: true, frame: BRONZE, stone: '#bdb5a2',
    openings: [
      ...s.openings, ...[2.3, 5.8, 9.3].map((a) => W(a, 15.0, 1.7, 2.3, { fill: 'quad' })), W(17.15, 14.6, 9.6, 2.8, { fill: 'glass', sill: false }),
      // the empty shop with its frosted glass, its door, the design studio, its door; the market's sheets are on the wall itself
      W(2.4, 0.62, 3.4, 2.65, { fill: 'dark', colour: '#c4ccc9', sill: false }), W(5.0, 0.02, 1.1, 2.85, { fill: 'door', colour: '#1b1c1e' }),
      W(8.1, 0.62, 3.0, 2.65, { fill: 'shop', sill: false }), W(10.7, 0.02, 1.2, 3.0, { fill: 'glass', sill: false }),
    ],
    strips: [...BANDS, { y0: 0, y1: 0.6, colour: BROWN, out: 0.03 }, { y0: 4.04, y1: 4.1, colour: '#f4f2e8', out: 0.1, a0: 13.5 }],
    rail: { h: 1.05, style: 'bars', colour: '#17181a' },
    fittings: [
      ...s.fittings, ...pots([14.6, 19.6]), ...sheets([14.6, 16.55, 18.5, 20.45], 0), ...boards('dekalb2-corner', 'front'),
      { kind: 'art', a: 8.1, y: 0.7, w: 1.5, h: 2.5, off: -0.11, colour: 'mono' },
      // the empty shop's frosted panes in black frames with their papers; glass doors; the florist's buckets and bench
      ...[1.55, 2.4, 3.25].map((a): Fitting => ({ kind: 'box', a, y: 0.62, w: 0.06, h: 2.65, off: -0.12, colour: '#1b1c1e' })),
      { kind: 'box', a: 2.4, y: 2.55, w: 3.4, h: 0.07, off: -0.12, colour: '#1b1c1e' }, { kind: 'box', a: 1.95, y: 1.35, w: 0.5, h: 0.66, off: -0.14, colour: '#e9e2cc' },
      { kind: 'glazed', a: 5.0, y: 0.02, w: 1.1, h: 2.85 }, { kind: 'glazed', a: 10.7, y: 0.02, w: 1.2, h: 3.0 },
      { kind: 'flowers', a: 7.3, w: 1.5 }, { kind: 'bench', a: 9.3, w: 1.3 },
      { kind: 'blade', a: 12.2, y: 3.15, w: 0.75, colour: '#141416', colour2: '#e9e6da' },
      { kind: 'shelf', a: 2.4, w: 3.0 }, { kind: 'basket', a: 13.3, off: 0.75 }, { kind: 'vent', a: 12.0, y: 0.15, w: 0.5, h: 0.35, colour: '#8c8f90' },
    ],
  };
})();

const cornerThroop = ((): FrontSpec => {
  const s = stacks([2.4, 6.0, 9.6, 13.4, 17.2, 21.0, 24.8, 28.2], 1);
  return {
    photo: 'stuccoCream', plain: true, quiet: true, frame: BRONZE, stone: '#bdb5a2',
    openings: [
      ...s.openings, W(5.3, 14.6, 9.6, 2.8, { fill: 'glass', sill: false }), ...[13.4, 17.2, 21.0, 24.8, 28.2].map((a) => W(a, 15.0, 1.7, 2.3, { fill: 'quad' })),
      W(5.3, 0.02, 1.7, 2.9, { fill: 'door', colour: '#141416' }), // the market's two black leaves
      // Troop Deli, the first mission's door, where it has always been
      W(12.5, 0.55, 2.9, 2.35, { fill: 'shop', sill: false }), W(15.6, 0.02, 1.4, 2.9, { fill: 'glass', sill: false }), W(18.7, 0.55, 2.9, 2.35, { fill: 'shop', sill: false }),
      W(23.2, 0.05, 3.3, 2.85, { fill: 'glass', sill: false }), // the lobby of the flats
      W(26.7, 0.02, 2.2, 3.0, { fill: 'garage', colour: '#9b9d9e' }), W(28.9, 0.02, 1.0, 2.75, { fill: 'glass', sill: false }),
    ],
    strips: [...BANDS, { y0: 0, y1: 0.55, colour: BROWN, out: 0.03 }, { y0: 4.04, y1: 4.1, colour: '#f4f2e8', out: 0.1, a1: 10.4 }, { y0: 2.95, y1: 4.1, a0: 10.5, a1: 20.8, colour: '#2a1a18', out: 0.015 }],
    rail: { h: 1.05, style: 'bars', colour: '#17181a' },
    fittings: [
      ...s.fittings, ...pots([2.6, 8.4]), ...sheets([1.45, 3.4], 1), ...sheets([7.3, 9.25], 0), ...boards('dekalb2-corner', 'right'),
      { kind: 'roundpost', a: 0.25, w: 0.3, h: 4.1, off: 0.2, colour: '#eceae2' }, { kind: 'box', a: 0.25, y: 0, w: 0.36, h: 0.5, off: 0.4, colour: BROWN },
      { kind: 'slopeAwning', a: 15.6, y: 2.95, w: 9.6, h: 0.32, colour: '#c22a26' },
      { kind: 'glazed', a: 5.3, y: 0.02, w: 1.7, h: 2.9 }, { kind: 'glazed', a: 15.6, y: 0.02, w: 1.4, h: 2.9, colour: '#8a2420' },
      { kind: 'glazed', a: 23.2, y: 0.05, w: 3.3, h: 2.85, colour: '#2a2622' }, { kind: 'glazed', a: 28.9, y: 0.02, w: 1.0, h: 2.75 },
      { kind: 'bench', a: 17.8, w: 1.2 }, { kind: 'flowers', a: 13.0, w: 1.2 },
      { kind: 'globe', a: 22.3, y: 2.1 }, { kind: 'globe', a: 23.2, y: 2.35 }, { kind: 'globe', a: 24.1, y: 2.0 },
      { kind: 'box', a: 21.3, y: 3.5, w: 0.25, h: 0.2, off: 0.35, colour: '#2b2c2e' }, { kind: 'pipe', a: 25.4, y: 0, h: 0.9, colour: '#6e3a30' },
      { kind: 'tag', a: 26.7, y: 0.55, w: 2.0, h: 1.6, colour: '#1f1f22' }, { kind: 'tag', a: 11.0, y: 0.6, w: 0.7, h: 0.6 },
      // the gate to the old works, past the end of this wall
      { kind: 'irongate', a: 31.95, w: 3.9, h: 2.6 },
    ],
  };
})();

// ---------------------------------------------------------------------------------------------- the long brick building on Throop
const SALMON = '#d98a66', PLUM = '#5b3a3a', CAP = '#96552e', COPPER = '#8a5236', JOINT = '#bfb1a6', GREY = '#8d8b88';
const H2 = 7.6, H3 = 10.8;
/** a big pane beside a narrow one, a black louvre under the big one; `side` puts the narrow one left or right */
const pair = (a: number, y: number, side: 1 | -1): Opening[] => [
  W(a, y + 0.95, 1.7, 1.75, { fill: 'quad' }), W(a, y + 0.42, 1.7, 0.42, { fill: 'louvre', sill: false }), W(a + side * 1.45, y + 0.95, 0.75, 1.75, { fill: 'quad' }),
];
/** salmon panels round a group: the field between and beside its panes */
const salmon = (a0: number, a1: number, y: number): Strip => ({ a0, a1, y0: y + 0.95, y1: y + 2.7, colour: SALMON, out: 0.012 });
/** the bronze fascia with its grilles, over the shops */
const fascia = (w: number): Strip => ({ a0: 0, a1: w, y0: 3.35, y1: 4.4, colour: '#33281f', out: 0.05 });
const PANES: ReadonlyArray<[number, number]> = [[0.8, 9.4], [11.0, 22.2], [23.4, 33.6], [35.2, 44.6], [46.2, 54.2]];

/** curtains behind about two panes in three of the flats' windows, another way each time */
const drapes = (openings: readonly Opening[]): Fitting[] => openings.filter((o) => o.fill === 'quad' && o.y > 4.4).flatMap((o, i): Fitting[] => {
  const k = (i * 5 + 2) % 7;
  if (k > 4) return [];
  const w = o.w * (k === 0 ? 0.92 : 0.4), side = k % 2 ? 1 : -1;
  return [{ kind: 'drape', a: o.a + side * (o.w - w) / 2 * (k === 0 ? 0 : 0.96), y: o.y + (k === 3 ? o.h * 0.45 : 0.03), w, h: o.h * (k === 3 ? 0.53 : 0.95), colour: k === 4 ? '#b9a38c' : '#e4ded0' }];
});

const longThroop = ((): FrontSpec => {
  const posts = [5.6, 10.5, 22.9, 28.8, 36.8, 44.55];
  const frosted = (a: number, w: number): Opening => W(a, 0.5, w, 2.5, { fill: 'dark', colour: '#aebdb6', sill: false });
  const door = (a: number, colour: string): Opening => W(a, 0.02, 1.15, 2.9, { fill: 'door', colour });
  const dim = (a: number, w: number, frame = '#1c1d1f'): Opening => W(a, 0.45, w, 2.45, { fill: 'black', sill: false, frame });
  const spec: FrontSpec = {
    photo: 'brickDeepRed', photoBase: 'brickRedCharcoalBand', base: { h: 2.5, colour: '#5a2e28' }, plain: true, quiet: true, frame: '#24272a', stone: '#2a2624',
    patches: [{ a0: 10.6, a1: 22.9, y0: 2.5, y1: 3.35, photo: 'brickRedCharcoalBand' }],
    openings: [
      ...pair(7.0, H2, 1), ...pair(14.0, H2, -1), ...pair(19.3, H2, 1), ...pair(27.0, H2, -1), ...pair(32.4, H2, 1), ...pair(41.0, H2, -1), ...pair(46.8, H2, 1), ...pair(52.2, H2, -1),
      ...pair(9.0, H3, -1), ...pair(15.0, H3, 1), ...pair(21.5, H3, -1), ...pair(26.0, H3, 1), ...pair(31.0, H3, 1), ...pair(38.0, H3, 1), ...pair(44.0, H3, -1), ...pair(49.6, H3, 1),
      // the three small balconies at the south corner
      ...[4.55, H2 + 0.15, H3 + 0.15].map((y) => W(1.9, y, 1.5, 2.3, { fill: 'quad', sill: false })),
      // from the south: the way into the parking, the laundry, the taqueria, the restaurant, the wine shop, the dispensary
      W(2.9, 0.02, 3.8, 3.0, { fill: 'garage', colour: '#7e8183' }),
      dim(12.9, 3.4, '#e8e8e0'), door(16.6, '#1c7a48'), dim(19.9, 3.6, '#e8e8e0'),
      door(24.0, '#7a1f18'), dim(26.5, 2.7),
      dim(31.0, 2.8, '#3a2418'), door(33.4, '#2a1a12'), dim(35.4, 2.2, '#3a2418'),
      dim(39.2, 3.0), door(41.8, '#1d2a1f'), dim(43.4, 1.6),
      frosted(46.9, 2.9), door(49.6, '#e4e7e3'), frosted(52.5, 3.4),
    ],
    strips: [
      fascia(54.8), { y0: 13.85, y1: 14.15, colour: CAP, out: 0.22 },
      ...[10.4, 19.6 + 3.2, 36.2, 45.2].map((a): Strip => ({ a0: a, a1: a + 0.07, y0: 4.4, y1: 13.85, colour: JOINT, out: 0.008 })),
      ...PANES.slice(1).map(([a0]): Strip => ({ a0: a0 - 1.3, a1: a0 - 0.15, y0: 4.75, y1: 6.95, colour: PLUM, out: 0.04 })),
      salmon(5.9, 9.3, H2), salmon(31.4, 34.6, H2), salmon(45.7, 49.0, H2), salmon(7.0, 10.1, H3), salmon(48.5, 51.8, H3), salmon(0.4, 1.0, H2), salmon(2.8, 3.6, H2), salmon(0.4, 1.0, H3), salmon(2.8, 3.6, H3),
      // the corner towards DeKalb: copper-brown metal beside the windows
      { a0: 49.6, a1: 50.3, y0: 7.6, y1: 13.85, colour: COPPER, out: 0.05 }, { a0: 54.0, a1: 54.8, y0: 7.6, y1: 13.85, colour: COPPER, out: 0.05 },
    ],
    rail: { h: 0.95, style: 'bars', colour: '#2a2320', a0: 20, a1: 36 },
    fittings: [
      ...PANES.map(([a0, a1]): Fitting => ({ kind: 'paneBand', a: (a0 + a1) / 2, y: 4.8, w: a1 - a0, h: 2.1, colour: '#7a6a60' })),
      ...[3.0, 13.0, 25.0, 38.0, 48.0].map((a): Fitting => ({ kind: 'vent', a, y: 3.7, w: 1.6, h: 0.4, colour: '#4d4238' })),
      ...[16.6, 24.0, 33.4, 41.8, 49.6].map((a, i): Fitting => ({ kind: 'glazed', a, y: 0.02, w: 1.15, h: 2.9, colour: ['#1c7a48', '#7a1f18', '#2a1a12', '#1d2a1f', '#d8dbd6'][i] })),
      ...posts.map((a): Fitting => ({ kind: 'roundpost', a, w: 0.46, h: 3.35, off: 0.36 })),
      // behind the glass: the dispensary's green, the wine shop's bottles and little tree, the laundry's posters, the taqueria's board
      ...[[46.9, 2.9], [52.5, 3.4]].map(([a, w]): Fitting => ({ kind: 'plants', a, y: 0.55, w: w - 0.3, h: 1.9 })),
      { kind: 'bottles', a: 39.2, y: 0.95, w: 2.7, h: 1.5 }, { kind: 'plants', a: 43.4, y: 0.5, w: 1.2, h: 1.7 }, { kind: 'fringe', a: 39.2, y: 2.3, w: 3.15, h: 0.68, off: 0.06 },
      { kind: 'art', a: 11.95, y: 0.55, w: 1.45, h: 1.9, off: -0.15, colour: 'wash' }, { kind: 'art', a: 13.75, y: 0.55, w: 1.45, h: 1.9, off: -0.15, colour: 'wash' },
      { kind: 'art', a: 19.9, y: 0.75, w: 3.3, h: 1.8, off: -0.15, colour: 'services' },
      { kind: 'art', a: 26.5, y: 0.52, w: 2.52, h: 2.25, off: -0.158, colour: 'taqueria' },
      { kind: 'throwup', a: 2.9, y: 0.35, w: 3.4, h: 1.7 },
      // the middle part: a projecting frame of grey panels with orange cheeks round a long balcony
      { kind: 'boxBalcony', a: 28.6, y: H3 - 0.12, w: 12.4, colour: '#76746f' }, { kind: 'box', a: 22.4, y: H3 - 0.3, w: 0.45, h: 3.5, off: 0.75, colour: '#c8742e' },
      { kind: 'box', a: 34.8, y: H3 - 0.3, w: 0.45, h: 3.5, off: 0.75, colour: '#c8742e' }, { kind: 'box', a: 28.6, y: 13.55, w: 12.85, h: 0.32, off: 0.85, colour: GREY },
      // little balconies: the south corner, and rust rails at the DeKalb corner, one screened with bamboo
      ...[4.4, H2, H3].map((y): Fitting => ({ kind: 'boxBalcony', a: 1.9, y, w: 2.6, off: 0.75, colour: '#3a2b27' })),
      ...[H2, H3].map((y): Fitting => ({ kind: 'boxBalcony', a: 52.3, y: y + 0.1, w: 3.4, off: 0.95, colour: '#3a2b27', colour2: '#7a3f26' })),
      { kind: 'bamboo', a: 52.3, y: H2 + 0.2, w: 3.2, h: 0.95, off: 0.93 },
      { kind: 'box', a: 49.6, y: 14.15, w: 10.4, h: 0.18, off: 0.85, colour: '#3b3330' },
      { kind: 'penthouse', a: 30, y: 14.25, w: 44, h: 2.7, colour: '#77736d' },
      // the shops' things: the laundry's green awning with a blue edge and its blade, straw over the wine window, bamboo blinds
      { kind: 'slopeAwning', a: 16.7, y: 2.72, w: 11.2, h: 0.34, colour: '#1c7a48', colour2: '#2b62a8' },
      { kind: 'blade', a: 22.3, y: 3.5, w: 0.7, colour: '#1c7a48', colour2: '#eef2ee' }, { kind: 'blade', a: 36.4, y: 3.5, w: 0.7, colour: '#141416', colour2: '#b3261a' },
      { kind: 'bamboo', a: 31.0, y: 2.3, w: 2.7, h: 0.55, off: -0.1, colour: '#8a6f45' }, { kind: 'bamboo', a: 35.4, y: 2.3, w: 2.1, h: 0.55, off: -0.1, colour: '#8a6f45' },
      // DEKALB4: what is seen through the glass (painted, lit after dark)
      { kind: 'art', a: 31.0, y: 0.52, w: 2.62, h: 1.78, off: -0.158, colour: 'diner' }, { kind: 'art', a: 35.4, y: 0.52, w: 2.02, h: 1.78, off: -0.158, colour: 'diner' },
      { kind: 'art', a: 39.2, y: 0.52, w: 2.82, h: 2.3, off: -0.158, colour: 'wines' }, { kind: 'art', a: 43.4, y: 0.52, w: 1.42, h: 2.3, off: -0.158, colour: 'wines' },
      { kind: 'planter', a: 46.9, w: 2.4, colour: '#2a2b2d' }, { kind: 'planter', a: 52.4, w: 2.8, colour: '#2a2b2d' },
      { kind: 'box', a: 5.0, y: 1.5, w: 0.5, h: 0.6, off: 0.06, colour: '#e8e6dc' },
      ...boards('dekalb2-long', 'front'),
    ],
  };
  spec.fittings!.push(...drapes(spec.openings));
  return spec;
})();

/** the long building's DeKalb face above its shops (the shops themselves stay landmarks7's): `a` from the Throop corner */
const longDekalb = ((): FrontSpec => {
  const bays = [3.2, 8.4, 13.6, 18.8, 23.4];
  const spec: FrontSpec = {
    photo: 'brickDeepRed', photoBase: 'brickRedCharcoalBand', base: { h: 2.5, colour: '#5a2e28' }, plain: true, quiet: true, frame: '#24272a', stone: '#2a2624',
    openings: [
      ...bays.slice(1).flatMap((a, i) => [H2, H3].flatMap((y) => pair(a - 0.5, y, i % 2 ? 1 : -1))),
      W(3.0, H2 + 0.15, 1.9, 2.4, { fill: 'quad', sill: false }), W(3.0, H3 + 0.15, 1.9, 2.4, { fill: 'quad', sill: false }),
      W(0.5, 0.05, 0.8, 2.85, { fill: 'dark', colour: '#dfe3df', sill: false }),
    ],
    strips: [
      fascia(25.6), { y0: 13.85, y1: 14.15, colour: CAP, out: 0.22 },
      { a0: 0, a1: 1.2, y0: 7.6, y1: 13.85, colour: COPPER, out: 0.05 }, { a0: 4.7, a1: 5.4, y0: 7.6, y1: 13.85, colour: COPPER, out: 0.05 },
      { a0: 11.0, a1: 11.07, y0: 4.4, y1: 13.85, colour: JOINT, out: 0.008 }, salmon(14.0, 16.8, H2), salmon(8.8, 11.6, H3),
    ],
    fittings: [
      ...[[0.4, 7.4], [9.0, 16.4], [18.0, 25.2]].map(([a0, a1]): Fitting => ({ kind: 'paneBand', a: (a0 + a1) / 2, y: 4.8, w: a1 - a0, h: 2.1, colour: '#7a6a60' })),
      ...[H2, H3].map((y): Fitting => ({ kind: 'boxBalcony', a: 3.0, y: y + 0.1, w: 3.2, off: 0.95, colour: '#3a2b27', colour2: '#7a3f26' })),
      { kind: 'box', a: 5.2, y: 14.15, w: 10.4, h: 0.18, off: 0.85, colour: '#3b3330' },
    ],
  };
  spec.fittings!.push(...drapes(spec.openings));
  return spec;
})();

// ---------------------------------------------------------------------------------------------- the pink house behind the fence
/** its face to Throop: orange behind three stacked storeys of white decks, the doors in dark brown recesses */
const ORANGE = '#e0802f', RECESS = '#43291d', PINK = '#cf958b';
const pink = ((): FrontSpec => ({
  plain: true, quiet: true, frame: '#141516', stone: '#b98882',
  openings: [
    W(5.7, 0.02, 1.25, 2.5, { fill: 'door', colour: '#2b1b14' }), W(2.5, 0.9, 1.5, 1.4, { fill: 'quad', sill: false }),
    W(5.7, 3.44, 1.4, 2.25, { fill: 'quad', sill: false }), W(2.5, 4.2, 1.3, 1.45, { fill: 'quad', sill: false }),
    W(5.7, 6.64, 1.4, 2.0, { fill: 'quad', sill: false }),
  ],
  strips: [
    { y0: 0, y1: 6.4, a0: 0.9, a1: 7.45, colour: ORANGE, out: 0.024 },
    { y0: 0, y1: 2.75, a0: 4.6, a1: 7.0, colour: RECESS, out: 0.045 }, { y0: 3.3, y1: 5.95, a0: 4.6, a1: 7.0, colour: RECESS, out: 0.045 },
    { y0: 6.5, y1: 9.1, a0: 4.4, a1: 7.0, colour: RECESS, out: 0.045 },
    { y0: 9.55, y1: 9.8, colour: '#17181a', out: 0.12 },
  ],
  fittings: [
    { kind: 'wedge', a: 7.02, y: 9.12, w: 0.85, h: 0.75, off: 0.06, colour: PINK },
    { kind: 'deck', a: 4.15, y: 3.3, w: 6.6, off: 1.15 }, { kind: 'deck', a: 4.15, y: 6.5, w: 6.6, off: 1.15 },
    ...[0.9, 7.42].map((a): Fitting => ({ kind: 'box', a, y: 0, w: 0.11, h: 7.55, off: 1.15, colour: '#eeede6' })),
  ],
  // DEKALB4: its side to Kosciuszko is seen whole: windows on each floor and a dark coping, not one pale board
  flank: { left: { colour: '#c4877c', openings: [0.9, 3.9, 7.1].flatMap((y) => [4.0, 9.5].map((a) => W(a, y, 1.0, 1.4, { fill: 'quad' }))), strips: [{ y0: 9.55, y1: 9.8, colour: '#17181a', out: 0.1 }, { y0: 0, y1: 0.6, colour: '#8d6a62', out: 0.03 }] } },
}))();

// ---------------------------------------------------------------------------------------------- the runs and their sites
export const DEKALB2_RUNS: Record<string, readonly FacadeRunEntry[]> = {
  'dekalb2-corner': [{
    lot: { bbl: '3017820007', fl: 5, lf: 22.9, bd: 30.5, rf: 20.1, cls: 'D7', yr: 2013 },
    rec: {
      bbl: '3017820007', width: 22.3, depth: 30, baseH: 0, storeyH: [4.4, 3.3, 3.3, 3.3, 3.5], parapet: 0.25, wall: { mat: 'stucco', colour: '#e9e2cf' }, front: {
        ...cornerDekalb,
        flank: {
          right: { front: cornerThroop },
          back: { colour: WARM, strips: BANDS, streaks: 10 },
          left: { colour: WARM, strips: BANDS },
        },
      },
    },
  }],
  // left to right as seen from Throop looking west: south first
  'dekalb2-long': [
    { lot: { bbl: '3017810048', fl: 3, lf: 6.1, bd: 21.3, rf: 16.2, cls: 'C2', yr: 1899 }, setback: 3.5, yard: { paving: '#6e685c', fence: { kind: 'hslats', h: 2.0, colour: '#e4e2da' }, side: 'left', tree: { a: 3.0, off: 1.7, h: 8.4 }, tag: 1.1 },
      rec: { bbl: '3017810048', note: 'the house stands back behind a white board fence', width: 7.9, depth: 16, baseH: 0, storeyH: [3.3, 3.2, 3.2], parapet: 0.2, wall: { mat: 'stucco', colour: PINK }, front: pink } },
    { lot: { bbl: '3017810040', fl: 5, lf: 24.7, bd: 54.9, rf: 16.2, cls: 'D6', yr: 2013 },
      rec: { bbl: '3017810040', floors: 4, width: 54.8, depth: 25.6, baseH: 0, storeyH: [4.4, 3.2, 3.2, 3.2], parapet: 0.25, wall: { mat: 'brick', colour: '#6e3229' }, front: {
        ...longThroop,
        flank: {
          right: { front: longDekalb },
          left: { colour: '#a06a57', photo: 'brickDeepRed', tint: '#e8c4b4', openings: [16.5, 19.5, 22.5].map((a) => W(a, 5.2, 0.45, 7.2, { fill: 'quad' })), fittings: [{ kind: 'box', a: 6.0, y: 13.9, w: 9.0, h: 0.9, off: 0.05, colour: '#8a4535' }, { kind: 'box', a: 3.6, y: 14.8, w: 4.0, h: 0.8, off: 0.05, colour: '#8a4535' }] },
        },
      } } },
  ],
};

const PLUTO: SourceNote = { what: 'MapPLUTO tax lot facts (frontage, depth, class, floors, year)', url: 'https://data.cityofnewyork.us/resource/64uk-42ks.json', licence: 'NYC Open Data terms of use' };
const row = (id: string, name: string, blurb: string, lots: string[], site: LandmarkRow['site']): LandmarkRow => ({ id, name, kind: 'facade', district: name, blurb, lots, site, look: { run: id }, sources: [PLUTO] });

export const DEKALB2_SITES: readonly LandmarkRow[] = [
  row('dekalb2-corner', 'The Perchwell', 'Five new floors of off-white and brown over a corner market that never turns its bulbs off.', ['3017820007'], { ax: 10.7, az: -71.8, fx: 1, fz: 0, nx: 0, nz: 1, w: 22.3, d: 31, block: 405 }),
  row('dekalb2-long', 'Charcoal Fleck Row', 'Deep red brick from the avenue nearly to the corner, shops all along, and a pink house behind a white fence.', ['3017810048'], { ax: -11.0, az: -71.7, fx: 0, fz: 1, nx: -1, nz: 0, w: 62.7, d: 26, block: 404 }),
];
