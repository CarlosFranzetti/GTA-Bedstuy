// STOPS3: which lane node lies ahead of a car. `TrafficAgent.resync` asked every node of the map (84,000 on the real map, three times for each police car
// that arrives: 13 medians of a frame in the probe). The nodes are now kept in 40 m cells, in the order the plain loop meets them; a query reads the cells
// within reach and scores those nodes with the plain loop's arithmetic, and of equal scores the node the plain loop meets first wins: the same node.
// The lane graph must not change once a car has asked (it is built with the map and never touched after).
import { angleDiff, hyp, type Vec2 } from '@/core/Math2';
import type { LaneNode } from '@/world/types';

const REACH = 80, CELL = 40, SMALL = 512;

/** the plain loop: the nearest node within 80 m that lies ahead of the pose and within 1 rad of its heading (distance + 5 x the heading error), or null */
export function nodeAheadSlow(nodes: Record<string, LaneNode>, pos: Vec2, heading: number): LaneNode | null {
  const fx = Math.sin(heading), fz = -Math.cos(heading);
  let best: LaneNode | null = null, bestScore = Infinity;
  for (const id in nodes) {
    const n = nodes[id];
    const dx = n.pos.x - pos.x;
    const dz = n.pos.z - pos.z;
    const d = hyp(dx, dz);
    if (d > REACH) continue;
    if (Math.abs(angleDiff(heading, n.heading)) > 1.0) continue;
    const ahead = dx * fx + dz * fz;
    if (ahead < 0.5) continue;
    const score = d + Math.abs(angleDiff(heading, n.heading)) * 5;
    if (score < bestScore) { bestScore = score; best = n; }
  }
  return best;
}

interface Index { list: LaneNode[]; cells: Map<number, number[]>; small: boolean }
const INDEX = new WeakMap<object, Index>();
const keyOf = (cx: number, cz: number): number => (cx + 32768) * 65536 + (cz + 32768);
function indexOf(nodes: Record<string, LaneNode>): Index {
  let ix = INDEX.get(nodes);
  if (ix) return ix;
  const list: LaneNode[] = [];
  for (const id in nodes) list.push(nodes[id]);
  const cells = new Map<number, number[]>(), small = list.length < SMALL;
  if (!small) for (let i = 0; i < list.length; i++) {
    const k = keyOf(Math.floor(list[i].pos.x / CELL), Math.floor(list[i].pos.z / CELL)), c = cells.get(k);
    if (c) c.push(i); else cells.set(k, [i]);
  }
  ix = { list, cells, small };
  INDEX.set(nodes, ix);
  return ix;
}

/** `nodeAheadSlow` through the cells: the same node */
export function nodeAhead(nodes: Record<string, LaneNode>, pos: Vec2, heading: number): LaneNode | null {
  const ix = indexOf(nodes);
  if (ix.small || !isFinite(pos.x) || !isFinite(pos.z)) return nodeAheadSlow(nodes, pos, heading);
  const fx = Math.sin(heading), fz = -Math.cos(heading), R = REACH + 0.01, list = ix.list;
  const x0 = Math.floor((pos.x - R) / CELL), x1 = Math.floor((pos.x + R) / CELL), z0 = Math.floor((pos.z - R) / CELL), z1 = Math.floor((pos.z + R) / CELL);
  let best = -1, bestScore = Infinity;
  for (let cx = x0; cx <= x1; cx++) for (let cz = z0; cz <= z1; cz++) {
    const c = ix.cells.get(keyOf(cx, cz));
    if (!c) continue;
    for (let k = 0; k < c.length; k++) {
      const i = c[k], n = list[i];
      const dx = n.pos.x - pos.x;
      const dz = n.pos.z - pos.z;
      const d = hyp(dx, dz);
      if (d > REACH) continue;
      if (Math.abs(angleDiff(heading, n.heading)) > 1.0) continue;
      const ahead = dx * fx + dz * fz;
      if (ahead < 0.5) continue;
      const score = d + Math.abs(angleDiff(heading, n.heading)) * 5;
      if (score < bestScore || (score === bestScore && i < best)) { bestScore = score; best = i; }
    }
  }
  return best < 0 ? null : list[best];
}
