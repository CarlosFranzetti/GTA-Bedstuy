/**
 * RADIOLAB: what the Voice Lab steps through, built from the recorded voice banks only. The rules are those of
 * scripts/dev/review/build.py (same ids, same three clips per voice, same longest recorded stretch per show).
 */
import { planHostClips } from '@/audio/voice/hostPlan';
import type { PackEntry } from '@/audio/voice/pack';
import type { CastMember, Show } from '@/audio/voice/types';
import type { NoteKind, Rated } from './notes';

export type Entries = Readonly<Record<string, PackEntry>>;
export type LabGroup = 'hosts' | 'street' | 'story' | 'skits';
export const LAB_GROUPS: ReadonlyArray<readonly [LabGroup, string]> = [['hosts', 'Radio hosts'], ['street', 'Street voices'], ['story', 'Story characters'], ['skits', 'Skits and ads']];

export interface LabLine { who: string; text: string }
export interface LabItem extends Rated {
  group: LabGroup;
  sub: string;
  lines: LabLine[];
  clips: PackEntry[];
  /** Silence after each clip, seconds. */
  gaps: number[];
  /** Lines of this show with no recording. */
  missing: number;
  parody: boolean;
}
export interface LabList {
  items: LabItem[];
  /** Lines of all shows and ads that have no recording. */
  unrecordedLines: number;
  /** Shows and ads with too little recorded to be an item. */
  showsLeftOut: number;
  /** Cast members with no recorded clip at all. */
  silentCast: number;
}

/** Up to `n` clips nearest 4.5 seconds, no sentence twice. */
export function pickClips(entries: readonly PackEntry[], n = 3): PackEntry[] {
  const seen = new Set<string>();
  const out: PackEntry[] = [];
  for (const e of [...entries].sort((a, b) => Math.abs(a.dur - 4.5) - Math.abs(b.dur - 4.5))) {
    if (!seen.has(e.text)) { seen.add(e.text); out.push(e); }
    if (out.length === n) break;
  }
  return out;
}

/** The recorded clip keys of one line, as the review page plans them ([] when the line has none). */
export function hostKeys(show: Show, line: Show['lines'][number]): string[] {
  const p = planHostClips([{ ...show, lines: [line] }]);
  return p.unbakedLines ? [] : p.clips.map((c) => c.key);
}

const plain = (t: string): string => t.replace(/\[[^\]]*\]|\*/g, '').replace(/\s+/g, ' ').trim();

export function buildLabList(input: {
  talk: Entries; bank: Entries; shows: readonly Show[]; cast: readonly Pick<CastMember, 'id' | 'name' | 'persona'>[];
  keysFor?: (show: Show, line: Show['lines'][number]) => string[];
}): LabList {
  const { talk, bank, shows } = input;
  const keysFor = input.keysFor ?? hostKeys;
  const cast = new Map(input.cast.map((c) => [c.id, c]));
  const name = (w: string): string => cast.get(w)?.name ?? w;
  const items: LabItem[] = [];
  const ids = new Set<string>();
  let n = 0;
  const add = (i: Omit<LabItem, 'n'>): void => { if (!ids.has(i.id)) { ids.add(i.id); items.push({ ...i, n: n++ }); } };
  const voice = (id: string, group: LabGroup, kind: NoteKind, title: string, sub: string, entries: PackEntry[]): void => {
    const p = pickClips(entries);
    add({ id, group, kind, title, sub, lines: p.map((e) => ({ who: '', text: e.text })), clips: p, gaps: p.map(() => 0.7), missing: 0, parody: false });
  };
  const bySpeaker = (es: Entries): Map<string, PackEntry[]> => {
    const m = new Map<string, PackEntry[]>();
    for (const e of Object.values(es)) { let l = m.get(e.who); if (!l) m.set(e.who, (l = [])); l.push(e); }
    return m;
  };

  const talkBy = bySpeaker(talk);
  for (const [w, es] of [...talkBy].sort((a, b) => b[1].length - a[1].length)) voice(`voice:${w}`, 'hosts', 'Radio voices', name(w), cast.get(w)?.persona ?? '', es);
  const bankBy = bySpeaker(bank);
  for (const [w, es] of bankBy) {
    const c = cast.get(w);
    if (c) voice(`voice:${w}`, 'hosts', 'Radio voices', c.name, c.persona, es);
    else if (/^g\d\d$/.test(w)) voice(`street:${w}`, 'street', 'Street voices', `Passer-by ${Number(w.slice(1)) + 1}`, 'One of twelve voices shared by the people on the street.', es);
    else voice(`story:${w}`, 'story', 'Story voices', w, 'A character in the missions.', es);
  }

  let unrecordedLines = 0, showsLeftOut = 0;
  for (const s of shows) {
    const keys = s.lines.map((l) => keysFor(s, l));
    const ok = keys.map((k) => k.length > 0 && k.every((x) => x in talk));
    const bad = ok.filter((o) => !o).length;
    unrecordedLines += bad;
    let best: { sec: number; a: number; b: number } | null = null;
    let st = -1;
    for (let i = 0; i <= ok.length; i++) {
      if (ok[i]) { if (st < 0) st = i; } else if (st >= 0) {
        const sec = keys.slice(st, i).flat().reduce((t, k) => t + talk[k].dur, 0);
        if (!best || sec >= best.sec) best = { sec, a: st, b: i };
        st = -1;
      }
    }
    const ad = s.kind === 'ad';
    if (!best || (!ad && best.sec < 18) || (ad && bad > 0)) { showsLeftOut++; continue; }
    const lines = s.lines.slice(best.a, best.b);
    const clips: PackEntry[] = [], gaps: number[] = [];
    lines.forEach((l, li) => {
      const ks = keys[best.a + li];
      ks.forEach((k, j) => {
        clips.push(talk[k]);
        gaps.push(j < ks.length - 1 ? 0.12 : li + 1 < lines.length && lines[li + 1].who !== l.who ? 0.28 : 0.4);
      });
    });
    const who = [...new Set(lines.map((l) => name(l.who)))].join(', ');
    add({
      id: `show:${s.id}`, group: 'skits', kind: ad ? 'Ads' : 'Skits', title: s.title,
      sub: `${bad ? `${lines.length} of ${s.lines.length} lines play: ${bad} are not recorded` : 'All of it'}. ${who}`,
      lines: lines.map((l) => ({ who: name(l.who), text: plain(l.text) })), clips, gaps, missing: bad, parody: s.lines.some((l) => !!l.parodyOf),
    });
  }
  const spoke = new Set([...talkBy.keys(), ...bankBy.keys()]);
  return { items, unrecordedLines, showsLeftOut, silentCast: input.cast.filter((c) => !spoke.has(c.id)).length };
}
