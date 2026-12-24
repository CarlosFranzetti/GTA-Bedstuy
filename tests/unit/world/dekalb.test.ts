/**
 * DEKALB: the shop rows stand on their lots, the sign atlas fits its canvas, and the four shops the owner named are there.
 */
import { describe, it, expect } from 'vitest';
import { LANDMARKS7, DEKALB_BUILDINGS, DEKALB_NORTH_Z, DEKALB_SOUTH_Z } from '@/world/landmarks/landmarks7';
import { atlasHeightUsed, atlasUv } from '@/world/landmarks/buildDekalb';
import { decodeLotTile } from '@/world/roadnet/lotTiles';
import { fileLotSource } from './helpers/lotSource';

const shops = [...DEKALB_BUILDINGS.values()].flat().flatMap((b) => b.shops);

describe('DeKalb Avenue shops', () => {
  it('has the four the owner named', () => {
    for (const n of ['Bravado Market', 'DeKale Market', 'Petiski Brasiski', 'Handy Kush Tush']) expect(shops.map((s) => s.name)).toContain(n);
  });
  it('the dispensary says it is for adults', () => {
    expect(shops.find((s) => s.trade === 'dispensary')!.tag).toContain('21+');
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
        expect(Math.abs(mid - lot.x), `${b.bbl} position`).toBeLessThan(1.5);
        expect(Math.abs((b.x1 - b.x0) - lot.lf!), `${b.bbl} frontage`).toBeLessThan(1.5);
        expect(b.x0).toBeGreaterThanOrEqual(Math.max(0, last - 0.25));
        expect(b.x1).toBeLessThanOrEqual(s.w + 0.01);
        last = b.x1;
      }
      expect(row.lots).toEqual(expect.arrayContaining(DEKALB_BUILDINGS.get(row.id)!.map((b) => b.bbl)));
    }
  });
});
