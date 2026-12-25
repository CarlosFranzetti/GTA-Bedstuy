/** INSIDE1: the two DeKalb shops you can walk into, and the room camera. */
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { Interiors, FADE_SECONDS, type InteriorsDeps } from '@/world/interiors/Interiors';
import { INTERIORS, INTERIOR_IDS, doorTrigger, inDoorBand, type ShopInteriorId } from '@/world/interiors/defs';
import { installShops } from '@/world/interiors/shops/install';
import { BRAVADO, SNACK, DRINK } from '@/world/interiors/shops/bravado';
import { KUSH, BAG } from '@/world/interiors/shops/kush';
import { roomCam, roomReach, newRoomLens, stepRoomCamera, WALL_GAP, type RoomCamSpec } from '@/core/RoomCamera';
import { ThirdPersonCamera } from '@/core/Camera';
import { LANDMARKS7, DEKALB_SOUTH_Z } from '@/world/landmarks/landmarks7';
import { PlayerVitals, PLAYER_HEALTH } from '@/game/combat/vitals';
import { Inventory } from '@/game/Inventory';
import { World2D } from '@/physics/World2D';
import { PROCEDURAL_RECORDS } from '@/game/records';

installShops();
installShops(); // twice is once
const SHOP_IDS: ShopInteriorId[] = ['shop:bravado', 'shop:kush'];

const mat = new THREE.MeshBasicMaterial();
const materials = { get: () => mat, awning: () => mat, sign: () => mat, carPaint: () => mat, setNight: () => undefined } as never;

function harness() {
  const scene = new THREE.Group();
  const world = new World2D();
  const inventory = new Inventory(PROCEDURAL_RECORDS, null);
  const tele: Array<[number, number, number]> = [];
  const said: string[] = []; const log: string[] = []; const eaten: number[] = [];
  const deps: InteriorsDeps = {
    scene, world, materials, inventory, getHour: () => 12,
    teleport: (x, z, h) => tele.push([x, z, h]),
    events: { emit: (t, p) => log.push(`${t}:${JSON.stringify(p)}`) },
    onMessage: (m) => said.push(m), onEat: (n) => eaten.push(n),
  };
  const it_ = new Interiors(deps);
  const run = (): void => { for (let i = 0; i < 60; i++) it_.update(FADE_SECONDS / 10); };
  const enter = (id: ShopInteriorId): void => { expect(it_.interact(doorTrigger(INTERIORS[id]))).toBe(true); run(); };
  return { it: it_, scene, world, inventory, tele, said, log, eaten, run, enter };
}

