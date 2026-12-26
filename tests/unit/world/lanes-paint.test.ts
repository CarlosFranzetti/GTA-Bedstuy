/** LANES: the DeKalb paint covers Tompkins to Marcus Garvey only, keeps the travel lane clear of the bus and bike lanes, and stays cheap. */
import { describe, expect, it } from 'vitest';
import r4 from '@/world/data/roadnet-r4.json';
import type { RoadNetJson } from '@/world/roadnet/codec';
import { deriveGeometry } from '@/world/roadnet/derive';
import { buildLaneGraphDetailed } from '@/world/roadnet/lanes';
import { centreZ, LANE_Q, lanePaintGeometry, lanesBlocks } from '@/world/roadnet/lanePaint';
import { RoadNet } from '@/world/roadnet/RoadNet';

const net = RoadNet.fromJson(r4 as unknown as RoadNetJson);
const d = deriveGeometry(net);
const blocks = lanesBlocks(net, d);

describe('DeKalb lane paint', () => {
  it('paints the two westbound blocks from Tompkins to Marcus Garvey', () => {
    expect(blocks).toHaveLength(2);
    expect(blocks[0].west).toBeGreaterThan(-242);
    expect(blocks[1].east).toBeLessThan(242);
    expect(centreZ(blocks[0], -120)).toBeCloseTo(-82.5, 0);
  });

  it('stays on the DeKalb roadway and under the triangle budget', () => {
    const g = lanePaintGeometry(blocks);
    const p = g.getAttribute('position');
    expect(g.index!.count / 3).toBeLessThan(5000);
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), b = blocks.find((k) => x <= k.east) ?? blocks[1];
      expect(Math.abs(p.getZ(i) - centreZ(b, x))).toBeLessThanOrEqual(6.1 + 0.1);
      expect(Math.abs(p.getX(i))).toBeLessThan(242);
    }
  });

  it('the lane the traffic drives keeps a truck (2.5 m wide) out of the bus lane, the buffer and the bike lane', () => {
    const lanes = buildLaneGraphDetailed(net, d);
    let n = 0;
    for (const c of lanes.chains) {
      const e = net.edges[c.edge];
      const a = net.nodes[e.a].p, b = net.nodes[e.b].p;
      if (e.name !== 'Dekalb Ave' || Math.min(a.x, b.x) < -260 || Math.max(a.x, b.x) > 260) continue;
      for (const id of c.nodeIds) {
        const at = lanes.graph.nodes[id].pos;
        const q = at.z - (centreZ(at.x < 0 ? blocks[0] : blocks[1], at.x) - 6.1);
        expect(q - 1.25).toBeGreaterThan(LANE_Q.busLine[1]);
        expect(q + 1.25).toBeLessThan(LANE_Q.buffer[0]);
        n++;
      }
    }
    expect(n).toBeGreaterThan(10);
  });
});
