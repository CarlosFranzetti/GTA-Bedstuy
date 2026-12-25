/**
 * INSIDE2: puts Pistachio Arms on the door list: a lobby (its street door on the built middle house), the stair, the roof and the back
 * yard. Called by the real map only (roadnet/realWorld.ts), so the grid map and the single-file build never carry it.
 */
import { EVENT_ID, INTERIORS, INTERIOR_IDS, type ArmsInteriorId, type InteriorDef, type InteriorId } from '../defs';
import type { Room, RoomDeps } from '../rooms';
import { ARMS } from './geometry';
import { LOBBY, buildLobby } from './lobby';
import { STAIR, buildStair } from './stair';
import { ROOF, buildRoof } from './roof';
import { YARD, buildYard } from './yard';

const ROOMS: Array<[ArmsInteriorId, { origin: { x: number; z: number }; w: number; d: number; h: number }, (deps: RoomDeps) => Room]> = [
  ['arms:lobby', LOBBY, buildLobby], ['arms:stair', STAIR, buildStair], ['arms:roof', ROOF, buildRoof], ['arms:yard', YARD, buildYard],
];

export function installArms(): void {
  const door = { x: ARMS.door.x, z: ARMS.door.z, outX: 0, outZ: 1, radius: 2.0 };
  for (const [id, r, build] of ROOMS) {
    const def: InteriorDef = { id, name: 'Pistachio Arms', origin: { ...r.origin }, w: r.w, d: r.d, h: r.h, sign: '', build, door: { ...door }, inner: id !== 'arms:lobby' };
    INTERIORS[id] = def; EVENT_ID[id] = id === 'arms:lobby' ? 'pistachio-arms' : `pistachio-arms:${id.slice(5)}`;
    if (!INTERIOR_IDS.includes(id)) (INTERIOR_IDS as InteriorId[]).push(id);
  }
}
