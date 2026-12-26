/**
 * Mixed-use: a shop-front ground floor under recessed brick flats.
 *
 * Ground floor (this file, "S4"): piers, bulkhead, glazing either side of a set-back door (or one continuous run
 * with a diagonal corner door on corner lots), roll-gate housing and an optional lowered gate, a sloped awning with a
 * scalloped valance and a lit sign box above it, window stickers (ATM, EBT, lotto, OPEN neon). Everything below
 * y = GROUND_FLOOR_H. Corner lots wrap the corner: the shop front turns onto the cross street (glazing, awning and
 * sign on both faces) around a chamfered entrance.
 *
 * Above y = GROUND_FLOOR_H (upperFloors): recessed brick flats (stone sills, AC units, awnings), bracketed cornice,
 * roof clutter, rear fire escapes. B3 owns the upper-floor look; the hand-off is the single `upperFloors` call.
 *
 * Textures. Awnings and sign boxes are painted onto shared atlas sheets (one material per sheet, so every
 * storefront in the city costs a handful of draw calls instead of two per shop), each tile sized from the real
 * geometry it covers at one density across and down (storefront-art.ts: PX_PER_M), so type and icons are true to
 * shape. Without a canvas (unit tests, no DOM) the old fixed MaterialLibrary awning/sign is used instead.
 *
 * Night. Sign boxes and stickers are emissive after dark; roll gates drop on a deterministic subset of shops after
 * 22:00. Both follow `setStorefrontHour(hour)` (wire it next to the day/night update); light on/off also follows
 * MaterialLibrary.setNight on its own.
 */
import * as THREE from 'three';
import { Rng } from '@/core/Rng';
import { createCanvas } from '@/textures/canvas';
import { canvasReleased, releaseCanvasAfterUpload, texScale, texSize } from '@/textures/texTier';
import type { Painter } from '@/textures/canvas';
import { awningSlopePainter, awningValancePainter, signPainter, stickerAtlasPainter, type SignStyle } from '@/textures/painters/signage';
import {
  STICKER_ATLAS, STICKER_SLOTS, cuisineOf, layoutAwning, ppmFor, storefrontName, storefrontSignCopy,
  type AwningStyle, type Cuisine, type StickerKind, type StoreKind,
} from '@/textures/painters/storefront-art';
import type { Archetype as PoiArchetype, IMaterialLibrary, Lot } from '@/world/types';
import { SHOP_TYPES, shopTradeCode, typeOfArchetype, typesOfKind, type DressingKind, type ShopType } from '@/world/shops/shopTypes';
import { pickShopType, shopIdentity } from '@/world/shops/shopNames';
import { addShopDressing } from '@/world/shops/shopDressing';
import { FAMILY_SHOPS } from '@/world/shops/familyShops';
import { SIGN_POOL, SIGN_SHAPE } from '@/world/shops/signStyles';
import { LIT_KINDS, PALETTES, fade, letteringOf, paintShopSign, type SignArt, type SignKind } from '@/textures/painters/signKinds';
import { FACES, loadSignFonts, signFontsReady } from '@/textures/painters/signFonts';
import { bayCentres, buildUpperFloors, familyMats, sideWallFrame, tipped, wallWithHoles, windows } from './facade';
import type { Hole, LotBatch, LotCtx, LotOutput, RectOpt, V3 } from './facade';

export type { Cuisine, StoreKind };

// ---------------------------------------------------------------------------------------------- dimensions (m)

/** Ground floor slab-to-slab height: everything below is the shop front, everything above belongs to the flats. */
export const GROUND_FLOOR_H = 4.0;
const GROUND_H = GROUND_FLOOR_H;
/** Top of the shop opening (glass, gate housing underside). */
export const SHOP_H = 3.0;
const PIER = 0.45;
/** Awning: height of its wall edge, projection, drop of the fold, valance height, mesh scallop depth, underside rise. */
export const AWN_Y = SHOP_H + 0.7;
export const AWN_OUT = 1.5;
const AWN_DROP = 0.4;
export const AWN_VAL = 0.34;
const AWN_SCALLOP = 0.13;
const AWN_UNDER = 0.5;
/** Extra rows below the valance text that the mesh scallops sample (colour and grime only). */
const AWN_FRINGE = 0.035;
/** Length of the awning's sloped top face. */
export const AWN_SLOPE = Math.hypot(AWN_OUT, AWN_DROP);
/** Sign box: bottom, face height, projection (lightbox) and frame width. */
const SIGN_Y0 = AWN_Y + 0.15;
export const SIGN_H = 0.7;
const SIGN_D = 0.3;
const BOARD_D = 0.1;
const SIGN_F = 0.07;
/** Corner chamfer (each leg). */
export const CORNER_CUT = 1.5;
const BACK_BY = 0.6;
/** how far the shop glazing sits behind the wall plane (SURFACES3): the opening gets reveals, a stone sill and a soffit that catch the sun and cast a shadow */
const SHOP_RECESS = 0.2;
/** Awning density on the atlas: valance (text) and slope (decoration, rarely seen close up). */
const AWN_VAL_PPM_FULL = 100;
const AWN_SLOPE_PPM_FULL = 28;
const awnValPpm = (): number => AWN_VAL_PPM_FULL * ATLAS_SCALE();
const awnSlopePpm = (): number => AWN_SLOPE_PPM_FULL * ATLAS_SCALE();
/** Width of the shared plain awning piece that fills either side of the lettering. */
const PLAIN_W = 1.5;
const SIGN_PPM_FULL = 80;
/** IPHONE: pixels per metre follow the tier (texTier.ts 'atlas': half on the phone tier), so the sheets are a quarter of the pixels there. */
const ATLAS_SCALE = (): number => texScale('atlas');
/** Lightbox face widths (m): boxes snap to a class so the same copy is one shared tile. */
const SIGN_CLASSES = [2.4, 3.4, 4.6, 6.0, 7.6, 9.4, 11.4] as const;
const LIGHTBOX_NIGHT = 0.55; // L9 limit: lightbox emissiveIntensity x texel <= 0.55 (night bloom threshold 0.9)
const STICKER_NIGHT = 0.55;

// ---------------------------------------------------------------------------------------------- storefront spec

export interface StorefrontSpec {
  kind: StoreKind;
  cuisine: Cuisine | null;
  /** parody sign copy ('MAIN LINE  ·  second line'); never a real business. Printed on the awning. */
  name: string;
  /** what the lit box says: the trade ("DELI & GROCERY ..."), or `name` itself for hand-authored shops */
  signCopy: string;
  awningColor: string;
  /** hour the gate comes down: 22, 22.5, 23, 24 or 25 (= 1 am); null = open all night */
  closesAt: number | null;
  /** gate down all day (closed down shop): no lit sign */
  shuttered: boolean;
  /** floors above the ground floor, when the data says */
  floorsAbove: number | null;
  /** STORES2: the trade (shops/shopTypes.ts); drives sign colours, window decals, fascia style and sidewalk dressing */
  shopType?: ShopType;
  /** the short joke under the name (also on the awning after the dot) */
  tagline?: string;
  /** lit-box letters and ground, when the type sets them */
  signColors?: readonly [string, string];
  /** window decals this trade wears (replaces the store kind's default set) */
  stickerSet?: readonly StickerKind[];
  /** hand-painted board instead of a lit box */
  fascia?: boolean;
  dressing?: readonly DressingKind[];
  /** SIGNS2: the kind of sign and its colourway (unset for the hand-made POI shops: the classic light box over an awning) */
  signKind?: SignKind;
  signPal?: number;
  signAwning?: boolean;
}

/**
 * What the lot generator hands over per mixed-use lot (schema v2 `storefront`, carried as `lot.spec.storefront`). Read
 * defensively: a bare archetype string, or an object with any of these fields.
 */
export interface StorefrontInput {
  archetype?: string;
  kind?: string;
  cuisine?: Cuisine;
  name?: string;
  sign?: string;
  awningColor?: string;
  closesAt?: number | null;
  open24?: boolean;
  shuttered?: boolean;
}

const KIND_ALIASES: Record<string, { kind: StoreKind; cuisine?: Cuisine }> = {
  bodega: { kind: 'bodega' }, corner: { kind: 'bodega' }, grocery: { kind: 'bodega' }, deli: { kind: 'deli' },
  laundromat: { kind: 'laundromat' }, laundry: { kind: 'laundromat' },
  barber: { kind: 'barber' }, barbershop: { kind: 'barber' },
  liquor: { kind: 'liquor' }, pharmacy: { kind: 'pharmacy' }, daycare: { kind: 'daycare' },
  restaurant: { kind: 'restaurant' }, caribbean: { kind: 'restaurant', cuisine: 'caribbean' },
  soul: { kind: 'restaurant', cuisine: 'soul' }, soulfood: { kind: 'restaurant', cuisine: 'soul' },
  chinese: { kind: 'restaurant', cuisine: 'chinese' }, takeout: { kind: 'restaurant', cuisine: 'chinese' }, pizza: { kind: 'restaurant' },
  cellphone: { kind: 'cellphone' }, phone: { kind: 'cellphone' }, wireless: { kind: 'cellphone' },
  church: { kind: 'church' }, storefrontchurch: { kind: 'church' },
  generic: { kind: 'generic' }, braiding: { kind: 'generic' }, dollar: { kind: 'generic' }, funeral: { kind: 'generic' },
  autorepair: { kind: 'generic' }, condo: { kind: 'generic' },
};

function aliasOf(s: string | undefined): { kind: StoreKind; cuisine?: Cuisine } | null {
  if (!s) return null;
  return KIND_ALIASES[s.toLowerCase().replace(/[^a-z]/g, '')] ?? null;
}

/** The per-lot spec as far as the shop front cares (B3's LotSpec: `storefront` is D1's StorefrontKind, `floors` counts storeys). */
interface SpecLike { storefront?: string | StorefrontInput; floors?: number; family?: string }
type LotWithSpec = Lot & { spec?: SpecLike };

function readInput(lot: Lot, spec?: SpecLike | null): StorefrontInput | null {
  const sf = (spec ?? (lot as LotWithSpec).spec)?.storefront;
  if (!sf) return null;
  return typeof sf === 'string' ? { archetype: sf } : sf;
}

const CORNER_WEIGHTS: readonly (readonly [StoreKind, number])[] = [
  ['bodega', 46], ['deli', 8], ['liquor', 9], ['laundromat', 7], ['pharmacy', 6], ['cellphone', 6], ['restaurant', 12], ['generic', 6],
];
const MID_WEIGHTS: readonly (readonly [StoreKind, number])[] = [
  ['bodega', 10], ['deli', 10], ['laundromat', 9], ['barber', 14], ['liquor', 4], ['pharmacy', 3], ['daycare', 6],
  ['restaurant', 16], ['cellphone', 10], ['church', 6], ['generic', 12],
];

function weighted(table: readonly (readonly [StoreKind, number])[], r: number): StoreKind {
  let total = 0;
  for (const [, w] of table) total += w;
  let x = r * total;
  for (const [k, w] of table) {
    x -= w;
    if (x < 0) return k;
  }
  return table[table.length - 1][0];
}

const AWNING_COLORS: Record<StoreKind, readonly string[]> = {
  bodega: ['#d62828', '#f1c232', '#1d6fa5', '#1f7a3a'],
  deli: ['#d62828', '#1f7a3a', '#f1c232'],
  laundromat: ['#1d6fa5', '#2a9d8f', '#3a6ea5'],
  barber: ['#111111', '#c4161c', '#1d3f8f'],
  liquor: ['#111111', '#4a1d2e', '#1b2a4a'],
  pharmacy: ['#0a7f5a', '#1b6aa5'],
  daycare: ['#ff7eb3', '#ffd400', '#4caf50', '#42a5f5'],
  restaurant: ['#c8102e', '#f7d708', '#1f7a3a', '#e07b00'],
  cellphone: ['#2b3a55', '#7a3cff', '#0d8fa5'],
  church: ['#5a2d82', '#2d1747'],
  generic: ['#27303a', '#8a3b2e', '#2f6f4f', '#444444'],
};

const SIGN_COLORS: Record<StoreKind, readonly [string, string]> = {
  bodega: ['#161616', '#f5f0e0'], deli: ['#161616', '#f5f0e0'], laundromat: ['#0d3b66', '#ffffff'], barber: ['#111111', '#f5f0e0'],
  liquor: ['#161616', '#f5f0e0'], pharmacy: ['#0b3d2e', '#e9fff4'], daycare: ['#1b4f8f', '#fff6d6'], restaurant: ['#2a1210', '#fff1c8'],
  cellphone: ['#14192a', '#e8f6ff'], church: ['#2d1747', '#f2e6c9'], generic: ['#1d2328', '#f0ece0'],
};

