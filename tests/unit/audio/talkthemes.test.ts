import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { CUES, decorate, EFFECTS, SHOW_THEME, soundNames, stingFor, tagEffect, THEME_LEAD, THEMES } from '../../../src/audio/voice/themes/catalogue';
import { FX_GAP_S, ShowSounds } from '../../../src/audio/voice/themes/player';
import { expand } from '../../../src/audio/voice/SpeechPlayer';
import { ADS, TALK_SHOWS } from '../../../src/audio/voice/shows';
import { parseExtraShows } from '../../../src/audio/voice/shows/extra';
import extraRaw from '../../../src/audio/voice/shows/extra-shows.json';
import writersRaw from '../../../src/audio/voice/shows/writers-shows.json';
import { registerShowCast } from '../../../src/audio/voice/cast';

const extra = parseExtraShows(extraRaw), writers = parseExtraShows(writersRaw);
registerShowCast(extra.cast); registerShowCast(writers.cast);
const shows = [...TALK_SHOWS, ...extra.shows, ...writers.shows];
const ads = [...ADS, ...extra.ads, ...writers.ads];
const dir = 'public/voice/themes';
const plain = (t: string): string => t.replace(/\[[^\]]*\]\s*/g, '');

describe('TALKTHEMES catalogue', () => {
  it('gives every talk show a theme, and every theme a show', () => {
    for (const s of shows) expect(SHOW_THEME[s.id], s.id).toBeTruthy();
    expect([...new Set(Object.values(SHOW_THEME))].sort()).toEqual([...THEMES].sort());
  });
  it('has the file of every theme, outro, motif, sting and effect, with the leads of the render', () => {
    const index = JSON.parse(readFileSync(`${dir}/index.json`, 'utf8')) as Record<string, { sec: number; lead?: number; peak: number; lufs: number }>;
    const names = [...THEMES.flatMap((t) => [`theme-${t}`, `outro-${t}`, `motif-${t}`]), ...EFFECTS.map((e) => `fx-${e}`), ...['jingle', 'bargain', 'corporate', 'local'].map((k) => `sting-${k}`)];
    expect(Object.keys(index).sort()).toEqual(names.sort());
    for (const n of names) { expect(existsSync(`${dir}/${n}.mp3`), n).toBe(true); expect(index[n].peak, n).toBeLessThanOrEqual(-1); }
    for (const t of THEMES) {
      const i = index[`theme-${t}`];
      expect(i.lead).toBe(THEME_LEAD[t]);
      expect(i.sec).toBeGreaterThanOrEqual(6); expect(i.sec).toBeLessThanOrEqual(12);
      expect(index[`outro-${t}`].sec).toBeGreaterThanOrEqual(3); expect(index[`outro-${t}`].sec).toBeLessThanOrEqual(5);
      expect(index[`motif-${t}`].sec).toBeGreaterThanOrEqual(1); expect(index[`motif-${t}`].sec).toBeLessThanOrEqual(2);
      expect(Math.abs(i.lufs - -18)).toBeLessThanOrEqual(1);
    }
  });
  it('matches every cue to exactly one line of its show', () => {
    for (const [id, cues] of Object.entries(CUES)) {
      const show = shows.find((s) => s.id === id)!;
      expect(show, id).toBeTruthy();
      for (const [words] of cues) expect(show.lines.filter((l) => plain(l.text).includes(words)).length, `${id}: ${words}`).toBe(1);
    }
  });
  it('marks lines without changing what is said (the recorded clips keep their keys)', () => {
    for (const s of [...shows, ...ads]) {
      const lines = s.lines.map((l) => ({ who: l.who, text: l.text }));
      const marked = decorate(s.id, s.kind === 'ad', lines, 0);
      const says = (x: typeof lines) => expand(x).filter((i) => i.k === 'say').map((i) => (i.k === 'say' ? `${i.text}|${i.speed}|${i.line}` : ''));
      expect(says(marked)).toEqual(says(lines));
    }
  });
  it('opens with the theme, rejoins with the motif, closes with the outro', () => {
    const lines = shows[0].lines.map((l) => ({ who: l.who, text: l.text }));
    const a = decorate('mercer-morning', false, lines, 0);
    expect(a[0].pre).toContain('theme-mercer');
    expect(a.at(-1)!.post).toContain('outro-mercer');
    expect(decorate('mercer-morning', false, lines, 5)[0].pre).toContain('motif-mercer');
    expect(lines[0]).not.toHaveProperty('pre');
    expect(soundNames(a)).toContain('theme-mercer');
  });
  it('tags adverts with a sting and leaves station breaks alone', () => {
    for (const a of ads) {
      if (a.id.includes('-break-')) expect(stingFor(a.id)).toBeNull();
      else expect(stingFor(a.id), a.id).not.toBeNull();
    }
    expect(decorate('ad-gym', true, [{ who: 'trent', text: 'x' }], 0)[0].pre).toEqual(['sting-local']);
    expect(tagEffect('sting')).toBeNull();
    expect(tagEffect('gavel')).toBe('fx-gavel');
  });
});

describe('TALKTHEMES player', () => {
  const node = () => ({ connect: () => undefined, disconnect: () => undefined, start: () => undefined, stop: () => undefined, buffer: null,
    gain: { value: 1, setValueAtTime: () => undefined, linearRampToValueAtTime: () => undefined, cancelScheduledValues: () => undefined } });
  const ctx = { createBufferSource: node, createGain: node, decodeAudioData: async () => ({ duration: 9 }) } as unknown as AudioContext;

  it('keeps punchline effects apart but never drops the music', async () => {
    const s = new ShowSounds('./x/', async () => ({ ok: true, arrayBuffer: async () => new ArrayBuffer(8) }) as Response);
    await s.load(['fx-laugh', 'theme-news', 'motif-news!'], ctx);
    const at = (n: string, t: number) => s.play(n, ctx, {} as AudioNode, t);
    expect(at('theme-news', 0)!.advance).toBe(THEME_LEAD.news);
    expect(at('fx-laugh', 10)).not.toBeNull();
    expect(at('fx-laugh', 10 + FX_GAP_S - 1)).toBeNull();
    expect(at('motif-news!', 10 + FX_GAP_S - 1)).toBeNull();
    expect(at('theme-news', 11)).not.toBeNull();
    expect(at('fx-laugh', 10 + FX_GAP_S)).not.toBeNull();
  });
  it('is silent about a missing file', async () => {
    const s = new ShowSounds('./x/', async () => ({ ok: false, status: 404 }) as Response);
    await s.load(['theme-news'], ctx);
    expect(s.has('theme-news')).toBe(false);
    expect(s.play('theme-news', ctx, {} as AudioNode, 0)).toBeNull();
  });
});
