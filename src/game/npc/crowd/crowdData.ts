/**
 * CROWD: who the people are, where they stand and when. Every one is an invented adult. Outfits are plain colours on the set's bodies
 * (no lettering, no logos, no costume). `bodies` is a list of set bodies in order of preference: the first one already loaded is used,
 * so the bar does not pull new people into memory; a regular or a named face asks for the first of theirs.
 */
import type { PedSpec } from '@/textures/painters/ped';

export interface Person {
  id: string; name: string; bodies: readonly string[]; spec: PedSpec;
  /** CROWD2: a body with clothes painted for them, fetched by name (never on phones); `weekend`: only Thursday to Saturday */
  dress?: { body: string; weekend?: boolean };
  /** faded and rubbed, but whole */
  worn?: boolean;
}

type Top = PedSpec['top'];
type Kind = Top['kind'];
function person(id: string, name: string, sex: 'm' | 'f', age: 'adult' | 'old', skin: string, bodies: readonly string[], look: {
  top: [Kind, string]; under?: string; bottom: [PedSpec['bottom']['kind'], string]; shoes: string; hair?: PedSpec['hair']; hairColor?: string; hat?: PedSpec['hat']; hatColor?: string; build?: PedSpec['build'];
}): Person {
  const spec: PedSpec = {
    id: `crowd-${id}`, seed: `crowd-${id}`, role: 'shopkeeper', group: 'mx', sex, age, skin,
    hair: look.hair ?? 'short', hairColor: look.hairColor ?? '#1b1612', hat: look.hat ?? 'none', hatColor: look.hatColor ?? '#222222', hatTrim: '#111111', hatLogo: '',
    face: { eyes: 'dot', brows: 'thick', mouth: 'smile' },
    top: { kind: look.top[0], color: look.top[1], trim: '#1a1a1c', sleeves: 'long', print: 'none', printColor: '#ffffff', under: look.under },
    bottom: { kind: look.bottom[0], color: look.bottom[1], trim: '#15151a' },
    shoes: { color: look.shoes, sole: '#141414', accent: look.shoes },
    gear: 'none', gearColor: '#334455', build: look.build ?? 'avg', weight: 0,
  };
  return { id, name, bodies, spec };
}
const dressed = (p: Person, body: string, weekend = false): Person => ({ ...p, dress: { body, weekend } });
const worn = (p: Person): Person => ({ ...p, worn: true });

// ---------------------------------------------------------------- the regulars who ask for change

export interface Regular {
  key: 'dell' | 'verna' | 'rico' | 'june' | 'abernathy';
  who: Person;
  /** hours of the day they are out, [from, to) */
  hours: ReadonlyArray<readonly [number, number]>;
  at: { x: number; z: number };
  /** the way they face */
  out: { x: number; z: number };
  /** on a milk crate, on their feet, or walking the kerb line */
  stance: 'sit' | 'stand' | 'walk';
  /** walk: how far the line goes either way along x */
  reach?: number;
  /** what is beside them or in their hand */
  cup: boolean;
  card: boolean;
  place: string;
}

