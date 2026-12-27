/** TRAFFIC3: a car must not appear inside a junction (a `cx:` connector of the real map): it has passed no light and drives across whoever has the green. */
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { EventBus } from '@/core/Events';
import { Rng } from '@/core/Rng';
import { Vehicle, VEHICLE_SPECS } from '@/entities/Vehicle';
import { TrafficSystem } from '@/game/TrafficSystem';
import { World2D } from '@/physics/World2D';
import { makeRealTraffic } from '@/world/roadnet/trafficReal';
import { net, derived, sidewalks, controls, playerSpot } from './realtraffic-run';
import { DT, proxyMaterials, stubMaterials } from './harness';

describe('where traffic appears on the real map', () => {
  it('never on a connector inside a junction', () => {
    const rt = makeRealTraffic(net, derived, sidewalks, controls);
    const events = new EventBus();
    let seq = 0;
    const seen: string[] = [];
    for (let seed = 1; seed <= 4; seed++) {
      const player = rt.grid.nearestSidewalkNode(playerSpot()).pos;
      const traffic = new TrafficSystem(rt.grid, new World2D(12), events, new Rng(seed), new THREE.Scene(), proxyMaterials(),
        rt.fitVehicles((type, pos, heading, color) => new Vehicle(`veh${seq++}`, { ...VEHICLE_SPECS[type], color }, pos, heading, stubMaterials, events)), undefined, rt.lights, undefined, {}, player);
      for (let i = 0; i < 180; i++) traffic.update(DT, player);
      for (const a of (traffic as unknown as { active: { agent: { previousNodeId: string | null } }[] }).active) seen.push(a.agent.previousNodeId ?? '');
    }
    expect(seen.length).toBeGreaterThan(30);
    expect(seen.filter((id) => id.startsWith('cx:'))).toEqual([]);
  }, 120_000);
});
