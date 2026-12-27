/**
 * TRASH: where the litter lies. Pure (no THREE). One "strip" is the pavement in front of one block face; its litter is drawn from a
 * random stream seeded by the strip's key, so a street is the same on every load and in any order of visiting.
 * s = metres along the kerb, d = metres in from the kerb toward the building line (negative: in the gutter).
 */
import { Rng } from '@/core/Rng';
import type { Vec2 } from '@/core/Math2';

export type LitterKind =
  | 'leaves' | 'paper' | 'newspaper' | 'napkin' | 'receipt' | 'scratch' | 'chips' | 'cup' | 'can' | 'bottle' | 'takeout' | 'pizza'
  | 'glove' | 'sneaker' | 'umbrella' | 'bag' | 'tornBag' | 'clearBag' | 'cardboard' | 'box' | 'pallet' | 'mattress' | 'armchair'
  | 'crate' | 'treeBag';

/** Seen only from near (small) or from across the street (big). */
export const BIG_KINDS: ReadonlySet<LitterKind> = new Set<LitterKind>(['bag', 'tornBag', 'clearBag', 'cardboard', 'box', 'pallet', 'mattress', 'armchair', 'crate', 'treeBag']);
/** Shoved aside by a foot or a wheel. */
export const LOOSE_KINDS: ReadonlySet<LitterKind> = new Set<LitterKind>(['paper', 'newspaper', 'napkin', 'receipt', 'scratch', 'chips', 'cup', 'can', 'bottle', 'takeout', 'pizza', 'glove', 'sneaker', 'bag', 'tornBag', 'clearBag', 'cardboard', 'box', 'crate', 'umbrella']);

export interface LitterItem {
  kind: LitterKind;
  x: number; z: number; y: number;
  yaw: number;
  scale: number;
  variant: number;
  /** only out on the evening before collection (and until the next morning) */
  eve: boolean;
}

export interface StripLot { s0: number; s1: number; kind: 'deli' | 'shop' | 'house' | 'vacant' | 'other'; doorS: number }

export interface LitterStrip {
  key: string;
  /** start of the kerb line, unit vector along it, unit vector from the pavement out into the street */
  curbA: Vec2;
  u: Vec2;
  out: Vec2;
  len: number;
  sidewalk: number;
  lots: StripLot[];
  cornerA: boolean;
  cornerB: boolean;
  trees: Vec2[];
  bins: Vec2[];
  level: number;
  /** bad patches on this pavement (litterLevels) */
  hot?: Vec2[];
}

export interface LitterGround {
  /** is the point on the roadway (gutter) */
  onRoad(p: Vec2): boolean;
  /** no litter here: a door, a crossing, a spawn or mission spot; `big` things keep farther off */
  blocked(p: Vec2, big: boolean): boolean;
}

export const SIDEWALK_Y = 0.15;
export const BIN_TOP = 1.11; // the bin stands 0.96 m on the pavement

type Weighted = ReadonlyArray<readonly [LitterKind, number]>;
const GUTTER: Weighted = [['leaves', 46], ['paper', 14], ['cup', 9], ['can', 9], ['napkin', 8], ['receipt', 6], ['chips', 7], ['bottle', 6], ['scratch', 3], ['takeout', 2], ['newspaper', 2]];
const PAVE: Weighted = [['paper', 20], ['napkin', 14], ['receipt', 12], ['chips', 10], ['scratch', 8], ['cup', 8], ['can', 6], ['leaves', 16], ['newspaper', 4], ['bottle', 2]];
const DELI: Weighted = [['cup', 18], ['napkin', 16], ['chips', 14], ['takeout', 12], ['scratch', 12], ['receipt', 10], ['can', 10], ['bottle', 6], ['pizza', 3], ['paper', 4]];
const PIT: Weighted = [['leaves', 30], ['paper', 12], ['cup', 14], ['can', 10], ['chips', 10], ['napkin', 10], ['bottle', 8], ['scratch', 6]];
const BIN: Weighted = [['cup', 22], ['takeout', 16], ['can', 14], ['napkin', 16], ['chips', 10], ['newspaper', 8], ['bottle', 8], ['pizza', 6]];

function pickW(rng: Rng, w: Weighted): LitterKind {
  let total = 0;
  for (const [, n] of w) total += n;
  let t = rng.next() * total;
  for (const [k, n] of w) { t -= n; if (t < 0) return k; }
  return w[w.length - 1][0];
}

