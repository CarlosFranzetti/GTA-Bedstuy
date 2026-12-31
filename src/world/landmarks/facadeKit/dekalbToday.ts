/**
 * DEKALB3 (31 Dec): DeKalb at Throop from the owner's newest photos, in words (MEMORY.md, 31 Dec). Sizes from the city's lot
 * data; names invented; nothing measured from a picture. Behind DEKALB_TODAY_ON (runs.ts; `VITE_DEKALB3=0` builds without it).
 *   dekalb3-tower     replaced: dark purple-brown brick over DeKale Market, tall windows in pairs, glass balconies, a set-back top
 *   dekalb-petiski    lot 3017760047 Petiski Brasiski (shutter down) and 3017760046 the dark grey house
 *   dekalb-greyblock  south side, lots 3017810034/36: four grey floors west of the long brick building
 *   dekalb-steelred   south side, lots 3017810029/30: red brick with steel balconies, west of the low white-topped garage
 */
import type { LandmarkRow, SourceNote } from '../types';
import type { FacadeRunEntry } from './build';
import type { Fitting, FrontSpec, Opening, Strip } from './front';

const W = (a: number, y: number, w: number, h: number, o: Partial<Opening> = {}): Opening => ({ a, y, w, h, ...o });
import { PETISKI_DOOR_A } from './dekalbTodayArt';
const d3 = (kind: 'shutter' | 'steps' | 'lintel' | 'balcony', a: number, o: Partial<Fitting> = {}): Fitting => ({ kind: 'd3', colour2: kind, a, ...o });

// ---------------------------------------------------------------------------------------------- the market block
const BASE = 4.7, DARK = '#201c1f';
const UP = [0, 1, 2, 3, 4].map((i) => BASE + i * 3.3);
const BAYS = [2.9, 8.5, 14.15, 19.8, 25.4];
const tower: FrontSpec = {
  from: BASE, photo: 'brickPurpleWhiteJoint', plain: true, quiet: true, frame: DARK, stone: '#4a3f48',
  openings: UP.flatMap((y) => BAYS.flatMap((a) => [W(a - 0.75, y + 0.25, 1.3, 2.7, { fill: 'quad', sill: false }), W(a + 0.75, y + 0.25, 1.3, 2.7, { fill: 'quad', sill: false })])),
  strips: [...UP.map((y): Strip => ({ y0: y + 3.02, y1: y + 3.1, colour: '#5a4a58', out: 0.03 })), { y0: 21.05, y1: 21.2, colour: DARK, out: 0.14 }],
  rail: { h: 1.0, style: 'bars', colour: '#aeb8bc' },
  fittings: [
    // glass balconies on steel: two stacks, one of them stepping across a bay floor by floor
    ...UP.flatMap((y, f): Fitting[] => [d3('balcony', BAYS[1], { y: y + 0.22, w: 3.3 }), d3('balcony', BAYS[f % 2 ? 3 : 4], { y: y + 0.22, w: 3.3 })]),
    // the set-back top floor
    { kind: 'penthouse', a: 14.15, y: 21.2, w: 26.3, h: 3.2, colour: '#3f3239' },
    // the black shopfront band over the market's own front, its white letters, round green signs at both ends
    { kind: 'box', a: 14.15, y: 2.98, w: 28.3, h: 1.82, off: 0.03, colour: '#0f1012' },
    { kind: 'box', a: 14.15, y: 4.7, w: 28.3, h: 0.14, off: 0.45, colour: '#17181a' },
    { kind: 'art', a: 4.6, y: 3.5, w: 8.0, h: 1.04, off: 0.05, colour: 'mboard' },
    { kind: 'art', a: 23.7, y: 3.5, w: 8.0, h: 1.04, off: 0.05, colour: 'mboard' },
    { kind: 'blade', a: 0.4, y: 3.7, w: 0.72, colour: '#1f6b45', colour2: '#e9f0d8' },
    { kind: 'blade', a: 27.9, y: 3.7, w: 0.72, colour: '#1f6b45', colour2: '#e9f0d8' },
    // the tall narrow banner of our own wording up the front
    { kind: 'art', a: 11.3, y: 5.6, w: 0.95, h: 7.0, off: 0.16, colour: 'mbanner' },
  ],
  flank: {
    right: { colour: '#40333c' },
    left: { colour: '#40333c' },
  },
};

