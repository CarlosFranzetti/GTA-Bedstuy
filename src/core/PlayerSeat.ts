/**
 * INSIDE4: where the player is sitting, or null. A room's seat spot sets it (world/interiors/Interiors.ts) and clears it when he
 * leaves or is moved; entities/Player.ts draws the figure there and clears it when he asks to move. The body itself stays where
 * he stood to sit, so physics, camera and saves know nothing about it.
 */
export interface Seat {
  /** hips, world metres */
  x: number; z: number;
  /** the way the sitter looks (rad, 0 = north) */
  heading: number;
  /** top of the seat over the floor (m) */
  y: number;
}

export const playerSeat: { current: Seat | null } = { current: null };
