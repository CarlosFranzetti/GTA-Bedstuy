/**
 * ARCADEIN: puts LOST QUARTER on the door list: Throop's west side just up from Coyotto's corner, on tax lot 3017910048 (the lot
 * book has it vacant; the city builds a house there, front wall at x = -10.7), next door to Pretzel Plumbing Supply (3017910049). Called by the real map only (roadnet/realWorld.ts), and only in hosted
 * and desktop builds with `VITE_ARCADE` not 0, so the grid map and the single-file build never carry it.
 */
import { EVENT_ID, INTERIORS, INTERIOR_IDS, type InteriorDef, type InteriorId } from '../defs';
import { ARCADE_NAME, ARCADE_SHUT_TEXT, arcadeOpenAt } from '@/game/arcade/config';
import { buildArcadeFront } from './front';
import { buildArcadeRoom } from './room';
import { ORIGIN, ROOM_D, ROOM_H, ROOM_W } from './layout';

export const ARCADE_DOOR = { x: -10.7, z: 138.2, outX: 1, outZ: 0, radius: 2.0 } as const;

export function installArcade(): void {
  const def: InteriorDef = {
    id: 'arcade', name: ARCADE_NAME, origin: { ...ORIGIN }, w: ROOM_W, d: ROOM_D, h: ROOM_H, sign: '', door: { ...ARCADE_DOOR },
    build: buildArcadeRoom, front: buildArcadeFront, hours: arcadeOpenAt, shut: ARCADE_SHUT_TEXT,
  };
  INTERIORS.arcade = def; EVENT_ID.arcade = 'last-quarter';
  if (!INTERIOR_IDS.includes('arcade')) (INTERIOR_IDS as InteriorId[]).push('arcade');
}
