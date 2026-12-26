/**
 * FACADEKIT: one typed record per real tax lot, read off a photo (LOOK ONLY: nothing traced, no pixels; shop names are parodies).
 * A record holds only what differs from the lot's open-data facts: `resolveFacade(record, lot)` fills the rest.
 * Plain data: usable from tests, tools and the builder (build.ts). Form: docs/swarm/tasks/FACADEKIT.md.
 */

import { validateFront, type FrontSpec } from './front';

/** wall classes of the shared sheet (no new material classes): stucco and siding are painted brick with the colour as tint */
export type WallMat = 'brick' | 'paintedBrick' | 'brownstone' | 'limestone' | 'stucco' | 'siding';
export type WindowType = 'flat' | 'arched' | 'segmental' | 'bay' | 'blocked';
export type LintelType = 'none' | 'stone' | 'hood' | 'brick';
export type CorniceType = 'none' | 'plain' | 'bracketed' | 'corbel';
export type RoofItem = 'tank' | 'bulkhead' | 'chimney' | 'dish' | 'vent';
export type SideWall = 'party' | 'blank' | 'windows' | 'mural';

/** the lot's facts as open data has them (MapPLUTO and Building Footprints, NYC Open Data): the defaults of a record */
export interface LotFacts {
  bbl: string;
  /** floors */ fl: number;
  /** lot frontage, m */ lf: number;
  /** building depth, m */ bd: number;
  /** roof height, m (0 = unknown) */ rf?: number;
  /** building class, e.g. 'C0', 'S2', 'K4' */ cls?: string;
  /** year built */ yr?: number;
}

export interface WallBand { /** first and last floor (0 = street floor), inclusive */ from: number; to: number; mat: WallMat; colour?: string }
export interface WindowSpec { type?: WindowType; w?: number; h?: number; lintel?: LintelType; sill?: boolean; /** bays (0 = leftmost, seen from the street) without a window on this floor */ skip?: number[] }
export interface DoorSpec { /** bay index, from the left as seen from the street */ bay?: number; w?: number; h?: number; colour?: string }
export interface StoopSpec { steps?: number; w?: number; railing?: boolean }
export interface FireEscapeSpec { /** first and last bay it spans */ fromBay: number; toBay: number; /** lowest balcony's floor (default 1) */ fromFloor?: number }
export interface ShopfrontSpec {
  /** INVENTED parody wording (rule 4): never the real shop's name */ sign: string;
  signBg?: string; signFg?: string;
  /** awning colour ('' or absent = no awning) */ awning?: string;
  /** a rolled-down gate in place of glass */ gate?: boolean;
  /** frame and bulkhead colour */ frame?: string;
  /** bay of the shop door (default: last) */ doorBay?: number;
}
export interface WearSpec { /** 0 clean .. 1 heavy: darkens the wall */ soot?: number; /** 0 none .. 1 tagged along the whole base */ graffiti?: number }

export interface FacadeRecord {
  /** borough-block-lot, ten digits */
  bbl: string;
  /** a note for the next reader: what the picture showed, where it was unclear */
  note?: string;
  floors?: number;
  /** window bays across the front */
  bays?: number;
  /** storey height, m: one number, or one per floor from the street floor up */
  storeyH?: number | number[];
  /** height of the street floor's floor above the sidewalk (a raised parlour floor), m */
  baseH?: number;
  /** frontage and depth, m (default: the lot's) */
  width?: number; depth?: number;
  wall?: { mat?: WallMat; colour?: string };
  /** bands that differ from `wall` (a limestone ground floor, a painted top) */
  bands?: WallBand[];
  /** every floor's windows, then per-floor exceptions (key = floor, 0 = street floor) */
  windows?: WindowSpec;
  windowsByFloor?: Record<number, WindowSpec>;
  cornice?: { type?: CorniceType; h?: number; proud?: number; colour?: string };
  /** parapet above the roof line, m */
  parapet?: number;
  door?: DoorSpec;
  stoop?: StoopSpec;
  fireEscape?: FireEscapeSpec;
  shopfront?: ShopfrontSpec;
  /** window AC units: [floor, bay] */
  ac?: Array<[number, number]>;
  wear?: WearSpec;
  roof?: RoofItem[];
  side?: { left?: SideWall; right?: SideWall };
  /** THROOP1: the front in metres (front.ts) in place of bays, door, stoop, shopfront, cornice, fire escape and AC above */
  front?: FrontSpec;
  /** an open gap beside the building, closed at the walk by a gate; adds to the run's width */
  gap?: { side: 'left' | 'right'; w: number; gate: 'boards' | 'sheet' };
}

