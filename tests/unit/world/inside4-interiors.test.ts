/** INSIDE4: DeKale Market and Petiski Brasiski, and the player on a seat. */
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { Interiors, FADE_SECONDS, type InteriorsDeps } from '@/world/interiors/Interiors';
import { INTERIORS, INTERIOR_IDS, doorTrigger, inDoorBand, type InteriorId, type ShopInteriorId } from '@/world/interiors/defs';
import { installShops } from '@/world/interiors/shops/install';
import { installArms } from '@/world/interiors/arms/install';
import { BOOCH, CHEESE, DEKALE, JUICE } from '@/world/interiors/shops/dekale';
import { COXINHA, PAO, PETISKI, SODA } from '@/world/interiors/shops/petiski';
import { roomCam, roomReach } from '@/core/RoomCamera';
import { playerSeat } from '@/core/PlayerSeat';
import { DEKALB_NORTH_Z } from '@/world/landmarks/landmarks7';
import { Player } from '@/entities/Player';
import { EventBus } from '@/core/Events';
import { Inventory } from '@/game/Inventory';
import { World2D } from '@/physics/World2D';
import { PROCEDURAL_RECORDS } from '@/game/records';
import type { Room } from '@/world/interiors/rooms';
import type { IMaterialLibrary } from '@/world/types';

installShops();
installArms();
const IDS: ShopInteriorId[] = ['shop:dekale', 'shop:petiski'];

const mat = new THREE.MeshBasicMaterial();
const materials = { get: () => mat, awning: () => mat, sign: () => mat, carPaint: () => mat, setNight: () => undefined } as unknown as IMaterialLibrary;

function harness(cash = 200) {
  const scene = new THREE.Group(), world = new World2D(), inventory = new Inventory(PROCEDURAL_RECORDS, null);
  inventory.spend(inventory.cash); inventory.add(cash);
  const said: string[] = [], eaten: number[] = [], waited: number[] = [], tele: Array<[number, number, number]> = [];
  const deps: InteriorsDeps = {
    scene, world, materials, inventory, getHour: () => 12,
    teleport: (x, z, h) => tele.push([x, z, h]),
    events: { emit: () => undefined },
    onMessage: (m) => said.push(m), onEat: (n) => eaten.push(n), onWait: (h) => waited.push(h),
  };
  const it_ = new Interiors(deps);
  const run = (): void => { for (let i = 0; i < 60; i++) it_.update(FADE_SECONDS / 10); };
  const enter = (id: InteriorId): void => { expect(it_.interact(doorTrigger(INTERIORS[id]))).toBe(true); run(); };
  const rooms = (): Map<string, Room> => (it_ as unknown as { rooms: Map<string, Room> }).rooms;
  const at = (spot: string): { x: number; z: number } => {
    const o = INTERIORS[it_.current!].origin, s = rooms().get(it_.current!)!.spots.find((q) => q.id === spot)!;
    return { x: o.x + s.x, z: o.z + s.z };
  };
  const use = (spot: string): void => {
    const p = at(spot);
    expect(world.overlapsSolid(p, 0.25), `${spot} stands in something`).toBe(false);
    expect(it_.interact(p)).toBe(true); run();
  };
  return { it: it_, world, inventory, said, eaten, waited, tele, enter, run, use, at, rooms };
}

/** can the player walk from the spawn to every spot? A flood over a 0.1 m grid with the player's size. */
function reachable(world: World2D, o: { x: number; z: number }, w: number, d: number, from: { x: number; z: number }): (x: number, z: number) => boolean {
  const step = 0.1, key = (i: number, j: number): string => `${i},${j}`;
  const seen = new Set<string>(), q: Array<[number, number]> = [[Math.round(from.x / step), Math.round(from.z / step)]];
  while (q.length) {
    const [i, j] = q.pop()!;
    if (seen.has(key(i, j)) || Math.abs(i * step) > w / 2 || Math.abs(j * step) > d / 2 || world.overlapsSolid({ x: o.x + i * step, z: o.z + j * step }, 0.36)) continue;
    seen.add(key(i, j));
    q.push([i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]);
  }
  return (x, z) => { for (let a = -3; a <= 3; a++) for (let b = -3; b <= 3; b++) if (seen.has(key(Math.round(x / step) + a, Math.round(z / step) + b))) return true; return false; };
}

describe('the two doors', () => {
  it('are on the door list once, on the north side of DeKalb, facing the street', () => {
    for (const id of IDS) {
      const d = INTERIORS[id].door;
      expect(INTERIOR_IDS.filter((i) => i === id)).toHaveLength(1);
      expect(d.z).toBeCloseTo(DEKALB_NORTH_Z, 5);
      expect(d.outZ).toBe(1);
      expect(inDoorBand(INTERIORS[id], d.x, d.z + 1.9)).toBe(true);
    }
  });
});