export const REGULARS: readonly Regular[] = [
  { key: 'dell', place: 'a bodega door on DeKalb', at: { x: 58, z: -92.2 }, out: { x: 0, z: 1 }, stance: 'sit', cup: true, card: true, hours: [[7, 15]],
    who: worn(person('dell', 'Dell', 'm', 'old', '#c49274', ['Male_Adult_05', 'Male_Adult_14'], { top: ['jacket', '#4d5642'], under: '#7a756a', bottom: ['trousers', '#3c3a36'], shoes: '#4a3526', hair: 'short', hairColor: '#8a8a86', build: 'stocky' })) },
  { key: 'verna', place: 'the laundry door on DeKalb', at: { x: 147, z: -92.2 }, out: { x: 0, z: 1 }, stance: 'stand', cup: false, card: true, hours: [[10, 18]],
    who: dressed(worn(person('verna', 'Miss Verna', 'f', 'old', '#7a4a30', ['Female_Adult_09'], { top: ['cardigan', '#6a4a62'], under: '#b7ad99', bottom: ['skirt', '#3a3a44'], shoes: '#2a2422', hair: 'bun', hairColor: '#6e6a66' })), 'Neighbor_Verna') },
  { key: 'rico', place: 'the DeKalb and Throop light', at: { x: 17, z: -74.6 }, out: { x: 0, z: -1 }, stance: 'walk', reach: 5, cup: true, card: false, hours: [[8, 11], [15, 20]],
    who: worn(person('rico', 'Rico', 'm', 'adult', '#8a5a3c', ['Sports_Male_03', 'Male_Adult_12'], { top: ['hoodie', '#8a5a34'], bottom: ['jeans', '#33404f'], shoes: '#6a6a66', hair: 'locs', build: 'slim' })) },
  { key: 'june', place: 'the Ferrier Cross station stairs', at: { x: -498.4, z: -503.2 }, out: { x: 0, z: -1 }, stance: 'stand', cup: true, card: false, hours: [[6, 10], [16, 21]],
    who: worn(person('june', 'June', 'f', 'adult', '#c9977a', ['Female_Adult_05', 'Female_Adult_09'], { top: ['jacket', '#6e3b32'], under: '#4a4e52', bottom: ['jeans', '#47525f'], shoes: '#54473a', hair: 'long', hairColor: '#4a3322' })) },
  { key: 'abernathy', place: 'the church on Throop', at: { x: 9.9, z: 62 }, out: { x: -1, z: 0 }, stance: 'sit', cup: true, card: false, hours: [[17, 23]],
    who: worn(person('abernathy', 'Abernathy', 'm', 'old', '#6e4028', ['Business_Male_05', 'Elder_Male_03'], { top: ['jacket', '#4a4a50'], under: '#c2b89c', bottom: ['trousers', '#4e463c'], shoes: '#3a2a1c', hair: 'thinning', hairColor: '#8a8a88' })) },
];

export const outNow = (hours: Regular['hours'], h: number): boolean => hours.some(([a, b]) => h >= a && h < b);

// ---------------------------------------------------------------- COYOTTO and its people

/**
 * The front is added to the plain brick building already standing on Throop's east side south of Lafayette (lot 3017920001, a warehouse:
 * no shopfront of its own). `x` is where the wall is looked for from (the pavement side), `z` the middle of the front.
 */
export const COYOTTO = { x: 8.6, z: 147, outX: -1, outZ: 0, width: 6.4 } as const;

export const CROWD: readonly Person[] = [
  dressed(person('sunny', 'Sunny', 'f', 'adult', '#a06a48', ['Female_Party_02', 'Female_Adult_11', 'Business_Female_01'], { top: ['dress', '#c2407a'], bottom: ['skirt', '#a53268'], shoes: '#e0b84a', hair: 'afro' }), 'Dressed_Jumpsuit', true),
  person('ash', 'Ash', 'm', 'adult', '#c99a7c', ['East_Male_01', 'Male_Adult_08', 'Male_Adult_20'], { top: ['jacket', '#20242c'], under: '#e7e2d4', bottom: ['trousers', '#1c1c22'], shoes: '#7a2c24' }),
  dressed(person('bee', 'Bee', 'f', 'adult', '#8a5a3c', ['Female_Adult_11', 'Female_Adult_01', 'Female_Adult_05'], { top: ['dress', '#0e7a5c'], bottom: ['skirt', '#17141c'], shoes: '#3a1a12', hair: 'long' }), 'Dressed_Satin'),
  dressed(person('dez', 'Dez', 'm', 'adult', '#4f321f', ['Male_Adult_12', 'Business_Male_05', 'Male_Adult_04'], { top: ['jacket', '#e6d3a8'], under: '#7a2a1c', bottom: ['trousers', '#dcc99e'], shoes: '#6a3418', hair: 'fade' }), 'Dressed_Cream'),
  dressed(person('kit', 'Kit', 'f', 'adult', '#e0b090', ['Female_Adult_03', 'Female_Adult_01', 'Sports_Female_02'], { top: ['jacket', '#b9803e'], under: '#e9dfc8', bottom: ['jeans', '#1c1a1e'], shoes: '#22141a', hair: 'bob', hairColor: '#8a2438' }), 'Dressed_Coat'),
  person('rafa', 'Rafa', 'm', 'adult', '#b07a52', ['Business_Male_05', 'Male_Adult_17', 'Male_Adult_04'], { top: ['jacket', '#a4471e'], under: '#e8d9b8', bottom: ['trousers', '#8a3a1a'], shoes: '#3a1c10' }),
  person('noor', 'Noor', 'f', 'adult', '#b9855f', ['East_Female_02', 'Female_Adult_05', 'Female_Adult_11'], { top: ['jacket', '#24408a'], under: '#d9d2c0', bottom: ['trousers', '#1d2234'], shoes: '#e8e4da' }),
  person('jo', 'Jo', 'm', 'adult', '#d3a488', ['Male_Adult_10', 'Male_Adult_20', 'Male_Adult_08'], { top: ['hoodie', '#4a4e55'], bottom: ['jeans', '#2c3846'], shoes: '#d8d4cc' }),
  person('mel', 'Mel', 'f', 'old', '#8a5a3c', ['Elder_Female_02', 'Business_Female_02', 'Female_Adult_09'], { top: ['jacket', '#b06a1e'], under: '#f0e8d4', bottom: ['trousers', '#3a2a20'], shoes: '#6a3a1a', hair: 'bun', hairColor: '#9a9a98' }),
  dressed(person('otto', 'Otto', 'm', 'old', '#cc9c7e', ['Male_Adult_03', 'Business_Male_07', 'Male_Adult_14'], { top: ['jacket', '#20303e'], under: '#8c1f3c', bottom: ['trousers', '#3a3d46'], shoes: '#4a2014', hair: 'bald' }), 'Dressed_Waist'),
  person('tasha', 'Tasha', 'f', 'adult', '#5e3a26', ['Business_Female_01', 'Female_Party_02', 'Female_Adult_11'], { top: ['dress', '#e8e0cc'], bottom: ['skirt', '#e0d6bc'], shoes: '#b0862c', hair: 'braids' }),
  person('lou', 'Lou', 'f', 'adult', '#c9977a', ['Sports_Female_02', 'Female_Adult_03', 'Female_Adult_01'], { top: ['tracksuit', '#2a2a2e'], bottom: ['jeans', '#3a4656'], shoes: '#8a5a2a', hair: 'ponytail' }),
  person('femi', 'Femi', 'm', 'adult', '#4f321f', ['Male_Adult_18', 'Construction_Male_03', 'Male_Adult_12'], { top: ['hoodie', '#5a2a6a'], bottom: ['jeans', '#181820'], shoes: '#d8d4cc' }),
  person('marco', 'Marco', 'm', 'adult', '#a8744e', ['Wood_Male_01', 'Construction_Male_08', 'Male_Adult_17'], { top: ['jacket', '#6a5a3c'], under: '#3a3a3e', bottom: ['cargo', '#4a4438'], shoes: '#8a6434' }),
];

