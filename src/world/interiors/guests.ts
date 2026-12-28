/**
 * A neutral hook: somebody from outside the room's own cast may be in a room. Whoever fills `roomGuests.current` puts the figure in,
 * moves it and takes it out. Empty by default, and then the rooms are as they were.
 */
import type { IMaterialLibrary } from '../types';
import type { InteriorId } from './defs';
import type { Beat, Room } from './rooms';

export interface RoomGuest {
  /** the player has arrived in `room` (the screen is still black) */
  enter(id: InteriorId, room: Room, materials: IMaterialLibrary): void;
  /** the player has gone: nothing of the guest's may stay in the room */
  leave(): void;
  /** every frame the player is in the room */
  update(dt: number, t: number, beat: Beat): void;
  /** the player has been let on the decks */
  booth(): void;
}

export const roomGuests: { current: RoomGuest | null } = { current: null };
