/**
 * THROOP2: what the owner described on 31 Dec of Throop near DeKalb and was not already standing (THROOP1 has the slate corner
 * house, the buff pair and the orange-red blocks). Words only: docs/swarm/tasks/THROOP2.md says which lots and why. All names on
 * signs are invented; no house numbers. Fronts in metres (front.ts), `a` from the viewer's left.
 */
import type { LandmarkRow, SourceNote } from '../types';
import type { FacadeRunEntry } from './build';
import type { Fitting, FrontSpec, Opening } from './front';

const W = (a: number, y: number, w: number, h: number, o: Partial<Opening> = {}): Opening => ({ a, y, w, h, ...o });
const MAROON = '#5e1620', GOLD = '#d9b45a';

// ------------------------------------------------------------------------- the cream tenement, two shops under maroon awnings
const CREAM = '#e3d6b2', TRIM = '#b9a67e';
const bays = [1.35, 3.55, 5.75, 7.95, 10.15, 12.35, 14.55, 16.0];
const tenement: FrontSpec = {
  stone: TRIM, streaks: 10, base: { h: 3.9, colour: '#cbbd97' },
  openings: [
    // the cafe, shut: its window and door behind a see-through gate; the house door between; the wine shop and the jeweller's corner
    W(2.3, 0.6, 2.6, 2.1, { fill: 'glass', sill: false }), W(4.55, 0.05, 1.0, 2.6, { fill: 'door', colour: '#2a2320' }),
    W(7.1, 0.05, 1.05, 2.7, { fill: 'door', colour: '#41281c' }),
    W(10.0, 0.6, 2.8, 2.1, { fill: 'glass', sill: false }), W(12.25, 0.05, 1.0, 2.6, { fill: 'glass', sill: false }), W(14.9, 0.8, 2.2, 1.7, { fill: 'glass', sill: false }),
    ...[4.55, 7.75, 10.95].flatMap((y, f) => bays.map((a, i) => W(a, y, i === 7 ? 0.75 : 0.95, 1.85, { head: 'flat', ac: (i + f * 3) % 7 === 2 }))),
  ],
  strips: [{ y0: 3.9, y1: 4.12, out: 0.12, colour: TRIM }, { y0: 13.55, y1: 13.75, out: 0.08, colour: TRIM }],
  cornice: { y: 13.95, h: 0.85, out: 0.55, colour: '#8e7d5c', big: [0.25, 4.45, 8.55, 12.75, 16.85], small: 0.5 },
  escapes: [{ a0: 4.9, a1: 11.0, ys: [4.3, 7.5, 10.7], colour: '#1d1d1f' }],
  boards: [{ text: 'THE YELLOW ONE', a: 8.55, y: 3.3, w: 1.7, bg: '#e6b81f', fg: '#1d1a12', blade: true }],
  fittings: [
    { kind: 't2', what: 'awning', a: 2.95, y: 2.62, w: 4.9, colour: MAROON, colour2: GOLD, text: 'SECOND BREAKFAST CAFE' },
    { kind: 'grille', a: 2.3, y: 0.05, w: 2.8, h: 2.65, colour: '#55595b' }, { kind: 'grille', a: 4.55, y: 0.05, w: 1.1, h: 2.65, colour: '#55595b' },
    { kind: 't2', what: 'awning', a: 10.75, y: 2.62, w: 4.8, colour: MAROON, colour2: GOLD, text: 'SENSIBLE WINE & LIQUOR' },
    { kind: 't2', what: 'awning', a: 14.95, y: 2.62, w: 2.9, colour: MAROON, colour2: GOLD, text: 'ICE ON ICE JEWELERS' },
    { kind: 'cellar', a: 6.0, w: 1.3 }, { kind: 'bin', a: 8.3, colour: '#2f5e9e' }, { kind: 'tag', a: 16.2, y: 0.5, w: 1.1, h: 0.5 },
  ],
  flank: { left: { colour: '#b7a984', streaks: 12 }, right: { colour: '#b7a984', streaks: 12 } },
};

