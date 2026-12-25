// STOPS6: the car paint cache (carSkin.ts) forgets a paint when its last car leaves, and a paint made again for the same key
// carries the wear of the FIRST car that ever had the key, as it did when nothing was ever forgotten.
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import * as THREE from 'three';
import { VEHICLE_SPECS } from '@/entities/Vehicle';
import { buildCarModel, type CarModel } from '@/entities/models/carModel';
import { lookFor } from '@/entities/models/carLook';
import { skinPaintsCached, type SkinCarPaint } from '@/entities/models/carSkin';
import { disposeModel } from '@/render/CarLod';
import type { IMaterialLibrary, VehicleType } from '@/world/types';

// a canvas that takes any drawing call and reads back empty pixels: enough for the skin atlas to be made
const fakeCtx = (): unknown => new Proxy({}, { get: (_t, k) => k === 'getImageData' ? (_x: number, _y: number, w: number, h: number) => ({ data: new Uint8ClampedArray(w * h * 4) }) : k === 'measureText' ? () => ({ width: 8 }) : k === 'createLinearGradient' || k === 'createRadialGradient' ? () => ({ addColorStop: () => undefined }) : () => undefined, set: () => true });
const g = globalThis as { document?: unknown };
let had: unknown;
beforeAll(() => { had = g.document; g.document = { createElement: () => ({ width: 0, height: 0, getContext: fakeCtx }) }; });
afterAll(() => { g.document = had; });

const paints = new Map<string, THREE.MeshPhysicalMaterial>();
const mat = () => new THREE.MeshStandardMaterial();
const mats: IMaterialLibrary = { get: () => mat(), awning: () => mat(), sign: () => mat(), carPaint: (c: string) => { let m = paints.get(c); if (!m) paints.set(c, m = new THREE.MeshPhysicalMaterial()); return m; }, setNight: () => {} };
const car = (t: VehicleType, seed: number): CarModel => buildCarModel(t, VEHICLE_SPECS[t], mats, (seed >>> 0) % 4, undefined, false, lookFor(t, VEHICLE_SPECS[t].color, seed), seed >>> 0);
const paint = (m: CarModel): SkinCarPaint => m.paintMeshes[0].material as SkinCarPaint;
const wear = (p: SkinCarPaint): number[] => [...p.u.uCond.value.toArray(), ...p.u.uPrimer.value.toArray(), ...p.u.uBox.value.toArray(), ...p.u.uDent.value.flatMap((v) => v.toArray())];
/** two seeds of one type whose looks share a paint key but whose dents are placed differently (same condKey: the seed's low 3 bits and the wear levels) */
function twins(t: VehicleType): [number, number] | null {
  const byKey = new Map<string, number>();
  for (let i = 1; i < 6000; i++) {
    const seed = i * 7919, l = lookFor(t, VEHICLE_SPECS[t].color, seed);
    if (l.dents < 1 || l.unmarked) continue;
    const k = `${l.condKey}|${l.livery}|${(seed >>> 0) % 4 === 3}`, o = byKey.get(k);
    if (o !== undefined) return [o, seed];
    byKey.set(k, seed);
  }
  return null;
}

describe('STOPS6: a car paint leaves the cache with its last car', () => {
  it('the cache does not grow with cars that came and went', () => {
    const t: VehicleType = 'sedan', n0 = skinPaintsCached(mats);
    const first = car(t, 11);
    expect((paint(first) as { isSkinCarPaint?: boolean }).isSkinCarPaint).toBe(true); // the fake canvas did give a skin
    disposeModel(first);
    let peak = 0;
    for (let i = 0; i < 200; i++) { const m = car(t, 500 + i * 7919); peak = Math.max(peak, skinPaintsCached(mats) - n0); disposeModel(m); }
    expect(peak).toBe(1);
    expect(skinPaintsCached(mats)).toBe(n0);
  });

  it('two cars of one key share the paint; it stays while one of them lives', () => {
    const tw = twins('sedan'); expect(tw).not.toBeNull();
    const [s1, s2] = tw!, n0 = skinPaintsCached(mats);
    const a = car('sedan', s1), b = car('sedan', s2);
    expect(paint(b)).toBe(paint(a));
    expect(skinPaintsCached(mats)).toBe(n0 + 1);
    a.release!(); a.release!();
    expect(skinPaintsCached(mats)).toBe(n0 + 1);
    expect(paint(car('sedan', s2))).toBe(paint(a)); // (this third car is never released: the paint stays, as for tools that never release)
    b.release!();
    expect(skinPaintsCached(mats)).toBe(n0 + 1);
  });

  it('made again for a key, the paint has the wear the first car of the key gave it', () => {
    const tw = twins('suv') ?? twins('pickup'); expect(tw).not.toBeNull();
    const t: VehicleType = twins('suv') ? 'suv' : 'pickup', [s1, s2] = tw!;
    const a = car(t, s1), pa = paint(a), w1 = wear(pa);
    expect(w1[3]).toBe(1); // worn
    disposeModel(a);
    const b = car(t, s2), pb = paint(b);
    expect(pb).not.toBe(pa); // forgotten and made again
    expect(wear(pb)).toEqual(w1); // the first car's dents, not the second's
    expect(pb.map).toBe(pa.map);
    expect(pb.name).toBe(pa.name);
    disposeModel(b);
    // and the memory matters: in a library that never saw the first car, the second car's own dents sit elsewhere
    const other: IMaterialLibrary = { ...mats, carPaint: () => new THREE.MeshPhysicalMaterial() };
    const lone = buildCarModel(t, VEHICLE_SPECS[t], other, (s2 >>> 0) % 4, undefined, false, lookFor(t, VEHICLE_SPECS[t].color, s2), s2 >>> 0);
    expect(wear(paint(lone))).not.toEqual(w1);
  });
});
