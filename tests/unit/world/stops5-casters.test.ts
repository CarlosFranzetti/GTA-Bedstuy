import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { Rng } from '@/core/Rng';
import type { IMaterialLibrary, MaterialKey } from '@/world/types';
import { RoadNet } from '@/world/roadnet/RoadNet';
import { deriveGeometry } from '@/world/roadnet/derive';
import { blockFaces } from '@/world/roadnet/faces';
import { placeLotsDetailed, type RealLot } from '@/world/roadnet/lotsReal';
import { chunkLayoutFromBounds } from '@/world/roadnet/chunksReal';
import { RealBuildingStreamer } from '@/world/roadnet/buildingStream';
import { shadowOnlyMesh, shadowOnlyJob, shadowOnlyMeshes, disposeShadowOnly } from '@/render/ShadowOnly';

class StubMaterials implements IMaterialLibrary {
  private cache = new Map<string, THREE.Material>();
  private mk(k: string): THREE.Material { let m = this.cache.get(k); if (!m) { m = new THREE.MeshStandardMaterial(); m.name = k; this.cache.set(k, m); } return m; }
  get(key: MaterialKey, variant = 0): THREE.Material { return this.mk(`${key}:${variant}`); }
  awning(color: string, text: string): THREE.Material { return this.mk(`awning:${color}:${text}`); }
  sign(text: string, bg = '', fg = ''): THREE.Material { return this.mk(`sign:${text}:${bg}:${fg}`); }
  carPaint(color: string): THREE.Material { return this.mk(`car:${color}`); }
  setNight(): void { /* noop */ }
}

const core = (await import('@/world/data/roadnet-core.json')).default as unknown as import('@/world/roadnet/codec').RoadNetJson;
const lotsJson = (await import('@/world/data/raw/lots-real-r1r2a.json')).default as unknown as { lots: unknown[] };
const net = RoadNet.fromJson(core);
const d = deriveGeometry(net);
const lots: RealLot[] = placeLotsDetailed(net, d, blockFaces(net, d), lotsJson).lots;
const layout = chunkLayoutFromBounds(net.bounds);
const mats = new StubMaterials();

