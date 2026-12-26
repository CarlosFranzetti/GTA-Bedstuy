/**
 * FACADEKIT: records validate with clear sentences, defaults come from the lot's facts, and the builder draws a run on every
 * detail level with existing materials only, finite geometry, colliders per lot, and more triangles on medium than on low.
 */
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import type { IMaterialLibrary } from '@/world/types';
import { Kit } from '@/world/landmarks/kit';
import { resolveFacade, validateFacade, type FacadeRecord, type LotFacts } from '@/world/landmarks/facadeKit/record';
import { buildFacadeLot, resolveRun, type FacadeRunEntry } from '@/world/landmarks/facadeKit/build';
import { FACADE_RUNS } from '@/world/landmarks/facadeKit/runs';

function stubLib(): IMaterialLibrary {
  const cache = new Map<string, THREE.Material>();
  const mk = (n: string): THREE.Material => { const m = new THREE.MeshStandardMaterial(); m.name = n; return m; };
  const get = (k: string): THREE.Material => { let m = cache.get(k); if (!m) { m = mk(k); cache.set(k, m); } return m; };
  return {
    get: (key: string, variant = 0) => get(`${key}:${variant}`),
    awning: (c: string, t: string) => get(`aw:${c}|${t}`),
    sign: (t: string, b?: string, f?: string) => get(`sign:${t}|${b}|${f}`),
    carPaint: () => mk('paint'), setNight: () => undefined,
  } as unknown as IMaterialLibrary;
}

/** four invented sample lots (facts shaped like MapPLUTO rows; BBLs are made-up test numbers, names invented) */
export const SAMPLE_RUN: FacadeRunEntry[] = [
  { lot: { bbl: '3999990001', fl: 3, lf: 6.1, bd: 13.7, rf: 11.9, cls: 'C0', yr: 1899 },
    rec: { bbl: '3999990001', bays: 3, stoop: { steps: 9, railing: true }, door: { bay: 2 }, windowsByFloor: { 2: { type: 'arched', lintel: 'hood' } }, wall: { colour: '#6e4a3a' }, wear: { graffiti: 0.3 } } },
  { lot: { bbl: '3999990002', fl: 4, lf: 7.6, bd: 18.3, rf: 13.4, cls: 'S2', yr: 1910 },
    rec: { bbl: '3999990002', bays: 3, wall: { mat: 'brick', colour: '#7a3b30' }, shopfront: { sign: 'SLOW DOLLAR DISCOUNT', awning: '#1f5a3a', signBg: '#1f5a3a' }, fireEscape: { fromBay: 0, toBay: 1 }, ac: [[2, 2], [3, 0]], cornice: { type: 'bracketed', colour: '#3a2b24' }, roof: ['tank'] } },
  { lot: { bbl: '3999990003', fl: 3, lf: 6.1, bd: 12.2, rf: 10.1, cls: 'B1', yr: 1931 },
    rec: { bbl: '3999990003', wall: { mat: 'siding', colour: '#c9c3b2' }, cornice: { type: 'none' }, windows: { w: 0.9, h: 1.4, lintel: 'none' }, baseH: 0.6, roof: ['dish', 'chimney'] } },
  { lot: { bbl: '3999990004', fl: 2, lf: 9.1, bd: 15.2, rf: 7.6, cls: 'K1', yr: 1925 },
    rec: { bbl: '3999990004', bays: 4, wall: { mat: 'paintedBrick', colour: '#d8cfa8' }, bands: [{ from: 1, to: 1, mat: 'brick' }], shopfront: { sign: 'HALFWAY HARDWARE', gate: true }, cornice: { type: 'corbel' }, windowsByFloor: { 1: { type: 'segmental', lintel: 'brick', skip: [3] } }, side: { right: 'windows' } } },
];

function build(detail: number): { tris: number; mats: string[]; meshes: THREE.Mesh[]; colliders: number } {
  const w = SAMPLE_RUN.reduce((s, e) => s + e.lot.lf, 0);
  const k = new Kit(stubLib(), { ox: 0, oz: 0, fx: 1, fz: 0, nx: 0, nz: 1 }, 'facadekit-test');
  let x = 0;
  for (const r of resolveRun(SAMPLE_RUN, w)) { buildFacadeLot(k, r, x, detail); x += r.width; }
  const meshes = k.finish();
  let tris = 0;
  for (const m of meshes) tris += (m.geometry.index ? m.geometry.index.count : m.geometry.getAttribute('position').count) / 3;
  return { tris, mats: meshes.map((m) => (m.material as THREE.Material).name), meshes, colliders: k.colliders.length };
}

