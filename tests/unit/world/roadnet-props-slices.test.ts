/** STOPS2: a furniture tile made in slices is the tile made at once, and the streamer puts it into the world only when it is whole. */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { Rng } from '@/core/Rng';
import type { IMaterialLibrary, StaticCollider } from '@/world/types';
import { RoadNet } from '@/world/roadnet/RoadNet';
import type { RoadNetJson } from '@/world/roadnet/codec';
import { deriveGeometry } from '@/world/roadnet/derive';
import { buildSidewalkGraph } from '@/world/roadnet/sidewalks';
import { chunkLayoutFromBounds } from '@/world/roadnet/chunksReal';
import { buildRealProps, buildRealPropsSteps, type RealProps, type RealPropsOptions } from '@/world/roadnet/propsReal';
import { nodeControl } from '@/world/roadnet/signalPhases';
import { decodeTreeData } from '@/world/roadnet/treeData';
import { RingPropsStreamer } from '@/world/roadnet/propsStream';

const file = readFileSync('public/data/real/trees.bin');
const trees = decodeTreeData(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength) as ArrayBuffer)!;
const lib = { get: () => new THREE.MeshBasicMaterial(), sign: () => new THREE.MeshBasicMaterial() } as unknown as IMaterialLibrary;
const net = RoadNet.fromJson(JSON.parse(readFileSync('src/world/data/roadnet-r4.json', 'utf8')) as RoadNetJson);
const d = deriveGeometry(net), sw = buildSidewalkGraph(net, d);
const controls = nodeControl(net, JSON.parse(readFileSync('src/world/data/roadnet-controls-r4.json', 'utf8')));
const optsFor = (inTile: (p: { x: number; z: number }) => boolean, key: string): RealPropsOptions =>
  ({ net, derived: d, sidewalks: sw, materials: lib, rng: new Rng(`t:${key}`), layout: chunkLayoutFromBounds(net.bounds), controls, surveyed: trees, tier: 'high', regionFn: inTile });
const tile = (ix: number, iz: number) => (p: { x: number; z: number }): boolean => p.x >= ix * 512 && p.x < (ix + 1) * 512 && p.z >= iz * 512 && p.z < (iz + 1) * 512;

/** everything that is seen or bumped into, as numbers */
function print(p: RealProps): string {
  const parts: string[] = [];
  for (const c of p.colliders) parts.push(`${c.id}:${c.pos.x.toFixed(3)},${c.pos.z.toFixed(3)}`);
  for (const m of p.chunkMeshes) {
    const im = m as THREE.InstancedMesh;
    let sum = 0;
    if (im.isInstancedMesh) for (let i = 0; i < im.count * 16; i++) sum += (im.instanceMatrix.array[i] as number) * ((i % 7) + 1);
    else { const a = m.geometry.getAttribute('position').array; for (let i = 0; i < a.length; i += 3) sum += a[i] + 2 * a[i + 1] + 3 * a[i + 2]; }
    parts.push(`${m.name}:${im.isInstancedMesh ? im.count : m.geometry.getAttribute('position').count}:${sum.toFixed(2)}`);
  }
  parts.push(`lamps ${p.lamps.length}`, JSON.stringify({ ...p.stats, ms: 0 }));
  return parts.join('|');
}

describe('street furniture in slices', () => {
  it('a tile made with a pause at every chance is the tile made at once', () => {
    for (const [ix, iz] of [[3, 2], [-3, 1]]) {
      const whole = buildRealProps(optsFor(tile(ix, iz), 'a'));
      expect(whole.stats.meshes).toBeGreaterThan(50);
      const it = buildRealPropsSteps(optsFor(tile(ix, iz), 'a'), 0);
      let n = 0, worst = 0, sum = 0, r: IteratorResult<void, RealProps>;
      for (;;) { const t0 = performance.now(); r = it.next(); const ms = performance.now() - t0; n++; sum += ms; if (ms > worst) worst = ms; if (r.done) break; }
      expect(print(r.value)).toBe(print(whole));
      expect(n).toBeGreaterThan(100);
      console.log(`[props] tile ${ix},${iz}: ${n} slices, ${sum.toFixed(0)} ms, longest ${worst.toFixed(1)} ms (${(100 * worst / sum).toFixed(0)} percent)`);
      expect(worst).toBeLessThan(sum * 0.5);
    }
  }, 120000);

  it('the streamer makes a tile over several updates, adds it whole, and builds at once when asked to settle', () => {
    const mk = (steps: boolean) => {
      const parent = new THREE.Group(), added: StaticCollider[] = [];
      const s = new RingPropsStreamer({
        build: (inTile, key) => buildRealProps(optsFor(inTile, key)),
        buildSteps: steps ? (inTile, key) => buildRealPropsSteps(optsFor(inTile, key), 0) : undefined,
        parent, colliders: { add: (c) => { added.push(...c); }, remove: (ids) => { for (const id of ids) { const i = added.findIndex((c) => c.id === id); if (i >= 0) added.splice(i, 1); } } },
        bounds: net.bounds, covered: () => false, load: 40, drop: 400, range: 300,
      });
      return { s, parent, added };
    };
    const at = { x: 3 * 512 + 256, z: 2 * 512 + 256 };
    const a = mk(true);
    a.s.update(at.x, at.z);
    expect(a.s.building).toBe(true);
    expect(a.parent.children.length).toBe(0);            // nothing of a half-made tile is in the world
    expect(a.added.length).toBe(0);
    let calls = 1;
    while (a.s.building && calls < 100000) { a.s.update(at.x, at.z); calls++; }
    expect(calls).toBeGreaterThan(50);
    expect(a.s.resident).toBe(1);
    expect(a.s.totalBuilt).toBe(1);
    const b = mk(false);
    b.s.update(at.x, at.z);
    expect(b.s.resident).toBe(1);
    expect(a.added.map((c) => `${c.id}:${c.pos.x.toFixed(3)},${c.pos.z.toFixed(3)}`)).toEqual(b.added.map((c) => `${c.id}:${c.pos.x.toFixed(3)},${c.pos.z.toFixed(3)}`));
    expect(a.s.stats()).toEqual(b.s.stats());
    expect(a.s.lamps.length).toBe(b.s.lamps.length);
    // leaving before it is done: the tile is forgotten and nothing arrives later
    const c = mk(true);
    c.s.update(at.x, at.z);
    for (let i = 0; i < 5; i++) c.s.update(at.x, at.z);
    expect(c.s.building).toBe(true);
    c.s.update(at.x + 5000, at.z);                        // far beyond `drop`, outside the map: nothing new is asked for
    expect(c.s.building).toBe(false);
    for (let i = 0; i < 50; i++) c.s.update(at.x + 5000, at.z);
    expect(c.parent.children.length).toBe(0);
    expect(c.added.length).toBe(0);
    // settle: at once
    const e = mk(true);
    e.s.settle(at.x, at.z);
    expect(e.s.building).toBe(false);
    expect(e.s.stats()).toEqual(b.s.stats());
  }, 120000);
});
