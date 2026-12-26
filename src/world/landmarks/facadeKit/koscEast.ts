/**
 * KOSCEAST (26 Dec): Kosciuszko St from the residence east to Marcus Garvey (north side) and the four corners there. Records in the
 * facade kit's form, one per tax lot; builders in koscEastBuild.ts. Brief (words only): docs/swarm/tasks/KOSCEAST.md. Names are
 * invented (rule 4). Lot facts: NYC Open Data. Setbacks, colours and sizes of details are estimates by eye from the brief.
 * Plain data: no three.js here.
 */
import type { LandmarkRow, SourceNote } from '../types';
import type { FacadeRecord, LotFacts } from './record';

/** how a lot is dressed beyond what the kit's record can say (koscEastBuild.ts) */
export type EastStyle = 'whitepair' | 'clapboard' | 'charcoal' | 'peachfront' | 'peach' | 'oldclap' | 'redfive' | 'redblack' | 'stooprow';

export interface EastLot {
  style: EastStyle;
  rec: FacadeRecord;
  lot: LotFacts;
  /** how far the front stands behind the building line, m: a front yard */
  setback: number;
  /** redfive only: a bay window, or a pale slatted fence */
  mark?: 'baywindow' | 'slats';
}

const lot = (bbl: string, fl: number, lf: number, bd: number, rf: number, cls: string, yr: number): LotFacts => ({ bbl, fl, lf, bd, rf, cls, yr });
const red = (bbl: string, bd: number, style: EastStyle, mark?: EastLot['mark']): EastLot => ({
  style, mark, setback: 3.5, lot: lot(bbl, 3, 6.1, bd, 9.6, 'B2', 2004),
  rec: {
    bbl, note: 'two floors over a garage: windows, doors and stair are drawn by koscEastBuild', bays: 2, baseH: 0.05, storeyH: [2.7, 3.0, 3.0],
    wall: { mat: 'brick', colour: style === 'redblack' ? '#8a3a2e' : '#97402f' }, windows: { type: 'blocked' }, cornice: { type: 'none' }, parapet: 0.45,
    door: { bay: 0, w: 2.4, h: 2.2, colour: style === 'redblack' ? '#161617' : '#e8e6df' }, wear: { soot: 0.1 },
  },
});
const peach = (bbl: string, yr: number, cls: string): EastLot => ({
  style: 'peach', setback: 5.0, lot: lot(bbl, 3, 6.1, 13.7, 7.9, cls, yr),
  rec: {
    bbl, note: 'city says 3 floors (with the basement); the street sees 2', floors: 2, bays: 2, baseH: 0.55, storeyH: 3.0,
    wall: { mat: 'paintedBrick', colour: '#d19c80' }, windows: { w: 1.25, h: 1.45, lintel: 'none', sill: true }, windowsByFloor: { 0: { skip: [1] } },
    cornice: { type: 'none' }, parapet: 0.35, door: { bay: 1, w: 1.5, h: 2.3, colour: '#4a3b35' }, stoop: { steps: 3, w: 1.9, railing: false }, wear: { soot: 0.25 },
  },
});

