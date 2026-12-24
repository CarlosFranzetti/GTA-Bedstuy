/** WRITERS: the new talk shows, adverts and street lines: format, language rules, and that nothing unrecorded airs under a recorded host. */
import { describe, expect, it, vi } from 'vitest';
vi.hoisted(() => { (import.meta.env as Record<string, unknown>).VITE_HOSTED = '1'; });
import raw from '@/audio/voice/shows/writers-shows.json';
import oldRaw from '@/audio/voice/shows/extra-shows.json';
import { airable, loadExtraShows, parseExtraShows, WRITERS_RECORDED } from '@/audio/voice/shows/extra';
import { ADS, TALK_SHOWS } from '@/audio/voice/shows';
import { BAKED_HOSTS, isBakedHost } from '@/audio/voice/bakedHosts';
import { CAST_MAP } from '@/audio/voice/cast';
import { findBlocked, findDenied, lineSeconds, lintLines, slotsIn, spokenText } from '@/audio/voice/script';
import { KOKORO_VOICES } from '@/audio/voice/voices';
import { BLOCK_BARKS, BLOCK_CHATS, type BlockLine } from '@/audio/voice/peds/blockBarks';
import { BARK_KINDS } from '@/audio/voice/peds/barks';
import { ADULTS, BARK_BY_ID, BARK_LINES } from '@/audio/voice/peds/lines';
import { GROUP_BY_ID } from '@/audio/voice/peds/groups';

const wr = parseExtraShows(raw);
const old = parseExtraShows(oldRaw);
const cast = new Map([...CAST_MAP, ...old.cast.map((c) => [c.id, c] as const), ...wr.cast.map((c) => [c.id, c] as const)]);
const all = [...wr.shows, ...wr.ads];
const DRUGS = ['cocaine', 'heroin', 'ketamine', 'mdma', 'molly', 'xanax', 'fentanyl', 'meth', 'weed', 'marijuana'];
const textOf = (l: BlockLine): string => (typeof l === 'string' ? l : l[0]);
const street = [...Object.values(BLOCK_BARKS).flatMap((v) => (v as readonly BlockLine[]).map(textOf)), ...BLOCK_CHATS.flatMap((p) => [textOf(p.a), textOf(p.b)])];

