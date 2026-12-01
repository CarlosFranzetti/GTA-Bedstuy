/**
 * The affiliations of the block (NPCLIFE). Each is an invented group of habit, trade or place. Nothing here is a real gang, a
 * stereotype of a people, a religion as a joke or a club of real people. A group says how somebody spends the day and who
 * they stand with, never what they look like or where they are from. Children and teenagers only get `student`, `skater`,
 * `resident` and `dogwalker` (a teenager walking the family dog), and never anything with arguing, smoking or the night.
 */
import type { AffDef, AffId, ObjId } from './types';

const W = (obj: ObjId, weight: number, from = 0, to = 24): { obj: ObjId; weight: number; hours: readonly [number, number] } => ({ obj, weight, hours: [from, to] });

export const AFFILIATIONS: Readonly<Record<AffId, AffDef>> = {
  resident: {
    id: 'resident', label: 'block resident', adultsOnly: false, weight: 20, youthWeight: 4, friends: ['stoop', 'church', 'shop'],
    objectives: [W('wander', 6), W('waitAt', 3, 7, 22), W('queue', 3, 8, 20), W('phoneLook', 2), W('dogWalk', 1, 6, 9), W('dogWalk', 1, 17, 21)],
    personas: ['auntie', 'uncle', 'stoop', 'commuter'],
  },
  stoop: {
    id: 'stoop', label: 'stoop regular', adultsOnly: true, weight: 9, youthWeight: 0, friends: ['resident', 'church', 'shop'],
    objectives: [W('stoopGroup', 9, 10, 23), W('wander', 3), W('phoneLook', 1, 10, 23)],
    personas: ['stoop', 'auntie', 'uncle'],
  },
  shop: {
    id: 'shop', label: 'shop worker', adultsOnly: true, weight: 8, youthWeight: 0, friends: ['resident', 'rider', 'vendor', 'stoop'],
    objectives: [W('cornerGroup', 4, 11, 20), W('waitAt', 3, 6, 21), W('wander', 4), W('phoneLook', 2)],
    personas: ['deli', 'seller', 'uncle'],
  },
  rider: {
    id: 'rider', label: 'delivery rider', adultsOnly: true, weight: 6, youthWeight: 0, friends: ['shop', 'driver', 'nightcrew'],
    objectives: [W('deliver', 10, 10, 23), W('phoneLook', 2), W('wander', 2), W('cornerGroup', 2, 14, 23)],
    personas: ['rider', 'messenger', 'young'],
  },
  church: {
    id: 'church', label: 'church and community board', adultsOnly: true, weight: 6, youthWeight: 0, friends: ['resident', 'stoop'],
    objectives: [W('waitAt', 5, 7, 20), W('queue', 2, 8, 19), W('cornerGroup', 3, 9, 19), W('wander', 3)],
    personas: ['church', 'auntie', 'uncle'],
  },
  student: {
    id: 'student', label: 'student', adultsOnly: false, weight: 4, youthWeight: 12, friends: ['skater', 'resident'],
    objectives: [W('wander', 5, 7, 22), W('cornerGroup', 4, 14, 21), W('phoneLook', 3), W('queue', 2, 12, 20)],
    personas: ['young', 'kid'],
  },
  skater: {
    id: 'skater', label: 'skater', adultsOnly: false, weight: 2, youthWeight: 4, friends: ['student', 'nightcrew'],
    objectives: [W('cornerGroup', 6, 13, 22), W('phoneLook', 2), W('wander', 4)],
    personas: ['young', 'messenger'],
  },
  dogwalker: {
    id: 'dogwalker', label: 'dog walker', adultsOnly: false, weight: 5, youthWeight: 1, friends: ['resident', 'stoop', 'dogwalker'],
    objectives: [W('dogWalk', 10, 6, 10), W('dogWalk', 8, 16, 22), W('wander', 2)],
    personas: ['commuter', 'auntie', 'dev'],
  },
  driver: {
    id: 'driver', label: 'cab and dollar-van driver on a break', adultsOnly: true, weight: 4, friends: ['rider', 'vendor', 'shop'], youthWeight: 0,
    objectives: [W('cornerGroup', 6, 7, 23), W('queue', 3, 6, 22), W('waitAt', 3), W('phoneLook', 2)],
    personas: ['uncle', 'deli', 'rider'],
  },
  vendor: {
    id: 'vendor', label: 'street vendor', adultsOnly: true, weight: 4, youthWeight: 0, friends: ['shop', 'driver', 'resident'],
    objectives: [W('waitAt', 8, 8, 21), W('cornerGroup', 2, 11, 20), W('phoneLook', 1)],
    personas: ['seller', 'deli', 'auntie'],
  },
  nightcrew: {
    id: 'nightcrew', label: 'club and record-shop crowd', adultsOnly: true, weight: 6, youthWeight: 0, friends: ['rider', 'skater', 'vendor'],
    objectives: [W('cornerGroup', 8, 19, 24), W('cornerGroup', 4, 0, 4), W('queue', 6, 20, 24), W('queue', 4, 0, 3), W('phoneLook', 3), W('wander', 2)],
    personas: ['young', 'dev', 'messenger'],
  },
  citywork: {
    id: 'citywork', label: 'off-duty city worker', adultsOnly: true, weight: 4, youthWeight: 0, friends: ['shop', 'driver', 'resident'],
    objectives: [W('cornerGroup', 5, 15, 21), W('queue', 4, 11, 14), W('queue', 3, 15, 19), W('wander', 3), W('phoneLook', 2)],
    personas: ['commuter', 'uncle', 'dev'],
  },
  visitor: {
    id: 'visitor', label: 'visitor', adultsOnly: true, weight: 4, youthWeight: 0, friends: [],
    objectives: [W('phoneLook', 6, 9, 21), W('queue', 3, 10, 20), W('waitAt', 3, 9, 21), W('wander', 4)],
    personas: ['dev', 'commuter'],
  },
  commuter: {
    id: 'commuter', label: 'commuter', adultsOnly: true, weight: 14, youthWeight: 0, friends: ['citywork', 'resident'],
    objectives: [W('wander', 8), W('waitAt', 3, 6, 10), W('waitAt', 3, 16, 20), W('queue', 2, 7, 10), W('phoneLook', 3)],
    personas: ['commuter', 'dev'],
  },
};