/** the merge as it was before STOPS5 (commit fbc4bb59), kept here as the reference: three.js' own bounds */
function oldMerge(parts: readonly THREE.BufferGeometry[]): THREE.BufferGeometry {
  let n = 0;
  for (const g of parts) n += g.index ? g.index.count : g.getAttribute('position').count;
  const pos = new Float32Array(n * 3);
  let at = 0;
  for (const g of parts) {
    const p = g.getAttribute('position'), idx = g.index, c = idx ? idx.count : p.count;
    if (!idx && p.array instanceof Float32Array && p.itemSize === 3 && !(p as THREE.InterleavedBufferAttribute).isInterleavedBufferAttribute) { pos.set(p.array.subarray(0, c * 3), at); at += c * 3; continue; }
    for (let i = 0; i < c; i++) { const v = idx ? idx.getX(i) : i; pos[at++] = p.getX(v); pos[at++] = p.getY(v); pos[at++] = p.getZ(v); }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.computeBoundingSphere();
  geo.computeBoundingBox();
  return geo;
}
const bits = (a: ArrayLike<number>): string => Array.from(new BigUint64Array(new Float64Array(Array.from(a)).buffer), (x) => x.toString(16)).join(' ');
const sameBits = (a: Float32Array, b: Float32Array): boolean => { const u = new Uint32Array(a.buffer, a.byteOffset, a.length), v = new Uint32Array(b.buffer, b.byteOffset, b.length); for (let i = 0; i < u.length; i++) if (u[i] !== v[i]) return false; return true; };
function same(got: THREE.BufferGeometry, want: THREE.BufferGeometry): void {
  const a = got.getAttribute('position').array as Float32Array, b = want.getAttribute('position').array as Float32Array;
  expect(a.length).toBe(b.length);
  expect(sameBits(a, b)).toBe(true);
  const gs = got.boundingSphere!, ws = want.boundingSphere!, gb = got.boundingBox!, wb = want.boundingBox!;
  expect(bits([gs.center.x, gs.center.y, gs.center.z, gs.radius])).toBe(bits([ws.center.x, ws.center.y, ws.center.z, ws.radius]));
  expect(bits([...gb.min.toArray(), ...gb.max.toArray()])).toBe(bits([...wb.min.toArray(), ...wb.max.toArray()]));
  expect(Object.keys(got.attributes)).toEqual(['position']);
  expect(got.index).toBeNull();
}
const castersOf = (g: THREE.Object3D): THREE.Mesh[] => (g.children as THREE.Mesh[]).filter((m) => m.userData.castByProxy);
const proxyOf = (g: THREE.Object3D): THREE.Mesh | undefined => (g.children as THREE.Mesh[]).find((m) => m.userData.chunkCaster);
const mk = (tier: 'low' | 'medium' | 'phone'): RealBuildingStreamer => new RealBuildingStreamer({ lots, materials: mats, rng: new Rng(7), layout, tier });
const cx = (net.bounds.minX + net.bounds.maxX) / 2, cz = (net.bounds.minZ + net.bounds.maxZ) / 2;

describe('STOPS5: the shadow caster merge of a streamed block, in runs', () => {
  it('gives the same mesh as the old merge for every block, whatever the run length (positions, sphere and box bit for bit)', () => {
    const s = mk('medium');
    s.settle(cx, cz);
    let blocks = 0, corners = 0;
    for (const c of s.chunks.values()) {
      if (!c.near) continue;
      const proxy = proxyOf(c.near);
      if (!proxy) continue;
      const geos = castersOf(c.near).map((m) => m.geometry);
      const want = oldMerge(geos);
      same(proxy.geometry, want); // what the streamer made, in runs of 8,192 between other work
      for (const run of [1, 7, 1000, 8192, Infinity]) {
        if (run === 1 && want.getAttribute('position').count > 20000) continue;
        const j = shadowOnlyJob(geos, THREE.FrontSide);
        let steps = 0;
        while (!j.step(run)) steps++;
        const m = j.finish();
        same(m.geometry, want);
        if (run === 1000) expect(steps).toBeGreaterThanOrEqual(Math.floor((2 * want.getAttribute('position').count) / 1000) - 1);
        expect(j.finish()).toBe(m);
        disposeShadowOnly(m);
      }
      const whole = shadowOnlyMesh(geos, THREE.FrontSide);
      same(whole.geometry, want);
      expect(whole.visible).toBe(false);
      expect(whole.castShadow).toBe(true);
      expect(whole.matrixAutoUpdate).toBe(false);
      disposeShadowOnly(whole);
      blocks++; corners += want.getAttribute('position').count;
    }
    expect(blocks).toBeGreaterThan(8);
    expect(corners).toBeGreaterThan(300000);
  }, 900000);

  it('indexed parts, short-integer positions, an empty part, minus zero and a not-a-number: still the old numbers', () => {
    const a = new THREE.BoxGeometry(2, 3, 4).translate(5, -1, 2); // indexed
    const b = new THREE.BufferGeometry();
    b.setAttribute('position', new THREE.BufferAttribute(new Int16Array([1, 2, 3, -4, 5, -6, 7, -8, 9]), 3, true));
    const c = new THREE.BufferGeometry();
    c.setAttribute('position', new THREE.BufferAttribute(new Float32Array(0), 3));
    const e = new THREE.BufferGeometry();
    e.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-0, 0, -0, 1e-30, -1e30, 3.5, 0, -0, 0]), 3));
    const sets = [[a, b, c, e], [c, c], [e], [a]];
    for (const parts of sets) for (const run of [1, 2, 5, Infinity]) {
      const j = shadowOnlyJob(parts, THREE.FrontSide);
      while (!j.step(run)) { /* runs */ }
      const m = j.finish();
      same(m.geometry, oldMerge(parts));
      disposeShadowOnly(m);
    }
    const bad = new THREE.BufferGeometry();
    bad.setAttribute('position', new THREE.BufferAttribute(new Float32Array([1, 2, 3, NaN, 5, 6, 7, 8, 9]), 3));
    const err = console.error; console.error = () => { /* three says the radius is not a number */ };
    try {
      const m = shadowOnlyMesh([bad, a], THREE.FrontSide);
      same(m.geometry, oldMerge([bad, a]));
      disposeShadowOnly(m);
    } finally { console.error = err; }
  });

  it('a block never shows without its shadow or with two: the proxy and the flags change in one call, a dropped block leaves nothing', () => {
    const before = shadowOnlyMeshes.size;
    const s = mk('medium');
    let now = 0;
    const slow = new RealBuildingStreamer({ lots, materials: mats, rng: new Rng(7), layout, tier: 'medium', now: () => (now += 1000) });
    s.settle(cx, cz);
    const check = (st: RealBuildingStreamer): number => {
      let withProxy = 0;
      const live = new Set<THREE.Object3D>();
      for (const c of st.chunks.values()) {
        if (!c.near) continue;
        expect(c.near.parent).toBe(st.root);
        const proxy = proxyOf(c.near), meshes = (c.near.children as THREE.Mesh[]).filter((m) => !m.userData.shadowOnly);
        if (proxy) {
          withProxy++; live.add(proxy);
          expect(shadowOnlyMeshes.has(proxy)).toBe(true);
          expect(castersOf(c.near).length).toBeGreaterThanOrEqual(2);
          for (const m of castersOf(c.near)) expect(m.castShadow).toBe(false); // not twice
        } else for (const m of meshes) expect(m.userData.castByProxy).toBeUndefined(); // not missing: they cast themselves
      }
      return withProxy;
    };
    const full = check(s);
    expect(full).toBeGreaterThan(8);
    // the same blocks one step a call (the clock jumps a second a reading, so every call does exactly one step)
    let calls = 0, grew = 0, last = 0;
    for (; calls < 200000; calls++) {
      slow.update(cx, cz, 0);
      const n = check(slow);
      expect(shadowOnlyMeshes.size).toBe(before + full + n); // a merge under way is not in the shadow pass
      if (n > last) grew++;
      last = n;
      if (![...slow.chunks.values()].some((c) => c.dist <= slow.ranges.near && !c.near)) break;
    }
    expect(last).toBe(full);
    expect(grew).toBe(full); // one block at a time
    expect(calls).toBeGreaterThan(full * 10);
    for (const c of s.chunks.values()) {
      const o = slow.chunks.get(c.key)!;
      if (!c.near) continue;
      const p = proxyOf(c.near), q = proxyOf(o.near!);
      expect(!!p).toBe(!!q);
      if (p && q) same(q.geometry, p.geometry);
    }
    // leave half way through a far block's merge: nothing stays behind
    const far = { x: cx + 600, z: cz };
    for (let i = 0; i < 400; i++) slow.update(far.x, far.z, 0);
    slow.update(cx, cz, 0);
    slow.dispose();
    s.dispose();
    expect(shadowOnlyMeshes.size).toBe(before);
  }, 900000);

  it('phone: no proxy, every caster casts itself, as before', () => {
    const s = mk('phone');
    s.settle(cx, cz);
    let n = 0;
    for (const c of s.chunks.values()) if (c.near) { n++; expect(proxyOf(c.near)).toBeUndefined(); expect(castersOf(c.near).length).toBe(0); }
    expect(n).toBeGreaterThan(0);
    s.dispose();
  }, 900000);
});

