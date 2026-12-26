/**
 * KOSC2: Kosciuszko Street from the big residence east to Marcus Garvey (north side) and the four corners there.
 * Written from docs/swarm/tasks/KOSCEAST.md (words) and the city's open lot data (sizes). Nothing is measured from a picture.
 * Fronts are in metres (front.ts): `a` from the viewer's left, `y` above the pavement. Names on signs are invented (rule 4);
 * no house numbers. Setbacks, colours and the sizes of details are estimates by eye from the words. Plain data: no three.js.
 */
import type { LandmarkRow, SourceNote } from '../types';
import type { FacadeRunEntry, Yard } from './build';
import type { Courses, Fitting, FrontSpec, Opening, Strip } from './front';
import type { FacadeRecord, LotFacts } from './record';

const W = (a: number, y: number, w: number, h: number, o: Partial<Opening> = {}): Opening => ({ a, y, w, h, ...o });
const lot = (bbl: string, fl: number, lf: number, bd: number, rf: number, cls: string, yr: number): LotFacts => ({ bbl, fl, lf, bd, rf, cls, yr });
const BLACK_IRON = '#161718';

/** one lot: its facts, its box and its written front */
function house(l: LotFacts, rec: Omit<FacadeRecord, 'bbl'>, setback = 0, yard?: Yard): FacadeRunEntry {
  return { lot: l, rec: { ...rec, bbl: l.bbl, front: { ...rec.front!, plain: true } }, setback, yard };
}

// ---------------------------------------------------------------------------------------------- the white stucco pair
const TAN = '#b89d76', RED_DOOR = '#8f1f1b';
/** smooth white render scored into blocks, tan heads and sills, a red door up a straight stone stoop, a barred basement window */
function whitePair(w: number, mirror: boolean): FrontSpec {
  const at = (u: number): number => (mirror ? w - u : u), bays = [1.15, w / 2 + 0.05, w - 1.05];
  return {
    stone: TAN, frame: '#40372d', streaks: 6,
    courses: [{ y0: 0.34, y1: 8.0, pitch: 0.4, colour: '#bcbab2', block: 0.95 }],
    openings: [
      ...[2.3, 5.6].flatMap((y, f) => bays.map((a, i) => W(at(a), y, 0.92, 1.95, { head: 'flat', ac: f === 1 && i === (mirror ? 0 : 1) }))),
      W(at(bays[0]), 1.52, 1.12, 2.55, { fill: 'door', colour: RED_DOOR }),
      W(at(w - 1.5), 0.36, 1.15, 0.82, { bars: 'flat', fill: 'dark' }),
    ].filter((o, i, all) => !(o.fill === undefined && all.some((d) => d.fill === 'door' && Math.abs(d.a - o.a) < 0.2 && o.y < d.y + d.h))),
    strips: [{ y0: 1.4, y1: 1.52, out: 0.05, colour: '#c9c6bc' }],
    cornice: { y: 7.98, h: 0.42, out: 0.3, colour: TAN },
    stoop: { a: at(bays[0]), w: 1.45, steps: 8, rise: 1.52 / 8, colour: '#a39c90', rail: BLACK_IRON },
    fittings: [
      // the toothed strip along the shared edge
      ...Array.from({ length: 20 }, (_, j): Fitting => ({ kind: 'paint', a: at(j % 2 ? w - 0.11 : w - 0.2), y: 0.3 + j * 0.39, w: j % 2 ? 0.2 : 0.38, h: 0.3, colour: '#d2cfc4' })),
      ...[-0.75, 0.1, 0.85].map((d, j): Fitting => ({ kind: 'shrub', a: at(w - 1.5 + d), off: 1.9, w: 0.75, h: 0.8 + j * 0.18, colour: '#2f4a2c' })),
    ],
  };
}

// ---------------------------------------------------------------------------------------------- the clapboard house
const SAGE = '#76856e';
function clapboard(w: number): FrontSpec {
  const bays = [1.1, w / 2, w - 1.1], door = bays[2];
  return {
    stone: '#c9c8bf', frame: '#5d6a58', base: { h: 1.33, colour: '#a44a38' }, streaks: 5,
    courses: [{ y0: 1.5, y1: 7.5, pitch: 0.19, colour: '#aaa89f', t: 0.022 }],
    openings: [
      ...bays.map((a) => W(a, 4.95, 0.86, 1.75, { head: 'flat' })), W(bays[0], 2.0, 0.9, 1.85, { head: 'flat' }), W(bays[1], 2.0, 0.9, 1.85, { head: 'flat' }),
      W(door, 1.33, 1.08, 2.45, { fill: 'door', colour: '#5a3420' }), W(bays[0] + 0.5, 0.3, 1.0, 0.7, { bars: 'flat', fill: 'dark' }),
    ],
    cornice: { y: 7.55, h: 0.75, out: 0.45, colour: SAGE, big: [0.2, w / 2, w - 0.2], small: 0.5 },
    rail: { h: 1.05, style: 'deck', colour: '#d8d6cf' },
    stoop: { a: door, w: 1.5, steps: 7, rise: 1.33 / 7, colour: '#8e3f30', rail: BLACK_IRON },
    fittings: [
      // the oval glass of the brown door
      { kind: 'gem', a: door, y: 2.95, w: 0.46, h: 0.95, colour: '#a9bcc4' },
      { kind: 'shrub', a: 0.9, off: 1.9, w: 1.4, h: 1.6, colour: '#74468f' }, { kind: 'shrub', a: 1.75, off: 2.25, w: 1.1, h: 1.2, colour: '#8657a2' }, { kind: 'shrub', a: 0.6, off: 2.45, w: 0.85, h: 0.9, colour: '#65397d' },
    ],
  };
}

