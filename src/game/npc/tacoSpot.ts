/** STREET2: where the taco truck stands (no imports beyond types: the street-trash clearing reads it without loading the truck). */
import type { Vec2 } from '@/core/Math2';

/** the east kerb of Throop beside Coyotto's forecourt, north of its awning and of the photo shoot's spot (friendsShoot.ts, z 139.5); the nose points with the one-way traffic (-z) */
export const TRUCK = { x: 4.78, z: 134.2, halfW: 1.17, halfL: 3.18 } as const;
/** where a customer stands, on the pavement at the window */
export const WINDOW_SPOT: Vec2 = { x: 6.55, z: TRUCK.z + 0.9 };
/** by the window: kept clear of loose litter and bags */
export const TACO_CLEAR: readonly Vec2[] = [{ x: 6.8, z: TRUCK.z + 0.9 }, { x: 6.8, z: TRUCK.z - 1.2 }];
