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
/** nobody is sent to a lot whose front is this near a door the player can use (m) */
const KEEP_CLEAR = 9;

const key = (cx: number, cz: number): number => (cx + 4096) * 8192 + (cz + 4096);

export class NpcPlaces {
  private readonly cells = new Map<number, Place[]>();
  private readonly edgeCells = new Map<number, number[]>();
  private lotAt = 0;
  private edgeAt = 0;

  /** Small maps are indexed at once; the real one (36,000 pavement nodes, lots that stream in) a slice at a time by `sync`. */
  constructor(private readonly lots: readonly Lot[], private readonly sidewalks: Graph, private readonly keepClear: readonly Vec2[] = []) {
    if (sidewalks.edges.length < 12000) this.sync(Infinity);
  }

  get count(): number { return this.lotAt; }
  /** every lot and edge known so far is indexed */
  get ready(): boolean { return this.lotAt >= this.lots.length && this.edgeAt >= this.sidewalks.edges.length; }

  /** Index up to `max` more edges, then up to `max` more lots (the lot list of the real map grows as its tiles arrive). Cheap when there is nothing new. */
  sync(max = 1500): void {
    const E = this.sidewalks.edges;
    for (const end = Math.min(E.length, this.edgeAt + max); this.edgeAt < end; this.edgeAt++) this.addEdge(this.edgeAt);
    if (this.edgeAt < E.length) return;
    for (const end = Math.min(this.lots.length, this.lotAt + max); this.lotAt < end; this.lotAt++) this.addLot(this.lots[this.lotAt]);
  }

  private addLot(l: Lot): void {
    const kind: PlaceKind | null = l.type === 'mixeduse' ? 'shop' : l.type === 'brownstone' || l.type === 'rowhouse' || l.type === 'apartment' ? 'stoop' : l.type === 'church' ? 'church' : null;
    if (!kind) return;
    const ax = l.frontB.x - l.frontA.x, az = l.frontB.z - l.frontA.z, al = hyp(ax, az) || 1;
    const centre = { x: (l.frontA.x + l.frontB.x) / 2, z: (l.frontA.z + l.frontB.z) / 2 };
    if (this.keepClear.some((d) => hyp(d.x - centre.x, d.z - centre.z) < KEEP_CLEAR)) return; // somebody's table in front of the player's own door is no neighbour
    const p: Place = { id: l.id, kind, lotType: l.type, centre, outward: { x: l.outward.x, z: l.outward.z }, along: { x: ax / al, z: az / al }, width: l.width, anchor: undefined };
    const k = key(Math.floor(centre.x / CELL), Math.floor(centre.z / CELL));
    const c = this.cells.get(k);
    if (c) c.push(p); else this.cells.set(k, [p]);
  }

  private addEdge(i: number): void {
    const e = this.sidewalks.edges[i], a = this.sidewalks.nodes[e.from], b = this.sidewalks.nodes[e.to];
    if (!a || !b) return;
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

  private readonly kerbs = new Map<string, Place>();
  /** A place at a kerb point (a bus stop): people stand beside it on the pavement side, looking at the road. */
  kerbPlace(at: Vec2): Place | null {
    const id = `kerb:${Math.round(at.x)},${Math.round(at.z)}`, had = this.kerbs.get(id);
    if (had) return had;
    let best: Anchor | null = null, bd = 6;
    for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) for (const ei of this.edgeCells.get(key(Math.floor(at.x / ECELL) + dx, Math.floor(at.z / ECELL) + dz)) ?? []) {
      const e = this.sidewalks.edges[ei], a = this.sidewalks.nodes[e.from], b = this.sidewalks.nodes[e.to];
      if (!a || !b) continue;
      const ex = b.pos.x - a.pos.x, ez = b.pos.z - a.pos.z, l2 = ex * ex + ez * ez;
      if (l2 < 25) continue;
      // stops are usually right by a corner: the stand slides along the pavement to a stride or two from the end of the edge
      const m = 2 / Math.sqrt(l2), t = Math.max(m, Math.min(1 - m, ((at.x - a.pos.x) * ex + (at.z - a.pos.z) * ez) / l2));
      const q = { x: a.pos.x + ex * t, z: a.pos.z + ez * t }, d = hyp(q.x - at.x, q.z - at.z);
      if (d < bd) { bd = d; best = { a: e.from, b: e.to, p0: q, lateral: d }; }
    }
    if (!best || bd < 0.3) return null;
    // `outward` points at the road here (square to the pavement); the row of waiting people starts beside the pole, between the line and the kerb
    const A = this.sidewalks.nodes[best.a].pos, B = this.sidewalks.nodes[best.b].pos, el = hyp(B.x - A.x, B.z - A.z), q = best.p0;
    let ox = -(B.z - A.z) / el, oz = (B.x - A.x) / el, side = (at.x - q.x) * ox + (at.z - q.z) * oz;
    if (side < 0) { ox = -ox; oz = -oz; side = -side; }
    const off = Math.max(0.35, Math.min(side - 0.55, 1.3));
    const p: Place = { id, kind: 'shop', lotType: 'mixeduse', centre: { x: q.x + ox * (off - DOOR_OUT), z: q.z + oz * (off - DOOR_OUT) }, outward: { x: ox, z: oz }, along: { x: -oz, z: ox }, width: 4, anchor: best };
    this.kerbs.set(id, p);
    return p;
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

  /** Two or three people talking: a small triangle beside the door, the third with their back to the street, all looking at its middle (`k` = -1). */
  chatSpot(p: Place, k: number): Vec2 {
    const [a, o] = k < 0 ? [0.02, 1.35] : ([[-0.52, 1.05], [0.55, 1.1], [0.08, 1.85]] as const)[k % 3], base = p.kind === 'stoop' ? 0.9 : 1.9;
    return { x: p.centre.x + p.along.x * (base + a) + p.outward.x * o, z: p.centre.z + p.along.z * (base + a) + p.outward.z * o };
  }

  /**
   * Standing place number `k` of a place. Doors and shops: a row along the front starting 1 m beside the door (never in the
   * doorway), each 0.85 m on, the side that has room being the side the lot's own door spot uses. Stoops: along the front.
   */
  spotOf(p: Place, k: number): Vec2 {
    // -1: up to the door itself (somebody going in)
    if (k < 0) return { x: p.centre.x + p.outward.x * 0.5, z: p.centre.z + p.outward.z * 0.5 };
    const out = p.kind === 'stoop' ? STOOP_OUT : DOOR_OUT;
    const side = p.kind === 'stoop' ? (k % 2 === 0 ? 1 : -1) : 1;
    const off = p.kind === 'stoop' ? Math.ceil(k / 2) * 0.85 * side : 1.05 + k * 0.85;
    return { x: p.centre.x + p.along.x * off + p.outward.x * out, z: p.centre.z + p.along.z * off + p.outward.z * out };
  }
}

/** Heading that faces direction (dx, dz): the game's convention (0 = -z). */
export const headingTo = (dx: number, dz: number): number => Math.atan2(dx, -dz);
