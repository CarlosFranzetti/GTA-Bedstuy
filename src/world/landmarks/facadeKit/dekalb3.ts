/**
 * DEKALB3: two more corners as they are today, from the words of docs/swarm/tasks/DEKALB2.md and city lot data. Same frame
 * and rules as dekalb.ts; all names invented. Behind DEKALB2_ON (runs.ts; on by default).
 *   dekalb3-tower    north side of the avenue: the seven-storey pale brick floors OVER DeKale Market (the shop, its walk-in door
 *                    and its ground floor stay landmarks7's)
 *   dekalb3-grocery  south-west corner of Kosciuszko and Throop: four floors of red brick and cream bands over a corner grocery,
 *                    and the blue-grey front next south (the real map cuts this corner into two Kosciuszko lots, so both are taken)
 */
import type { LandmarkRow, SourceNote } from '../types';
import type { FacadeRunEntry } from './build';
import type { Fitting, FrontSpec, Opening, Strip } from './front';
import { signsOn, type SignBand } from './dekalbSigns';

const W = (a: number, y: number, w: number, h: number, o: Partial<Opening> = {}): Opening => ({ a, y, w, h, ...o });
// ---------------------------------------------------------------------------------------------- the market tower (over the shop)
const BASE = 4.7, BRONZE = '#3a3029';
const UP = [0, 1, 2, 3, 4, 5].map((i) => BASE + i * 3.3);
const WINDOWS = [3.2, 14.15, 25.1], LOGGIAS = [8.7, 19.6];
const tower: FrontSpec = {
  from: BASE, photo: 'brickPaleGlaze', plain: true, quiet: true, frame: BRONZE, stone: '#9a9894',
  openings: UP.flatMap((y) => [
    ...WINDOWS.map((a) => W(a, y + 0.3, 2.7, 2.65, { fill: 'quad', sill: false })),
    ...LOGGIAS.map((a) => W(a, y + 0.1, 3.8, 2.85, { fill: 'dark', colour: '#2a2d31', sill: false })),
  ]),
  // the dark bronze panel between one window and the next above it
  strips: UP.flatMap((y) => WINDOWS.map((a): Strip => ({ a0: a - 1.35, a1: a + 1.35, y0: y + 2.95, y1: y + 3.55, colour: BRONZE, out: 0.02 }))).filter((s) => s.y1 < 24.5),
  rail: { h: 1.1, style: 'bars', colour: '#aeb8bc' },
  fittings: [
    ...UP.flatMap((y, f) => LOGGIAS.map((a, i): Fitting => ({ kind: 'loggia', a, y: y + 0.1, w: 3.8, h: (f + i) % 2 }))),
    // the black canopy over the street floor, and the brown banner between two window stacks
    { kind: 'box', a: 14.15, y: 4.45, w: 28.3, h: 0.5, off: 0.5, colour: '#131416' },
    { kind: 'box', a: 11.45, y: 9.0, w: 0.75, h: 7.6, off: 0.1, colour: '#5c3a27' },
  ],
  flank: {
    right: { colour: '#3b3d41', fittings: [{ kind: 'box', a: 5.0, y: BASE, w: 0.55, h: 20.6, off: 0.45, colour: '#aeb4b8' }, { kind: 'tag', a: 9.5, y: 16.0, w: 4.0, h: 2.6 }] },
    left: { colour: '#3b3d41' },
  },
};

// ---------------------------------------------------------------------------------------------- the grocery corner
const CREAM = '#dccdb0', PLANK = '#6d4c33', CORNICE = '#2c201a';
const FLATS = [4.4, 7.7, 11.0];
const bands: Strip[] = FLATS.flatMap((y) => [{ y0: y + 0.68, y1: y + 0.82, colour: CREAM, out: 0.035 }, { y0: y + 2.7, y1: y + 2.9, colour: CREAM, out: 0.035 }]);
const flats = (at: ReadonlyArray<[number, number]>): Opening[] => FLATS.flatMap((y) => at.map(([a, w]) => W(a, y + 0.82, w, 1.88, { head: 'flat', fill: 'sash' })));
/** the plank fascia with SIGNS3's painted board (one picture: planks, name and the lamps' pools), goose-neck lamps and their bulbs */
const fascia = (face: SignBand['face']): Fitting[] => signsOn('dekalb3-grocery', face).flatMap((s): Fitting[] => [
  { kind: 'box', a: s.a, y: s.y, w: s.w, h: s.h, off: 0.16, colour: PLANK },
  { kind: 'art', a: s.a, y: s.y, w: s.w, h: s.h, off: 0.172, colour: `sign:${s.id}` },
  ...[-1 / 3, 0, 1 / 3].flatMap((d): Fitting[] => [
    { kind: 'goose', a: s.a + d * s.w, y: 4.28 },
    { kind: 'art', a: s.a + d * s.w, y: 4.17, w: 0.24, h: 0.1, off: 0.56, colour: 'bulb' },
  ]),
]);

