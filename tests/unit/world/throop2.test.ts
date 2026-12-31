/** THROOP2: the three house runs are valid, fill their sites and stay inside a budget; the church stands on every tier, blocks the player
 *  along its fence and leaves its two doorways open; the posters on the fence are on the fence. */
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import type { IMaterialLibrary } from '@/world/types';
import { Kit } from '@/world/landmarks/kit';
import { Rng } from '@/core/Rng';
import { buildFacadeRun, resolveRun } from '@/world/landmarks/facadeKit/build';
import { validateFacade } from '@/world/landmarks/facadeKit/record';
import { THROOP2_RUNS, THROOP2_SITES } from '@/world/landmarks/facadeKit/throop2';
import { buildPeelingChurch, CHURCH_DOOR_X, CHURCH_FENCE_Z } from '@/world/landmarks/buildPeelingChurch';
import { LANDMARKS } from '@/world/landmarks/landmarks';
import { FIXED_WALLS, HUNG } from '@/world/posters/streetPosters';

function stubLib(): IMaterialLibrary {
  const cache = new Map<string, THREE.Material>();
  const get = (k: string): THREE.Material => { let m = cache.get(k); if (!m) { m = new THREE.MeshStandardMaterial(); m.name = k; cache.set(k, m); } return m; };
  return { get: (key: string, v = 0) => get(`${key}:${v}`), awning: (c: string, t: string) => get(`aw:${c}|${t}`), sign: (t: string) => get(`sign:${t}`), carPaint: () => get('paint'), setNight: () => undefined } as unknown as IMaterialLibrary;
}
function count(k: Kit): { tris: number; draws: number } {
  let tris = 0; const ms = k.finish();
  for (const m of ms) { const p = m.geometry.getAttribute('position').array as Float32Array; if (!p.every(Number.isFinite)) throw new Error('not finite'); tris += p.length / 9; }
  return { tris, draws: ms.length };
}
const church = LANDMARKS.find((r) => r.id === 'st-osric-church')!;

describe('THROOP2 houses', () => {
  it('records are valid, runs fill their sites, boards carry no numbers', () => {
    for (const s of THROOP2_SITES) {
      const run = THROOP2_RUNS[s.look.run as string];
      for (const e of run) { expect(validateFacade(e.rec, e.lot), e.rec.bbl).toEqual([]); for (const t of [...(e.rec.front?.boards ?? []), ...(e.rec.front?.fittings ?? [])]) expect(t.text ?? '').not.toMatch(/\d/); }
      expect(() => resolveRun(run, s.site.w)).not.toThrow();
    }
  });
  it('take no lot another site owns', () => {
    for (const s of THROOP2_SITES) for (const l of LANDMARKS) if (l.id !== s.id) for (const b of s.lots) expect(l.lots, `${s.id} / ${l.id}`).not.toContain(b);
  });
  it('stay inside a budget per tier', () => {
    for (const s of THROOP2_SITES) {
      const [far, phone, low, med] = ([[2, true], [0, false], [1, false], [2, false]] as const).map(([detail, f]) => {
        const k = new Kit(stubLib(), { ox: 0, oz: 0, fx: 1, fz: 0, nx: 0, nz: 1 }, s.id, f);
        for (const _ of buildFacadeRun({ k, row: s, detail } as never)) void _;
        return count(k);
      });
      console.log(`${s.id}: far ${far.tris}/${far.draws}, phone ${phone.tris}/${phone.draws}, low ${low.tris}/${low.draws}, medium ${med.tris}/${med.draws}`);
      expect(phone.tris).toBeLessThan(1500); expect(low.tris).toBeLessThan(6000); expect(med.tris).toBeLessThan(45000); expect(med.draws).toBeLessThanOrEqual(18);
    }
  });
});

describe('THROOP2 church', () => {
  it('stands where St. Osric\'s did and builds on every tier inside a budget', () => {
    expect(church.look.plan).toBe('peeling');
    for (const [detail, f, max] of [[2, true, 3000], [0, false, 9000], [1, false, 16000], [2, false, 30000]] as const) {
      const k = new Kit(stubLib(), { ox: 0, oz: 0, fx: 1, fz: 0, nx: 0, nz: 1 }, church.id, f);
      for (const _ of buildPeelingChurch({ k, row: church, detail, rng: new Rng(3) } as never)) void _;
      const c = count(k);
      console.log(`church detail ${detail}${f ? ' far' : ''}: ${c.tris}/${c.draws}`);
      expect(c.tris).toBeLessThan(max);
    }
  });
  it('the fence blocks the walk and is open before both doorways', () => {
    const k = new Kit(stubLib(), { ox: 0, oz: 0, fx: 1, fz: 0, nx: 0, nz: 1 }, church.id);
    for (const _ of buildPeelingChurch({ k, row: church, detail: 2, rng: new Rng(3) } as never)) void _;
    const fence = k.colliders.filter((c) => c.shape.kind === 'segment').map((c) => c.shape as { a: { x: number; z: number }; b: { x: number; z: number } }).filter((s) => Math.abs(s.a.z - CHURCH_FENCE_Z) < 0.01);
    const covered = (x: number): boolean => fence.some((s) => x > s.a.x && x < s.b.x);
    const mid = church.site.w / 2;
    expect(covered(mid)).toBe(true);
    for (const s of [-1, 1]) expect(covered(mid + s * CHURCH_DOOR_X)).toBe(false);
  });
  it('its posters are pasted on the fence line', () => {
    const s = church.site, w = FIXED_WALLS.church;
    expect(w.x).toBeCloseTo(s.ax + s.w / 2, 1); expect(w.z).toBeCloseTo(s.az + CHURCH_FENCE_Z, 1);
    for (const h of HUNG.filter((p) => p.wall === 'church')) expect(Math.abs(h.u) + h.w / 2).toBeLessThan(CHURCH_DOOR_X - 1.5);
  });
});
