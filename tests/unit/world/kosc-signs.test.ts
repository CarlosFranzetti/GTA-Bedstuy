/** BUGS26: two shop boards east of the residence were half hidden behind street trees, and the roof dishes read as white cones. */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { Rng } from '@/core/Rng';
import type { IMaterialLibrary } from '@/world/types';
import { Kit } from '@/world/landmarks/kit';
import { buildFacadeRun } from '@/world/landmarks/facadeKit/build';
import { KOSC_EAST_SITES } from '@/world/landmarks/facadeKit/koscEast';
import { satelliteDish } from '@/world/landmarks/facadeKit/yard';
import { RoadNet } from '@/world/roadnet/RoadNet';
import type { RoadNetJson } from '@/world/roadnet/codec';
import { deriveGeometry } from '@/world/roadnet/derive';
import { buildSidewalkGraph } from '@/world/roadnet/sidewalks';
import { chunkLayoutFromBounds } from '@/world/roadnet/chunksReal';
import { buildRealProps } from '@/world/roadnet/propsReal';
import { nodeControl } from '@/world/roadnet/signalPhases';
import { decodeTreeData } from '@/world/roadnet/treeData';

function stubLib(): IMaterialLibrary {
  const cache = new Map<string, THREE.Material>();
  const get = (k: string): THREE.Material => { let m = cache.get(k); if (!m) { m = new THREE.MeshStandardMaterial(); m.name = k; cache.set(k, m); } return m; };
  return { get: (key: string, v = 0) => get(`${key}:${v}`), awning: (c: string, t: string) => get(`aw:${c}|${t}`), sign: (t: string) => get(`sign:${t}`), carPaint: () => get('paint'), setNight: () => undefined } as unknown as IMaterialLibrary;
}

/** the two boards as built: their box in the world and the way they face */
function boards(names: string[]): Array<{ name: string; box: THREE.Box3; out: THREE.Vector3 }> {
  const found: Array<{ name: string; box: THREE.Box3; out: THREE.Vector3 }> = [];
  for (const row of KOSC_EAST_SITES) {
    const s = row.site, k = new Kit(stubLib(), { ox: s.ax, oz: s.az, fx: s.fx, fz: s.fz, nx: s.nx, nz: s.nz }, row.id);
    for (const _ of buildFacadeRun({ k, row, detail: 2 } as never)) void _;
    for (const m of k.finish()) {
      const name = (m.material as THREE.Material).name.replace('sign:', '');
      if (!names.includes(name)) continue;
      found.push({ name, box: new THREE.Box3().setFromBufferAttribute(m.geometry.getAttribute('position') as THREE.BufferAttribute), out: new THREE.Vector3().fromBufferAttribute(m.geometry.getAttribute('normal') as THREE.BufferAttribute, 0) });
    }
  }
  return found;
}

describe('Kosciuszko east boards', () => {
  it('have no street trunk standing in front of them', () => {
    const signs = boards(['PINK PELICAN NAILS', 'THE STOOP ASSEMBLY']);
    expect(signs.map((b) => b.name).sort()).toEqual(['PINK PELICAN NAILS', 'THE STOOP ASSEMBLY']);
    const file = readFileSync('public/data/real/trees.bin');
    const surveyed = decodeTreeData(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength) as ArrayBuffer)!;
    const net = RoadNet.fromJson(JSON.parse(readFileSync('src/world/data/roadnet-r4.json', 'utf8')) as RoadNetJson);
    const derived = deriveGeometry(net);
    const lib = { get: () => new THREE.MeshBasicMaterial(), sign: () => new THREE.MeshBasicMaterial() } as unknown as IMaterialLibrary;
    const pr = buildRealProps({
      net, derived, sidewalks: buildSidewalkGraph(net, derived), materials: lib, rng: new Rng(3), layout: chunkLayoutFromBounds(net.bounds), surveyed, tier: 'medium',
      controls: nodeControl(net, JSON.parse(readFileSync('src/world/data/roadnet-controls-r4.json', 'utf8'))),
      regionFn: (p) => p.x > 200 && p.x < 320 && Math.abs(p.z) < 60,
    });
    const trunks = pr.colliders.filter((c) => c.id?.startsWith('rp:tree'));
    expect(trunks.length).toBeGreaterThan(8); // the rest of the street keeps its trees
    for (const { name, box, out } of signs) {
      const inFront = trunks.filter((t) => {
        const dx = t.pos.x - (box.min.x + box.max.x) / 2, dz = t.pos.z - (box.min.z + box.max.z) / 2;
        const ahead = dx * out.x + dz * out.z, aside = Math.abs(dx * out.z - dz * out.x), half = Math.hypot(box.max.x - box.min.x, box.max.z - box.min.z) / 2;
        return ahead > 0 && ahead < 9 && aside < half + 1;
      });
      expect(inFront.map((t) => [t.pos.x, t.pos.z]), name).toEqual([]);
    }
  });

  it('a roof dish is a flat plate, not a cone, and costs no more triangles', () => {
    for (const [fine, most] of [[true, 9], [false, 6]] as const) {
      const k = new Kit(stubLib(), { ox: 0, oz: 0, fx: 1, fz: 0, nx: 0, nz: 1 }, 'dish');
      satelliteDish(k, k.flatM, [0, 3, 0], [0, -1], 0.4, fine);
      const [m] = k.finish(), pos = m.geometry.getAttribute('position'), nor = m.geometry.getAttribute('normal');
      expect(pos.count / 3).toBeLessThanOrEqual(most);
      // the face looks forward and up, all one way
      expect(nor.getY(0)).toBeGreaterThan(0.4); expect(nor.getZ(0)).toBeLessThan(-0.4);
    }
  });
});
