/** TRASH: the street litter. Density follows the level, doors and crossings stay clear, a street is the same on every load, bags keep their evenings. */
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { planStrip, type LitterGround, type LitterItem, type LitterStrip } from '@/world/props/litterPlan';
import { bagsOut } from '@/world/props/litterClock';
import { LITTER_LEVELS, litterLevelAt } from '@/world/data/litterLevels';
import { LitterLayer, LITTER_BUDGET } from '@/world/props/litterMesh';
import { LitterReal, CROSSING_CLEAR, DOOR_CLEAR, SPOT_CLEAR } from '@/world/roadnet/litterReal';
import { buildRealWorld } from '@/world/roadnet/realWorld';
import { blockFaces } from '@/world/roadnet/faces';
import { Rng } from '@/core/Rng';
import type { IMaterialLibrary } from '@/world/types';
import type { RealLot } from '@/world/roadnet/lotsReal';
import { fileLotSource } from './helpers/lotSource';
import { INTERIORS } from '@/world/interiors/defs';

/** a 100 m face along x, the street to the north (-z), a deli in the middle and a vacant lot at one end */
const strip = (level: number, key = 'a'): LitterStrip => ({
  key, curbA: { x: 0, z: 0 }, u: { x: 1, z: 0 }, out: { x: 0, z: -1 }, len: 100, sidewalk: 4, cornerA: true, cornerB: true,
  lots: [{ s0: 10, s1: 20, kind: 'house', doorS: 15 }, { s0: 45, s1: 55, kind: 'deli', doorS: 50 }, { s0: 80, s1: 95, kind: 'vacant', doorS: 87 }],
  trees: [{ x: 30, z: 0.8 }], bins: [{ x: 3, z: 0.5 }], level,
});
const open: LitterGround = { onRoad: (p) => p.z < 0, blocked: () => false };

describe('litter plan', () => {
  it('follows the level', () => {
    const n = (l: number): number => { let t = 0; for (let i = 0; i < 20; i++) t += planStrip(strip(l, `k${i}`), open).filter((x) => !x.eve).length; return t / 20; };
    expect(n(0)).toBe(0);
    const low = n(0.2), mid = n(0.65), high = n(1);
    expect(mid).toBeGreaterThan(low * 2);
    expect(high).toBeGreaterThan(mid * 1.25);
  });
  it('is the same on every load and differs from street to street', () => {
    expect(planStrip(strip(0.65), open)).toEqual(planStrip(strip(0.65), open));
    expect(planStrip(strip(0.65, 'b'), open)).not.toEqual(planStrip(strip(0.65, 'a'), open));
  });
  it('gathers in the gutter, not in the middle of the walk', () => {
    const items = planStrip(strip(0.65), open);
    const gutter = items.filter((i) => i.z < 0).length;
    const mid = items.filter((i) => i.z > 1.2 && i.z < 3 && i.x > 25 && i.x < 40).length;
    expect(gutter).toBeGreaterThan(items.length * 0.2);
    expect(mid).toBeLessThan(items.length * 0.05);
  });
  it('has more bags on the evening before collection', () => {
    let week = 0, eve = 0;
    for (let i = 0; i < 20; i++) for (const it of planStrip(strip(0.65, `k${i}`), open)) if (/bag/i.test(it.kind) && it.kind !== 'treeBag') { if (it.eve) eve++; else week++; }
    expect(eve).toBeGreaterThan(week * 2);
  });
  it('two evenings a week, gone by nine the next morning', () => {
    const evenings = [0, 1, 2, 3, 4, 5, 6].filter((d) => bagsOut(d, 20));
    expect(evenings).toEqual([0, 3]);
    expect(bagsOut(1, 8)).toBe(true);
    expect(bagsOut(1, 9)).toBe(false);
    expect(bagsOut(0, 8)).toBe(false);
    expect(bagsOut(0, 17)).toBe(false);
    expect(bagsOut(7, 20)).toBe(true);
  });
  it('has a level per neighbourhood, and blocks that differ by their seed', () => {
    expect(LITTER_LEVELS.bedstuy).toBeCloseTo(0.65);
    const l = Array.from({ length: 30 }, (_, i) => litterLevelAt(5000, 5000, `block-${i}`));
    expect(Math.max(...l) - Math.min(...l)).toBeGreaterThan(0.2);
    expect(litterLevelAt(5000, 5000, 'x', 'elsewhere')).not.toBe(litterLevelAt(5000, 5000, 'x', 'bedstuy'));
  });
});

