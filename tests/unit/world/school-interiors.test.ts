/** SCHOOL: Sparrowhawk Elementary's lobby and gym. */
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { Interiors, FADE_SECONDS, type InteriorsDeps } from '@/world/interiors/Interiors';
import { INTERIORS, INTERIOR_IDS, doorTrigger, inDoorBand, type InteriorId, type SchoolInteriorId } from '@/world/interiors/defs';
import { installSchool, schoolDoor } from '@/world/interiors/school/install';
import { BROWNIE, CAKE, COFFEE, GYM } from '@/world/interiors/school/gym';
import { LOBBY } from '@/world/interiors/school/lobby';
import { ATLAS_H, ATLAS_W, layoutOf } from '@/world/interiors/shops/atlas';
import { SCHOOL_ATLAS } from '@/world/interiors/school/atlas';
import * as LINES from '@/world/interiors/school/lines';
import { roomCam, roomReach } from '@/core/RoomCamera';
import * as ped from '@/textures/painters/ped';
import * as mesh from '@/entities/models/pedMesh';
import { vi } from 'vitest';
import { Inventory } from '@/game/Inventory';
import { World2D } from '@/physics/World2D';
import { PROCEDURAL_RECORDS } from '@/game/records';
import type { Room } from '@/world/interiors/rooms';
import type { IMaterialLibrary } from '@/world/types';

installSchool();
const IDS: SchoolInteriorId[] = ['school:lobby', 'school:gym'];
const DIMS = { 'school:lobby': LOBBY, 'school:gym': GYM } as const;

const mat = new THREE.MeshBasicMaterial();
const materials = { get: () => mat, awning: () => mat, sign: () => mat, carPaint: () => mat, setNight: () => undefined } as unknown as IMaterialLibrary;

function harness(cash = 50) {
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

describe('the school door', () => {
  it('is the built street door: on the list once, facing north, the gym reached only from inside', () => {
    const d = schoolDoor();
    expect(d.x).toBeCloseTo(164.4, 1); expect(d.z).toBeCloseTo(11.8, 1); expect(d.outZ).toBe(-1);
    for (const id of IDS) expect(INTERIOR_IDS.filter((i) => i === id)).toHaveLength(1);
    expect(inDoorBand(INTERIORS['school:lobby'], d.x, d.z - 1.9)).toBe(true);
    expect(INTERIORS['school:gym'].inner).toBe(true);
  });
});

describe('the signs', () => {
  it('all fit on the one canvas (a panel off the bottom is drawn black)', () => {
    for (const [key, [x, y, w, h]] of layoutOf(SCHOOL_ATLAS)) { expect(x + w, key).toBeLessThanOrEqual(ATLAS_W); expect(y + h, key).toBeLessThanOrEqual(ATLAS_H); }
  });
});

describe('the rooms', () => {
  it('every spot can be walked to, both ways through, and the lens has room as he walks in', () => {
    const t = harness();
    const check = (id: SchoolInteriorId, from: { x: number; z: number }): void => {
      const dim = DIMS[id], r = t.rooms().get(id)!;
      expect(t.world.overlapsSolid({ x: dim.origin.x + from.x, z: dim.origin.z + from.z }, 0.4), id).toBe(false);
      const can = reachable(t.world, dim.origin, dim.w, dim.d, from);
      for (const s of r.spots) { expect(can(s.x, s.z), `${id} ${s.id}`).toBe(true); expect(t.world.overlapsSolid({ x: dim.origin.x + s.x, z: dim.origin.z + s.z }, 0.25), `${s.id} stands in something`).toBe(false); }
      expect(roomReach(roomCam.current!, dim.origin.x + from.x, dim.origin.z + from.z, -Math.sin(0), Math.cos(0))).toBeGreaterThan(1.3);
    };
    t.enter('school:lobby');
    check('school:lobby', t.rooms().get('school:lobby')!.spawn);
    t.use('gym'); expect(t.it.current).toBe('school:gym');
    check('school:gym', t.rooms().get('school:gym')!.spawn);
    t.use('lobby'); expect(t.it.current).toBe('school:lobby');
    const last = t.tele.at(-1)!;
    expect(t.world.overlapsSolid({ x: last[0], z: last[1] }, 0.4)).toBe(false);
    t.use('exit');
    expect(t.it.current).toBeNull();
    expect(t.tele.at(-1)![1]).toBeLessThan(11.8);
  });
  it('are cheap: a few draws and under twelve thousand triangles each, people aside', () => {
    const t = harness();
    t.enter('school:lobby'); t.use('gym');
    for (const id of IDS) {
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
    }
  });
  it('nobody under 18 is in either room', () => {
    const built = vi.spyOn(mesh, 'buildPerson');
    const t = harness();
    t.enter('school:lobby'); for (let i = 0; i < 4; i++) t.run(); t.use('gym'); for (let i = 0; i < 4; i++) t.run();
    expect(built.mock.calls.length).toBeGreaterThanOrEqual(2);
    for (const c of built.mock.calls) {
      const s = ped.PED_SPECS[(c[2] as { variant: number }).variant];
      expect(['adult', 'old']).toContain(s.age);
      expect(s.build).not.toBe('kid');
    }
    built.mockRestore();
  });
  it('the bake sale takes money and feeds; without money nothing is eaten', () => {
    const t = harness();
    t.enter('school:lobby'); t.use('gym');
    t.use('brownie'); t.use('cake'); t.use('coffee');
    expect(t.eaten).toEqual([BROWNIE.health, CAKE.health, COFFEE.health]);
    expect(t.inventory.cash).toBe(50 - BROWNIE.price - CAKE.price - COFFEE.price);
    const poor = harness(0);
    poor.enter('school:lobby'); poor.use('gym'); poor.use('brownie');
    expect(poor.eaten).toEqual([]);
  });
  it('the three adults have three lines each and say them in turn; no line is about children', () => {
    const t = harness();
    t.enter('school:lobby');
    const turn = (spot: string): void => { const got = [0, 1, 2].map(() => { t.use(spot); return t.said.at(-1); }); expect(new Set(got).size, spot).toBe(3); };
    turn('custodian'); t.use('gym'); turn('parent'); turn('poll');
    for (const l of Object.values(LINES).flat()) expect(l).not.toMatch(/\b(kids?|child|children|pupils?|students?|bab(y|ies)|boys?|girls?)\b/i);
  });
});
