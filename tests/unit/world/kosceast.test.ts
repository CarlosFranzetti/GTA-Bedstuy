/**
 * KOSCEAST: every record is valid for its lot, the runs fill their sites, every part builds finite geometry at all three detail
 * levels and as a far silhouette, uses existing materials only, and stays inside the landmark budget. A turned kit keeps winding.
 */
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import type { IMaterialLibrary } from '@/world/types';
import { Kit } from '@/world/landmarks/kit';
import { validateFacade } from '@/world/landmarks/facadeKit/record';
import { FIVE_GUTTERS, KOSC_EAST_SITES, SALTBOX, STOOP_ROW } from '@/world/landmarks/facadeKit/koscEast';
import { buildKoscEast, turned } from '@/world/landmarks/facadeKit/koscEastBuild';

function stubLib(): IMaterialLibrary {
  const cache = new Map<string, THREE.Material>();
  const get = (k: string): THREE.Material => { let m = cache.get(k); if (!m) { m = new THREE.MeshStandardMaterial(); m.name = k; cache.set(k, m); } return m; };
  return { get: (key: string, v = 0) => get(`${key}:${v}`), awning: (c: string, t: string) => get(`aw:${c}|${t}`), sign: (t: string, b?: string, f?: string) => get(`sign:${t}|${b}|${f}`), carPaint: () => get('paint'), setNight: () => undefined } as unknown as IMaterialLibrary;
}

function build(id: string, detail: number, far = false) {
  const row = KOSC_EAST_SITES.find((r) => r.id === id)!;
  const s = row.site;
  const k = new Kit(stubLib(), { ox: s.ax, oz: s.az, fx: s.fx, fz: s.fz, nx: s.nx, nz: s.nz }, id, far);
  for (const _ of buildKoscEast({ k, row, detail: far ? 0 : detail } as never)) void _;
  const meshes = k.finish();
  let tris = 0;
  const box = new THREE.Box3();
  for (const m of meshes) {
    const p = m.geometry.getAttribute('position');
    for (let i = 0; i < p.array.length; i++) if (!Number.isFinite(p.array[i])) throw new Error(`${id}: non-finite position`);
    tris += p.count / 3;
    m.geometry.computeBoundingBox();
    box.union(m.geometry.boundingBox!);
  }
  return { row, tris, meshes, box, colliders: k.colliders };
}

describe('KOSCEAST', () => {
  it('every record is valid for its lot, with yard and depth inside the site', () => {
    // [lots, depth of their site]
    for (const [lots, d] of [[SALTBOX, 30.5], [FIVE_GUTTERS, 24.6], [STOOP_ROW, 25]] as const) for (const e of lots) {
      expect(validateFacade(e.rec, e.lot)).toEqual([]);
      expect(e.setback + Math.min(e.lot.bd, 30)).toBeLessThanOrEqual(d);
    }
  });
  it('the lots of each house run fill its site within 8 percent', () => {
    for (const [lots, w] of [[SALTBOX, 60], [FIVE_GUTTERS, 31.6], [STOOP_ROW, 23.6]] as const) expect(Math.abs(lots.reduce((n, e) => n + e.lot.lf, 0) - w)).toBeLessThan(w * 0.08);
  });
  it('a turned kit keeps the face pointing to the street', () => {
    const k = new Kit(stubLib(), { ox: 0, oz: 0, fx: 1, fz: 0, nx: 0, nz: 1 }, 't');
    const t = turned(k, 0, 10, 0, -1); // a second face on x = 0, looking toward -x
    t.quad(t.flatM, [1, 0, 0], [3, 0, 0], [3, 2, 0], [1, 2, 0], { hint: [0, 0, -1] });
    t.solidRect(0, 0, 2, 1);
    t.solidSeg(0, 0, 2, 0);
    const [m] = k.finish();
    const n = m.geometry.getAttribute('normal');
    expect(n.getX(0)).toBeCloseTo(-1);
    expect(k.colliders.length).toBe(2);
    expect(new Set(k.colliders.map((c) => c.id)).size).toBe(2);
  });
  for (const row of KOSC_EAST_SITES) {
    it(`${row.id}: builds on every level inside the budget`, () => {
      const phone = build(row.id, 0), low = build(row.id, 1), med = build(row.id, 2), far = build(row.id, 0, true);
      console.log(`KOSCEAST ${row.id}: phone ${phone.tris}/${phone.meshes.length}, low ${low.tris}/${low.meshes.length}, medium ${med.tris}/${med.meshes.length}, far ${far.tris}/${far.meshes.length}`);
      expect(far.meshes.length).toBe(1);
      expect(phone.tris).toBeLessThan(6000);
      expect(med.tris).toBeLessThanOrEqual(20000);
      expect(low.tris).toBeLessThan(med.tris);
      expect(med.meshes.length).toBeLessThanOrEqual(14);
      for (const m of med.meshes) expect((m.material as THREE.Material).name).toMatch(/^(brickRed|brickPainted|limestone|cornice|metalDark|window|tarRoof|sign):|^lm:flat$/);
      expect(new Set(med.colliders.map((c) => c.id)).size).toBe(med.colliders.length);
      // nothing reaches far into the road, or out of the site behind
      const s = row.site;
      const corners = [[-2, -3], [s.w + 2, -3], [-2, s.d + 1], [s.w + 2, s.d + 1]].map(([x, z]) => [s.ax + s.fx * x + s.nx * z, s.az + s.fz * x + s.nz * z]);
      expect(med.box.min.x).toBeGreaterThanOrEqual(Math.min(...corners.map((c) => c[0])));
      expect(med.box.max.x).toBeLessThanOrEqual(Math.max(...corners.map((c) => c[0])));
      expect(med.box.min.z).toBeGreaterThanOrEqual(Math.min(...corners.map((c) => c[1])));
      expect(med.box.max.z).toBeLessThanOrEqual(Math.max(...corners.map((c) => c[1])));
    });
  }
});