describe('shop doors', () => {
  it('are on the door list once each, on the south side of DeKalb, facing the avenue', () => {
    for (const id of SHOP_IDS) {
      expect(INTERIOR_IDS.filter((i) => i === id)).toHaveLength(1);
      const d = INTERIORS[id].door;
      expect(d.z).toBeCloseTo(DEKALB_SOUTH_Z, 5);
      expect([d.outX, d.outZ]).toEqual([0, -1]);
      expect(inDoorBand(INTERIORS[id], d.x, d.z - 1.9)).toBe(true); // where leaving puts you
    }
    // Bravado's door is the middle of its 45.6 m front; Kush's is at the Throop end of the corner building
    expect(INTERIORS['shop:bravado'].door.x).toBeCloseTo(55.8, 1);
    expect(INTERIORS['shop:kush'].door.x).toBeCloseTo(-12.925, 2);
    for (const id of ['bravado-market', 'brake-down-kush']) expect(LANDMARKS7.some((r) => r.id === id)).toBe(true);
  });

  it('prompts, goes in, and comes back out on the sidewalk facing the street', () => {
    const t = harness();
    for (const id of SHOP_IDS) {
      const at = doorTrigger(INTERIORS[id]);
      expect(t.it.prompt(at)).toBe(`F  Enter ${INTERIORS[id].name}`);
      t.enter(id);
      expect(t.it.current).toBe(id);
      expect(roomCam.current).not.toBeNull();
      const [x, z] = t.tele.at(-1)!;
      expect(Math.abs(x - INTERIORS[id].origin.x)).toBeLessThan(INTERIORS[id].w / 2);
      expect(Math.abs(z - INTERIORS[id].origin.z)).toBeLessThan(INTERIORS[id].d / 2);
      expect(t.world.overlapsSolid({ x, z }, 0.4)).toBe(false); // not spawned in a shelf
      expect(t.it.prompt({ x, z })).toBe('');                    // nothing underfoot at the spawn
      expect(t.it.exit()).toBe(true); t.run();
      const [ox, oz, h] = t.tele.at(-1)!;
      expect(ox).toBeCloseTo(INTERIORS[id].door.x, 5);
      expect(oz).toBeCloseTo(INTERIORS[id].door.z - 1.9, 5);
      expect(h).toBeCloseTo(0, 5); // facing north, into the avenue
      expect(roomCam.current).toBeNull();
    }
    expect(t.log).toContain('interior:entered:{"id":"bravado-market"}');
    expect(t.log).toContain('interior:exited:{"id":"handy-kush"}');
  });

  it('every spot can be stood on', () => {
    const t = harness();
    for (const id of SHOP_IDS) {
      t.enter(id);
      const o = INTERIORS[id].origin;
      const room = (t.it as unknown as { rooms: Map<string, { spots: Array<{ id: string; x: number; z: number; r: number; label: string }> }> }).rooms.get(id)!;
      for (const s of room.spots) {
        let ok = false;
        for (let a = 0; a < 16 && !ok; a++) for (const r of [0, s.r * 0.4, s.r * 0.8]) {
          const p = { x: o.x + s.x + Math.cos(a / 16 * 6.283) * r, z: o.z + s.z + Math.sin(a / 16 * 6.283) * r };
          if (Math.abs(p.x - o.x) < INTERIORS[id].w / 2 - 0.4 && Math.abs(p.z - o.z) < INTERIORS[id].d / 2 - 0.4 && !t.world.overlapsSolid(p, 0.36) && t.it.prompt(p) === `F  ${s.label}`) { ok = true; break; }
        }
        expect(ok, `${id} ${s.id}`).toBe(true);
      }
      t.it.exit(); t.run();
    }
  });

  it('Bravado sells food that restores health, and only when there is money for it', () => {
    const t = harness(); t.enter('shop:bravado');
    const o = BRAVADO.origin, cash = t.inventory.cash;
    t.it.interact({ x: o.x - 3.9, z: o.z + 5.0 });
    expect(t.inventory.cash).toBe(cash - SNACK.price);
    t.it.interact({ x: o.x - 1.9, z: o.z - 7.4 });
    expect(t.inventory.cash).toBe(cash - SNACK.price - DRINK.price);
    expect(t.eaten).toEqual([SNACK.health, DRINK.health]);
    t.inventory.add(-100000);
    t.it.interact({ x: o.x - 3.9, z: o.z + 5.0 });
    expect(t.eaten).toHaveLength(2);
    const v = new PlayerVitals(); v.hurt(60); v.heal(SNACK.health);
    expect(v.health).toBe(PLAYER_HEALTH - 60 + SNACK.health);
    v.heal(1000); expect(v.health).toBe(PLAYER_HEALTH);
  });

  it('the dispensary wants to see the card before it sells', () => {
    const t = harness(); t.enter('shop:kush');
    const o = KUSH.origin, cash = t.inventory.cash, counter = { x: o.x, z: o.z - KUSH.d / 2 + 2.85 };
    t.it.interact(counter);
    expect(t.inventory.cash).toBe(cash);
    expect(t.said.at(-1)).toMatch(/Card first/);
    t.it.interact({ x: o.x - 1.55, z: o.z + 3.2 });
    t.it.interact(counter);
    expect(t.inventory.cash).toBe(cash - BAG.price);
  });

  it('abandon drops the room without moving the player (a loaded save, a new game)', () => {
    const t = harness(); t.enter('shop:bravado');
    const moves = t.tele.length;
    t.it.abandon(); t.run();
    expect(t.it.state).toBe('outside');
    expect(t.tele.length).toBe(moves);
    expect(roomCam.current).toBeNull();
    // mid-fade too
    t.it.interact(doorTrigger(INTERIORS['shop:kush']));
    t.it.abandon(); t.run();
    expect(t.it.state).toBe('outside');
    expect(t.tele.length).toBe(moves);
  });

  it('adds nothing to the street: no door mesh, and the room is hidden after leaving', () => {
    const t = harness();
    const root = t.scene.getObjectByName('interiors')!;
    expect(root.getObjectByName('door-shop:bravado')).toBeUndefined();
    t.enter('shop:bravado');
    const room = root.getObjectByName('interior-bravado')!;
    expect(room.visible).toBe(true);
    t.it.exit(); t.run();
    expect(room.visible).toBe(false);
  });

  it('staffs a room over its first frames, one person each, adults only', () => {
    const t = harness(); t.enter('shop:bravado');
    for (let i = 0; i < 10; i++) t.it.update(1 / 60);
    const people = t.scene.getObjectByName('interior-bravado')!.children.filter((c) => !(c as THREE.Mesh).isMesh);
    expect(people.length).toBeGreaterThanOrEqual(3);
    for (const p of people) expect(p.position.y).toBe(0);
  });

  it('keeps each room within its budget (about 12k triangles and 40 draws, people aside)', () => {
    const t = harness();
    for (const id of SHOP_IDS) {
      t.enter(id);
      const room = t.scene.getObjectByName(`interior-${id.slice(5)}`)!;
      let tris = 0, draws = 0;
      for (const c of room.children) {
        if (!(c as THREE.Mesh).isMesh) continue;
        const g = (c as THREE.Mesh).geometry; draws++;
        tris += (g.index ? g.index.count : g.getAttribute('position').count) / 3;
      }
      console.log(id, 'static triangles', tris, 'meshes', draws);
      expect(tris).toBeLessThan(13000);
      expect(draws).toBeLessThanOrEqual(3);
      t.it.exit(); t.run();
    }
  });
});

