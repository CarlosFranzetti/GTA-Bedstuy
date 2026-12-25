// STOPS6: `RoadNet.nearestEdge`, `edgeAt` and `isOnRoad` no longer allocate for every segment they look at. This keeps the old
// code as the reference and asks both the same questions on the whole real map: every answer must be equal to the last bit.
import { describe, it, expect } from 'vitest';
import type { Vec2 } from '@/core/Math2';
import { buildGrid, loadBedstuyData } from '@/world/Grid';
import { closestOnSegment, distance } from '@/world/roadnet/geom';
import type { EdgeHit, RoadNet } from '@/world/roadnet/RoadNet';
import { loadMapSource } from '@/world/roadnet/MapSource';

const CELL = 64;
type Inner = { hash: Map<number, Array<[number, number]>>; key(x: number, z: number): number };
function oldNearest(net: RoadNet, p: Vec2, maxDist = 400, filter?: (edge: number) => boolean): EdgeHit | null {
  const n = net as unknown as Inner;
  const cx = Math.floor(p.x / CELL), cz = Math.floor(p.z / CELL);
  let best = null as { e: number; k: number; t: number; d2: number; q: Vec2 } | null;
  const maxR = Math.ceil(maxDist / CELL) + 1;
  for (let r = 0; r <= maxR; r++) {
    for (let x = cx - r; x <= cx + r; x++) for (let z = cz - r; z <= cz + r; z++) {
      if (Math.max(Math.abs(x - cx), Math.abs(z - cz)) !== r) continue;
      for (const [e, k] of n.hash.get(n.key(x, z)) ?? []) {
        if (filter && !filter(e)) continue;
        const pts = net.edges[e].pts;
        const c = closestOnSegment(p, pts[k], pts[k + 1]);
        if (!best || c.d2 < best.d2 - 1e-9 || (Math.abs(c.d2 - best.d2) <= 1e-9 && e < best.e)) best = { e, k, t: c.t, d2: c.d2, q: c.q };
      }
    }
    if (best && Math.sqrt(best.d2) <= r * CELL) break;
  }
  if (!best || Math.sqrt(best.d2) > maxDist) return null;
  const pts = net.edges[best.e].pts, a = pts[best.k], b = pts[best.k + 1], l = distance(a, b) || 1;
  return { edge: best.e, point: best.q, dist: Math.sqrt(best.d2), s: net.cum[best.e][best.k] + l * best.t, dir: { x: (b.x - a.x) / l, z: (b.z - a.z) / l } };
}
function oldEdgeAt(net: RoadNet, p: Vec2): number | null {
  const h = oldNearest(net, p, 40, (e) => net.edges[e].level === 0);
  if (!h) return null;
  return h.dist <= net.edges[h.edge].width / 2 ? h.edge : null;
}
function oldIsOnRoad(net: RoadNet, p: Vec2): boolean {
  if (oldEdgeAt(net, p) !== null) return true;
  const h = oldNearest(net, p, 40);
  if (!h) return false;
  const e = net.edges[h.edge];
  for (const v of [e.a, e.b]) {
    const r = Math.max(...net.incident[v].map((i) => net.edges[i].width / 2));
    if (net.incident[v].length >= 3 && distance(p, net.nodes[v].p) <= r) return true;
  }
  return false;
}
const same = (a: EdgeHit | null, b: EdgeHit | null): boolean => a === null || b === null ? a === b
  : a.edge === b.edge && Object.is(a.dist, b.dist) && Object.is(a.s, b.s) && Object.is(a.point.x, b.point.x) && Object.is(a.point.z, b.point.z) && Object.is(a.dir.x, b.dir.x) && Object.is(a.dir.z, b.dir.z);

describe('STOPS6: the nearest edge without garbage', () => {
  it('gives the old answers on the real map: 60,000 points, with and without a filter, near and far limits', async () => {
    const net = (await loadMapSource('?map=real', buildGrid(loadBedstuyData()))).net;
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    for (const n of net.nodes) { x0 = Math.min(x0, n.p.x); x1 = Math.max(x1, n.p.x); z0 = Math.min(z0, n.p.z); z1 = Math.max(z1, n.p.z); }
    let seed = 12345; const rnd = (): number => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
    const named = (e: number): boolean => net.edges[e].name.length % 2 === 0;
    let bad = 0, hits = 0, road = 0, nulls = 0;
    for (let i = 0; i < 60000; i++) {
      // a third on the box (some outside it), a third near a node, a third exactly on a centreline point or a node
      let p: Vec2;
      if (i % 3 === 0) p = { x: x0 - 300 + rnd() * (x1 - x0 + 600), z: z0 - 300 + rnd() * (z1 - z0 + 600) };
      else if (i % 3 === 1) { const n = net.nodes[Math.floor(rnd() * net.nodes.length)].p; p = { x: n.x + (rnd() - 0.5) * 60, z: n.z + (rnd() - 0.5) * 60 }; }
      else { const e = net.edges[Math.floor(rnd() * net.edges.length)], q = e.pts[Math.floor(rnd() * e.pts.length)]; p = { x: q.x, z: q.z }; }
      const a = net.nearestEdge(p), b = oldNearest(net, p);
      if (!same(a, b)) bad++;
      if (a) hits++; else nulls++;
      if (!same(net.nearestEdge(p, 40), oldNearest(net, p, 40))) bad++;
      if (!same(net.nearestEdge(p, 200, named), oldNearest(net, p, 200, named))) bad++;
      if (net.edgeAt(p) !== oldEdgeAt(net, p)) bad++;
      const r = net.isOnRoad(p);
      if (r !== oldIsOnRoad(net, p)) bad++;
      if (r) road++;
      if (net.streetNameAt(p) !== (b ? net.edges[b.edge].name : '')) bad++;
    }
    expect(bad).toBe(0);
    expect(hits).toBeGreaterThan(50000); expect(nulls).toBeGreaterThan(0); // both kinds of answer were tried
    expect(road).toBeGreaterThan(5000); expect(road).toBeLessThan(55000);
  });
});