// ------------------------------------------------------------------------- three pale limestone houses, round heads, green and red
const LIME = '#ddd6c4', BAND = '#c3b9a2', GREEN = '#3f5d48', RED = '#8a2a26';
function limeHouse(w: number, o: { cornice: string; escape?: string; flip?: boolean }): FrontSpec {
  const at = (u: number): number => (o.flip ? 1 - u : u) * w;
  const door = at(0.25), win = at(0.7);
  return {
    stone: BAND, base: { h: 0.9, colour: '#b9b09b' },
    openings: [
      W(door, 0.75, 1.15, 2.7, { fill: 'door', colour: '#3a2418', round: true, head: 'arch' }), W(win, 1.45, 1.9, 2.15, { round: true, head: 'arch', bars: 'flat' }),
      ...[4.6, 7.75].flatMap((y) => [0.27, 0.73].map((u) => W(at(u), y, 1.05, 2.05, { round: true, head: 'arch' }))),
    ],
    courses: [{ y0: 1.0, y1: 3.8, pitch: 0.42, colour: '#aca38e', t: 0.025 }],
    strips: [
      { y0: 4.1, y1: 4.34, out: 0.12, colour: BAND }, { y0: 7.3, y1: 7.48, out: 0.08, colour: BAND }, { y0: 6.0, y1: 6.14, out: 0.04, colour: BAND }, { y0: 9.15, y1: 9.29, out: 0.04, colour: BAND },
    ],
    cornice: { y: 10.35, h: 0.95, out: 0.62, colour: o.cornice, big: [0.2, w / 2, w - 0.2], small: 0.4, garland: true },
    escapes: o.escape ? [{ a0: 0.45, a1: w - 0.45, ys: [4.42, 7.57], colour: o.escape }] : [],
    stoop: { a: door, w: 1.4, steps: 4, rise: 0.75 / 4, colour: '#a79e8b', rail: '#1c1c1e' },
    fittings: [{ kind: 'bin', a: at(0.62), colour: '#242628' }],
  };
}
const LH = { baseH: 0.75, storeyH: [3.3, 3.15, 3.05], parapet: 1.05, width: 5.15, depth: 8.2 };
const lime = (bbl: string, note: string, o: Parameters<typeof limeHouse>[1]): FacadeRunEntry => ({
  lot: { bbl, fl: 3, lf: 5.15, bd: 8.4, rf: 12.3, cls: 'C2', yr: 1931 },
  rec: { bbl, note, ...LH, wall: { mat: 'limestone', colour: LIME }, roof: ['vent'], front: limeHouse(LH.width, o) },
});

// ------------------------------------------------------------------------- the dark blue-grey house, grocery and liquor
const SLATE = '#4f5e70', WHITE = '#e9e8e4';
const slate: FrontSpec = {
  stone: WHITE, base: { h: 4.2, colour: '#3a4350' },
  openings: [
    W(1.75, 0.55, 2.4, 2.25, { fill: 'glass', sill: false }), W(3.65, 0.05, 1.0, 2.65, { fill: 'glass', sill: false }),
    W(5.35, 0.05, 1.0, 2.6, { fill: 'door', colour: '#54301f' }),
    W(7.1, 0.05, 1.0, 2.65, { fill: 'glass', sill: false }), W(9.15, 0.6, 2.5, 2.2, { fill: 'glass', sill: false }),
    ...[5.05, 8.15].flatMap((y, f) => [1.4, 3.45, 5.5, 7.55, 9.6].map((a, i) => W(a, y, 0.95, 1.85, { head: 'flat', ac: i === 1 + f * 2 }))),
  ],
  strips: [{ y0: 10.5, y1: 10.95, out: 0.1, colour: '#3c4654' }],
  rail: { h: 1.05, style: 'deck', colour: '#b9bfc1' },
  boards: [{ text: 'MILK MONEY GROCERY', a: 2.45, y: 2.95, w: 4.0, bg: '#a81f1c', fg: '#fff3e0' }],
  fittings: [
    { kind: 't2', what: 'planks', a: 8.6, y: 2.98, w: 4.6, h: 0.9, text: 'CORK & REGRET LIQUORS' },
    { kind: 't2', what: 'roofhut', a: 3.0, y: 10.95, w: 4.2, h: 2.1, colour: '#8e9496', off: 3.5 },
    { kind: 'bin', a: 6.2, colour: '#4b4d4c' }, { kind: 'bin', a: 13.4, colour: '#191a1c', off: 0.55 }, { kind: 'bin', a: 14.1, colour: '#191a1c', off: 0.55 },
    { kind: 't2', what: 'yard', a: 11.8, w: 10.5, off: 14 },
  ],
  flank: { left: { colour: '#56616f', streaks: 8 }, right: { colour: '#8c8d8a', streaks: 18 } },
};

