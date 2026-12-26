/**
 * NPCMIND: what kind of person somebody is, and what that makes them DO. A temperament is seeded from the person's id; the street part of
 * it is a small table of weights for things you can see from across the road (an errand and a bag, a wait for the bus, an argument, a
 * phone held up, a table of goods, a late sprint-walk, a slow walk, a stoop greeting everybody) and of reactions (rain, night, stars, the
 * player's own record with them). Nothing here is text except the lines at the bottom, which are captions, not recordings.
 */
import { Rng } from '@/core/Rng';
import type { AffId, ObjId, Slot } from './types';

export type Temper = 'warm' | 'nosy' | 'hothead' | 'nervous' | 'chill' | 'rushed' | 'proud';
export const TEMPERS: readonly Temper[] = ['warm', 'nosy', 'hothead', 'nervous', 'chill', 'rushed', 'proud'];
const SHARE: Readonly<Record<Temper, number>> = { warm: 20, nosy: 16, hothead: 11, nervous: 13, chill: 18, rushed: 13, proud: 9 };

export function temperOf(id: string): Temper {
  let x = new Rng(Rng.hash(`${id}:mind`)).next() * 100;
  for (const t of TEMPERS) if ((x -= SHARE[t]) < 0) return t;
  return 'chill';
}

/** The things only adults are given, by weight, on top of what their affiliation does. `cap` is how many may be going on round the player at once. */
export const MIND_CAPS: Partial<Record<ObjId, number>> = { errand: 4, busStop: 4, argue: 1, filmSelf: 1, vend: 2, late: 4, greet: 2 };

/** how much likelier the readable things are than the plain ones (wander, wait, stand about): only about ten people are near at a time on the real map */
const SHOW = 1.8;

export function mindWeights(aff: AffId, temper: Temper, old: boolean, hour: number, hasStops: boolean): Array<{ obj: ObjId; weight: number }> {
  const day = hour >= 7 && hour < 22, out: Array<{ obj: ObjId; weight: number }> = [];
  const add = (obj: ObjId, weight: number): void => { if (weight > 0) out.push({ obj, weight: weight * SHOW }); };
  if (day) add('errand', aff === 'resident' || aff === 'church' ? 5 : aff === 'visitor' ? 2 : 3.5);
  if (hasStops && hour >= 5) add('busStop', aff === 'commuter' || aff === 'student' ? 5 : aff === 'citywork' || aff === 'church' ? 3 : 1.2);
  if (day) add('argue', temper === 'hothead' ? 5 : temper === 'proud' ? 2 : 0.4);
  if (hour >= 8) add('filmSelf', temper === 'nosy' ? 2.5 : aff === 'visitor' || aff === 'student' ? 3 : 0.3);
  if (aff === 'vendor' && hour >= 8 && hour < 20) add('vend', 14);
  if (!old && hour >= 6 && hour < 21) add('late', temper === 'rushed' ? 6 : aff === 'commuter' || aff === 'rider' ? 2.5 : 0.6);
  if (day && (aff === 'stoop' || aff === 'resident' || aff === 'church')) add('greet', temper === 'warm' ? 6 : old ? 2.5 : 0.5);
  return out;
}

/** How fast this person walks, everything taken together (1 = the walk they were born with). */
export function paceOf(o: { temper: Temper; old: boolean; late: boolean; wet: boolean; night: boolean; nightcrew: boolean; bag: boolean; hurry: boolean }): number {
  let k = o.old ? 0.66 : o.temper === 'chill' ? 0.88 : o.temper === 'rushed' ? 1.14 : 1;
  if (o.late) k *= 1.5;
  else if (o.hurry) k *= 1.4;
  else if (o.wet) k *= o.temper === 'proud' || o.temper === 'chill' ? 1 : 1.28;
  else if (o.night && !o.nightcrew) k *= 1.12;
  if (o.bag) k *= 0.94;
  return Math.max(0.55, Math.min(1.75, k));
}

type Table = Partial<Record<AffId | 'any', readonly string[]>>;
type MindSlot = 'errandIn' | 'errandOut' | 'busWait' | 'argueA' | 'argueB' | 'makeUp' | 'stormOff' | 'vendCall' | 'lateLine' | 'copsHere' | 'filmYou' | 'rememberHit' | 'rememberHelp' | 'shelter' | 'known';
/** Captions for what people are seen doing. One idea a line; each has to be sayable by the person doing the thing. */
export const MIND_LINES: Readonly<Record<MindSlot & Slot, Table>> = {
  errandIn: { any: ['Milk, eggs, and nothing else. Nothing. Else.', 'Two minutes. I am going in for one thing.', 'I had a list. I had it this morning.'], church: ['Paper plates. We are always out of paper plates.'] },
  errandOut: { any: ['I went in for eggs. I do not have eggs.', 'Eleven dollars for what? For what?', 'He gave me the good bag. That means he likes me.', 'They moved the bread. Why do they move the bread.'], resident: ['If the cat asks, this is all for me.'] },
  busWait: { any: ['Two minutes, it says. It said that yesterday.', 'It comes the second you stop looking. So do not look. DO NOT look.', 'If I start walking, it will come. So I am not walking. On principle.', 'That one was out of service. They all look so happy when they are out of service.'] },
  argueA: { any: ['I saw you at the barbecue, you took a plate for the ROAD.', 'You said Thursday. Thursday has come and gone!', 'You cannot save a parking spot with your aunt!', 'It is my ladder. It has my name on it. In marker.'] },
  argueB: { any: ['One plate! It was ONE plate with a second plate on top!', 'I said A Thursday. I did not say which!', 'She likes standing there!', 'You wrote your name on it AFTER you borrowed it!'] },
  makeUp: { any: ['All right. All right! You hungry?', 'I am still mad. I am mad and I love you.', 'Forget it. Tell your mother I said hello.'] },
  stormOff: { any: ['We are done. I will see you at dinner.', 'Lose my number! No, keep it, I need the ladder back!', 'I am walking away! Watch how good I walk away!'] },
  vendCall: { any: ['Everything on the table is five dollars. The table is forty.', 'Books, lamps, a clock that is right twice a day!', 'Do not ask me if it works. Ask me if it is beautiful.', 'You touch it, you love it. That is how that goes.'] },
  lateLine: { any: ['I am outside. I am basically outside.', 'Tell them I am parking. I do not have a car. Tell them.', 'No no no no no no.', 'I am five minutes away from being ten minutes away.'] },
  copsHere: { any: ['I do not know you, and I never did.', 'Whatever you did, do it on another block.', 'That siren is for you, baby. I can tell by your face.', 'Nope. I just washed these shoes.'] },
  filmYou: { any: ['Do it again, I had my thumb on it.', 'Say something to the camera. Say sorry.', 'My cousin is not going to believe this. My cousin is watching this.'] },
  rememberHit: { any: ['You! That is the one! That is the one who hit me!', 'My jaw still clicks. Listen. Listen to that.', 'I told everybody about you. EVERYBODY.', 'Stay on that side of the street!'] },
  rememberHelp: { any: ['There they are! The only decent person on this block!', 'I told my sister about you. She wants to know if you eat.', 'Hey, hero. Tie your shoe.'] },
  shelter: { any: ['It said ten percent. TEN.', 'I just did my hair. I just did it.', 'I will wait. I have nowhere to be and I am late for it.'] },
  known: { any: ['Look who it is, the neighbourhood help desk.', 'Hey! You did the thing for my neighbour. Respect.', 'That one is all right. I heard that one is all right.'] },
};
