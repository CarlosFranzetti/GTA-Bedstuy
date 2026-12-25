// PARKED: a far parked car holds only its data (a shell); its model is built in slices when the player comes near and let go
// behind. Here: the same car is rebuilt bit for bit, damage survives leaving and returning, a car just built can be entered and
// driven exactly like one that was always whole, the builder's rules, and the far proxy of a shell.
import { describe, it, expect, afterEach } from 'vitest';
import * as THREE from 'three';
import { Vehicle, VEHICLE_SPECS } from '@/entities/Vehicle';
import { ParkedBuilder, PARKED_LEAD, PARKED_HYST, PARKED_GRACE_STEPS, PARKED_DROPS_A_STEP, PARKED_WANTED_STEPS, type ShellCar } from '@/entities/parkedBuild';
import { flushDents } from '@/entities/models/carDamage';
import { CarLod, applyCarShadowFlags } from '@/render/CarLod';
import { EventBus } from '@/core/Events';

import type { Contact, IMaterialLibrary, VehicleType } from '@/world/types';

const mats: IMaterialLibrary = {
  get: (k: string) => new THREE.MeshStandardMaterial({ name: k }), awning: () => new THREE.MeshStandardMaterial(), sign: () => new THREE.MeshStandardMaterial(),
  carPaint: (c: string) => new THREE.MeshStandardMaterial({ name: `paint:${c}` }), setNight: () => {},
} as unknown as IMaterialLibrary;

const whole = (t: VehicleType, id: string, x = 0, z = 0): Vehicle => new Vehicle(id, { ...VEHICLE_SPECS[t] }, { x, z }, 0.3, mats, new EventBus());
const shell = (t: VehicleType, id: string, x = 0, z = 0): Vehicle => { Vehicle.deferModel = true; try { return whole(t, id, x, z); } finally { Vehicle.deferModel = false; } };
const build = (v: Vehicle): number => { let n = 1; while (!v.buildModelStep()) n++; return n; };

/** Everything a model shows, as text: node tree, poses, geometry bytes, material kind and colour. */
function sig(v: Vehicle, level = false): string {
  // `level`: without the last hair of the chassis springs (a car that was woken settles a few millionths elsewhere)
  if (level) { const ch = (v as unknown as { chassis: THREE.Group }).chassis; ch.rotation.set(0, 0, 0); ch.position.y = 0; }
  const out: string[] = [`plate=${v.plate} name=${v.name}`];
  const hash = (a: ArrayLike<number>): string => { let h = 2166136261; const u = new Uint8Array((a as Float32Array).buffer, (a as Float32Array).byteOffset, (a as Float32Array).byteLength); for (let i = 0; i < u.length; i++) h = Math.imul(h ^ u[i], 16777619); return `${u.length}:${h >>> 0}`; };
  v.object3D.updateMatrixWorld(true);
  v.object3D.traverse((o) => {
    const m = o as THREE.Mesh;
    let line = `${o.type}|${o.name}|${o.visible}|${o.castShadow}|${Array.from(o.matrixWorld.elements).join(',')}`;
    if (m.isMesh) {
      const g = m.geometry;
      for (const k of Object.keys(g.attributes).sort()) line += `|${k}=${hash(g.getAttribute(k).array)}`;
      if (g.index) line += `|i=${hash(g.index.array)}`;
      const mat = m.material as THREE.MeshStandardMaterial;
      line += `|${mat.type}|${mat.name}|${mat.color ? mat.color.getHexString() : ''}|${mat.emissiveIntensity ?? ''}|${(m as THREE.InstancedMesh).count ?? ''}`;
    }
    out.push(line);
  });
  return out.join('\n');
}

const TYPES = (['sedan', 'suv', 'pickup', 'cab', 'cargovan', 'beater', 'hatch', 'pony', 'wedgetruck', 'boxtruck'] as VehicleType[]).filter((t) => VEHICLE_SPECS[t]);

