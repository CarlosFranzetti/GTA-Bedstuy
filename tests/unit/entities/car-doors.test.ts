/** DOORS: front doors cut from the body on demand (carDoors.ts): shut = the body exactly, open = same triangles split, entry and exit timeline. */
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { VEHICLE_SPECS } from '@/entities/Vehicle';
import { buildCarModel } from '@/entities/models/carModel';
import { doorTimeline, DOOR_MAX_ANGLE, DOOR_OPEN_S, DOOR_SHUT_S } from '@/entities/models/carDoors';
import type { IMaterialLibrary, VehicleType } from '@/world/types';
import { CamRig } from './camfix-harness';

const mat = () => new THREE.MeshStandardMaterial();
const mats: IMaterialLibrary = { get: () => mat(), awning: () => mat(), sign: () => mat(), carPaint: () => mat(), setNight: () => {} };
const tris = (g: THREE.BufferGeometry) => (g.index ? g.index.count : g.getAttribute('position').count) / 3;
const named = (root: THREE.Object3D, n: string) => { const o: THREE.Mesh[] = []; root.traverse((x) => { if (x.name === n) o.push(x as THREE.Mesh); }); return o[0]; };
const vis = (x: THREE.Object3D): boolean => { for (let o: THREE.Object3D | null = x; o; o = o.parent) if (!o.visible) return false; return true; };
const drawCalls = (root: THREE.Object3D) => { let n = 0; root.traverse((x) => { const m = x as THREE.Mesh; if (m.isMesh && vis(x)) n++; }); return n; };
const sceneTris = (root: THREE.Object3D) => { let n = 0; root.traverse((x) => { const m = x as THREE.Mesh; if (m.isMesh && vis(x)) n += tris(m.geometry); }); return n; };

const TYPES: VehicleType[] = ['sedan', 'cab', 'cop', 'suv', 'pickup', 'cargovan', 'minivan', 'hatch', 'boxtruck', 'bus', 'schoolbus', 'copsuv', 'ambulance', 'garbage', 'luxury', 'coupe911'];

describe('door timeline', () => {
  it('opens in 0.18 s, holds, shuts in the last 0.15 s', () => {
    expect(doorTimeline(0, 0.5, 0.1)).toBe(0);
    expect(doorTimeline(0.1 + DOOR_OPEN_S, 0.5, 0.1)).toBeCloseTo(1, 5);
    expect(doorTimeline(0.5 - DOOR_SHUT_S / 2, 0.5, 0.1)).toBeLessThan(0.6);
    expect(doorTimeline(0.5, 0.5, 0.1)).toBe(0);
    expect(DOOR_MAX_ANGLE * 180 / Math.PI).toBeCloseTo(65, 5);
  });
});

describe('door cut', () => {
  for (const t of TYPES) {
    it(`${t}: shut is the body, open moves the door's triangles and adds few`, () => {
      const m = buildCarModel(t, VEHICLE_SPECS[t], mats, 0, undefined, false, undefined, 5);
      expect(m.doors, 'has doors').toBeTruthy();
      const body = named(m.group, 'body'), glass = named(m.group, 'glass');
      const fullBody = body.geometry, fullGlass = glass.geometry;
      const t0 = sceneTris(m.group), d0 = drawCalls(m.group);
      m.doors!.update(0.1);
      expect(body.geometry).toBe(fullBody); // nothing built or swapped while shut
      m.doors!.set(-1, 1, true); m.doors!.update(0);
      expect(m.doors!.openOf(-1)).toBe(1);
      const dp = named(m.group, 'doorPaint');
      expect(dp, 'door paint mesh').toBeTruthy();
      expect(tris(dp.geometry)).toBeGreaterThan(0);
      expect(tris(body.geometry) + tris(dp.geometry)).toBe(tris(fullBody)); // the same triangles, split
      expect(body.geometry.getAttribute('position')).toBe(fullBody.getAttribute('position')); // no vertex copies
      const addT = sceneTris(m.group) - t0, addD = drawCalls(m.group) - d0;
      process.stderr.write(`DOORS ${t}: open +${addT} triangles, +${addD} draw calls (shut +0)\n`);
      expect(addD).toBeLessThanOrEqual(5);
      expect(addT).toBeLessThan(60);
      expect(m.doors!.angleOf(-1)).toBeCloseTo(-DOOR_MAX_ANGLE, 5);
      m.doors!.shutAll();
      expect(m.doors!.anyOpen()).toBe(false);
      expect(body.geometry).toBe(fullBody); expect(glass.geometry).toBe(fullGlass); // back to the full body
      expect(sceneTris(m.group)).toBe(t0); expect(drawCalls(m.group)).toBe(d0);
    });
  }
  it('a limit stops the swing; a held door shuts by itself when nobody holds it', () => {
    const m = buildCarModel('sedan', VEHICLE_SPECS.sedan, mats, 0, undefined, false, undefined, 5);
    m.doors!.setLimit(1, 0.4);
    m.doors!.set(1, 1, true);
    expect(m.doors!.openOf(1)).toBeCloseTo(0.4, 5);
    for (let i = 0; i < 60; i++) m.doors!.update(1 / 60);
    expect(m.doors!.anyOpen()).toBe(false);
  });
});

describe('door on entry and exit', () => {
  function run(approach: 'driver' | 'passenger', type: VehicleType) {
    const spec = VEHICLE_SPECS[type], doorX = spec.width / 2 + 0.3 + 0.8;
    const rig = new CamRig({ fps: 60, car: { x: 0, z: 0, h: 0, type }, start: approach === 'driver' ? { x: -doorX, z: 0.2 } : { x: doorX, z: 0.2 }, startHeading: approach === 'driver' ? Math.PI / 2 : -Math.PI / 2 });
    const car = rig.car;
    const seen: Array<[number, number, number, boolean]> = [];
    const sample = (inCar: boolean) => { seen.push([rig.now, car.doorOpen(-1), car.doorOpen(1), inCar]); };
    rig.wait(0.2);
    rig.press('KeyF');
    for (let i = 0; i < 90; i++) { rig.wait(1 / 60); sample(rig.player.inVehicle); }
    rig.wait(0.5);
    const doorsAfterEntry = [car.doorOpen(-1), car.doorOpen(1)];
    rig.press('KeyF');
    const exitSeen: number[][] = [];
    for (let i = 0; i < 60; i++) { rig.wait(1 / 60); exitSeen.push([car.doorOpen(-1), car.doorOpen(1)]); }
    rig.wait(0.5);
    return { seen, doorsAfterEntry, exitSeen, after: [car.doorOpen(-1), car.doorOpen(1)] };
  }
  for (const type of ['sedan', 'suv'] as VehicleType[]) {
    it(`${type}: driver side opens only the driver's door and shuts again`, () => {
      const r = run('driver', type);
      expect(Math.max(...r.seen.map((s) => s[1]))).toBeGreaterThan(0.9);
      expect(Math.max(...r.seen.map((s) => s[2]))).toBe(0);
      expect(r.doorsAfterEntry).toEqual([0, 0]);
      expect(Math.max(...r.exitSeen.map((s) => s[0]))).toBeGreaterThan(0.5); // the driver's door opens on exit
      expect(r.after).toEqual([0, 0]);
    });
    it(`${type}: passenger side opens that door only`, () => {
      const r = run('passenger', type);
      expect(Math.max(...r.seen.map((s) => s[2]))).toBeGreaterThan(0.9);
      expect(Math.max(...r.seen.map((s) => s[1]))).toBe(0);
      expect(r.doorsAfterEntry).toEqual([0, 0]);
    });
  }
});
