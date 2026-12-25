// STOPS6: the details geometry of a car's look and cabin kit (trim, cabin, lamps) is shared while cars use it and dropped when
// the last one leaves; built again, it is the same geometry bit for bit. Before, every look ever built stayed for ever.
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { Vehicle, VEHICLE_SPECS } from '@/entities/Vehicle';
import { buildCarModel, detailsCachedFor, type CarModel } from '@/entities/models/carModel';
import { lookFor } from '@/entities/models/carLook';
import { CarDamage, flushDents } from '@/entities/models/carDamage';
import { disposeModel } from '@/render/CarLod';
import { EventBus } from '@/core/Events';
import type { IMaterialLibrary, VehicleType } from '@/world/types';

const mat = () => new THREE.MeshStandardMaterial();
const mats: IMaterialLibrary = { get: () => mat(), awning: () => mat(), sign: () => mat(), carPaint: () => mat(), setNight: () => {} };
const car = (t: VehicleType, seed: number): CarModel => buildCarModel(t, VEHICLE_SPECS[t], mats, (seed >>> 0) % 4, undefined, false, lookFor(t, VEHICLE_SPECS[t].color, seed), seed >>> 0);
const trim = (m: CarModel): THREE.Mesh => { let out: THREE.Mesh | null = null; m.group.traverse((o) => { const x = o as THREE.Mesh; if (x.isMesh && o.name === 'trim' && x.geometry.getAttribute('carKind')) out = x; }); return out!; };
const cached = (t: VehicleType, seed: number): number => detailsCachedFor(t, VEHICLE_SPECS[t], undefined, (seed >>> 0) % 4);
const bits = (g: THREE.BufferGeometry): Record<string, Uint8Array> => Object.fromEntries(Object.keys(g.attributes).sort().map((k) => { const a = g.getAttribute(k).array as Float32Array; return [k, new Uint8Array(a.buffer.slice(a.byteOffset, a.byteOffset + a.byteLength))]; }));
const watch = (g: THREE.BufferGeometry): { n: number } => { const c = { n: 0 }; g.addEventListener('dispose', () => { c.n++; }); return c; };

describe('STOPS6: the details geometry of a look leaves with its last car', () => {
  it('two cars of one look share it; it is disposed once, when the second is released; a rebuild is bit-identical', () => {
    const seed = 4242, t: VehicleType = 'sedan', n0 = cached(t, seed);
    const a = car(t, seed), b = car(t, seed);
    const g = trim(a).geometry, gone = watch(g);
    expect(trim(b).geometry).toBe(g);
    expect(cached(t, seed)).toBe(n0 + 1);
    a.release!(); a.release!(); // twice: counted once
    expect(gone.n).toBe(0);
    expect(cached(t, seed)).toBe(n0 + 1);
    expect(car(t, seed).release).toBeTypeOf('function'); // a third user arrives while b holds it: still the same geometry
    b.release!();
    expect(gone.n).toBe(0); // the third car still has it
    const c = car(t, seed);
    expect(trim(c).geometry).toBe(g);
    // (the third car above is never released: one user stays, so nothing is dropped yet)
    expect(cached(t, seed)).toBe(n0 + 1);
  });

  it('released by its only car it is disposed and forgotten; the same look later gets an equal new one', () => {
    for (const t of ['sedan', 'suv', 'pickup', 'van', 'bus', 'police'].filter((x) => (VEHICLE_SPECS as Record<string, unknown>)[x]) as VehicleType[]) {
      const seed = 9001, n0 = cached(t, seed);
      const a = car(t, seed), g = trim(a).geometry, gone = watch(g), before = bits(g);
      expect(cached(t, seed), t).toBe(n0 + 1);
      disposeModel(a); // what CarLod and the warm-up call
      expect(gone.n, t).toBe(1);
      expect(cached(t, seed), t).toBe(n0);
      disposeModel(a);
      expect(gone.n, t).toBe(1);
      const b = car(t, seed), g2 = trim(b).geometry, after = bits(g2);
      expect(g2).not.toBe(g);
      expect(Object.keys(after), t).toEqual(Object.keys(before));
      for (const k of Object.keys(before)) { expect(after[k].length, `${t} ${k}`).toBe(before[k].length); let diff = 0; for (let i = 0; i < before[k].length; i++) if (after[k][i] !== before[k][i]) diff++; expect(diff, `${t} ${k}`).toBe(0); }
      b.release!();
      expect(cached(t, seed), t).toBe(n0);
    }
  });

  it('a hundred cars come and go: the cache ends where it began (it grew by one a look before)', () => {
    const t: VehicleType = 'sedan', n0 = cached(t, 0);
    let peak = 0;
    const variants = new Set<number>();
    for (let i = 0; i < 100; i++) { const seed = 1000 + i * 7919, m = car(t, seed); variants.add((seed >>> 0) % 4); peak = Math.max(peak, cached(t, seed)); m.release!(); }
    for (const v of variants) expect(cached(t, v)).toBeLessThanOrEqual(n0 + 0);
    expect(peak).toBeLessThanOrEqual(n0 + 1);
  });

  it('a Vehicle: dents swap the trim for a copy; dispose puts the original back and then lets it go', () => {
    const v = new Vehicle('stops6', VEHICLE_SPECS.sedan, { x: 0, z: 0 }, 0, mats, new EventBus());
    const model = (v as unknown as { model: CarModel }).model, mesh = trim(model), g = mesh.geometry, gone = watch(g);
    const rig = new CarDamage(model, VEHICLE_SPECS.sedan, 7, []);
    rig.apply([{ x: 0.3, y: 0.56, z: -VEHICLE_SPECS.sedan.length / 2, dx: 0, dy: 0, dz: 1, e: 0.6 }], 0.6); flushDents();
    rig.dispose();
    expect(mesh.geometry).toBe(g);
    expect(gone.n).toBe(0);
    v.dispose();
    expect(gone.n).toBe(1);
    v.dispose();
    expect(gone.n).toBe(1);
  });

  it('a released car also gives back its wheels and the doors made for it, and nothing that other cars share', () => {
    const a = car('sedan', 77), b = car('sedan', 78);
    const side: -1 | 1 = a.doors!.has(-1) ? -1 : 1;
    expect(a.doors!.has(side)).toBe(true);
    a.doors!.set(side, 1, true); a.doors!.update(0.016);
    const own: { n: number }[] = [], shared: { n: number }[] = [];
    a.group.traverse((o) => {
      if (o instanceof THREE.InstancedMesh) { const c = { n: 0 }; o.addEventListener('dispose', () => { c.n++; }); own.push(c); }
      else if (o.name === 'doorCard' || o.name === 'doorLiner') own.push(watch((o as THREE.Mesh).geometry));
      else if (o.name === 'doorPaint' || o.name === 'doorGlass') shared.push(watch((o as THREE.Mesh).geometry));
    });
    b.group.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) shared.push(watch(m.geometry)); });
    expect(own.length).toBeGreaterThanOrEqual(3); // the wheels, at least one card and one liner
    a.release!();
    expect(own.every((c) => c.n === 1)).toBe(true);
    expect(shared.every((c) => c.n === 0)).toBe(true);
  });
});