/** Gate-down hours, by kind. null in the list = 24 h shop. */
const CLOSING: Record<StoreKind, readonly (number | null)[]> = {
  bodega: [null, null, 25, 24, null, 25], deli: [22.5, 23, 24], laundromat: [22, 22.5, 23], barber: [22, 22, 22.5],
  liquor: [23, 24, 23], pharmacy: [22, 22.5], daycare: [], restaurant: [22.5, 23, 24, 25], cellphone: [22, 22.5, 23],
  church: [], generic: [22, 22.5],
};

/** Parody storefront for a lot: from the lot generator's spec, else the lot's POI, else a deterministic pick. */
export function resolveStorefront(lot: Lot, lotSpec?: SpecLike | null, cornerLot = lot.corner): StorefrontSpec {
  const r = new Rng(Rng.hash(`${lot.id}:storefront`));
  const input = readInput(lot, lotSpec);
  const poi = lot.poi;
  let kind: StoreKind | null = null;
  let cuisine: Cuisine | null = input?.cuisine ?? null;
  const fromInput = aliasOf(input?.archetype ?? input?.kind);
  if (fromInput) {
    kind = fromInput.kind;
    cuisine = cuisine ?? fromInput.cuisine ?? null;
  } else if (poi) {
    const a = aliasOf(poi.archetype as PoiArchetype);
    if (a) {
      kind = a.kind;
      cuisine = cuisine ?? a.cuisine ?? null;
    }
  }
  const roll = r.next();
  if (!kind) kind = weighted(cornerLot ? CORNER_WEIGHTS : MID_WEIGHTS, roll);
  const h = Rng.hash(lot.id);
  // The `sign` text the WBURG import wrote into data lots was never checked against real shops: it is a hint for the trade
  // only, and the sign says what the shops generator says. An explicit `name` and the 15 hand-made POIs keep their own text.
  // SIGNS2: the owner's New Fresh Deli family trades on a few ordinary lots (shops/familyShops.ts)
  const family = poi ? undefined : FAMILY_SHOPS[lot.id];
  if (family) { kind = SHOP_TYPES[family.type].kind; cuisine = null; }
  const fixedName: string | undefined = family ? `${family.name}  ·  ${family.tagline}` : poi?.sign ?? input?.name ?? (poi ? input?.sign : undefined);
  const authored = !!fixedName;
  // STORES2: the trade. A hand-authored shop keeps its own name and takes the look of its archetype; a generated one
  // picks a trade of its store kind (a "restaurant" lot becomes a pizzeria, a takeout, a jerk kitchen, a wing shop or a
  // halal grill; a "generic" lot a dollar store, a braider, a hardware store, ...) and a parody name to match.
  let shopType: ShopType | null = family ? family.type : typeOfArchetype(input?.archetype ?? input?.kind ?? (poi ? String(poi.archetype) : undefined));
  // a plain bodega, deli or liquor hint is only a store kind: the block gets the mix (corner grocery with a fruit stand, bakery,
  // coffee shop, bar) unless the shop is a hand-made POI
  const broad = shopType === 'bodega' || shopType === 'deli' || shopType === 'liquor';
  if (!family && (!shopType || SHOP_TYPES[shopType].kind !== kind || (broad && !poi && !authored))) {
    let cands = typesOfKind(kind).map((i) => ({ type: i.type, weight: i.weight }));
    if (kind === 'restaurant' && cuisine) cands = cands.filter((c) => SHOP_TYPES[c.type].cuisine === cuisine);
    shopType = cands.length ? pickShopType(cands, lot.id) : null;
  }
  if (kind === 'restaurant') cuisine = shopType ? SHOP_TYPES[shopType].cuisine : (cuisine ?? 'caribbean');
  const id = shopType ? shopIdentity(shopType, lot.id) : null;
  const text = fixedName ?? id?.name ?? storefrontName(kind, h >>> 3, cuisine);
  if (kind === 'restaurant' && !cuisine && authored) cuisine = cuisineOf(text);
  const signCopy = authored ? text : kind === 'church' || kind === 'daycare' ? text : id?.signCopy ?? storefrontSignCopy(kind, h >>> 11, cuisine);
  const info = shopType ? SHOP_TYPES[shopType] : null;
  const colors = info?.awning ?? AWNING_COLORS[kind];
  // un-authored shops colour their awning from the name, so one name is one shared texture tile
  const awningColor = input?.awningColor ?? poi?.awningColor ?? colors[Rng.hash(text) % colors.length];
  const opts = CLOSING[kind];
  let closesAt: number | null = opts.length ? opts[r.int(0, opts.length - 1)] : null;
  if (input && 'closesAt' in input) closesAt = input.closesAt ?? null;
  if (input?.open24) closesAt = null;
  // a few mid-block shops are closed down for good
  const shuttered = family ? false : input?.shuttered ?? (!cornerLot && !poi && kind !== 'church' && r.chance(0.07));
  const fl = (lotSpec ?? (lot as LotWithSpec).spec)?.floors;
  return {
    kind, cuisine, name: text, signCopy, awningColor, closesAt, shuttered, floorsAbove: typeof fl === 'number' && fl >= 2 ? Math.min(5, Math.round(fl) - 1) : null,
    shopType: shopType ?? undefined, tagline: family?.tagline ?? (authored ? undefined : id?.tagline), signColors: info?.sign, stickerSet: info?.stickers, fascia: info?.fascia,
    dressing: family?.neonBox ? ['sandwichBoard', 'crates'] : info?.dressing,
    ...(poi ? {} : signOf(lot, kind, text, shopType ?? undefined, shuttered, family)),
  };
}

/** SIGNS2: a closed-down shop keeps only its old painted board; otherwise the lot's assigned kind, or one from its id */
function signOf(lot: Lot, kind: StoreKind, text: string, type: ShopType | undefined, shuttered: boolean, family: { sign: SignKind; pal: number } | undefined): { signKind: SignKind; signPal: number; signAwning: boolean } {
  const h = Rng.hash(`${lot.id}:sign`) >>> 0;
  const pool = SIGN_POOL[type ?? 'bodega'];
  const signKind: SignKind = family?.sign ?? (shuttered ? 'painted' : lot.signStyle?.kind ?? pool[h % pool.length]);
  // SIGNS3: an awning on about half the shops: the awning kind, and four in nine of the rest (never under a plank fascia)
  const signAwning = kind !== 'church' && (lot.signStyle?.awning ?? (signKind === 'awning'
    || (!family && !shuttered && signKind !== 'planks' && (Rng.hash(`${lot.id}:awning`) >>> 3) % 9 < 4)));
  return { signKind, signPal: family?.pal ?? lot.signStyle?.pal ?? (h >>> 8) % PALETTES[signKind].length, signAwning };
}

/**
 * SIGNS2: give every shop of a run of lots its kind of sign so that two shops next to each other along a face never wear the same
 * one. Deterministic from the lots alone (a face's lots always arrive together: a block is placed whole).
 */
export function dressSigns(lots: readonly Lot[], specOf: (l: Lot) => SpecLike | undefined = (l) => (l as LotWithSpec).spec): void {
  const faces = new Map<string, Lot[]>();
  for (const l of lots) {
    if (l.type !== 'mixeduse') continue;
    const key = `${l.blockId}|${l.side}`;
    const list = faces.get(key);
    if (list) list.push(l); else faces.set(key, [l]);
  }
  for (const list of faces.values()) {
    // the hand-made POI shops keep their light box and are only counted as neighbours
    const d = list[0];
    const dx = d.frontB.x - d.frontA.x, dz = d.frontB.z - d.frontA.z;
    list.sort((a, b) => a.frontA.x * dx + a.frontA.z * dz - (b.frontA.x * dx + b.frontA.z * dz) || (a.id < b.id ? -1 : 1));
    let prev: SignKind | null = null, prev2: SignKind | null = null, prevPal = -1;
    for (let i = 0; i < list.length; i++) {
      const lot = list[i];
      lot.signStyle = undefined;
      const sf = resolveStorefront(lot, specOf(lot));
      const next = list[i + 1] && !list[i + 1].poi ? FAMILY_SHOPS[list[i + 1].id]?.sign : undefined;
      let kind = sf.signKind;
      let pal = sf.signPal;
      if (!sf.signKind) { kind = 'lightbox'; pal = 0; }
      else if (!FAMILY_SHOPS[lot.id] && !sf.shuttered) {
        const pool = SIGN_POOL[sf.shopType ?? 'bodega'];
        const at = (Rng.hash(`${lot.id}:sign`) >>> 0) % pool.length;
        const order = [...pool.slice(at), ...pool.slice(0, at), 'painted' as const, 'gold' as const, 'letters' as const];
        kind = order.find((c) => c !== prev && c !== prev2 && c !== next) ?? order.find((c) => c !== prev && c !== next) ?? kind;
        pal = (Rng.hash(`${lot.id}:pal`) >>> 0) % PALETTES[kind!].length;
        if (pal === prevPal) pal = (pal! + 1) % PALETTES[kind!].length;
        lot.signStyle = { kind: kind!, pal: pal! };
      }
      prev2 = prev; prev = kind!; prevPal = pal!;
    }
  }
}

// ---------------------------------------------------------------------------------------------- plan (pure layout)

/** [a, b] distances along a face, measured from the corner end (corner lots) or the left end (mid-block). */
export interface Run { a: number; b: number }
export type CornerSide = 'left' | 'right' | null;
export type Tile = 'cream' | 'green' | 'black' | 'navy';

export interface PlannedSticker { kind: StickerKind; face: 'front' | 'side'; at: number; y: number }

export interface StorefrontPlan {
  spec: StorefrontSpec;
  W: number;
  D: number;
  cs: CornerSide;
  corner: boolean;
  /** logical X runs from the corner end; the world x is W - X when true */
  mirror: boolean;
  cut: number;
  /** mid-block set-back door alcove (front), null on corner lots (diagonal corner door instead) */
  door: Run | null;
  /** front glazing runs */
  glass: Run[];
  /** cross-street glazing run (Z measured from the corner), corner lots only */
  sideGlass: Run | null;
  awning: { front: Run; side: Run | null } | null;
  sign: { front: Run; side: Run | null; lit: boolean; depth: number; height: number };
  stickers: PlannedSticker[];
  grille: boolean;
  tile: Tile;
  upper: number;
}

const TILE_OF: Record<StoreKind, readonly Tile[]> = {
  bodega: ['green', 'black', 'navy'], deli: ['cream', 'green'], laundromat: ['cream', 'navy'], barber: ['black', 'cream'],
  liquor: ['black', 'navy'], pharmacy: ['cream', 'green'], daycare: ['cream'], restaurant: ['black', 'cream', 'green'],
  cellphone: ['black', 'navy'], church: ['navy', 'black'], generic: ['green', 'navy', 'cream', 'black'],
};

const STICKER_SETS: Record<StoreKind, readonly StickerKind[]> = {
  bodega: ['open', 'atm', 'ebt', 'lotto', 'camera'],
  deli: ['open', 'ebt', 'camera'],
  laundromat: ['open', 'noloiter'],
  barber: ['open'],
  liquor: ['open', 'lotto', 'atm', 'noloiter'],
  pharmacy: ['open', 'camera'],
  daycare: [],
  restaurant: ['menu', 'open'],
  cellphone: ['open', 'camera'],
  church: [],
  generic: ['open'],
};

function runLen(r: Run): number {
  return r.b - r.a;
}

/** Posts every ~2 m inside a glazing run (not at its ends). */
function postsOf(run: Run): number[] {
  const n = Math.max(1, Math.round(runLen(run) / 2.0));
  const out: number[] = [];
  for (let i = 1; i < n; i++) out.push(run.a + (runLen(run) * i) / n);
  return out;
}

/**
 * Pure layout of a shop front for a lot of width W and depth D (no geometry): glazing runs, door, awning and sign
 * spans, stickers, tile colour. Deterministic from (spec, W, D, corner side, rng). Corner lots (cs set) get a
 * chamfered corner door, a cross-street glazing run and a second awning/sign span.
 */