// ---------------------------------------------------------------------------------------------- Petiski and the grey house
const CREAM = '#d8cbab';
const PWIN = [1.1, 2.95, 4.8];
const PFLOORS = [4.75, 7.85];
const petiski: FrontSpec = {
  photo: 'brickDeepRed', plain: true, quiet: true, frame: '#1d1b1a', stone: CREAM,
  openings: [
    ...PFLOORS.flatMap((y) => PWIN.map((a) => W(a, y, 0.95, 1.85, { fill: 'sash' }))),
    W(PETISKI_DOOR_A, 0.02, 0.85, 2.45, { fill: 'dark', colour: '#737a80' }), // the plain steel side door, the way in
  ],
  // the black ground floor
  strips: [{ y0: 0, y1: 2.98, colour: '#131315', out: 0.018, a1: 4.625 }, { y0: 0, y1: 2.98, colour: '#131315', out: 0.018, a0: 5.475 }, { y0: 2.8, y1: 2.98, colour: '#131315', out: 0.018 }, { y0: 2.47, y1: 2.8, colour: '#131315', out: 0.018, a0: 4.625, a1: 5.475 }],
  cornice: { y: 9.95, h: 0.75, out: 0.42, colour: '#8a6a52', small: 0.4, big: [0.2, 2.0, 3.9, 5.7] },
  fittings: [
    ...PFLOORS.flatMap((y) => PWIN.map((a) => d3('lintel', a, { y: y + 1.85, w: 1.15 }))),
    { kind: 'box', a: 2.95, y: 2.98, w: 5.9, h: 1.22, off: 0.1, colour: '#101012' },
    { kind: 'art', a: 2.95, y: 3.04, w: 5.76, h: 1.08, off: 0.115, colour: 'petiski' },
    ...[1.0, 2.95, 4.9].map((a): Fitting => ({ kind: 'goose', a, y: 4.3 })),
    d3('shutter', 2.3, { y: 0.34, w: 3.7, h: 2.38 }),
    d3('steps', 1.25, { w: 1.5 }),
    // the side door: its handle and kick plate, the board, a lamp over it and a brass bell push beside it
    { kind: 'box', a: PETISKI_DOOR_A + 0.3, y: 1.0, w: 0.07, h: 0.18, off: -0.12, colour: '#c3c7c9' },
    { kind: 'box', a: PETISKI_DOOR_A, y: 0.06, w: 0.76, h: 0.24, off: -0.15, colour: '#9aa0a4' },
    { kind: 'art', a: PETISKI_DOOR_A - 0.02, y: 1.34, w: 0.72, h: 0.5, off: -0.14, colour: 'psidedoor' },
    { kind: 'box', a: PETISKI_DOOR_A, y: 2.76, w: 0.3, h: 0.05, off: 0.22, colour: '#1b1c1e' },
    { kind: 'box', a: PETISKI_DOOR_A, y: 2.53, w: 0.2, h: 0.23, off: 0.12, colour: '#1b1c1e' },
    { kind: 'art', a: PETISKI_DOOR_A, y: 2.55, w: 0.14, h: 0.18, off: 0.135, colour: 'plamp' },
    { kind: 'box', a: 5.64, y: 1.2, w: 0.14, h: 0.22, off: 0.05, colour: '#b59a5a' },
    { kind: 'box', a: 5.64, y: 1.27, w: 0.06, h: 0.06, off: 0.075, colour: '#f4f2ea' },
  ],
  flank: { left: { colour: '#8d5648' }, back: { colour: '#8d5648' } },
};

