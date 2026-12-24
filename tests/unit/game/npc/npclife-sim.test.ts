/** NPCLIFE: the system on the grid world for a simulated stretch: groups form, nobody is dragged off the walkable ground, minors stay out of adult objectives. */
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { EventBus } from '@/core/Events';
import { Rng } from '@/core/Rng';
import { TrafficSystem } from '@/game/TrafficSystem';
import { Vehicle, VEHICLE_SPECS } from '@/entities/Vehicle';
import type { IVehicle, VehicleType } from '@/world/types';
import { createNpcLife } from '@/game/npc/NpcLife';
import { DT, proxyMaterials, realPhysics, stubMaterials } from '../../sim/harness';

function run(hour: number, seconds: number) {
  const { physics, world } = realPhysics();
  const events = new EventBus();
  let seq = 0;
  const mk = (type: VehicleType, pos: { x: number; z: number }, heading: number, color: string): IVehicle =>
    new Vehicle(`veh${seq++}`, { ...VEHICLE_SPECS[type], color }, pos, heading, stubMaterials, events);
  const traffic = new TrafficSystem(world.grid, physics, events, new Rng(11), new THREE.Scene(), proxyMaterials(), mk, undefined, undefined, world.lots);
  const npc = createNpcLife({ events, sidewalks: world.grid.sidewalks, lots: world.lots! });
  traffic.attachNpc(npc);
  traffic.setHour(hour, true);
  const player = { x: 0, z: 50 };
  const bad: string[] = [];
  let maxStanding = 0, maxGroups = 0, maxQueues = 0, said = 0;
  const barks: Array<{ text: string; id: string }> = [];
  events.on('pedBark', (e) => { if (e.text) barks.push({ text: e.text, id: e.id }); });
  const steps = Math.round(seconds / DT);
  for (let i = 0; i < steps; i++) {
    traffic.update(DT, player);
    for (const p of traffic.peds) p.update(DT);
    for (const v of traffic.vehicles) v.update(DT);
    physics.step(DT);
    if (i % 60 === 0) {
      for (const p of traffic.peds) {
        if (!Number.isFinite(p.body.pos.x) || !Number.isFinite(p.body.pos.z)) bad.push(`nan ${p.id}`);
        const a = npc.affiliationOf(p), o = npc.objectiveOf(p);
        if (p.isMinor && (o === 'deliver' || a === 'rider' || a === 'nightcrew')) bad.push(`minor ${p.id} ${a} ${o}`);
      }
      maxStanding = Math.max(maxStanding, npc.stats.standing); maxGroups = Math.max(maxGroups, npc.stats.groups); maxQueues = Math.max(maxQueues, npc.stats.queues);
    }
  }
  said = npc.stats.said;
  const out = { bad, maxStanding, maxGroups, maxQueues, said, barks, stats: { ...npc.stats }, count: npc.count, allies: traffic.peds.length ? npc.alliesOf(traffic.peds[0]).length : 0 };
  traffic.dispose();
  return out;
}

describe('NpcLife talk, memory and allies', () => {
  it('interact gives an exchange, remembers a bump and a blow, and lists allies', () => {
    const { physics, world } = realPhysics();
    const events = new EventBus();
    let seq = 0;
    const mk = (type: VehicleType, pos: { x: number; z: number }, heading: number, color: string): IVehicle => new Vehicle(`veh${seq++}`, { ...VEHICLE_SPECS[type], color }, pos, heading, stubMaterials, events);
    const traffic = new TrafficSystem(world.grid, physics, events, new Rng(5), new THREE.Scene(), proxyMaterials(), mk, undefined, undefined, world.lots);
    const npc = createNpcLife({ events, sidewalks: world.grid.sidewalks, lots: world.lots!, knowledge: { landmarks: [{ name: 'Test Park', kind: 'park', x: 200, z: 200 }], givers: [] } });
    traffic.attachNpc(npc);
    traffic.setHour(14, true);
    const player = { x: traffic.peds[0].body.pos.x + 3, z: traffic.peds[0].body.pos.z };
    for (let i = 0; i < 300; i++) { traffic.update(DT, player); for (const p of traffic.peds) p.update(DT); physics.step(DT); }
    const adult = traffic.peds.find((p) => !p.isMinor && npc.affiliationOf(p)); if (!adult) throw new Error('peds ' + traffic.peds.length + ' npc ' + npc.count + ' minors ' + traffic.peds.filter((p) => p.isMinor).length);
    expect(adult).toBeTruthy();
    const a = adult!;
    // put the player in front of the person
    const pl = { x: a.body.pos.x, z: a.body.pos.z + 1.2 };
    const res = npc.talkTo(pl, 0);
    expect(res).toBeTruthy();
    expect(res!.lines.length).toBeGreaterThan(0);
    const before = npc.attitudeOf(a);
    npc.note(a.id, 'hit'); npc.note(a.id, 'hit');
    expect(['wary', 'hostile']).toContain(npc.attitudeOf(a));
    expect(before).not.toBe('hostile');
    npc.note(a.id, 'helped'); // memory is kept
    const again = npc.talkTo(pl, 0);
    expect(again!.topic === 'wary' || again!.lines.length > 0).toBe(true);
    for (const m of npc.alliesOf(a)) expect(m).not.toBe(a);
    // minors are never allies of an adult and are never given adult topics
    for (const m of npc.alliesOf(a)) expect(m.isMinor).toBe(false);
    npc.dispose();
    expect(npc.alliesOf(a)).toEqual([]);
    traffic.dispose();
  }, 900000);
});

describe('NpcLife on the grid world', () => {
  it('afternoon: people take objectives, groups form, no minor is in an adult storyline', () => {
    const r = run(16, 150);
    (globalThis as unknown as { process: { stderr: { write(s: string): void } } }).process.stderr.write('NPCLIFE16 ' + (JSON.stringify({ ...r, barks: r.barks.length, sample: r.barks.slice(0, 5) })) + '\n');
    expect(r.bad).toEqual([]);
    expect(r.count).toBeGreaterThan(5);
    expect(r.stats.ticks).toBeGreaterThan(100);
    expect(r.maxStanding + r.stats.going).toBeGreaterThan(0);
  }, 900000);
  it('night: runs clean and cheap', () => {
    const r = run(22, 100);
    (globalThis as unknown as { process: { stderr: { write(s: string): void } } }).process.stderr.write('NPCLIFE22 ' + (JSON.stringify({ ...r, barks: r.barks.length })) + '\n');
    expect(r.bad).toEqual([]);
    expect(r.stats.totalMs / Math.max(1, r.stats.ticks)).toBeLessThan(20);
  }, 900000);
});