afterEach(() => { Vehicle.deferModel = false; });

describe('PARKED: a shell and its model', () => {
  it('a shell has no model, the same body, plate, name and style as the whole car', () => {
    for (const t of TYPES) for (const id of ['veh7', 'veh8', 'veh9', 'veh10']) {
      const a = whole(t, id), b = shell(t, id);
      expect(a.modelBuilt).toBe(true);
      expect(b.modelBuilt).toBe(false);
      let meshes = 0; b.object3D.traverse((o) => { if ((o as THREE.Mesh).isMesh) meshes++; });
      expect(meshes).toBe(0);
      expect(b.body).toEqual({ ...a.body, userData: b });
      expect(b.plate).toBe(a.plate);
      expect(b.name).toBe(a.name);
      expect(b.object3D.userData.carStyle).toBe((a as unknown as { model: { group: THREE.Group } }).model.group.userData.carStyle);
    }
  });

  it('built in three slices it is the car that was always whole, bit for bit; let go and built again, the same once more', () => {
    for (const t of TYPES) for (const id of ['veh21', 'veh22', 'veh23', 'veh24']) {
      const a = whole(t, id), b = shell(t, id);
      const ref = sig(a);
      expect(build(b), t).toBe(3);
      expect(sig(b), `${t} ${id} first build`).toBe(ref);
      expect(b.dropModel()).toBe(true);
      expect(b.modelBuilt).toBe(false);
      b.buildModelNow();
      expect(sig(b), `${t} ${id} rebuilt whole`).toBe(ref);
      expect(b.dropModel()).toBe(true);
      build(b);
      expect(sig(b), `${t} ${id} rebuilt in slices`).toBe(ref);
      a.dispose(); b.dispose();
    }
  });

  it('lights, shadow flags and wheel roll set while it was a shell show on the model', () => {
    const a = whole('sedan', 'veh31'), b = shell('sedan', 'veh31');
    for (const v of [a, b]) { applyCarShadowFlags(v.object3D, false); v.headlights = true; }
    expect(b.object3D.userData.lampHead).toBeGreaterThan(0);
    build(b);
    expect(sig(b)).toBe(sig(a));
    let cast = 0; b.object3D.traverse((o) => { if (o.castShadow) cast++; });
    expect(cast).toBeGreaterThan(0);
  });
});

const contact = (v: Vehicle, impulse: number, lx: number, lz: number): Contact => {
  const b = v.body, c = Math.cos(b.heading), s = Math.sin(b.heading);
  const other = { id: 'wall', kind: 'static', shape: { kind: 'circle', r: 1 }, pos: { x: 0, z: 0 }, vel: { x: 0, z: 0 }, heading: 0, mass: Infinity } as unknown as Contact['b'];
  return { a: b, b: other, impulse, point: { x: b.pos.x + c * lx - s * lz, z: b.pos.z + s * lx + c * lz }, normal: { x: -s, z: c }, depth: 0.01 } as unknown as Contact;
};
const settle = (v: Vehicle, n = 40): void => { for (let i = 0; i < n; i++) v.update(1 / 60); flushDents(); v.update(1 / 60); };