const GFLOORS = [4.75, 7.85];
const GWIN = [1.35, 3.3, 5.25];
const greyHouse: FrontSpec = {
  plain: true, quiet: true, frame: '#e6e2d4', stone: CREAM,
  openings: [
    ...GFLOORS.flatMap((y) => GWIN.map((a) => W(a, y, 0.95, 1.85, { fill: 'sash' }))),
    W(1.1, 0.02, 1.0, 2.6, { fill: 'door', colour: '#2a2b2e' }), W(3.95, 0.7, 3.1, 1.9, { fill: 'glass', sill: false }),
  ],
  // the white ground floor
  strips: [{ y0: 0, y1: 3.45, colour: '#e4e2da', out: 0.016, a1: 0.55 }, { y0: 0, y1: 3.45, colour: '#e4e2da', out: 0.016, a0: 1.65, a1: 2.35 }, { y0: 0, y1: 3.45, colour: '#e4e2da', out: 0.016, a0: 5.55 },
    { y0: 2.65, y1: 3.45, colour: '#e4e2da', out: 0.016, a0: 0.55, a1: 5.55 }, { y0: 0, y1: 0.68, colour: '#d6d4cc', out: 0.016, a0: 2.35, a1: 5.55 }],
  cornice: { y: 10.1, h: 0.55, out: 0.3, colour: '#2b2c2f' },
  fittings: [
    ...GFLOORS.flatMap((y) => GWIN.map((a) => d3('lintel', a, { y: y + 1.85, w: 1.15 }))),
    { kind: 'slopeAwning', a: 3.95, y: 2.72, w: 3.4, h: 0.3, colour: '#ecebe4', colour2: '#2b2c2f' },
    { kind: 'art', a: 3.95, y: 3.06, w: 2.6, h: 0.4, off: 0.05, colour: 'hearty' },
  ],
  flank: { back: { colour: '#46484c' } },
};

// ---------------------------------------------------------------------------------------------- across the street
const gfloors = [1, 2, 3].map((i) => 0.9 + i * 3.1);
const greyBlock: FrontSpec = {
  plain: true, quiet: true, frame: '#202226', stone: '#8d9093',
  openings: [
    ...gfloors.flatMap((y) => [1.55, 4.85].map((a) => W(a, y, 1.85, 2.1, { fill: 'quad', sill: false }))),
    W(1.2, 0.02, 1.2, 2.8, { fill: 'door', colour: '#1c1d20' }), W(4.3, 0.5, 3.0, 2.3, { fill: 'glass', sill: false }),
  ],
  strips: [{ y0: 0, y1: 0.5, colour: '#4b4e52', out: 0.02, a0: 1.85 }, { y0: 3.5, y1: 3.75, colour: '#56595d', out: 0.06 }, ...gfloors.slice(1).map((y): Strip => ({ y0: y - 0.55, y1: y - 0.5, colour: '#6e7175', out: 0.02 })), { y0: 13.0, y1: 13.2, colour: '#4b4e52', out: 0.12 }],
  flank: { back: { colour: '#797c80' } },
};

const rfloors = [4.5, 7.6, 10.7];
const RWIN = [1.4, 3.9, 7.2, 10.5, 13.0];
const steelRed: FrontSpec = {
  photo: 'brickDeepRed', plain: true, quiet: true, frame: '#22242a', stone: '#b9b0a0',
  openings: [
    ...rfloors.flatMap((y) => RWIN.map((a) => W(a, y, 1.35, 2.15, { fill: 'quad' }))),
    W(2.3, 0.5, 2.6, 2.5, { fill: 'glass', sill: false }), W(5.2, 0.02, 1.3, 2.9, { fill: 'door', colour: '#1f2226' }), W(8.7, 0.5, 3.8, 2.5, { fill: 'glass', sill: false }), W(12.7, 0.5, 2.0, 2.5, { fill: 'glass', sill: false }),
  ],
  strips: [{ y0: 3.6, y1: 3.9, colour: '#3a3c42', out: 0.06 }, { y0: 13.6, y1: 13.85, colour: '#3a3c42', out: 0.14 }],
  fittings: rfloors.flatMap((y): Fitting[] => [3.9, 10.5].map((a) => d3('balcony', a, { y: y - 0.12, w: 2.6 }))),
  flank: { left: { colour: '#96584a' }, right: { colour: '#96584a' } },
};

