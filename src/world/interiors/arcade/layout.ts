/** ARCADEIN: where things stand in the room (the arcade page's floor plan, arcade/src/room.ts and main.ts). Room frame: door in the south wall. */
export const ROOM_W = 12, ROOM_D = 9, ROOM_H = 2.9;
export const ORIGIN = { x: 3900, z: 3000 } as const;

export interface Slot { id: 'phonyix' | 'aass' | 'stab' | 'tadpole' | 'terry' | 'ld1' | 'ld2'; name: string; x: number; z: number; yaw: number; w: number }
export const CABINET_DEPTH = 0.97;
export const CABINETS: readonly Slot[] = [
  { id: 'phonyix', name: 'PHONYIX', x: -1.85, z: -4.36, yaw: 0.2, w: 0.68 },
  { id: 'aass', name: 'aasssMASTER', x: 1.15, z: -4.36, yaw: -0.16, w: 1.34 },
  { id: 'stab', name: 'STAB', x: 3.7, z: -4.3, yaw: -0.4, w: 1.34 },
  // ARCADE2: the three dead machines of the left wall are live, and a fourth stands beside them
  { id: 'ld2', name: 'LASERDISC TWO', x: -5.86, z: -3.2, yaw: Math.PI / 2 + 0.07, w: 0.7 },
  { id: 'tadpole', name: 'TADPOLE DASH', x: -5.86, z: -1.55, yaw: Math.PI / 2 - 0.08, w: 0.68 },
  { id: 'terry', name: 'GET TERRY', x: -5.86, z: 0.15, yaw: Math.PI / 2 + 0.05, w: 0.7 },
  { id: 'ld1', name: 'LASERDISC ONE', x: -5.86, z: 1.85, yaw: Math.PI / 2 - 0.06, w: 0.7 },
];
/** a point of a cabinet's own frame (x across, z toward the player), in the room */
export const cabinetPoint = (c: Slot, px: number, pz: number): { x: number; z: number } =>
  ({ x: c.x + px * Math.cos(c.yaw) + pz * Math.sin(c.yaw), z: c.z - px * Math.sin(c.yaw) + pz * Math.cos(c.yaw) });
/** the change machine, gumball machine, stool and bucket of the page's room: [x, z, width, depth] */
export const PROPS: ReadonlyArray<readonly [number, number, number, number]> = [[5.73, 1.6, 0.56, 0.68], [5.6, 0.55, 0.4, 0.4], [-3.35, -2.55, 0.34, 0.34], [3.35, 2.6, 0.32, 0.32]];