describe('PARKED: damage is kept', () => {
  it('a dented parked car that is let go and built again has the same damage, impacts and dented shape', () => {
    for (const t of ['sedan', 'suv', 'pickup'] as VehicleType[]) {
      const v = whole(t, 'veh41');
      // light hits (a far proxy may stand for a car up to 0.15 damage; above it the car is never let go)
      let k = 0;
      while (v.damage < 0.06 && k++ < 200) { const c = contact(v, 6 + k, 0.4, -1.9); (v as unknown as { time: number }).time += 1; v.onContact(c, c.b); }
      expect(v.damage).toBeGreaterThan(0.02);
      expect(v.damage).toBeLessThanOrEqual(0.15);
      v.body.vel.x = 0; v.body.vel.z = 0;
      (v as unknown as { impactYaw: number }).impactYaw = 0;
      settle(v, 240);
      const dmg = v.damage, hits = JSON.stringify(v.impacts), before = sig(v, true);
      const twin = whole(t, 'veh41');
      expect(before, 'the dents changed the shape').not.toBe(sig(twin, true));
      v.body.vel.x = 0; v.body.vel.z = 0;
      expect(v.dropModel(), t).toBe(true);
      expect(v.damage).toBe(dmg);
      expect(JSON.stringify(v.impacts)).toBe(hits);
      for (let i = 0; i < 600; i++) v.update(1 / 60); // ten seconds as a shell
      expect(v.damage).toBe(dmg);
      build(v);
      settle(v, 60);
      expect(v.damage).toBe(dmg);
      expect(JSON.stringify(v.impacts)).toBe(hits);
      expect(sig(v, true), `${t}: dents after the rebuild`).toBe(before);
    }
  });

  it('a car too damaged for a far proxy, a burnt one, a moving one and a driven one are never let go', () => {
    const v = whole('sedan', 'veh51');
    v.damage = 0.4;
    expect(v.dropModel()).toBe(false);
    v.damage = 0;
    v.body.vel.x = 1;
    expect(v.dropModel()).toBe(false);
    v.body.vel.x = 0;
    v.driver = 'traffic';
    expect(v.dropModel()).toBe(false);
    v.driver = null;
    expect(v.canDropModel()).toBe(true);
    v.setBurnt();
    expect(v.dropModel()).toBe(false);
    const s = shell('sedan', 'veh52');
    s.damage = 0.4;
    expect(s.wantsModelNow()).toBe(true);
    const fire = shell('sedan', 'veh53');
    fire.setBurnt();
    expect(fire.modelBuilt).toBe(true);
  });
});

describe('PARKED: entering a car that was just built', () => {
  it('a driver or a door builds the model at once; the car then drives exactly as the one that was always whole', () => {
    const a = whole('sedan', 'veh61'), b = shell('sedan', 'veh61');
    expect(b.doorOpen(-1)).toBe(0);
    b.setDoorLimit(-1, 0.5); // no model yet: nothing to do, nothing thrown
    expect(b.modelBuilt).toBe(false);
    expect(b.doorSwing(-1)).toEqual(a.doorSwing(-1));
    expect(b.modelBuilt).toBe(true);
    const c = shell('sedan', 'veh61');
    for (let i = 0; i < 30; i++) { a.update(1 / 60); c.update(1 / 60); } // parked a while, one whole and one a shell
    for (const v of [a, c]) { v.setDoor(-1, 1, true); v.driver = 'player'; v.setInput({ throttle: 1, steer: 0.4, brake: false, handbrake: false, horn: false }); }
    expect(c.modelBuilt).toBe(true);
    for (let i = 0; i < 300; i++) { a.update(1 / 60); c.update(1 / 60); }
    expect(c.body.pos).toEqual(a.body.pos);
    expect(c.body.heading).toBe(a.body.heading);
    expect(c.body.vel).toEqual(a.body.vel);
    expect(Math.hypot(c.body.pos.x, c.body.pos.z)).toBeGreaterThan(10);
    expect(sig(c)).toBe(sig(a));
  });

  it('a shell that is pushed moves like the whole car (the physics never reads the model)', () => {
    const a = whole('suv', 'veh71'), b = shell('suv', 'veh71');
    for (const v of [a, b]) { v.body.vel.x = 3; v.body.vel.z = -1; v.blastShove(0.6, 0.8, 4, 0.05); }
    for (let i = 0; i < 400; i++) { a.update(1 / 60); b.update(1 / 60); }
    expect(b.body.pos).toEqual(a.body.pos);
    expect(b.body.heading).toBe(a.body.heading);
    expect(b.damage).toBe(a.damage);
    expect(b.modelBuilt).toBe(false);
    build(b);
    for (const v of [a, b]) v.update(1 / 60);
    expect(sig(b)).toBe(sig(a));
  });
});