describe('room camera', () => {
  const spec: RoomCamSpec = { minX: 0, maxX: 10, minZ: 0, maxZ: 10, ceil: 3.3, dist: 2.9, height: 2.4, look: 1.35, fov: 62, blockers: [{ x: 5, z: 7, w: 4, d: 0.9, top: 1.75 }, { x: 5, z: 2, w: 4, d: 0.6, top: 0.95 }] };
  it('stops short of walls and tall shelves, and looks over low ones', () => {
    expect(roomReach(spec, 5, 9.5, 0, 1)).toBeCloseTo(10 - WALL_GAP - 9.5, 5);
    expect(roomReach(spec, 5, 5.5, 0, 1)).toBeLessThan(1.1);   // the shelf behind
    expect(roomReach(spec, 5, 3.5, 0, -1)).toBeCloseTo(2.9, 5); // the counter is under the line of sight
  });
  it('never leaves the room or goes through the ceiling, from anywhere, facing anywhere', () => {
    const l = newRoomLens();
    for (let x = 0.4; x < 9.7; x += 0.7) for (let z = 0.4; z < 9.7; z += 0.7) for (let y = 0; y < 6.3; y += 0.5) {
      stepRoomCamera(spec, l, 1 / 60, x, z, y, y, false, true);
      expect(l.x).toBeGreaterThanOrEqual(Math.min(x, WALL_GAP) - 1e-6);
      expect(l.x).toBeLessThanOrEqual(Math.max(x, 10 - WALL_GAP) + 1e-6);
      expect(l.z).toBeGreaterThanOrEqual(Math.min(z, WALL_GAP) - 1e-6);
      expect(l.z).toBeLessThanOrEqual(Math.max(z, 10 - WALL_GAP) + 1e-6);
      expect(l.y).toBeLessThan(spec.ceil);
    }
  });
  it('is used inside only: outdoors the rig is as it was before and after a visit', () => {
    const input = { mouseDX: 0, mouseDY: 0, isDown: () => false, anyInput: () => false } as never;
    const fresh = new ThirdPersonCamera(); const used = new ThirdPersonCamera();
    for (const c of [fresh, used]) c.setStyle('classic');
    used.update(1 / 60, { x: 0, z: 0 }, 0, 'foot', input);
    roomCam.current = spec;
    used.update(1 / 60, { x: 5, z: 5 }, 1, 'foot', input);
    expect(used.camera.position.y).toBeLessThan(3.3);
    roomCam.current = null;
    used.update(1 / 60, { x: 100, z: 50 }, 0.5, 'foot', input);
    fresh.update(1 / 60, { x: 100, z: 50 }, 0.5, 'foot', input);
    expect(used.camera.position.distanceTo(fresh.camera.position)).toBeLessThan(1e-6);
    expect(used.camera.quaternion.angleTo(fresh.camera.quaternion)).toBeLessThan(1e-3);
    expect(used.camera.fov).toBe(fresh.camera.fov);
  });
});
