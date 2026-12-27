/**
 * TRASH: the real map's litter strips (one per block face, from the lots and the face's kerb) and the places litter keeps off:
 * doors, crossings, the spawn and the places the game sends the player. REAL PATH ONLY (imported dynamically by realWorld.ts).
 */
import type { Vec2 } from '@/core/Math2';
import type { Quality } from '@/render/Shadows';
import type { StaticCollider } from '@/world/types';
import { LITTER_SPOTS, litterLevelAt } from '@/world/data/litterLevels';
import { LitterLayer, type LitterSource } from '@/world/props/litterMesh';
import type { LitterStrip, StripLot } from '@/world/props/litterPlan';
import type { RealFace } from './faces';
import type { RealLot } from './lotsReal';
import type { RoadNet } from './RoadNet';

/** how far a door's clear mat reaches along the street and out from the building line (m) */
export const DOOR_CLEAR = { half: 1.3, out: 1.3, stoopHalf: 1.1 };
export const CROSSING_CLEAR = 1.8;
export const SPOT_CLEAR = 3.5;

const DELI = /chinese|caribbean|liquor|deli|bodega|food|chicken|pizza|takeout|grocer|market|fish|wings|bakery|diner|cafe|juice|roti|patty/i;
const CELL = 64;

export interface LitterRealOptions {
  net: RoadNet;
  faces: RealFace[][];
  /** read each time: the outer lots arrive as tiles load */
  lots: () => ReadonlyArray<RealLot>;
  crosswalks: ReadonlyArray<{ a: Vec2; b: Vec2 }>;
  /** spawn, mission spots, interior doors: nothing within SPOT_CLEAR */
  spots?: () => ReadonlyArray<Vec2>;
  tier: Quality;
}

const segDist = (p: Vec2, a: Vec2, b: Vec2): number => {
  const dx = b.x - a.x, dz = b.z - a.z, l2 = dx * dx + dz * dz;
  const t = l2 > 0 ? Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.z - a.z) * dz) / l2)) : 0;
  return Math.hypot(p.x - a.x - dx * t, p.z - a.z - dz * t);
};
const key = (x: number, z: number): number => (Math.floor(x / CELL) + 32768) * 65536 + Math.floor(z / CELL) + 32768;

class Grid<T> {
  private readonly cells = new Map<number, T[]>();
  add(v: T, x0: number, z0: number, x1: number, z1: number): void {
    for (let x = Math.floor(x0 / CELL); x <= Math.floor(x1 / CELL); x++) for (let z = Math.floor(z0 / CELL); z <= Math.floor(z1 / CELL); z++) {
      const k = key(x * CELL, z * CELL);
      const a = this.cells.get(k);
      if (a) a.push(v); else this.cells.set(k, [v]);
    }
  }
  at(x: number, z: number): readonly T[] { return this.cells.get(key(x, z)) ?? []; }
  near(x: number, z: number, r: number): Set<T> {
    const out = new Set<T>();
    for (let i = Math.floor((x - r) / CELL); i <= Math.floor((x + r) / CELL); i++) for (let j = Math.floor((z - r) / CELL); j <= Math.floor((z + r) / CELL); j++) for (const v of this.cells.get(key(i * CELL, j * CELL)) ?? []) out.add(v);
    return out;
  }
}

export class LitterReal implements LitterSource {
  readonly layer: LitterLayer;
  private readonly faceGrid = new Grid<{ f: RealFace; block: number; face: number }>();
  private readonly crossGrid = new Grid<{ a: Vec2; b: Vec2 }>();
  private readonly trees = new Map<string, Vec2>();
  private readonly bins = new Map<string, Vec2>();
  private readonly doorGrid = new Grid<{ a: Vec2; b: Vec2; half: number }>();
  private byFace = new Map<string, RealLot[]>();
  private lotCount = 0;
  private stamp = 0;
  private spotList: ReadonlyArray<Vec2> = [];

  constructor(private readonly o: LitterRealOptions) {
    o.faces.forEach((list, block) => list.forEach((f, face) => {
      this.faceGrid.add({ f, block, face }, Math.min(f.a.x, f.b.x) - 8, Math.min(f.a.z, f.b.z) - 8, Math.max(f.a.x, f.b.x) + 8, Math.max(f.a.z, f.b.z) + 8);
    }));
    for (const c of o.crosswalks) this.crossGrid.add(c, Math.min(c.a.x, c.b.x) - 3, Math.min(c.a.z, c.b.z) - 3, Math.max(c.a.x, c.b.x) + 3, Math.max(c.a.z, c.b.z) + 3);
    this.layer = new LitterLayer(this, o.tier);
  }

  /** tree trunks and corner bins, read from the street furniture's colliders (`rp:tree-*`, `rp:soft-bin-*`), tile by tile */
  addFurniture(cs: ReadonlyArray<StaticCollider>): void {
    let found = false;
    for (const c of cs) {
      if (!c.id) continue;
      const map = c.id.startsWith('rp:tree-') ? this.trees : c.id.startsWith('rp:soft-bin-') ? this.bins : null;
      // ids restart with each build: keyed by place
      if (map) { map.set(`${c.pos.x.toFixed(1)},${c.pos.z.toFixed(1)}`, { x: c.pos.x, z: c.pos.z }); found = true; }
    }
    if (found) { this.stamp++; this.layer?.forget(); }
  }

