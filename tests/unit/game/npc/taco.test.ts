/** TACOTRUCK: hours, the parked body, the cook, buying once (docs/swarm/tasks/TACOTRUCK.md). */
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { TacoTruck, TruckModel, TRUCK, WINDOW_SPOT, TACO_PRICE, truckOut } from '@/game/npc/tacoTruck';
import type { CameoHost } from '@/game/npc/mcbibbims';
import type { Body2D } from '@/world/types';

function host() {
  const peds: any[] = [], solids = new Map<string, Body2D>();
  const h: CameoHost = {
    add: (at) => { const p = { body: { id: `p${peds.length}`, pos: { ...at } }, holdAt: () => {}, dodge: null, regular: false, isFree: true }; peds.push(p); solids.set(p.body.id, p.body as never); return p as never; },
    remove: (p) => { peds.splice(peds.indexOf(p), 1); },
    peds: () => peds, solidAt: () => false, seen: () => false,
    solid: (b, on) => { if (on) solids.set(b.id, b); else solids.delete(b.id); },
  };
  return { h, peds, solids };
}
const run = (t: TacoTruck, hour: number, pos = { x: 6, z: 168 }) => t.update(0.3, { pos, hour });

describe('taco truck', () => {
  it('is out from 6 p.m. to 4 a.m.', () => {
    expect([17.9, 18, 23, 0, 3.9, 4, 12].map(truckOut)).toEqual([false, true, true, true, true, false, false]);
  });
  it('arrives at night with its body and cook, and leaves nothing by day', () => {
    const { h, peds, solids } = host(), scene = new THREE.Scene(), t = new TacoTruck({ host: h, scene });
    run(t, 12);
    expect(t.model).toBeNull();
    run(t, 21);
    expect(t.model).not.toBeNull();
    expect(solids.has('taco-truck')).toBe(true);
    expect(t.cook!.dodge).not.toBeNull();            // never hurt
    expect(solids.has(t.cook!.body.id)).toBe(false);  // the van is the body he has
    expect(t.queue.length).toBeGreaterThanOrEqual(2);
    run(t, 10);
    expect(t.model).toBeNull();
    expect(peds.length).toBe(0);
    expect(solids.has('taco-truck')).toBe(false);
    expect(scene.children.length).toBe(0);
  });
  it('sells a taco at the window for the price, and says when the money is short', () => {
    const { h } = host(), t = new TacoTruck({ host: h });
    let cash = TACO_PRICE, healed = 0; const lines: string[] = [];
    t.wallet = { spend: (n) => (cash >= n ? (cash -= n, true) : false) };
    t.onEat = (n) => { healed += n; }; t.onSay = (_, l) => lines.push(l);
    run(t, 22);
    expect(t.talk({ x: 0, z: 0 })).toBe(false);
    expect(t.talk(WINDOW_SPOT)).toBe(true);
    expect([cash, healed > 0, lines.length]).toEqual([0, true, 1]);
    for (let i = 0; i < 6; i++) run(t, 22);
    expect(t.talk(WINDOW_SPOT)).toBe(true);
    expect([cash, t.sold, lines.length]).toEqual([0, 1, 2]);
  });
  it('offers the taco at the window only while it is open for business', () => {
    const { h } = host(), t = new TacoTruck({ host: h });
    let cash = 20; const lines: string[] = [];
    t.wallet = { spend: (n) => (cash >= n ? (cash -= n, true) : false) };
    t.onSay = (_, l) => lines.push(l);
    expect(t.prompt(WINDOW_SPOT)).toBe('');
    run(t, 22);
    expect(t.prompt(WINDOW_SPOT)).toBe('F  Taco $' + TACO_PRICE);
    expect(t.prompt({ x: 0, z: 0 })).toBe('');
    // four in the morning with the player still looking: the truck waits to leave, but sells nothing
    h.seen = () => true;
    run(t, 4.2);
    expect(t.model).not.toBeNull();
    expect(t.prompt(WINDOW_SPOT)).toBe('');
    t.talk(WINDOW_SPOT);
    expect([cash, t.sold, lines.length]).toEqual([20, 0, 1]);
  });
  it('is four draws, small, and clear of the lanes and the crosswalk', () => {
    const m = new TruckModel();
    expect(m.group.children.length).toBe(4);
    expect(m.triangles).toBeLessThan(6000);
    expect(TRUCK.x - TRUCK.halfW).toBeGreaterThan(1.5 + 1.1);   // the lane at x 1.5
    expect(TRUCK.x + TRUCK.halfW).toBeLessThanOrEqual(6.1);     // the kerb
    expect(TRUCK.z - TRUCK.halfL).toBeGreaterThan(179.5);       // the crosswalk ends at 179.1
    expect(TRUCK.z - TRUCK.halfL - 183.6).toBeGreaterThan(4.5);  // the hydrant at z 183.6
    m.dispose();
  });
});