export function planStorefront(spec: StorefrontSpec, W: number, D: number, cs: CornerSide, rng: Rng, nUp = 2): StorefrontPlan {
  const corner = cs !== null;
  const mirror = cs === 'right';
  const kind = spec.kind;
  const cut = corner ? CORNER_CUT : 0;
  // SIGNS2: most kinds hang right over the opening with no awning. A spec with no kind is the classic box over an awning.
  const sk = spec.signKind;
  const classicLit = kind !== 'church' && kind !== 'daycare' && !spec.shuttered && !spec.fascia;
  const keepsAwning = sk ? !!spec.signAwning : kind !== 'church';
  const lit = sk ? !spec.shuttered && LIT_KINDS.has(sk) : classicLit;
  const sign: StorefrontPlan['sign'] = {
    front: corner ? { a: -SIGN_D, b: W - 0.3 } : { a: 0.3, b: W - 0.3 },
    side: null,
    lit,
    depth: sk ? SIGN_SHAPE[sk].depth : lit ? SIGN_D : BOARD_D,
    height: !sk ? SIGN_H : sk === 'awning' ? 0 : keepsAwning ? Math.max(SIGN_H, Math.min(0.82, SIGN_SHAPE[sk].h)) : SIGN_SHAPE[sk].h,
  };
  let door: Run | null = null;
  let glass: Run[];
  let sideGlass: Run | null = null;
  let awning: StorefrontPlan['awning'] = !keepsAwning ? null : { front: corner ? { a: 0, b: W - 0.15 } : { a: 0.15, b: W - 0.15 }, side: null };
  if (corner) {
    glass = [{ a: cut + 0.06, b: W - PIER }];
    const ls = Math.min(cut + 0.06 + Math.min(6, Math.max(3, D * 0.4)), D - 2.5);
    sideGlass = { a: cut + 0.06, b: ls };
    sign.side = { a: 0, b: ls + 0.3 };
    if (awning) awning = { front: awning.front, side: { a: 0, b: ls + 0.3 } };
  } else {
    const aw = 1.3;
    const doorLeft = rng.chance(0.5);
    const ax0 = doorLeft ? PIER + 0.05 : W - PIER - aw - 0.05;
    door = { a: ax0, b: ax0 + aw };
    glass = [];
    for (const [xa, xb] of [[PIER, door.a], [door.b, W - PIER]] as const) if (xb - xa >= 0.6) glass.push({ a: xa, b: xb });
  }
  const tiles = TILE_OF[kind];
  const tile = tiles[rng.int(0, tiles.length - 1)];
  const grille = !corner && kind !== 'church' && kind !== 'daycare' && rng.chance(0.3);

  // window stickers: biggest first, front glazing nearest the door/corner first; corner shops put every other one on the side
  const stickers: PlannedSticker[] = [];
  const pool = [...(spec.stickerSet ?? STICKER_SETS[kind])];
  if (spec.closesAt === null && (kind === 'bodega' || kind === 'deli' || kind === 'liquor')) pool.splice(1, 0, 'h24');
  if (spec.shuttered) pool.length = 0;
  const cursor = { front: 0.45, side: 0.45 };
  pool.forEach((sk, i) => {
    const slot = STICKER_SLOTS[sk];
    const onSide = sideGlass !== null && i % 2 === 1;
    const runs = onSide ? [sideGlass as Run] : glass;
    const run = runs[0];
    if (!run) return;
    const c = onSide ? cursor.side : cursor.front;
    if (c + slot.wM > runLen(run) - 0.15) return;
    const y = sk === 'open' ? 2.3 : sk === 'menu' ? 1.5 : 1.35 + (i % 3) * 0.28;
    stickers.push({ kind: sk, face: onSide ? 'side' : 'front', at: run.a + c + slot.wM / 2, y });
    if (onSide) cursor.side += slot.wM + 0.12;
    else cursor.front += slot.wM + 0.12;
  });
  return { spec, W, D, cs, corner, mirror, cut, door, glass, sideGlass, awning, sign, stickers, grille, tile, upper: nUp };
}

// ---------------------------------------------------------------------------------------------- night schedule

/** True between 19:30 and 06:00 (same as the game clock). */
export function isNightHour(hour: number): boolean {
  const h = ((hour % 24) + 24) % 24;
  return h >= 19.5 || h < 6;
}

/** Is a shop that closes at `closesAt` (22..25, 25 = 1 am; null = 24 h) shuttered at `hour`? Reopens at 06:00. */
export function isStoreClosed(closesAt: number | null, hour: number): boolean {
  if (closesAt === null) return false;
  const h = ((hour % 24) + 24) % 24;
  const t = h < 6 ? h + 24 : h;
  return t >= closesAt && t < 30;
}

// ---------------------------------------------------------------------------------------------- material kit

/** [u0, v0, u1, v1] with v1 the top row of the tile. */
export type UvRect = readonly [number, number, number, number];

/** One rect of an atlas sheet and the material of that sheet. */
export interface Piece { mat: THREE.Material; uv: UvRect }

/**
 * An awning is lettered in the middle and plain either side: `valance`/`slope` carry the name, icons and slope art over
 * `textW` metres; `plainValance`/`plainSlope` are one shared piece per colour and style (`plainW` metres) that fills the
 * rest. Textures are keyed by (colour, name), never by frontage width, so a name is one tile wherever it hangs.
 */
export interface AwningTile {
  textW: number;
  valance: Piece;
  slope: Piece;
  plainValance: Piece;
  plainSlope: Piece;
  plainW: number;
  /** flat colour rows (underside, caps, scallop tips) */
  fringe: Piece;
  /** true: the lettered piece spans the whole run (fixed-size library awning); the plain pieces are unused */
  full: boolean;
}
export interface SignTile { mat: THREE.Material; uv: UvRect; /** face width the tile was painted for (m) */ widthM: number }

export interface TileRecord {
  kind: 'awning-valance' | 'awning-slope' | 'sign' | 'board';
  text: string;
  /** metres covered by the tile */
  widthM: number;
  heightM: number;
  /** painted pixels */
  w: number;
  h: number;
}

interface Sheet {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  tex: THREE.CanvasTexture;
  mat: THREE.MeshStandardMaterial;
  x: number;
  y: number;
  rowH: number;
  /** SLOWDOWN: streamed blocks that hold a tile of this sheet (see `storefrontStreaming`) */
  refs: number;
  /** used by something that never reports back (boot buildings of the grid map, tools): the sheet is kept for good */
  pinned: boolean;
}

/**
 * SLOWDOWN (24 Dec): sheets used to be kept for ever. The real map paints new awnings and signs on every new street, so a long
 * drive piled up sheets (measured: 5 -> 19 sheets of 2048 x 1024 over 4.8 km, an 8 MB canvas plus the GPU copy each) that were never
 * given back. Now the building streamer names an owner (a block) while it builds; every tile placed or reused then counts for that
 * owner, and when the block is dropped (`releaseStorefrontUse`) a sheet no block holds is freed and its tiles forgotten: they are
 * painted again if the player comes back. Anything built with no owner named pins its sheets, as before.
 */
let streamOwner: object | null = null;
const ownerSheets = new WeakMap<object, Set<Sheet>>();
const sheetOf = new WeakMap<THREE.Material, { sheet: Sheet; atlas: Atlas }>();
/** the streamer brackets a block's build with this (owner = the block; null ends the bracket) */
export function storefrontStreaming(owner: object | null): void { streamOwner = owner; }
/** a block was dropped: its tiles no longer count, and sheets nobody holds are freed */
export function releaseStorefrontUse(owner: object): void {
  const set = ownerSheets.get(owner);
  if (!set) return;
  ownerSheets.delete(owner);
  for (const sh of set) { sh.refs--; sheetOf.get(sh.mat)?.atlas.collect(sh); }
}
/**
 * A cached tile is reused by a streamed block only from the newest few sheets of its atlas; from an older one it is painted again
 * on the sheet being filled. Old sheets so gain no new users and are freed as the blocks that hold them are left behind: without
 * this, one shop name repeated across the map kept a sheet alive from each part of the city.
 */
export const SHEETS_REUSED = 2;
function reusable(mat: THREE.Material): boolean {
  const e = sheetOf.get(mat);
  if (!e || !streamOwner || e.sheet.pinned) return true;
  if (ownerSheets.get(streamOwner)?.has(e.sheet)) return true; // this block already holds the sheet
  return e.atlas.sheets.indexOf(e.sheet) >= e.atlas.sheets.length - SHEETS_REUSED;
}
/** count a use of the sheet behind `mat` for the block being built (or pin it when nobody is named) */
function touch(mat: THREE.Material): void {
  const e = sheetOf.get(mat);
  if (!e) return;
  if (!streamOwner) { e.sheet.pinned = true; return; }
  let set = ownerSheets.get(streamOwner);
  if (!set) ownerSheets.set(streamOwner, (set = new Set()));
  if (!set.has(e.sheet)) { set.add(e.sheet); e.sheet.refs++; }
}

const SHEET_W_FULL = 2048;
const SHEET_H_FULL = 1024;
const sheetW = (): number => texSize(SHEET_W_FULL, 'atlas');
const sheetH = (): number => texSize(SHEET_H_FULL, 'atlas');
/** The real map streams storefronts after the first frame, so its sheets keep their canvases. */
const keepSheetCanvases = (): boolean => keepAlways || (typeof location !== 'undefined' && /[?&]map=real\b/.test(location.search));
/** SPEED2: the streamer asks for this itself: the real map is the default, so the URL alone does not say which map runs */
let keepAlways = false;
export function keepStorefrontCanvases(): void { keepAlways = true; }
/**
 * SPEED2: a sheet is several megabytes and goes up whole, so while a streamed block is being built (one lot per step, many frames)
 * the sheets it paints on are only marked; `flushSheetUploads` sends each once, when the block is about to be shown.
 */
let holding = false;
const held = new Set<THREE.Texture>();
export function holdSheetUploads(on: boolean): void { holding = on; }
export function flushSheetUploads(): void { for (const t of held) t.needsUpdate = true; held.clear(); }
const SHEET_PAD = 4;

type CanvasFactory = (w: number, h: number) => HTMLCanvasElement;
let canvasOverride: CanvasFactory | null | undefined;

/** Tests inject a fake canvas factory (or null to force the no-canvas fallback); undefined restores the default. */
export function setStorefrontCanvasFactory(f: CanvasFactory | null | undefined): void {
  canvasOverride = f;
  KITS.clear();
}

function defaultFactory(): CanvasFactory | null {
  if (canvasOverride !== undefined) return canvasOverride;
  return typeof document === 'undefined' ? null : createCanvas;
}

/** Shelf-packed texture sheets; every sheet has one material. */
class Atlas {
  readonly sheets: Sheet[] = [];
  /** sheets made so far (names stay unique after one is freed) */
  private made = 0;
  /** tiles painted before the sign fonts arrived, to paint again */
  private readonly repaints = new Map<Sheet, Array<() => void>>();
  /** freed sheets (probes) */
  freed = 0;
  /** called with the material of a freed sheet, so the kit forgets the tiles on it */
  onFree: ((mat: THREE.MeshStandardMaterial) => void) | null = null;
  constructor(
    private readonly factory: CanvasFactory,
    private readonly makeMat: (tex: THREE.CanvasTexture, index: number) => THREE.MeshStandardMaterial,
    private readonly sw = sheetW(),
    private readonly sh = sheetH(),
  ) {}

  private newSheet(): Sheet {
    const canvas = this.factory(this.sw, this.sh);
    canvas.width = this.sw;
    canvas.height = this.sh;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('storefront atlas: 2D context unavailable');
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    const late = !signFontsReady(); // SIGNS3: painted again when the fonts arrive, so the canvas must live until then
    if (!keepSheetCanvases() && !late) releaseCanvasAfterUpload(tex); // phone and low: the 8 MB canvas is emptied once the sheet is on the GPU (all tiles are painted at build time)
    const sheet: Sheet = { canvas, ctx, tex, mat: this.makeMat(tex, this.made++), x: 0, y: 0, rowH: 0, refs: 0, pinned: false };
    this.sheets.push(sheet);
    if (late) {
      void loadSignFonts().then(() => {
        const again = this.repaints.get(sheet);
        this.repaints.delete(sheet);
        if (!again || !this.sheets.includes(sheet) || canvasReleased(sheet.tex)) return;
        for (const f of again) f();
        if (!keepSheetCanvases()) releaseCanvasAfterUpload(sheet.tex);
        sheet.tex.needsUpdate = true;
      });
    }
    sheetOf.set(sheet.mat, { sheet, atlas: this });
    return sheet;
  }

  /** frees `sheet` when no streamed block holds it; the sheet being filled is kept (its next tile is a moment away) */
  collect(sheet: Sheet): void {
    if (sheet.refs > 0 || sheet.pinned || sheet === this.sheets[this.sheets.length - 1]) return;
    const i = this.sheets.indexOf(sheet);
    if (i < 0) return;
    this.sheets.splice(i, 1);
    this.freed++;
    held.delete(sheet.tex);
    this.onFree?.(sheet.mat);
    sheetOf.delete(sheet.mat);
    sheet.tex.dispose();
    sheet.mat.dispose();
    try { sheet.canvas.width = 1; sheet.canvas.height = 1; } catch { /* a fake canvas */ } // gives the pixel memory back at once
  }