describe('STOPS5 timing of the caster merge (STOPS5_TIME=1)', () => {
  it.runIf(!!process.env.STOPS5_TIME)('times shadowOnlyMesh for every block', () => {
    const s = new RealBuildingStreamer({ lots, materials: mats, rng: new Rng(7), layout, tier: 'medium' });
    const rows: { key: string; parts: number; corners: number; indexed: number; ms: number }[] = [];
    const cx = (net.bounds.minX + net.bounds.maxX) / 2, cz = (net.bounds.minZ + net.bounds.maxZ) / 2;
    for (const [px, pz] of [[cx, cz], [cx - 250, cz], [cx + 250, cz], [cx, cz - 250], [cx, cz + 250]]) {
      s.settle(px, pz);
      for (const c of s.chunks.values()) {
        if (!c.near || rows.some((r) => r.key === c.key)) continue;
        const cast = (c.near.children as THREE.Mesh[]).filter((m) => m.userData.castByProxy);
        if (cast.length < 2) continue;
        const geos = cast.map((m) => m.geometry);
        let corners = 0, indexed = 0;
        for (const g of geos) { const n = g.index ? g.index.count : g.getAttribute('position').count; corners += n; if (g.index) indexed += n; }
        const t0 = performance.now();
        const p = shadowOnlyMesh(geos, THREE.FrontSide);
        const ms = performance.now() - t0;
        disposeShadowOnly(p);
        rows.push({ key: c.key, parts: geos.length, corners, indexed, ms });
      }
    }
    rows.sort((a, b) => b.corners - a.corners);
    const ms = rows.map((r) => r.ms).sort((a, b) => a - b);
    console.log(`blocks ${rows.length}; merge ms median ${ms[ms.length >> 1].toFixed(2)} max ${ms[ms.length - 1].toFixed(2)}; first call ${rows.length ? '' : ''}`);
    for (const r of rows.slice(0, 8)) console.log(JSON.stringify({ ...r, ms: +r.ms.toFixed(2), MB: +(r.corners * 12 / 1e6).toFixed(2) }));
    expect(rows.length).toBeGreaterThan(0);
  }, 900000);
});
