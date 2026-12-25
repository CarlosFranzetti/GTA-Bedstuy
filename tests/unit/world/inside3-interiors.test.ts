/** INSIDE3: the laundromat, the takeout and the Mossbell church. */
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { Interiors, FADE_SECONDS, type InteriorsDeps } from '@/world/interiors/Interiors';
import { INTERIORS, INTERIOR_IDS, doorTrigger, inDoorBand, type ShopInteriorId } from '@/world/interiors/defs';
import { churchDoor, installShops } from '@/world/interiors/shops/install';
import { LAUNDRY, WASH } from '@/world/interiors/shops/laundry';
import { TAKEOUT, COMBO } from '@/world/interiors/shops/takeout';
import { CHURCH, REST } from '@/world/interiors/shops/church';
import { roomCam, roomReach } from '@/core/RoomCamera';
import { LANDMARKS6 } from '@/world/landmarks/landmarks6';
import { DEKALB_NORTH_Z, DEKALB_SOUTH_Z } from '@/world/landmarks/landmarks7';
import { Inventory } from '@/game/Inventory';
import { World2D } from '@/physics/World2D';
import { PROCEDURAL_RECORDS } from '@/game/records';
import type { Room } from '@/world/interiors/rooms';

installShops();
installShops();
const IDS: ShopInteriorId[] = ['shop:laundry', 'shop:takeout', 'shop:church'];

const mat = new THREE.MeshBasicMaterial();
const materials = { get: () => mat, awning: () => mat, sign: () => mat, carPaint: () => mat, setNight: () => undefined } as never;

function harness(cash = 200, laundered = true) {
  const scene = new THREE.Group(), world = new World2D(), inventory = new Inventory(PROCEDURAL_RECORDS, null);
  inventory.spend(inventory.cash); inventory.add(cash);
  const tele: Array<[number, number, number]> = [], said: string[] = [], eaten: number[] = [], waited: number[] = [];
  let washes = 0;
  const deps: InteriorsDeps = {
    scene, world, materials, inventory, getHour: () => 12,
    teleport: (x, z, h) => tele.push([x, z, h]),
    events: { emit: () => undefined },
    onMessage: (m) => said.push(m), onEat: (n) => eaten.push(n), onWait: (h) => waited.push(h),
    onLaunder: () => { washes++; return laundered; },
  };
  const it_ = new Interiors(deps);
  const run = (): void => { for (let i = 0; i < 60; i++) it_.update(FADE_SECONDS / 10); };
  const enter = (id: ShopInteriorId): void => { expect(it_.interact(doorTrigger(INTERIORS[id]))).toBe(true); run(); };
  const rooms = (): Map<string, Room> => (it_ as unknown as { rooms: Map<string, Room> }).rooms;
  /** stand on a spot of the current room and press F */
  const use = (spot: string): void => {
    const r = rooms().get(it_.current!)!, o = INTERIORS[it_.current!].origin, s = r.spots.find((q) => q.id === spot)!;
    expect(world.overlapsSolid({ x: o.x + s.x, z: o.z + s.z }, 0.25), `${spot} stands in something`).toBe(false);
    expect(it_.interact({ x: o.x + s.x, z: o.z + s.z })).toBe(true); run();
  };
  return { it: it_, scene, world, inventory, tele, said, eaten, waited, enter, run, use, rooms, washes: () => washes };
}

/** can the player walk from the spawn to every spot? A flood over a 0.2 m grid with the player's size. */
function reachable(world: World2D, o: { x: number; z: number }, w: number, d: number, from: { x: number; z: number }): (x: number, z: number) => boolean {
  const step = 0.2, key = (i: number, j: number): string => `${i},${j}`;
  const seen = new Set<string>(), q: Array<[number, number]> = [[Math.round(from.x / step), Math.round(from.z / step)]];
  while (q.length) {
    const [i, j] = q.pop()!;
    if (seen.has(key(i, j)) || Math.abs(i * step) > w / 2 || Math.abs(j * step) > d / 2 || world.overlapsSolid({ x: o.x + i * step, z: o.z + j * step }, 0.3)) continue;
    seen.add(key(i, j));
    q.push([i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]);
  }
  return (x, z) => { for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) if (seen.has(key(Math.round(x / step) + a, Math.round(z / step) + b))) return true; return false; };
}