/** on the door, which does not open yet */
export const DOORMAN: Person = person('sol', 'Doorman', 'm', 'adult', '#6a3f28', ['Male_Adult_12', 'Male_Adult_08', 'Delivery_Male_01'], { top: ['jacket', '#141416'], under: '#141416', bottom: ['trousers', '#101014'], shoes: '#0c0c0e', hair: 'fade', build: 'stocky' });

/** who stands together, by index in CROWD: couples first hold hands */
export const COUPLES: ReadonlyArray<readonly [number, number]> = [[0, 2], [3, 5], [4, 6]];

/** 0 Monday (the game's first day) to 6 Sunday: the same count main.ts keeps for Sunday clothes. */
export const busyNight = (weekday: number): boolean => weekday >= 3 && weekday <= 5;

/** How many are outside COYOTTO at this hour: none by day, 6 to 14 from 7 p.m. to 3 a.m., most Thursday to Saturday. `most` is the tier's. */
export function crowdSize(hour: number, weekday: number, most: number): number {
  const h = ((hour % 24) + 24) % 24;
  if (h >= 3 && h < 19) return 0;
  // after midnight it is still last evening's night
  const night = h < 3 ? (weekday + 6) % 7 : weekday;
  const late = h >= 21 || h < 1 ? 1 : 0.65;
  return Math.max(Math.min(6, most), Math.round(most * late * (busyNight(night) ? 1 : 0.55)));
}

// ---------------------------------------------------------------- out by day

/** A couple with a dog up and down Throop, late morning to early evening (indices in CROWD). */
export const DOG_COUPLE = { who: [3, 5] as const, hours: [[10, 18]] as const, x: 9.2, z0: 44, z1: 76 };
/** the flower stand and the nurse coming off a shift: the same faces as at night */
export const DAY_PEOPLE: ReadonlyArray<{ who: number; hours: ReadonlyArray<readonly [number, number]>; at: { x: number; z: number }; out: { x: number; z: number } }> = [
  { who: 9, hours: [[11, 17]], at: { x: -40, z: -91.6 }, out: { x: 0, z: 1 } },
  { who: 6, hours: [[7, 9.5], [19, 20]], at: { x: 24, z: -72.9 }, out: { x: 0, z: -1 } },
];