describe('PARKED: the builder', () => {
  class Fake implements ShellCar {
    body: { pos: { x: number; z: number } };
    modelBuilt = false; stage = 0; want = false; whole = 0; canDrop = true;
    constructor(x: number, z = 0) { this.body = { pos: { x, z } }; }
    wantsModelNow(): boolean { return this.want; }
    buildModelStep(): boolean { if (++this.stage >= 3) { this.modelBuilt = true; this.stage = 0; return true; } return false; }
    buildModelNow(): void { this.modelBuilt = true; this.whole++; }
    dropModel(): boolean { if (!this.canDrop) return false; this.modelBuilt = false; return true; }
  }
  const NEAR = 40, RING = NEAR + PARKED_LEAD;

  it('one slice a step, the nearest shell inside the ring first; outside the ring nothing is built', () => {
    const b = new ParkedBuilder(() => 0);
    const near = new Fake(RING - 30), mid = new Fake(RING - 5), out = new Fake(RING + 1);
    const cars = [out, mid, near, { not: 'a car' }];
    b.update(cars, 0, 0, NEAR); b.update(cars, 0, 0, NEAR);
    expect([near.stage, mid.stage, out.stage]).toEqual([2, 0, 0]);
    b.update(cars, 0, 0, NEAR);
    expect(near.modelBuilt).toBe(true);
    for (let i = 0; i < 3; i++) b.update(cars, 0, 0, NEAR);
    expect(mid.modelBuilt).toBe(true);
    for (let i = 0; i < 10; i++) b.update(cars, 0, 0, NEAR);
    expect(out.modelBuilt).toBe(false);
    expect(b.stats).toMatchObject({ built: 2, late: 0, slices: 6, shells: 1, models: 2 });
  });

  it('a shell the builder did not reach in time, or one the renderer asks for, is built whole at once and counted late', () => {
    const b = new ParkedBuilder(() => 0);
    const close = new Fake(NEAR + 5), asked = new Fake(900);
    asked.want = true;
    b.update([close, asked], 0, 0, NEAR);
    expect(close.whole).toBe(1);
    expect(asked.whole).toBe(1);
    expect(b.stats.late).toBe(2);
  });

  it('a far car that only the camera is looking at is built once and kept a while, not dropped and rebuilt every step', () => {
    const b = new ParkedBuilder(() => 0);
    for (let i = 0; i <= PARKED_GRACE_STEPS; i++) b.update([], 0, 0, NEAR);
    const seen = new Fake(900);
    const step = (): void => { seen.want = !seen.modelBuilt; b.update([seen], 0, 0, NEAR); };
    for (let i = 0; i < PARKED_WANTED_STEPS; i++) step();
    expect(seen.whole).toBe(1);
    expect(b.stats.dropped).toBe(0);
    seen.want = false; // the camera has gone
    for (let i = 0; i < 3; i++) b.update([seen], 0, 0, NEAR);
    expect(seen.modelBuilt).toBe(false);
  });

  it('lets models go beyond the drop ring only: after the opening grace, two a step, never one that says no', () => {
    const b = new ParkedBuilder(() => 0);
    const far = [0, 1, 2, 3, 4].map((i) => { const f = new Fake(RING + PARKED_HYST + 10 + i); f.modelBuilt = true; return f; });
    const inside = new Fake(RING + PARKED_HYST - 1); inside.modelBuilt = true;
    const busy = new Fake(2000); busy.modelBuilt = true; busy.canDrop = false;
    const cars = [...far, inside, busy];
    for (let i = 0; i < PARKED_GRACE_STEPS; i++) b.update(cars, 0, 0, NEAR);
    expect(b.stats.dropped).toBe(0);
    b.update(cars, 0, 0, NEAR);
    expect(b.stats.dropped).toBe(PARKED_DROPS_A_STEP);
    for (let i = 0; i < 5; i++) b.update(cars, 0, 0, NEAR);
    expect(far.every((f) => !f.modelBuilt)).toBe(true);
    expect(inside.modelBuilt).toBe(true);
    expect(busy.modelBuilt).toBe(true);
    // hysteresis: a car let go at the drop ring is not built again until the player is inside the build ring
    b.update(cars, 0, 0, NEAR);
    expect(far[0].stage).toBe(0);
  });

  it('a fast drive down a street of parked cars: every car has its model before it is within the near distance', () => {
    // 45 m/s past a car every 6 m on both kerbs, 60 steps a second
    const b = new ParkedBuilder(() => 0);
    const cars: Fake[] = [];
    for (let x = 200; x < 3000; x += 6) { cars.push(new Fake(x, 4), new Fake(x, -4)); }
    let px = 0, worstGap = Infinity;
    for (let i = 0; i < 60 * 60; i++) {
      px += 45 / 60;
      b.update(cars, px, 0, NEAR);
      for (const c of cars) if (!c.modelBuilt) { const d = Math.hypot(c.body.pos.x - px, c.body.pos.z); if (d < worstGap) worstGap = d; }
    }
    expect(b.stats.late).toBe(0);
    expect(worstGap).toBeGreaterThan(NEAR + 12);
  });
});

