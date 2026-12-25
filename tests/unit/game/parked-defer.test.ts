// PARKED: the street's parked cars are the same cars in the same places with the builder on or off; with it on, the far ones
// are made without their model, the near ones (and the first of each type) whole, and the builder makes the rest as the player comes.
import * as THREE from 'three';
import { afterEach, describe, expect, it } from 'vitest';
import { EventBus } from '@/core/Events';
import { dist } from '@/core/Math2';
import { Rng } from '@/core/Rng';
import { PLAYER_SPAWN, TrafficSystem } from '@/game/TrafficSystem';
import { Vehicle, VEHICLE_SPECS } from '@/entities/Vehicle';
import { parkedNearDist, PARKED_LEAD, setParkedBuild } from '@/entities/parkedBuild';
import { World2D } from '@/physics/World2D';
import { buildGrid, loadBedstuyData } from '@/world/Grid';
import type { IMaterialLibrary } from '@/world/types';

const grid = buildGrid(loadBedstuyData());
const materials = new Proxy({}, { get: () => () => new THREE.MeshStandardMaterial() }) as unknown as IMaterialLibrary;

function street(on: boolean): TrafficSystem {
  setParkedBuild(on);
  let n = 0;
  const ev = new EventBus();
  return new TrafficSystem(grid, new World2D(12), ev, new Rng(11), new THREE.Scene(), materials,
    (t, pos, h, color) => new Vehicle(`veh${n++}`, { ...VEHICLE_SPECS[t], color }, pos, h, materials, ev));
}
const parked = (s: TrafficSystem): Vehicle[] => s.vehicles.filter((v) => v.driver === null) as unknown as Vehicle[];
const row = (v: Vehicle): string => `${v.id}|${v.spec.type}|${v.spec.color}|${v.body.pos.x}|${v.body.pos.z}|${v.body.heading}|${v.plate}|${v.name}`;

afterEach(() => { setParkedBuild(null); });

describe('PARKED: the parked cars of a street, builder on and off', () => {
  it('the same cars in the same places; off, all whole; on, the far ones are shells and Vehicle.deferModel is left false', () => {
    const off = street(false), on = street(true);
    const a = parked(off), b = parked(on);
    expect(b.map(row)).toEqual(a.map(row));
    expect(off.parkedBuilder).toBeNull();
    expect(a.every((v) => v.modelBuilt)).toBe(true);
    expect(Vehicle.deferModel).toBe(false);
    const ring = parkedNearDist() + PARKED_LEAD;
    const shells = b.filter((v) => !v.modelBuilt);
    expect(shells.length).toBeGreaterThan(b.length / 2);
    for (const v of b) if (dist(v.body.pos, PLAYER_SPAWN) <= ring) expect(v.modelBuilt, v.id).toBe(true);
    for (const t of new Set(b.map((v) => v.spec.type))) expect(b.find((v) => v.spec.type === t)!.modelBuilt, `first ${t}`).toBe(true);
    // moving traffic is never a shell
    for (const v of on.vehicles) if (v.driver !== null) expect((v as unknown as Vehicle).modelBuilt).toBe(true);
  });

  it('walking to a far parked car: it has its model long before the player is beside it, and the cars left behind are let go', () => {
    const on = street(true), cars = parked(on);
    const target = cars.filter((v) => !v.modelBuilt).sort((u, v) => dist(v.body.pos, PLAYER_SPAWN) - dist(u.body.pos, PLAYER_SPAWN))[0];
    const d0 = dist(target.body.pos, PLAYER_SPAWN), home = cars.filter((v) => v.modelBuilt && dist(v.body.pos, PLAYER_SPAWN) < 60);
    expect(d0).toBeGreaterThan(300);
    let builtAt = -1;
    const steps = Math.ceil(d0 / (20 / 60)); // 20 m/s
    for (let i = 0; i <= steps; i++) {
      const k = Math.min(1, i / steps), p = { x: PLAYER_SPAWN.x + (target.body.pos.x - PLAYER_SPAWN.x) * k, z: PLAYER_SPAWN.z + (target.body.pos.z - PLAYER_SPAWN.z) * k };
      on.update(1 / 60, p);
      if (builtAt < 0 && target.modelBuilt) builtAt = dist(target.body.pos, p);
    }
    expect(builtAt).toBeGreaterThan(parkedNearDist() + 20);
    expect(on.parkedBuilder!.stats.late).toBe(0);
    expect(home.length).toBeGreaterThan(0);
    expect(home.filter((v) => v.modelBuilt).length).toBe(0);
    expect(on.parkedBuilder!.stats.dropped).toBeGreaterThan(0);
  });
});

// SPIKES: moving cars spawned 90 to 150 m away are shells for three steps
describe('SPIKES: new moving traffic is made as a shell and built in slices', () => {
  it('the street is the same step for step with it on and off; on, a new car is a shell for a few steps only and never near the player', () => {
    const off = street(false), on = street(true);
    const all = (s: TrafficSystem): string => (s.vehicles as unknown as Vehicle[]).map((v) => `${row(v)}|${v.driver}|${v.body.vel.x}|${v.body.vel.z}`).join('\n');
    const age = new Map<string, number>();
    let seen = 0, longest = 0, nearest = Infinity;
    const p = { x: PLAYER_SPAWN.x, z: PLAYER_SPAWN.z };
    for (let i = 0; i < 2400; i++) {
      p.x += 12 / 60;      // a slow drive east, so traffic is let go behind and new cars are spawned ahead
      off.update(1 / 60, p); on.update(1 / 60, p);
      for (const v of on.vehicles as unknown as Vehicle[]) {
        if (v.driver === null || v.modelBuilt) { age.delete(v.id); continue; }
        const n = (age.get(v.id) ?? 0) + 1; age.set(v.id, n);
        if (n === 1) seen++;
        longest = Math.max(longest, n); nearest = Math.min(nearest, dist(v.body.pos, p));
      }
      if (i % 200 === 199) expect(all(on), `step ${i}`).toBe(all(off));
    }
    expect(seen, 'moving cars made as shells').toBeGreaterThan(3);
    expect(longest, 'steps a moving car stayed a shell (three slices each, at most seven waiting)').toBeLessThanOrEqual(24);
    expect(nearest, 'nearest a moving shell came to the player (m)').toBeGreaterThan(parkedNearDist() + 12);
    expect(Vehicle.deferModel).toBe(false); expect(Vehicle.deferBare).toBe(false);
    console.log(`[spikes] moving shells ${seen}, longest ${longest} steps, nearest ${nearest.toFixed(0)} m`);
  }, 900000);
});
