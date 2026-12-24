// STOPS3: the lane node ahead of a car, through 40 m cells, is the node the loop over every node gives: on the real map's lane
// graph (the whole grown network), for poses on the lanes, beside them, between them and far outside.
import { describe, expect, it } from 'vitest';
import { Rng } from '@/core/Rng';
import { nodeAhead, nodeAheadSlow } from '@/entities/laneIndex';
import r4 from '@/world/data/roadnet-r4.json';
import controlsR4 from '@/world/data/roadnet-controls-r4.json';
import type { RoadNetJson } from '@/world/roadnet/codec';
import { deriveGeometry } from '@/world/roadnet/derive';
import { RoadNet } from '@/world/roadnet/RoadNet';
import { buildSidewalkGraph } from '@/world/roadnet/sidewalks';
import { makeRealTraffic } from '@/world/roadnet/trafficReal';
import type { LaneNode } from '@/world/types';

describe('the lane node ahead, through cells', () => {
  it('is the plain loop\'s node on the real map', () => {
    const net = RoadNet.fromJson(r4 as unknown as RoadNetJson), derived = deriveGeometry(net);
    const nodes = makeRealTraffic(net, derived, buildSidewalkGraph(net, derived), controlsR4).grid.lanes.nodes;
    const list: LaneNode[] = Object.values(nodes), rng = new Rng(11);
    expect(list.length).toBeGreaterThan(20000);
    let found = 0, none = 0, slow = 0, fast = 0;
    const check = (x: number, z: number, h: number): void => {
      const t0 = performance.now(), a = nodeAheadSlow(nodes, { x, z }, h), t1 = performance.now(), b = nodeAhead(nodes, { x, z }, h), t2 = performance.now();
      slow += t1 - t0; fast += t2 - t1;
      if (a !== b) throw new Error(`pose ${x}, ${z}, ${h}: plain ${a?.id}, cells ${b?.id}`);
      if (a) found++; else none++;
    };
    for (let k = 0; k < 500; k++) {
      const n = list[Math.floor(rng.next() * list.length)];
      check(n.pos.x, n.pos.z, n.heading);                                                        // a police car is put on a node, facing along it
      check(n.pos.x + rng.range(-6, 6), n.pos.z + rng.range(-6, 6), n.heading + rng.range(-1.2, 1.2));      // a car knocked off its line
      check(n.pos.x + rng.range(-90, 90), n.pos.z + rng.range(-90, 90), rng.range(-7, 7));        // anywhere, any heading (also outside -pi .. pi)
      check(Math.round(n.pos.x / 40) * 40, Math.round(n.pos.z / 40) * 40, n.heading);             // on the corner of four cells
    }
    check(1e6, -1e6, 0); check(0, 0, NaN);
    console.log(`[stops3] ${found + none} poses (${found} with a node ahead) on ${list.length} lane nodes: plain ${slow.toFixed(0)} ms, cells ${fast.toFixed(0)} ms`);
    expect(found).toBeGreaterThan(1200);
    expect(fast).toBeLessThan(slow * 0.2);
  }, 600000);

  it('a small hand-made graph takes the plain loop and may still grow', () => {
    const mk = (id: string, x: number, z: number): LaneNode => ({ id, pos: { x, z }, streetId: 's', heading: 0, stopLine: false });
    const nodes: Record<string, LaneNode> = { a: mk('a', 0, -10) };
    expect(nodeAhead(nodes, { x: 0, z: 0 }, 0)?.id).toBe('a');
    nodes.b = mk('b', 0, -5);
    expect(nodeAhead(nodes, { x: 0, z: 0 }, 0)?.id).toBe('b');
  });
});