const groceryThroop: FrontSpec = {
  photo: 'brickOrange', photoTint: '#cd918e', plain: true, quiet: true, frame: '#1d1d1f', stone: CREAM,
  openings: [
    ...flats([[1.35, 1.1], [3.55, 1.1], [5.85, 1.1], [8.0, 1.1]]),
    W(1.2, 0.02, 1.2, 2.95, { fill: 'door', colour: '#232022' }), W(4.1, 0.4, 3.0, 2.6, { fill: 'glass', sill: false }),
    W(6.45, 0.02, 1.3, 2.95, { fill: 'door', colour: '#19191b' }), W(8.3, 0.4, 1.8, 2.6, { fill: 'glass', sill: false }),
  ],
  strips: bands,
  quoins: [{ end: 'right', y0: 4.4, y1: 13.7, colour: CREAM }],
  cornice: { y: 13.75, h: 1.0, out: 0.55, colour: CORNICE, big: [0.25, 3.2, 6.2, 9.1], small: 0.45 },
  fittings: [
    ...fascia('front'),
    { kind: 'glazed', a: 6.45, y: 0.02, w: 1.3, h: 2.95 }, { kind: 'glazed', a: 1.2, y: 0.02, w: 1.2, h: 2.95, colour: '#3a2a22' },
    { kind: 'art', a: 8.75, y: 0.55, w: 0.8, h: 2.2, off: -0.15, colour: 'panel2' }, { kind: 'art', a: 3.0, y: 0.6, w: 0.75, h: 1.6, off: -0.15, colour: 'panel1' },
    { kind: 'box', a: 4.6, y: 2.25, w: 0.9, h: 0.4, off: -0.14, colour: '#e0342c' }, { kind: 'box', a: 7.9, y: 2.3, w: 0.6, h: 0.28, off: -0.14, colour: '#7a3fc0' },
  ],
};

const groceryKosc: FrontSpec = {
  photo: 'brickOrange', photoTint: '#cd918e', plain: true, quiet: true, frame: '#1d1d1f', stone: CREAM,
  openings: [
    ...flats([[2.3, 1.15], [13.4, 1.7], [15.9, 1.0]]),
    W(2.1, 0.4, 3.1, 2.6, { fill: 'glass', sill: false }), W(13.4, 0.02, 1.2, 2.6, { fill: 'door', colour: '#33221d' }),
    W(16.1, 0.02, 1.1, 2.5, { fill: 'garage', colour: '#8b8e90' }),
  ],
  strips: bands,
  quoins: [{ end: 'left', y0: 4.4, y1: 13.7, colour: CREAM }],
  cornice: { y: 13.75, h: 1.0, out: 0.55, colour: CORNICE, big: [0.3, 5.9, 11.7, 17.1], small: 0.45 },
  fittings: [
    ...fascia('right'),
    { kind: 'baystack', a: 9.1, y: 4.3, w: 5.0, h: 9.45, colour: '#c9cbc8' },
    { kind: 'bin', a: 10.6, colour: '#2c3a2e' }, { kind: 'bin', a: 11.4, colour: '#23262a' },
  ],
};

const grocery: FrontSpec = { ...groceryThroop, flank: { right: { front: groceryKosc }, left: { colour: '#7c4a3c' }, back: { colour: '#7c4a3c' } } };

