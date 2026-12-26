/**
 * INSIDE1 and 3: puts the shops you can walk into, and the Mossbell church, on the door list. Called by the real map only (roadnet/realWorld.ts), so the
 * grid map and the single-file build never carry them. The door positions come from the same lot data the fronts are built from.
 */
import { EVENT_ID, INTERIORS, INTERIOR_IDS, type InteriorDef, type InteriorId, type ShopInteriorId } from '../defs';
import { DEKALB_BUILDINGS, LANDMARKS7, doorSpan } from '../../landmarks/landmarks7';
import { BRAVADO, buildBravado } from './bravado';
import { KUSH, buildKush } from './kush';
import { LAUNDRY, buildLaundry } from './laundry';
import { TAKEOUT, buildTakeout } from './takeout';
import { DEKALE, buildDekale } from './dekale';
import { PETISKI, buildPetiski } from './petiski';
import { CHURCH, buildChurch } from './church';
import { LANDMARKS6 } from '../../landmarks/landmarks6';
import { RETAIL, buildRetail, type RetailId } from './retail';

const SHOPS = [
  { id: 'shop:bravado', site: 'bravado-market', shop: 'bravado', name: 'Bravado Market', event: 'bravado-market', room: BRAVADO, build: buildBravado },
  { id: 'shop:kush', site: 'brake-down-kush', shop: 'kush', name: 'Handy Kush Tush', event: 'handy-kush', room: KUSH, build: buildKush },
  { id: 'shop:laundry', site: 'hollar-row', shop: 'spin', name: 'Loads of Regret Laundry', event: 'loads-of-regret', room: LAUNDRY, build: buildLaundry },
  { id: 'shop:takeout', site: 'brake-down-kush', shop: 'tenmin', name: 'Ten More Minutes Kitchen', event: 'ten-more-minutes', room: TAKEOUT, build: buildTakeout },
  { id: 'shop:dekale', site: 'dekale-market', shop: 'dekale', name: 'DeKale Market', event: 'dekale-market', room: DEKALE, build: buildDekale },
  { id: 'shop:petiski', site: 'petiski-brasiski', shop: 'petiski', name: 'Petiski Brasiski', event: 'petiski-brasiski', room: PETISKI, build: buildPetiski },
] as const;

/** STORES3: the six with one builder (`retail.ts`): [room, the landmark row and shop whose glazed door it is entered by] */
const RETAIL_DOORS: Array<[RetailId, string, string]> = [
  ['hype', 'dough-row', 'hype'], ['cardigan', 'rocko-corner', 'cardigan'], ['crease', 'hollar-row', 'crease'],
  ['screws', 'dough-row', 'screws'], ['fade', 'blaze-row', 'chopper'], ['battery', 'hollar-row', 'diaz'],
];

/** the church's own double doors, on the north face of the wing that grows out of the folded roof (`buildFoldedChurch`: face north(2.6, 12.5, 7.6), u 3.6) */
export function churchDoor(): { x: number; z: number; outX: number; outZ: number } {
  const s = LANDMARKS6.find((r) => r.id === 'mossbell-church')!.site, u = 6.2, v = 7.6;
  return { x: s.ax + s.fx * u + s.nx * v, z: s.az + s.fz * u + s.nz * v, outX: -s.nx || 0, outZ: -s.nz || 0 };
}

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

function add(def: InteriorDef, event: string): void {
  INTERIORS[def.id] = def; EVENT_ID[def.id] = event;
  if (!INTERIOR_IDS.includes(def.id)) (INTERIOR_IDS as InteriorId[]).push(def.id);
}

export function installShops(): void {
  for (const s of SHOPS) {
    const id = s.id as ShopInteriorId;
    const def: InteriorDef = {
      id, name: s.name, origin: { ...s.room.origin }, w: s.room.w, d: s.room.d, h: s.room.h, sign: '', build: s.build,
      // the doorstep reaches 0.6 m behind the face; goods and ropes stand in front of it
      door: { ...shopDoor(s.site, s.shop), radius: 2.0 },
    };
    add(def, s.event);
  }
  for (const [rid, site, shop] of RETAIL_DOORS) {
    const r = RETAIL[rid], name = DEKALB_BUILDINGS.get(site)!.flatMap((b) => b.shops).find((s) => s.id === shop)!.name;
    add({ id: `shop:${rid}`, name, origin: { ...r.origin }, w: r.w, d: r.d, h: r.h, sign: '', build: (deps) => buildRetail(deps, rid), door: { ...shopDoor(site, shop), radius: 2.0 } }, `shop-${rid}`);
  }
  const c = CHURCH;
  add({ id: 'shop:church', name: 'Mossbell Christian Fellowship', origin: { ...c.origin }, w: c.w, d: c.d, h: c.h, sign: '', build: buildChurch, door: { ...churchDoor(), radius: 2.0 } }, 'mossbell');
}
