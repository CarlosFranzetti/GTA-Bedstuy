/** INSIDE2: the back yard the landmark already built, fenced all round: reached through the lobby's back door. No model of its own. */
import * as THREE from 'three';
import type { Room, Spot } from '../rooms';
import { ARMS, BASE_Y } from './geometry';

const Yd = ARMS.yard;
export const YARD = { origin: { x: (Yd.minX + Yd.maxX) / 2, z: (Yd.minZ + Yd.maxZ) / 2 }, w: Yd.maxX - Yd.minX, d: Yd.maxZ - Yd.minZ, h: 3 } as const;

export function buildYard(): Room {
  const { w, d, origin } = YARD;
  // the middle house's back door, a step's width out from the wall
  const door = { x: ARMS.yardDoorX - origin.x, z: d / 2 - 1.0 };
  const spots: Spot[] = [{ id: 'inside', kind: 'go', x: door.x, z: door.z + 0.2, r: 1.1, label: 'Back inside', to: 'arms:lobby', at: { x: 1.0, z: -1.6, heading: Math.PI } }];
  const group = new THREE.Group(); group.name = 'interior-arms-yard';
  return {
    id: 'arms:yard', group, spawn: { x: door.x, z: door.z - 2.0, heading: 0 }, dancers: 0, spots,
    camera: { minX: -w / 2, maxX: w / 2, minZ: -d / 2 + 0.1, maxZ: d / 2, ceil: 8, dist: 3.2, height: 2.6, look: 1.3, fov: 66, blockers: [], floorAt: () => BASE_Y },
    update() { /* the yard is the street world */ },
  };
}
