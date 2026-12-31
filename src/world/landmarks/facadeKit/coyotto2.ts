/**
 * COYOTTO2: two buildings from the owner's own night photos, built from the words in MEMORY.md (29 Dec) and city lot data; nothing
 * measured or sampled from a picture. All names invented (docs/swarm/tasks/COYOTTO2.md).
 *   coyotto2-bar       Throop east side at Van Buren (lot 3017920001): an older tan brick building, its ground floor painted dark
 *                      chocolate with raised brick bands, a long blank wall to the corner, a fire escape. The awning, door, bulbs and
 *                      street things are game/npc/crowd/coyottoFront.ts. `VITE_COYOTTO2=0` leaves the generated warehouse.
 *   coyotto2-plumbing  Throop west side at Van Buren (lot 3017910049), across the street: three floors of red-brown brick, dark
 *                      cornice, a white banner, two painted shutters. `VITE_PLUMBING=0` leaves the generated house.
 */
import type { LandmarkRow, SourceNote } from '../types';
import type { FacadeRunEntry } from './build';
import type { Fitting, FrontSpec, Opening, Strip } from './front';
import { PLUMB_NAME } from './coyotto2Art';

const W = (a: number, y: number, w: number, h: number, o: Partial<Opening> = {}): Opening => ({ a, y, w, h, ...o });
export const COYOTTO2_BAR_ON: boolean = import.meta.env.VITE_COYOTTO2 !== '0';
export const PLUMBING_ON: boolean = import.meta.env.VITE_PLUMBING !== '0';
export { PLUMB_NAME };

// ---------------------------------------------------------------------------------------------- Coyotto's house
const CHOC = '#3b251d', BAND = '#5c3b2d', TAN = '#b48e66';
const bands = (): Strip[] => [0.34, 0.84, 1.34, 1.84, 2.34, 2.84, 3.34, 3.84].map((y) => ({ y0: y, y1: y + 0.11, colour: BAND, out: 0.045 }));
const UP = [1.9, 4.7, 7.5, 10.3, 13.1, 15.9, 18.7, 21.3];
/** the middle of the bar's front, metres from the viewer's left (the north end): COYOTTO.z 147 - 132.9 */
const MID = 14.1;
const solid = (a: number, off: number, r: number): Fitting => ({ kind: 'c2', a, off, w: r, colour: 'solid' });

const bar: FrontSpec = {
  quiet: true, frame: '#2a211c', stone: '#9a8a74', base: { h: 4.15, colour: CHOC },
  openings: [5.0, 8.3].flatMap((y) => UP.map((a, i) => W(a, y, 1.05, 1.8, { head: 'flat', ac: i === 1 && y < 6 }))),
  strips: [...bands(), { y0: 4.15, y1: 4.36, colour: '#2a1a14', out: 0.1 }],
  cornice: { y: 10.45, h: 0.7, out: 0.4, colour: '#35231b', small: 0.5 },
  escapes: [{ a0: 12.2, a1: 17.1, ys: [4.75, 8.05], colour: '#1b1c1e' }],
  fittings: [
    { kind: 'c2', a: MID - 2.3, w: 2.25, h: 0.55, off: 0.3, colour: 'solid' }, // the railing and the bike
    solid(MID - 4.3, 3.85, 0.16), solid(MID + 3.3, 3.9, 0.22),
    { kind: 'vent', a: 2.4, y: 0.35, w: 0.6, h: 0.4, colour: '#4a3a32' }, { kind: 'pipe', a: 22.55, h: 10.4, colour: '#2c2420' },
  ],
  flank: {
    // the Van Buren side: the same paint round the corner, a few windows upstairs
    right: { colour: TAN, base: { h: 4.15, colour: CHOC }, strips: bands(), openings: [4, 9, 14, 20, 26, 32, 38].flatMap((a) => [W(a, 5.0, 1.05, 1.8), W(a, 8.3, 1.05, 1.8)]) },
    left: { colour: '#8a6f55' },
  },
};