describe('WRITERS talk shows', () => {
  it('eight shows (two or more each for Buck, Candace, Abernathy; two others) and six adverts plus breaks', () => {
    const hosts = wr.shows.map((s) => s.host);
    for (const h of ['buck', 'candace', 'abernathy']) expect(hosts.filter((x) => x === h).length, h).toBeGreaterThanOrEqual(2);
    expect(hosts.filter((h) => !isBakedHost(h)).length).toBe(2);
    expect(wr.ads.filter((a) => a.id.startsWith('wr-ad-')).length).toBe(6);
  });
  it('ids are new, speakers exist, the new cast is well formed and clashes with nobody', () => {
    const before = new Set([...TALK_SHOWS, ...ADS, ...old.shows, ...old.ads].map((s) => s.id));
    const ids = all.map((s) => s.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) expect(before.has(id), id).toBe(false);
    for (const c of wr.cast) {
      expect(CAST_MAP.has(c.id) || old.cast.some((o) => o.id === c.id), c.id).toBe(false);
      expect(KOKORO_VOICES as readonly string[]).toContain(c.voice);
      expect(c.speed).toBeGreaterThanOrEqual(0.7); expect(c.speed).toBeLessThanOrEqual(1.3);
      expect(all.some((s) => s.lines.some((l) => l.who === c.id)), `${c.id} speaks`).toBe(true);
    }
  });
  it('clean script: no real names, digits, symbols, quotation marks, open slots or named substances', () => {
    expect(all.flatMap((s) => lintLines(s.id, s.lines, cast))).toEqual([]);
    for (const s of all) for (const l of s.lines) {
      const t = spokenText(l.text);
      expect(t, s.id).not.toMatch(/[0-9$%&@#*/<>=+_^~|"“”]/);
      expect(t.split(/\s+/).length, `${s.id}: ${t}`).toBeLessThanOrEqual(60);
      expect(slotsIn(l.text), s.id).toEqual([]);
      for (const d of DRUGS) expect(new RegExp(`\\b${d}\\b`, 'i').test(t), `${s.id}: ${d}`).toBe(false);
    }
  });
  it('shows run two to four minutes, adverts under a minute', () => {
    const len = (s: { lines: readonly { who: string; text: string }[] }): number => s.lines.reduce((a, l) => a + lineSeconds(l.text, cast.get(l.who)?.speed ?? 1), 0);
    for (const s of wr.shows) { expect(len(s), s.id).toBeGreaterThan(120); expect(len(s), s.id).toBeLessThan(240); }
    for (const s of wr.ads) expect(len(s), s.id).toBeLessThan(60);
  });
});

describe('WRITERS switch', () => {
  it('nothing with a recorded host airs until its show is listed as recorded', async () => {
    expect(isBakedHost('buck')).toBe(true);
    const ids = new Set(all.map((s) => s.id));
    for (const id of WRITERS_RECORDED) expect(ids.has(id), id).toBe(true);
    const on = await loadExtraShows();
    const live = [...on!.shows, ...on!.ads].filter((s) => ids.has(s.id));
    for (const s of live) if (!WRITERS_RECORDED.has(s.id)) expect(s.lines.some((l) => l.who in BAKED_HOSTS), s.id).toBe(false);
    // the shows with no recorded voice are on now, and TALK3's are all still there
    expect(live.map((s) => s.id)).toEqual(expect.arrayContaining(['wr-on-hold', 'wr-last-stop', 'wr-ad-petiski', 'wr-ad-pretzel']));
    for (const s of [...old.shows, ...old.ads]) expect([...on!.shows, ...on!.ads].some((x) => x.id === s.id), s.id).toBe(true);
  });
  it('listing a show as recorded puts exactly that show on', () => {
    const a = airable(wr, new Set()), b = airable(wr, new Set(['wr-open-house']));
    expect(b.shows.length).toBe(a.shows.length + 1);
    expect(b.shows.some((s) => s.id === 'wr-open-house')).toBe(true);
  });
});

describe('WRITERS street lines', () => {
  it('at least 120, short, clean, no repeats, known kinds', () => {
    expect(street.length).toBeGreaterThanOrEqual(120);
    for (const k of Object.keys(BLOCK_BARKS)) expect(BARK_KINDS as readonly string[]).toContain(k);
    for (const t of street) {
      expect(t.split(/\s+/).length, t).toBeLessThanOrEqual(14);
      expect(findDenied(t), t).toEqual([]); expect(findBlocked(t), t).toEqual([]);
      expect(t).not.toMatch(/[0-9[\]{}"“”]/);
      for (const d of DRUGS) expect(new RegExp(`\\b${d}\\b`, 'i').test(t), t).toBe(false);
    }
    expect(new Set(street).size).toBe(street.length);
  });
  it('they are in the bark tables with unique ids; both halves of a chat share a pair', () => {
    expect(new Set(BARK_LINES.map((l) => l.id)).size).toBe(BARK_BY_ID.size);
    for (const t of street) expect(BARK_LINES.some((l) => l.text === t), t).toBe(true);
    const pairs = BARK_LINES.filter((l) => /^b\d\d$/.test(l.pair ?? ''));
    expect(pairs.length).toBe(BLOCK_CHATS.length * 2);
  });
  it('a line for grown-ups is never recorded in a child voice', () => {
    for (const l of BARK_LINES) {
      if (!street.includes(l.text) || l.personas.includes('kid')) continue;
      expect(l.personas.length, l.text).toBeGreaterThan(0);
      for (const g of l.baked) expect(GROUP_BY_ID.get(g)!.personas, l.text).not.toContain('kid');
    }
    expect(ADULTS).not.toContain('kid');
  });
});
