/** CLUBROOM: the Aftersloth room is merged meshes, stays within budget, keeps its spots, moves with the beat and holds still in a power cut. */
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { INTERIORS } from '@/world/interiors/defs';
import { buildRoom } from '@/world/interiors/rooms';
import { DECK_TOP_Y } from '@/world/interiors/clubDress';
import { DECK_TOP } from '@/game/npc/friendsInside';
import { World2D } from '@/physics/World2D';

const mat = new THREE.MeshBasicMaterial();
const materials = { get: () => mat, awning: () => mat, sign: () => mat, carPaint: () => mat, setNight: () => undefined } as never;
const beat = (i: number, dark = false) => ({ phase: (i % 30) / 30, bpm: 124, level: 0.8, index: Math.floor(i / 30), dark });

/** the room without its people */
function scenery(g: THREE.Group): THREE.Mesh[] {
  const out: THREE.Mesh[] = [];
  for (const c of g.children) if (c.name !== 'human') c.traverse((o) => { if ((o as THREE.Mesh).isMesh) out.push(o as THREE.Mesh); });
  return out;
}

describe('the club room', () => {
  const room = buildRoom('club', { world: new World2D(), materials });
  const meshes = scenery(room.group);
  const tris = meshes.reduce((n, m) => n + (m.geometry.index ? m.geometry.index.count : m.geometry.getAttribute('position').count) / 3, 0);

  it('is few meshes and under its triangle allowance, with finite numbers everywhere', () => {
    expect(meshes.length).toBeLessThanOrEqual(14);
    expect(tris).toBeLessThan(40_000);
    for (const m of meshes) for (const v of m.geometry.getAttribute('position').array) if (!Number.isFinite(v)) throw new Error(`${m.name}: ${v}`);
  });
  it('keeps the deck height the hands were fitted to, and its three spots', () => {
    expect(DECK_TOP_Y).toBe(DECK_TOP);
    expect(room.spots.map((s) => s.id)).toEqual(['exit', 'booth', 'bar']);
    expect(room.spots.find((s) => s.id === 'booth')).toMatchObject({ x: 0, z: -INTERIORS.club.d / 2 + 2.4, r: 1.7 });
  });
  it('turns the records and lights the people, and a power cut stops both without adding anything', () => {
    const disc = room.group.getObjectByName('record1')!, lights: THREE.PointLight[] = [];
    room.group.traverse((o) => { if ((o as THREE.PointLight).isPointLight) lights.push(o as THREE.PointLight); });
    expect(lights.length).toBeGreaterThanOrEqual(2); expect(lights.length).toBeLessThanOrEqual(3);
    const count = () => { let n = 0; room.group.traverse(() => n++); return n; };
    const before = count(), was = disc.rotation.y;
    for (let i = 0; i < 120; i++) room.update(i / 30, beat(i));
    expect(disc.rotation.y).not.toBe(was);
    const held = disc.rotation.y;
    for (let i = 120; i < 150; i++) room.update(i / 30, beat(i, true));
    expect(disc.rotation.y).toBe(held);
    for (const l of lights) expect(l.intensity).toBeLessThan(1);
    expect(room.group.getObjectByName('beams')!.visible).toBe(false);
    expect(count()).toBe(before);
  });
});
