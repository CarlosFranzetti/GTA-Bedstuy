/** NPCLIFE: shared types. Pure data, no imports from three.js or the world. */

/** Who a street person is to the block. Invented groups of habit and trade, never a people and never a real gang. */
export type AffId =
  | 'resident' | 'stoop' | 'shop' | 'rider' | 'church' | 'student' | 'skater' | 'dogwalker'
  | 'driver' | 'vendor' | 'nightcrew' | 'citywork' | 'visitor' | 'commuter';

/** What a person is doing right now. The first six are built; the rest are listed in the notes as next. */
export type ObjId = 'waitAt' | 'queue' | 'stoopGroup' | 'cornerGroup' | 'deliver' | 'dogWalk' | 'phoneLook' | 'wander';

export type Mood = 'easy' | 'busy' | 'sour' | 'wary';

/** What a person remembers about the player. */
export type Memory = 'bumped' | 'hit' | 'helped' | 'chatted';

/** Situations a saying can be for. `ask*` are the interact exchange. */
export type Slot =
  | 'greetFriend' | 'passPlayer' | 'bumped' | 'seeFight' | 'carOnSidewalk' | 'rain' | 'lateNight' | 'loudRadio'
  | 'groupTalk' | 'queueTalk' | 'queueFront' | 'delivering' | 'dogTalk' | 'waiting'
  | 'askHello' | 'askDirections' | 'askRumour' | 'askComplaint' | 'askRemember' | 'askWary';

export type Hour = number;

export interface ObjWeight { obj: ObjId; weight: number; /** local hours [from, to) the objective suits */ hours: readonly [number, number] }

export interface AffDef {
  id: AffId;
  label: string;
  /** adults only (children and teenagers are never put in these) */
  adultsOnly: boolean;
  /** share of the street among adults (relative) and among teenagers / children (0 = none) */
  weight: number; youthWeight: number;
  /** groups they stand with and back up, besides their own */
  friends: readonly AffId[];
  objectives: readonly ObjWeight[];
  /** voice hint only: which ped voice personas fit (src/audio/voice/peds/groups.ts); a voice is a voice, not a claim about a person */
  personas: readonly string[];
}

export interface NpcMemory { kind: Memory; at: number }
