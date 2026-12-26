/**
 * NPCLIFE: street people with affiliations, objectives, sayings and a memory of the player (docs/swarm/tasks/NPCLIFE.md).
 *
 * THE SWITCH. `NPC_LIFE_ON` is true on hosted and native builds since the owner's "merge everything go live" (26 Dec 2026); `VITE_NPCLIFE=0` builds without it, and the system
 * only ever loads on the hosted build (a single-file build has no room: about 40 kB free). Nothing here pulls the system in: the
 * module is a lazy file asked for by `TrafficSystem.startNpc`, so with the switch off nothing of it is fetched and no pedestrian
 * behaves differently. `?npclife=1` turns it on for one page of a hosted build (for looking before the switch goes on).
 */
// each variable is read by itself: reading import.meta.env whole would carry the host's build variables into the page (the release check looks for it)
export const NPC_LIFE_ON: boolean = import.meta.env?.VITE_NPCLIFE === '1' || (import.meta.env?.VITE_HOSTED === '1' && import.meta.env?.VITE_NPCLIFE !== '0');
const HOSTED: boolean = (import.meta as unknown as { env?: Record<string, string | undefined> }).env?.VITE_HOSTED === '1';
/** true when this build carries the system at all (as a lazy file nobody fetches while it is off): hosted, native and test runs, never the single file */
export const NPC_LIFE_BUILT: boolean = HOSTED || (import.meta as unknown as { env?: Record<string, string | undefined> }).env?.MODE === 'test';
/** Wanted for this page: the master switch, or `?npclife=1` for a look before it is switched on (`?npclife=0` turns it off). */
export function npcLifeWanted(search: string = typeof location === 'undefined' ? '' : location.search): boolean {
  const q = /[?&]npclife=([01])/.exec(search)?.[1];
  return q ? q === '1' : NPC_LIFE_ON;
}