// ---------------------------------------------------------------------------------------------- the plumbing house
const RED = '#8c4a38', DARK = '#2b1c18', SILL = '#b7a88f';
const rows = (at: readonly number[], h = 1.85): Opening[] => [5.0, 8.15].flatMap((y) => at.map((a) => W(a, y, 1.1, h, { head: 'flat' })));
const vanBuren: FrontSpec = {
  quiet: true, frame: '#201c1a', stone: SILL,
  openings: [...rows([1.8, 4.6, 7.6, 10.6, 13.4]), W(3.2, 1.0, 1.1, 1.5, { bars: 'flat' }), W(8.2, 1.0, 1.1, 1.5, { bars: 'flat' }), W(12.6, 0.02, 1.1, 2.4, { fill: 'door', colour: '#3a2620' })],
  strips: [{ y0: 4.45, y1: 4.62, colour: DARK, out: 0.05 }],
  cornice: { y: 10.4, h: 0.8, out: 0.5, colour: DARK, small: 0.45 },
};
const plumbing: FrontSpec = {
  quiet: true, frame: '#201c1a', stone: SILL,
  openings: [...rows([1.6, 4.35, 7.15, 9.95]), W(0.95, 0.02, 1.1, 2.55, { fill: 'door', colour: '#121113' })],
  strips: [{ y0: 4.45, y1: 4.62, colour: DARK, out: 0.05 }, { y0: 0, y1: 0.35, a0: 1.6, colour: '#5a5450', out: 0.03 }],
  cornice: { y: 10.4, h: 0.8, out: 0.55, colour: DARK, big: [0.25, 4.0, 7.6, 11.35], small: 0.42 },
  fittings: [
    { kind: 'c2', a: 3.85, y: 0.04, w: 3.5, h: 2.6, off: 0.09, colour: 'shutterA' },
    { kind: 'c2', a: 8.95, y: 0.04, w: 3.9, h: 2.6, off: 0.09, colour: 'shutterB' },
    { kind: 'c2', a: 6.05, y: 3.1, w: 10.5, h: 1.3, off: 0.14, colour: 'banner' },
    { kind: 'goose', a: 3.0, y: 4.55 }, { kind: 'goose', a: 9.1, y: 4.55 },
    // at the kerb: a hydrant inside a ring of cones
    { kind: 'c2', a: 8.4, off: 4.0, colour: 'hydrant' },
    { kind: 'c2', a: 7.35, off: 3.75, colour: 'cone' }, { kind: 'c2', a: 9.45, off: 3.9, colour: 'cone' }, { kind: 'c2', a: 8.15, off: 3.25, colour: 'cone' },
  ],
  flank: { left: { front: vanBuren }, right: { colour: '#7a4b3c' }, back: { colour: '#7a4b3c' } },
};

export const COYOTTO2_RUNS: Record<string, readonly FacadeRunEntry[]> = {
  'coyotto2-bar': [{
    lot: { bbl: '3017920001', fl: 3, lf: 22.9, bd: 30.5, rf: 11, cls: 'E9', yr: 1931 },
    rec: { bbl: '3017920001', width: 22.9, depth: 45.5, baseH: 0, storeyH: [4.35, 3.3, 3.2], parapet: 0.3, wall: { mat: 'brick', colour: TAN }, roof: ['vent', 'vent', 'bulkhead'], front: bar },
  }],
  'coyotto2-plumbing': [{
    lot: { bbl: '3017910049', fl: 3, lf: 11.6, bd: 13.7, rf: 11.1, cls: 'S2', yr: 1931 },
    rec: { bbl: '3017910049', width: 11.6, depth: 14.9, baseH: 0, storeyH: [4.5, 3.15, 3.15], parapet: 0.35, wall: { mat: 'brick', colour: RED }, roof: ['chimney', 'vent'], front: plumbing },
  }],
};

const PLUTO: SourceNote = { what: 'MapPLUTO tax lot facts (frontage, depth, class, floors, year)', url: 'https://data.cityofnewyork.us/resource/64uk-42ks.json', licence: 'NYC Open Data terms of use' };
const row = (id: string, name: string, blurb: string, lots: string[], site: LandmarkRow['site']): LandmarkRow => ({ id, name, kind: 'facade', district: name, blurb, lots, site, look: { run: id }, sources: [PLUTO] });

export const COYOTTO2_SITES: readonly LandmarkRow[] = [
  ...(COYOTTO2_BAR_ON ? [row('coyotto2-bar', 'Coyotto Corner', 'Chocolate paint, brick bands, coloured bulbs and a long quiet wall to the corner.', ['3017920001'], { ax: 10.7, az: 155.8, fx: 0, fz: -1, nx: 1, nz: 0, w: 22.9, d: 46, block: 435 })] : []),
  ...(PLUMBING_ON ? [row('coyotto2-plumbing', 'Pretzel Plumbing Supply', 'Red-brown brick over the Pretzel Pipe Shop people\'s other business. The shutters have not been up in a while.', ['3017910049'], { ax: -10.7, az: 144.2, fx: 0, fz: 1, nx: -1, nz: 0, w: 11.6, d: 15.2, block: 434 })] : []),
];
