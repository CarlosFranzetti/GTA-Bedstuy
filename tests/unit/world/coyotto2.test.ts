/** COYOTTO2: the two photo-described corner buildings fill their sites with valid records, finite geometry and colliders, within a budget. */
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import type { IMaterialLibrary } from '@/world/types';
import { Kit } from '@/world/landmarks/kit';
import { buildFacadeRun, resolveRun } from '@/world/landmarks/facadeKit/build';
import { validateFacade } from '@/world/landmarks/facadeKit/record';
import { COYOTTO2_RUNS, COYOTTO2_SITES } from '@/world/landmarks/facadeKit/coyotto2';

function stubLib(): IMaterialLibrary {
  const cache = new Map<string, THREE.Material>();
  const get = (k: string): THREE.Material => { let m = cache.get(k); if (!m) { m = new THREE.MeshStandardMaterial(); m.name = k; cache.set(k, m); } return m; };
  return { get: (key: string, v = 0) => get(`${key}:${v}`), awning: (c: string, t: string) => get(`aw:${c}|${t}`), sign: (t: string) => get(`sign:${t}`), carPaint: () => get('paint'), setNight: () => undefined } as unknown as IMaterialLibrary;
}

describe('COYOTTO2 buildings', () => {
  it('two sites, on their own lots', () => expect(COYOTTO2_SITES.map((s) => [s.id, s.lots])).toEqual([['coyotto2-bar', ['3017920001']], ['coyotto2-plumbing', ['3017910049']]]));
  it('every record is valid and every run fills its site', () => {
    for (const s of COYOTTO2_SITES) { const run = COYOTTO2_RUNS[s.look.run as string]; for (const e of run) expect(validateFacade(e.rec, e.lot)).toEqual([]); expect(() => resolveRun(run, s.site.w)).not.toThrow(); }
  });
  it('builds finite on every tier, within a budget, with colliders', () => {
    for (const s of COYOTTO2_SITES) for (const [detail, far] of [[0, false], [1, false], [2, false], [2, true]] as const) {
      const k = new Kit(stubLib(), { ox: 0, oz: 0, fx: 1, fz: 0, nx: 0, nz: 1 }, s.id, far);
      for (const _ of buildFacadeRun({ k, row: s, detail } as never)) void _;
      const ms = k.finish();
      let tris = 0;
      for (const m of ms) { const p = m.geometry.getAttribute('position').array as Float32Array; expect(p.every(Number.isFinite)).toBe(true); tris += (m.geometry.index ? m.geometry.index.count : p.length / 3) / 3; }
      console.log(s.id, 'detail', detail, far ? 'far' : '', tris, 'tris', ms.length, 'meshes');
      expect(tris).toBeLessThan(far || detail === 0 ? 1500 : detail === 1 ? 6000 : 45000); expect(ms.length).toBeLessThanOrEqual(18);
      if (!far) expect(k.colliders.length).toBeGreaterThanOrEqual(1);
    }
  });
});
