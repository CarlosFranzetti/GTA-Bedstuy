/** ARCADE3: the change booth's corner (room frame), for the dressing, the colliders and the two people. Three-free. */
export const BOOTH = { x0: -5.98, x1: -3.75, z0: 2.9, z1: 4.48 } as const;
/** things of the dressing a body cannot walk through: [x, z, width, depth] (the booth, the prize shelf, the claw machine) */
export const DRESS_SOLIDS: ReadonlyArray<readonly [number, number, number, number]> = [
  [(BOOTH.x0 + BOOTH.x1) / 2, (BOOTH.z0 + BOOTH.z1) / 2, BOOTH.x1 - BOOTH.x0 + 0.1, BOOTH.z1 - BOOTH.z0 + 0.1],
  [-2.3, BOOTH.z1 - 0.16, 1.8, 0.32],
  [5.58, -2.6, 0.82, 0.82],
];
