/**
 * NPCLIFE: street people with affiliations, objectives, sayings and a memory of the player (docs/swarm/tasks/NPCLIFE.md).
 *
 * THE SWITCH. `NPC_LIFE_ON` is false unless the build is made with `VITE_NPCLIFE=1` (the way `VENUES_ON` works), and the system
 * only ever loads on the hosted build (a single-file build has no room: about 40 kB free). Nothing here pulls the system in: the
 * module is loaded lazily by `TrafficSystem` behind this constant, so with the switch off no byte of it is in any build and no
 * pedestrian behaves differently (tests that need it use `skipIf(!NPC_LIFE_ON)`).
 */
export const NPC_LIFE_ON: boolean = (import.meta as unknown as { env?: Record<string, string | undefined> }).env?.VITE_NPCLIFE === '1';
const HOSTED: boolean = (import.meta as unknown as { env?: Record<string, string | undefined> }).env?.VITE_HOSTED === '1';
/** true when the system may be loaded in this build: switched on, and a hosted build or a test run (not the single file) */
export const NPC_LIFE_LOADABLE: boolean = NPC_LIFE_ON && (HOSTED || (import.meta as unknown as { env?: Record<string, string | undefined> }).env?.MODE === 'test');
