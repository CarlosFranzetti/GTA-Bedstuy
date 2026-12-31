/**
 * CLUB2: the Aftersloth floor on the realistic bodies. A neutral hook with no imports from that path: `entities/models/rocketClub.ts`
 * fills it in when the realistic people run (never on phones, never for Classic), and then the room takes its crowd from here.
 */
import type { HumanModel } from '@/entities/models/humanModel';

export interface ClubFolk {
  /** how many on the floor and along the wall */
  readonly floor: number;
  readonly wall: number;
  /** the player has come in: ask for the dressed bodies that are not held */
  ask(): void;
  /**
   * The person for place `i`, or null: their body is still on its way (try again). `waited` is seconds since the player came in;
   * after a while somebody from the loaded crowd stands in. `taken` is who is in the room already.
   * CLUB4: places from `floor + wall` on are the patrons and the rest: any loaded adult, a body twice over if it comes to that.
   */
  make(i: number, waited: number, taken: ReadonlySet<string>): HumanModel | null;
  /** the player has gone: what `ask` asked for is let go */
  done(): void;
}
export const clubFolk: { current: ClubFolk | null } = { current: null };
