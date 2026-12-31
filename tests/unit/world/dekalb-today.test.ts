/** DEKALB3 (31 Dec): the new fronts hold together, Petiski's street door stays shut and nothing new stands on a walk. */
import { describe, expect, it } from 'vitest';
import { DEKALB_TODAY_RUNS, DEKALB_TODAY_SITES } from '@/world/landmarks/facadeKit/dekalbToday';
import { validateFacade } from '@/world/landmarks/facadeKit/record';
import { validateFront } from '@/world/landmarks/facadeKit/front';
import { DEKALB_TODAY_ON, FACADE_RUNS } from '@/world/landmarks/facadeKit/runs';
import { LANDMARKS7, DEKALB_SOUTH_Z } from '@/world/landmarks/landmarks7';
import { INTERIORS } from '@/world/interiors/defs';
import { installShops } from '@/world/interiors/shops/install';
import { shutPetiskiStreetDoor } from '@/world/interiors/shops/petiski';

describe('DEKALB3', () => {
  it('every record can be built and every front lies on its building', () => {
    for (const run of Object.values(DEKALB_TODAY_RUNS)) for (const e of run) {
      expect(validateFacade(e.rec, e.lot)).toEqual([]);
      const h = (e.rec.storeyH as number[]).reduce((a, b) => a + b, 0);
      expect(validateFront(e.rec.front!, e.rec.width!, h + (e.rec.parapet ?? 0))).toEqual([]);
    }
  });
  it('the runs fill their sites, and the ones across the avenue stand behind the south building line', () => {
    expect(DEKALB_TODAY_ON).toBe(true);
    const rows = [...DEKALB_TODAY_SITES, LANDMARKS7.find((r) => r.id === 'petiski-brasiski')!];
    for (const r of rows) {
      const total = FACADE_RUNS[String(r.look.run)].reduce((a, e) => a + e.rec.width!, 0);
      expect(Math.abs(total - r.site.w), r.id).toBeLessThan(0.1);
    }
    for (const r of DEKALB_TODAY_SITES) expect(r.site.az).toBe(DEKALB_SOUTH_Z);
  });
  it('Petiski is shut from the street, with its line, once the real map has said so', () => {
    installShops(); shutPetiskiStreetDoor();
    const d = INTERIORS['shop:petiski'];
    expect([0, 9, 12, 20].some((h) => d.hours!(h))).toBe(false);
    expect(d.shut).toContain('shutter');
  });
});
