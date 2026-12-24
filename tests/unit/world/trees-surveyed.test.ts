import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { Rng } from '@/core/Rng';
import type { IMaterialLibrary } from '@/world/types';
import { RoadNet } from '@/world/roadnet/RoadNet';
import type { RoadNetJson } from '@/world/roadnet/codec';
import { deriveGeometry } from '@/world/roadnet/derive';
import { buildSidewalkGraph } from '@/world/roadnet/sidewalks';
import { chunkLayoutFromBounds } from '@/world/roadnet/chunksReal';
import { buildRealProps, TREE_KEEP_OFF } from '@/world/roadnet/propsReal';
import { nodeControl } from '@/world/roadnet/signalPhases';
import { decodeTreeData } from '@/world/roadnet/treeData';
import { buildRealTrunk, realKindOf, realPartsFor, REAL_FORMS } from '@/world/props/treeReal';

const file = readFileSync('public/data/real/trees.bin');
const trees = decodeTreeData(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength) as ArrayBuffer)!;
const lib = { get: () => new THREE.MeshBasicMaterial(), sign: () => new THREE.MeshBasicMaterial() } as unknown as IMaterialLibrary;

describe('surveyed street trees', () => {
  it('the data file decodes, stays small and rejects rubbish', () => {
    expect(trees.count).toBeGreaterThan(15000);
    expect(file.byteLength).toBeLessThan(250_000);
    expect(decodeTreeData(new ArrayBuffer(3))).toBeNull();
    expect(decodeTreeData(new ArrayBuffer(16))).toBeNull();
    for (let i = 0; i < trees.count; i += 997) { expect(trees.species[i]).toBeLessThanOrEqual(9); expect(trees.dbhIn[i]).toBeGreaterThan(0); }
  });

  it('places them where the data says, off the roadway and off the built doorways', () => {
    const data = JSON.parse(readFileSync('src/world/data/roadnet-r4.json', 'utf8')) as RoadNetJson;
    const net = RoadNet.fromJson(data);
    const d = deriveGeometry(net);
    const sw = buildSidewalkGraph(net, d);
    const controls = nodeControl(net, JSON.parse(readFileSync('src/world/data/roadnet-controls-r4.json', 'utf8')));
    const pr = buildRealProps({
      net, derived: d, sidewalks: sw, materials: lib, rng: new Rng(3), layout: chunkLayoutFromBounds(net.bounds), controls, surveyed: trees, tier: 'medium',
      regionFn: (p) => p.x > -260 && p.x < 500 && Math.abs(p.z) < 100,
    });
    const trunks = pr.colliders.filter((c) => c.id?.startsWith('rp:tree'));
    // the block east of Throop: 26 trees in the data along this stretch
    const block = trunks.filter((c) => c.pos.x > 6 && c.pos.x < 236 && Math.abs(c.pos.z) < 12);
    expect(block.length).toBeGreaterThanOrEqual(20);
    let near = 0;
    for (const c of trunks) {
      expect(net.isOnRoad(c.pos)).toBe(false);
      for (const [x0, x1, z0, z1] of TREE_KEEP_OFF) expect(c.pos.x > x0 && c.pos.x < x1 && c.pos.z > z0 && c.pos.z < z1).toBe(false);
      for (let i = 0; i < trees.count; i++) if (Math.hypot(trees.x[i] - c.pos.x, trees.z[i] - c.pos.z) < 4) { near++; break; }
    }
    expect(near / trunks.length).toBeGreaterThan(0.9);
  });

  it('each species gets its kind, and the phone and low crowns stay within the old budget', () => {
    expect([1, 2, 3, 4, 9].map((s) => REAL_FORMS.indexOf(REAL_FORMS[realKindOf(s)]))).toEqual([0, 1, 3, 2, 4]);
    for (let s = 0; s <= 9; s++) expect(realPartsFor(s, 1, 0.4, true).clouds.length).toBeLessThanOrEqual(5);
    expect(buildRealTrunk(true).getAttribute('position').count / 3).toBeLessThanOrEqual(70);
  });
});
