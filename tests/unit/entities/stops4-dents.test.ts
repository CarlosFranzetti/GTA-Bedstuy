// STOPS4: the dent rebuild. Fingerprints of the dented geometry (minus zero counted as zero) and a timing of the rebuild.
// `STOPS4_OUT=<file> npx vitest run tests/unit/entities/stops4-dents.test.ts` writes the fingerprints and timings to <file>.
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { VEHICLE_SPECS } from '@/entities/Vehicle';
import { buildCarModel } from '@/entities/models/carModel';
import { CarDamage, flushDents, type DamageImpact } from '@/entities/models/carDamage';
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
  const T2 = TYPES[1];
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
    for (let i = 0; i < (out ? 240 : 4); i++) { const t0 = performance.now(); warm.rig.apply(i % 2 ? a : b, 0.8); if (i >= (out ? 40 : 0)) w.push(performance.now() - t0); }
    w.sort((x, y) => x - y); times.sort((x, y) => x - y);
    const info = { prints, firstCalls: { median: times[times.length >> 1], worst: times[times.length - 1], n: times.length }, warmSedan: { median: w[w.length >> 1], best: w[0], worst: w[w.length - 1], n: w.length } };
    expect(Object.keys(prints).length).toBeGreaterThan(40);
    if (out) (process as unknown as { getBuiltinModule(n: string): { writeFileSync(f: string, s: string): void } }).getBuiltinModule('node:fs').writeFileSync(out, JSON.stringify(info, null, 1));
  });

  const geos = (root: THREE.Object3D) => meshes(root).map((m) => m.geometry);
  const dmg = (hits: DamageImpact[]) => Math.min(1, hits.reduce((s, i) => s + i.e, 0));

  it('in slices: the same car as at once, every part changes in the same step, and no step is long', () => {
    const slices: number[] = []; let stepsMax = 0;
    for (const level of ['full', 'lite'] as const) for (const t of TYPES) for (const hits of hitSets(t)) {
      const ref = carOf(t, level); ref.rig.apply(hits, dmg(hits));
      const car = carOf(t, level);
      const before = geos(car.m.group);
      car.rig.request(hits, dmg(hits));
      expect(car.rig.pending).toBe(true);
      expect(geos(car.m.group)).toEqual(before); // nothing in the frame of the hit
      let steps = 0;
      while (car.rig.pending && steps < 5000) {
        const t0 = performance.now(); car.rig.step(0); slices.push(performance.now() - t0); steps++; // 0 ms: one pause point a step, the finest cut
        const now = geos(car.m.group), changed = now.filter((g, i) => g !== before[i]).length;
        if (car.rig.pending) expect(changed).toBe(0); // never half a car
      }
      expect(car.rig.pending).toBe(false);
      stepsMax = Math.max(stepsMax, steps);
      expect(fingerprint(car.m.group)).toBe(fingerprint(ref.m.group));
      // the box and the sphere are the ones three.js computes
      for (const m of meshes(car.m.group)) {
        const g = m.geometry; if (!g.boundingSphere || !g.boundingBox) continue; // a mesh the damage does not rebuild
        const c = g.clone(); c.computeBoundingBox(); c.computeBoundingSphere();
        const a = [...g.boundingBox!.min.toArray(), ...g.boundingBox!.max.toArray(), ...g.boundingSphere!.center.toArray(), g.boundingSphere!.radius];
        const b = [...c.boundingBox!.min.toArray(), ...c.boundingBox!.max.toArray(), ...c.boundingSphere!.center.toArray(), c.boundingSphere!.radius];
        for (let i = 0; i < a.length; i++) expect(Object.is(a[i], b[i]) || (a[i] === 0 && b[i] === 0)).toBe(true);
      }
      expect(car.rig.extraTris).toBe(ref.rig.extraTris);
      expect(car.rig.lampsBroken).toEqual(ref.rig.lampsBroken);
    }
    slices.sort((a, b) => a - b);
    const info = { slices: slices.length, median: slices[slices.length >> 1], p99: slices[Math.floor(slices.length * 0.99)], worst: slices[slices.length - 1], stepsMax };
    const out = process.env.STOPS4_OUT;
    if (out) (process as unknown as { getBuiltinModule(n: string): { writeFileSync(f: string, s: string): void } }).getBuiltinModule('node:fs').writeFileSync(out + '.slices', JSON.stringify(info));
    expect(info.p99).toBeLessThan(8); // ms on any box; a whole rebuild is 12 to 25
  });

  it('a newer request replaces a waiting one, a running one finishes first, and the last list asked is the shape reached', () => {
    const [h0, h1, h2, h3] = hitSets('sedan');
    const car = carOf('sedan'), ref1 = carOf('sedan'), ref3 = carOf('sedan');
    ref1.rig.apply(h1, dmg(h3)); ref3.rig.apply(h3, dmg(h3)); // the paint is tinted by the newest health when a job lands
    const live = h1.map((i) => ({ ...i }));
    car.rig.request(live, dmg(h1));
    car.rig.step(0); car.rig.step(0); // under way
    live[0].x += 0.4; live[0].e = 0.9; // the car's list changes in place after the request: the copy taken is what is built
    car.rig.request(h2, dmg(h2)); car.rig.request(h0, dmg(h0)); car.rig.request(h3, dmg(h3)); // three more hits in a moment
    const clean = geos(car.m.group)[0];
    let first = '';
    for (let i = 0; i < 20000 && car.rig.pending; i++) { car.rig.step(0); if (!first && geos(car.m.group)[0] !== clean) first = fingerprint(car.m.group); }
    expect(first).toBe(fingerprint(ref1.m.group)); // the running job landed as asked
    expect(fingerprint(car.m.group)).toBe(fingerprint(ref3.m.group)); // then ONE more rebuild, of the last list
    // the same list again: nothing to do
    car.rig.request(h3, dmg(h3));
    expect(car.rig.pending).toBe(false);
  });

  it('repair, dispose and an at-once apply drop the waiting work', () => {
    const [, h1, h2] = hitSets('sedan');
    const cleanPrint = fingerprint(carOf('sedan').m.group);
    // repair mid-job
    const a = carOf('sedan');
    a.rig.request(h1, 0.5); a.rig.step(0); a.rig.step(0);
    a.rig.request([], 0);
    expect(a.rig.pending).toBe(false);
    for (let i = 0; i < 50; i++) a.rig.step();
    flushDents();
    expect(fingerprint(a.m.group)).toBe(cleanPrint);
    // the same hits after the repair are built again (the dropped job is not taken as done)
    a.rig.request(h1, 0.5); flushDents();
    const ref = carOf('sedan'); ref.rig.apply(h1, 0.5);
    expect(fingerprint(a.m.group)).toBe(fingerprint(ref.m.group));
    // dispose mid-job, with a dent already on the car
    a.rig.request(h2, 0.8); a.rig.step(0);
    a.rig.dispose();
    expect(a.rig.pending).toBe(false);
    flushDents();
    expect(fingerprint(a.m.group)).toBe(cleanPrint);
    // apply at once while a job waits
    const b = carOf('sedan');
    b.rig.request(h1, 0.5); b.rig.step(0);
    b.rig.apply(h2, 0.8);
    expect(b.rig.pending).toBe(false);
    const ref2 = carOf('sedan'); ref2.rig.apply(h2, 0.8);
    expect(fingerprint(b.m.group)).toBe(fingerprint(ref2.m.group));
    // and an apply of the list whose job was dropped still builds it
    const c = carOf('sedan');
    c.rig.request(h1, 0.5); c.rig.step(0); c.rig.apply(h1, 0.5);
    expect(fingerprint(c.m.group)).toBe(fingerprint(ref.m.group));
  });

  it('one car is worked at a time, in the order asked; a car that is no longer stepped does not block the others for ever', () => {
    const [, h1, h2] = hitSets(T2);
    const a = carOf(T2), b = carOf(T2), c = carOf(T2);
    const ra = carOf(T2), rb = carOf(T2);
    ra.rig.apply(h1, 0.5); rb.rig.apply(h2, 0.8);
    a.rig.request(h1, 0.5); b.rig.request(h2, 0.8);
    const b0 = geos(b.m.group)[0];
    for (let i = 0; i < 100; i++) b.rig.step(0); // not its turn: nothing
    expect(geos(b.m.group)[0]).toBe(b0);
    expect(a.rig.pending).toBe(true);
    for (let i = 0; i < 20000 && (a.rig.pending || b.rig.pending); i++) { a.rig.step(0); b.rig.step(0); }
    expect(fingerprint(a.m.group)).toBe(fingerprint(ra.m.group));
    expect(fingerprint(b.m.group)).toBe(fingerprint(rb.m.group));
    // `c` asks first and is never stepped again; `b` still gets its dent
    b.rig.apply([], 0);
    c.rig.request(h1, 0.5); b.rig.request(h2, 0.8);
    for (let i = 0; i < 2_000_000 && b.rig.pending; i++) b.rig.step(0);
    expect(b.rig.pending).toBe(false);
    expect(c.rig.pending).toBe(false); // its work was done for it
    expect(fingerprint(b.m.group)).toBe(fingerprint(rb.m.group));
    expect(fingerprint(c.m.group)).toBe(fingerprint(ra.m.group));
  });

  it('the paint tint follows the last health asked while a rebuild waits', () => {
    const [, h1] = hitSets('sedan');
    const car = carOf('sedan'), ref = carOf('sedan');
    ref.rig.apply(h1, 0.5); ref.rig.apply(h1, 0.9);
    car.rig.request(h1, 0.5); car.rig.step(0); car.rig.request(h1, 0.9);
    flushDents();
    expect(fingerprint(car.m.group)).toBe(fingerprint(ref.m.group));
    CarDamage.immediate = true;
    try { const now = carOf('sedan'); now.rig.request(h1, 0.9); expect(now.rig.pending).toBe(false); expect(fingerprint(now.m.group)).toBe(fingerprint(ref.m.group)); } finally { CarDamage.immediate = false; }
  });
});