export const AFF_IDS: readonly AffId[] = Object.keys(AFFILIATIONS) as AffId[];

/** Objectives that are about being out in a crowd of adults: never given to a child or a teenager. */
export const ADULT_ONLY_OBJECTIVES: ReadonlySet<ObjId> = new Set<ObjId>(['deliver']);

const inHours = (h: number, [a, b]: readonly [number, number]): boolean => (a <= b ? h >= a && h < b : h >= a || h < b);

/** Pick an affiliation from a unit random number and the person's age band. */
export function pickAffiliation(u: number, age: 'kid' | 'teen' | 'adult' | 'old'): AffId {
  const youth = age === 'kid' || age === 'teen';
  let total = 0;
  for (const id of AFF_IDS) total += youth ? AFFILIATIONS[id].youthWeight : (age === 'old' && (id === 'skater' || id === 'rider' || id === 'student')) ? 0 : AFFILIATIONS[id].weight * (age === 'old' && (id === 'stoop' || id === 'church') ? 2 : 1);
  let x = u * total;
  for (const id of AFF_IDS) {
    const w = youth ? AFFILIATIONS[id].youthWeight : (age === 'old' && (id === 'skater' || id === 'rider' || id === 'student')) ? 0 : AFFILIATIONS[id].weight * (age === 'old' && (id === 'stoop' || id === 'church') ? 2 : 1);
    if ((x -= w) < 0) return id;
  }
  return youth ? 'student' : 'commuter';
}

/** Objectives that suit this affiliation at this hour, with weights (never empty: `wander` is the floor). */
export function objectivesFor(aff: AffId, hour: number): Array<{ obj: ObjId; weight: number }> {
  const out: Array<{ obj: ObjId; weight: number }> = [];
  for (const o of AFFILIATIONS[aff].objectives) if (inHours(hour, o.hours)) out.push({ obj: o.obj, weight: o.weight });
  if (!out.length) out.push({ obj: 'wander', weight: 1 });
  return out;
}

/** Do these two affiliations stand together? Same group, or one lists the other (either way). */
export function friendly(a: AffId, b: AffId): boolean {
  if (a === b) return true;
  return AFFILIATIONS[a].friends.includes(b) || AFFILIATIONS[b].friends.includes(a);
}
