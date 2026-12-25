/**
 * INSIDE1: puts the DeKalb shops you can walk into on the door list. Called by the real map only (roadnet/realWorld.ts), so the
 * grid map and the single-file build never carry them. The door positions come from the same lot data the fronts are built from.
 */
import { EVENT_ID, INTERIORS, INTERIOR_IDS, type InteriorDef, type InteriorId, type ShopInteriorId } from '../defs';
import { DEKALB_BUILDINGS, LANDMARKS7, doorSpan } from '../../landmarks/landmarks7';
import { BRAVADO, buildBravado } from './bravado';
import { KUSH, buildKush } from './kush';

const SHOPS = [
  { id: 'shop:bravado', site: 'bravado-market', shop: 'bravado', name: 'Bravado Market', event: 'bravado-market', room: BRAVADO, build: buildBravado },
  { id: 'shop:kush', site: 'brake-down-kush', shop: 'kush', name: 'Handy Kush Tush', event: 'handy-kush', room: KUSH, build: buildKush },
] as const;

/** the middle of a shop's glazed door on the built front, and the way out of it */
export function shopDoor(siteId: string, shopId: string): { x: number; z: number; outX: number; outZ: number } {
  const row = LANDMARKS7.find((r) => r.id === siteId)!;
  for (const b of DEKALB_BUILDINGS.get(siteId)!) {
    const total = b.shops.reduce((a, s) => a + (s.share ?? 1), 0);
    let x = b.x0;
    for (const sh of b.shops) {
      const w = ((b.x1 - b.x0) * (sh.share ?? 1)) / total;
      if (sh.id === shopId) {
        const { dx, dw } = doorSpan(shopId, x, x + w), lx = dx + dw / 2, s = row.site;
        return { x: s.ax + s.fx * lx, z: s.az + s.fz * lx, outX: -s.nx || 0, outZ: -s.nz || 0 };
      }
      x += w;
    }
  }
  throw new Error(`no shop ${shopId} at ${siteId}`);
}

export function installShops(): void {
  for (const s of SHOPS) {
    const id = s.id as ShopInteriorId;
    const def: InteriorDef = {
      id, name: s.name, origin: { ...s.room.origin }, w: s.room.w, d: s.room.d, h: s.room.h, sign: '', build: s.build,
      // the doorstep reaches 0.6 m behind the face; goods and ropes stand in front of it
      door: { ...shopDoor(s.site, s.shop), radius: 2.0 },
    };
    INTERIORS[id] = def; EVENT_ID[id] = s.event;
    if (!INTERIOR_IDS.includes(id)) (INTERIOR_IDS as InteriorId[]).push(id);
  }
}