// ---------------------------------------------------------------------------------------------- the charcoal new build
const PALE = '#cfc8b6';
function charcoal(w: number): FrontSpec {
  const L = w * 0.28, R = w * 0.71, floors = [0.15, 3.35, 6.35, 9.35], win = floors.slice(1).map((y) => y + 0.75);
  return {
    stone: PALE, frame: '#0c0c0e',
    courses: [{ y0: 0.3, y1: 12.9, pitch: 0.24, colour: '#6d727a', t: 0.013 }],
    openings: [
      ...win.map((y) => W(L, y, 2.15, 1.85, { head: 'flat', fill: 'glass', sill: true })), W(L, 0.75, 2.15, 2.1, { head: 'flat', fill: 'glass' }),
      W(R - 0.1, 0.15, 1.2, 2.5, { fill: 'door', colour: '#121214', head: 'flat' }),
      ...floors.slice(1).map((y) => W(R, y + 0.06, 1.75, 2.3, { head: 'flat', fill: 'glass', sill: false })),
    ],
    fittings: [
      ...win.map((y): Fitting => ({ kind: 'key', a: L, y: y + 1.85, h: 1.0, colour: PALE })),
      ...floors.slice(1).map((y): Fitting => ({ kind: 'key', a: R, y: y + 2.36, h: 1.0, colour: PALE })),
      // two concrete balconies, one full of plants, and a flat rail on the top floor
      ...[3.41, 6.41].flatMap((y): Fitting[] => [{ kind: 'paint', a: R, y: y - 0.22, w: 2.5, h: 0.22, colour: '#a5a39c', off: 0.64 }, { kind: 'balcony', a: R, y, w: 2.5 }]),
      ...[-0.9, -0.45, 0, 0.45, 0.9].map((d, i): Fitting => ({ kind: 'paint', a: R + d, y: 3.42, w: 0.3, h: 0.38 + (i % 3) * 0.2, colour: i % 2 ? '#35603a' : '#4a7340', off: 0.5 })),
      { kind: 'gate', a: R, y: 9.42, w: 1.9, h: 1.0 },
      { kind: 'tube', a: R - 1.0, y: 1.5, h: 0.75 }, { kind: 'tube', a: R + 0.8, y: 1.5, h: 0.75 },
    ],
  };
}
/** side walls in pale panels, a grid of joints */
const PANELS = (d: number, h: number): { colour: string; strips: Strip[] } => ({
  colour: '#c9c6bc',
  strips: [...Array.from({ length: Math.floor(h / 1.45) }, (_, j) => ({ y0: 0.3 + j * 1.45, y1: 0.33 + j * 1.45, colour: '#8f8d86' })), ...Array.from({ length: Math.floor(d / 1.6) }, (_, j) => ({ y0: 0, y1: h, a0: 0.8 + j * 1.6, a1: 0.83 + j * 1.6, colour: '#8f8d86' }))],
});

