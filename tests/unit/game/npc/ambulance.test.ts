/** AMBULANCE: the model, the horn that works the siren, its way home the next day, the station (docs/swarm/tasks/AMBULANCE.md). */
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { EventBus } from '@/core/Events';
import { Ambulance, AMBULANCE_SPEC, AMBULANCE_SPOT } from '@/game/npc/ambulance';
import { medicParts, MEDIC_DIMS } from '@/entities/models/carMedic';
import { customCars } from '@/entities/models/carModel';
import { AMBULANCE_SITES, buildAmbulanceHall } from '@/world/landmarks/ambulanceHall';
import { Kit } from '@/world/landmarks/kit';
import type { CameoHost } from '@/game/npc/mcbibbims';
import type { IMaterialLibrary } from '@/world/types';

function setup() {
  const cars: any[] = [], events = new EventBus(), view = { seen: false };
  const host = {
    seen: () => view.seen, cars: () => cars,
    addCar: (id: string, spec: any, at: any, h: number) => { const c = { id, spec, heading: h, driver: null, damage: 0, siren: false, body: { pos: { ...at } }, object3D: new THREE.Object3D() }; cars.push(c); return c; },
    removeCar: (c: any) => { cars.splice(cars.indexOf(c), 1); },
  } as unknown as CameoHost;
  return { a: new Ambulance({ host, events }), cars, events, view };
}

describe('ambulance', () => {
  it('is a registered body of real size with two sets of lamps and dual rear wheels', () => {
    expect(customCars.medic).toBeDefined();
    const p = medicParts(AMBULANCE_SPEC, 2);
    let tris = 0;
    for (const g of [p.paint, p.glass, p.trim, p.lampHead, p.lampTail, p.plate, p.lightbar!.lens, p.lightbar!.lensB!]) {
      expect((g.getAttribute('position').array as Float32Array).every(Number.isFinite)).toBe(true);
      tris += g.getAttribute('position').count / 3;
    }
    expect(tris).toBeLessThan(6000);
    p.paint.computeBoundingBox();
    const b = p.paint.boundingBox!;
    expect(b.max.x - b.min.x).toBeCloseTo(MEDIC_DIMS.W, 1);
    expect(b.max.y).toBeCloseTo(MEDIC_DIMS.H, 1);
    expect(p.dualRear).toBe(true);
    expect(p.wheels.length).toBe(4);
  });

  it('stands at its station, and the horn works the siren only while the player drives', () => {
    const { a, cars, events } = setup();
    a.update(1, 0);
    expect(cars.length).toBe(1);
    expect(cars[0].body.pos).toEqual({ x: AMBULANCE_SPOT.x, z: AMBULANCE_SPOT.z });
    const honk = () => events.emit('horn', { pos: { ...cars[0].body.pos } });
    honk();
    expect(a.sirenOn).toBe(false);
    cars[0].driver = 'player';
    honk();
    expect([a.driven, a.sirenOn]).toEqual([true, true]);
    let asked = 0;
    a.sound = () => { asked++; return null; };     // no sound device in a test: asked for, silently
    a.update(0.1, 0);
    expect(asked).toBe(1);
    events.emit('horn', { pos: { x: 0, z: 0 } });   // somebody else's horn
    expect(a.sirenOn).toBe(true);
    honk();
    expect(a.sirenOn).toBe(false);
  });

  it('comes back the next day, never in view', () => {
    const { a, cars, view } = setup();
    a.update(1, 0);
    cars[0].driver = 'player'; a.update(1, 0);
    cars[0].driver = null; cars[0].body.pos = { x: 100, z: 0 };
    a.update(1, 0);
    expect(cars[0].body.pos.x).toBe(100);
    view.seen = true; a.update(1, 1);
    expect(cars[0].body.pos.x).toBe(100);
    view.seen = false; a.update(1, 1);
    expect(cars.length).toBe(1);
    expect(cars[0].body.pos.x).toBe(AMBULANCE_SPOT.x);
    a.dispose();
    expect(cars.length).toBe(0);
  });
});

describe('ambulance station', () => {
  it('owns the three corner lots and builds within its budget', () => {
    const row = AMBULANCE_SITES[0], s = row.site;
    expect(row.lots.length).toBe(3);
    const mats = new Map<string, THREE.Material>();
    const get = (k: string) => { let m = mats.get(k); if (!m) mats.set(k, (m = new THREE.MeshBasicMaterial())); return m; };
    const lib = { get: (k: string, v = 0) => get(`${k}${v}`), sign: (t: string) => get(t), awning: (c: string) => get(c), carPaint: () => get('p'), setNight: () => {} } as unknown as IMaterialLibrary;
    for (const far of [false, true]) {
      const k = new Kit(lib, { ox: s.ax, oz: s.az, fx: s.fx, fz: s.fz, nx: s.nx, nz: s.nz }, row.id, far);
      for (const _ of buildAmbulanceHall({ k, row, detail: far ? 0 : 2 } as never)) void _;
      const meshes = k.finish();
      let tris = 0;
      for (const m of meshes) tris += (m.geometry.index ? m.geometry.index.count : m.geometry.getAttribute('position').count) / 3;
      expect(meshes.length).toBeLessThanOrEqual(far ? 2 : 12);
      console.log('hall', far ? 'far' : 'near', Math.round(tris), 'tris', meshes.length, 'meshes');
      expect(tris).toBeLessThan(far ? 1500 : 8000);
      expect(k.colliders.length).toBeGreaterThanOrEqual(far ? 1 : 5);
    }
  });
});
