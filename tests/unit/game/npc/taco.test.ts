/** TACOTRUCK: hours, the parked body, the cook, buying once (docs/swarm/tasks/TACOTRUCK.md). */
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { TacoTruck, TruckModel, TRUCK, WINDOW_SPOT, TACO_PRICE, truckShut, truckLit } from '@/game/npc/tacoTruck';
import { WALLS as SHOOT_SPOTS } from '@/game/npc/friendsShoot';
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
const run = (t: TacoTruck, hour: number, pos = { x: 6, z: 108 }) => t.update(0.3, { pos, hour });

describe('taco truck', () => {
  it('is shut from 4 to 7 and lit from 6 p.m. to 4 a.m.', () => {
    expect([3.9, 4, 6.9, 7, 12].map(truckShut)).toEqual([false, true, true, false, false]);
    expect([17.9, 18, 23, 3.9, 4, 12].map(truckLit)).toEqual([false, true, true, true, false, false]);
  });
  it('is there day and night with its body and cook, dark by day, shut and nobody waiting at five', () => {
    const { h, peds, solids } = host(), scene = new THREE.Scene(), t = new TacoTruck({ host: h, scene });
    run(t, 12);
    expect(t.model).not.toBeNull();
    expect(t.model!.state).toMatchObject({ lit: false, shut: false });
    run(t, 21);
    expect(t.model!.state).toMatchObject({ lit: true, shut: false });
    expect(solids.has('taco-truck')).toBe(true);
    expect(t.cook!.dodge).not.toBeNull();            // never hurt
    expect(solids.has(t.cook!.body.id)).toBe(false);  // the van is the body he has
    run(t, 5);
    expect(t.model!.state).toMatchObject({ lit: false, shut: true });
    expect(t.queue.length).toBe(0);
    t.dispose();
    expect(peds.length).toBe(0);
    expect(solids.has('taco-truck')).toBe(false);
    expect(scene.children.length).toBe(0);
  });
  it('leaves the photo shoot\'s cart and its spot clear: nothing of the truck within a metre of the way', () => {
    const way = SHOOT_SPOTS.first.way, at = [...way, SHOOT_SPOTS.first.at, SHOOT_SPOTS.first.cross];
    for (let i = 0; i + 1 < way.length; i++) for (let u = 0; u <= 1; u += 0.05) at.push({ x: way[i].x + (way[i + 1].x - way[i].x) * u, z: way[i].z + (way[i + 1].z - way[i].z) * u });
    const clear = (p: { x: number; z: number }, x: number, z: number): number => Math.hypot(p.x - x, p.z - z);
    for (const p of at) {
      expect(clear(p, Math.min(p.x, TRUCK.x + TRUCK.halfW), Math.max(TRUCK.z - TRUCK.halfL, Math.min(TRUCK.z + TRUCK.halfL, p.z)))).toBeGreaterThan(1);
      expect(clear(p, WINDOW_SPOT.x, WINDOW_SPOT.z)).toBeGreaterThan(0.9);
    }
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
    // past four the shutter is down: nothing is sold
    run(t, 4.2);
    expect(t.prompt(WINDOW_SPOT)).toBe('');
    t.talk(WINDOW_SPOT);
    expect([cash, t.sold, lines.length]).toEqual([20, 0, 1]);
  });
  it('is one draw, small, and clear of the lanes and of Coyotto\'s front', () => {
    const m = new TruckModel();
    expect(m.group.children.length).toBe(1);
    expect(m.triangles).toBeLessThan(6000);
    expect(TRUCK.x - TRUCK.halfW).toBeGreaterThan(1.5 + 1.1);   // the lane at x 1.5
    expect(TRUCK.x + TRUCK.halfW).toBeLessThanOrEqual(6.1);     // the kerb
    expect(TRUCK.z + TRUCK.halfL).toBeLessThan(143.8);           // the awning starts here; the door is at z 147
    expect(TRUCK.z - TRUCK.halfL).toBeGreaterThan(128);          // still beside Coyotto's own wall (it starts at 132.9)
    m.dispose();
  });
});
