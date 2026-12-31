/** SIDEJOBS: what the jobs need to know about the streets: kerb spots, places by name, and whether a car has just gone through a red. No three.js. */
import type { Vec2 } from '@/core/Math2';
import { hyp } from '@/core/Math2';
import type { Rng } from '@/core/Rng';
import type { Graph } from '@/world/types';

export interface Place { name: string; x: number; z: number }

/** the pavement node nearest a point, not one at a crossing's end */
export function kerbNear(graph: Graph, p: Vec2, crosswalks?: ReadonlySet<string>): Vec2 | null {
  let best: Vec2 | null = null, bd = Infinity;
  for (const id in graph.nodes) {
    if (crosswalks?.has(id)) continue;
    const n = graph.nodes[id].pos, d = hyp(n.x - p.x, n.z - p.z);
    if (d < bd) { bd = d; best = n; }
  }
  return best;
}

/** a pavement node between `lo` and `hi` metres away, ahead of the car when there is one there */
export function kerbAway(graph: Graph, from: Vec2, heading: number, lo: number, hi: number, rng: Rng, crosswalks?: ReadonlySet<string>): Vec2 | null {
  const fx = Math.sin(heading), fz = -Math.cos(heading), ahead: Vec2[] = [], any: Vec2[] = [], all: Vec2[] = [];
  for (const id in graph.nodes) {
    if (crosswalks?.has(id)) continue;
    const p = graph.nodes[id].pos, dx = p.x - from.x, dz = p.z - from.z, d = hyp(dx, dz);
    if (d < lo) continue;
    all.push(p);
    if (d > hi) continue;
    any.push(p);
    if (dx * fx + dz * fz > d * 0.3) ahead.push(p);
  }
  const pool = ahead.length ? ahead : any.length ? any : all;
  return pool.length ? pool[rng.int(0, pool.length - 1)] : null;
}

/** places to be driven to: one of each name, far enough to be a ride */
export function farPlaces(places: readonly Place[], from: Vec2, lo: number, hi: number): Place[] {
  const seen = new Set<string>(), far: Place[] = [], near: Place[] = [];
  for (const p of places) {
    if (seen.has(p.name)) continue;
    seen.add(p.name);
    const d = hyp(p.x - from.x, p.z - from.z);
    if (d < 60) continue;
    (d >= lo && d <= hi ? far : near).push(p);
  }
  return far.length >= 3 ? far : [...far, ...near];
}

export interface Crossing { intersectionId: string; crossedStreetId: string }
export interface Lights { hasSignal(id: string): boolean; phaseFor(id: string, street: string): string }
interface Mark { x: number; z: number; ex: number; ez: number; id: string; street: string }

const CELL = 40;

/**
 * Red lights run. Each crosswalk's middle stands in the road it crosses; a car driving along that road past it has that road's light in
 * front of it. One say per junction every few seconds: the far crosswalk of a junction entered on green or amber does not count.
 */
export class RedRunner {
  private readonly cells = new Map<string, Mark[]>();
  private readonly passed = new Map<string, number>();
  private clock = 0;

  constructor(graph: Graph, crossings: ReadonlyMap<string, unknown> | undefined, private readonly lights: Lights | undefined) {
    if (!crossings || !lights) return;
    for (const [key, v] of crossings) {
      const [a, b] = key.split('>'), c = v as Crossing;
      const p = graph.nodes[a]?.pos, q = graph.nodes[b]?.pos;
      if (!p || !q || a > b || !lights.hasSignal(c.intersectionId)) continue;
      const l = hyp(q.x - p.x, q.z - p.z) || 1;
      const m: Mark = { x: (p.x + q.x) / 2, z: (p.z + q.z) / 2, ex: (q.x - p.x) / l, ez: (q.z - p.z) / l, id: c.intersectionId, street: c.crossedStreetId };
      const k = `${Math.floor(m.x / CELL)},${Math.floor(m.z / CELL)}`;
      const list = this.cells.get(k);
      if (list) list.push(m); else this.cells.set(k, [m]);
    }
  }

  /** true the moment the car runs one */
  update(dt: number, at: Vec2, vel: Vec2): boolean {
    this.clock += dt;
    const speed = hyp(vel.x, vel.z);
    if (speed < 3) return false;
    const cx = Math.floor(at.x / CELL), cz = Math.floor(at.z / CELL);
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
      for (const m of this.cells.get(`${cx + i},${cz + j}`) ?? []) {
        if (hyp(m.x - at.x, m.z - at.z) > 3.5 || Math.abs(vel.x * m.ex + vel.z * m.ez) > speed * 0.5) continue;
        const was = this.passed.get(m.id);
        this.passed.set(m.id, this.clock);
        if (was !== undefined && this.clock - was < 6) continue;
        if (this.lights!.phaseFor(m.id, m.street) === 'red') return true;
      }
    }
    return false;
  }
}
