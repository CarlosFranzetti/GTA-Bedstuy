/**
 * THROOP1: Throop Avenue between DeKalb and Pulaski as it is today, both sides, and the corner north of Pulaski.
 * Written from docs/swarm/tasks/THROOP1.md (words) and the city's open lot data (sizes). Nothing is measured from a picture.
 * Fronts are in metres (front.ts): `a` from the viewer's left. All wording on signs is invented; no house numbers.
 */
import type { LandmarkRow, SourceNote } from '../types';
import type { FacadeRunEntry } from './build';
import type { Fitting, FrontSpec, Opening } from './front';

const W = (a: number, y: number, w: number, h: number, o: Partial<Opening> = {}): Opening => ({ a, y, w, h, ...o });

// ---------------------------------------------------------------------------------------------- the buff houses (one family)
const BUFF = '#cdb287', STONE = '#cbbd9f', DARK_BUFF = '#8d6a42', LEAF = '#bfae8b', WATER = '#6e2b25';
const PIERS = [0.2, 2.26, 4.35, 6.44, 8.5];

/** upper floors shared by the pair and the corner house: flat heads with big keystones, then round arches under rough stone */
function buffUpper(w: number, y2: number, y3: number, top: number, ac: readonly number[]): { openings: Opening[]; strips: FrontSpec['strips']; piers: FrontSpec['piers']; spandrel: FrontSpec['spandrel']; big: number[] } {
  const s = w / 8.7, big = PIERS.map((p) => p * s), bays = [0, 1, 2, 3].map((i) => (big[i] + big[i + 1]) / 2);
  return {
    big,
    openings: [...bays.map((a, i) => W(a, y2, 1.0, 1.9, { head: 'arch', ac: ac.includes(i) })), ...bays.map((a, i) => W(a, y3, 0.96, 2.0, { head: 'arch', round: true, ac: ac.includes(4 + i) }))],
    strips: [
      { y0: y2 + 1.9, y1: y2 + 2.18, out: 0.05, colour: STONE },
      { y0: y3 - 0.62, y1: y3 - 0.34, out: 0.13, colour: BUFF, kind: 'teeth', pitch: 0.2 }, { y0: y3 - 0.86, y1: y3 - 0.7, out: 0.1, colour: STONE, kind: 'beads', pitch: 0.16 },
      { y0: y2 - 0.62, y1: y2 - 0.34, out: 0.13, colour: BUFF, kind: 'teeth', pitch: 0.2 }, { y0: y2 - 0.86, y1: y2 - 0.7, out: 0.1, colour: STONE, kind: 'beads', pitch: 0.16 },
    ],
    piers: big.flatMap((p) => { const c = Math.max(0.19, Math.min(w - 0.19, p)); return [{ a: c, w: 0.38, y0: y2 - 0.32, y1: y3 - 0.88, out: 0.1 }, { a: c, w: 0.38, y0: y3 - 0.32, y1: top, out: 0.1 }]; }),
    spandrel: [{ a: w / 2, y: y3 + 1.35, w, h: top - y3 - 1.35, colour: DARK_BUFF }],
  };
}