describe('PARKED: a shell is drawn as its far proxy', () => {
  const lamp = (): THREE.MeshStandardMaterial => new THREE.MeshStandardMaterial({ emissive: new THREE.Color(1, 1, 1) });
  const fakeModel = (): import('@/entities/models/carModel').CarModel => {
    const group = new THREE.Group();
    const add = (name: string, g: THREE.BufferGeometry, m: THREE.Material): void => { const me = new THREE.Mesh(g, m); me.name = name; group.add(me); };
    add('body', new THREE.BoxGeometry(4, 1, 2), new THREE.MeshStandardMaterial());
    add('glass', new THREE.BoxGeometry(2, 0.5, 1.8), new THREE.MeshStandardMaterial());
    add('trim', new THREE.BoxGeometry(4, 0.1, 2), new THREE.MeshStandardMaterial());
    add('headlight', new THREE.BoxGeometry(0.2, 0.1, 0.1), lamp());
    add('taillight', new THREE.BoxGeometry(0.2, 0.1, 0.1), lamp());
    return { group, wheels: [], steerPivots: [], headlights: [], taillights: [], paintMeshes: [], wheelRadius: 0.3, ownMaterials: [] };
  };

  it('at any distance, with its lamps; inside the near distance it asks for its model; once built it is an ordinary car', () => {
    const lod = new CarLod(mats, { buildModel: () => fakeModel(), exclude: ['cop'], nearDist: 30, margin: 4 });
    const v = shell('sedan', 'veh81');
    v.headlights = true;
    lod.beginFrame();
    expect(lod.place(v, 100, 0, 0, 80)).toBe(true);
    expect(v.object3D.userData.wantModel).toBeFalsy();
    lod.endFrame();
    expect(lod.farCount).toBe(1);
    const lampMesh = lod.group.children.find((o) => o.name.includes('car-lod-lamp')) as THREE.InstancedMesh;
    expect(lampMesh.count).toBe(1);
    lod.beginFrame();
    expect(lod.place(v, 5, 0, 0, 5)).toBe(true); // too close for a shell: still drawn, never left out
    expect(v.object3D.userData.wantModel).toBe(true);
    expect(v.wantsModelNow()).toBe(true);
    lod.endFrame();
    expect(lod.farCount).toBe(1);
    v.buildModelNow();
    expect(v.wantsModelNow()).toBe(false);
    lod.beginFrame();
    expect(lod.place(v, 5, 0, 0, 5)).toBe(false);
    expect(v.object3D.visible).toBe(true);
    lod.endFrame();
    // far again as a whole car: the lamp level now comes from its lamp material
    lod.beginFrame();
    expect(lod.place(v, 100, 0, 0, 80)).toBe(true);
    lod.endFrame();
    expect(lampMesh.count).toBe(1);
    v.headlights = false;
    expect(v.dropModel()).toBe(true);
    lod.beginFrame();
    expect(lod.place(v, 100, 0, 0, 80)).toBe(true);
    lod.endFrame();
    expect(lampMesh.count).toBe(0);
  });

  it('a type with no far proxy is flagged, built by the builder and never a shell again', () => {
    const lod = new CarLod(mats, { buildModel: () => fakeModel(), exclude: ['cop'], nearDist: 30, margin: 4 });
    const v = shell('cop', 'veh91');
    lod.beginFrame(); lod.place(v, 100, 0, 0, 80); lod.endFrame();
    expect(v.wantsModelNow()).toBe(true);
    const b = new ParkedBuilder(() => 0);
    b.update([v], 0, 0, 30);
    expect(v.modelBuilt).toBe(true);
    expect(v.dropModel()).toBe(false);
  });
});