// ---------------------------------------------------------------------------------------------- the peach brick
const PEACH = '#d99f80', MORTAR = '#e8c6b0', WHITE = '#eeece6';
/** stands forward to the pavement: flat top with rain streaks, white casements, a deep porch with two doors */
function peachFront(w: number): FrontSpec {
  const porch = w * 0.56;
  return {
    stone: '#cbb8a4', frame: WHITE, courses: [{ y0: 0.4, y1: 6.5, pitch: 0.3, colour: MORTAR, t: 0.012 }], streaks: 16,
    openings: [
      W(w * 0.27, 3.95, 1.2, 1.4), W(w * 0.73, 3.95, 1.2, 1.4, { ac: true }), W(0.95, 1.0, 1.0, 1.35),
      W(porch - 0.55, 0.2, 0.9, 2.3, { fill: 'door', colour: '#86665a' }), W(porch + 0.55, 0.2, 0.9, 2.3, { fill: 'door', colour: '#7a5a50' }),
    ],
    strips: [{ y0: 2.75, y1: 3.0, out: 0.4, colour: '#bfa895', a0: porch - 1.35, a1: porch + 1.35 }, { y0: 6.55, y1: 6.68, out: 0.05, colour: '#8d6c58' }],
    piers: [{ a: porch - 1.25, w: 0.2, y0: 0, y1: 2.75, out: 0.38, colour: '#d8d2c6' }, { a: porch + 1.25, w: 0.2, y0: 0, y1: 2.75, out: 0.38, colour: '#d8d2c6' }],
    fittings: [
      // the dark of the porch round its two doors
      { kind: 'paint', a: porch - 1.08, y: 0.1, w: 0.16, h: 2.65, colour: '#33241f' }, { kind: 'paint', a: porch + 1.08, y: 0.1, w: 0.16, h: 2.65, colour: '#33241f' },
      { kind: 'paint', a: porch, y: 0.2, w: 0.2, h: 2.3, colour: '#33241f' }, { kind: 'paint', a: porch, y: 2.5, w: 2.3, h: 0.25, colour: '#33241f' },
      { kind: 'dish', a: w * 0.25, y: 6.6 }, { kind: 'dish', a: w * 0.75, y: 6.6 },
    ],
  };
}
/** the same brick set back: two white windows a floor, a white gabled hood over paired doors with iron gates, short concrete steps */
function peach(w: number, i: number): FrontSpec {
  const door = i % 2 ? w * 0.3 : w * 0.7, win = i % 2 ? w * 0.74 : w * 0.26;
  return {
    stone: '#d6cfc2', frame: WHITE, courses: [{ y0: 0.6, y1: 6.4, pitch: 0.3, colour: MORTAR, t: 0.012 }], streaks: 7,
    openings: [
      W(win, 1.35, 1.3, 1.45), W(w * 0.27, 4.4, 1.2, 1.4), W(w * 0.73, 4.4, 1.2, 1.4, { ac: i === 1 }),
      W(door - 0.4, 0.55, 0.7, 2.25, { fill: 'door', colour: '#4a3b35' }), W(door + 0.4, 0.55, 0.7, 2.25, { fill: 'door', colour: i === 2 ? '#2f3a44' : '#4a3b35' }),
    ],
    strips: [{ y0: 6.62, y1: 6.74, out: 0.08, colour: '#cfc8bc' }],
    stoop: { a: door, w: 1.9, steps: 3, rise: 0.55 / 3, colour: '#9b978f' },
    fittings: [
      { kind: 'gable', a: door, y: 2.98, w: 2.2, h: 0.62, colour: '#ecebe6', colour2: '#f4f3ee' },
      { kind: 'gate', a: door - 0.4, y: 0.57, w: 0.72, h: 2.2 }, { kind: 'gate', a: door + 0.4, y: 0.57, w: 0.72, h: 2.2 },
      i === 2 ? { kind: 'tarp', a: win, off: 2.45, colour: '#8d8f96' } : { kind: 'car', a: win, off: 2.45, w: i + 0.01, colour: ['#9a9da1', '#27384f', '#7b2b25'][i] },
      { kind: 'bin', a: door + (i % 2 ? -1.1 : 1.1), off: 0.6, colour: '#5c6265' }, { kind: 'bin', a: i % 2 ? 0.45 : w - 0.45, off: 3.9, colour: '#2f5e9e' },
      { kind: 'paint', a: door + (i % 2 ? 1.25 : -1.25), y: 0.03, w: 0.5, h: 0.42, colour: '#232421', off: 0.9 },
    ],
  };
}

// ---------------------------------------------------------------------------------------------- the old clapboard house
function oldClap(w: number): FrontSpec {
  return {
    stone: '#c8cec2', frame: '#e8e6de', streaks: 9,
    courses: [{ y0: 0.7, y1: 6.6, pitch: 0.2, colour: '#93a08e', t: 0.022 }],
    openings: [
      ...[1.2, 3.0, w - 2.4, w - 1.0].map((a) => W(a, 3.95, 0.62, 1.85, { head: 'flat' })), W(1.2, 1.15, 0.64, 1.75, { head: 'flat' }), W(3.0, 1.15, 0.64, 1.75, { head: 'flat' }),
      W(w - 1.1, 0.6, 0.98, 2.3, { fill: 'door', colour: '#56493d' }),
    ],
    cornice: { y: 6.62, h: 0.3, out: 0.28, colour: '#8f9b89' },
    stoop: { a: w - 1.1, w: 1.25, steps: 3, rise: 0.2, colour: '#6d6a64', rail: '#33302c' },
    fittings: [{ kind: 'gable', a: w - 1.1, y: 3.1, w: 1.5, h: 0.4, colour: '#8d9296', colour2: '#a3a8ab' }, { kind: 'tarp', a: 4.3, off: 2.45, colour: '#b59a73' }],
  };
}

