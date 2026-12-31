/** ARCADEIN: the few facts of the arcade, three-free so tests and the door list can read them. */
export const ARCADE_NAME = 'LOST QUARTER';
export const ARCADE_OPEN = 12, ARCADE_CLOSE = 2;
/** open from noon until two in the morning */
export const arcadeOpenAt = (hour: number): boolean => { const h = ((hour % 24) + 24) % 24; return h >= ARCADE_OPEN || h < ARCADE_CLOSE; };
export const ARCADE_SHUT_TEXT = 'LOST QUARTER opens 12 noon to 2 AM';

export const QUARTER_ITEM = 'quarter';

/** what paying needs from the room (`SpotApi`) */
export interface Purse { spend(dollars: number): boolean; give(item: string, n?: number): void; take(item: string): boolean; say(text: string): void }

/**
 * One play: a quarter out of the pocket. With none, a dollar goes into the change machine first ($1 in, 4 quarters out: the wallet
 * only holds whole dollars). False, and nothing spent, when there is not even a dollar.
 */
export function payQuarter(p: Purse): boolean {
  if (p.take(QUARTER_ITEM)) return true;
  if (!p.spend(1)) { p.say('No quarters, and not a dollar to change.'); return false; }
  p.give(QUARTER_ITEM, 4);
  p.say('A dollar into the change machine: 4 quarters. One goes in the game.');
  return p.take(QUARTER_ITEM);
}
