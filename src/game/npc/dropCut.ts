/**
 * CUTPREP: which version of the cutscene "Drop Off" ships. This is the ONE line to change on the owner's pick:
 * 'dropoff-a' (the chase), 'dropoff-b' (deadpan long lens) or 'dropoff-c' (fast cuts). 'dropoff-c' until he has chosen.
 * Only the scene named here is put in the game's list (friends.ts), so only it can be played.
 */
export type DropCut = 'dropoff-a' | 'dropoff-b' | 'dropoff-c';
export const DROP_CUT_ID = 'dropoff-c' as DropCut;