export interface ResolvedWindow { type: WindowType; w: number; h: number; lintel: LintelType; sill: boolean; skip: number[] }
export interface ResolvedFloor { y0: number; h: number; mat: WallMat; colour: string | null; win: ResolvedWindow }
export interface ResolvedFacade {
  bbl: string;
  floors: number; bays: number; width: number; depth: number; baseH: number; height: number;
  levels: ResolvedFloor[];
  cornice: { type: CorniceType; h: number; proud: number; colour: string | null };
  parapet: number;
  door: { bay: number; w: number; h: number; colour: string | null } | null;
  stoop: { steps: number; w: number; railing: boolean } | null;
  fireEscape: { fromBay: number; toBay: number; fromFloor: number } | null;
  shopfront: Required<ShopfrontSpec> | null;
  ac: Array<[number, number]>;
  wear: { soot: number; graffiti: number };
  roof: RoofItem[];
  side: { left: SideWall; right: SideWall };
  front: FrontSpec | null;
  gap: { side: 'left' | 'right'; w: number; gate: 'boards' | 'sheet' } | null;
}

const WALLS: readonly WallMat[] = ['brick', 'paintedBrick', 'brownstone', 'limestone', 'stucco', 'siding'];
const WINDOWS: readonly WindowType[] = ['flat', 'arched', 'segmental', 'bay', 'blocked'];
const LINTELS: readonly LintelType[] = ['none', 'stone', 'hood', 'brick'];
const CORNICES: readonly CorniceType[] = ['none', 'plain', 'bracketed', 'corbel'];
const ROOFS: readonly RoofItem[] = ['tank', 'bulkhead', 'chimney', 'dish', 'vent'];
const SIDES: readonly SideWall[] = ['party', 'blank', 'windows', 'mural'];
const HEX = /^#[0-9a-f]{6}$/i;

/** a lot's default wall by building class and year: row houses before 1915 are brownstone, the rest brick */
export function defaultWall(lot: LotFacts): WallMat {
  const c = (lot.cls ?? '').charAt(0);
  if ((c === 'A' || c === 'B' || c === 'C') && (lot.yr ?? 1900) < 1915 && lot.fl <= 4 && lot.lf <= 7) return 'brownstone';
  return 'brick';
}
/** store classes: S (residence over store) and K (store buildings) */
export const lotHasShop = (lot: LotFacts): boolean => /^[SK]/.test(lot.cls ?? '');

/**
 * Every fault of a record as a plain sentence ("3017870002: windowsByFloor.5: the building has 3 floors (0 to 2)").
 * An empty list means the record can be built.
 */