const HOUSE_H = { baseH: 1.16, storeyH: [3.45, 3.3, 3.3], parapet: 1.0 }; // wall top 12.21 m; the records say 12.6 to 12.9 to the roof edge
/** one apartment house on a raised base: stoop, a run of arched windows round an arched door, the shared upper floors, a rich cornice */
export function buffHouse(w: number, o: { cornice: string; escape?: string; ac: readonly number[]; stoop?: string; walk?: Fitting[]; bars?: 'belly' | 'flat' }): FrontSpec {
  const top = 11.12, u = buffUpper(w, 5.35, 8.62, top, o.ac), m = w / 2, p = w / 5.1, st = [m - 2 * p, m - p, m + p, m + 2 * p];
  return {
    stone: STONE, base: { h: 0.95, colour: '#a98a5f' },
    openings: [...u.openings, ...st.map((a, i) => W(a, 2.0, 1.12, 1.78, { round: true, head: 'hood', bars: i % 2 ? o.bars ?? 'belly' : 'flat' })), W(m, 1.16, 1.26, 2.72, { round: true, head: 'hood', fill: 'door', colour: '#3b241a' }), ...st.map((a) => W(a, 0.3, 0.8, 0.46, { fill: 'dark', bars: 'flat' }))],
    strips: [...u.strips!, { y0: 0.95, y1: 1.16, out: 0.09, colour: WATER, a1: m - 1 }, { y0: 0.95, y1: 1.16, out: 0.09, colour: WATER, a0: m + 1 }],
    piers: u.piers, spandrel: u.spandrel,
    cornice: { y: top, h: 1.09, out: 0.78, colour: o.cornice, big: [0.22, ...u.big.slice(1, 4), w - 0.22], small: 0.42, garland: true },
    escapes: o.escape ? [{ a0: u.big[1] + 0.12, a1: u.big[3] - 0.12, ys: [5.08, 8.36], colour: o.escape, basket: true }] : [],
    stoop: { a: m, w: 1.9, steps: 7, rise: 1.16 / 7, colour: '#7c4a3c', rail: '#1c1c1e' },
    fittings: [
      ...st.map((a): Fitting => ({ kind: 'panel', a, y: 1.32, w: 1.2, h: 0.46, colour: LEAF })),
      { kind: 'globe', a: m - 0.86, y: 2.62 }, { kind: 'globe', a: m + 0.86, y: 2.62 }, { kind: 'bell', a: m + p / 2 + 0.02, y: 4.3 }, ...(o.walk ?? []),
    ],
  };
}

// ---------------------------------------------------------------------------------------------- the 2005 red brick blocks
const CREAM = '#d8c79f', IRON = '#1d1e20';
/** 3 storeys, nothing in line: small odd windows, louvres in the cream courses, stepped diamonds, curved red awnings, rail on piers */
export function redBlock(w: number, o: { flip?: boolean; meters?: boolean; big: number; flank?: FrontSpec['flank'] }): FrontSpec {
  const k = w / 18.4, at = (a: number): number => (o.flip ? w - a * k : a * k);
  const L = (a: number, y: number): Opening => W(at(a), y, 0.72, 0.34, { fill: 'louvre', sill: false });
  const doors = [4.3, 14.6];
  return {
    stone: CREAM,
    openings: [
      W(at(1.6), 1.35, 0.8, 0.95, { bars: 'flat' }), W(at(o.big), 0.95, 2.3, 1.5, { bars: 'flat', fill: 'glass' }), W(at(12.1), 1.5, 0.7, 0.75, { bars: 'flat' }), W(at(17), 1.2, 0.9, 1.2, { bars: 'flat' }),
      ...doors.map((a) => W(at(a), 0.12, 1.08, 2.16, { fill: 'door', colour: '#3a2a23' })),
      L(2.9, 2.74), L(6.6, 2.74), L(11, 2.74), L(16.4, 2.74), L(3.3, 5.68), L(10.4, 5.68), L(14.9, 5.68),
      W(at(1.7), 3.85, 1.2, 1.4), W(at(4.6), 4.2, 0.7, 0.9), W(at(8.1), 3.85, 1.5, 1.4, { ac: true }), W(at(13.2), 3.85, 1.2, 1.4), W(at(16.7), 4.1, 0.9, 1.1),
      W(at(2), 6.75, 1.2, 1.35), W(at(5.9), 7.1, 0.7, 0.9), W(at(9.3), 6.75, 1.5, 1.35), W(at(13.6), 6.75, 1.2, 1.35, { ac: true }), W(at(16.6), 7.05, 0.7, 0.95),
    ],
    strips: [{ y0: 2.76, y1: 3.06, colour: CREAM, kind: 'soldier', pitch: 0.12 }, { y0: 5.7, y1: 6.0, colour: CREAM, kind: 'soldier', pitch: 0.12 }],
    diamonds: [[6.35, 4.55], [10.8, 4.55], [15, 4.55], [4.05, 7.4], [7.5, 7.4], [11.5, 7.4], [15.2, 7.4]].map(([a, y]) => ({ a: at(a), y, r: 0.5, colour: CREAM })),
    rail: { h: 0.86, style: 'circles', colour: IRON, piers: [0.3, w * 0.27, w * 0.5, w * 0.74, w - 0.3] },
    fittings: [
      ...doors.map((a): Fitting => ({ kind: 'curvedAwning', a: at(a), y: 2.36, w: 1.9, h: 0.72, colour: '#a3231f', colour2: '#eeeae0' })),
      ...(o.meters ? [{ kind: 'meters', a: at(6.3) } as Fitting] : []),
      { kind: 'vent', a: at(10.9), y: 0.4, w: 0.5, h: 0.4, colour: '#8c8f90' }, { kind: 'dirt', a: at(o.big), y: 0.72, w: 2.1, h: 0.2, colour: '#7d3d2d' },
      { kind: 'grate', a: at(9.4), w: 2.2, h: 1.0 }, { kind: 'bin', a: at(2.4), colour: '#2f5e9e' }, { kind: 'bin', a: at(3.05), colour: '#4b4d4c' }, { kind: 'tag', a: at(16.4), y: 0.5, w: 1.1, h: 0.45 },
    ],
    flank: o.flank,
  };
}
const STUCCO = '#d0c6b0';
const END = (d: number): Opening[] => [W(d * 0.3, 1.3, 0.8, 1.1), W(d * 0.72, 3.85, 1.2, 1.4), W(d * 0.3, 4.1, 0.7, 1.0), W(d * 0.68, 6.75, 1.2, 1.35), W(d * 0.28, 7, 0.7, 1.0)];
const RED = { mat: 'brick', colour: '#9a4a35' } as const, RED_H = { storeyH: [3.0, 2.95, 2.75], parapet: 0.35, depth: 6.1 };

