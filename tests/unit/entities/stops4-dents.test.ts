// STOPS4: the dent rebuild. Fingerprints of the dented geometry (minus zero counted as zero) and a timing of the rebuild.
// `STOPS4_OUT=<file> npx vitest run tests/unit/entities/stops4-dents.test.ts` writes the fingerprints and timings to <file>.
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { VEHICLE_SPECS } from '@/entities/Vehicle';
import { buildCarModel } from '@/entities/models/carModel';
import { CarDamage, type DamageImpact } from '@/entities/models/carDamage';
import type { IMaterialLibrary, VehicleType } from '@/world/types';

const mat = () => new THREE.MeshStandardMaterial();
const mats: IMaterialLibrary = { get: () => mat(), awning: () => mat(), sign: () => mat(), carPaint: () => mat(), setNight: () => {} };
export const TYPES: VehicleType[] = ['sedan', 'taxi', 'suv', 'pickup', 'hatch', 'police', 'van', 'bus'].filter((t) => (VEHICLE_SPECS as Record<string, unknown>)[t]) as VehicleType[];

export function carOf(t: VehicleType, level: 'full' | 'lite' = 'full', seed = 5) {
  const spec = VEHICLE_SPECS[t];
  const m = buildCarModel(t, spec, mats, 0, undefined, false, undefined, seed);
  m.group.userData.carLevel = level;
  const own: THREE.Material[] = [];
  return { m, own, rig: new CarDamage(m, spec, seed, own), spec };
}
export function hitSets(t: VehicleType): DamageImpact[][] {
  const s = VEHICLE_SPECS[t], L = s.length, W = s.width;
  const nose: DamageImpact = { x: 0.3, y: 0.56, z: -L / 2, dx: 0, dy: 0, dz: 1, e: 0.5 };
  const flank: DamageImpact = { x: W / 2, y: 0.56, z: -0.3, dx: -1, dy: 0, dz: 0, e: 0.35 };
  const tail: DamageImpact = { x: -0.4, y: 0.6, z: L / 2, dx: 0.2, dy: 0, dz: -0.98, e: 0.3 };
  const scrape: DamageImpact = { x: -W / 2, y: 0.5, z: 0.9, dx: 1, dy: 0, dz: 0, e: 0.04 };
  return [[scrape], [nose], [nose, flank], [nose, flank, tail, scrape], [{ ...nose, e: 0.95 }, { ...tail, e: 0.6 }]];
}
const meshes = (m: THREE.Object3D) => { const out: THREE.Mesh[] = []; m.traverse((o) => { const x = o as THREE.Mesh; if (x.isMesh && x.geometry.getAttribute('position') && !(x as THREE.InstancedMesh).isInstancedMesh) out.push(x); }); return out; };
/** FNV-1a over the bits of every attribute and the index of every mesh under `root`; -0 is hashed as 0. */
export function fingerprint(root: THREE.Object3D): string {
  let h = 0x811c9dc5, count = 0;
  const eat = (v: number): void => { h ^= v & 0xff; h = Math.imul(h, 16777619); h ^= (v >>> 8) & 0xff; h = Math.imul(h, 16777619); h ^= (v >>> 16) & 0xff; h = Math.imul(h, 16777619); h ^= v >>> 24; h = Math.imul(h, 16777619); };
  const f32 = new Float32Array(1), u32 = new Uint32Array(f32.buffer);
  for (const m of meshes(root)) {
    const g = m.geometry;
    for (const name of Object.keys(g.attributes).sort()) {
      const a = g.getAttribute(name) as THREE.BufferAttribute;
      for (const c of name) eat(c.charCodeAt(0));
      eat(a.itemSize); eat(a.count);
      const arr = a.array as ArrayLike<number>;
      for (let i = 0; i < arr.length; i++) { f32[0] = arr[i] === 0 ? 0 : arr[i]; eat(u32[0]); }
      count += a.count;
    }
    if (g.index) { const ix = g.index.array as ArrayLike<number>; for (let i = 0; i < ix.length; i++) eat(ix[i]); }
    eat(Array.isArray(m.material) ? 2 : (m.material as THREE.MeshStandardMaterial).vertexColors ? 1 : 0);
  }
  return `${(h >>> 0).toString(16)}:${count}`;
}

describe('stops4: the dent rebuild', () => {
  it('fingerprints and timing (written only with STOPS4_OUT)', () => {
    const out = process.env.STOPS4_OUT;
    const prints: Record<string, string> = {};
    const times: number[] = [];
    for (const level of ['full', 'lite'] as const) for (const t of TYPES) {
      const sets = hitSets(t);
      // each set on a fresh car, and the sets one after another on the same car (the way a car collects hits)
      const run = carOf(t, level);
      sets.forEach((hits, k) => {
        const one = carOf(t, level);
        one.rig.apply(hits, Math.min(1, hits.reduce((s, i) => s + i.e, 0)));
        prints[`${level}/${t}/fresh${k}`] = fingerprint(one.m.group) + `:${one.rig.extraTris}:${one.rig.lampsBroken.head ? 1 : 0}${one.rig.lampsBroken.tail ? 1 : 0}`;
        const t0 = performance.now();
        run.rig.apply(hits, Math.min(1, hits.reduce((s, i) => s + i.e, 0)));
        if (level === 'full') times.push(performance.now() - t0);
        prints[`${level}/${t}/run${k}`] = fingerprint(run.m.group) + `:${run.rig.extraTris}`;
      });
      run.rig.apply([], 0);
      prints[`${level}/${t}/repaired`] = fingerprint(run.m.group);
      expect(prints[`${level}/${t}/repaired`]).toBe(fingerprint(carOf(t, level).m.group));
    }
    // warm timing: the same two-hit rebuild many times on one sedan
    const warm = carOf('sedan');
    const a = hitSets('sedan')[2], b = hitSets('sedan')[3];
    const w: number[] = [];
    for (let i = 0; i < 40; i++) { const t0 = performance.now(); warm.rig.apply(i % 2 ? a : b, 0.8); w.push(performance.now() - t0); }
    w.sort((x, y) => x - y); times.sort((x, y) => x - y);
    const info = { prints, firstCalls: { median: times[times.length >> 1], worst: times[times.length - 1], n: times.length }, warmSedan: { median: w[20], best: w[0], worst: w[39] } };
    expect(Object.keys(prints).length).toBeGreaterThan(40);
    if (out) (process as unknown as { getBuiltinModule(n: string): { writeFileSync(f: string, s: string): void } }).getBuiltinModule('node:fs').writeFileSync(out, JSON.stringify(info, null, 1));
  });
});
