/** ITALOCAR: Los's car. One car, its spot by the hour, never moved in sight or while driven, back the next day, and its model. */
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { ItaloCar, ITALO_LINE, ITALO_SPEC, ITALO_SPOTS, italoPlace } from '@/game/npc/friendsCar';
import type { CameoHost } from '@/game/npc/mcbibbims';
import { migrateSave } from '@/ui/GameSave';
import { Vehicle, VEHICLE_SPECS } from '@/entities/Vehicle';
import { EventBus } from '@/core/Events';
import { buildCarModel } from '@/entities/models/carModel';
import { ITALO_DIMS, setItaloMesh } from '@/entities/models/carItalo';
import { readFileSync } from 'node:fs';
import type { IMaterialLibrary, IVehicle } from '@/world/types';

{ const b = readFileSync('public/opencar/fairheaven80.bin'); setItaloMesh(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer); }
const mat = () => new THREE.MeshPhysicalMaterial();
const mats: IMaterialLibrary = { get: () => mat(), awning: () => mat(), sign: () => mat(), carPaint: () => mat(), setNight: () => {} };

function rig() {
  const cars: IVehicle[] = [], said: string[] = [];
  let looking = false, n = 0;
  const host = {
    cars: () => cars,
    addCar: (id, spec, at, h) => { n++; const v = new Vehicle(id, spec, at, h, mats, new EventBus()); cars.push(v); return v; },
    removeCar: (v) => { cars.splice(cars.indexOf(v), 1); v.dispose(); },
  } as Partial<CameoHost> as CameoHost;
  const italo = new ItaloCar({ host, seen: () => looking, say: (w, l) => { said.push(`${w}: ${l}`); return true; } });
  return { cars, said, italo, host, made: () => n, look: (on: boolean) => { looking = on; }, run: (los: Parameters<ItaloCar['update']>[1], day: number) => italo.update(1, los, day) };
}
const at = (v: IVehicle) => [v.body.pos.x, v.body.pos.z];

describe('where it waits', () => {
  it('by the record shop when he is in it, by the club on his nights, else on Throop by Coyotto', () => {
    expect(italoPlace('shop')).toBe('wax');
    expect(italoPlace('club')).toBe('club');
    for (const w of ['coyotto', 'walk', 'door', null] as const) expect(italoPlace(w)).toBe('coyotto');
  });
});

describe('a save made at the wheel (REVIEW9)', () => {
  it('brings the one car to where it was saved, and keeps the body in the save', () => {
    const r = rig();
    r.run('walk', 0);
    expect(r.italo.bring(200, 40, 1, 3)).toBe(true);
    expect(r.cars.length).toBe(1);
    expect(at(r.italo.car!)).toEqual([200, 40]);
    expect(r.italo.car!.spec.body).toBe('italo');
    r.run('walk', 3);                                                    // not taken home the same day
    expect(at(r.italo.car!)).toEqual([200, 40]);
    r.run('walk', 4);
    expect(at(r.italo.car!)).toEqual([ITALO_SPOTS.coyotto.x, ITALO_SPOTS.coyotto.z]);
    const s = migrateSave({ v: 2, hour: 9, pose: { x: 1, z: 2, heading: 0, inCar: true, vehicleType: 'beater', car: 'italo' } });
    expect(s?.pose.car).toBe('italo');
    expect(migrateSave({ v: 2, hour: 9, pose: { x: 1, z: 2, heading: 0, inCar: true, car: 7 } })?.pose.car).toBeUndefined();
  });
});