  /** Place all `sizes` on one sheet (a new one when they do not fit); returns inner rects (px) and the sheet. */
  place(sizes: readonly { w: number; h: number }[]): { sheet: Sheet; rects: { x: number; y: number; w: number; h: number }[] } {
    const tryOn = (s: Sheet) => {
      let { x, y, rowH } = s;
      const rects: { x: number; y: number; w: number; h: number }[] = [];
      for (const sz of sizes) {
        const bw = sz.w + 2 * SHEET_PAD, bh = sz.h + 2 * SHEET_PAD;
        if (x + bw > this.sw) { x = 0; y += rowH; rowH = 0; }
        if (y + bh > this.sh || bw > this.sw) return null;
        rects.push({ x: x + SHEET_PAD, y: y + SHEET_PAD, w: sz.w, h: sz.h });
        x += bw;
        rowH = Math.max(rowH, bh);
      }
      return { rects, x, y, rowH };
    };
    let s = this.sheets[this.sheets.length - 1] ?? this.newSheet();
    let r = tryOn(s);
    if (!r) {
      s = this.newSheet();
      r = tryOn(s);
      if (!r) throw new Error('storefront atlas: tile larger than a sheet');
    }
    s.x = r.x; s.y = r.y; s.rowH = r.rowH;
    touch(s.mat);
    // a sheet that filled up while nobody held it (its blocks were dropped before the next one began)
    if (this.sheets.length > 1) for (const old of this.sheets.slice(0, -1)) this.collect(old);
    return { sheet: s, rects: r.rects };
  }

  paint(sheet: Sheet, rect: { x: number; y: number; w: number; h: number }, painter: Painter, seed: number): void {
    if (canvasReleased(sheet.tex)) return; // a tile painted after the sheet's canvas was emptied (cannot happen at build time)
    const { ctx } = sheet;
    const draw = (): void => {
      ctx.save();
      ctx.translate(rect.x, rect.y);
      painter(ctx, rect.w, rect.h, new Rng(seed >>> 0), 0);
      ctx.restore();
    };
    draw();
    if (!signFontsReady()) {
      const list = this.repaints.get(sheet);
      if (list) list.push(draw); else this.repaints.set(sheet, [draw]);
    }
    if (holding) held.add(sheet.tex); else sheet.tex.needsUpdate = true;
  }

  uv(rect: { x: number; y: number; w: number; h: number }): UvRect {
    const hx = 0.5 / this.sw, hy = 0.5 / this.sh;
    return [rect.x / this.sw + hx, 1 - (rect.y + rect.h) / this.sh + hy, (rect.x + rect.w) / this.sw - hx, 1 - rect.y / this.sh - hy];
  }

  dispose(): void {
    for (const s of this.sheets) { s.tex.dispose(); s.mat.dispose(); }
    this.sheets.length = 0;
  }
}

/**
 * Metres of awning the lettering needs: the name at valance letter height plus the icon plates either side. Independent
 * of the frontage, so the same name is one texture tile wherever it hangs.
 */
export function awningTextWidth(text: string): number {
  const l = layoutAwning(text);
  const icons = l.pictograms.length ? 1.0 : 0;
  return Math.round(Math.min(8.5, Math.max(2.4, l.mainLine.length * 0.135 + icons + 0.5)) * 10) / 10;
}

/** The lightbox face width class for `avail` metres of face: the largest class that fits (never below 2 m). */
export function signFaceWidth(avail: number): number {
  let best = Math.max(2, Math.floor(avail * 10) / 10);
  for (const c of SIGN_CLASSES) if (c <= avail) best = c;
  return best;
}

const KITS = new Set<StorefrontKit>();
/** `StorefrontKit.tiles` is a record for tests and tools: it stops growing here (tiles are repainted after a sheet is freed) */
const TILE_RECORDS_MAX = 20000;

/**
 * Per-MaterialLibrary storefront materials: awning / sign / sticker atlases, gate variants, flat tile colours, and the
 * night state. Created lazily by buildMixedUse; `setStorefrontHour` drives every kit.
 */
export class StorefrontKit {
  /** every tile painted so far (tests check each against its real-world size) */
  readonly tiles: TileRecord[] = [];
  night = false;
  hour = 12;
  private hourSet = false;
  private readonly awnings: Atlas | null;
  private readonly lit: Atlas | null;
  private readonly boards: Atlas | null;
  private stickerSheet: Atlas | null = null;
  private stickerUvs: Partial<Record<StickerKind, UvRect>> = {};
  private readonly awningCache = new Map<string, AwningTile>();
  private readonly plainCache = new Map<string, { valance: Piece; slope: Piece; fringe: Piece }>();
  private readonly signCache = new Map<string, SignTile>();
  private readonly gates = new Map<number, THREE.Material>();
  private readonly gateDecals = new Map<string, THREE.Material>();
  private readonly flats = new Map<string, THREE.Material>();
  private readonly sharedFlats = new Map<string, THREE.Material>();
  private readonly glowMats: THREE.MeshStandardMaterial[] = [];