/** block 405, north side, left (west) to right (east): the white pair to the peach brick, the old clapboard house */
export const SALTBOX: readonly EastLot[] = [
  ...(['3017820054', '3017820053'] as const).map((bbl): EastLot => ({
    style: 'whitepair', setback: 3.0, lot: lot(bbl, 2, 6.1, 10.1, 9.6, 'B2', 1899),
    rec: {
      bbl, note: 'matching pair in white stucco scored like blocks', bays: 3, baseH: 1.52, storeyH: 3.3,
      wall: { mat: 'paintedBrick', colour: '#e9e7e0' }, windows: { w: 1.0, h: 1.9, lintel: 'stone', sill: true },
      cornice: { type: 'plain', h: 0.32, proud: 0.28, colour: '#b49a76' }, door: { bay: 0, w: 1.15, h: 2.5, colour: '#8c1f1c' },
      stoop: { steps: 8, w: 1.6, railing: true }, wear: { soot: 0.05 },
    },
  })),
  {
    style: 'clapboard', setback: 3.0, lot: lot('3017820052', 2, 6.1, 10.1, 9.3, 'B2', 1899),
    rec: {
      bbl: '3017820052', bays: 3, baseH: 1.33, storeyH: 3.2, wall: { mat: 'paintedBrick', colour: '#e4e2da' },
      windows: { w: 0.95, h: 1.8, lintel: 'none', sill: true }, cornice: { type: 'bracketed', h: 0.55, proud: 0.4, colour: '#7d8a74' },
      door: { bay: 2, w: 1.1, h: 2.4, colour: '#5a3420' }, stoop: { steps: 7, w: 1.6, railing: true }, roof: ['vent'], wear: { soot: 0.08 },
    },
  },
  {
    style: 'charcoal', setback: 1.2, lot: lot('3017820051', 4, 7.5, 24.4, 13.2, 'C1', 2022),
    rec: {
      bbl: '3017820051', note: 'new build in charcoal glazed brick; open data still has the older 7.6 m roof height', bays: 2, baseH: 0.15, storeyH: [3.2, 3.0, 3.0, 3.0],
      wall: { mat: 'paintedBrick', colour: '#34373d' }, windows: { w: 2.1, h: 2.0, lintel: 'stone', sill: true },
      windowsByFloor: { 0: { skip: [1] }, 1: { skip: [1] }, 2: { skip: [1] }, 3: { skip: [1] } },
      cornice: { type: 'none' }, parapet: 0.6, door: { bay: 0, w: 1.3, h: 2.5, colour: '#121214' }, roof: ['bulkhead'], wear: { soot: 0 },
    },
  },
  {
    style: 'peachfront', setback: 0, lot: lot('3017820050', 2, 6.2, 13.7, 7.6, 'C0', 2000),
    rec: {
      bbl: '3017820050', note: 'stands forward to the pavement line; the porch is drawn by koscEastBuild', floors: 2, bays: 2, baseH: 0.2, storeyH: 3.1,
      wall: { mat: 'paintedBrick', colour: '#d19c80' }, windows: { w: 1.2, h: 1.4, lintel: 'none' }, windowsByFloor: { 0: { skip: [0, 1] } },
      cornice: { type: 'none' }, parapet: 0.35, door: { bay: 0, w: 1.0, h: 2.3, colour: '#5b4a42' }, roof: ['dish', 'dish'], wear: { soot: 0.45 },
    },
  },
  peach('3017820049', 2000, 'B1'),
  peach('3017820048', 2000, 'C0'),
  peach('3017820047', 2000, 'C0'),
  {
    style: 'oldclap', setback: 3.0, lot: lot('3017820046', 2, 7.6, 10.7, 8.7, 'B2', 1899),
    rec: {
      bbl: '3017820046', bays: 3, baseH: 0.6, storeyH: 3.1, wall: { mat: 'paintedBrick', colour: '#b8c4b2' },
      windows: { w: 0.7, h: 1.85, lintel: 'none', sill: true }, windowsByFloor: { 0: { skip: [2] } }, cornice: { type: 'plain', h: 0.25, proud: 0.25, colour: '#98a392' },
      door: { bay: 2, w: 1.0, h: 2.3, colour: '#56493d' }, stoop: { steps: 3, w: 1.4, railing: true }, roof: ['chimney'], wear: { soot: 0.2 },
    },
  },
];

/** five red brick houses of one design; the last is the corner, with a plain flank on Marcus Garvey */
export const FIVE_GUTTERS: readonly EastLot[] = [
  red('3017820144', 13.7, 'redfive', 'baywindow'),
  red('3017820143', 13.7, 'redblack'),
  red('3017820142', 13.7, 'redfive'),
  red('3017820141', 13.7, 'redfive', 'slats'),
  red('3017820040', 13.7, 'redfive'),
];

/** the red brick stoop row east of the north-east corner (left to right: the corner lot itself is drawn by hand) */
export const STOOP_ROW: readonly EastLot[] = (['3016010067', '3016010066', '3016010065', '3016010064'] as const).map((bbl, i): EastLot => ({
  style: 'stooprow', setback: 2.5, lot: lot(bbl, 2, 5.9, 13.7, 9.8, 'C0', 1899),
  rec: {
    bbl, bays: 2, baseH: 1.33, storeyH: 3.3, wall: { mat: 'brick', colour: ['#8d3d30', '#9a4632', '#83372c', '#944232'][i] },
    windows: { w: 1.05, h: 1.9, lintel: 'stone' }, cornice: { type: 'bracketed', h: 0.6, proud: 0.4, colour: '#3b2c26' },
    door: { bay: 1, colour: '#3a2620' }, stoop: { steps: 7, w: 1.5, railing: true }, wear: { soot: 0.25 },
  },
}));

