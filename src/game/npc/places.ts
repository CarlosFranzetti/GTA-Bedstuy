/**
 * NPCLIFE: where people can go. Places are the doors and stoops of the map's own lots (`world.lots`), found near a person on
 * demand from a cell index, each tied to the sidewalk edge that passes it, so an objective can be a real walk: along the graph to
 * the edge, then a few steps off the line to the spot. Nothing is built at boot beyond two small indexes.
 */
import type { Lot, LotType } from '@/world/types';
import type { Graph } from '@/world/types';
import type { Vec2 } from '@/core/Math2';
import { hyp } from '@/core/Math2';

export type PlaceKind = 'shop' | 'stoop' | 'church';

/** A walk along the sidewalk edge a -> b that passes the place; the person stops at p0 (on the line) and steps off to the spot. */
export interface Anchor { a: string; b: string; p0: Vec2; lateral: number }

export interface Place {
  id: string;
  kind: PlaceKind;
  lotType: LotType;
  /** the middle of the building line in front of the lot */
  centre: Vec2;
  /** unit vector from the lot to the street */
  outward: Vec2;
  /** unit vector along the front, left to right */
  along: Vec2;
  width: number;
  anchor: Anchor | null | undefined;
}

const CELL = 60;
const ECELL = 24;
/** a stand on the pavement: how far in front of the building line (the same figures the stoop and door rules use) */
export const STOOP_OUT = 1.1;
export const DOOR_OUT = 1.3;
const MAX_LATERAL = 4.6;

const key = (cx: number, cz: number): number => (cx + 4096) * 8192 + (cz + 4096);

export class NpcPlaces {
  private readonly cells = new Map<number, Place[]>();
  private readonly edgeCells = new Map<number, number[]>();
  readonly count: number;

  constructor(lots: readonly Lot[], private readonly sidewalks: Graph) {
    let n = 0;
    for (const l of lots) {
      const kind: PlaceKind | null = l.type === 'mixeduse' ? 'shop' : l.type === 'brownstone' || l.type === 'rowhouse' || l.type === 'apartment' ? 'stoop' : l.type === 'church' ? 'church' : null;
      if (!kind) continue;
      const ax = l.frontB.x - l.frontA.x, az = l.frontB.z - l.frontA.z, al = hyp(ax, az) || 1;
      const centre = { x: (l.frontA.x + l.frontB.x) / 2, z: (l.frontA.z + l.frontB.z) / 2 };
      const p: Place = { id: l.id, kind, lotType: l.type, centre, outward: { x: l.outward.x, z: l.outward.z }, along: { x: ax / al, z: az / al }, width: l.width, anchor: undefined };
      const k = key(Math.floor(centre.x / CELL), Math.floor(centre.z / CELL));
      const c = this.cells.get(k);
      if (c) c.push(p); else this.cells.set(k, [p]);
      n++;
    }
    this.count = n;
    const E = sidewalks.edges;
    for (let i = 0; i < E.length; i++) {
      const a = sidewalks.nodes[E[i].from], b = sidewalks.nodes[E[i].to];
      if (!a || !b) continue;
      const len = hyp(b.pos.x - a.pos.x, b.pos.z - a.pos.z), steps = Math.max(1, Math.ceil(len / (ECELL * 0.5)));
      let last = -1;
      for (let s = 0; s <= steps; s++) {
        const t = s / steps, k = key(Math.floor((a.pos.x + (b.pos.x - a.pos.x) * t) / ECELL), Math.floor((a.pos.z + (b.pos.z - a.pos.z) * t) / ECELL));
        if (k === last) continue;
        last = k;
        const c = this.edgeCells.get(k);
        if (c) { if (c[c.length - 1] !== i) c.push(i); } else this.edgeCells.set(k, [i]);
      }
    }
  }

  /** Places between `rMin` and `rMax` metres of `at`, of the given kinds. Cheap: only the cells in range are read. */
  near(at: Vec2, rMin: number, rMax: number, kinds: readonly PlaceKind[]): Place[] {
    const out: Place[] = [];
    const c0x = Math.floor((at.x - rMax) / CELL), c1x = Math.floor((at.x + rMax) / CELL), c0z = Math.floor((at.z - rMax) / CELL), c1z = Math.floor((at.z + rMax) / CELL);
    for (let cx = c0x; cx <= c1x; cx++) for (let cz = c0z; cz <= c1z; cz++) {
      const c = this.cells.get(key(cx, cz));
      if (!c) continue;
      for (const p of c) {
        if (!kinds.includes(p.kind)) continue;
        const d = hyp(p.centre.x - at.x, p.centre.z - at.z);
        if (d >= rMin && d <= rMax) out.push(p);
      }
    }
    return out;
  }

  /** The sidewalk edge (and the stopping point on it) for a spot; null when no edge passes within reach. Cached on the place. */
  anchorOf(p: Place): Anchor | null {
    if (p.anchor !== undefined) return p.anchor;
    const spot = this.spotOf(p, 0);
    const seen = new Set<number>();
    let best: Anchor | null = null;
    for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) {
      const c = this.edgeCells.get(key(Math.floor(spot.x / ECELL) + dx, Math.floor(spot.z / ECELL) + dz));
      if (!c) continue;
      for (const ei of c) {
        if (seen.has(ei)) continue;
        seen.add(ei);
        const e = this.sidewalks.edges[ei], a = this.sidewalks.nodes[e.from], b = this.sidewalks.nodes[e.to];
        if (!a || !b || (this.sidewalks.adjacency[e.from]?.length ?? 0) === 0) continue;
        const ex = b.pos.x - a.pos.x, ez = b.pos.z - a.pos.z, len2 = ex * ex + ez * ez;
        if (len2 < 25) continue;
        const t = ((spot.x - a.pos.x) * ex + (spot.z - a.pos.z) * ez) / len2;
        if (t < 0.18 || t > 0.82) continue;
        const p0 = { x: a.pos.x + ex * t, z: a.pos.z + ez * t };
        const lateral = hyp(spot.x - p0.x, spot.z - p0.z);
        if (lateral > MAX_LATERAL || (best && lateral >= best.lateral)) continue;
        best = { a: e.from, b: e.to, p0, lateral };
      }
    }
    p.anchor = best;
    return best;
  }

  /**
   * Standing place number `k` of a place. Doors and shops: a row along the front starting 1 m beside the door (never in the
   * doorway), each 0.85 m on, the side that has room being the side the lot's own door spot uses. Stoops: along the front.
   */
  spotOf(p: Place, k: number): Vec2 {
    const out = p.kind === 'stoop' ? STOOP_OUT : DOOR_OUT;
    const side = p.kind === 'stoop' ? (k % 2 === 0 ? 1 : -1) : 1;
    const off = p.kind === 'stoop' ? Math.ceil(k / 2) * 0.85 * side : 1.05 + k * 0.85;
    return { x: p.centre.x + p.along.x * off + p.outward.x * out, z: p.centre.z + p.along.z * off + p.outward.z * out };
  }
}

/** Heading that faces direction (dx, dz): the game's convention (0 = -z). */
export const headingTo = (dx: number, dz: number): number => Math.atan2(dx, -dz);
