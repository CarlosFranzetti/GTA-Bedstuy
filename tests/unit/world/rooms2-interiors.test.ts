/** ROOMS2: THE WAX MUSEUM and the home room built with the shop kit, their cameras, and the people who sit. */
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { INTERIORS } from '@/world/interiors/defs';
import { buildRoom, type Room, type RoomDeps } from '@/world/interiors/rooms';
import { skyAt } from '@/world/interiors/shops/home';
import { newRoomLens, stepRoomCamera, offsetRoomCam, WALL_GAP } from '@/core/RoomCamera';
import { World2D } from '@/physics/World2D';

const mat = new THREE.MeshBasicMaterial();
const materials = { get: () => mat, awning: () => mat, sign: () => mat, carPaint: () => mat, setNight: () => undefined } as never;

function build(id: 'deli' | 'home', hour = 14): { room: Room; world: World2D; deps: RoomDeps } {
  const world = new World2D();
  const deps: RoomDeps = { world, materials, getHour: () => hour };
  const room = buildRoom(id, deps);
  for (let i = 0; i < 8; i++) room.update(i * 0.1, { phase: 0, bpm: 124, level: 0, index: 0 });
  return { room, world, deps };
}

/** can a person of radius 0.3 walk from the door to within the spot's reach? (grid flood over the room's own colliders) */
function reaches(world: World2D, id: 'deli' | 'home', from: { x: number; z: number }, to: { x: number; z: number; r: number }): boolean {
  const o = INTERIORS[id].origin, seen = new Set<string>(), q: Array<[number, number]> = [[from.x, from.z]];
  while (q.length && seen.size < 8000) {
    const [x, z] = q.shift()!;
    const key = `${Math.round(x * 5)},${Math.round(z * 5)}`;
    if (seen.has(key) || Math.abs(x) > INTERIORS[id].w / 2 || Math.abs(z) > INTERIORS[id].d / 2 || world.overlapsSolid({ x: o.x + x, z: o.z + z }, 0.3)) continue;
    seen.add(key);
    if (Math.hypot(x - to.x, z - to.z) <= to.r - 0.1) return true;
    q.push([x + 0.2, z], [x - 0.2, z], [x, z + 0.2], [x, z - 0.2]);
  }
  return false;
}

const tris = (g: THREE.Object3D): { tris: number; meshes: number } => {
  let t = 0, n = 0;
  g.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh || (m as THREE.SkinnedMesh).isSkinnedMesh) return;
    for (let p: THREE.Object3D | null = m.parent; p && p !== g; p = p.parent) if (p.getObjectByName('pedLod') === p) return;
    if (['solid', 'art', 'glass', 'window-view'].includes(m.name)) { t += m.geometry.getAttribute('position').count / 3; n++; }
  });
  return { tris: t, meshes: n };
};

describe('ROOMS2 rooms', () => {
  it('keep every spot id, kind, place and reach', () => {
    expect(build('deli').room.spots.map((s) => [s.id, s.kind, +s.x.toFixed(2), +s.z.toFixed(2), s.r])).toEqual([
      ['exit', 'exit', 0, 3.3, 1.3], ['bins', 'shop', -1.8, -1.4, 4.2], ['counter', 'shop', 1.2, 0.4, 1.5], ['owner', 'talk', 3.4, 0.5, 1.3], ['listen', 'listen', 3.2, 1.8, 1.4]]);
    expect(build('home').room.spots.map((s) => [s.id, s.kind, +s.x.toFixed(2), +s.z.toFixed(2), s.r])).toEqual([
      ['exit', 'exit', 0, 2.8, 1.3], ['decks', 'dj', 2.6, -1.85, 1.6], ['couch', 'couch', 1.9, 0.6, 1.5], ['window', 'window', -2.8, -0.5, 1.5]]);
  });

  it('every spot can be walked to from the door', () => {
    for (const id of ['deli', 'home'] as const) {
      const { room, world } = build(id);
      for (const s of room.spots) expect(reaches(world, id, room.spawn, s), `${id} ${s.id}`).toBe(true);
    }
  });

  it('are a few merged meshes within the triangle budget, with a camera that stays inside the walls', () => {
    for (const id of ['deli', 'home'] as const) {
      const { room } = build(id);
      const c = tris(room.group);
      expect(c.meshes).toBeGreaterThanOrEqual(3);
      expect(c.meshes).toBeLessThanOrEqual(4);
      expect(c.tris).toBeGreaterThan(2000);
      expect(c.tris).toBeLessThan(40_000); // WAXSHOP: the record shop is a fuller room (was 12000; the room's low budget is 45k)
      const def = INTERIORS[id], cam = offsetRoomCam(room.camera!, def.origin.x, def.origin.z);
      const lens = newRoomLens();
      for (let i = 0; i < 16; i++) {
        const yaw = (i / 16) * Math.PI * 2;
        stepRoomCamera(cam, lens, 1 / 30, def.origin.x + room.spawn.x, def.origin.z + room.spawn.z, yaw, yaw, false, true);
        expect(lens.x).toBeGreaterThanOrEqual(cam.minX + WALL_GAP - 1e-6); expect(lens.x).toBeLessThanOrEqual(cam.maxX - WALL_GAP + 1e-6);
        expect(lens.z).toBeGreaterThanOrEqual(cam.minZ + WALL_GAP - 1e-6); expect(lens.z).toBeLessThanOrEqual(cam.maxZ - WALL_GAP + 1e-6);
        expect(lens.y).toBeLessThan(def.h);
      }
    }
  });

  it('the home window and its light follow the hour', () => {
    expect(skyAt(12).night).toBe(0);
    expect(skyAt(23).night).toBe(1);
    expect(skyAt(2).night).toBe(1);
    expect(skyAt(19.5).night).toBeGreaterThan(0.3);
    expect(skyAt(23).room.r).toBeLessThan(skyAt(12).room.r);
    expect(skyAt(23).low.getHex()).toBe(skyAt(24 + 23).low.getHex());
  });
});