export const CORNER_NE_BBL = '3016010068';
export const CORNER_SE_BBL = '3016050001';
export const CORNER_SW_BBLS = ['3017870036', '3017870037', '3017870038'] as const;

const PLUTO: SourceNote = { what: 'MapPLUTO tax lot facts (frontage, depth, class, floors, year)', url: 'https://data.cityofnewyork.us/resource/64uk-42ks.json', licence: 'NYC Open Data terms of use' };
const ROOFS: SourceNote = { what: 'Building Footprints (roof height, year)', url: 'https://data.cityofnewyork.us/resource/5zhs-2jue.json', licence: 'NYC Open Data terms of use' };
const SRC = [PLUTO, ROOFS];

/**
 * Site rows (joined to the landmarks table behind FACADE_KIT_ON). Kind 'facade', `look.east` names the part koscEastBuild draws.
 * The residence ends at x = 139.39; Marcus Garvey's building lines are x = 231 (west) and about x = 251.8 (east).
 */
export const KOSC_EAST_SITES: readonly LandmarkRow[] = [
  {
    id: 'tartwell-arcade', name: 'Tartwell Arcade', kind: 'facade', district: 'Tartwell Arcade',
    blurb: 'A dark brick trading house with pointed arches, twisted columns and a parapet of little diamonds. Pink fronts on Kosciuszko.',
    lots: [CORNER_SE_BBL], site: { ax: 252, az: 9.2, fx: 1, fz: 0, nx: 0, nz: 1, w: 37.6, d: 30.5, block: 421 },
    look: { east: 'gothic', trim: '#d8c6a8' }, sources: SRC,
  },
  {
    id: 'saltbox-stoops', name: 'Saltbox Stoops', kind: 'facade', district: 'Saltbox Stoops',
    blurb: 'A white pair with red doors, a clapboard house, a new charcoal block and a run of peach brick behind iron gates.',
    lots: SALTBOX.map((l) => l.rec.bbl), site: { ax: 199.39, az: -8.9, fx: -1, fz: 0, nx: 0, nz: -1, w: 60, d: 30.5, block: 405 },
    look: { east: 'saltbox', trim: '#c2ab86' }, sources: SRC,
  },
  {
    id: 'five-gutters', name: 'Five Gutters Row', kind: 'facade', district: 'Five Gutters Row',
    blurb: 'Five red brick houses of one design: a steel stair, a white garage door, a tall iron fence.',
    lots: FIVE_GUTTERS.map((l) => l.rec.bbl), site: { ax: 231, az: -8.9, fx: -1, fz: 0, nx: 0, nz: -1, w: 31.6, d: 30.5, block: 405 },
    look: { east: 'five' }, sources: SRC,
  },
  {
    id: 'stoop-assembly', name: 'The Stoop Assembly', kind: 'facade', district: 'The Stoop Assembly',
    blurb: 'An orange-red corner under a heavy black cornice, a community group behind roller grilles, and four stoops beside it.',
    lots: [CORNER_NE_BBL, ...STOOP_ROW.map((l) => l.rec.bbl)], site: { ax: 282.1, az: -8.9, fx: -1, fz: 0, nx: 0, nz: -1, w: 30.6, d: 25, block: 397 },
    look: { east: 'assembly' }, sources: SRC,
  },
  {
    id: 'pepperpot-corner', name: 'Auntie Pepperpot Corner', kind: 'facade', district: 'Auntie Pepperpot Corner',
    blurb: 'Four floors of dark red brick, a black street floor, a tall kitchen duct and a takeout under a blue and white awning.',
    lots: [...CORNER_SW_BBLS], site: { ax: 231, az: 9.2, fx: 0, fz: 1, nx: -1, nz: 0, w: 30.5, d: 25.3, block: 420 },
    look: { east: 'takeout', trim: '#b9a98c' }, sources: SRC,
  },
];