/** Everything that lies on one strip, the bag evenings' extras included (flagged `eve`). Same strip, same list. */
export function planStrip(strip: LitterStrip, ground: LitterGround): LitterItem[] {
  const rng = new Rng(Rng.hash(`litter:${strip.key}`));
  const out: LitterItem[] = [];
  const L = strip.level, len = strip.len, sw = strip.sidewalk;
  if (L <= 0 || len < 2) return out;
  const at = (s: number, d: number): Vec2 => ({ x: strip.curbA.x + strip.u.x * s - strip.out.x * d, z: strip.curbA.z + strip.u.z * s - strip.out.z * d });
  const alongYaw = Math.atan2(-strip.u.z, strip.u.x);
  /** a count with the fraction settled by chance, so short strips still follow the level */
  const count = (x: number): number => Math.floor(x) + (rng.next() < x - Math.floor(x) ? 1 : 0);

  const put = (kind: LitterKind, p: Vec2, opts: Partial<Pick<LitterItem, 'y' | 'yaw' | 'scale' | 'eve'>> & { gutter?: boolean; pave?: boolean } = {}): boolean => {
    const yaw = opts.yaw ?? rng.range(0, Math.PI * 2), scale = opts.scale ?? (BIG_KINDS.has(kind) ? rng.range(0.9, 1.15) : rng.range(1.05, 1.4)), variant = rng.int(0, 3);
    if (ground.blocked(p, BIG_KINDS.has(kind))) return false;
    const road = ground.onRoad(p);
    if ((opts.gutter && !road) || (opts.pave && road)) return false;
    out.push({ kind, x: p.x, z: p.z, y: (road ? 0 : SIDEWALK_Y) + (opts.y ?? 0), yaw, scale, variant, eve: opts.eve ?? false });
    return true;
  };
  const scatter = (c: Vec2, r: number, n: number, w: Weighted, extra: { gutter?: boolean; pave?: boolean; eve?: boolean } = {}): void => {
    for (let i = 0; i < n; i++) {
      const a = rng.range(0, Math.PI * 2), q = rng.range(0.1, 1) * r;
      put(pickW(rng, w), { x: c.x + Math.cos(a) * q, z: c.z + Math.sin(a) * q }, extra);
    }
  };

  // ---- the gutter: in drifts, not a dotted line
  for (let i = count((len / 100) * 46 * L); i > 0; i--) {
    const s = rng.range(0.5, len - 0.5);
    for (let k = rng.int(2, 7); k > 0; k--) put(pickW(rng, GUTTER), at(s + rng.range(-1.1, 1.1), rng.range(-0.42, -0.08)), { gutter: true });
  }
  // ---- heavier at the corners
  for (const [is, s] of [[strip.cornerA, 4], [strip.cornerB, len - 4]] as const) {
    if (!is || len < 12) continue;
    for (let k = count(22 * L); k > 0; k--) put(pickW(rng, GUTTER), at(s + rng.range(-2, 2), rng.range(-0.45, -0.08)), { gutter: true });
  }
  // ---- the kerb side of the pavement, and a little on the walk itself
  for (let k = count((len / 100) * 30 * L); k > 0; k--) put(pickW(rng, PAVE), at(rng.range(0.5, len - 0.5), rng.range(0.15, 0.9)), { pave: true });
  for (let k = count((len / 100) * 7 * L); k > 0; k--) put(pickW(rng, PAVE), at(rng.range(0.5, len - 0.5), rng.range(1.1, Math.max(1.2, sw - 0.5))), { pave: true });

  // ---- lot by lot: delis and takeouts, vacant lots, against walls and fences
  for (const lot of strip.lots) {
    const w = lot.s1 - lot.s0;
    if (lot.kind === 'deli') {
      for (let k = count(32 * L); k > 0; k--) {
        const s = lot.doorS + (rng.chance(0.5) ? 1 : -1) * rng.range(1.4, Math.max(2, w / 2 + 1.5));
        put(pickW(rng, DELI), at(s, rng.chance(0.55) ? rng.range(sw - 0.8, sw - 0.15) : rng.range(-0.35, 1.0)));
      }
      if (rng.chance(0.55 * L)) put('crate', at(lot.doorS + (rng.chance(0.5) ? 1 : -1) * rng.range(2, 2.8), sw - 0.3), { pave: true, yaw: alongYaw + rng.range(-0.3, 0.3) });
    } else if (lot.kind === 'shop') {
      for (let k = count(14 * L); k > 0; k--) {
        const s = lot.doorS + (rng.chance(0.5) ? 1 : -1) * rng.range(1.4, Math.max(2, w / 2 + 1));
        put(pickW(rng, DELI), at(s, rng.chance(0.5) ? rng.range(sw - 0.6, sw - 0.1) : rng.range(-0.3, 0.8)));
      }
    } else if (lot.kind === 'vacant') {
      for (let k = count(w * 2.2 * L); k > 0; k--) put(pickW(rng, rng.chance(0.3) ? GUTTER : DELI), at(rng.range(lot.s0, lot.s1), rng.range(sw - 0.6, sw - 0.1)));
      if (rng.chance(0.6 * L)) put(rng.pick(['mattress', 'armchair', 'pallet'] as const), at(rng.range(lot.s0 + 1, Math.max(lot.s0 + 1.1, lot.s1 - 1)), sw - 0.55), { pave: true, yaw: alongYaw + rng.range(-0.15, 0.15) });
      if (rng.chance(0.7 * L)) put('treeBag', at(rng.range(lot.s0 + 0.5, Math.max(lot.s0 + 0.6, lot.s1 - 0.5)), sw - 0.06), { pave: true, y: rng.range(0.9, 1.7), yaw: alongYaw });
    } else {
      // wind drifts against steps, areaway fences and walls
      for (let k = count(w * 0.35 * L); k > 0; k--) {
        const s = rng.range(lot.s0, lot.s1);
        if (Math.abs(s - lot.doorS) > 1.5) put(rng.chance(0.6) ? 'leaves' : pickW(rng, PAVE), at(s, rng.range(sw - 0.3, sw - 0.08)), { pave: true });
      }
    }
  }

  // ---- tree pits
  for (const t of strip.trees) {
    scatter(t, 0.75, count(13 * L), PIT, { pave: true });
    if (rng.chance(0.14 * L)) put('treeBag', { x: t.x + rng.range(-1, 1), z: t.z + rng.range(-1, 1) }, { y: rng.range(2.5, 3.2) });
  }
  // ---- round the corner bins, and over the top of the full ones
  for (const b of strip.bins) {
    scatter(b, 1.15, count(13 * L), BIN, {});
    if (rng.chance(0.65 * L)) {
      for (let k = rng.int(4, 7); k > 0; k--) put(pickW(rng, BIN), { x: b.x + rng.range(-0.16, 0.16), z: b.z + rng.range(-0.16, 0.16) }, { y: BIN_TOP - SIDEWALK_Y + rng.range(-0.02, 0.1) });
      if (rng.chance(0.7)) {
        const a = rng.range(0, Math.PI * 2);
        put(rng.chance(0.6) ? 'bag' : 'clearBag', { x: b.x + Math.cos(a) * 0.5, z: b.z + Math.sin(a) * 0.5 }, { pave: true });
      }
    }
  }

  // ---- a bad patch: heaped whatever the block around it is like
  for (const h of strip.hot ?? []) {
    scatter(h, 3.2, 60, BIN);
    scatter(h, 4.5, 30, GUTTER);
    for (let i = 0; i < 4; i++) put(i === 3 ? 'tornBag' : 'bag', { x: h.x + rng.range(-0.8, 0.8), z: h.z + rng.range(-0.8, 0.8) }, { pave: true });
    put('cardboard', { x: h.x + rng.range(-1.6, 1.6), z: h.z + rng.range(-1.6, 1.6) }, { pave: true });
    put(rng.pick(['mattress', 'armchair', 'box'] as const), { x: h.x + rng.range(-1.8, 1.8), z: h.z + rng.range(-1.8, 1.8) }, { pave: true });
  }

  // ---- big things at the kerb. Piles never stand in front of a door.
  const nearDoor = (s: number): boolean => strip.lots.some((l) => Math.abs(s - l.doorS) < 1.8);
  const spot = (): number | null => {
    for (let tries = 0; tries < 6; tries++) {
      const s = rng.range(2, Math.max(2.1, len - 2));
      if (!nearDoor(s)) return s;
    }
    return null;
  };
  const pile = (s: number, n: number, eve: boolean): void => {
    const d = rng.range(0.4, 0.75);
    for (let i = 0; i < n; i++) {
      const r = rng.next();
      const kind: LitterKind = r < 0.62 ? 'bag' : r < 0.85 ? 'clearBag' : 'tornBag';
      const stacked = i >= 3;
      put(kind, at(s + (i % 3 - 1) * 0.42 + rng.range(-0.12, 0.12) + (stacked ? 0.2 : 0), d + rng.range(-0.12, 0.2)), { pave: true, eve, y: stacked ? 0.27 : 0 });
      if (kind === 'tornBag') scatter(at(s, d + 0.2), 0.8, rng.int(3, 6), DELI, { eve });
    }
  };
  // left over all week
  for (let k = count((len / 100) * 3 * L); k > 0; k--) { const s = spot(); if (s !== null) pile(s, rng.int(1, 2), false); }
  // the evening before collection
  for (let k = count((len / 100) * 10 * L); k > 0; k--) {
    const s = spot();
    if (s === null) continue;
    pile(s, rng.int(2, 5), true);
    if (rng.chance(0.45)) put('cardboard', at(s + (rng.chance(0.5) ? 1.05 : -1.05), rng.range(0.4, 0.8)), { pave: true, eve: true, yaw: alongYaw + rng.range(-0.2, 0.2) });
  }
  const kerbThing = (per100: number, kind: LitterKind, d0: number, d1: number): void => {
    for (let k = count((len / 100) * per100 * L); k > 0; k--) {
      const s = spot();
      if (s !== null) put(kind, at(s, rng.range(d0, d1)), { pave: d0 > 0, yaw: alongYaw + rng.range(-0.25, 0.25) });
    }
  };
  kerbThing(2.4, 'box', 0.4, 0.8);
  kerbThing(2.2, 'cardboard', 0.35, 0.8);
  kerbThing(0.6, 'pallet', 0.55, 0.8);
  kerbThing(0.45, 'mattress', 0.45, 0.7);
  kerbThing(0.25, 'armchair', 0.55, 0.75);
  kerbThing(0.7, 'umbrella', 0.2, 1.0);
  kerbThing(0.8, 'glove', 0.2, 1.4);
  kerbThing(0.3, 'sneaker', -0.4, 0.8);
  return out;
}
