/**
 * BUGS26: the elevated line (deck, columns, stations, trains: about 47k triangles) was drawn through the walls of the walk-in rooms,
 * which stand kilometres off the map. It is switched off while the player is in such a room. A room built where its door is (the
 * Arms roof and yard) looks out on the real street, so there the line stays.
 */
import * as THREE from 'three';
import type { InteriorDef } from './defs';

/** the groups that hold outdoor train structure: the real map's line and trains, the grid map's whole transit layer */
export const TRAIN_GROUPS: readonly string[] = ['el:real', 'trains-real', 'transit'];
/** a room whose origin is farther than this from its own door is not on the street (m) */
export const OFF_MAP_M = 300;

export const offMap = (def: InteriorDef): boolean => Math.hypot(def.origin.x - def.door.x, def.origin.z - def.door.z) > OFF_MAP_M;

/** Hides the train groups under `scene`'s whole tree; the returned call puts each back as it was. */
export function hideTrains(scene: THREE.Object3D): () => void {
  let top = scene;
  while (top.parent) top = top.parent;
  const was: Array<[THREE.Object3D, boolean]> = [];
  for (const name of TRAIN_GROUPS) {
    const o = top.getObjectByName(name);
    if (o) { was.push([o, o.visible]); o.visible = false; }
  }
  return () => { for (const [o, v] of was) o.visible = v; };
}
