/** ARCADEIN: where things stand in the room (the arcade page's floor plan, arcade/src/room.ts and main.ts). Room frame: door in the south wall. */
export const ROOM_W = 16, ROOM_D = 9, ROOM_H = 2.9;
export const ORIGIN = { x: 3900, z: 3000 } as const;

export interface Slot { id: 'phonyix' | 'aass' | 'stab' | 'tadpole' | 'terry' | 'ld1' | 'ld2' | 'ld3' | 'ld4'; name: string; x: number; z: number; yaw: number; w: number }
export const CABINET_DEPTH = 0.97;
/** ARCADE4: nothing on a grid (the owner): a pair shoulder to shoulder, one pulled out askew, one alone in a corner, two facing */
export const CABINETS: readonly Slot[] = [
  // back wall: two rubbing shoulders, a gap, the wide one dragged out at an angle, another gap, STAB
  { id: 'phonyix', name: 'PHONYIX', x: -2.88, z: -4.36, yaw: -0.06, w: 0.68 },
  { id: 'terry', name: 'GET TERRY', x: -2.15, z: -4.36, yaw: 0.05, w: 0.7 },
  { id: 'aass', name: 'aasssMASTER', x: 0.75, z: -3.68, yaw: -0.43, w: 1.34 },
  { id: 'stab', name: 'STAB', x: 4.15, z: -4.34, yaw: -0.075, w: 1.34 },
  // alone, across the north-east corner
  { id: 'ld2', name: 'LASERDISC TWO', x: 7.08, z: -3.86, yaw: -Math.PI / 4, w: 0.7 },
  // west wall: a pair, far up toward the back
  { id: 'ld1', name: 'LASERDISC ONE', x: -7.86, z: -3.13, yaw: Math.PI / 2 + 0.05, w: 0.7 },
  { id: 'ld3', name: 'LASERDISC THREE', x: -7.8, z: -2.38, yaw: Math.PI / 2 - 0.07, w: 0.7 },
  // out on the floor, two facing each other, not quite square
  { id: 'tadpole', name: 'TADPOLE DASH', x: -5.55, z: 0.35, yaw: Math.PI / 2 - 0.12, w: 0.68 },
  { id: 'ld4', name: 'LASERDISC FOUR', x: -1.75, z: 0.75, yaw: -Math.PI / 2 - 0.05, w: 0.7 },
];
/** a point of a cabinet's own frame (x across, z toward the player), in the room */
export const cabinetPoint = (c: Slot, px: number, pz: number): { x: number; z: number } =>
  ({ x: c.x + px * Math.cos(c.yaw) + pz * Math.sin(c.yaw), z: c.z - px * Math.sin(c.yaw) + pz * Math.cos(c.yaw) });
/** ARCADE4: a cabinet's footprint as square boxes [x, z, width, depth]: one when it stands square, several small ones when askew */
export function cabinetBoxes(c: Slot): Array<[number, number, number, number]> {
  const askew = Math.abs(Math.sin(2 * c.yaw)) > 0.3, nx = askew ? Math.ceil(c.w / 0.17) : 1, nz = askew ? 6 : 1, out: Array<[number, number, number, number]> = [];
  for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++) {
    const pts = [0, 1].flatMap((a) => [0, 1].map((b) => cabinetPoint(c, -c.w / 2 + ((i + a) * c.w) / nx, ((k + b) * CABINET_DEPTH) / nz)));
    const xs = pts.map((p) => p.x), zs = pts.map((p) => p.z), x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs);
    out.push([(x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0]);
  }
  return out;
}
/** the change machine, gumball machine, stool and bucket of the page's room: [x, z, width, depth] */
export const PROPS: ReadonlyArray<readonly [number, number, number, number]> = [[ROOM_W / 2 - 0.27, 1.6, 0.56, 0.68], [ROOM_W / 2 - 0.4, 0.55, 0.4, 0.4], [-3.35, -2.55, 0.34, 0.34], [3.35, 2.6, 0.32, 0.32]];
