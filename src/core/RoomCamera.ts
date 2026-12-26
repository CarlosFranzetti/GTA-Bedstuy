/**
 * INSIDE1: the camera of a room you walk into. Low and close behind the player, inside the walls, under the ceiling, and pulled
 * in before a tall shelf can get between. Pure numbers (no three.js): the outdoor rig in Camera.ts is not touched. A room
 * describes itself with a RoomCamSpec; Interiors publishes it in `roomCam.current` while the player is inside.
 */
export interface RoomBlocker { x: number; z: number; w: number; d: number; top: number }

export interface RoomCamSpec {
  /** inside faces of the room (world once published) */
  minX: number; maxX: number; minZ: number; maxZ: number;
  ceil: number;
  /** metres behind the player, lens height, height of the point looked at */
  dist: number; height: number; look: number; fov: number;
  /** shelves, coolers, partitions: anything the lens must not pass through */
  blockers: RoomBlocker[];
  /** INSIDE2: height of the floor under (x, z) in the world (a roof, a stair); `height`, `look`, `ceil` are measured from it */
  floorAt?: (x: number, z: number) => number;
  /** INSIDE2: a roof's edges: near one and facing out over it, the lens rises and looks down at the street */
  peek?: { minX: number; maxX: number; minZ: number; maxZ: number };
}

export interface RoomLens {
  x: number; y: number; z: number; lx: number; ly: number; lz: number;
  /** smoothed pivot and reach */
  px: number; pz: number; reach: number; tx: number; tz: number;
  /** look up or down (rad), and the turn the rig wants to make back behind the walking player this frame */
  tilt: number; yawStep: number;
  /** the smoothed floor height under the player */
  floor: number;
}

/** STORES3: `mirror`, a fixed lens (world) that replaces the following one while the player stands at a shop mirror. */
export const roomCam: { current: RoomCamSpec | null; mirror: { x: number; y: number; z: number; lx: number; ly: number; lz: number } | null } = { current: null, mirror: null };

export const WALL_GAP = 0.3, SHELF_GAP = 0.22;
const MIN_NEAR = 1.3;

export function newRoomLens(): RoomLens { return { x: 0, y: 2, z: 0, lx: 0, ly: 1, lz: 0, px: 0, pz: 0, reach: 0, tx: 0, tz: 0, tilt: 0, yawStep: 0, floor: 0 }; }

/** a room's spec given in its own frame, moved to where the room stands */
export function offsetRoomCam(s: RoomCamSpec, ox: number, oz: number): RoomCamSpec {
  const floor = s.floorAt, p = s.peek;
  return { ...s, floorAt: floor && ((x, z) => floor(x - ox, z - oz)), peek: p && { minX: p.minX + ox, maxX: p.maxX + ox, minZ: p.minZ + oz, maxZ: p.maxZ + oz }, minX: s.minX + ox, maxX: s.maxX + ox, minZ: s.minZ + oz, maxZ: s.maxZ + oz, blockers: s.blockers.map((b) => ({ ...b, x: b.x + ox, z: b.z + oz })) };
}

/** distance from (x, z) along the unit (dx, dz) at which the ray enters the box grown by SHELF_GAP, or Infinity (also when it starts inside) */
function enter(b: RoomBlocker, x: number, z: number, dx: number, dz: number): number {
  let t0 = -Infinity, t1 = Infinity;
  for (const [o, d, c, half] of [[x, dx, b.x, b.w / 2 + SHELF_GAP], [z, dz, b.z, b.d / 2 + SHELF_GAP]]) {
    if (Math.abs(d) < 1e-9) { if (Math.abs(o - c) >= half) return Infinity; continue; }
    const a = (c - half - o) / d, e = (c + half - o) / d;
    t0 = Math.max(t0, Math.min(a, e)); t1 = Math.min(t1, Math.max(a, e));
  }
  if (t1 < t0 || t1 < 0) return Infinity;
  return t0 < 0 ? Infinity : t0;
}

/** how far back from the pivot the lens may go along (dx, dz) */
export function roomReach(s: RoomCamSpec, x: number, z: number, dx: number, dz: number): number {
  let r = s.dist;
  if (dx > 1e-6) r = Math.min(r, (s.maxX - WALL_GAP - x) / dx); else if (dx < -1e-6) r = Math.min(r, (s.minX + WALL_GAP - x) / dx);
  if (dz > 1e-6) r = Math.min(r, (s.maxZ - WALL_GAP - z) / dz); else if (dz < -1e-6) r = Math.min(r, (s.minZ + WALL_GAP - z) / dz);
  for (const b of s.blockers) {
    const t = enter(b, x, z, dx, dz);
    if (t >= r) continue;
    // the line of sight falls from the lens to the pivot: a low shelf under it blocks nothing
    if (s.look + (s.height - s.look) * (t / s.dist) < b.top + 0.15) r = t;
  }
  return Math.max(0, r);
}

export function stepRoomCamera(s: RoomCamSpec, l: RoomLens, dt: number, tx: number, tz: number, yaw: number, heading: number, recentre: boolean, cut: boolean): void {
  if (roomCam.mirror) { const m = roomCam.mirror; l.x = m.x; l.y = m.y; l.z = m.z; l.lx = m.lx; l.ly = m.ly; l.lz = m.lz; l.tx = tx; l.tz = tz; l.px = tx; l.pz = tz; l.yawStep = 0; return; }
  const moved = cut ? 0 : Math.hypot(tx - l.tx, tz - l.tz) / Math.max(dt, 1e-4);
  l.tx = tx; l.tz = tz;
  const k = cut ? 1 : 1 - Math.exp(-14 * dt);
  l.px += (tx - l.px) * k; l.pz += (tz - l.pz) * k;
  const fx = Math.sin(yaw), fz = -Math.cos(yaw);
  const free = roomReach(s, l.px, l.pz, -fx, -fz);
  // in at once (never through anything), out again gently
  l.reach = cut || free < l.reach ? free : l.reach + (free - l.reach) * (1 - Math.exp(-4 * dt));
  const squeeze = Math.max(0, 1 - l.reach / MIN_NEAR); // no room behind: rise and look down over the head
  l.x = l.px - fx * l.reach; l.z = l.pz - fz * l.reach;
  l.y = Math.min(s.ceil - 0.2, s.height + (s.ceil - 0.2 - s.height) * squeeze);
  l.lx = l.px + fx * 0.7; l.lz = l.pz + fz * 0.7;
  l.ly = s.look - Math.tan(l.tilt) * s.dist - squeeze * 0.35;
  if (s.peek) {
    const p = s.peek, at = (d: number, facing: number): number => Math.max(0, 1 - Math.max(0, d) / 2.2) * Math.max(0, facing);
    const over = Math.max(at(p.maxZ - l.pz, fz), at(l.pz - p.minZ, -fz), at(p.maxX - l.px, fx), at(l.px - p.minX, -fx));
    l.y += 1.0 * over; l.ly -= 2.4 * over;
  }
  if (s.floorAt) {
    const base = s.floorAt(l.px, l.pz);
    l.floor = cut ? base : l.floor + (base - l.floor) * (1 - Math.exp(-8 * dt));
    l.y += l.floor; l.ly += l.floor;
  }
  let d = heading - yaw;
  d = Math.atan2(Math.sin(d), Math.cos(d));
  l.yawStep = recentre && moved > 0.6 && moved < 20 && Math.abs(d) < 1.9 ? d * (1 - Math.exp(-1.6 * dt)) : 0;
}
