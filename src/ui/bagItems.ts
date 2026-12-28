/**
 * CLUB2: things in the bag that can be looked at again. Whoever gives the player such a thing puts it here; the pause menu's STATS tab
 * shows a row for each one that is held. No other module needs to be loaded for this.
 */
export interface BagItem { label: string; desc: string; has(): boolean; open(): void }
export const bagItems = new Map<string, BagItem>();
/** set while something is held up over the menu: the menu then takes no input of its own */
export const bagView: { close: (() => void) | null } = { close: null };