// ---------------------------------------------------------------------------------------------- the runs
const SLATE = '#5e6d7b', WHITE = '#e9e8e4', OFF = '#e2dfd6';

export const THROOP_RUNS: Record<string, readonly FacadeRunEntry[]> = {
  /** west side, from DeKalb to Pulaski (the viewer faces west: left is DeKalb) */
  'throop-west': [
    { lot: { bbl: '3017760046', fl: 3, lf: 7, bd: 27.4, rf: 11, cls: 'C3', yr: 1931 },
      rec: { bbl: '3017760046', note: 'corner house on its long side; the takeout on DeKalb is the DeKalb site', width: 21, depth: 6.72, baseH: 0, storeyH: [4.55, 3.15, 3.0], parapet: 0.75, wall: { mat: 'paintedBrick', colour: SLATE }, roof: ['vent', 'vent'], 
        front: {
          stone: WHITE, base: { h: 4.25, colour: '#e3e1db' },
          openings: [
            W(1.3, 0.75, 1.5, 2.2, { fill: 'glass', sill: false }), /* the player's HOME door and canopy stand at 2.1 to 5.3 */ W(6.6, 0.02, 1.35, 3.1, { fill: 'dark', colour: '#15171a' }), W(9.35, 0.05, 1.05, 2.45, { fill: 'glass', sill: false }), W(17.4, 0.05, 1.0, 2.2, { fill: 'door', colour: '#9b9b95' }),
            ...[1.45, 3.15, 5.5, 7.7, 11.8, 13.4, 16, 17.8, 19.7].map((a, i) => W(a, 5.35, 0.95, 1.9, { head: 'flat', ac: i === 2 || i === 6 })),
            ...[1.45, 3.15, 5.5, 7.7, 11.8, 13.4, 16, 17.8, 19.7].map((a, i) => W(a, 8.4, 0.95, 1.8, { head: 'flat', ac: i === 5 })), W(9.55, 6.95, 0.9, 1.7, { head: 'flat' }),
          ],
          strips: [{ y0: 4.25, y1: 4.42, out: 0.06, colour: '#cfcdc6' }, { y0: 10.72, y1: 11.3, out: 0.1, colour: '#756a60' }],
          quoins: [{ end: 'left', y0: 4.45, y1: 10.7, colour: SLATE }],
          rail: { h: 1.05, style: 'deck', colour: '#b9bfc1' },
          boards: [{ text: 'THE BARELY HEARTY GRILL', a: 1.1, y: 3.45, w: 1.9, bg: '#141517', fg: '#e9e0c6' }],
          fittings: [
            { kind: 'box', a: 8.1, y: 1.3, w: 0.42, h: 0.55, colour: '#8d9192' }, { kind: 'pipe', a: 10.6, h: 10.6, colour: '#4a545d' }, { kind: 'vent', a: 12.2, y: 2.6, w: 0.6, h: 0.4, colour: '#8c8f90' },
            { kind: 'cellar', a: 11.9, w: 1.5 }, { kind: 'skip', a: 13.6, w: 1.9, colour: '#1b1d1f' }, { kind: 'skip', a: 15.7, w: 1.7, colour: '#1b1d1f' }, { kind: 'basket', a: 0.7, off: 2.6 }, { kind: 'dirt', a: 14.6, y: 0, w: 5, h: 0.5, colour: '#bdb9ae' }, { kind: 'tag', a: 19, y: 0.9, w: 1.4, h: 0.6 },
          ],
          flank: {
            left: { // the two upper floors over the takeout on DeKalb
              openings: [1.25, 3.35, 5.45].flatMap((a, i) => [W(a, 5.35, 0.95, 1.9, { head: 'flat' }), W(a, 8.4, 0.95, 1.8, { head: 'flat', ac: i === 1 })]),
              strips: [{ y0: 4.72, y1: 4.86, out: 0.06, colour: '#cfcdc6' }, { y0: 10.72, y1: 11.3, out: 0.1, colour: '#756a60' }], quoins: [{ end: 'right', y0: 4.95, y1: 10.7, colour: SLATE }], rail: { h: 1.05, style: 'deck', colour: '#b9bfc1' },
            },
            right: { colour: '#77745c', streaks: 9 },
          },
        } } },
    { lot: { bbl: '3017760046', fl: 1, lf: 7.4, bd: 9, yr: 1931 },
      rec: { bbl: '3017760046', note: 'the low front at its north end, a fenced terrace on the roof', width: 7.4, depth: 9, baseH: 0, storeyH: [3.75], parapet: 0.25, wall: { mat: 'paintedBrick', colour: '#5a5450' },
        front: {
          openings: [W(3.7, 0.05, 0.9, 2.2, { fill: 'door', colour: '#26292c' })], stone: '#8d8a84',
          strips: [{ y0: 3.84, y1: 4.0, out: 0.1, colour: '#3a3836' }],
          boards: [{ text: 'STILL HERE, SOMEHOW', a: 3.7, y: 2.98, w: 3.2, bg: '#26343a', fg: '#e8dcc0' }],
          fittings: [{ kind: 'grille', a: 1.65, w: 2.8, h: 2.55, colour: '#3d4042' }, { kind: 'grille', a: 5.75, w: 2.8, h: 2.55, colour: '#3d4042' }, { kind: 'fence', a: 3.7, y: 4, w: 7.1, h: 1.7, colour: '#6d7274' }, { kind: 'bin', a: 3.0, colour: '#3f4243' }],
        } } },
    { lot: { bbl: '3017760044', fl: 3, lf: 8.4, bd: 21.3, rf: 12.6, cls: 'C2', yr: 1931 },
      rec: { bbl: '3017760044', width: 8.7, depth: 13.3, ...HOUSE_H, wall: { mat: 'paintedBrick', colour: BUFF }, roof: ['chimney', 'vent'],
        front: { ...buffHouse(8.7, { cornice: '#1f7f7c', escape: '#2a8784', ac: [0, 3, 5], walk: [{ kind: 'bin', a: 1.1, colour: '#4b4d4c' }, { kind: 'bin', a: 1.8, colour: '#2f5e9e' }] }), flank: { left: { colour: '#9c8a6c', streaks: 14 } } } } },
    { lot: { bbl: '3017760043', fl: 3, lf: 8.4, bd: 21.3, rf: 12.9, cls: 'C2', yr: 1931 },
      rec: { bbl: '3017760043', width: 8.7, depth: 13.3, ...HOUSE_H, wall: { mat: 'paintedBrick', colour: BUFF }, roof: ['vent', 'chimney'],
        front: buffHouse(8.7, { cornice: '#7a1d1e', ac: [1, 2, 4, 7], bars: 'flat', walk: [{ kind: 'bin', a: 7.4, colour: '#4b4d4c' }] }) } },
    { lot: { bbl: '3017767503', fl: 4, lf: 25.9, bd: 10.1, cls: 'R2', yr: 2017 },
      rec: { bbl: '3017767503', width: 17, depth: 13.4, baseH: 0, storeyH: [3.7, 3.1, 3.1, 3.1], parapet: 0.6, wall: { mat: 'stucco', colour: OFF }, roof: ['bulkhead', 'vent', 'vent'],
        front: {
          stone: OFF, streaks: 16, base: { h: 3.4, colour: '#6b5044' },
          openings: [
            ...[4.55, 7.65, 10.75].flatMap((y, f) => [1.5, 4, 6.3, 9.1, 11.4, 14.1, 15.8].map((a, i) => W(a + (f === 1 ? 0.12 : 0), y, i === 3 ? 0.95 : 0.72, 2.05, { fill: (i + f) % 3 === 0 ? 'glass' : 'black', sill: false }))),
            W(8.4, 0.05, 1.1, 2.5, { fill: 'glass', sill: false }), W(3.2, 0.9, 2.2, 1.9, { fill: 'glass', sill: false }), W(12.6, 0.9, 2.6, 1.9, { fill: 'glass', sill: false }),
          ],
          strips: [{ y0: 3.4, y1: 3.46, out: 0.03, colour: '#2a2b2c' }, ...[4.15, 5.7, 7.25, 8.8, 10.35, 11.9].map((y) => ({ y0: y, y1: y + 0.022, out: 0.02, colour: '#bdb8ac' })), { y0: 13.48, y1: 13.6, out: 0.08, colour: '#232426' }],
          fittings: [{ kind: 'planter', a: 3.2, w: 2.6, colour: '#3a3c3d' }, { kind: 'planter', a: 12.6, w: 3, colour: '#3a3c3d' }],
          flank: { right: {
            base: { h: 3.4, colour: '#6b5044' },
            openings: [2.4, 6.7, 11].flatMap((a) => [W(a, 0.9, 2, 1.9, { fill: 'glass' }), ...[3.75, 6.85, 9.95].map((y, f) => W(a, y, 1.7, 2.3, { fill: (f + Math.round(a)) % 3 === 0 ? 'glass' : 'black', sill: false }))]),
            fittings: [2.4, 6.7, 11].flatMap((a): Fitting[] => [{ kind: 'planter', a, w: 2.4, colour: '#3a3c3d' }, ...[3.75, 6.85, 9.95].map((y): Fitting => ({ kind: 'balcony', a, y, w: 2.1 }))]),
          } },
        } } },
  ],
  /** east side, from Pulaski to DeKalb (the viewer faces east: left is Pulaski): three blocks, two gated gaps */
  'throop-east': [
    { lot: { bbl: '3017770001', fl: 3, lf: 10.7, bd: 15.8, rf: 9.1, cls: 'C0', yr: 2005 },
      rec: { bbl: '3017770001', width: 18.4, ...RED_H, wall: RED, gap: { side: 'right', w: 3, gate: 'boards' }, front: redBlock(18.4, { big: 8.6, meters: true, flank: { left: { openings: END(6.1) }, right: { colour: STUCCO, streaks: 8 } } }) } },
    { lot: { bbl: '3017770072', fl: 3, lf: 10.7, bd: 19.8, rf: 9.1, cls: 'C0', yr: 2005 },
      rec: { bbl: '3017770072', width: 19.8, ...RED_H, wall: RED, gap: { side: 'right', w: 2.7, gate: 'sheet' }, front: redBlock(19.8, { big: 8.9, flip: true, flank: { left: { colour: STUCCO, streaks: 8 }, right: { colour: STUCCO, streaks: 8 } } }) } },
    { lot: { bbl: '3017770070', fl: 3, lf: 7.6, bd: 19.8, rf: 9.4, cls: 'C0', yr: 2005 },
      rec: { bbl: '3017770070', width: 18.9, ...RED_H, wall: RED, front: redBlock(18.9, { big: 8.4, meters: true, flank: { left: { colour: STUCCO, streaks: 8 }, right: { openings: END(6.1) } } }) } },
  ],
  /** the two older houses whose lots stand behind the east side: one on DeKalb, one on Pulaski. No picture: from the records alone. */
  'throop-back-dekalb': [
    { lot: { bbl: '3017770069', fl: 5, lf: 6.7, bd: 19.8, rf: 11, cls: 'C1', yr: 1931 },
      rec: { bbl: '3017770069', note: 'no picture; the record says 5 floors but the roof is at 11 m, so 4 are built', floors: 4, width: 10.6, depth: 17, storeyH: [3.2, 2.7, 2.6, 2.6], bays: 5, wall: { mat: 'brick', colour: '#94594a' }, windows: { h: 1.6 }, cornice: { type: 'bracketed', colour: '#3d2c25' }, fireEscape: { fromBay: 1, toBay: 2 }, door: { bay: 4 }, side: { left: 'blank' }, gap: { side: 'left', w: 4.4, gate: 'boards' } } },
  ],
  'throop-back-pulaski': [
    { lot: { bbl: '3017770003', fl: 4, lf: 9.1, bd: 26.5, rf: 15.5, cls: 'C1', yr: 1931 },
      rec: { bbl: '3017770003', note: 'no picture', width: 9.1, depth: 17, storeyH: [3.6, 3.5, 3.5, 3.5], bays: 4, wall: { mat: 'brick', colour: '#8c5546' }, windows: { lintel: 'stone' }, cornice: { type: 'bracketed', colour: '#33413a' }, fireEscape: { fromBay: 1, toBay: 2 }, door: { bay: 0 }, stoop: { steps: 4, railing: true }, baseH: 0.7, side: { right: 'blank' }, gap: { side: 'right', w: 2.9, gate: 'boards' } } },
  ],
};