export const THROOP2_RUNS: Record<string, readonly FacadeRunEntry[]> = {
  /** west side north of Pulaski, lots 3017720046 to 49 as one house */
  'throop2-tenement': [{ lot: { bbl: '3017720049', fl: 4, lf: 17.1, bd: 25.8, rf: 15, cls: 'C1', yr: 1910 },
    rec: { bbl: '3017720049', width: 17.1, depth: 15.5, baseH: 0, storeyH: [4.2, 3.2, 3.2, 3.2], parapet: 1.1, wall: { mat: 'paintedBrick', colour: CREAM }, roof: ['chimney', 'vent', 'vent'], front: tenement } }],
  /** east side north of the buff houses, lots 3017730006, 05, 04 (left to right: from the north) */
  'throop2-limestone': [
    lime('3017730006', 'green cornice', { cornice: GREEN }),
    lime('3017730005', 'red cornice and the fire escape', { cornice: RED, escape: '#232325', flip: true }),
    lime('3017730004', 'green cornice', { cornice: GREEN }),
  ],
  /** east side, lot 3017690004 (the west side's 047 is the pharmacy the game uses: left alone) */
  'throop2-slate': [{ lot: { bbl: '3017690004', fl: 3, lf: 11.8, bd: 24.7, rf: 11.5, cls: 'C1', yr: 2020 },
    rec: { bbl: '3017690004', width: 11.8, depth: 14, baseH: 0, storeyH: [4.45, 3.1, 3.1], parapet: 0.3, wall: { mat: 'paintedBrick', colour: SLATE }, roof: ['vent'], front: slate } }],
  /** west side, lot 3017680046: an empty lot behind a picket fence, a tall blank grey rendered wall standing back on it */
  'throop2-yard': [{ lot: { bbl: '3017680046', fl: 3, lf: 7.3, bd: 27.4, rf: 10, cls: 'C1', yr: 2014 }, setback: 9,
    rec: { bbl: '3017680046', width: 7.3, depth: 3, baseH: 0, storeyH: [3.6, 3.3, 3.3], parapet: 0.3, wall: { mat: 'stucco', colour: '#8f9190' }, front: {
      openings: [], streaks: 16,
      fittings: [
        { kind: 't2', what: 'yard', a: 0, w: 7.3, off: 9 },
        { kind: 'bin', a: 4.0, colour: '#191a1c', off: 9.55 }, { kind: 'bin', a: 4.7, colour: '#191a1c', off: 9.55 }, { kind: 'tag', a: 1.6, y: 0.7, w: 1.8, h: 0.8 },
      ],
    } } }],
};

const PLUTO: SourceNote = { what: 'MapPLUTO tax lot facts (frontage, depth, class, floors, year)', url: 'https://data.cityofnewyork.us/resource/64uk-42ks.json', licence: 'NYC Open Data terms of use' };
const row = (id: string, name: string, blurb: string, lots: string[], site: LandmarkRow['site']): LandmarkRow => ({ id, name, kind: 'facade', district: name, blurb, lots, site, look: { run: id }, sources: [PLUTO] });

export const THROOP2_SITES: readonly LandmarkRow[] = [
  row('throop2-tenement', 'Maroon Awning House', 'Cream paint, four floors, a fire escape and two awnings that have seen things.', ['3017720046', '3017720047', '3017720048', '3017720049'], { ax: -10.6, az: -210.1, fx: 0, fz: 1, nx: -1, nz: 0, w: 17.1, d: 16, block: 364 }),
  row('throop2-limestone', 'Three Pale Sisters', 'Limestone, round arches, one red cornice between two green ones.', ['3017730004', '3017730005', '3017730006'], { ax: 10.8, az: -202.9, fx: 0, fz: -1, nx: 1, nz: 0, w: 15.45, d: 8.6, block: 365 }),
  row('throop2-yard', 'The Waiting Lot', 'A picket fence, a steel gate, two bins and a very large amount of grey.', ['3017680046'], { ax: -10.3, az: -287.5, fx: 0, fz: 1, nx: -1, nz: 0, w: 7.3, d: 12, block: 348 }),
  row('throop2-slate', 'Indigo Hush House', 'A dark blue-grey house, a grocery, and a liquor shop in old planks.', ['3017690004'], { ax: 10.6, az: -284.3, fx: 0, fz: -1, nx: 1, nz: 0, w: 11.8, d: 15, block: 349 }),
];