export function validateFacade(rec: FacadeRecord, lot?: LotFacts): string[] {
  const e: string[] = [];
  const id = typeof rec.bbl === 'string' ? rec.bbl : '(no bbl)';
  const bad = (path: string, msg: string): void => { e.push(`${id}: ${path}: ${msg}`); };
  if (!/^\d{10}$/.test(String(rec.bbl))) bad('bbl', `must be ten digits, got "${String(rec.bbl)}"`);
  if (lot && lot.bbl !== rec.bbl) bad('bbl', `the lot facts given are for ${lot.bbl}`);
  const floors = rec.floors ?? lot?.fl;
  if (floors === undefined) bad('floors', 'missing, and no lot facts to take it from');
  else if (!Number.isInteger(floors) || floors < 1 || floors > 40) bad('floors', `must be a whole number from 1 to 40, got ${floors}`);
  else if (lot && rec.floors !== undefined && Math.abs(rec.floors - lot.fl) > 1) bad('floors', `${rec.floors} seen, open data says ${lot.fl}: more than one apart, look again or say why in note`);
  const width = rec.width ?? lot?.lf;
  if (width === undefined) bad('width', 'missing, and no lot facts to take it from');
  else if (!(width >= 2.5 && width <= 120)) bad('width', `must be 2.5 to 120 m, got ${width}`);
  if (rec.depth !== undefined && !(rec.depth >= 3 && rec.depth <= 120)) bad('depth', `must be 3 to 120 m, got ${rec.depth}`);
  const bays = rec.bays;
  if (bays !== undefined) {
    if (!Number.isInteger(bays) || bays < 1 || bays > 30) bad('bays', `must be a whole number from 1 to 30, got ${bays}`);
    else if (width !== undefined && width / bays < 1.2) bad('bays', `${bays} bays on ${width} m leaves ${(width / bays).toFixed(2)} m a bay: under 1.2 m`);
  }
  const nb = bays ?? (width !== undefined ? defaultBays(width) : 1);
  const sh = rec.storeyH;
  if (Array.isArray(sh)) {
    if (floors !== undefined && sh.length !== floors) bad('storeyH', `${sh.length} heights for ${floors} floors`);
    sh.forEach((h, i) => { if (!(h >= 2.2 && h <= 7)) bad(`storeyH[${i}]`, `must be 2.2 to 7 m, got ${h}`); });
  } else if (sh !== undefined && !(sh >= 2.2 && sh <= 7)) bad('storeyH', `must be 2.2 to 7 m, got ${sh}`);
  if (rec.baseH !== undefined && !(rec.baseH >= 0 && rec.baseH <= 3)) bad('baseH', `must be 0 to 3 m, got ${rec.baseH}`);
  const colour = (path: string, c: string | undefined): void => { if (c !== undefined && c !== '' && !HEX.test(c)) bad(path, `colour must look like #a1b2c3, got "${c}"`); };
  const oneOf = <T extends string>(path: string, v: T | undefined, list: readonly T[]): void => { if (v !== undefined && !list.includes(v)) bad(path, `"${v}" is not one of ${list.join(', ')}`); };
  const floorOk = (path: string, f: number): void => { if (floors !== undefined && (!Number.isInteger(f) || f < 0 || f >= floors)) bad(path, `floor ${f}: the building has ${floors} floors (0 to ${floors - 1})`); };
  const bayOk = (path: string, b: number): void => { if (!Number.isInteger(b) || b < 0 || b >= nb) bad(path, `bay ${b}: the front has ${nb} bays (0 to ${nb - 1})`); };
  oneOf('wall.mat', rec.wall?.mat, WALLS); colour('wall.colour', rec.wall?.colour);
  (rec.bands ?? []).forEach((b, i) => {
    oneOf(`bands[${i}].mat`, b.mat, WALLS); colour(`bands[${i}].colour`, b.colour);
    floorOk(`bands[${i}].from`, b.from); floorOk(`bands[${i}].to`, b.to);
    if (b.from > b.to) bad(`bands[${i}]`, `from ${b.from} is above to ${b.to}`);
  });
  const win = (path: string, w: WindowSpec | undefined): void => {
    if (!w) return;
    oneOf(`${path}.type`, w.type, WINDOWS); oneOf(`${path}.lintel`, w.lintel, LINTELS);
    if (w.w !== undefined && !(w.w >= 0.4 && w.w <= 6)) bad(`${path}.w`, `must be 0.4 to 6 m, got ${w.w}`);
    if (w.h !== undefined && !(w.h >= 0.4 && w.h <= 5)) bad(`${path}.h`, `must be 0.4 to 5 m, got ${w.h}`);
    if (w.w !== undefined && width !== undefined && w.w > width / nb - 0.2) bad(`${path}.w`, `${w.w} m does not fit a ${(width / nb).toFixed(2)} m bay`);
    (w.skip ?? []).forEach((b, i) => bayOk(`${path}.skip[${i}]`, b));
  };
  win('windows', rec.windows);
  for (const [f, w] of Object.entries(rec.windowsByFloor ?? {})) { floorOk(`windowsByFloor.${f}`, Number(f)); win(`windowsByFloor.${f}`, w); }
  oneOf('cornice.type', rec.cornice?.type, CORNICES); colour('cornice.colour', rec.cornice?.colour);
  if (rec.cornice?.h !== undefined && !(rec.cornice.h >= 0.1 && rec.cornice.h <= 2.5)) bad('cornice.h', `must be 0.1 to 2.5 m, got ${rec.cornice.h}`);
  if (rec.parapet !== undefined && !(rec.parapet >= 0 && rec.parapet <= 3)) bad('parapet', `must be 0 to 3 m, got ${rec.parapet}`);
  if (rec.door) { if (rec.door.bay !== undefined) bayOk('door.bay', rec.door.bay); colour('door.colour', rec.door.colour); }
  if (rec.stoop) {
    if (rec.stoop.steps !== undefined && (!Number.isInteger(rec.stoop.steps) || rec.stoop.steps < 1 || rec.stoop.steps > 14)) bad('stoop.steps', `must be 1 to 14, got ${rec.stoop.steps}`);
    if (rec.shopfront) bad('stoop', 'a lot with a shopfront has its door at street level: drop stoop or shopfront');
  }
  if (rec.fireEscape) {
    bayOk('fireEscape.fromBay', rec.fireEscape.fromBay); bayOk('fireEscape.toBay', rec.fireEscape.toBay);
    if (rec.fireEscape.fromBay > rec.fireEscape.toBay) bad('fireEscape', 'fromBay is right of toBay');
    if (floors !== undefined && floors < 2) bad('fireEscape', 'a one-floor building has no fire escape');
    if (rec.fireEscape.fromFloor !== undefined) floorOk('fireEscape.fromFloor', rec.fireEscape.fromFloor);
  }
  if (rec.shopfront) {
    const s = rec.shopfront;
    if (typeof s.sign !== 'string' || !s.sign.trim()) bad('shopfront.sign', 'needs the invented parody wording');
    else if (s.sign.length > 28) bad('shopfront.sign', `${s.sign.length} letters: keep it to 28`);
    colour('shopfront.signBg', s.signBg); colour('shopfront.signFg', s.signFg); colour('shopfront.awning', s.awning); colour('shopfront.frame', s.frame);
    if (s.doorBay !== undefined) bayOk('shopfront.doorBay', s.doorBay);
  }
  (rec.ac ?? []).forEach(([f, b], i) => { floorOk(`ac[${i}]`, f); bayOk(`ac[${i}]`, b); });
  for (const k of ['soot', 'graffiti'] as const) { const v = rec.wear?.[k]; if (v !== undefined && !(v >= 0 && v <= 1)) bad(`wear.${k}`, `must be 0 to 1, got ${v}`); }
  (rec.roof ?? []).forEach((r, i) => oneOf(`roof[${i}]`, r, ROOFS));
  oneOf('side.left', rec.side?.left, SIDES); oneOf('side.right', rec.side?.right, SIDES);
  if (rec.gap && !(rec.gap.w >= 0.5 && rec.gap.w <= 12)) bad('gap.w', `must be 0.5 to 12 m, got ${rec.gap.w}`);
  if (rec.front && width !== undefined && Array.isArray(sh)) for (const m of validateFront(rec.front, width, (rec.baseH ?? 0) + sh.reduce((a, b) => a + b, 0) + (rec.parapet ?? 0.3))) bad('front', m);
  else if (rec.front && !Array.isArray(sh)) bad('front', 'give storeyH as a list, one height per floor');
  return e;
}

