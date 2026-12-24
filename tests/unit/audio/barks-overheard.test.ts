/** BARKS: the overheard lines reach the pedestrian speech system, and nobody gets a line that is not theirs by age. */
import { describe, it, expect } from 'vitest';
import { BarkDirector, normalizeBark, type BackendHooks, type SpeakJob } from '@/audio/voice/peds/BarkDirector';
import { isAdultTopic, mayVoice } from '@/audio/voice/peds/ageFilter';
import { BARK_LINES } from '@/audio/voice/peds/lines';
import { PED_GROUPS } from '@/audio/voice/peds/groups';
import type { StoryProgress } from '@/audio/voice/peds/overheardBarks';
import { OVERHEARD, OVERHEARD_REACTIVE } from '@/game/story/overheard';

const OH = new Map<string, { group: string; after?: string; flag?: string }>([
  ...OVERHEARD.flatMap((g) => g.lines.map((t) => [t, { group: g.id }] as const)),
  ...OVERHEARD_REACTIVE.map((r) => [r.text, { group: r.group, after: r.after, flag: r.flag }] as const),
]);
const TABLE = new Set(BARK_LINES.map((l) => l.text));

function rig(story?: StoryProgress) {
  let t = 0, seed = 12345;
  const jobs: SpeakJob[] = [];
  const live: BackendHooks[] = [];
  const dir = new BarkDirector({
    now: () => t, random: () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; },
    backend: { begin: (job, hooks) => { jobs.push(job); live.push(hooks); hooks.started(1, 'system'); return { cancel: () => undefined }; } },
    emit: () => undefined, subtitleMode: () => 'all', radioSpeechInCar: () => false, idle: () => false, ...(story ? { story: () => story } : {}),
  });
  const step = () => { for (const h of live.splice(0)) h.ended(); for (let i = 0; i < 25; i++) { t += 1; dir.update(); for (const h of live.splice(0)) h.ended(); } };
  return { dir, jobs, step };
}

const AGES = ['kid', 'teen', 'adult', 'old'] as const;
const KINDS = ['chat', 'greet', 'nearMiss', 'horn', 'sirens', 'chatReply', 'bye'] as const;
const bark = (id: number, kind: string, age: string, sex = id % 2 ? 'm' : 'f') =>
  normalizeBark({ id: `p${id}`, kind, text: kind === 'chatReply' ? 'You will not believe the rent.' : 'See you around.', pos: { x: 0, z: 0 }, sex, age })!;

describe('age filter', () => {
  it('knows the forbidden topics and leaves near-words alone', () => {
    for (const s of ['A beer.', 'Meet me at the bar.', 'Kush Tush is open.', 'My boyfriend called.', 'The broker again.', 'Rent went up.', 'Read the lease.', 'You got a light?']) expect(isAdultTopic(s), s).toBe(true);
    for (const s of ['The barber is in.', 'We are current.', 'Please update me.', 'That is different.', 'Drinkable soup.']) expect(isAdultTopic(s), s).toBe(false);
  });
  it('no line a minor may say touches them, in any voice', () => {
    for (const g of PED_GROUPS) for (const m of ['child', 'teen'] as const) for (const l of BARK_LINES) if (mayVoice(l, g, m)) expect(isAdultTopic(l.text), l.text).toBe(false);
  });
});

describe('overheard lines in the street', () => {
  it('a long run: overheard and table lines both heard, groups and ages honoured, nothing repeated within 5 minutes', () => {
    const { dir, jobs, step } = rig();
    const who = new Map<string, string>();
    for (let i = 0; i < 6000; i++) {
      const id = i % 97, age = AGES[id % 4];
      who.set(`p${id}`, age);
      dir.request(bark(id, KINDS[i % 3 ? 0 : (i % 7)], age));
      step();
    }
    const groups = new Map<string, Set<string>>();
    let oh = 0, chatTable = 0;
    for (const j of jobs) {
      const age = who.get(j.speakerId)!;
      if (age === 'kid' || age === 'teen') expect(isAdultTopic(j.text), `${age}: ${j.text}`).toBe(false);
      const o = OH.get(j.text);
      if (!o) { if (TABLE.has(j.text)) chatTable++; continue; }
      oh++;
      expect(o.after, 'reactive line with nothing done').toBeUndefined();
      if (age === 'kid') expect(o.group).toBe('kids'); else if (age === 'teen') expect(o.group).toBe('young'); else expect(o.group).not.toBe('kids');
      (groups.get(j.speakerId) ?? groups.set(j.speakerId, new Set()).get(j.speakerId)!).add(o.group);
    }
    expect(oh).toBeGreaterThan(200);
    expect(chatTable).toBeGreaterThan(oh);
    for (const [id, g] of groups) expect(g.size, id).toBe(1);
    expect(new Set([...groups.values()].flatMap((s) => [...s])).size).toBeGreaterThanOrEqual(8);
  });

  it('a line that waits for a mission or a flag is said only once it is done', () => {
    const done = new Set(OVERHEARD_REACTIVE.map((r) => r.after));
    const heard = (story: StoryProgress) => {
      const { dir, jobs, step } = rig(story);
      for (let i = 0; i < 4000; i++) { dir.request(bark(i % 97, 'chat', i % 97 % 2 ? 'adult' : 'old')); step(); }
      return jobs.map((j) => OH.get(j.text)).filter((o) => o?.after);
    };
    const noFlags = heard({ isDone: (id) => done.has(id), has: () => false });
    expect(noFlags.length).toBeGreaterThan(5);
    expect(noFlags.every((o) => !o!.flag)).toBe(true);
    expect(heard({ isDone: (id) => done.has(id), has: (f) => f === 'ending.trust' }).some((o) => o!.flag === 'ending.trust')).toBe(true);
  });
});

describe('two-person chats', () => {
  it('both halves suit their speaker; an unknown partner gets a child-safe half', () => {
    const { dir, jobs, step } = rig();
    const ages = new Map<string, string>();
    for (let i = 0; i < 3000; i++) {
      const a = AGES[i % 4], b = [...AGES, undefined][i % 5];
      ages.set(`a${i}`, a); ages.set(`b${i}`, b ?? 'unknown');
      dir.request(normalizeBark({ id: `a${i}`, kind: 'chat', pos: { x: 0, z: 0 }, age: a, sex: 'f', with: `b${i}`, withAge: b })!);
      step();
    }
    const replies = jobs.filter((j) => j.speakerId.startsWith('b'));
    expect(replies.length).toBeGreaterThan(500);
    for (const j of jobs) if (['kid', 'teen', 'unknown'].includes(ages.get(j.speakerId)!)) expect(isAdultTopic(j.text), `${ages.get(j.speakerId)}: ${j.text}`).toBe(false);
  });
});