describe('the rooms', () => {
  it('every spot can be walked to from the door, and the lens has room as he walks in', () => {
    const t = harness();
    for (const [id, dim] of [['shop:dekale', DEKALE], ['shop:petiski', PETISKI]] as const) {
      t.enter(id);
      const r = t.rooms().get(id)!;
      expect(t.world.overlapsSolid({ x: dim.origin.x + r.spawn.x, z: dim.origin.z + r.spawn.z }, 0.4)).toBe(false);
      const can = reachable(t.world, dim.origin, dim.w, dim.d, r.spawn);
      for (const s of r.spots) expect(can(s.x, s.z), `${id} ${s.id}`).toBe(true);
      expect(roomReach(roomCam.current!, dim.origin.x + r.spawn.x, dim.origin.z + r.spawn.z, 0, 1)).toBeGreaterThan(1.3);
      expect(t.it.exit()).toBe(true); t.run();
    }
  });
  it('are cheap: a few draws and under twelve thousand triangles, people aside', () => {
    const t = harness();
    for (const id of IDS) {
      t.enter(id);
      let tris = 0, draws = 0;
      for (const c of t.rooms().get(id)!.group.children) {
        const m = c as THREE.Mesh;
        if (!m.isMesh) continue;
        tris += (m.geometry.index?.count ?? m.geometry.getAttribute('position').count) / 3; draws++;
      }
      console.log(id, Math.round(tris), 'tris', draws, 'draws');
      expect(draws).toBeLessThanOrEqual(4);
      expect(tris).toBeGreaterThan(2000);
      expect(tris).toBeLessThan(12000);
      t.it.exit(); t.run();
    }
  });
  it('food costs money and feeds; without money nothing is eaten', () => {
    const t = harness();
    t.enter('shop:dekale');
    t.use('juice'); t.use('cheese'); t.use('booch');
    expect(t.eaten).toEqual([JUICE.health, CHEESE.health, BOOCH.health]);
    expect(t.inventory.cash).toBe(200 - JUICE.price - CHEESE.price - BOOCH.price);
    t.it.exit(); t.run();
    t.enter('shop:petiski');
    const before = t.inventory.cash;
    t.use('pao'); t.use('coxinha'); t.use('guarana');
    expect(t.inventory.cash).toBe(before - PAO.price - COXINHA.price - SODA.price);
    const poor = harness(1);
    poor.enter('shop:petiski'); poor.use('coxinha');
    expect(poor.eaten).toEqual([]);
  });
  it('the people have more than one thing to say', () => {
    const t = harness();
    for (const [id, spots] of [['shop:dekale', ['cashier', 'monger', 'shopper']], ['shop:petiski', ['cida', 'nando', 'bia']]] as const) {
      t.enter(id);
      for (const s of spots) { t.use(s); const a = t.said.at(-1); t.use(s); expect(t.said.at(-1), s).not.toBe(a); }
      t.it.exit(); t.run();
    }
  });
});

describe('the player sits', () => {
  const stepper = (t: ReturnType<typeof harness>, spot: string) => {
    const p = t.at(spot);
    const player = new Player('player', p, materials, new EventBus());
    const model = (player as unknown as { model: { group: THREE.Group; knees: THREE.Object3D[] } }).model;
    const step = (keys: string[] = []): void => {
      const input = {
        axis: (neg: string[], pos: string[]) => (pos.some((c) => keys.includes(c)) ? 1 : 0) - (neg.some((c) => keys.includes(c)) ? 1 : 0),
        isDown: (c: string) => keys.includes(c), consume: () => false, caps: false,
      } as never;
      player.control(input, 0); player.update(1 / 60);
    };
    return { p, player, model, step };
  };

  it('on the couch at home: the figure moves to the seat, the body stays; a move key gets him up', () => {
    const t = harness();
    t.enter('home');
    const { p, player, model, step } = stepper(t, 'couch');
    step();
    expect(t.it.interact(p)).toBe(true);
    expect(playerSeat.current).not.toBeNull();
    for (let i = 0; i < 10; i++) step();
    expect(player.body.pos.x).toBeCloseTo(p.x, 6); expect(player.body.pos.z).toBeCloseTo(p.z, 6);
    const world = model.group.getWorldPosition(new THREE.Vector3());
    player.object3D.updateMatrixWorld(true); model.group.getWorldPosition(world);
    expect(world.x).toBeCloseTo(playerSeat.current!.x, 3); expect(world.z).toBeCloseTo(playerSeat.current!.z, 3);
    expect(model.knees[0].rotation.x).toBeLessThan(-0.8);
    expect(t.it.prompt(p)).toBe('F  Stand up');
    step(['KeyW']);
    expect(playerSeat.current).toBeNull();
    expect(model.group.position.length()).toBe(0);
    for (let i = 0; i < 30; i++) step(['KeyW']);
    expect(Math.abs(model.knees[0].rotation.x)).toBeLessThan(1.6);
    expect(Math.hypot(player.body.vel.x, player.body.vel.z)).toBeGreaterThan(1);
  });
  it('F gets him up without using the spot again, and leaving or being moved ends it', () => {
    const t = harness();
    t.enter('home');
    const p = t.at('couch');
    t.it.interact(p); const n = t.said.length;
    expect(t.it.interact(p)).toBe(true);
    expect(playerSeat.current).toBeNull(); expect(t.said.length).toBe(n);
    t.it.interact(p); t.it.abandon();
    expect(playerSeat.current).toBeNull();
    t.enter('home'); t.it.interact(t.at('couch')); t.it.exit();
    expect(playerSeat.current).toBeNull();
    t.run();
  });
  it('the roof chair: an hour passes and he is in it', () => {
    const t = harness();
    t.enter('arms:lobby');
    (t.it as unknown as { begin(id: InteriorId): void }).begin('arms:roof'); t.run();
    const { p, player, step } = stepper(t, 'sit');
    expect(t.it.interact(p)).toBe(true);
    expect(playerSeat.current).toBeNull(); // not before the dark
    t.run();
    expect(t.waited).toEqual([1]);
    expect(playerSeat.current).not.toBeNull();
    step();
    expect(player.body.heading).toBeCloseTo(Math.PI, 5);
    // somebody else puts him elsewhere (a reset, a loaded save)
    player.body.pos.x += 30; step();
    expect(playerSeat.current).toBeNull();
    t.it.abandon();
  });
});