// ---------------------------------------------------------------------------------------------- the five red houses
/** two floors over a garage: one wide triple window a floor, paired doors up a long steel stair, a white garage door */
function redHouse(w: number, o: { black?: boolean; bay?: boolean }): FrontSpec {
  const trim = o.black ? '#141415' : WHITE, stairX = w * 0.25, gx = w * 0.69;
  const triple = (c: number, y: number): Opening[] => [-0.8, 0, 0.8].map((d) => W(c + d, y, 0.76, 1.5, { frame: trim }));
  return {
    stone: '#b9a794', frame: trim, courses: [{ y0: 0.3, y1: 8.6, pitch: 0.3, colour: '#c4877a', t: 0.012 }],
    openings: [
      ...triple(gx, 3.55), ...triple(w / 2, 6.45),
      W(stairX - 0.38, 2.75, 0.7, 2.25, { fill: 'door', colour: o.black ? '#0e0e0f' : '#4a2f27' }), W(stairX + 0.38, 2.75, 0.7, 2.25, { fill: 'door', colour: o.black ? '#0e0e0f' : '#4a2f27' }),
      W(gx, 0.05, 2.4, 2.25, { fill: 'garage', colour: WHITE }),
    ],
    strips: [
      { y0: 3.37, y1: 3.52, out: 0.08, colour: '#b9a794', a0: gx - 1.3, a1: gx + 1.3 }, { y0: 6.27, y1: 6.42, out: 0.08, colour: '#b9a794', a0: w / 2 - 1.3, a1: w / 2 + 1.3 },
      { y0: 5.07, y1: 5.32, out: 0.03, colour: '#7c3428', a0: gx - 1.3, a1: gx + 1.3 }, { y0: 7.97, y1: 8.22, out: 0.03, colour: '#7c3428', a0: w / 2 - 1.3, a1: w / 2 + 1.3 },
      { y0: 8.62, y1: 8.84, out: 0.18, colour: trim },
    ],
    piers: o.bay ? [{ a: gx - 1.24, w: 0.12, y0: 3.4, y1: 5.25, out: 0.45, colour: WHITE }, { a: gx + 1.24, w: 0.12, y0: 3.4, y1: 5.25, out: 0.45, colour: WHITE }, { a: gx, w: 2.6, y0: 5.12, y1: 5.3, out: 0.5, colour: WHITE }, { a: gx, w: 2.6, y0: 3.32, y1: 3.5, out: 0.5, colour: WHITE }] : undefined,
    fittings: [
      { kind: 'stair', a: stairX, y: 2.75, w: 1.35, off: 3.0, colour: o.black ? '#1a1a1b' : '#3d4044' },
      { kind: 'pipe', a: w - 0.14, h: 8.6, colour: trim },
      { kind: 'bin', a: gx + 0.9, off: 0.55, colour: '#3f4243' },
    ],
  };
}
const redYard = (slats = false): Yard => ({ fence: slats ? { kind: 'slats', h: 1.6 } : { kind: 'sun', h: 1.75, colour: '#111213' }, paving: '#6f6c66' });
const redEntry = (bbl: string, o: { black?: boolean; bay?: boolean; slats?: boolean; flank?: boolean }): FacadeRunEntry => {
  const f = redHouse(6.3, o);
  if (o.flank) f.flank = { right: { fittings: [{ kind: 'tag', a: 2.2, y: 0.5, w: 2.4, h: 1.0 }, { kind: 'tag', a: 6.4, y: 0.7, w: 1.6, h: 0.8 }, { kind: 'tag', a: 9.6, y: 0.45, w: 2.0, h: 0.9 }] } };
  return house(lot(bbl, 3, 6.1, 13.7, 9.6, 'B2', 2004), { width: 6.3, depth: 13.7, baseH: 0, storeyH: [2.75, 2.9, 2.95], parapet: 0.25, wall: { mat: 'paintedBrick', colour: o.black ? '#8c3d30' : '#a84a37' }, roof: ['vent'], front: f }, 3.5, redYard(o.slats));
};