export const defaultBays = (width: number): number => Math.max(1, Math.min(12, Math.round(width / 2.1)));

/** fill a record from the lot's facts. Throws with every fault listed when the record is not valid. */
export function resolveFacade(rec: FacadeRecord, lot?: LotFacts): ResolvedFacade {
  const faults = validateFacade(rec, lot);
  if (faults.length) throw new Error(`facade record not valid:\n  ${faults.join('\n  ')}`);
  const floors = rec.floors ?? lot!.fl;
  const width = rec.width ?? lot!.lf;
  const depth = rec.depth ?? Math.max(6, Math.min(lot?.bd ?? 14, 30));
  const bays = rec.bays ?? defaultBays(width);
  const shop = rec.shopfront ?? null;
  const mat0 = rec.wall?.mat ?? (lot ? defaultWall(lot) : 'brick');
  const stoopy = !shop && (rec.stoop !== undefined || (mat0 === 'brownstone' && rec.baseH === undefined));
  const baseH = rec.baseH ?? (shop ? 0 : stoopy ? (rec.stoop?.steps ?? 8) * 0.19 : 0.3);
  // storey heights: given, or the roof height of open data shared out, or 3.3 m (4.0 for a shop floor)
  let hs: number[];
  if (Array.isArray(rec.storeyH)) hs = rec.storeyH.slice();
  else if (typeof rec.storeyH === 'number') hs = new Array<number>(floors).fill(rec.storeyH);
  else {
    const rf = lot?.rf && lot.rf > 0 ? lot.rf : 0;
    const each = rf ? Math.max(2.7, Math.min(4.2, (rf - baseH) / floors)) : 3.3;
    hs = new Array<number>(floors).fill(each);
    if (shop && !rf) hs[0] = 4.0;
  }
  const pitch = width / bays;
  const levels: ResolvedFloor[] = [];
  let y = baseH;
  for (let f = 0; f < floors; f++) {
    const band = (rec.bands ?? []).find((b) => f >= b.from && f <= b.to);
    const ws: WindowSpec = { ...(rec.windows ?? {}), ...(rec.windowsByFloor?.[f] ?? {}) };
    const h = hs[f];
    const mat = band?.mat ?? mat0;
    levels.push({
      y0: y, h, mat, colour: (band ? band.colour : rec.wall?.colour) ?? null,
      win: {
        type: ws.type ?? 'flat',
        w: Math.min(ws.w ?? (mat === 'brownstone' ? 1.15 : 1.0), pitch - 0.25),
        h: Math.min(ws.h ?? (mat === 'brownstone' ? 2.2 : 1.7), h - 1.0),
        lintel: ws.lintel ?? (mat === 'brick' || mat === 'brownstone' ? 'stone' : 'none'),
        sill: ws.sill ?? true,
        skip: ws.skip ?? [],
      },
    });
    y += h;
  }
  const cType = rec.cornice?.type ?? (mat0 === 'brownstone' ? 'bracketed' : 'plain');
  const door = shop ? null : { bay: rec.door?.bay ?? (bays > 1 ? bays - 1 : 0), w: rec.door?.w ?? 1.1, h: rec.door?.h ?? 2.5, colour: rec.door?.colour ?? null };
  return {
    bbl: rec.bbl, floors, bays, width, depth, baseH, height: y,
    levels,
    cornice: { type: cType, h: rec.cornice?.h ?? (cType === 'bracketed' ? 0.9 : 0.5), proud: rec.cornice?.proud ?? (cType === 'bracketed' ? 0.55 : 0.3), colour: rec.cornice?.colour ?? null },
    parapet: rec.parapet ?? (cType === 'none' ? 0.6 : 0.3),
    door,
    stoop: door && baseH > 0.25 ? { steps: rec.stoop?.steps ?? Math.max(1, Math.round(baseH / 0.19)), w: rec.stoop?.w ?? 1.7, railing: rec.stoop?.railing ?? baseH > 0.8 } : null,
    fireEscape: rec.fireEscape ? { fromBay: rec.fireEscape.fromBay, toBay: rec.fireEscape.toBay, fromFloor: rec.fireEscape.fromFloor ?? 1 } : null,
    shopfront: shop ? { sign: shop.sign.trim(), signBg: shop.signBg ?? '#22303a', signFg: shop.signFg ?? '#f1e9d2', awning: shop.awning ?? '', gate: shop.gate ?? false, frame: shop.frame ?? '#2a2a2c', doorBay: shop.doorBay ?? bays - 1 } : null,
    ac: (rec.ac ?? []).slice(),
    wear: { soot: rec.wear?.soot ?? 0.15, graffiti: rec.wear?.graffiti ?? 0 },
    roof: (rec.roof ?? []).slice(),
    side: { left: rec.side?.left ?? 'party', right: rec.side?.right ?? 'party' },
    front: rec.front ?? null, gap: rec.gap ?? null,
  };
}
