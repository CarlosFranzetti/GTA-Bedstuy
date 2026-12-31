/** SIDEJOBS in a small world: a shift from the key to the pay, what is saved, and a red light seen. */
import { describe, expect, it } from 'vitest';
import { EventBus } from '@/core/Events';
import { Inventory } from '@/game/Inventory';
import { PlayerVitals, PLAYER_HEALTH, playerPerks } from '@/game/combat/vitals';
import { SideJobs, PERK_FLAG, type SideMissions } from '@/game/sidejobs/system';
import { RedRunner } from '@/game/sidejobs/world';
import type { CameoHost } from '@/game/npc/mcbibbims';
import type { Graph } from '@/world/types';

const graph = { nodes: {} as Graph['nodes'], adjacency: {}, edges: [] } as unknown as Graph;
for (let i = -8; i <= 8; i++) graph.nodes[`n${i}`] = { id: `n${i}`, pos: { x: 0, z: i * 50 } } as Graph['nodes'][string];

const store = () => { const m = new Map<string, string>(); return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => { m.set(k, v); }, removeItem: (k: string) => { m.delete(k); } }; };

function setup(type: 'ambulance' | 'cab') {
  const peds: any[] = [], said: string[] = [], events = new EventBus();
  const car = { driver: 'player', speed: 0, spec: { type }, body: { id: 'c', pos: { x: 0, z: 0 }, vel: { x: 0, z: 0 }, heading: Math.PI }, doorPos: () => ({ x: car.body.pos.x + 1, z: car.body.pos.z }) };
  const host = {
    peds: () => peds, cars: () => [car], solidAt: () => false,
    add: (at: { x: number; z: number }) => { const p = { isMinor: false, regular: false, dodge: null, lying: false, body: { pos: { ...at } }, lie(on: boolean) { this.lying = on; }, holdAt() {}, releaseHold() {}, react() {}, script: null }; peds.push(p); return p; },
    remove: (p: unknown) => { peds.splice(peds.indexOf(p), 1); },
  } as unknown as CameoHost;
  let markers: readonly { x: number; z: number }[] = [];
  const missions: SideMissions = { isActive: false, say: (who, text) => said.push(`${who}: ${text}`), setSideMarkers: (m) => { markers = m; }, announce: (t) => said.push(t) };
  const saved = store(), bag = new Inventory([], saved);
  const jobs = new SideJobs({ host, events, graph, streetAt: () => 'Throop Ave', doc: null, win: null,
    places: () => [{ name: 'Coyotto', x: 0, z: 300 }, { name: 'Lost Quarter', x: 0, z: -300 }, { name: 'DeKale', x: 0, z: 200 }],
    clinics: () => [{ name: 'the volunteer station', x: 0, z: 100 }] });
  jobs.connect(missions, bag);
  const s = { pos: car.body.pos, inVehicle: true, blocked: false };
  const step = (secs: number) => { for (let t = 0; t < secs; t += 0.5) jobs.update(0.5, s); };
  const driveTo = () => { const m = markers[0]; car.body.pos.x = m.x; car.body.pos.z = m.z; car.speed = 0; };
  return { jobs, car, peds, said, events, bag, saved, s, step, driveTo, markers: () => markers };
}

describe('the ambulance job in the world', () => {
  it('takes a call, picks up an unhurtable patient, delivers, pays and saves, and the fifth level gives the perk for good', () => {
    const w = setup('ambulance');
    const cash = w.bag.cash;
    w.step(1);
    expect(w.jobs.active).toBe(false);
    w.jobs.press(); w.step(0.5);
    expect(w.jobs.medic.level).toBe(1);
    expect(w.peds.length).toBe(1);
    expect([w.peds[0].lying, w.peds[0].regular, typeof w.peds[0].dodge]).toEqual([true, true, 'function']);
    expect(w.said.join(' ')).toContain('Throop Ave');
    for (let level = 1; level <= 5; level++) {
      expect(w.jobs.medic.level).toBe(level);
      for (let i = 0; i < level; i++) { w.driveTo(); w.step(5); }
      expect(w.jobs.medic.state).toBe('hospital');
      w.driveTo(); w.step(0.5);
    }
    expect(w.bag.cash).toBeGreaterThan(cash + 1000);
    expect(w.bag.hasFlag(PERK_FLAG)).toBe(true);
    w.step(0.5);
    expect(playerPerks.health).toBe(20);
    // loaded again from the same storage: totals and perk are still there
    const again = new Inventory([], w.saved);
    expect([again.itemCount('sj.medic.best'), again.itemCount('sj.medic.saved'), again.hasFlag(PERK_FLAG)]).toEqual([5, 15, true]);
    const v = new PlayerVitals();
    v.reset();
    expect(v.health).toBe(PLAYER_HEALTH + 20);
    w.bag.reset();                     // a new game takes it all away
    w.step(0.5);
    expect(playerPerks.health).toBe(0);
    w.jobs.press(); w.step(0.5);       // the key ends the shift
    expect(w.jobs.active).toBe(false);
    expect([w.peds.length, w.markers().length]).toEqual([0, 0]);
    w.jobs.dispose();
  });

  it('a crash hurts the patient aboard', () => {
    const w = setup('ambulance');
    w.jobs.press(); w.step(0.5); w.driveTo(); w.step(5);
    w.events.emit('impact', { a: 'c', b: 'wall', strength: 20, pos: { x: 0, z: 0 } });
    expect(w.jobs.medic.health).toBeLessThan(80);
    w.jobs.dispose();
  });
});

describe('the taxi job in the world', () => {
  it('finds a fare, names a place, pays on arrival and counts it', () => {
    const w = setup('cab');
    const cash = w.bag.cash;
    w.jobs.press(); w.step(1.5);
    expect(w.jobs.taxi.state).toBe('hail');
    w.driveTo(); w.step(2.5);
    expect(w.jobs.taxi.state).toBe('riding');
    expect(w.said.join(' ')).toMatch(/Coyotto|Lost Quarter|DeKale/);
    w.driveTo(); w.step(0.5);
    expect(w.bag.cash).toBeGreaterThan(cash);
    expect(w.jobs.statRows().find((r) => r[0] === 'Taxi fares')![1]).toBe('1');
    w.s.inVehicle = false; w.step(20);
    expect(w.jobs.active).toBe(false);
    w.jobs.dispose();
  });
});

describe('a red light', () => {
  const g = { nodes: { a: { id: 'a', pos: { x: -6, z: 0 } }, b: { id: 'b', pos: { x: 6, z: 0 } } }, adjacency: {}, edges: [] } as unknown as Graph;
  const crossings = new Map([['a>b', { intersectionId: 'i', crossedStreetId: 's' }], ['b>a', { intersectionId: 'i', crossedStreetId: 's' }]]);
  const lights = (phase: string) => ({ hasSignal: () => true, phaseFor: () => phase });
  it('counts once, only on red, only along the road it guards', () => {
    const r = new RedRunner(g, crossings, lights('red'));
    expect(r.update(0.1, { x: 0, z: 0 }, { x: 10, z: 0 })).toBe(false);   // across it
    expect(r.update(0.1, { x: 0, z: 0 }, { x: 0, z: 10 })).toBe(true);
    expect(r.update(0.1, { x: 0, z: 1 }, { x: 0, z: 10 })).toBe(false);
    expect(new RedRunner(g, crossings, lights('green')).update(0.1, { x: 0, z: 0 }, { x: 0, z: 10 })).toBe(false);
  });
});