// ---------------------------------------------------------------------------------------------- the north-east corner and its stoop row
const ORANGE = '#c95a3c', STONE = '#cfc3ac', SOOT = '#151516';
/** one street face of the orange-red corner: `bays` windows a floor, tie plates, a heavy black bracketed cornice with a pale edge */
function assemblyFace(w: number, bays: number): FrontSpec {
  const p = w / bays, mids = Array.from({ length: bays }, (_, i) => (i + 0.5) * p);
  return {
    stone: STONE, frame: '#23252a',
    courses: [{ y0: 3.3, y1: 9.3, pitch: 0.3, colour: '#dc8a6c', t: 0.012 }],
    openings: [4.55, 7.55].flatMap((y) => mids.map((a, i) => W(a, y, 1.05, 1.85, { head: 'flat', ac: i === 3 }))),
    fittings: [3.95, 6.95].flatMap((y) => Array.from({ length: bays + 1 }, (_, i): Fitting => ({ kind: 'paint', a: Math.min(w - 0.15, Math.max(0.15, i * p)), y, w: 0.16, h: 0.16, colour: '#2e2622' }))),
    cornice: { y: 9.6, h: 0.95, out: 0.6, colour: SOOT, big: [0.2, ...Array.from({ length: bays - 1 }, (_, i) => (i + 1) * p), w - 0.2], small: p / 3 },
    strips: [{ y0: 10.55, y1: 10.68, out: 0.66, colour: '#b9bdbf' }],
  };
}
function assemblyFlank(D: number): FrontSpec {
  const f = assemblyFace(D, 8), shutters = Math.floor((D - 3.6) / 3.2);
  f.openings.push(...Array.from({ length: shutters }, (_, i) => W(2.2 + i * 3.2, 0.1, 2.6, 2.65, { fill: 'dark', colour: '#55585a' })));
  f.fittings!.push(
    ...Array.from({ length: shutters }, (_, i): Fitting => ({ kind: 'grille', a: 2.2 + i * 3.2, y: 0.1, w: 2.6, h: 2.65, colour: '#8a8d90' })),
    ...Array.from({ length: shutters }, (_, i): Fitting | null => (i % 3 === 2 ? null : { kind: 'paint', a: 1.6 + i * 3.2 + (i % 3) * 0.4, y: 0.95 + (i % 2) * 0.3, w: 0.55, h: 0.85, colour: ['#e3d8b8', '#b8443c', '#d9d9d4'][i % 3], off: 0.09 })).filter((t): t is Fitting => !!t),
    { kind: 'tag', a: 5.5, y: 0.4, w: 2.2, h: 0.9 }, { kind: 'tag', a: 12, y: 0.35, w: 1.7, h: 0.8 }, { kind: 'tag', a: 18.6, y: 0.5, w: 2.4, h: 1.0 },
    // the corner board's gold flourish
    { kind: 'shell', a: D - 1.1, y: 3.5, w: 1.0, colour: '#c29a35' }, { kind: 'gem', a: D - 1.1, y: 4.15, w: 0.34, h: 0.4, colour: '#c29a35' },
    // steel crowd barriers against the wall
    ...[5.0, 10.6, 16.0].map((a): Fitting => ({ kind: 'balcony', a, y: 0.14, w: 2.1 })),
    { kind: 'post', a: D + 0.1, off: 0.35, h: 4.6 },
  );
  f.boards = [{ text: 'THE STOOP ASSEMBLY', a: D / 2 - 0.8, y: 3.02, w: Math.min(8.4, D - 8), bg: '#efede6', fg: '#141414' }];
  f.strips!.push({ y0: 2.9, y1: 4.55, out: 0.1, colour: '#f2f0ea', a0: D - 1.95, a1: D - 0.3 }, { y0: 2.95, y1: 3.02, out: 0.04, colour: '#8c8f90' });
  return f;
}
function assemblyCorner(w: number, D: number): FrontSpec {
  const f = assemblyFace(w, 3);
  f.openings.push(W(1.7, 0.7, 1.9, 2.1, { fill: 'glass' }), W(5.1, 0.1, 1.3, 2.7, { fill: 'door', colour: '#3a3734' }));
  f.flank = { left: { front: assemblyFlank(D) } };
  return f;
}
/** a red brick stoop house, two floors on a basement */
function stoopHouse(w: number, i: number): FrontSpec {
  const bays = [w * 0.28, w * 0.72], door = bays[i % 2 ? 0 : 1], other = bays[i % 2 ? 1 : 0];
  return {
    stone: STONE, frame: ['#e8e6df', '#23252a', '#4a2b22', '#e8e6df'][i], courses: [{ y0: 0.3, y1: 7.9, pitch: 0.3, colour: '#bd8072', t: 0.012 }],
    openings: [
      ...bays.map((a) => W(a, 5.35, 1.05, 1.85, { head: 'flat', ac: i === 2 && a === bays[0] })), W(other, 2.15, 1.1, 1.95, { head: 'flat' }),
      W(door, 1.33, 1.15, 2.6, { fill: 'door', colour: '#3a2620', head: 'flat' }), W(other, 0.3, 1.0, 0.72, { fill: 'dark', bars: 'flat' }),
    ],
    cornice: { y: 7.95, h: 0.7, out: 0.45, colour: ['#3b2c26', '#2c3b31', '#4a2320', '#33302e'][i], big: [0.2, w - 0.2], small: 0.55 },
    stoop: { a: door, w: 1.45, steps: 7, rise: 1.33 / 7, colour: '#7c4a3c', rail: BLACK_IRON },
    fittings: [{ kind: 'bin', a: other, off: 1.5, colour: '#c3c6c8' }],
  };
}