describe('the three doors', () => {
  it('are on the door list once each and lead back to the right pavement', () => {
    for (const id of IDS) expect(INTERIOR_IDS.filter((i) => i === id)).toHaveLength(1);
    expect(INTERIORS['shop:laundry'].door.z).toBeCloseTo(DEKALB_NORTH_Z, 5);
    expect(INTERIORS['shop:laundry'].door.outZ).toBe(1);
    expect(INTERIORS['shop:takeout'].door.z).toBeCloseTo(DEKALB_SOUTH_Z, 5);
    for (const id of IDS) expect(inDoorBand(INTERIORS[id], INTERIORS[id].door.x + INTERIORS[id].door.outX * 1.9, INTERIORS[id].door.z + INTERIORS[id].door.outZ * 1.9)).toBe(true);
  });
  it('the church door is on the wing wall of the built church, facing Throop, west of it', () => {
    const d = churchDoor(), s = LANDMARKS6.find((r) => r.id === 'mossbell-church')!.site;
    expect([d.outX, d.outZ]).toEqual([-1, 0]);
    expect(d.x).toBeCloseTo(s.ax + 7.6, 5);
    expect(d.z).toBeCloseTo(s.az - 6.2, 5);
  });
});

describe('the rooms', () => {
  it('every spot can be walked to from the door, and nothing stands on the spawn', () => {
    const t = harness();
    for (const [id, dim] of [['shop:laundry', LAUNDRY], ['shop:takeout', TAKEOUT], ['shop:church', CHURCH]] as const) {
      t.enter(id);
      const r = t.rooms().get(id)!;
      expect(t.world.overlapsSolid({ x: dim.origin.x + r.spawn.x, z: dim.origin.z + r.spawn.z }, 0.4)).toBe(false);
      const can = reachable(t.world, dim.origin, dim.w, dim.d, r.spawn);
      for (const s of r.spots) expect(can(s.x, s.z), `${id} ${s.id}`).toBe(true);
      // the camera has room behind the player as he walks in
      expect(roomReach(roomCam.current!, dim.origin.x + r.spawn.x, dim.origin.z + r.spawn.z, 0, 1)).toBeGreaterThan(1.5);
      expect(t.it.exit()).toBe(true); t.run();
    }
  });
  it('the takeout lens never goes behind the counter', () => {
    const t = harness();
    t.enter('shop:takeout');
    const o = TAKEOUT.origin, z = o.z + 0.3; // at the window, facing the door
    expect(roomReach(roomCam.current!, o.x, z, 0, -1)).toBeLessThan(0.45);
  });
  it('are cheap: a few draws and about twelve thousand triangles, people aside', () => {
    const t = harness();
    for (const id of IDS) {
      t.enter(id);
      const r = t.rooms().get(id)!;
      let tris = 0, draws = 0;
      for (const c of r.group.children) {
        const m = c as THREE.Mesh;
        if (!m.isMesh) continue;
        const n = (m as THREE.InstancedMesh).isInstancedMesh ? (m as THREE.InstancedMesh).count : 1;
        tris += (m.geometry.getAttribute('position').count / 3) * n; draws++;
      }
      expect(draws).toBeLessThanOrEqual(4);
      expect(tris).toBeGreaterThan(2000);
      expect(tris).toBeLessThan(14000);
      console.log(id, Math.round(tris), 'tris', draws, 'draws');
      t.it.exit(); t.run();
    }
  });
});

describe('what you can do', () => {
  it('washing costs money and an hour, and asks the host about the wanted level', () => {
    const t = harness();
    t.enter('shop:laundry'); t.use('wash');
    expect(t.inventory.cash).toBe(200 - WASH.price);
    expect(t.waited).toEqual([WASH.hours]);
    expect(t.washes()).toBe(1);
    expect(t.it.current).toBe('shop:laundry'); // still inside after the dark
    expect(t.said.join()).toContain('mountain');
  });
  it('washing without money does nothing', () => {
    const t = harness(3);
    t.enter('shop:laundry'); t.use('wash');
    expect(t.inventory.cash).toBe(3); expect(t.waited).toEqual([]); expect(t.washes()).toBe(0);
  });
  it('the takeout takes the money, feeds you after a short wait', () => {
    const t = harness();
    t.enter('shop:takeout'); t.use('order');
    expect(t.inventory.cash).toBe(200 - COMBO.price);
    expect(t.eaten).toEqual([COMBO.health]); expect(t.waited).toEqual([COMBO.hours]);
  });
  it('a pew rests you, the food drive signs you up once', () => {
    const t = harness();
    t.enter('shop:church'); t.use('rest');
    expect(t.eaten).toEqual([REST.health]); expect(t.waited).toEqual([REST.hours]);
    t.use('drive'); expect(t.inventory.cash).toBe(200);
    t.use('drive'); expect(t.inventory.cash).toBe(195);
    t.use('choir'); expect(t.said.at(-1)).toMatch(/Amazing Grace/i);
  });
});