// ---------------------------------------------------------------------------------------------- the runs and their sites
export const DEKALB_TODAY_RUNS: Record<string, readonly FacadeRunEntry[]> = {
  'dekalb3-tower': [{
    lot: { bbl: '3017767504', fl: 7, lf: 28.3, bd: 14.5, rf: 24.5, cls: 'D7', yr: 2021 },
    rec: { bbl: '3017767504', floors: 6, width: 28.3, depth: 14.5, baseH: 0, storeyH: [4.7, 3.3, 3.3, 3.3, 3.3, 3.3], parapet: 0.15, wall: { mat: 'brick', colour: '#4a3742' }, front: tower },
  }],
  // left to right as seen from the avenue looking north: west first
  'dekalb-petiski': [
    { lot: { bbl: '3017760047', fl: 3, lf: 5.9, bd: 11.6, rf: 10.9, cls: 'S2', yr: 1931 },
      rec: { bbl: '3017760047', floors: 3, width: 5.9, depth: 12, baseH: 0, storeyH: [4.2, 3.1, 3.4], parapet: 0.2, wall: { mat: 'brick', colour: '#8e4a3c' }, front: petiski } },
    { lot: { bbl: '3017760046', fl: 3, lf: 6.45, bd: 27.4, rf: 11, cls: 'C3', yr: 1931 },
      rec: { bbl: '3017760046', floors: 3, width: 6.45, depth: 14.5, baseH: 0, storeyH: [4.2, 3.1, 3.3], parapet: 0.25, wall: { mat: 'paintedBrick', colour: '#47494d' }, front: greyHouse } },
  ],
  'dekalb-greyblock': [{
    lot: { bbl: '3017810034', fl: 4, lf: 10.2, bd: 19.8, rf: 17.1, cls: 'C1', yr: 2015 },
    rec: { bbl: '3017810034', floors: 4, width: 6.4, depth: 16, baseH: 0, storeyH: [4.0, 3.1, 3.1, 3.1], parapet: 0.3, wall: { mat: 'stucco', colour: '#8b8e92' }, front: greyBlock },
  }],
  'dekalb-steelred': [{
    lot: { bbl: '3017810030', fl: 4, lf: 17.6, bd: 30.5, rf: 14, cls: 'G2', yr: 1931 },
    rec: { bbl: '3017810030', floors: 4, width: 14.4, depth: 14, baseH: 0, storeyH: [4.4, 3.1, 3.1, 3.2], parapet: 0.3, wall: { mat: 'brick', colour: '#94503f' }, front: steelRed },
  }],
};

const PLUTO: SourceNote = { what: 'MapPLUTO tax lot facts (frontage, depth, class, floors, year)', url: 'https://data.cityofnewyork.us/resource/64uk-42ks.json', licence: 'NYC Open Data terms of use' };
const row = (id: string, name: string, blurb: string, site: LandmarkRow['site'], lots: string[] = []): LandmarkRow => ({ id, name, kind: 'facade', district: name, blurb, lots, site, look: { run: id }, sources: [PLUTO] });

/** across the avenue: most of their lots are already taken by the corner building's row (landmarks7) */
export const DEKALB_TODAY_SITES: readonly LandmarkRow[] = [
  row('dekalb-greyblock', 'Flannel Court', 'Four grey floors that do not wish to be discussed.', { ax: -43.4, az: -71.8, fx: 1, fz: 0, nx: 0, nz: 1, w: 6.4, d: 16.5, block: 404 }),
  row('dekalb-steelred', 'The Rivet Arms', 'Red brick and steel balconies, each with one dead plant.', { ax: -75.8, az: -71.8, fx: 1, fz: 0, nx: 0, nz: 1, w: 14.4, d: 14.5, block: 404 }, ['3017810029']), // its own generic house would stand inside this front
];
