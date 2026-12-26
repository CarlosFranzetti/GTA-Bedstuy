/** REVIEW4: someone taken off the street while inside a shop (or the car) must not leave a solid body behind. */
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { EventBus } from '@/core/Events';
import { Rng } from '@/core/Rng';
import { TrafficSystem } from '@/game/TrafficSystem';
import type { NpcLife } from '@/game/npc/NpcLife';
import type { Pedestrian } from '@/entities/Pedestrian';
import { buildGrid, loadBedstuyData } from '@/world/Grid';
import type { Body2D, IMaterialLibrary, IWorld2D } from '@/world/types';

const grid = buildGrid(loadBedstuyData());
const materials = new Proxy({}, { get: () => () => new THREE.MeshBasicMaterial() }) as unknown as IMaterialLibrary;

class FakeWorld implements IWorld2D {
  bodies_: Body2D[] = [];
  addStatic(): Body2D { throw new Error('unused'); }
  addBody(b: Body2D) { this.bodies_.push(b); }
  removeBody(id: string) { this.bodies_ = this.bodies_.filter((b) => b.id !== id); }
  step() { return []; }
  queryCircle() { return []; }
  raycast() { return null; }
  bodies() { return this.bodies_; }
}

describe('a pedestrian removed while inside', () => {
  const run = (remove: (sys: TrafficSystem) => void) => {
    const world = new FakeWorld();
    const sys = new TrafficSystem(grid, world, new EventBus(), new Rng(5), new THREE.Scene(), materials, () => { throw new Error('no cars'); }, undefined, undefined, undefined, { maxMoving: 0, peds: 40, parkOccupancy: 0 });
    const { solid } = sys.npcHost();
    const inside = new Set<Pedestrian>();
    // NpcLife puts an indoor person's body back when it lets them go: in forget, or later when it finds them gone from the list
    sys.attachNpc({ setHour() {}, dispose() {}, update() {}, forget(p: Pedestrian) { if (inside.delete(p)) solid(p, true); } } as unknown as NpcLife);
    for (const p of sys.peds) { inside.add(p); solid(p, false); }
    remove(sys);
    const kept = new Set(sys.peds);
    expect(kept.size).toBeLessThan(40);
    for (const p of inside) if (!kept.has(p)) solid(p, true); // the later clean-up, for anyone not forgotten at the removal
    const ids = new Set(sys.peds.map((p) => p.body.id));
    expect(world.bodies_.filter((b) => b.kind === 'ped' && !ids.has(b.id))).toEqual([]);
  };

  it('leaves no body when the crowd thins with the hour', () => run((sys) => sys.setHour(4, true)));

  it('leaves no body when the scheduler removes the farthest person', () => run((sys) => (sys as unknown as { removePedAt(i: number): void }).removePedAt(0)));
});
