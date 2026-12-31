/**
 * COYOTTOIN: puts Coyotto's inside on the door list. Called by the street crowd (game/npc/crowd/crowd.ts) once the bar's front is up
 * and it knows where the wall and the door are: so only on the real map, only in hosted and desktop builds, and only with
 * `VITE_CROWD` on. `VITE_COYOTTOIN=0` leaves the door shut as it was and nothing of this in the build's first load.
 */
import { EVENT_ID, INTERIORS, INTERIOR_IDS, type DoorDef, type InteriorDef, type InteriorId } from '../defs';
import { COYOTTO_ID, COYOTTO_NAME, COYOTTO_SHUT_TEXT, ROOM, WC, WC1, WC1_ID, WC_ID, coyottoOpenAt } from './config';
import { buildCoyottoRoom } from './room';
import { buildCoyottoWc, buildCoyottoWc1 } from './wc';

export function installCoyottoIn(at: { x: number; z: number; outX: number; outZ: number }): void {
  const door: DoorDef = { x: at.x, z: at.z, outX: at.outX, outZ: at.outZ, radius: 2.0 };
  const bar: InteriorDef = { id: COYOTTO_ID, name: COYOTTO_NAME, origin: { ...ROOM.origin }, w: ROOM.w, d: ROOM.d, h: ROOM.h, sign: '', door, build: buildCoyottoRoom, hours: coyottoOpenAt, shut: COYOTTO_SHUT_TEXT };
  INTERIORS[COYOTTO_ID] = bar; EVENT_ID[COYOTTO_ID] = 'coyotto';
  INTERIORS[WC_ID] = { id: WC_ID, name: 'the big bathroom', origin: { ...WC.origin }, w: WC.w, d: WC.d, h: WC.h, sign: '', inner: true, door: { ...door }, build: buildCoyottoWc };
  INTERIORS[WC1_ID] = { id: WC1_ID, name: 'the bathroom', origin: { ...WC1.origin }, w: WC1.w, d: WC1.d, h: WC1.h, sign: '', inner: true, door: { ...door }, build: buildCoyottoWc1 };
  EVENT_ID[WC_ID] = 'coyotto:wc'; EVENT_ID[WC1_ID] = 'coyotto:wc1';
  if (!INTERIOR_IDS.includes(COYOTTO_ID)) (INTERIOR_IDS as InteriorId[]).push(COYOTTO_ID);
}

/** the door goes off the list again (the front was taken down) */
export function removeCoyottoIn(): void {
  const i = INTERIOR_IDS.indexOf(COYOTTO_ID);
  if (i >= 0) (INTERIOR_IDS as InteriorId[]).splice(i, 1);
}
