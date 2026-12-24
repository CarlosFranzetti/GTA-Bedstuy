/**
 * The overheard lines (src/game/story/overheard.ts) as pedestrian speech. None of them is recorded, so they are spoken by
 * the browser's voice. BarkDirector offers one in place of some 'chat' barks.
 */
import { OVERHEARD, OVERHEARD_REACTIVE, type OverheardGroup } from '@/game/story/overheard';
import { hash32 } from '../script';
import { mayVoice, type Minor } from './ageFilter';
import type { PedVoiceGroup } from './groups';
import type { BarkLine } from './lines';

/** Share of 'chat' barks that become an overheard line; the rest stay with the bark tables (ordinary and neighbourhood). */
export const OVERHEARD_SHARE = 0.5;
/** Off until the lines are recorded: the browser's own speech voice sounds robotic (owner, 24 Dec). Turn on with the recordings. */
export const OVERHEARD_ON = false;
/** An overheard line is not said again for this long (the tables use 5 minutes). */
export const OVERHEARD_REPEAT_SEC = 900;
/** How often an unlocked "after a mission" line is preferred, when the speaker's group has one. */
export const REACTIVE_SHARE = 0.25;

/** What the player has done: decides which reactive lines may be said. */
export interface StoryProgress {
  isDone(missionId: string): boolean;
  has(flag: string): boolean;
}

/**
 * The one group a person speaks for, stable per person so nobody is a night nurse and then a shopkeeper. Children are
 * 'kids', teenagers 'young'; an adult gets a group whose personas their voice shares.
 */
export function overheardGroupFor(pedId: string, group: PedVoiceGroup, minor: Minor): OverheardGroup | null {
  if (minor === 'child') return 'kids';
  if (minor === 'teen') return 'young';
  const fit = OVERHEARD.filter((g) => g.id !== 'kids' && g.personas.some((p) => group.personas.includes(p)));
  if (!fit.length) return null;
  return fit[parseInt(hash32(`oh|${pedId}`), 16) % fit.length].id;
}

export function pickOverheardLine(pedId: string, group: PedVoiceGroup, minor: Minor, story: StoryProgress, random: () => number, fresh: (id: string) => boolean): BarkLine | null {
  const id = overheardGroupFor(pedId, group, minor);
  if (!id) return null;
  const info = OVERHEARD.find((g) => g.id === id)!;
  const make = (text: string): BarkLine => ({ id: `oh:${hash32(text)}`, text, personas: info.personas, kind: 'chat', baked: [] });
  const usable = (texts: readonly string[]): BarkLine[] => texts.map(make).filter((l) => fresh(l.id) && mayVoice(l, group, minor));
  const reactive = usable(OVERHEARD_REACTIVE.filter((r) => r.group === id && story.isDone(r.after) && (r.flag === undefined || story.has(r.flag))).map((r) => r.text));
  const pool = reactive.length && random() < REACTIVE_SHARE ? reactive : usable(info.lines);
  if (!pool.length) return null;
  return pool[Math.floor(random() * pool.length) % pool.length];
}
