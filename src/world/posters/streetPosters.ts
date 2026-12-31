/**
 * POSTERS: where the posters are pasted on the real map, as one merged mesh (one draw). A place is given by a wall: a door on
 * the list (`u` metres to the viewer's right of it) or a plain wall plane. The app posters take an action-key spot in front.
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { appLinks, type AppId } from '@/game/appLinks';
import { groundAt } from '@/world/Ground';
import type { PosterId } from '@/textures/painters/ownerPosters';
import { posterGeometry, posterMaterial } from './posterSheet';
import { THROOP2_ON } from '@/world/landmarks/throop2Flag';

export interface Wall { x: number; z: number; outX: number; outZ: number }
export type WallName = 'club' | 'deli' | 'home' | 'coyotto' | 'plumbing' | 'church';
export interface Hung { wall: WallName; u: number; y: number; w: number; tilt: number; id: PosterId; /** metres proud of the wall */ off?: number }

/** the walls that are not doors: Coyotto's long blank run (Throop east), the plumbing shutters across from it, and the church's
 *  plywood site fence (THROOP2: St. Osric's frontage, its fence line at x -514.75, the street to the north) */
export const FIXED_WALLS: Record<'coyotto' | 'plumbing' | 'church', Wall> = {
  church: { x: -514.75, z: 504.32, outX: 0, outZ: -1 },
  coyotto: { x: 11, z: 147, outX: -1, outZ: 0 },
  plumbing: { x: -10.7, z: 150, outX: 1, outZ: 0 },
};

/** `y` is the middle of the sheet above the pavement */
export const HUNG: readonly Hung[] = [
  // `off` is measured in the running game: how far the house's face stands from the line its door is listed on
  // by Aftersloth's street door, dirty and crooked
  { wall: 'club', u: -2.25, y: 1.55, w: 0.86, tilt: 0.09, id: 'film', off: -1.14 },
  { wall: 'club', u: 1.65, y: 1.5, w: 0.86, tilt: -0.11, id: 'comic', off: -1.14 },
  { wall: 'club', u: 2.6, y: 1.62, w: 0.7, tilt: 0.05, id: 'repartee', off: -1.14 },
  // outside The Wax Museum
  { wall: 'deli', u: -2.9, y: 1.55, w: 0.76, tilt: -0.07, id: 'discogs', off: -0.19 },
  { wall: 'deli', u: -8.2, y: 1.45, w: 0.76, tilt: 0.1, id: 'film', off: -0.19 },
  // Coyotto's blank wall, running to the corner
  { wall: 'coyotto', u: 5.0, y: 1.6, w: 0.86, tilt: 0.06, id: 'discogs', off: 0.41 },
  { wall: 'coyotto', u: 6.05, y: 1.5, w: 0.8, tilt: -0.09, id: 'ranyc', off: 0.41 },
  { wall: 'coyotto', u: 7.0, y: 1.62, w: 0.8, tilt: 0.12, id: 'comic', off: 0.41 },
  // on the shutters across the street
  { wall: 'plumbing', u: -2.6, y: 1.5, w: 0.84, tilt: -0.08, id: 'repartee', off: 0.11 },
  { wall: 'plumbing', u: -1.6, y: 1.58, w: 0.84, tilt: 0.05, id: 'ranyc', off: 0.11 },
  { wall: 'plumbing', u: 2.7, y: 1.45, w: 0.84, tilt: 0.13, id: 'film', off: 0.11 },
  // THROOP2: pasted over each other's edges along the church's fence, between the two openings (u to the viewer's right)
  ...(THROOP2_ON ? ([[-7.4, 'film', 0.07], [-6.5, 'comic', -0.1], [-2.0, 'ranyc', 0.04], [-1.05, 'discogs', -0.06], [-0.1, 'film', 0.12], [5.6, 'comic', 0.08], [6.55, 'repartee', -0.05]] as const)
    .map(([u, id, tilt]): Hung => ({ wall: 'church', u, y: 1.35, w: 0.84, tilt, id, off: 0.03 })) : []),
  // near home
  { wall: 'home', u: 2.1, y: 1.55, w: 0.8, tilt: -0.06, id: 'repartee' },
  { wall: 'home', u: 3.05, y: 1.48, w: 0.8, tilt: 0.08, id: 'ranyc' },
];

const APP: Partial<Record<PosterId, AppId>> = { repartee: 'repartee', discogs: 'discogs', ranyc: 'ranyc' };

/** where a hung poster is, and the way it faces */
export function placeOf(h: Hung, walls: Record<WallName, Wall>): { x: number; z: number; y: number; outX: number; outZ: number } {
  const w = walls[h.wall], off = h.off ?? 0.035;
  const x = w.x + w.outZ * h.u + w.outX * off, z = w.z - w.outX * h.u + w.outZ * off;
  return { x, z, y: groundAt(x + w.outX * 0.5, z + w.outZ * 0.5) + h.y, outX: w.outX, outZ: w.outZ };
}

export function buildStreetPosters(doors: Record<'club' | 'deli' | 'home', Wall>): THREE.Mesh {
  const walls: Record<WallName, Wall> = { ...FIXED_WALLS, ...doors };
  const parts = HUNG.map((h, i) => {
    const p = placeOf(h, walls);
    const app = APP[h.id];
    // the spot is out on the pavement in front of the sheet, however far back the wall it is pasted on stands
    const front = 0.9 - Math.min(0, h.off ?? 0);
    if (app) appLinks.add(`street-${i}`, { app, x: p.x + p.outX * front, z: p.z + p.outZ * front, r: 0.95 });
    const g = posterGeometry(h.id, h.w, h.tilt);
    g.rotateY(Math.atan2(p.outX, p.outZ)); g.translate(p.x, p.y, p.z);
    return g;
  });
  const m = new THREE.Mesh(mergeGeometries(parts)!, posterMaterial());
  m.name = 'street-posters'; m.receiveShadow = true;
  parts.forEach((g) => g.dispose());
  return m;
}
