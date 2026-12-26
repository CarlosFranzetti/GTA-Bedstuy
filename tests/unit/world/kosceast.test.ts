/**
 * KOSC2: every record is valid for its lot, the runs fill their sites, every run builds finite geometry on every tier inside a
 * budget with existing materials only, stays off the road, and the window panes carry their own numbers for the night.
 */
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import type { IMaterialLibrary } from '@/world/types';
import { Kit } from '@/world/landmarks/kit';
import { buildFacadeRun, resolveRun, turned } from '@/world/landmarks/facadeKit/build';
import { validateFacade } from '@/world/landmarks/facadeKit/record';
import { KOSC_EAST_RUNS, KOSC_EAST_SITES } from '@/world/landmarks/facadeKit/koscEast';

function stubLib(): IMaterialLibrary {
  const cache = new Map<string, THREE.Material>();
  const get = (k: string): THREE.Material => { let m = cache.get(k); if (!m) { m = new THREE.MeshStandardMaterial(); m.name = k; if (k.startsWith('window')) m.userData.nightIntensity = 0.9; cache.set(k, m); } return m; };
  return { get: (key: string, v = 0) => get(`${key}:${v}`), awning: (c: string, t: string) => get(`aw:${c}|${t}`), sign: (t: string) => get(`sign:${t}`), carPaint: () => get('paint'), setNight: () => undefined } as unknown as IMaterialLibrary;
}

function build(id: string, detail: number, far = false) {
  const row = KOSC_EAST_SITES.find((r) => r.id === id)!, s = row.site;
  const k = new Kit(stubLib(), { ox: s.ax, oz: s.az, fx: s.fx, fz: s.fz, nx: s.nx, nz: s.nz }, id, far);
  for (const _ of buildFacadeRun({ k, row, detail } as never)) void _;
  const meshes = k.finish();
  let tris = 0;
  const box = new THREE.Box3();
  for (const m of meshes) {
    const p = m.geometry.getAttribute('position').array as Float32Array;
    if (!p.every(Number.isFinite)) throw new Error(`${id}: non-finite position`);
    tris += p.length / 9;
    m.geometry.computeBoundingBox();
    box.union(m.geometry.boundingBox!);
  }
  return { row, tris, meshes, box, colliders: k.colliders };
}

describe('KOSC2 Kosciuszko east', () => {
  it('every record is valid for its lot and every run fills its site, yard included', () => {
    for (const s of KOSC_EAST_SITES) {
      const run = KOSC_EAST_RUNS[s.look.run as string];
      for (const e of run) { expect(validateFacade(e.rec, e.lot), e.rec.bbl).toEqual([]); expect((e.setback ?? 0) + e.rec.depth!).toBeLessThanOrEqual(s.site.d); }
      expect(() => resolveRun(run, s.site.w)).not.toThrow();
    }
  });
  it('boards carry invented words, never a number', () => { for (const run of Object.values(KOSC_EAST_RUNS)) for (const e of run) for (const b of e.rec.front?.boards ?? []) expect(b.text).not.toMatch(/\d/); });
  it('a turned kit keeps the face pointing to the street', () => {
    const k = new Kit(stubLib(), { ox: 0, oz: 0, fx: 1, fz: 0, nx: 0, nz: 1 }, 't'), t = turned(k, 0, 10, 0, -1);
    t.quad(t.flatM, [1, 0, 0], [3, 0, 0], [3, 2, 0], [1, 2, 0], { hint: [0, 0, -1] });
    expect(k.finish()[0].geometry.getAttribute('normal').getX(0)).toBeCloseTo(-1);
  });
  it('window panes carry different numbers, so lit windows differ at night', () => {
    for (const s of KOSC_EAST_SITES) {
      const seeds = new Set<string>();
      for (const m of build(s.id, 2).meshes) {
        const a = m.geometry.getAttribute('aStyle');
        if (!(m.material as THREE.Material).name.startsWith('window')) continue;
        for (let i = 0; i < a.count; i += 6) if (a.getZ(i) > 0) seeds.add(`${a.getX(i)},${a.getY(i)}`);
      }
      expect(seeds.size, s.id).toBeGreaterThan(8);
    }
  });
  for (const row of KOSC_EAST_SITES) {
    it(`${row.id}: builds on every tier inside the budget`, () => {
      const phone = build(row.id, 0), low = build(row.id, 1), med = build(row.id, 2), far = build(row.id, 2, true);
      console.log(`KOSC2 ${row.id}: phone ${phone.tris}/${phone.meshes.length}, low ${low.tris}/${low.meshes.length}, medium ${med.tris}/${med.meshes.length}, far ${far.tris}/${far.meshes.length}`);
      expect(far.meshes.length).toBe(1);
      expect(far.tris).toBeLessThan(400);
      expect(phone.tris).toBeLessThan(2500);
      expect(low.tris).toBeLessThan(med.tris);
      expect(med.tris).toBeLessThan(75000);
      expect(med.meshes.length).toBeLessThanOrEqual(14);
      expect(low.meshes.length).toBeLessThanOrEqual(13);
      // nothing reaches into the road (2.7 m of pavement is used by stoops, posts and awnings), or out of the site behind
      const s = row.site;
      const corners = [[-2, -2.8], [s.w + 2, -2.8], [-2, s.d + 1], [s.w + 2, s.d + 1]].map(([x, z]) => [s.ax + s.fx * x + s.nx * z, s.az + s.fz * x + s.nz * z]);
      expect(med.box.min.x).toBeGreaterThanOrEqual(Math.min(...corners.map((c) => c[0])));
      expect(med.box.max.x).toBeLessThanOrEqual(Math.max(...corners.map((c) => c[0])));
      expect(med.box.min.z).toBeGreaterThanOrEqual(Math.min(...corners.map((c) => c[1])));
      expect(med.box.max.z).toBeLessThanOrEqual(Math.max(...corners.map((c) => c[1])));
    });
  }
});
