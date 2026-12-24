/**
 * DEKALB: the shop rows stand on their lots, the sign atlas fits its canvas, and the four shops the owner named are there.
 */
import { describe, it, expect } from 'vitest';
import { LANDMARKS7, DEKALB_BUILDINGS, DEKALB_NORTH_Z, DEKALB_SOUTH_Z } from '@/world/landmarks/landmarks7';
import { atlasHeightUsed, atlasUv } from '@/world/landmarks/buildDekalb';
import * as THREE from 'three';
import { Rng } from '@/core/Rng';
import type { IMaterialLibrary } from '@/world/types';
import { decodeLotTile } from '@/world/roadnet/lotTiles';
import { fileLotSource } from './helpers/lotSource';

const shops = [...DEKALB_BUILDINGS.values()].flat().flatMap((b) => [...b.shops, ...(b.side ? [b.side.shop] : [])]);

describe('DeKalb Avenue shops', () => {
  it('has the four the owner named', () => {
    for (const n of ['Bravado Market', 'DeKale Market', 'Petiski Brasiski', 'Handy Kush Tush']) expect(shops.map((s) => s.name)).toContain(n);
  });
  it('the dispensary says it is for adults', () => {
    expect(shops.find((s) => s.trade === 'dispensary')!.tag).toContain('21+');
  });
  it('FRONTS: Troop Deli has its front on Throop where the first mission is given', () => {
    const b = [...DEKALB_BUILDINGS.values()].flat().find((x) => x.side)!, row = LANDMARKS7.find((r) => r.lots.includes(b.bbl))!;
    const spot = -55.9 - row.site.az; // along the side wall from the avenue
    expect(b.side!.shop.name).toContain('Troop Deli');
    expect(row.site.ax + b.x0).toBeCloseTo(10.7, 1); // the wall behind the spot (x = 8.4)
    expect(b.x0).toBe(0);
    expect(spot).toBeGreaterThan(b.side!.z0 + 2); expect(spot).toBeLessThan(b.side!.z1 - 2);
    expect(b.side!.z1).toBeLessThan(b.depth);
  });
  it('the sign atlas fits its canvas and every shop has a board', () => {
    expect(atlasHeightUsed()).toBeLessThanOrEqual(2048);
    for (const s of shops) for (const v of atlasUv(`f:${s.id}`)) { expect(v).toBeGreaterThanOrEqual(0); expect(v).toBeLessThanOrEqual(1); }
    expect(new Set(shops.map((s) => s.id)).size).toBe(shops.length);
  });
  it('every building stands on its own tax lot, on the avenue side the lot is on', async () => {
    const src = fileLotSource();
    const idx = await src.index();
    const lots = new Map<string, { x: number; z: number; lf: number | null }>();
    for (const key of Object.keys(idx.tiles)) for (const l of decodeLotTile(await src.tile(key)).lots) lots.set(l.bbl, l);
    for (const row of LANDMARKS7) {
      const s = row.site;
      const north = s.nz < 0;
      expect(s.az).toBe(north ? DEKALB_NORTH_Z : DEKALB_SOUTH_Z);
      let last = -1;
      for (const b of DEKALB_BUILDINGS.get(row.id)!) {
        const lot = lots.get(b.bbl)!;
        expect(lot, b.bbl).toBeTruthy();
        expect(lot.z < -82.4, `${b.bbl} side`).toBe(north);
        const mid = s.ax + s.fx * (b.x0 + b.x1) / 2;
        expect(Math.abs(mid - lot.x), `${b.bbl} position`).toBeLessThan(20);
        expect(b.x0).toBeGreaterThanOrEqual(Math.max(0, last - 0.25));
        expect(b.x1).toBeLessThanOrEqual(s.w + 0.01);
        last = b.x1;
      }
      expect(row.lots).toEqual(expect.arrayContaining(DEKALB_BUILDINGS.get(row.id)!.map((b) => b.bbl)));
    }
  });
  it('no generic building stands inside a shop building', async () => {
    const mk = (n: string): THREE.Material => { const m = new THREE.MeshBasicMaterial(); m.name = n; return m; };
    const lib = { get: (k: string) => mk(k), awning: () => mk('a'), sign: () => mk('s'), carPaint: () => mk('p'), setNight: () => undefined } as unknown as IMaterialLibrary;
    const { buildRealWorld } = await import('@/world/roadnet/realWorld');
    const rw = await buildRealWorld({ materials: lib, rng: new Rng(7), tier: 'low', warmMs: 0, lotSource: fileLotSource() });
    const generic: Array<{ bbl: string; x0: number; x1: number; z0: number; z1: number }> = [];
    for (const c of rw.streamer!.chunks.values()) for (const l of c.lots as unknown as Array<{ bbl: string; poly: Array<{ x: number; z: number }> }>) {
      const xs = l.poly.map((q) => q.x), zs = l.poly.map((q) => q.z);
      generic.push({ bbl: l.bbl, x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs) });
    }
    const hits: string[] = [];
    for (const row of LANDMARKS7) for (const b of DEKALB_BUILDINGS.get(row.id)!) {
      const s = row.site;
      const e0 = s.ax + s.fx * b.x0, e1 = s.ax + s.fx * b.x1;
      const z0 = s.nz > 0 ? s.az : s.az - b.depth, z1 = s.nz > 0 ? s.az + b.depth : s.az;
      for (const g of generic) {
        const ox = Math.min(Math.max(e0, e1), g.x1) - Math.max(Math.min(e0, e1), g.x0);
        const oz = Math.min(z1, g.z1) - Math.max(z0, g.z0);
        if (ox > 0.8 && oz > 0.8) hits.push(`${b.bbl} overlaps ${g.bbl} ${ox.toFixed(1)} x ${oz.toFixed(1)}`);
      }
    }
    expect(hits).toEqual([]);
  }, 900000);
});