  version(): number {
    const lots = this.o.lots();
    if (lots.length !== this.lotCount) {
      this.lotCount = lots.length;
      this.byFace = new Map();
      for (const l of lots) {
        const k = `${l.block}:${l.face}`;
        const a = this.byFace.get(k);
        if (a) a.push(l); else this.byFace.set(k, [l]);
        const mx = (l.frontA.x + l.frontB.x) / 2, mz = (l.frontA.z + l.frontB.z) / 2;
        if (l.type !== 'vacant') {
          const d = { a: { x: mx, z: mz }, b: { x: mx + l.outward.x * DOOR_CLEAR.out, z: mz + l.outward.z * DOOR_CLEAR.out }, half: l.type === 'mixeduse' ? DOOR_CLEAR.half : DOOR_CLEAR.stoopHalf };
          this.doorGrid.add(d, mx - 4, mz - 4, mx + 4, mz + 4);
        }
      }
      this.stamp++;
      this.layer?.forget();
    }
    return this.stamp;
  }

  readonly ground = {
    onRoad: (p: Vec2): boolean => this.o.net.isOnRoad(p),
    blocked: (p: Vec2, big: boolean): boolean => {
      const more = big ? 0.55 : 0;
      for (const c of this.crossGrid.at(p.x, p.z)) if (segDist(p, c.a, c.b) < CROSSING_CLEAR + more) return true;
      for (const d of this.doorGrid.at(p.x, p.z)) if (segDist(p, d.a, d.b) < d.half + more) return true;
      for (const q of this.spotList) if (Math.hypot(p.x - q.x, p.z - q.z) < SPOT_CLEAR) return true;
      return false;
    },
  };

  near(x: number, z: number, r: number): LitterStrip[] {
    this.version();
    const spots = this.o.spots?.() ?? [];
    this.spotList = spots;
    const out: LitterStrip[] = [];
    for (const e of this.faceGrid.near(x, z, r)) {
      const s = this.strip(e.block, e.face, e.f);
      if (s && segDist({ x, z }, s.curbA, { x: s.curbA.x + s.u.x * s.len, z: s.curbA.z + s.u.z * s.len }) <= r) out.push(s);
    }
    return out;
  }

  strip(block: number, face: number, f: RealFace): LitterStrip | null {
    const dx = f.b.x - f.a.x, dz = f.b.z - f.a.z, len = Math.hypot(dx, dz);
    if (len < 2 || f.sidewalk < 1.2) return null;
    const u = { x: dx / len, z: dz / len }, out = f.outward;
    const curbA = { x: f.a.x + out.x * f.sidewalk, z: f.a.z + out.z * f.sidewalk };
    const along = (p: Vec2): number => (p.x - curbA.x) * u.x + (p.z - curbA.z) * u.z;
    const k = `${block}:${face}`;
    const lots: StripLot[] = (this.byFace.get(k) ?? []).map((l) => {
      const a = along(l.frontA), b = along(l.frontB);
      const name = `${l.poi?.archetype ?? ''} ${l.poi?.sign ?? ''}`;
      const kind: StripLot['kind'] = l.type === 'vacant' ? 'vacant' : l.type === 'mixeduse' ? (DELI.test(name) ? 'deli' : 'shop') : l.type === 'brownstone' || l.type === 'rowhouse' ? 'house' : 'other';
      return { s0: Math.min(a, b), s1: Math.max(a, b), kind, doorS: (a + b) / 2 };
    }).sort((p, q) => p.s0 - q.s0);
    const mine = (m: Map<string, Vec2>): Vec2[] => [...m.values()].filter((p) => {
      const s = along(p), d = -((p.x - curbA.x) * out.x + (p.z - curbA.z) * out.z);
      return s > -1 && s < len + 1 && d > -0.2 && d < f.sidewalk;
    }).sort((p, q) => along(p) - along(q));
    const mid = { x: curbA.x + u.x * len / 2, z: curbA.z + u.z * len / 2 };
    return {
      key: `${Math.round(f.a.x)},${Math.round(f.a.z)},${Math.round(f.b.x)},${Math.round(f.b.z)}`,
      curbA, u, out, len, sidewalk: f.sidewalk, lots, cornerA: f.corner0 || f.angleA < 179, cornerB: f.corner1 || f.angleB < 179,
      trees: mine(this.trees), bins: mine(this.bins),
      level: litterLevelAt(mid.x, mid.z, `block-${block}`),
      hot: LITTER_SPOTS.filter((q) => { const s = along(q), d = -((q.x - curbA.x) * out.x + (q.z - curbA.z) * out.z); return q.hot && s > 0 && s < len && d > -1 && d < f.sidewalk; }).map((q) => ({ x: q.x, z: q.z })),
    };
  }
}