describe('facade records', () => {
  const lot: LotFacts = SAMPLE_RUN[0].lot;
  it('the samples are valid', () => { for (const e of SAMPLE_RUN) expect(validateFacade(e.rec, e.lot)).toEqual([]); });
  it('a record with only a bbl takes everything from the lot', () => {
    const r = resolveFacade({ bbl: lot.bbl }, lot);
    expect(r.floors).toBe(3); expect(r.width).toBe(6.1); expect(r.levels[0].mat).toBe('brownstone');
    expect(r.cornice.type).toBe('bracketed'); expect(r.stoop).not.toBeNull(); expect(r.bays).toBe(3);
    expect(r.height).toBeGreaterThan(9); expect(r.height).toBeLessThan(14);
  });
  it('faults are named by lot, field and reason', () => {
    const bad: FacadeRecord = { bbl: lot.bbl, floors: 6, bays: 9, wall: { mat: 'marble' as never, colour: 'red' }, windowsByFloor: { 7: { w: 9 } }, shopfront: { sign: '' }, stoop: {}, ac: [[0, 12]], fireEscape: { fromBay: 2, toBay: 0 } };
    const e = validateFacade(bad, lot).join('\n');
    expect(e).toContain(`${lot.bbl}: floors: 6 seen, open data says 3`);
    expect(e).toContain('bays: 9 bays on 6.1 m');
    expect(e).toContain('wall.mat: "marble" is not one of');
    expect(e).toContain('wall.colour: colour must look like #a1b2c3');
    expect(e).toContain('windowsByFloor.7: floor 7');
    expect(e).toContain('shopfront.sign: needs the invented parody wording');
    expect(e).toContain('stoop: a lot with a shopfront');
    expect(e).toContain('fireEscape: fromBay is right of toBay');
    expect(() => resolveFacade(bad, lot)).toThrow(/facade record not valid/);
    expect(validateFacade({ bbl: '12' })[0]).toContain('bbl: must be ten digits');
  });
  it('a run must fit its site', () => { expect(() => resolveRun(SAMPLE_RUN, 60)).toThrow(/wide, the site is/); });
  it('every run in the table is valid', () => { for (const run of Object.values(FACADE_RUNS)) for (const e of run) expect(validateFacade(e.rec, e.lot)).toEqual([]); });
});

describe('facade builder', () => {
  const phone = build(0), low = build(1), med = build(2);
  it('builds finite geometry on every level', () => {
    for (const b of [phone, low, med]) for (const m of b.meshes) {
      const p = m.geometry.getAttribute('position').array as Float32Array;
      for (let i = 0; i < p.length; i++) if (!Number.isFinite(p[i])) throw new Error('non-finite position');
      expect(b.tris).toBeGreaterThan(0);
    }
  });
  it('gives more depth on medium than on low, and low more than phone', () => {
    expect(med.tris).toBeGreaterThan(low.tris * 1.5);
    expect(low.tris).toBeGreaterThan(phone.tris);
    expect(phone.tris).toBeLessThan(700);
    expect(med.tris).toBeLessThan(9000);
  });
  it('uses existing material classes only, and one collider per lot', () => {
    for (const n of med.mats) expect(n).toMatch(/^(brickRed|brickPainted|brownstone|limestone|cornice|stoop|metalDark|window|tarRoof|treeTrunk|aw|sign|):|^$|flat|grass/);
    expect(med.colliders).toBe(SAMPLE_RUN.length);
    expect(med.meshes.length).toBeLessThanOrEqual(22);
  });
  it('reports its numbers', () => { console.log(`FACADEKIT sample run (4 lots): phone ${phone.tris} tris / ${phone.meshes.length} meshes, low ${low.tris} / ${low.meshes.length}, medium ${med.tris} / ${med.meshes.length}`); });
});