// ---------------------------------------------------------------------------------------------- north of Pulaski, east corner
const grill = ((): FrontSpec => {
  const w = 7.4, top = 10.9, u = buffUpper(w, 5.2, 8.4, top, [2, 5]);
  return {
    stone: STONE, base: { h: 3.95, colour: '#1a1b1d' },
    openings: [...u.openings, W(1.35, 0.55, 2.0, 2.45, { fill: 'glass', sill: false }), W(3.0, 0.05, 1.05, 2.95, { fill: 'glass', sill: false }), W(5.35, 0.55, 3.4, 2.45, { fill: 'glass', sill: false })],
    strips: [...u.strips!, { y0: 0.45, y1: 0.55, out: 0.05, colour: '#b5692a', a1: 2.4 }, { y0: 0.45, y1: 0.55, out: 0.05, colour: '#b5692a', a0: 3.6 }, { y0: 3.02, y1: 3.1, out: 0.12, colour: '#e07a1c' }],
    piers: u.piers, spandrel: u.spandrel,
    cornice: { y: top, h: 1.05, out: 0.75, colour: '#1f4634', big: [0.22, ...u.big.slice(1, 4), w - 0.22], small: 0.42, garland: true },
    boards: [{ text: 'PICKLE ME LATER DELI', a: 3.7, y: 3.14, w: 3.1, bg: '#121314', fg: '#f3f1ea' }],
    fittings: [{ kind: 'goose', a: 1.2, y: 3.95 }, { kind: 'goose', a: 3.7, y: 3.95 }, { kind: 'goose', a: 6.2, y: 3.95 }, { kind: 'cellar', a: 5.6, w: 1.5 }, { kind: 'basket', a: 6.9, off: 2.4 }],
    flank: { right: {
      base: { h: 3.95, colour: '#1a1b1d' },
      openings: [W(12.2, 0.7, 3.4, 2.3, { fill: 'glass' }), ...[2, 5.2, 9, 12.6].flatMap((a) => [W(a, 5.2, 0.95, 1.9, { head: 'flat' }), W(a, 8.4, 0.95, 1.9, { head: 'flat' })])],
      fittings: [{ kind: 'duct', a: 7.1, y: 2.9, w: 0.6, h: 9.6, colour: '#6e5342' }, { kind: 'box', a: 4, y: 2.5, w: 0.9, h: 0.6, colour: '#b9b8b0', off: 0.4 }, { kind: 'box', a: 5.4, y: 2.5, w: 0.9, h: 0.6, colour: '#b9b8b0', off: 0.4 }, { kind: 'tag', a: 2.4, y: 0.8, w: 2.6, h: 1.1 }, { kind: 'tag', a: 8.7, y: 0.8, w: 1.5, h: 0.8 }],
    } },
  };
})();
THROOP_RUNS['throop-north'] = [
  ...([['3017730003', 7.3, '#4a2a24', [0, 6]], ['3017730002', 7.25, '#274a3a', [1, 5]], ['3017730002', 7.25, '#5f2321', [3, 4]]] as const).map(([bbl, w, cornice, ac]): FacadeRunEntry => ({
    lot: { bbl, fl: 3, lf: 8, bd: 19.8, rf: 12.3, cls: 'C2', yr: 1931 },
    rec: { bbl, note: 'the same buff family; no close picture', width: w, depth: 14.9, ...HOUSE_H, wall: { mat: 'paintedBrick', colour: BUFF }, front: buffHouse(w, { cornice, ac, bars: 'flat' }) },
  })),
  { lot: { bbl: '3017730001', fl: 3, lf: 6.1, bd: 19.8, rf: 12.6, cls: 'S5', yr: 1931 },
    rec: { bbl: '3017730001', width: 7.4, depth: 14.9, baseH: 0, storeyH: [4.4, 3.2, 3.3], parapet: 1.05, wall: { mat: 'paintedBrick', colour: BUFF }, roof: ['vent'], front: grill } },
];

