/**
 * SCHOOL: puts Sparrowhawk Elementary's lobby and gym on the door list. Called by the real map only (roadnet/realWorld.ts), so
 * the grid map and the single-file build never carry it. The door is the built main street door (`buildYardSchool`).
 */
import { EVENT_ID, INTERIORS, INTERIOR_IDS, type InteriorDef, type InteriorId, type SchoolInteriorId } from '../defs';
import { LANDMARKS } from '../../landmarks/landmarks';
import type { Room, RoomDeps } from '../rooms';
import { LOBBY, buildSchoolLobby } from './lobby';
import { GYM, buildSchoolGym } from './gym';

/** the middle of the four red leaves under the canopy, and the way out (north, to Kosciuszko St) */
export function schoolDoor(): { x: number; z: number; outX: number; outZ: number } {
  const s = LANDMARKS.find((r) => r.id === 'sparrowhawk-school')!.site;
  // as buildYardSchool: the street block runs from local x 45 to w - 1, its wall 2.6 m behind the lot line, 17 window bays, door in bay 8
  const u = 45 + 1.5 + (8.5 * (s.w - 1 - 45 - 3)) / 17, v = 2.6;
  return { x: s.ax + s.fx * u + s.nx * v, z: s.az + s.fz * u + s.nz * v, outX: -s.nx || 0, outZ: -s.nz || 0 };
}

const ROOMS: Array<[SchoolInteriorId, { origin: { x: number; z: number }; w: number; d: number; h: number }, (deps: RoomDeps) => Room]> = [
  ['school:lobby', LOBBY, buildSchoolLobby], ['school:gym', GYM, buildSchoolGym],
];

export function installSchool(): void {
  const door = { ...schoolDoor(), radius: 2.0 };
  for (const [id, r, build] of ROOMS) {
    const def: InteriorDef = { id, name: 'Sparrowhawk Elementary School', origin: { ...r.origin }, w: r.w, d: r.d, h: r.h, sign: '', build, door: { ...door }, inner: id !== 'school:lobby' };
    INTERIORS[id] = def; EVENT_ID[id] = id === 'school:lobby' ? 'sparrowhawk' : 'sparrowhawk:gym';
    if (!INTERIOR_IDS.includes(id)) (INTERIOR_IDS as InteriorId[]).push(id);
  }
}
