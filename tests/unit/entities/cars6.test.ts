/** CARS6: every baked open car loads, stays inside the budget, fits its type and works with doors, paint and damage hooks. */
import { readFileSync } from 'node:fs';
import { afterAll, describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { buildCarModel, styleFor } from '@/entities/models/carModel';
import { CAR_SET, openSetFor, setCarSetEntry } from '@/entities/models/carSet';
import { makeSetEntry } from '@/entities/models/carSetBuild';
import { parseOpenCar } from '@/entities/models/openCarBuild';
import { VEHICLE_SPECS } from '@/entities/Vehicle';
import type { IMaterialLibrary, VehicleType } from '@/world/types';

const bytes = (key: string): ArrayBuffer => { const b = readFileSync(`public/cars6/${key}.bin`); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer; };
const typeOfStyle = (st: string): VehicleType => (st === 'coupe' || st === 'unmarked' ? 'sedan' : st === 'cargo' ? 'cargovan' : st === 'dollar' ? 'dollarvan' : st) as VehicleType;

describe('CARS6 open cars', () => {
  const materials = { get: () => new THREE.MeshStandardMaterial(), carPaint: () => new THREE.MeshStandardMaterial() } as unknown as IMaterialLibrary;
  afterAll(() => { for (const k of Object.keys(CAR_SET)) setCarSetEntry(k, null); });

  it('is off without the hosted switch', () => {
    expect(openSetFor('sedan')).toBeNull();
  });

  it('every file is inside the budget and every listed style builds', () => {
    for (const [key, styles] of Object.entries(CAR_SET)) {
      const data = parseOpenCar(bytes(key));
      expect(data.header.tris.close, key).toBeLessThanOrEqual(12500);
      expect(data.header.tris.mid, key).toBeLessThanOrEqual(4200);
      expect(bytes(key).byteLength, key).toBeLessThan(260_000);
      setCarSetEntry(key, makeSetEntry(data));
      for (const st of styles) {
        const type = typeOfStyle(st), spec = VEHICLE_SPECS[type];
        const m = buildCarModel(type, spec, materials, 1, st as ReturnType<typeof styleFor>);
        expect(m.wheels, st).toHaveLength(4);
        expect(m.doors?.has(-1), st).toBe(true);
        expect(!!m.lightbar, st).toBe(st === 'cop' || st === 'copsuv');
        m.doors!.set(-1, 1, true); m.doors!.update(0.016);
        expect(m.doors!.openOf(-1), st).toBeGreaterThan(0.5);
        const body = m.paintMeshes[0].geometry;
        body.computeBoundingBox();
        const b = body.boundingBox!;
        expect(Math.abs(b.max.z - b.min.z - spec.length), st).toBeLessThan(0.6);
        for (const v of body.getAttribute('position').array) expect(Number.isFinite(v)).toBe(true);
        const far = m.farSource!();
        expect(far.paintMeshes[0].geometry.getAttribute('position').count, st).toBeLessThan(body.getAttribute('position').count + 1);
        m.release?.(); far.release?.();
      }
    }
  });
});
