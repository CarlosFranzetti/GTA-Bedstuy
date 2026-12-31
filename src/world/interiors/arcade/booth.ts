/** ARCADE3: the change booth's corner (room frame), for the dressing, the colliders and the two people. Three-free. */
import { ROOM_W } from './layout';

export const BOOTH = { x0: -ROOM_W / 2 + 0.02, x1: -ROOM_W / 2 + 2.25, z0: 2.9, z1: 4.48 } as const;
/** ARCADE4: the prize shelf's middle, along the south wall beside the booth */
export const PRIZES_X = BOOTH.x1 + 1.45;
/** things of the dressing a body cannot walk through: [x, z, width, depth] (the booth, the prize shelf, the claw machine) */
export const DRESS_SOLIDS: ReadonlyArray<readonly [number, number, number, number]> = [
  [(BOOTH.x0 + BOOTH.x1) / 2, (BOOTH.z0 + BOOTH.z1) / 2, BOOTH.x1 - BOOTH.x0 + 0.1, BOOTH.z1 - BOOTH.z0 + 0.1],
  [PRIZES_X, BOOTH.z1 - 0.16, 1.8, 0.32],
  [ROOM_W / 2 - 0.42, -2.6, 0.82, 0.82],
];
