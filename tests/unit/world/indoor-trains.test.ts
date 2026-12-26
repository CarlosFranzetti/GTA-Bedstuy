/** BUGS26: the elevated line was drawn through the walls of the walk-in rooms. It is off in every room that stands off the map. */
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import type { IMaterialLibrary } from '@/world/types';
import { Interiors, FADE_SECONDS, type InteriorsDeps } from '@/world/interiors/Interiors';
import { INTERIORS, INTERIOR_IDS, type InteriorId } from '@/world/interiors/defs';
import { TRAIN_GROUPS, offMap } from '@/world/interiors/outdoorTrains';
import { installShops } from '@/world/interiors/shops/install';
import { installArms } from '@/world/interiors/arms/install';
import { installSchool } from '@/world/interiors/school/install';
import { setGround } from '@/world/Ground';
import { Inventory } from '@/game/Inventory';
import { World2D } from '@/physics/World2D';
import { PROCEDURAL_RECORDS } from '@/game/records';

installShops(); installArms(); installSchool();
/** built on the street itself, looking out on it: the line stays */
const ON_THE_STREET: InteriorId[] = ['arms:roof', 'arms:yard'];

const lib = (): IMaterialLibrary => {
  const m = new THREE.MeshBasicMaterial();
  return { get: () => m, awning: () => m, sign: () => m, carPaint: () => m, setNight: () => undefined } as unknown as IMaterialLibrary;
};

describe('the elevated line and the rooms', () => {
  it('knows which rooms are off the map', () => {
    for (const id of INTERIOR_IDS) expect(offMap(INTERIORS[id]), id).toBe(!ON_THE_STREET.includes(id));
  });

  it('is off in every room off the map, room to room, and back on the street', () => {
    setGround(() => 0);
    const scene = new THREE.Scene(), worldGroup = new THREE.Group();
    scene.add(worldGroup);
    const groups = TRAIN_GROUPS.map((n) => { const g = new THREE.Group(); g.name = n; worldGroup.add(g); return g; });
    const deps: InteriorsDeps = { scene, world: new World2D(), materials: lib(), inventory: new Inventory(PROCEDURAL_RECORDS, null), getHour: () => 15, teleport: () => undefined };
    const it_ = new Interiors(deps);
    const go = (id: InteriorId | null): void => {
      (it_ as unknown as { begin(t: InteriorId | null): void }).begin(id);
      for (let i = 0; i < 40; i++) it_.update(FADE_SECONDS / 10);
    };
    const shown = (): boolean[] => groups.map((g) => g.visible);
    for (const id of INTERIOR_IDS) { // one after another, as the lobby leads to the stair
      go(id);
      expect(shown(), id).toEqual(groups.map(() => ON_THE_STREET.includes(id)));
    }
    go(null);
    expect(shown()).toEqual(groups.map(() => true));
    go('deli'); it_.abandon(); // a loaded save drops the room at once
    expect(shown()).toEqual(groups.map(() => true));
  });
});
