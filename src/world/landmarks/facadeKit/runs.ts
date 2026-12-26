/**
 * FACADEKIT runs: for each 'facade' site row (sites.ts, `look.run`), its lots from LEFT to RIGHT as seen from the street,
 * each a record (what the picture showed) and the lot's open-data facts (MapPLUTO, Building Footprints; NYC Open Data).
 * How to fill one: docs/swarm/tasks/FACADEKIT.md. Shop wording is invented (rule 4). No picture ever enters the repository.
 */
import type { LandmarkRow, SourceNote } from '../types';
import type { FacadeRunEntry } from './build';

const PLUTO: SourceNote = { what: 'MapPLUTO tax lot facts (frontage, depth, class, floors, year)', url: 'https://data.cityofnewyork.us/resource/64uk-42ks.json', licence: 'NYC Open Data terms of use' };
const ROOFS: SourceNote = { what: 'Building Footprints (roof height, year)', url: 'https://data.cityofnewyork.us/resource/5zhs-2jue.json', licence: 'NYC Open Data terms of use' };

export const FACADE_RUNS: Record<string, readonly FacadeRunEntry[]> = {
  /**
   * PROOF RUN (25 Dec): four ordinary lots, block 381, south side of the street two blocks north of the start. NO PICTURE was read
   * for these: the records are a plausible guess from class and year alone, to prove the line. Replace when the owner sends the block.
   */
  'quillfeather-row': [
    { lot: { bbl: '3017770012', fl: 6, lf: 8.8, bd: 18, rf: 21.3, cls: 'D1', yr: 2017 },
      rec: { bbl: '3017770012', note: 'guess: new elevator building', bays: 4, wall: { mat: 'paintedBrick', colour: '#8d8f90' }, bands: [{ from: 0, to: 0, mat: 'brick', colour: '#4a3b36' }], windows: { w: 1.6, h: 1.9, lintel: 'none', sill: false }, cornice: { type: 'none' }, parapet: 1.0, door: { bay: 1, w: 1.6, h: 2.6, colour: '#2b2d30' }, baseH: 0.15, roof: ['bulkhead', 'vent'], ac: [[2, 0], [4, 3]] } },
    { lot: { bbl: '3017770011', fl: 4, lf: 8.8, bd: 25.9, rf: 14.7, cls: 'C1', yr: 1906 },
      rec: { bbl: '3017770011', note: 'guess: old-law walk-up', bays: 4, wall: { mat: 'brick', colour: '#7a3b30' }, windows: { lintel: 'stone' }, windowsByFloor: { 3: { type: 'arched', lintel: 'hood' } }, cornice: { type: 'bracketed', colour: '#3a2b24' }, fireEscape: { fromBay: 1, toBay: 2 }, door: { bay: 3 }, stoop: { steps: 4, railing: true }, baseH: 0.8, wear: { soot: 0.3, graffiti: 0.4 }, roof: ['chimney'], ac: [[1, 0], [2, 3]] } },
    { lot: { bbl: '3017770010', fl: 3, lf: 8.8, bd: 15.8, rf: 13, cls: 'C0', yr: 2004 },
      rec: { bbl: '3017770010', note: 'guess: 2000s three-family', bays: 3, wall: { mat: 'stucco', colour: '#cdbf9c' }, windows: { w: 1.3, h: 1.5, lintel: 'none' }, cornice: { type: 'plain', h: 0.3 }, door: { bay: 0, colour: '#5a2f24' }, stoop: { steps: 6, railing: true }, baseH: 1.1, roof: ['dish'] } },
    { lot: { bbl: '3017770009', fl: 4, lf: 8.9, bd: 25.9, rf: 14.4, cls: 'M1', yr: 1931 },
      rec: { bbl: '3017770009', note: 'guess: storefront church in a brick walk-up', bays: 3, wall: { mat: 'brick', colour: '#6b4a3c' }, bands: [{ from: 0, to: 0, mat: 'limestone' }], shopfront: { sign: 'SECOND WIND TABERNACLE', signBg: '#efe6cf', signFg: '#5a1f1f', gate: true }, windows: { type: 'segmental', lintel: 'brick' }, cornice: { type: 'corbel' }, fireEscape: { fromBay: 0, toBay: 0 }, wear: { soot: 0.35 } } },
  ],
};

/** the site rows of the runs (joined to the landmarks table): frame from the placed lots (world metres) */
/** The lots entered from the owner's pictures are on the map. Off until the lead has looked at the first run in the game. */
export const FACADE_KIT_ON: boolean = false;

export const FACADE_SITES: readonly LandmarkRow[] = [
  {
    id: 'quillfeather-row', name: 'Quillfeather Row', kind: 'facade', district: 'Quillfeather Row',
    blurb: 'Four houses in a row: a new grey block, an old walk-up, a stucco three-family and a storefront church.',
    lots: ['3017770012', '3017770011', '3017770010', '3017770009'],
    site: { ax: 56.2, az: -155.9, fx: 1, fz: 0, nx: 0, nz: 1, w: 36.7, d: 30.5, block: 381 },
    look: { run: 'quillfeather-row' },
    sources: [PLUTO, ROOFS],
  },
];