describe('litter mesh', () => {
  const source = { near: () => Array.from({ length: 60 }, (_, i) => strip(1, `m${i}`)), ground: open, version: () => 0 };
  it('is one mesh under its triangle cap, none on the phone, and the atlas-free build works', () => {
    expect(new LitterLayer(source, 'phone').mesh).toBeNull();
    for (const tier of ['low', 'medium'] as const) {
      const layer = new LitterLayer(source, tier);
      layer.update(0.016, 50, 1);
      expect(layer.triangles).toBeGreaterThan(LITTER_BUDGET[tier].tris * 0.6);
      expect(layer.triangles).toBeLessThanOrEqual(LITTER_BUDGET[tier].tris);
      const pos = layer.mesh!.geometry.getAttribute('position').array as Float32Array;
      for (let i = 0; i < layer.triangles * 9; i++) if (!Number.isFinite(pos[i])) throw new Error('not finite');
    }
  });
  it('is kicked out of the way', () => {
    const layer = new LitterLayer(source, 'medium');
    layer.update(0.016, 50, 1);
    const it = layer.drawn.find((i) => i.kind === 'cup' || i.kind === 'can' || i.kind === 'paper')!;
    const box = (): THREE.Vector3 => { layer.mesh!.geometry.computeBoundingBox(); return layer.mesh!.geometry.boundingBox!.getCenter(new THREE.Vector3()); };
    const before = Array.from((layer.mesh!.geometry.getAttribute('position').array as Float32Array).slice(0, layer.triangles * 9));
    box();
    for (let k = 0; k < 20; k++) layer.update(0.016, it.x - 0.6 + k * 0.05, it.z);
    const after = Array.from((layer.mesh!.geometry.getAttribute('position').array as Float32Array).slice(0, layer.triangles * 9));
    expect(after).not.toEqual(before);
  });
});

function stubLib(): IMaterialLibrary {
  const mk = (): THREE.Material => new THREE.MeshStandardMaterial();
  const cache = new Map<string, THREE.Material>();
  return { get(key, v = 0) { const k = `${key}:${v}`; let m = cache.get(k); if (!m) { m = mk(); cache.set(k, m); } return m; }, awning: mk, sign: mk, carPaint: mk, setNight: () => undefined } as IMaterialLibrary;
}
const segDist = (p: { x: number; z: number }, a: { x: number; z: number }, b: { x: number; z: number }): number => {
  const dx = b.x - a.x, dz = b.z - a.z, l2 = dx * dx + dz * dz;
  const t = l2 > 0 ? Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.z - a.z) * dz) / l2)) : 0;
  return Math.hypot(p.x - a.x - dx * t, p.z - a.z - dz * t);
};

describe('litter on the real map', () => {
  it('keeps off crossings, doors and the spawn, and stands where the map says', async () => {
    const rw = await buildRealWorld({ materials: stubLib(), rng: new Rng(7), tier: 'medium', lotSource: fileLotSource() });
    expect(rw.standIns.filter((s) => s.startsWith('litter'))).toEqual([]);
    const mesh = rw.group.getObjectByName('props:litter') as THREE.Mesh;
    expect(mesh).toBeTruthy();
    const make = (): LitterReal => {
      const r = new LitterReal({ net: rw.net, faces: blockFaces(rw.net, rw.derived), lots: () => rw.lots as RealLot[], crosswalks: rw.sidewalks.crosswalks, spots: () => [rw.spawn, ...Object.values(INTERIORS).map((d) => d.door)], tier: 'medium' });
      r.addFurniture(rw.props!.colliders);
      return r;
    };
    const a = make(), b = make();
    let total = 0, road = 0;
    for (const at of [rw.spawn, { x: 0, z: 0 }, { x: 300, z: -200 }]) {
      a.layer.rebuild(at.x, at.z);
      b.layer.rebuild(at.x, at.z);
      const items: LitterItem[] = a.layer.drawn;
      expect(b.layer.drawn).toEqual(items);
      expect(a.layer.triangles).toBeLessThanOrEqual(LITTER_BUDGET.medium.tris);
      total += items.length;
      for (const it of items) {
        if (rw.net.isOnRoad(it)) road++;
        for (const c of rw.sidewalks.crosswalks) if (Math.abs(c.a.x - it.x) < 40 && Math.abs(c.a.z - it.z) < 40) expect(segDist(it, c.a, c.b)).toBeGreaterThanOrEqual(CROSSING_CLEAR);
        expect(Math.hypot(it.x - rw.spawn.x, it.z - rw.spawn.z)).toBeGreaterThanOrEqual(SPOT_CLEAR);
        for (const l of rw.lots as RealLot[]) {
          if (l.type === 'vacant') continue;
          const m = { x: (l.frontA.x + l.frontB.x) / 2, z: (l.frontA.z + l.frontB.z) / 2 };
          if (Math.abs(m.x - it.x) > 4 || Math.abs(m.z - it.z) > 4) continue;
          expect(segDist(it, m, { x: m.x + l.outward.x * DOOR_CLEAR.out, z: m.z + l.outward.z * DOOR_CLEAR.out })).toBeGreaterThanOrEqual(DOOR_CLEAR.stoopHalf - 1e-6);
        }
      }
    }
    expect(total).toBeGreaterThan(500);
    expect(road).toBeGreaterThan(50);
    expect(rw.colliders.some((c) => c.id?.startsWith('litter'))).toBe(false);
  }, 900_000);
});