// the front next south on Throop: panels in two greys, slate blue toward the south end and light grey beside the corner, the windows
// set off from floor to floor, a narrow glazed stack at the south end
const SLATE = '#56626e', PALE = '#bfc2bf', JOINTS = '#858a8c';
const UPPER = [4.4, 7.6, 10.7];
const blueNext: FrontSpec = {
  plain: true, quiet: true, frame: '#202326', stone: PALE,
  openings: [
    ...UPPER.flatMap((y, f) => [
      W(f === 1 ? 3.3 : 2.7, y + 0.65, 1.55, 1.95, { fill: 'quad', sill: false }),
      W(f === 1 ? 6.2 : 6.9, y + 0.5, 1.25, 2.1, { fill: 'quad', sill: false }),
      W(f === 2 ? 9.4 : 9.8, y + 0.65, 1.55, 1.95, { fill: 'quad', sill: false }),
    ]),
    W(0.85, 4.55, 1.1, 8.9, { fill: 'glass', sill: false }),
    W(2.4, 0.02, 1.2, 2.8, { fill: 'door', colour: '#e4e5e1' }), W(6.8, 0.6, 3.2, 2.3, { fill: 'glass', sill: false }),
  ],
  strips: [
    // the slate field, wider on the middle floor, over the light grey wall
    ...UPPER.map((y, f): Strip => ({ a0: 0, a1: f === 1 ? 5.3 : 4.6, y0: y, y1: y + (f === 2 ? 3.15 : f ? 3.1 : 3.2), colour: SLATE, out: 0.022 })),
    { y0: 0, y1: 4.4, a0: 0, a1: 4.6, colour: '#6d7882', out: 0.022 },
    ...UPPER.map((y): Strip => ({ y0: y - 0.03, y1: y + 0.03, colour: JOINTS, out: 0.03 })),
    ...[4.6, 8.2].map((a): Strip => ({ a0: a, a1: a + 0.05, y0: 4.4, y1: 13.85, colour: JOINTS, out: 0.028 })),
    { y0: 13.85, y1: 14.1, colour: '#3a3f45', out: 0.12 },
  ],
  flank: { left: { colour: '#8d949a' }, back: { colour: '#8d949a' } },
};

export const DEKALB3_RUNS: Record<string, readonly FacadeRunEntry[]> = {
  'dekalb3-tower': [{
    lot: { bbl: '3017767504', fl: 7, lf: 28.3, bd: 14.5, rf: 24.5, cls: 'D7', yr: 2015 },
    rec: { bbl: '3017767504', floors: 7, width: 28.3, depth: 14.5, baseH: 0, storeyH: [4.7, 3.3, 3.3, 3.3, 3.3, 3.3, 3.3], parapet: 0.25, wall: { mat: 'brick', colour: '#b9b6ae' }, front: tower },
  }],
  // left to right as seen from Throop looking west: south first
  'dekalb3-grocery': [{
    lot: { bbl: '3017860037', fl: 4, lf: 11.3, bd: 16.5, rf: 14, cls: 'C2', yr: 1931 },
    rec: { bbl: '3017860037', floors: 4, width: 11.3, depth: 17.4, baseH: 0, storeyH: [4.4, 3.2, 3.2, 3.1], parapet: 0.2, wall: { mat: 'stucco', colour: '#bfc2bf' }, front: blueNext },
  }, {
    lot: { bbl: '3017860035', fl: 4, lf: 9.4, bd: 18.3, rf: 14, cls: 'S5', yr: 1931 },
    rec: { bbl: '3017860035', floors: 4, width: 9.4, depth: 17.4, baseH: 0, storeyH: [4.4, 3.3, 3.3, 3.5], parapet: 0.25, wall: { mat: 'brick', colour: '#8e4738' }, front: grocery },
  }],
};

const PLUTO: SourceNote = { what: 'MapPLUTO tax lot facts (frontage, depth, class, floors, year)', url: 'https://data.cityofnewyork.us/resource/64uk-42ks.json', licence: 'NYC Open Data terms of use' };
const row = (id: string, name: string, blurb: string, lots: string[], site: LandmarkRow['site']): LandmarkRow => ({ id, name, kind: 'facade', district: name, blurb, lots, site, look: { run: id }, sources: [PLUTO] });

export const DEKALB3_SITES: readonly LandmarkRow[] = [
  // the tower's lot stays the shop's (landmarks7): no lot listed here
  row('dekalb3-tower', 'Leafstack', 'Seven floors of pale glazed brick and glass balconies standing on a greengrocer.', [], { ax: -23.3, az: -93.1, fx: -1, fz: 0, nx: 0, nz: -1, w: 28.3, d: 15, block: 380 }),
  row('dekalb3-grocery', 'New New Corner', 'Red brick with cream bands, a grey bay over the walk and a grocery that never agreed to close.', ['3017860035', '3017860037'], { ax: -10.7, az: 8.9, fx: 0, fz: 1, nx: -1, nz: 0, w: 20.7, d: 17.4, block: 177 }),
];
