/** THROOP1: the runs of Throop Avenue fill their sites, build finite geometry on every tier within a budget, block the player where walls stand, and carry no numbers on their boards. */
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import type { IMaterialLibrary } from '@/world/types';
import { Kit } from '@/world/landmarks/kit';
import { buildFacadeRun, resolveRun } from '@/world/landmarks/facadeKit/build';
import { validateFacade } from '@/world/landmarks/facadeKit/record';
import { validateFront } from '@/world/landmarks/facadeKit/front';
import { THROOP_RUNS, THROOP_SITES } from '@/world/landmarks/facadeKit/throop';

function stubLib(): IMaterialLibrary {
  const cache = new Map<string, THREE.Material>();
  const get = (k: string): THREE.Material => { let m = cache.get(k); if (!m) { m = new THREE.MeshStandardMaterial(); m.name = k; cache.set(k, m); } return m; };
  return { get: (key: string, v = 0) => get(`${key}:${v}`), awning: (c: string, t: string) => get(`aw:${c}|${t}`), sign: (t: string) => get(`sign:${t}`), carPaint: () => get('paint'), setNight: () => undefined } as unknown as IMaterialLibrary;
}
function build(i: number, detail: number, far = false): { tris: number; draws: number; k: Kit } {
  const row = THROOP_SITES[i], k = new Kit(stubLib(), { ox: 0, oz: 0, fx: 1, fz: 0, nx: 0, nz: 1 }, row.id, far);
  for (const _ of buildFacadeRun({ k, row, detail } as never)) void _;
  let tris = 0; const ms = k.finish();
  for (const m of ms) { const p = m.geometry.getAttribute('position').array as Float32Array; if (!p.every(Number.isFinite)) throw new Error(`${row.id}: not finite`); tris += (m.geometry.index ? m.geometry.index.count : p.length / 3) / 3; }
  return { tris, draws: ms.length, k };
}

describe('Throop fronts', () => {
  it('every record is valid and every run fills its site', () => {
    for (const s of THROOP_SITES) { const run = THROOP_RUNS[s.look.run as string]; for (const e of run) expect(validateFacade(e.rec, e.lot)).toEqual([]); expect(() => resolveRun(run, s.site.w)).not.toThrow(); }
  });
  it('faults in a front are named', () => {
    const e = validateFront({ openings: [{ a: 0.2, y: 1, w: 1, h: 1 }, { a: 3, y: 9, w: 1, h: 3 }, { a: 3.2, y: 9, w: 1, h: 1 }], strips: [{ y0: 0, y1: 1, colour: 'red' }] }, 6, 10).join('\n');
    expect(e).toContain('openings[0]: from -0.30'); expect(e).toContain('openings[1]: top at 12.00'); expect(e).toContain('overlaps openings[1]'); expect(e).toContain('got "red"');
  });
  it('boards carry invented words, never a number', () => { for (const run of Object.values(THROOP_RUNS)) for (const e of run) for (const b of e.rec.front?.boards ?? []) expect(b.text).not.toMatch(/\d/); });
  it('stays inside a budget per tier', () => {
    THROOP_SITES.forEach((s, i) => {
      const far = build(i, 2, true), phone = build(i, 0), low = build(i, 1), med = build(i, 2);
      console.log(`${s.id}: far ${far.tris}/${far.draws}, phone ${phone.tris}/${phone.draws}, low ${low.tris}/${low.draws}, medium ${med.tris}/${med.draws}, colliders ${med.k.colliders.length}`);
      expect(phone.tris).toBeLessThan(1500); expect(low.tris).toBeLessThan(6000); expect(med.tris).toBeLessThan(45000); expect(med.draws).toBeLessThanOrEqual(18);
      expect(med.k.colliders.length).toBeGreaterThanOrEqual(THROOP_RUNS[s.look.run as string].length);
    });
  });
});
