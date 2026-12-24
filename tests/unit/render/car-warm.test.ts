// STOPS2: the far model and the parts of each car type are made ahead, one per step, in the order given.
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { CarWarm, CAR_WARM_PLAY_EVERY } from '@/render/carWarm';
import type { CarModel } from '@/entities/models/carModel';
import type { VehicleSpec, VehicleType } from '@/world/types';

const spec = (color = '#445566'): VehicleSpec => ({ color } as VehicleSpec);
const specs = { sedan: spec(), suv: spec(), cab: spec('#f2c230'), cop: spec(), bus: spec() } as unknown as Record<VehicleType, VehicleSpec>;
const model = (): CarModel => ({ group: new THREE.Group(), ownMaterials: [] } as unknown as CarModel);

function rig(have: string[] = []) {
  const has = new Set(have), log: string[] = [];
  let t = 0;
  const lod = { has: (k: string) => has.has(k), warm: (k: string, _t?: string, b?: (() => CarModel) | null) => { log.push(`far ${k}${b ? ' styled' : ''}`); if (b) b(); has.add(k); t += 7; } };
  const w = new CarWarm(lod, null, { types: ['sedan', 'cab', 'cop', 'suv', 'bus'] as VehicleType[], specs, skip: (x) => x === 'bus', now: () => t,
    near: (type, v, st) => { log.push(`near ${type} ${v} ${st}`); t += 2; return model(); }, far: (type, v, st) => { log.push(`build ${type} ${v} ${st}`); return model(); } });
  return { w, log, has };
}

describe('car types made ahead', () => {
  it('one job a step, common types first; the coupe and the cab get a far model of their own; a model-file type is skipped', () => {
    const r = rig(['cop']); // the police car is never drawn far: CarLod knows the key from the start
    expect(r.w.pending).toBe(5); // sedan, sedan:coupe, cab:cab, cop, suv
    expect(r.w.step()).toBe(true);
    expect(r.log).toEqual(['far sedan']);
    r.w.step();
    expect(r.log.slice(1)).toEqual(['near sedan 3 coupe', 'far sedan:coupe styled', 'build sedan 3 coupe']);
    r.w.step();
    expect(r.log.slice(4)).toEqual(['near cab 0 cab', 'far cab:cab styled', 'build cab 0 cab']);
    r.w.step();
    expect(r.log.slice(7)).toEqual(['near cop 0 cop']); // only its near parts
    r.w.step();
    expect(r.log.slice(8)).toEqual(['far suv']);
    expect(r.w.done).toBe(true);
    expect(r.w.step()).toBe(false);
    expect(r.w.made).toBe(5);
    expect(r.w.worstMs).toBe(9);
    expect(r.log.join()).not.toContain('bus');
  });

  it('a type the street drew first is not made twice', () => {
    const r = rig(['cop', 'sedan', 'suv']);
    while (r.w.step()) { /* all */ }
    expect(r.log.filter((l) => l.startsWith('far'))).toEqual(['far sedan:coupe styled', 'far cab:cab styled']);
  });

  it('in play it works only every so many frames', () => {
    const r = rig(['cop']);
    let did = 0;
    for (let i = 0; i < CAR_WARM_PLAY_EVERY * 3; i++) if (r.w.stepSlow()) did++;
    expect(did).toBe(3);
  });

  it('a builder that throws costs that type only', () => {
    const lod = { has: () => false, warm: (k: string) => { if (k === 'sedan') throw new Error('x'); } };
    const w = new CarWarm(lod, null, { types: ['sedan', 'suv'] as VehicleType[], specs, variants: [0], near: () => null, far: model });
    expect(w.step()).toBe(true);
    expect(w.step()).toBe(true);
    expect(w.done).toBe(true);
  });
});