// ---------------------------------------------------------------------------------------------- the Gothic corner
const TERRA = '#dcccae', DARK_BRICK = '#73564a';
/** one street face of the dark brick trading house: `n` bays, `pink` of them (from the viewer's left) painted as shop fronts */
function gothicFace(L: number, n: number, o: { pink?: number; lobby: number }): FrontSpec {
  const p = L / n, mids = Array.from({ length: n }, (_, i) => (i + 0.5) * p), edges = Array.from({ length: n + 1 }, (_, i) => Math.max(0.14, Math.min(L - 0.14, i * p)));
  const floors = [5.5, 8.35, 11.2], w = p - 1.15, pink = o.pink ?? 0;
  return {
    stone: TERRA, frame: '#111214', base: { h: 0.55, colour: '#3b3538' },
    courses: [{ y0: 0.7, y1: 14.3, pitch: 0.3, colour: '#97796a', t: 0.012 }],
    openings: [
      ...mids.map((a, i): Opening => i === o.lobby ? W(a, 0.05, 1.7, 3.3, { fill: 'door', colour: '#141416' }) : W(a, 0.75, p - 1.0, 2.7, { fill: 'glass', frame: i < pink ? (i % 2 ? '#d5679c' : '#7e4f97') : '#17181a' })),
      ...floors.flatMap((y) => mids.map((a) => W(a, y, w, 1.95, { fill: 'glass', sill: true }))),
    ],
    strips: [
      // blinds in the street windows; the stone frames round the brick panels between floors
      ...mids.flatMap((a, i): Strip[] => (i < pink || i === o.lobby ? [] : [{ y0: 2.55, y1: 3.45, out: 0.02, colour: '#e8e6e0', a0: a - (p - 1.0) / 2 + 0.05, a1: a + (p - 1.0) / 2 - 0.05 }])),
      ...floors.slice(0, 2).flatMap((y) => mids.flatMap((a): Strip[] => [{ y0: y + 2.12, y1: y + 2.22, out: 0.07, colour: TERRA, a0: a - w / 2, a1: a + w / 2 }, { y0: y + 2.6, y1: y + 2.7, out: 0.07, colour: TERRA, a0: a - w / 2, a1: a + w / 2 }])),
      { y0: 3.62, y1: 3.78, out: 0.16, colour: TERRA },
      // parapet coping
      { y0: 14.85, y1: 15.02, out: 0.14, colour: TERRA },
    ],
    cornice: { y: 13.2, h: 0.78, out: 0.55, colour: '#cdbb9b', small: 0.55 },
    fittings: [
      ...mids.flatMap((a, i): Fitting[] => (i < pink ? [{ kind: 'paint', a, y: 0, w: p, h: 0.75, colour: i % 2 ? '#d5679c' : '#7e4f97', off: 0.06 }, { kind: 'paint', a, y: 3.45, w: p, h: 0.17, colour: i % 2 ? '#d5679c' : '#7e4f97', off: 0.06 },
        ...[-1, 1].map((s): Fitting => ({ kind: 'paint', a: a + s * (p / 2 - 0.24), y: 0.75, w: 0.48, h: 2.7, colour: i % 2 ? '#d5679c' : '#7e4f97', off: 0.05 }))] : [])),
      // the band of small pointed arches
      { kind: 'lancets', a: L / 2, y: 3.92, w: L - 0.1, h: 1.05, colour: TERRA },
      ...edges.map((a): Fitting => ({ kind: 'column', a, y: 5.15, h: 8.05, w: 0.11, colour: TERRA })),
      // the parapet: little diamonds between arched stone crests
      ...mids.flatMap((a): Fitting[] => [-0.75, 0, 0.75].map((d) => ({ kind: 'gem', a: a + d * (p / 4), y: 14.45, w: 0.34, h: 0.46, colour: TERRA }))),
      ...edges.map((a): Fitting => ({ kind: 'crest', a: Math.max(0.55, Math.min(L - 0.55, a)), y: 14.9, w: 1.05, h: 0.62, colour: TERRA })),
      ...(o.lobby >= 0 ? [-1.2, 1.2].map((d): Fitting => ({ kind: 'planter', a: mids[o.lobby] + d, w: 0.6, colour: '#232325' })) : []),
    ],
    boards: pink ? [{ text: 'PINK PELICAN NAILS', a: (pink / 2) * p, y: 2.7, w: 4.2, bg: '#e58ab4', fg: '#3a1430', kind: 'painted' }] : undefined,
  };
}
function gothic(): FrontSpec {
  const f = gothicFace(29.4, 7, { pink: 4, lobby: 5 });
  const side = gothicFace(28.6, 7, { lobby: -1 });
  side.fittings!.push({ kind: 'hydrant', a: 1.4, off: 1.6 });
  f.cut = { size: 1.6, door: '#141416', windows: [5.5, 8.35, 11.2] };
  f.flank = { right: { front: side } };
  return f;
}

// ---------------------------------------------------------------------------------------------- the takeout corner
const CREAM = '#cbbc9c', BROWN_RED = '#77433a', TAN_RENDER = '#b59b78';
/** one street face of the takeout block: four floors, stone band under the top one, round arches near the corner, black street floor */
function potFace(L: number, n: number, arched: (i: number) => boolean): FrontSpec {
  const p = L / n, mids = Array.from({ length: n }, (_, i) => (i + 0.5) * p);
  return {
    stone: CREAM, frame: '#d9d5c9', base: { h: 3.75, colour: '#2b2a2c' },
    courses: [{ y0: 3.9, y1: 13.1, pitch: 0.3, colour: '#c59e90', t: 0.012 }],
    openings: [
      ...mids.map((a, i) => W(a, 4.55, 1.1, 1.85, { round: arched(i), head: arched(i) ? 'hood' : 'flat', sill: true })),
      ...[7.6, 10.65].flatMap((y) => mids.map((a, i) => W(a, y, 1.1, 1.85, { head: 'flat', ac: (i * 3 + Math.round(y)) % 7 === 0 }))),
    ],
    strips: [{ y0: 9.95, y1: 10.2, out: 0.14, colour: CREAM }, { y0: 3.75, y1: 3.92, out: 0.1, colour: CREAM }, { y0: 13.3, y1: 14.7, out: 0.05, colour: TAN_RENDER }, { y0: 14.7, y1: 14.84, out: 0.12, colour: '#c8b290' }],
    fittings: mids.flatMap((a, i): Fitting[] => (arched(i) ? [{ kind: 'shell', a, y: 6.5, w: 0.9, colour: CREAM }] : [{ kind: 'key', a, y: 6.45, h: 0.9, colour: CREAM }])),
  };
}
function takeout(): FrontSpec {
  const W30 = 30.5, f = potFace(W30, 12, (i) => i >= 8); // Marcus Garvey: the corner is the viewer's right
  const door = 13.6, shop = 26.6;
  f.openings.push(
    ...[2.0, 5.2, 8.4, 18.4, 21.6].map((a) => W(a, 1.0, 1.4, 1.7, { fill: 'dark', colour: '#111316', bars: 'flat' as const })),
    W(door, 0.05, 1.4, 2.75, { fill: 'door', colour: '#0c0c0d' }),
    W(shop - 2.35, 0.55, 1.9, 2.2, { fill: 'glass' }), W(shop - 0.55, 0.05, 1.05, 2.7, { fill: 'glass', sill: false }), W(shop + 1.85, 0.55, 2.8, 2.2, { fill: 'glass' }),
  );
  f.escapes = [{ a0: 12.6, a1: 18.8, ys: [4.3, 7.35, 10.4], colour: '#141516' }];
  f.boards = [{ text: 'AUNTIE PEPPERPOT', a: shop, y: 2.98, w: 6.2, bg: '#0e0e10', fg: '#efe2c0', kind: 'gold' }];
  f.fittings!.push(
    // the carved black doorway and its pediment
    { kind: 'gable', a: door, y: 3.0, w: 2.3, h: 0.6, off: 0.24, colour: '#262325', colour2: '#1d1b1c' },
    ...[-0.85, 0.85].map((d): Fitting => ({ kind: 'paint', a: door + d, y: 0, w: 0.22, h: 3.0, colour: '#262325', off: 0.06 })),
    { kind: 'stripes', a: shop, y: 2.35, w: 7.2, h: 0.55, colour: '#2456a6', colour2: '#e9e7e0' },
    ...[[shop - 2.9, '#c2462f'], [shop + 1.0, '#d9a62e'], [shop + 2.6, '#e9e2cc']].map(([a, c]): Fitting => ({ kind: 'paint', a: a as number, y: 0.95, w: 0.6, h: 0.85, colour: c as string, off: 0.05 })),
    { kind: 'post', a: W30 - 0.4, off: 2.3, h: 5.4 },
  );
  const north = potFace(25.3, 9, (i) => i <= 2); // Kosciuszko: the corner is the viewer's left
  north.openings.push(W(7.0, 0.05, 1.0, 2.45, { fill: 'door', colour: '#0a0a0b' }), ...[11, 14.4, 17.8, 21.2].map((a) => W(a, 1.0, 1.2, 1.7, { fill: 'dark' as const, colour: '#111316', bars: 'flat' as const })));
  // the tall black kitchen duct
  north.fittings!.push({ kind: 'duct', a: 9.0, y: 2.6, w: 0.6, h: 13.0, colour: '#141416', off: 0.45 });
  f.flank = { right: { front: north } };
  return f;
}

