/**
 * STORES3: THE ONE INTERFACE BETWEEN THE SHOPS AND THE PLAYER'S FIGURE.
 *
 * Shops, prices and saves speak only of `Worn`: which catalogue item (`game/style/catalogue.ts`) is on in each slot. Turning
 * that into something drawn is the people model's business, in ONE place: `entities/models/styleSpec.ts`, which
 * `Player.restyle` calls. New people models replace that file (or `restyle`) and nothing else.
 */
export type StyleSlot = 'outfit' | 'top' | 'bottom' | 'shoes' | 'hat' | 'hair' | 'beard';
export type Worn = Partial<Record<StyleSlot, string>>;

/** `hat: BARE` hides whatever hat the clothes bring (the barber's chair) */
export const BARE = 'hat-none';

export const playerStyle: {
  worn: Worn;
  /** bumped whenever `worn` changes: the player compares it and re-dresses */
  version: number;
  /** standing at a shop mirror: where (world); he steps away and it ends */
  mirror: { x: number; z: number } | null;
} = { worn: {}, version: 0, mirror: null };

const key = (w: Worn): string => JSON.stringify(Object.entries(w).sort(([a], [b]) => (a < b ? -1 : 1)));

export function showStyle(worn: Worn): void {
  if (key(worn) === key(playerStyle.worn)) return;
  playerStyle.worn = { ...worn };
  playerStyle.version++;
}