  constructor(readonly lib: IMaterialLibrary, private readonly factory: CanvasFactory | null = defaultFactory()) {
    const seed = Rng.hash('storefront-kit');
    this.seed = seed;
    if (factory) {
      this.awnings = new Atlas(factory, (tex, i) => {
        const m = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85, metalness: 0 });
        m.name = `sf:awning:${i}`;
        return m;
      });
      this.lit = new Atlas(factory, (tex, i) => {
        // a sheet begun after dark is lit from its first frame (sheets are now made and freed all through a drive)
        const m = new THREE.MeshStandardMaterial({ map: tex, emissiveMap: tex, emissive: new THREE.Color(0xffffff), emissiveIntensity: this.night ? LIGHTBOX_NIGHT : 0, roughness: 0.6, metalness: 0 });
        m.name = `sf:sign:${i}`;
        this.glowMats.push(m);
        m.userData.storefrontGlow = LIGHTBOX_NIGHT;
        return m;
      });
      this.boards = new Atlas(factory, (tex, i) => {
        const m = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.8, metalness: 0 });
        m.name = `sf:board:${i}`;
        return m;
      });
      for (const a of [this.awnings, this.lit, this.boards]) a.onFree = (mat) => this.forget(mat);
    } else {
      this.awnings = this.lit = this.boards = null;
    }
    // follow the library's night state (windows glow exactly when it is night) and its later flips
    try {
      const w = lib.get('window', 0) as THREE.MeshStandardMaterial;
      this.night = (w.emissiveIntensity ?? 0) > 0;
      this.hour = this.night ? 21 : 12;
    } catch { /* stub libraries without the key */ }
    const prev = lib.setNight.bind(lib);
    lib.setNight = (n: boolean) => {
      prev(n);
      this.followNight(n);
    };
    KITS.add(this);
    this.apply();
  }

  private readonly seed: number;

  /** True when real textures are available (a canvas factory exists). */
  get textured(): boolean {
    return this.factory !== null;
  }

  private followNight(n: boolean): void {
    if (isNightHour(this.hour) !== n) this.hour = n ? 21 : 12;
    this.night = n;
    this.apply();
  }

  setHour(hour: number): void {
    // the game clock calls this every frame: skip until the minute changes (gates/glow only switch on the half hour)
    if (this.hourSet && Math.abs(hour - this.hour) < 1 / 120) return;
    this.hour = hour;
    this.hourSet = true;
    this.night = isNightHour(hour);
    this.apply();
  }

  get hourExplicit(): boolean {
    return this.hourSet;
  }

  private apply(): void {
    for (const m of this.glowMats) m.emissiveIntensity = this.night ? (m.userData.storefrontGlow as number) : 0;
    for (const [closesAt, m] of this.gates) m.visible = isStoreClosed(closesAt, this.hour);
    for (const [key, m] of this.gateDecals) m.visible = isStoreClosed(Number(key.split(':')[0]), this.hour);
  }

  private record(kind: TileRecord['kind'], text: string, widthM: number, heightM: number, w: number, h: number): void {
    if (this.tiles.length < TILE_RECORDS_MAX) this.tiles.push({ kind, text, widthM, heightM, w, h });
  }

  /** SLOWDOWN: a sheet was freed: drop every cached tile that points at it (it is painted again on demand) */
  private forget(mat: THREE.Material): void {
    for (const [k, t] of this.awningCache) if (t.valance.mat === mat || t.plainValance.mat === mat) this.awningCache.delete(k);
    for (const [k, t] of this.plainCache) if (t.valance.mat === mat) this.plainCache.delete(k);
    for (const [k, t] of this.signCache) if (t.mat === mat) this.signCache.delete(k);
    const i = this.glowMats.indexOf(mat as THREE.MeshStandardMaterial);
    if (i >= 0) this.glowMats.splice(i, 1);
  }

  /** live sheets and how many were given back (probes, `?debug=perf`) */
  get sheetStats(): { live: number; freed: number; pinned: number } {
    let live = 0, freed = 0, pinned = 0;
    for (const a of [this.awnings, this.lit, this.boards]) { if (!a) continue; live += a.sheets.length; freed += a.freed; for (const sh of a.sheets) if (sh.pinned) pinned++; }
    return { live, freed, pinned };
  }

  /** Style a name's awning is painted in (vinyl or corrugated metal). */
  styleOf(text: string): AwningStyle {
    return layoutAwning(text).style;
  }

  /** Shared plain pieces for a colour and style: valance + slope, `PLAIN_W` wide. */
  private plainPieces(color: string, style: AwningStyle): { valance: Piece; slope: Piece; fringe: Piece } | null {
    const key = `${color}|${style}`;
    const hit = this.plainCache.get(key);
    if (hit && reusable(hit.valance.mat)) { touch(hit.valance.mat); return hit; }
    if (!this.awnings) return null;
    const vh = Math.round((AWN_VAL + AWN_FRINGE) * awnValPpm());
    const vw = Math.round(PLAIN_W * awnValPpm());
    const sw = Math.max(8, Math.round(PLAIN_W * awnSlopePpm())), sh = Math.max(8, Math.round(AWN_SLOPE * awnSlopePpm()));
    const { sheet, rects } = this.awnings.place([{ w: vw, h: vh }, { w: sw, h: sh }]);
    const seed = (Rng.hash(key) ^ this.seed) >>> 0;
    const geom = { widthM: PLAIN_W, slopeM: 0, valanceM: AWN_VAL, fringeM: AWN_FRINGE };
    this.awnings.paint(sheet, rects[0], awningValancePainter(color, '', geom, style), seed);
    this.awnings.paint(sheet, rects[1], awningSlopePainter(color, '', PLAIN_W, style), seed ^ 0x51ed);
    this.record('awning-valance', `plain:${style}`, PLAIN_W, AWN_VAL + AWN_FRINGE, vw, vh);
    this.record('awning-slope', `plain:${style}`, PLAIN_W, AWN_SLOPE, sw, sh);
    const v = this.awnings.uv(rects[0]);
    const fringeV = (Math.max(1, Math.round(AWN_FRINGE * awnValPpm())) / vh) * (v[3] - v[1]);
    const out = {
      valance: { mat: sheet.mat, uv: [v[0], v[1] + fringeV, v[2], v[3]] as UvRect },
      slope: { mat: sheet.mat, uv: this.awnings.uv(rects[1]) },
      fringe: { mat: sheet.mat, uv: [v[0], v[1], v[2], v[1] + fringeV] as UvRect },
    };
    this.plainCache.set(key, out);
    return out;
  }

  /**
   * Awning tile for a name on a run at most `availW` metres long: the lettering at awnValPpm() over `textW` metres
   * (just what the name needs), the slope art at awnSlopePpm(), and the shared plain pieces for the remainder.
   */
  awningTile(color: string, text: string, availW: number, fullW = availW, worn = false, font?: string): AwningTile {
    const need = awningTextWidth(text) * (font ? 1.25 : 1); // the sign faces are wider than the condensed vinyl one
    const full = need > availW - 0.5;
    const textW = full ? fullW : need;
    const key = `${color}|${text}|${full ? textW.toFixed(1) : 'n'}${worn ? '|worn' : ''}${font ? `|${font}` : ''}`;
    const hit = this.awningCache.get(key);
    if (hit && reusable(hit.valance.mat) && reusable(hit.plainValance.mat)) { touch(hit.valance.mat); touch(hit.plainValance.mat); return hit; }
    let tile: AwningTile;
    const style = this.styleOf(text);
    const plain = this.awnings && !full ? this.plainPieces(color, style) : null;
    if (this.awnings) {
      const vw = Math.round(textW * awnValPpm()), vh = Math.round((AWN_VAL + AWN_FRINGE) * awnValPpm());
      const sw = Math.max(16, Math.round(textW * awnSlopePpm())), sh = Math.max(8, Math.round(AWN_SLOPE * awnSlopePpm()));
      const { sheet, rects } = this.awnings.place([{ w: vw, h: vh }, { w: sw, h: sh }]);
      const seed = (Rng.hash(key) ^ this.seed) >>> 0;
      this.awnings.paint(sheet, rects[0], awningValancePainter(color, text, { widthM: textW, slopeM: 0, valanceM: AWN_VAL, fringeM: AWN_FRINGE }, undefined, font), seed);
      this.awnings.paint(sheet, rects[1], awningSlopePainter(color, text, textW), seed ^ 0x9e37);
      // SIGNS2: kind 4, the lettered flap faded by the sun and patched
      if (worn) for (const [i, rect] of rects.entries()) this.awnings.paint(sheet, rect, (ctx, w, h, rng) => fade(ctx, w, h, rng), seed ^ (0x77 + i));
      this.record('awning-valance', text, textW, AWN_VAL + AWN_FRINGE, vw, vh);
      this.record('awning-slope', text, textW, AWN_SLOPE, sw, sh);
      const v = this.awnings.uv(rects[0]);
      const fringeV = (Math.max(1, Math.round(AWN_FRINGE * awnValPpm())) / vh) * (v[3] - v[1]);
      const valance: Piece = { mat: sheet.mat, uv: [v[0], v[1] + fringeV, v[2], v[3]] };
      const slope: Piece = { mat: sheet.mat, uv: this.awnings.uv(rects[1]) };
      const fringe: Piece = { mat: sheet.mat, uv: [v[0], v[1], v[2], v[1] + fringeV] };
      tile = plain
        ? { textW, valance, slope, plainValance: plain.valance, plainSlope: plain.slope, plainW: PLAIN_W, fringe: plain.fringe, full: false }
        : { textW, valance, slope, plainValance: valance, plainSlope: slope, plainW: textW, fringe, full: true };
    } else {
      // fixed 512x256 MaterialLibrary awning: slope = upper 72 %, valance the rest, painted scallops
      const mat = this.lib.awning(color, text);
      const valance: Piece = { mat, uv: [0, 0.06, 1, 0.28] };
      const slope: Piece = { mat, uv: [0, 0.28, 1, 1] };
      tile = { textW: availW, valance, slope, plainValance: valance, plainSlope: slope, plainW: availW, fringe: { mat, uv: [0, 0.01, 1, 0.05] }, full: true };
    }
    this.awningCache.set(key, tile);
    return tile;
  }

  /** Sign-face tile `widthM` x `heightM`. `lit` boxes are emissive after dark; boards are painted and unlit. */
  signTile(text: string, bg: string, fg: string, widthM: number, heightM: number, lit: boolean, style: SignStyle = 'box'): SignTile {
    const key = `${text}|${bg}|${fg}|${widthM.toFixed(2)}|${lit ? 1 : 0}${style === 'box' ? '' : `|${style}`}`;
    const hit = this.signCache.get(key);
    if (hit && reusable(hit.mat)) { touch(hit.mat); return hit; }
    let tile: SignTile;
    const atlas = lit ? this.lit : this.boards;
    if (atlas) {
      const geom = { widthM, heightM };
      // a long sign (a 40 m warehouse fascia) must still fit one sheet: lower its resolution rather than fail the whole world build
      const ppm = Math.min(SIGN_PPM_FULL * ATLAS_SCALE(), ppmFor(widthM) * ATLAS_SCALE(), (sheetW() - 2 * SHEET_PAD) / widthM, (sheetH() - 2 * SHEET_PAD) / heightM);
      const sw = Math.max(16, Math.floor(widthM * ppm)), sh = Math.max(16, Math.floor(heightM * ppm));
      const { sheet, rects } = atlas.place([{ w: sw, h: sh }]);
      atlas.paint(sheet, rects[0], signPainter(text, bg, fg, geom, style), (Rng.hash(key) ^ this.seed) >>> 0);
      this.record(lit ? 'sign' : 'board', text, widthM, heightM, sw, sh);
      tile = { mat: sheet.mat, uv: atlas.uv(rects[0]), widthM };
    } else {
      tile = { mat: this.lib.sign(text, bg, fg), uv: [0, 0, 1, 1], widthM };
    }
    this.signCache.set(key, tile);
    return tile;
  }

  /**
   * SIGNS2: one face of a shop sign of `kind`, `widthM` x `heightM`. Lit kinds go on the light-box sheet; painted ones go on the
   * AWNING sheet (the same matt, unlit surface), so a block of mixed kinds draws no more materials than a block of light boxes
   * over awnings did: a third sheet cost about one draw per cell (measured, 18 in the Throop view on low).
   */
  artTile(kind: SignKind, art: SignArt, widthM: number, heightM: number, lit: boolean): SignTile {
    const key = `${kind}|${art.name}|${art.tag}|${art.pal}|${widthM.toFixed(2)}|${heightM.toFixed(2)}|${lit ? 1 : 0}`;
    const hit = this.signCache.get(key);
    if (hit && reusable(hit.mat)) { touch(hit.mat); return hit; }
    let tile: SignTile;
    const atlas = lit ? this.lit : this.awnings;
    if (atlas) {
      const ppm = Math.min(SIGN_PPM_FULL * ATLAS_SCALE(), ppmFor(widthM) * ATLAS_SCALE(), (sheetW() - 2 * SHEET_PAD) / widthM);
      const sw = Math.max(16, Math.floor(widthM * ppm)), sh = Math.max(16, Math.floor(heightM * ppm));
      const { sheet, rects } = atlas.place([{ w: sw, h: sh }]);
      atlas.paint(sheet, rects[0], (ctx, w, h) => paintShopSign(ctx, w, h, kind, art, (Rng.hash(key) ^ this.seed) >>> 0), 0);
      this.record(lit ? 'sign' : 'board', art.name, widthM, heightM, sw, sh);
      tile = { mat: sheet.mat, uv: atlas.uv(rects[0]), widthM };
    } else {
      tile = { mat: this.lib.sign(art.name, '#222222', '#ffffff'), uv: [0, 0, 1, 1], widthM };
    }
    this.signCache.set(key, tile);
    return tile;
  }

  /** Shared sticker atlas material (null without a canvas) and the UV rect of one sticker. */
  stickers(): THREE.Material | null {
    if (!this.factory) return null;
    if (!this.stickerSheet) {
      const SC = Math.min(1, Math.max(0.5, ATLAS_SCALE()));
      const atlas = new Atlas(this.factory, (tex) => {
        const m = new THREE.MeshStandardMaterial({
          map: tex, emissiveMap: tex, emissive: new THREE.Color(0xffffff), emissiveIntensity: 0, roughness: 0.5, metalness: 0,
          alphaTest: 0.5,
        });
        m.name = 'sf:stickers';
        m.userData.storefrontGlow = STICKER_NIGHT;
        this.glowMats.push(m);
        return m;
      }, Math.round(STICKER_ATLAS.w * SC) + 2 * SHEET_PAD, Math.round(STICKER_ATLAS.h * SC) + 2 * SHEET_PAD);
      // the sticker atlas has its own fixed size: one 512x896 sheet laid out by STICKER_SLOTS; on phone and low it is painted
      // at half size (STORES2: the sheet grew with the trade decals, so it follows the tier like the sign sheets)
      const { sheet, rects } = atlas.place([{ w: Math.round(STICKER_ATLAS.w * SC), h: Math.round(STICKER_ATLAS.h * SC) }]);
      atlas.paint(sheet, rects[0], (ctx, w, h, rng, t) => {
        ctx.save();
        ctx.scale(SC, SC);
        stickerAtlasPainter(ctx, STICKER_ATLAS.w, STICKER_ATLAS.h, rng, t);
        ctx.restore();
      }, Rng.hash('sf-stickers'));
      for (const k of Object.keys(STICKER_SLOTS) as StickerKind[]) {
        const s = STICKER_SLOTS[k];
        this.stickerUvs[k] = atlas.uv({ x: rects[0].x + s.x * SC, y: rects[0].y + s.y * SC, w: s.w * SC, h: s.h * SC });
      }
      this.stickerSheet = atlas;
      this.apply();
    }
    return this.stickerSheet.sheets[0].mat;
  }

  stickerUv(kind: StickerKind): UvRect {
    return this.stickerUvs[kind] ?? [0, 0, 1, 1];
  }

  /**
   * Roll-gate material that is visible only while the shop is closed (null = permanent: the plain shared gate).
   * Without a canvas (no real renderer) every shop shares one closing time, to keep the material count down.
   */
  gate(closesAt: number | null): THREE.Material {
    if (closesAt === null) return this.lib.get('rollGate', 0);
    if (!this.factory) closesAt = 23;
    let m = this.gates.get(closesAt);
    if (!m) {
      m = this.lib.get('rollGate', 0).clone();
      m.name = `rollGate:closes${closesAt}`;
      this.gates.set(closesAt, m);
      this.apply();
    }
    return m;
  }

  /**
   * Graffiti decal for a roll gate: shown only while that gate is down (a clone of the library's graffiti material
   * per closing hour and variant). closesAt === null = the permanent decal on a closed-down shop's gate.
   */
  gateDecal(closesAt: number | null, variant: number): THREE.Material {
    if (closesAt === null) return this.lib.get('graffiti', variant);
    if (!this.factory) closesAt = 23;
    const key = `${closesAt}:${variant}`;
    let m = this.gateDecals.get(key);
    if (!m) {
      m = this.lib.get('graffiti', variant).clone();
      m.name = `graffiti:gate${closesAt}:${variant}`;
      this.gateDecals.set(key, m);
      this.apply();
    }
    return m;
  }

  /** Flat painted/tiled colour (bulkheads), shared by name. */
  flat(color: string, roughness = 0.55, metalness = 0): THREE.Material {
    const key = `${color}|${roughness}|${metalness}`;
    let m = this.flats.get(key);
    if (!m) {
      const fm = new THREE.MeshStandardMaterial({ color: new THREE.Color(color), roughness, metalness });
      m = fm;
      m.name = `sf:flat:${color}`;
      // REALBLOCKS: every flat colour of one roughness draws as ONE mesh per cell: LotBatch.flush multiplies the colour into the
      // baked vertex colour (`userData.flatTint`) and moves the geometry onto this white shared material
      m.userData.flatTint = fm.color.clone();
      const sk = `${roughness}|${metalness}`;
      let shared = this.sharedFlats.get(sk);
      if (!shared) {
        shared = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness, metalness, vertexColors: true });
        shared.name = 'sf:flat';
        this.sharedFlats.set(sk, shared);
      }
      m.userData.sharedAs = shared;
      this.flats.set(key, m);
    }
    return m;
  }

  dispose(): void {
    this.awnings?.dispose();
    this.lit?.dispose();
    this.boards?.dispose();
    this.stickerSheet?.dispose();
    for (const m of [...this.gates.values(), ...this.gateDecals.values(), ...this.flats.values(), ...this.sharedFlats.values()]) m.dispose();
    this.gates.clear(); this.gateDecals.clear(); this.flats.clear(); this.sharedFlats.clear(); this.awningCache.clear(); this.plainCache.clear(); this.signCache.clear(); this.glowMats.length = 0;
    KITS.delete(this);
  }
}

const KIT_OF = new WeakMap<IMaterialLibrary, StorefrontKit>();

/** The (lazily created) kit for a material library. */
export function getStorefrontKit(lib: IMaterialLibrary): StorefrontKit {
  let k = KIT_OF.get(lib);
  if (!k) {
    k = new StorefrontKit(lib);
    KIT_OF.set(lib, k);
  }
  return k;
}

/**
 * Set the clock for every storefront kit: lit boxes and stickers after 19:30, roll gates down on the shops whose
 * closing hour has passed (22:00 to 01:00 by shop, reopening at 06:00). Call when the hour changes.
 */
export function setStorefrontHour(hour: number): void {
  for (const k of KITS) k.setHour(hour);
}

/** Drop every kit (tests, world rebuild). */
/** SLOWDOWN: live storefront sheets over every kit, and how many were given back (probes, `?debug=perf`) */
export function storefrontSheetStats(): { live: number; freed: number; pinned: number } {
  const out = { live: 0, freed: 0, pinned: 0 };
  for (const k of KITS) { const s = k.sheetStats; out.live += s.live; out.freed += s.freed; out.pinned += s.pinned; }
  return out;
}

export function disposeStorefrontKits(): void {
  for (const k of [...KITS]) k.dispose();
}

if (typeof window !== 'undefined') {
  // review hook, same spirit as window.__gtaDebug: drive the storefront clock from the console or a screenshot script
  (window as unknown as { __gtaStorefronts?: unknown }).__gtaStorefronts = { setHour: setStorefrontHour };
}

// ---------------------------------------------------------------------------------------------- geometry helpers

type V2 = readonly [number, number];