// ---------------------------------------------------------------------------------------------- the runs
const fenceYard = (h: number, paving = '#77746d'): Yard => ({ fence: { kind: 'iron', h }, paving });

export const KOSC_EAST_RUNS: Record<string, readonly FacadeRunEntry[]> = {
  /** north side west to east: the white pair, the clapboard house, the charcoal block, the peach brick, the old house */
  'saltbox-stoops': [
    ...(['3017820054', '3017820053'] as const).map((bbl, i) => house(lot(bbl, 2, 6.1, 10.1, 9.6, 'B2', 1899),
      { width: 6.1, depth: 10.1, baseH: 1.52, storeyH: [3.3, 3.3], parapet: 0.3, wall: { mat: 'stucco', colour: '#e6e4dc' }, roof: ['vent'], front: whitePair(6.1, i === 1) }, 3.0, fenceYard(1.1))),
    house(lot('3017820052', 2, 6.1, 10.1, 9.3, 'B2', 1899), { width: 6.1, depth: 10.1, baseH: 1.33, storeyH: [3.2, 3.2], parapet: 0.5, wall: { mat: 'stucco', colour: '#e2e0d8' }, front: clapboard(6.1) }, 3.0, fenceYard(1.0)),
    house(lot('3017820051', 4, 7.5, 24.4, 13.2, 'C1', 2022), { width: 7.5, depth: 24.4, baseH: 0.15, storeyH: [3.2, 3.0, 3.0, 3.0], parapet: 0.6, wall: { mat: 'paintedBrick', colour: '#5b6069' }, roof: ['bulkhead'],
      front: { ...charcoal(7.5), flank: { left: PANELS(18, 12.9), right: PANELS(18, 12.9) } } }, 1.2, fenceYard(0.9)),
    house(lot('3017820050', 2, 6.2, 13.7, 7.6, 'C0', 2000), { width: 6.2, depth: 13.7, baseH: 0.2, storeyH: [3.1, 3.1], parapet: 0.35, wall: { mat: 'paintedBrick', colour: PEACH }, front: peachFront(6.2) }),
    ...(['3017820049', '3017820048', '3017820047'] as const).map((bbl, i) => house(lot(bbl, 3, 6.1, 13.7, 7.9, i ? 'C0' : 'B1', 2000),
      { width: 6.1, depth: 13.7, floors: 2, baseH: 0.55, storeyH: [3.0, 3.0], parapet: 0.35, wall: { mat: 'paintedBrick', colour: PEACH }, roof: ['vent'], front: peach(6.1, i) }, 5.0, fenceYard(1.55, '#8b877e'))),
    house(lot('3017820046', 2, 7.6, 10.7, 8.7, 'B2', 1899), { width: 7.6, depth: 10.7, baseH: 0.6, storeyH: [3.1, 3.1], parapet: 0.2, wall: { mat: 'stucco', colour: '#b4c2b0' }, roof: ['vent'], front: oldClap(7.6) }, 5.0, { fence: { kind: 'iron', h: 1.0, colour: '#33302c' } }),
  ],
  /** five red brick houses of one design; the last is the corner, with a plain flank on Marcus Garvey */
  'five-gutters': [
    redEntry('3017820144', { bay: true }),
    redEntry('3017820143', { black: true }),
    redEntry('3017820142', {}),
    redEntry('3017820141', { slats: true }),
    redEntry('3017820040', { flank: true }),
  ],
  /** the orange-red corner, then the red brick stoop row east of it */
  'stoop-assembly': [
    house(lot('3016010068', 3, 7.0, 25, 10.6, 'S3', 1920), { width: 7.0, depth: 24.7, baseH: 0, storeyH: [3.6, 3.0, 3.0], parapet: 0.95, wall: { mat: 'paintedBrick', colour: ORANGE }, roof: ['vent',], front: assemblyCorner(7.0, 24.7) }),
    ...(['3016010067', '3016010066', '3016010065', '3016010064'] as const).map((bbl, i) => house(lot(bbl, 2, 5.9, 13.7, 9.8, 'C0', 1899),
      { width: 5.9, depth: 13.7, baseH: 1.33, storeyH: [3.3, 3.3], parapet: 0.6, wall: { mat: 'paintedBrick', colour: ['#9b4535', '#a55040', '#8f3f32', '#9f4a38'][i] }, roof: ['vent'], front: stoopHouse(5.9, i) }, 2.5, fenceYard(0.95))),
  ],
  'tartwell-arcade': [
    house(lot('3016050001', 4, 31, 30.5, 14.4, 'O5', 1930), { width: 31, depth: 30.2, baseH: 0, storeyH: [5.0, 2.85, 2.85, 2.9], parapet: 1.3, wall: { mat: 'paintedBrick', colour: DARK_BRICK }, roof: ['bulkhead', 'vent'], front: gothic() }),
  ],
  'pepperpot-corner': [
    house(lot('3017870036', 4, 30.5, 25.3, 13.3, 'C1', 1915), { width: 30.5, depth: 25.0, baseH: 0, storeyH: [4.1, 3.05, 3.05, 3.1], parapet: 1.4, wall: { mat: 'paintedBrick', colour: BROWN_RED }, roof: ['vent', 'vent',], front: takeout() }),
  ],
};