// ---------------------------------------------------------------------------------------------- the sites (world metres, from the placed lots)
const PLUTO: SourceNote = { what: 'MapPLUTO tax lot facts (frontage, depth, class, floors, year)', url: 'https://data.cityofnewyork.us/resource/64uk-42ks.json', licence: 'NYC Open Data terms of use' };
const ROOFS: SourceNote = { what: 'Building Footprints (roof height, year)', url: 'https://data.cityofnewyork.us/resource/5zhs-2jue.json', licence: 'NYC Open Data terms of use' };
const row = (id: string, name: string, blurb: string, lots: string[], site: LandmarkRow['site']): LandmarkRow => ({ id, name, kind: 'facade', district: name, blurb, lots, site, look: { run: id }, sources: [PLUTO, ROOFS] });

export const THROOP_SITES: readonly LandmarkRow[] = [
  row('throop-west', 'Slate Corner Row', 'A slate-blue corner house, a low shuttered front, a matching buff pair and a plain white newcomer.', ['3017760044', '3017760043', '3017767503'], { ax: -10.66, az: -155.9, fx: 0, fz: 1, nx: -1, nz: 0, w: 62.8, d: 13.75, block: 380 }),
  row('throop-east', 'Harlequin Row', 'Three red brick blocks with nothing in line and a gate in every gap.', ['3017770070', '3017770072', '3017770001'], { ax: 10.8, az: -93.1, fx: 0, fz: -1, nx: 1, nz: 0, w: 62.8, d: 6.45, block: 381 }),
  row('throop-back-dekalb', 'Behind Three Blocks', 'An older walk-up beside the red brick.', ['3017770069'], { ax: 32.1, az: -93.1, fx: -1, fz: 0, nx: 0, nz: -1, w: 15, d: 18, block: 381 }),
  row('throop-back-pulaski', 'Back Stoop House', 'An older walk-up beside the red brick.', ['3017770003'], { ax: 17.3, az: -155.9, fx: 1, fz: 0, nx: 0, nz: 1, w: 12, d: 18, block: 381 }),
  row('throop-north', 'Buff Corner Houses', 'Buff brick, rough stone arches and a late-night counter on the corner.', ['3017730001', '3017730002', '3017730003'], { ax: 10.9, az: -173.7, fx: 0, fz: -1, nx: 1, nz: 0, w: 29.2, d: 15.25, block: 365 }),
];
