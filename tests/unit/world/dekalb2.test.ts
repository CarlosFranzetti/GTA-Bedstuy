/**
 * DEKALB2: the corner block and the long brick building stand off the walk and off each other, every sign band lies on its face,
 * and the player walks both sides of Throop past them without getting held.
 */
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import type { Body2D, IMaterialLibrary } from '@/world/types';
import { World2D } from '@/physics/World2D';
import { Kit } from '@/world/landmarks/kit';
import { buildFacadeRun } from '@/world/landmarks/facadeKit/build';
import { DEKALB2_RUNS, DEKALB2_SITES } from '@/world/landmarks/facadeKit/dekalb';
import { DEKALB2_SIGNS } from '@/world/landmarks/facadeKit/dekalbSigns';
import { dekalb2Cells } from '@/world/landmarks/facadeKit/dekalbParts';
import { validateFacade } from '@/world/landmarks/facadeKit/record';

function stubLib(): IMaterialLibrary {
  const cache = new Map<string, THREE.Material>();
  const get = (k: string): THREE.Material => { let m = cache.get(k); if (!m) { m = new THREE.MeshStandardMaterial(); m.name = k; cache.set(k, m); } return m; };
  return { get: (key: string, v = 0) => get(`${key}:${v}`), awning: (c: string, t: string) => get(`aw:${c}|${t}`), sign: (t: string) => get(`sign:${t}`), carPaint: () => get('paint'), setNight: () => undefined } as unknown as IMaterialLibrary;
}

const rect = (s: (typeof DEKALB2_SITES)[number]['site']): [number, number, number, number] => {
  const xs = [s.ax, s.ax + s.fx * s.w + s.nx * s.d], zs = [s.az, s.az + s.fz * s.w + s.nz * s.d];
  return [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)];
};

describe('DEKALB2', () => {
  it('every record can be built', () => {
    for (const run of Object.values(DEKALB2_RUNS)) for (const e of run) expect(validateFacade(e.rec, e.lot)).toEqual([]);
  });
  it('the two sites stand behind the building lines and off each other', () => {
    const [c, l] = DEKALB2_SITES.map((r) => rect(r.site));
    expect(c[0]).toBeGreaterThanOrEqual(10.7 - 1e-6); // Throop's east line
    expect(l[1]).toBeLessThanOrEqual(-10.6); // and the west one
    for (const r of [c, l]) { expect(r[2]).toBeGreaterThanOrEqual(-71.8 - 1e-6); expect(r[3]).toBeLessThanOrEqual(-8.9); }
    expect(c[0]).toBeGreaterThan(l[1]);
  });
  it('every sign band lies on the building and has a place on the canvas', () => {
    const W: Record<string, number> = { 'dekalb2-corner/front': 22.3, 'dekalb2-corner/right': 30, 'dekalb2-long/front': 54.8, 'dekalb3-grocery/front': 9.4, 'dekalb3-grocery/right': 17.4 };
    for (const s of DEKALB2_SIGNS) {
      const w = W[`${s.run}/${s.face}`];
      expect(w, s.id).toBeTruthy();
      expect(s.a - s.w / 2, s.id).toBeGreaterThanOrEqual(0);
      expect(s.a + s.w / 2, s.id).toBeLessThanOrEqual(w);
      expect(dekalb2Cells().get(`sign:${s.id}`), s.id).toBeTruthy();
    }
    // DEKALB4: the canvas is 1024 x 1152 now (the grocery's plank fascia lies under the window sheets): every cell on it, none on another
    const cells = [...dekalb2Cells()];
    cells.forEach(([key, [x, y, w, h]], i) => {
      expect(x >= 0 && y >= 0 && x + w <= 1024 && y + h <= 2048, key).toBe(true);
      for (const [other, [x2, y2, w2, h2]] of cells.slice(0, i)) expect(x < x2 + w2 && x2 < x + w && y < y2 + h2 && y2 < y + h, `${key} on ${other}`).toBe(false);
    });
  });
  it('the player walks both sides of Throop and is never held', () => {
    const world = new World2D();
    for (const row of DEKALB2_SITES) {
      const s = row.site, k = new Kit(stubLib(), { ox: s.ax, oz: s.az, fx: s.fx, fz: s.fz, nx: s.nx, nz: s.nz }, row.id);
      for (const _ of buildFacadeRun({ k, row, detail: 2 } as never)) void _;
      for (const c of k.colliders) world.addStatic(c.shape, c.pos, c.id);
    }
    const p: Body2D = { id: 'player', kind: 'ped', shape: { kind: 'circle', r: 0.35 }, pos: { x: 0, z: 0 }, vel: { x: 0, z: 0 }, heading: 0, mass: 80 };
    world.addBody(p);
    const walk = (vx: number, vz: number, secs: number): void => {
      for (let t = 0; t < secs; t += 1 / 60) { p.vel.x = vx; p.vel.z = vz; p.pos.x += vx / 60; p.pos.z += vz / 60; world.step(1 / 60); }
    };
    for (const [x, into] of [[9.3, 1], [-9.6, -1]]) {
      p.pos.x = x; p.pos.z = -69; walk(0, 3, 20);
      expect(p.pos.z, `walk at x=${x}`).toBeGreaterThan(-10);
      // push into the wall (and the gate), then straight back out; south of -38 on the east side stand the old works, not built here
      for (let z = -68; z < (into > 0 ? -38 : -11); z += 1.5) {
        p.pos.x = x; p.pos.z = z; walk(into * 2.5, 0, 2); walk(-into * 2.5, 0, 1.6);
        expect((p.pos.x - x) * -into, `held at x=${x} z=${z}`).toBeGreaterThan(-0.3);
      }
    }
    expect(world.rescues).toBe(0);
  });
});
