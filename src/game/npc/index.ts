/**
 * NPCLIFE: street people with affiliations, objectives, sayings and a memory of the player (docs/swarm/tasks/NPCLIFE.md).
 *
 * THE SWITCH. `NPC_LIFE_ON` is true on hosted and native builds since the owner's "merge everything go live" (26 Dec 2026); `VITE_NPCLIFE=0` builds without it, and the system
 * only ever loads on the hosted build (a single-file build has no room: about 40 kB free). Nothing here pulls the system in: the
 * module is a lazy file asked for by `TrafficSystem.startNpc`, so with the switch off nothing of it is fetched and no pedestrian
 * behaves differently. `?npclife=1` turns it on for one page of a hosted build (for looking before the switch goes on).
 */
const ENV = (import.meta as unknown as { env?: Record<string, string | undefined> }).env;
export const NPC_LIFE_ON: boolean = ENV?.VITE_NPCLIFE === '1' || (ENV?.VITE_HOSTED === '1' && ENV?.VITE_NPCLIFE !== '0');
const HOSTED: boolean = (import.meta as unknown as { env?: Record<string, string | undefined> }).env?.VITE_HOSTED === '1';
/** true when this build carries the system at all (as a lazy file nobody fetches while it is off): hosted, native and test runs, never the single file */
export const NPC_LIFE_BUILT: boolean = HOSTED || (import.meta as unknown as { env?: Record<string, string | undefined> }).env?.MODE === 'test';
/** Wanted for this page: the master switch, or `?npclife=1` for a look before it is switched on (`?npclife=0` turns it off). */
export function npcLifeWanted(search: string = typeof location === 'undefined' ? '' : location.search): boolean {
  const q = /[?&]npclife=([01])/.exec(search)?.[1];
  return q ? q === '1' : NPC_LIFE_ON;
}