// SPIKES: a moving car spawned out of sight is a shell that fills no cache when it is made, drives at once, and gets its model in three slices
describe('SPIKES: a moving car made as a bare shell', () => {
  const bare = (t: VehicleType, id: string): Vehicle => { Vehicle.deferModel = true; Vehicle.deferBare = true; try { return whole(t, id); } finally { Vehicle.deferModel = false; Vehicle.deferBare = false; } };
  afterEach(() => { Vehicle.deferBare = false; });
  const MORE = (['wagon', 'minivan', 'coupe', 'muscle', 'crossover', 'taxi', 'sedan', 'suv'] as VehicleType[]).filter((t) => VEHICLE_SPECS[t]);

  it('driven as a shell, then built in three slices: the car that was built whole with its driver, bit for bit (the shell is made first, on cold caches)', () => {
    expect(MORE.length).toBeGreaterThan(1);
    for (const t of MORE) for (const id of ['veh71', 'veh72', 'veh73']) {
      const b = bare(t, id);
      expect(b.modelBuilt).toBe(false);
      b.driveAsShell();
      expect(b.driver).toBe('traffic');
      expect(b.modelBuilt, 'the driver did not build it').toBe(false);
      expect(b.canDropModel()).toBe(false);
      expect(b.buildModelStep()).toBe(false); expect(b.buildModelStep()).toBe(false);
      expect(b.modelBuilt).toBe(false);
      expect(b.buildModelStep()).toBe(true);
      expect(b.canDropModel(), 'a driven car is never let go').toBe(false);
      const a = whole(t, id); a.driver = 'traffic';
      expect(sig(b), `${t} ${id}`).toBe(sig(a));
      a.dispose(); b.dispose();
    }
  });

  it('driving while it is built: the same body, step for step, as the car that was whole', () => {
    const a = whole('sedan', 'veh81'), b = bare('sedan', 'veh81');
    a.driver = 'traffic'; b.driveAsShell();
    for (let i = 0; i < 40; i++) {
      for (const v of [a, b]) { v.body.vel.x = 3 + i * 0.1; v.body.vel.z = 1; v.body.pos.x += v.body.vel.x / 60; v.body.pos.z += v.body.vel.z / 60; v.update(1 / 60); }
      if (i >= 5 && i < 8) b.buildModelStep();
      expect([b.body.pos.x, b.body.pos.z, b.body.heading, b.speed]).toEqual([a.body.pos.x, a.body.pos.z, a.body.heading, a.speed]);
    }
    expect(b.modelBuilt).toBe(true);
    expect(sig(b, true)).toBe(sig(a, true));
    a.dispose(); b.dispose();
  });
});