export const CORNER_SE_BBL = '3016050001';

// ---------------------------------------------------------------------------------------------- the sites (world metres, from the placed lots)
const PLUTO: SourceNote = { what: 'MapPLUTO tax lot facts (frontage, depth, class, floors, year)', url: 'https://data.cityofnewyork.us/resource/64uk-42ks.json', licence: 'NYC Open Data terms of use' };
const ROOFS: SourceNote = { what: 'Building Footprints (roof height, year)', url: 'https://data.cityofnewyork.us/resource/5zhs-2jue.json', licence: 'NYC Open Data terms of use' };
const row = (id: string, name: string, blurb: string, lots: string[], site: LandmarkRow['site']): LandmarkRow => ({ id, name, kind: 'facade', district: name, blurb, lots, site, look: { run: id }, sources: [PLUTO, ROOFS] });

/** The residence ends at x = 139.39; Marcus Garvey's building lines are x = 231 (west) and x = 252.7 (east). */
export const KOSC_EAST_SITES: readonly LandmarkRow[] = [
  row('tartwell-arcade', 'Tartwell Arcade', 'A dark brick trading house with pointed arches, twisted columns and a parapet of little diamonds. Pink fronts on Kosciuszko.', [CORNER_SE_BBL], { ax: 252.8, az: 9.2, fx: 1, fz: 0, nx: 0, nz: 1, w: 31, d: 30.5, block: 421 }),
  row('saltbox-stoops', 'Saltbox Stoops', 'A white pair with red doors, a clapboard house, a new charcoal block and a run of peach brick behind iron gates.', ['3017820054', '3017820053', '3017820052', '3017820051', '3017820050', '3017820049', '3017820048', '3017820047', '3017820046'], { ax: 199.39, az: -8.9, fx: -1, fz: 0, nx: 0, nz: -1, w: 60, d: 30.5, block: 405 }),
  row('five-gutters', 'Five Gutters Row', 'Five red brick houses of one design: a steel stair, a white garage door, a tall iron fence.', ['3017820144', '3017820143', '3017820142', '3017820141', '3017820040'], { ax: 231, az: -8.9, fx: -1, fz: 0, nx: 0, nz: -1, w: 31.6, d: 24.6, block: 405 }),
  row('stoop-assembly', 'The Stoop Assembly', 'An orange-red corner under a heavy black cornice, a community group behind roller grilles, and four stoops beside it.', ['3016010068', '3016010067', '3016010066', '3016010065', '3016010064'], { ax: 283.3, az: -8.9, fx: -1, fz: 0, nx: 0, nz: -1, w: 30.6, d: 25, block: 397 }),
  row('pepperpot-corner', 'Auntie Pepperpot Corner', 'Four floors of dark red brick, a black street floor, a tall kitchen duct and a takeout under a blue and white awning.', ['3017870036', '3017870037', '3017870038'], { ax: 231, az: 9.2, fx: 0, fz: 1, nx: -1, nz: 0, w: 30.5, d: 25.3, block: 420 }),
];