describe('one car', () => {
  it('follows him when nobody is looking, never in sight, never two', () => {
    const r = rig();
    r.run('walk', 0);
    expect(r.cars.length).toBe(1);
    expect(at(r.italo.car!)).toEqual([ITALO_SPOTS.coyotto.x, ITALO_SPOTS.coyotto.z]);
    r.look(true); r.run('shop', 0);
    expect(at(r.italo.car!)[1]).toBe(ITALO_SPOTS.coyotto.z);
    r.look(false); r.run('shop', 0);
    expect(at(r.italo.car!)).toEqual([ITALO_SPOTS.wax.x, ITALO_SPOTS.wax.z]);
    r.run('club', 4);
    expect(at(r.italo.car!)).toEqual([ITALO_SPOTS.club.x, ITALO_SPOTS.club.z]);
    expect(r.cars.length).toBe(1);
  });
  it('a parked stranger on its spot makes way; a driven one does not', () => {
    const r = rig();
    const s = ITALO_SPOTS.coyotto;
    const parked = r.host.addCar!('p', VEHICLE_SPECS.sedan, { x: s.x, z: s.z + 2 }, 0);
    const driven = r.host.addCar!('d', VEHICLE_SPECS.sedan, { x: s.x - 3, z: s.z }, 0);
    driven.driver = 'traffic';
    r.run('walk', 0);
    expect(r.cars).not.toContain(parked);
    expect(r.cars).toContain(driven);
    expect(r.cars).toContain(r.italo.car);
  });
  it('says its line the first time you get in, stays where you leave it that day, and is back the next', () => {
    const r = rig();
    r.run('walk', 0);
    const car = r.italo.car!;
    car.driver = 'player';
    r.run('walk', 0); r.run('shop', 0);
    expect(r.said).toEqual([`ITALO: ${ITALO_LINE}`]);
    car.body.pos.x = 200; car.body.pos.z = 40;
    r.run('walk', 1);                                        // the day turns with him still in it
    expect(r.italo.car).toBe(car);
    car.driver = null;
    r.italo.update(1, 'walk', 1);
    // left elsewhere since before the day turned: back now
    expect(at(r.italo.car!)).toEqual([ITALO_SPOTS.coyotto.x, ITALO_SPOTS.coyotto.z]);
    r.italo.car!.driver = 'player'; r.run('walk', 1); r.italo.car!.body.pos.x = 90; r.italo.car!.driver = null;
    r.run('walk', 1); r.run('shop', 1);
    expect(at(r.italo.car!)[0]).toBe(90);
    r.run('walk', 2);
    expect(at(r.italo.car!)).toEqual([ITALO_SPOTS.coyotto.x, ITALO_SPOTS.coyotto.z]);
    expect(r.said.length).toBe(1);
    expect(r.cars.length).toBe(1);
  });
  it('wrecked, it is made good the next day; thinned away by the tier, it comes back', () => {
    const r = rig();
    r.run('walk', 0);
    const car = r.italo.car!;
    car.damage = 1;
    r.run('walk', 0);
    expect(r.italo.car).toBe(car);
    r.run('walk', 1);
    expect(r.italo.car).not.toBe(car);
    expect(r.italo.car!.damage).toBe(0);
    r.host.removeCar!(r.italo.car!);
    r.run('walk', 1);
    expect(r.cars.length).toBe(1);
  });
});

describe('the model', () => {
  const build = (split: boolean) => buildCarModel('beater', ITALO_SPEC, mats, 0, undefined, split, undefined, 3);
  const tris = (o: THREE.Object3D) => { let t = 0; o.traverse((x) => { const m = x as THREE.Mesh; const p = m.geometry?.getAttribute?.('position'); if (m.isMesh && p) t += ((m.geometry.index?.count ?? p.count) / 3) * ((m as THREE.InstancedMesh).isInstancedMesh ? (m as THREE.InstancedMesh).count : 1); }); return t; };
  it('is its own body at its class size, in as many draws as any saloon and about as many triangles', () => {
    expect(ITALO_DIMS.L).toBeGreaterThan(4.3); expect(ITALO_DIMS.L).toBeLessThan(VEHICLE_SPECS.sedan.length);
    const m = build(false), sedan = buildCarModel('sedan', VEHICLE_SPECS.sedan, mats, 0, undefined, false, undefined, 3);
    expect(m.style).toBe('italo');
    const draws = (o: THREE.Object3D) => { let n = 0; o.traverse((x) => { const me = x as THREE.Mesh; if (me.isMesh && me.visible) n++; }); return n; };
    expect(draws(m.group)).toBeLessThanOrEqual(draws(sedan.group));
    const box = new THREE.Box3().setFromObject(m.group), s = box.getSize(new THREE.Vector3());
    expect(s.z).toBeGreaterThan(ITALO_DIMS.L - 0.15); expect(s.z).toBeLessThan(ITALO_DIMS.L + 0.1);
    expect(s.y).toBeLessThan(ITALO_DIMS.H + 0.08);
    m.group.traverse((x) => { const g = (x as THREE.Mesh).geometry; const p = g?.getAttribute?.('position'); if (p) for (const v of p.array as Float32Array) expect(Number.isFinite(v)).toBe(true); });
    const far = build(true);
    console.log(`ITALO ${ITALO_DIMS.L} x ${ITALO_DIMS.W} x ${ITALO_DIMS.H}: near ${tris(m.group)} tris, ${draws(m.group)} draws (sedan ${tris(sedan.group)}), split ${tris(far.group)} (sedan split ${tris(buildCarModel('sedan', VEHICLE_SPECS.sedan, mats, 0, undefined, true, undefined, 3).group)})`);
    expect(tris(m.group)).toBeLessThan(16000);      // the open model's close level: about two lofted saloons, for one car
    expect(far.paintMeshes.length).toBeGreaterThan(0);
  });
});