function sub3(a: V3, b: V3): V3 { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
function dot3(a: V3, b: V3): number { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
function cross3(a: V3, b: V3): V3 { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }

/** Quad p0..p3 (ring order) with per-corner UVs, wound to face `hint`. */
function quadUV(b: LotBatch, mat: THREE.Material, pts: [V3, V3, V3, V3], uvs: [V2, V2, V2, V2], hint: V3): void {
  let p = pts, t = uvs;
  if (dot3(cross3(sub3(pts[1], pts[0]), sub3(pts[2], pts[0])), hint) < 0) {
    p = [pts[3], pts[2], pts[1], pts[0]];
    t = [uvs[3], uvs[2], uvs[1], uvs[0]];
  }
  b.tri(mat, p[0], p[1], p[2], [[t[0][0], t[0][1]], [t[1][0], t[1][1]], [t[2][0], t[2][1]]]);
  b.tri(mat, p[0], p[2], p[3], [[t[0][0], t[0][1]], [t[2][0], t[2][1]], [t[3][0], t[3][1]]]);
}

function triUV(b: LotBatch, mat: THREE.Material, pts: [V3, V3, V3], uvs: [V2, V2, V2], hint: V3): void {
  let p = pts, t = uvs;
  if (dot3(cross3(sub3(pts[1], pts[0]), sub3(pts[2], pts[0])), hint) < 0) {
    p = [pts[0], pts[2], pts[1]];
    t = [uvs[0], uvs[2], uvs[1]];
  }
  b.tri(mat, p[0], p[1], p[2], [[t[0][0], t[0][1]], [t[1][0], t[1][1]], [t[2][0], t[2][1]]]);
}

interface AwningRun {
  /** wall endpoints (lot-local x, z); a is the viewer's left looking at the wall from outside */
  a: V2;
  b: V2;
  /** unit outward normal in the x-z plane */
  n: V2;
  mitreA: boolean;
  mitreB: boolean;
}

/** Outer-edge length of an awning run (the valance), which is the width its texture must cover. */
export function awningRunLength(len: number, mitreA: boolean, mitreB: boolean): number {
  // each mitred end pushes the outer edge out by AWN_OUT along the wall
  return len + (mitreA ? AWN_OUT : 0) + (mitreB ? AWN_OUT : 0);
}

/**
 * Sloped awning over a straight wall run: top face, scalloped valance, underside and end caps; mitred ends continue
 * around a corner. The run is lettered in the middle (`tile.valance` / `tile.slope`, each `tile.textW` metres wide at
 * true aspect) and plain either side (the shared plain pieces, repeated every `plainW` metres).
 */
function awningRun(b: LotBatch, tile: AwningTile, run: AwningRun, yAtt: number): void {
  const { a, b: e, n } = run;
  const len = Math.hypot(e[0] - a[0], e[1] - a[1]);
  const t: V2 = [(e[0] - a[0]) / len, (e[1] - a[1]) / len];
  const eA = run.mitreA ? AWN_OUT : 0, eB = run.mitreB ? AWN_OUT : 0;
  const outerA: V2 = [a[0] + n[0] * AWN_OUT - t[0] * eA, a[1] + n[1] * AWN_OUT - t[1] * eA];
  const outerB: V2 = [e[0] + n[0] * AWN_OUT + t[0] * eB, e[1] + n[1] * AWN_OUT + t[1] * eB];
  const outerLen = len + eA + eB;
  const yFold = yAtt - AWN_DROP, yv = yFold - AWN_VAL;
  const P = (p: V2, y: number): V3 => [p[0], y, p[1]];
  const wallAt = (d: number): V2 => [a[0] + t[0] * d, a[1] + t[1] * d];
  const outAt = (d: number): V2 => [outerA[0] + t[0] * d, outerA[1] + t[1] * d];
  const nUp: V3 = [n[0] * 0.3, 1, n[1] * 0.3];
  const nOut: V3 = [n[0], 0, n[1]];

  // lettered span, centred on the wall run
  const tw = tile.full ? len : Math.min(tile.textW, len);
  const w0 = (len - tw) / 2, w1 = w0 + tw;
  type Seg = { w0: number; w1: number; o0: number; o1: number; lettered: boolean };
  const segs: Seg[] = tile.full
    ? [{ w0: 0, w1: len, o0: 0, o1: outerLen, lettered: true }]
    : [
      { w0: 0, w1: w0, o0: 0, o1: eA + w0, lettered: false },
      { w0, w1, o0: eA + w0, o1: eA + w1, lettered: true },
      { w0: w1, w1: len, o0: eA + w1, o1: outerLen, lettered: false },
    ];
  for (const sg of segs) {
    if (sg.w1 - sg.w0 < 1e-4 && sg.o1 - sg.o0 < 1e-4) continue;
    const reps = sg.lettered ? 1 : Math.max(1, Math.ceil(Math.max(sg.w1 - sg.w0, sg.o1 - sg.o0) / tile.plainW));
    // a plain piece shorter than the texture takes the leading part of it, never a squeezed whole
    const part = (lenM: number): number => (sg.lettered ? 1 : Math.min(1, lenM / tile.plainW));
    const slope = sg.lettered ? tile.slope : tile.plainSlope;
    const val = sg.lettered ? tile.valance : tile.plainValance;
    for (let k = 0; k < reps; k++) {
      const f0 = k / reps, f1 = (k + 1) / reps;
      const wa = sg.w0 + (sg.w1 - sg.w0) * f0, wb = sg.w0 + (sg.w1 - sg.w0) * f1;
      const oa = sg.o0 + (sg.o1 - sg.o0) * f0, ob = sg.o0 + (sg.o1 - sg.o0) * f1;
      const [sU0, sV0, sU1x, sV1] = slope.uv;
      const sU1 = sU0 + (sU1x - sU0) * part(wb - wa);
      quadUV(b, slope.mat, [P(wallAt(wa), yAtt), P(wallAt(wb), yAtt), P(outAt(ob), yFold), P(outAt(oa), yFold)],
        [[sU0, sV1], [sU1, sV1], [sU1, sV0], [sU0, sV0]], nUp);
      const [vU0, vV0, vU1x, vV1] = val.uv;
      const vU1 = vU0 + (vU1x - vU0) * part(ob - oa);
      quadUV(b, val.mat, [P(outAt(oa), yFold), P(outAt(ob), yFold), P(outAt(ob), yv), P(outAt(oa), yv)],
        [[vU0, vV1], [vU1, vV1], [vU1, vV0], [vU0, vV0]], nOut);
    }
  }
  // underside and end caps: one flat colour from the fringe rows
  const fr = tile.fringe;
  const fu = (fr.uv[0] + fr.uv[2]) / 2, fv = (fr.uv[1] + fr.uv[3]) / 2;
  const flat: [V2, V2, V2, V2] = [[fu, fv], [fu, fv], [fu, fv], [fu, fv]];
  quadUV(b, fr.mat, [P(a, yAtt - AWN_UNDER), P(e, yAtt - AWN_UNDER), P(outerB, yv), P(outerA, yv)], flat, [0, -1, 0]);
  const cap = (wall: V2, outer: V2, hintDir: V3): void => {
    quadUV(b, fr.mat, [P(wall, yAtt), P(outer, yFold), P(outer, yv), P(wall, yAtt - AWN_UNDER)], flat, hintDir);
  };
  if (!run.mitreA) cap(a, outerA, [-t[0], 0, -t[1]]);
  if (!run.mitreB) cap(e, outerB, [t[0], 0, t[1]]);
  // scalloped fringe along the outer edge
  const nTri = Math.max(4, Math.round(outerLen / 0.34));
  const [fU0, fV0, fU1, fV1] = fr.uv;
  for (let i = 0; i < nTri; i++) {
    const f0 = i / nTri, f1 = (i + 1) / nTri, fm = (f0 + f1) / 2;
    const pa = outAt(outerLen * f0), pb = outAt(outerLen * f1), pm = outAt(outerLen * fm);
    const u = (f: number): number => fU0 + (fU1 - fU0) * f;
    triUV(b, fr.mat, [P(pa, yv), P(pm, yv - AWN_SCALLOP), P(pb, yv)],
      [[u(f0), fV1 - (fV1 - fV0) * 0.2], [u(fm), fV0 + (fV1 - fV0) * 0.2], [u(f1), fV1 - (fV1 - fV0) * 0.2]], nOut);
  }
}

// ---------------------------------------------------------------------------------------------- ground floor

/** the back face of a projecting sign */
const BLADE_BACKS = ['WE HAVE IT', 'ASK FOR SAL', 'STILL HERE', 'OTHER DOOR', 'SINCE 19??', 'COME BACK'] as const;

/** What a shop's sign says: the name, and the tagline (or the trade where the shop is hand-named without one). */
export function signArtOf(spec: StorefrontSpec): SignArt {
  const [main, ...rest] = spec.name.split('·');
  const tag = spec.tagline ?? (rest.join('·').trim() || (spec.shopType ? SHOP_TYPES[spec.shopType].label : spec.kind));
  return { name: main.trim().toUpperCase(), tag: tag.toUpperCase(), trade: spec.shopType, pal: spec.signPal ?? 0 };
}

/** Everything the ground-floor builder needs to place stuff on the cross-street (side) face of a corner lot. */
interface Frame {
  W: number;
  D: number;
  mirror: boolean;
  /** x of the corner on this lot (0 or W) and the outward x direction of the cross-street face */
  cx0: number;
  nx: number;
}

function frameOf(plan: StorefrontPlan): Frame {
  const left = plan.cs !== 'right';
  return { W: plan.W, D: plan.D, mirror: plan.mirror, cx0: left ? 0 : plan.W, nx: left ? -1 : 1 };
}

/** Build the shop front below GROUND_FLOOR_H. Returns the y the flats above start from. */
export function buildGroundFloor(c: LotCtx, plan: StorefrontPlan, brick: THREE.Material): { topY: number } {
  const { b, m, W, D } = c;
  const kit = getStorefrontKit(m.lib);
  const f = frameOf(plan);
  const { spec } = plan;
  const wx = (X: number): number => (f.mirror ? W - X : X);
  const tileMat = kit.textured
    ? kit.flat({ cream: '#d9d2bd', green: '#25392f', black: '#1b1d20', navy: '#1f2c44' }[plan.tile], 0.45)
    : m.stoop;

  /** quad on the front plane z, spanning logical X0..X1; u runs toward world +x (so text reads left to right) */
  const front = (mat: THREE.Material, X0: number, X1: number, y0: number, y1: number, z: number, opt: RectOpt = {}): void => {
    b.rect(mat, [Math.min(wx(X0), wx(X1)), y0, z], [Math.abs(X1 - X0), 0, 0], [0, y1 - y0, 0], { hint: [0, 0, 1], ...opt });
  };
  /** quad on the cross-street plane at outward offset yo, spanning Z0..Z1 from the corner; u runs to the viewer's right */
  const side = (mat: THREE.Material, Z0: number, Z1: number, y0: number, y1: number, yo: number, opt: RectOpt = {}): void => {
    const x = f.cx0 + f.nx * yo;
    if (f.nx < 0) b.rect(mat, [x, y0, -Z1], [0, 0, Z1 - Z0], [0, y1 - y0, 0], { hint: [f.nx, 0, 0], ...opt });
    else b.rect(mat, [x, y0, -Z0], [0, 0, -(Z1 - Z0)], [0, y1 - y0, 0], { hint: [f.nx, 0, 0], ...opt });
  };
  const frontBox = (mat: THREE.Material, X0: number, X1: number, y0: number, y1: number, z0: number, z1: number, faces: string): void => {
    b.box(mat, Math.min(wx(X0), wx(X1)), y0, z0, Math.max(wx(X0), wx(X1)), y1, z1, faces);
  };
  const sideBox = (mat: THREE.Material, Z0: number, Z1: number, y0: number, y1: number, yo0: number, yo1: number, faces: string): void => {
    const xa = f.cx0 + f.nx * yo0, xb = f.cx0 + f.nx * yo1;
    b.box(mat, Math.min(xa, xb), y0, -Z1, Math.max(xa, xb), y1, -Z0, faces);
  };

  // ---- front: end piers, bulkhead, glazing, posts
  const pierBrick = (X0: number, X1: number): void => {
    front(brick, X0, X1, 0, SHOP_H, 0, { u0: Math.min(wx(X0), wx(X1)) / 3, v0: 0 });
  };
  if (plan.corner) {
    pierBrick(W - PIER, W);
  } else {
    pierBrick(0, PIER);
    pierBrick(W - PIER, W);
  }
  for (const g of plan.glass) {
    const len = g.b - g.a;
    front(tileMat, g.a, g.b, 0, 0.6, 0.01 - SHOP_RECESS);
    front(m.glass, g.a, g.b, 0.6, SHOP_H, 0.01 - SHOP_RECESS, { ru: Math.max(1, Math.round(len / 1.6)), rv: 1 });
    for (const px of postsOf(g)) frontBox(m.metal, px - 0.03, px + 0.03, 0, SHOP_H, -SHOP_RECESS, 0.05 - SHOP_RECESS, 'lrf');
    frontBox(m.metal, g.a, g.b, 0.6, 0.66, -SHOP_RECESS, 0.04 - SHOP_RECESS, 'f');
    // the opening: brick reveals both sides, a steel soffit, and a stone stall-riser sill that sticks out of the wall line
    frontBox(brick, g.a, g.a + 0.02, 0, SHOP_H, -SHOP_RECESS, 0, 'lr');
    frontBox(brick, g.b - 0.02, g.b, 0, SHOP_H, -SHOP_RECESS, 0, 'lr');
    frontBox(m.metal, g.a, g.b, SHOP_H - 0.02, SHOP_H, -SHOP_RECESS, 0, 'd');
    frontBox(m.stoop, g.a - 0.02, g.b + 0.02, 0.56, 0.62, -SHOP_RECESS, 0.05, 'fu');
  }

  // ---- mid-block set-back door alcove (z = -BACK_BY)
  if (plan.door) {
    const d = plan.door;
    const aw = d.b - d.a;
    b.rect(m.metal, [d.a, 0, -BACK_BY], [0, 0, BACK_BY], [0, SHOP_H, 0], { hint: [1, 0, 0], ru: 0.2, rv: 1 });
    b.rect(m.metal, [d.b, 0, -BACK_BY], [0, 0, BACK_BY], [0, SHOP_H, 0], { hint: [-1, 0, 0], ru: 0.2, rv: 1 });
    b.rect(m.metal, [d.a, SHOP_H, -BACK_BY], [aw, 0, 0], [0, 0, BACK_BY], { hint: [0, -1, 0], ru: 0.4, rv: 0.2 });
    b.rect(m.stoop, [d.a, 0.02, -BACK_BY], [aw, 0, 0], [0, 0, BACK_BY], { hint: [0, 1, 0] });
    b.rect(m.glass, [d.a, 2.3, -BACK_BY + 0.01], [aw, 0, 0], [0, SHOP_H - 2.3, 0], { ru: 1, rv: 0.4 });
    b.rect(m.metal, [d.a + 0.15, 0, -BACK_BY + 0.02], [aw - 0.3, 0, 0], [0, 2.3, 0], { ru: 0.4, rv: 0.8 });
    b.rect(m.glass, [d.a + 0.25, 0.9, -BACK_BY + 0.03], [aw - 0.5, 0, 0], [0, 1.2, 0], { ru: 1, rv: 1 });
  }

  // ---- corner: chamfered entrance on a diagonal, with a floor patch and a soffit under the overhanging flats
  if (plan.corner && plan.sideGlass) {
    const cut = plan.cut;
    const A: V2 = [wx(cut), 0];
    const B: V2 = [f.cx0, -cut];
    const C: V2 = [f.cx0, 0];
    const s2 = Math.SQRT1_2;
    const nrm: V3 = [f.nx * s2, 0, s2];
    const dx = B[0] - A[0], dz = B[1] - A[1];
    const dl = Math.hypot(dx, dz);
    const at = (t: number, off: number): [number, number] => [A[0] + (dx * t) / dl + nrm[0] * off, A[1] + (dz * t) / dl + nrm[2] * off];
    const diag = (mat: THREE.Material, t0: number, t1: number, y0: number, y1: number, off: number, opt: RectOpt = {}): void => {
      const [ox, oz] = at(t0, off);
      b.rect(mat, [ox, y0, oz], [(dx * (t1 - t0)) / dl, 0, (dz * (t1 - t0)) / dl], [0, y1 - y0, 0], { hint: nrm, ...opt });
    };
    // the diagonal is the corner's door wall: bulkhead, side lights, a metal door leaf with its pane, transom
    diag(tileMat, 0, dl, 0, 0.45, 0.01);
    diag(m.glass, 0, dl, 0.45, SHOP_H, 0.01, { ru: 1, rv: 1 });
    const l0 = dl / 2 - 0.5, l1 = dl / 2 + 0.5;
    diag(m.metal, l0, l1, 0, 2.3, 0.03, { ru: 0.4, rv: 0.8 });
    diag(m.glass, l0 + 0.14, l1 - 0.14, 0.9, 2.1, 0.045, { ru: 1, rv: 1 });
    diag(m.metal, 0, dl, 2.3, 2.38, 0.03, { ru: 1, rv: 0.1 });
    for (const t of [0.04, dl - 0.04, l0, l1]) {
      const [px, pz] = at(t, 0.03);
      b.box(m.metal, px - 0.04, 0, pz - 0.04, px + 0.04, SHOP_H, pz + 0.04, 'rlfb');
    }
    b.polyFacing(m.stoop, [[A[0], 0.02, A[1]], [B[0], 0.02, B[1]], [C[0], 0.02, C[1]]], [0, 1, 0]);
    b.polyFacing(m.metal, [[A[0], SHOP_H, A[1]], [B[0], SHOP_H, B[1]], [C[0], SHOP_H, C[1]]], [0, -1, 0]);
    // end posts where the glazing meets the diagonal
    frontBox(m.metal, cut - 0.06, cut + 0.06, 0, SHOP_H, -0.06, 0.08, 'rlfb');
    sideBox(m.metal, cut - 0.06, cut + 0.06, 0, SHOP_H, -0.06, 0.08, 'rlfb');

    // cross-street glazing run, its pier and the plain wall beyond
    const sg = plan.sideGlass;
    side(tileMat, sg.a, sg.b, 0, 0.6, 0.01 - SHOP_RECESS);
    side(m.glass, sg.a, sg.b, 0.6, SHOP_H, 0.01 - SHOP_RECESS, { ru: Math.max(1, Math.round((sg.b - sg.a) / 1.6)), rv: 1 });
    for (const pz of postsOf(sg)) sideBox(m.metal, pz - 0.03, pz + 0.03, 0, SHOP_H, -SHOP_RECESS, 0.05 - SHOP_RECESS, 'rlf');
    sideBox(brick, sg.a, sg.a + 0.02, 0, SHOP_H, -SHOP_RECESS, 0, 'fb');
    sideBox(brick, sg.b - 0.02, sg.b, 0, SHOP_H, -SHOP_RECESS, 0, 'fb');
    sideBox(m.metal, sg.a, sg.b, SHOP_H - 0.02, SHOP_H, -SHOP_RECESS, 0, 'd');
    sideBox(m.stoop, sg.a - 0.02, sg.b + 0.02, 0.56, 0.62, -SHOP_RECESS, 0.05, 'rlu');
    side(brick, sg.b, sg.b + 0.4, 0, SHOP_H, 0, { u0: 0.2, v0: 0 });
  }

  // ---- roll gates: housing over every glazed run, the gate itself lowered on closed shops
  const housingY0 = SHOP_H - 0.4;
  const gh = Rng.hash(`${c.lot.id}:gate`);
  const gateMat = spec.shuttered ? (kit.textured ? c.m.lib.get('corrugatedSteel', gh % 3) : m.rollGate) : spec.closesAt === null ? null : kit.gate(spec.closesAt);
  const gateTop = housingY0;
  const gateFront = plan.corner ? [{ a: plan.cut + 0.06, b: W - PIER }] : [{ a: PIER, b: W - PIER }];
  for (const g of gateFront) {
    frontBox(m.metal, g.a, g.b, housingY0, SHOP_H, 0, 0.28, 'rld');
    front(m.rollGate, g.a, g.b, housingY0, SHOP_H, 0.28, { ru: (g.b - g.a) / 3, rv: 0.4 / 3 });
    if (gateMat) front(gateMat, g.a, g.b, 0, gateTop, 0.14, { ru: (g.b - g.a) / 3, rv: gateTop / 3 });
    // WEAR: now and then an all-night shop has a shutter stuck part of the way down over one end of the glass
    else if (gh % 7 === 0) front(m.rollGate, g.a, g.a + (g.b - g.a) * 0.45, gateTop - 0.85 - ((gh >> 5) % 4) * 0.15, gateTop, 0.14, { ru: (g.b - g.a) * 0.45 / 3, rv: 0.4 });
  }
  if (plan.corner && plan.sideGlass) {
    const sg = plan.sideGlass;
    sideBox(m.metal, sg.a, sg.b, housingY0, SHOP_H, 0, 0.28, 'fbd');
    side(m.rollGate, sg.a, sg.b, housingY0, SHOP_H, 0.28, { ru: (sg.b - sg.a) / 3, rv: 0.4 / 3 });
    if (gateMat) side(gateMat, sg.a, sg.b, 0, gateTop, 0.14, { ru: (sg.b - sg.a) / 3, rv: gateTop / 3 });
    if (gateMat) {
      // the diagonal door gets its own panel in front of the leaf
      const s2 = Math.SQRT1_2;
      const A: V2 = [wx(plan.cut), 0], B: V2 = [f.cx0, -plan.cut];
      const dx = B[0] - A[0], dz = B[1] - A[1];
      b.rect(gateMat, [A[0] + s2 * f.nx * 0.07, 0, A[1] + s2 * 0.07], [dx, 0, dz], [0, gateTop, 0], { hint: [f.nx * s2, 0, s2], ru: 0.7, rv: gateTop / 3 });
    }
  }
  // graffiti over the gate: every closed-down shop, and about one night shutter in three (variant 5 is a roller 'buff'
  // patch, 0-4 are tags/throw-ups). The decal sits 1 cm in front of the gate quad and shows only while the gate is down.
  if (gateMat && kit.textured && (spec.shuttered || (gh >> 8) % 3 === 0)) {
    const v = spec.shuttered ? ((gh >> 4) % 6) : (gh >> 4) % 5;
    const dMat = kit.gateDecal(spec.shuttered ? null : spec.closesAt, v);
    for (const g of gateFront) {
      const len = g.b - g.a;
      const w = Math.min(len - 0.3, 1.6 + ((gh >> 12) % 5) * 0.4);
      const a = g.a + (len - w) * (((gh >> 16) % 7) / 6);
      if (w > 0.6) front(dMat, a, a + w, 0.15, 0.15 + Math.min(gateTop - 0.3, w / 2), 0.16);
    }
  }
  if (plan.grille && !gateMat) {
    for (const g of plan.glass) front(m.chain, g.a, g.b, 0.6, SHOP_H - 0.4, 0.07, { ru: (g.b - g.a) / 0.6, rv: (SHOP_H - 1.0) / 0.6 });
  }

  // ---- window stickers
  const stickerMat = kit.stickers();
  if (stickerMat) {
    for (const s of plan.stickers) {
      const slot = STICKER_SLOTS[s.kind];
      const uv = kit.stickerUv(s.kind);
      const opt: RectOpt = { uvRect: [uv[0], uv[1], uv[2], uv[3]] };
      const y0 = s.y - slot.hM / 2;
      if (s.face === 'front') front(stickerMat, s.at - slot.wM / 2, s.at + slot.wM / 2, y0, y0 + slot.hM, 0.06 - SHOP_RECESS, opt);
      else side(stickerMat, s.at - slot.wM / 2, s.at + slot.wM / 2, y0, y0 + slot.hM, 0.06 - SHOP_RECESS, opt);
    }
  }

  // ---- awning (wraps the corner on corner lots). Without a canvas only POI shops get their own texture.
  const unique = kit.textured || !!c.lot.poi;
  if (plan.awning) {
    const aw = plan.awning;
    const frontLen = aw.front.b - aw.front.a;
    const wa = wx(aw.front.a), wb = wx(aw.front.b);
    const colour = spec.awningColor;
    const faces: { run: AwningRun; len: number }[] = [];
    const mitre = plan.corner;
    // viewer-left to viewer-right along the front is world +x
    faces.push({
      run: { a: [Math.min(wa, wb), 0], b: [Math.max(wa, wb), 0], n: [0, 1], mitreA: mitre && !f.mirror, mitreB: mitre && f.mirror },
      len: awningRunLength(frontLen, mitre && !f.mirror, mitre && f.mirror),
    });
    if (aw.side) {
      const sl = aw.side.b - aw.side.a;
      // looking at the cross-street wall from outside, the viewer's right is +z for an outward -x wall, -z for +x
      const rear: V2 = [f.cx0, -aw.side.b], corner: V2 = [f.cx0, -aw.side.a];
      const left = f.nx < 0;
      faces.push({
        run: left
          ? { a: rear, b: corner, n: [f.nx, 0], mitreA: false, mitreB: true }
          : { a: corner, b: rear, n: [f.nx, 0], mitreA: true, mitreB: false },
        len: awningRunLength(sl, false, true),
      });
    }
    for (const { run, len } of faces) {
      const wallLen = Math.hypot(run.b[0] - run.a[0], run.b[1] - run.a[1]);
      const tile: AwningTile = unique
        ? kit.awningTile(colour, spec.name, wallLen, len, spec.signKind === 'awning',
          spec.signKind ? FACES[letteringOf('awning', Rng.hash(`${spec.name}:flap`) >>> 4)].family : undefined)
        : (() => {
          const p: Piece = { mat: m.plainAwnings[Rng.hash(c.lot.id) & 1], uv: [0, 0.28, 1, 1] };
          const v: Piece = { mat: p.mat, uv: [0, 0.06, 1, 0.28] };
          return { textW: len, valance: v, slope: p, plainValance: v, plainSlope: p, plainW: len, fringe: { mat: p.mat, uv: [0, 0.01, 1, 0.05] as UvRect }, full: true };
        })();
      awningRun(b, tile, run, AWN_Y);
    }
  }

  // ---- SIGNS2: the sign, one of ten kinds (painters/signKinds.ts). Over an awning it sits high; with none it starts just over the
  // shop opening, and its height, depth and share of the frontage go with the kind.
  const sg = plan.sign;
  const sk = spec.signKind;
  if (sg.height > 0) {
    const span = sk ? SIGN_SHAPE[sk].span : 1;
    const [bg, fg] = spec.signColors ?? SIGN_COLORS[spec.kind];
    const faceTile = (w: number, h: number): SignTile => (sk
      ? kit.artTile(sk, art, w, h, sg.lit)
      : kit.signTile(spec.signCopy, bg, fg, w, h, sg.lit, spec.fascia ? 'fascia' : 'box'));
    const y0 = plan.awning ? SIGN_Y0 : SHOP_H + 0.04, y1 = y0 + sg.height;
    const dep = sg.depth;
    const edge = sk === 'painted' || sk === 'gold' || sk === 'blade' ? 0.035 : SIGN_F;
    const faceH = sg.height - 2 * edge;
    const art = signArtOf(spec);
    const boxOf = (run: Run, hugStart: boolean): Run => {
      const avail = (run.b - run.a) * span;
      const face = signFaceWidth(avail - 2 * edge);
      const w = face + 2 * edge;
      const a = hugStart ? run.a : run.a + (run.b - run.a - w) / 2;
      return { a, b: a + w };
    };
    const box = boxOf(sg.front, plan.corner);
    // WEAR: one shop in eight has a sign that has slipped a couple of degrees
    const slip = Rng.hash(`${c.lot.id}:slip`);
    tipped(b, wx((box.a + box.b) / 2), (y0 + y1) / 2, 0, slip % 8 === 0 ? (slip & 256 ? 0.028 : -0.022) : 0, () => {
      frontBox(m.metal, box.a, box.b, y0, y1, 0, dep, 'rludf');
      if (unique) {
        const tile = faceTile(box.b - box.a - 2 * edge, faceH);
        front(tile.mat, box.a + edge, box.b - edge, y0 + edge, y1 - edge, dep + 0.005, { uvRect: [tile.uv[0], tile.uv[1], tile.uv[2], tile.uv[3]] });
      }
    });
    // the corner shop's small green neon box, in the front window
    if (unique && FAMILY_SHOPS[c.lot.id]?.neonBox && !c.lot.poi && plan.glass[0]) {
      const x0 = plan.glass[0].a + 0.3;
      frontBox(m.metal, x0, x0 + 0.86, 1.98, 2.52, 0.07 - SHOP_RECESS, 0.1 - SHOP_RECESS, 'rlud');
      const tile = kit.artTile('neon', { name: 'OPEN', tag: 'COME IN', pal: 1 }, 0.86, 0.54, true);
      front(tile.mat, x0, x0 + 0.86, 1.98, 2.52, 0.105 - SHOP_RECESS, { uvRect: [tile.uv[0], tile.uv[1], tile.uv[2], tile.uv[3]] });
    }
    // goose-neck lamps over a painted board and a plank fascia; phones get the same kinds without the small ironwork
    const lamps = (run: Run, put: (X0: number, X1: number, y0: number, y1: number, z0: number, z1: number, faces: string) => void): void => {
      const n = run.b - run.a > 6 ? 3 : 2;
      for (let i = 0; i < n; i++) {
        const x = run.a + ((i + 0.5) * (run.b - run.a)) / n;
        put(x - 0.014, x + 0.014, y1 + 0.09, y1 + 0.115, 0, 0.42, 'rlud');
        put(x - 0.09, x + 0.09, y1 + 0.02, y1 + 0.1, 0.36, 0.5, 'rludfb');
      }
    };
    const lamped = (sk === 'painted' || sk === 'planks') && ATLAS_SCALE() >= 1;
    if (lamped) lamps(box, (a, b2, ya, yb, z0, z1, faces) => frontBox(m.metal, a, b2, ya, yb, z0, z1, faces));
    // the corner shop's drink poster on the side pane (both faces carry the same board and lamps)
    if (sk === 'planks' && unique && plan.sideGlass) {
      const z0 = plan.sideGlass.a + 0.15;
      const tile = kit.artTile('sheets', { name: 'DRINKS', tag: '', pal: 1 }, 0.9, 1.1, true);
      side(tile.mat, z0, z0 + 0.9, 0.75, 1.85, 0.08 - SHOP_RECESS, { uvRect: [tile.uv[0], tile.uv[1], tile.uv[2], tile.uv[3]] });
    }
    // kind 8: a second sign at right angles, with a different face each way
    if (sk === 'blade') {
      const X = plan.corner ? W - 0.24 : box.b - 0.1;
      const x = wx(X), by0 = y1 + 0.1, by1 = by0 + 0.78, z0 = 0.08, z1 = 1.14;
      b.box(m.metal, x - 0.035, by0 - 0.03, z0, x + 0.035, by1 + 0.03, z1, 'udfb');
      frontBox(m.metal, X - 0.02, X + 0.02, by1 + 0.03, by1 + 0.07, 0, z1, 'rlu');
      if (unique) {
        const other: SignArt = { ...art, name: BLADE_BACKS[Rng.hash(`${c.lot.id}:back`) % BLADE_BACKS.length], tag: art.name, pal: art.pal + 1 };
        for (const [dir, face] of [[1, art], [-1, other]] as const) {
          const tile = kit.artTile('blade', face === art ? { ...art, tag: '' } : face, z1 - z0, by1 - by0, sg.lit || !spec.shuttered);
          b.rect(tile.mat, [x + dir * 0.037, by0, dir > 0 ? z1 : z0], [0, 0, dir > 0 ? z0 - z1 : z1 - z0], [0, by1 - by0, 0], { hint: [dir, 0, 0], uvRect: [tile.uv[0], tile.uv[1], tile.uv[2], tile.uv[3]] });
        }
      }
    }
    if (sg.side) {
      const side2 = boxOf(sg.side, true);
      sideBox(m.metal, side2.a, side2.b, y0, y1, 0, dep, 'fbud' + (f.nx < 0 ? 'l' : 'r'));
      if (unique) {
        const tile = faceTile(side2.b - side2.a - 2 * edge, faceH);
        side(tile.mat, side2.a + edge, side2.b - edge, y0 + edge, y1 - edge, dep + 0.005, { uvRect: [tile.uv[0], tile.uv[1], tile.uv[2], tile.uv[3]] });
      }
      if (lamped && sk === 'planks') lamps(side2, (a, b2, ya, yb, z0, z1, faces) => sideBox(m.metal, a, b2, ya, yb, z0, z1, faces));
    }
  }
  // ---- STORES2: what this trade puts on the pavement and in the window (merged boxes and painted quads; no new material)
  if (spec.dressing && spec.dressing.length && !spec.shuttered) {
    const uvOf = (uv: UvRect): [number, number, number, number] => [uv[0], uv[1], uv[2], uv[3]];
    addShopDressing(spec.dressing, {
      W, door: plan.door ? [plan.door.a, plan.door.b] : null, cut: plan.cut, glass: plan.glass, seed: Rng.hash(c.lot.id) >>> 0,
      box: (mat, X0, X1, y0, y1, z0, z1, faces) => frontBox(mat, X0, X1, y0, y1, z0, z1, faces),
      quad: (mat, X0, X1, y0, y1, z, uv) => front(mat, X0, X1, y0, y1, z, { uvRect: uvOf(uv) }),
      top: (mat, X0, X1, z0, z1, y, uv) => b.rect(mat, [Math.min(wx(X0), wx(X1)), y, z0], [Math.abs(X1 - X0), 0, 0], [0, 0, z1 - z0], { hint: [0, 1, 0], uvRect: uvOf(uv) }),
      across: (mat, X, y0, y1, z0, z1, uv, facing) => b.rect(mat, [wx(X), y0, z0], [0, 0, z1 - z0], [0, y1 - y0, 0], { hint: [facing, 0, 0], uvRect: uvOf(uv) }),
      glassZ: 0.062 - SHOP_RECESS,
      board: spec.shopType ? SHOP_TYPES[spec.shopType].board : undefined,
      metal: m.metal,
      // only materials this lot already uses (its own tile colour, metal): dressing must not add a draw call to any cell
      tile: { cream: tileMat, green: tileMat, black: m.metal, navy: tileMat },
      stickers: stickerMat,
      uv: (k) => kit.stickerUv(k),
    });
  }
  return { topY: GROUND_H };
}

// ---------------------------------------------------------------------------------------------- the lot

/**
 * The shop front's own wall below the flats: the party-wall shell (0..GROUND_H), the front wall between the opening
 * and the slab (sign band), and on a corner lot the cross-street wall (windows beyond the glazing, plain above it).
 */
function groundShell(c: LotCtx, plan: StorefrontPlan, brick: THREE.Material): void {
  const { b, m, rng, W, D } = c;
  const cs = c.cornerSide;
  b.box(brick, 0, 0, -D, W, GROUND_H, 0, cs === 'left' ? 'rb' : cs === 'right' ? 'lb' : 'rlb');
  // sign band: wall from the top of the opening to the slab, flush with the flats above
  b.rect(brick, [0, SHOP_H, 0], [W, 0, 0], [0, GROUND_H - SHOP_H, 0], { hint: [0, 0, 1], u0: 0, v0: SHOP_H / 3 });
  // cellar doors (two flat steel leaves, no collider) beside the awning line
  if (!plan.corner && rng.chance(0.4)) {
    const cx = (plan.door?.a ?? 0) > W / 2 ? W * 0.3 : W * 0.7;
    for (const dx of [-0.46, 0.46]) b.box(m.metal, cx + dx - 0.43, 0, 0.35, cx + dx + 0.43, 0.07, 1.4, 'ufrl');
  }
  if (cs) {
    // cross-street wall below the flats: shop front for the first stretch (built in buildGroundFloor), then brick
    // with barred windows; the band above the shop opening is plain wall the whole way
    const fromZ = plan.sideGlass ? plan.sideGlass.b + 0.4 : 0;
    const nb = Math.max(2, Math.floor((D - 1) / 3));
    const sx = bayCentres(D, nb);
    b.with(sideWallFrame(cs, W, D), () => {
      // local x runs along the wall: its front end is D (left corner) or 0 (right corner)
      const lo = cs === 'left' ? 0 : fromZ;
      const hi = cs === 'left' ? D - fromZ : D;
      const holes: Hole[] = [];
      const xs = sx.filter((x) => x - 0.75 > lo && x + 0.75 < hi);
      windows(b, m, { xs, y: 0.9, w: 1.5, h: 2.0, z: 0, holes, wall: brick, sill: true, trim: m.limestone, rng });
      if (hi - lo > 0.2) wallWithHoles(b, brick, lo, 0, hi, SHOP_H, 0, holes);
      b.rect(brick, [0, SHOP_H, 0], [D, 0, 0], [0, GROUND_H - SHOP_H, 0], { u0: 0, v0: SHOP_H / 3 });
    });
  }
}

export function buildMixedUse(c: LotCtx): LotOutput {
  const { b, m, rng, W, D, lot } = c;
  const spec = resolveStorefront(lot, c.spec as SpecLike | undefined);
  b.shopTrade = shopTradeCode(spec.shopType);
  const nUp = spec.floorsAbove ?? rng.int(2, 3);
  const r0 = rng.next();
  const fam = c.spec?.family;
  const mats = fam ? familyMats(m, fam) : null;
  const brick = mats ? mats.front : r0 < 0.3 ? m.brickPainted : r0 < 0.65 ? m.brickRed : m.brickAlt;
  const trim = mats ? mats.trim : m.limestone;

  const plan = planStorefront(spec, W, D, c.cornerSide, new Rng(Rng.hash(`${lot.id}:plan`)), nUp);
  groundShell(c, plan, brick);
  buildGroundFloor(c, plan, brick);
  // everything above the slab is B3's stacker: flats, cornice, parapet, roof, fire escape, side wall above
  buildUpperFloors(c, { y0: GROUND_H, floors: nUp, wall: brick, trim });
  return { body: [{ x0: 0, x1: W, z0: -D, z1: 0 }], stoops: [] };
}
