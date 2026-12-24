// @vitest-environment jsdom
import { describe, it, expect, beforeAll, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { PackEntry, PackManifest } from '@/audio/voice/pack';
import type { Show } from '@/audio/voice/types';
import type { LabList } from '@/radio/labItems';

/* the recorded hosts exist in hosted builds only, and are read when the modules load: stub first, import after */
let L: typeof import('@/radio/labItems');
let N: typeof import('@/radio/notes');
let S: typeof import('@/audio/voice/Scheduler');
let E: typeof import('@/radio/engine');
let U: typeof import('@/radio/ui');
let lab: typeof import('@/radio/lab');
const json = (p: string) => JSON.parse(readFileSync(resolve(__dirname, '../../..', p), 'utf8'));
beforeAll(async () => {
  vi.stubEnv('VITE_HOSTED', '1');
  L = await import('@/radio/labItems'); N = await import('@/radio/notes'); S = await import('@/audio/voice/Scheduler');
  E = await import('@/radio/engine'); U = await import('@/radio/ui'); lab = await import('@/radio/lab');
});

const e = (who: string, text: string, dur: number): PackEntry => ({ file: 'banks/x.mp3', off: 0, len: 1, dur, lufs: -16, peak: -2, who, text });
const show = (id: string, whos: string[], kind: Show['kind'] = 'board', parody = false): Show =>
  ({ id, title: id, kind, host: whos[0], lines: whos.map((who, i) => ({ who, text: `line ${i}`, ...(parody && i === 1 ? { parodyOf: 'x' } : {}) })) });
const fakeList = (): LabList => L.buildLabList({
  talk: { a: e('buck', 'one', 10), b: e('buck', 'two', 12), c: e('buck', 'two', 4.4), d: e('buck', 'three', 4.6), f: e('buck', 'four', 30) },
  bank: { g: e('g00', 'hey', 1), h: e('Big Man', 'yo', 2), i: e('deja', 'ninety point nine', 3) },
  shows: [show('good', ['buck', 'buck', 'x', 'buck']), show('short', ['buck'])],
  cast: [{ id: 'buck', name: 'Buck', persona: 'p' }, { id: 'deja', name: 'Deja', persona: '' }, { id: 'quiet', name: 'Quiet', persona: '' }],
  keysFor: (s, l) => (l.who === 'x' ? [] : s.id === 'short' ? ['d'] : [['a', 'b'], ['a'], [], ['f']][s.lines.indexOf(s.lines.find((x) => x.text === l.text)!)]),
});

describe('RADIOLAB: the item list', () => {
  it('uses the review page ids, three clips nearest 4.5 s with no sentence twice, and the longest recorded stretch', () => {
    const l = fakeList();
    expect(l.items.map((i) => i.id)).toEqual(['voice:buck', 'street:g00', 'story:Big Man', 'voice:deja', 'show:good']);
    expect(l.items[0].lines.map((x) => x.text)).toEqual(['two', 'three', 'one']);
    const s = l.items.find((i) => i.id === 'show:good')!;
    expect(s.lines.length).toBe(2); // lines 0 and 1; line 2 has no recording, line 3 alone is shorter than the first stretch
    expect(s.clips.length).toBe(3);
    expect(s.gaps).toEqual([0.12, 0.4, 0.4]);
    expect(s.missing).toBe(1);
    expect(l.unrecordedLines).toBe(1);
    expect(l.showsLeftOut).toBe(1); // under 18 s
    expect(l.silentCast).toBe(1);
  });
  it('builds from the real banks: every kind is there and every clip is inside its bank file', () => {
    const talk = (json('public/voice/manifest-talk.json') as PackManifest).entries, bank = (json('public/voice/manifest.json') as PackManifest).entries;
    return import('@/audio/voice/shows').then(async ({ TALK_SHOWS, ADS }) => {
      const { CAST, registerShowCast } = await import('@/audio/voice/cast');
      const { parseExtraShows } = await import('@/audio/voice/shows/extra');
      const x = parseExtraShows(json('src/audio/voice/shows/extra-shows.json')), w = parseExtraShows(json('src/audio/voice/shows/writers-shows.json'));
      registerShowCast(x.cast); registerShowCast(w.cast);
      const shows = [...TALK_SHOWS, ...x.shows, ...w.shows, ...ADS, ...x.ads, ...w.ads];
      const l = L.buildLabList({ talk, bank, shows, cast: [...CAST, ...x.cast, ...w.cast] });
      const n = (g: string) => l.items.filter((i) => i.group === g).length;
      expect(n('street')).toBe(12);
      expect(n('hosts')).toBeGreaterThan(15);
      expect(n('story')).toBeGreaterThan(0);
      expect(n('skits')).toBeGreaterThan(0);
      const all: Record<string, number> = {};
      for (const i of l.items) for (const c of i.clips) all[c.file] ??= readFileSync(resolve(__dirname, '../../../public/voice', c.file)).length;
      for (const i of l.items) { expect(i.gaps.length).toBe(i.clips.length); for (const c of i.clips) expect(c.off + c.len).toBeLessThanOrEqual(all[c.file]); }
      // the share of each show that /radio can play, for the report
      const keys = new Set([...Object.keys(talk), ...Object.keys(bank)]);
      const airs = shows.filter((s) => S.keepRecorded(s.lines.map((y) => ({ who: y.who, text: y.text, parodyOf: y.parodyOf })), (y) => { const k = L.hostKeys(s, y); return k.length > 0 && k.every((z) => keys.has(z)); }));
      console.log('RADIOLAB', { hosts: n('hosts'), street: n('street'), story: n('story'), skits: n('skits'), unrecorded: l.unrecordedLines, left: l.showsLeftOut, silent: l.silentCast, shows: shows.length, air: airs.filter((s) => s.kind !== 'ad').length, airAds: airs.filter((s) => s.kind === 'ad').length, ads: shows.filter((s) => s.kind === 'ad').length });
    });
  });
});

describe('RADIOLAB: notes and Markdown', () => {
  const mem = () => { const m = new Map<string, string>(); return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => { m.set(k, v); } }; };
  it('writes what the review page writes, survives a reload, and a second tap takes a vote back', () => {
    const store = mem();
    const n = new N.Notes(store);
    const st = { id: 'station:talk', kind: 'Stations' as const, title: 'WBSY Talk', n: 1 };
    n.vote({ id: 'voice:buck', kind: 'Radio voices', title: 'Buck', n: 0 }, 'down');
    n.note({ id: 'voice:buck', kind: 'Radio voices', title: 'Buck', n: 0 }, 'too flat\nslow down');
    n.vote(st, 'up');
    n.note({ id: 'show:x', kind: 'Skits', title: 'X', n: 0 }, 'ha');
    expect(new N.Notes(store).markdown(new Date(2026, 11, 24))).toBe(
      '# Review votes, 2026-12-24\n\n1 up, 1 down, 2 notes.\n\n## Skits\n\n- NOTE: X (show:x)\n  ha\n\n## Stations\n\n- KEEP: WBSY Talk (station:talk)\n\n## Radio voices\n\n- CHANGE: Buck (voice:buck)\n  too flat\n  slow down\n');
    n.vote(st, 'up');
    expect(n.markdown()).not.toContain('station:talk');
  });
  it('a store that refuses or holds junk does not break it', () => {
    const n = new N.Notes({ getItem: () => '{nope', setItem: () => { throw new Error('full'); } });
    n.vote({ id: 'station:a', kind: 'Stations', title: 'A', n: 0 }, 'up');
    expect(n.saved).toBe(false);
    expect(n.markdown()).toContain('KEEP: A (station:a)');
    expect(() => new N.Notes(null)).not.toThrow();
  });
});

describe('RADIOLAB: the skip rule', () => {
  const lines = (n: number, parody = false) => Array.from({ length: n }, (_, i) => ({ who: 'buck', text: String(i), ...(parody && i === 0 ? { parodyOf: 'x' } : {}) }));
  it('skips unrecorded lines, needs 60 percent, and needs every line of a parody show', () => {
    expect(S.keepRecorded(lines(10), (l) => Number(l.text) < 6)!.length).toBe(6);
    expect(S.keepRecorded(lines(10), (l) => Number(l.text) < 5)).toBeNull();
    expect(S.keepRecorded(lines(10, true), (l) => Number(l.text) < 9)).toBeNull();
    expect(S.keepRecorded(lines(3, true), () => true)!.length).toBe(3);
    expect(S.keepRecorded([], () => true)).toBeNull();
  });
  it('the schedule passes over a refused show, and airs nothing rather than an unrecorded one', () => {
    const t = new S.TalkSchedule(() => 0.5, [show('bad', ['x', 'x']), show('good', ['buck', 'buck'])], [show('ad-bad', ['x'], 'ad')]);
    t.keep = (ls) => S.keepRecorded(ls, (l) => l.who === 'buck');
    for (let i = 0; i < 6; i++) { const b = i ? t.advance({}) : t.ensure({}); expect(b.show.id).toBe('good'); }
    const none = new S.TalkSchedule(() => 0.5, [show('bad', ['x'])], []);
    none.keep = () => null;
    expect(none.ensure({}).lines).toEqual([]);
  });
  it('with no recordings the talk station never calls the browser voice', async () => {
    const speak = vi.fn();
    const page = new E.RadioPage({
      speech: { speak, cancel() { /* */ }, pause() { /* */ }, resume() { /* */ }, getVoices: () => [{ name: 'F', lang: 'en-US' }] },
      makeUtterance: (text) => ({ text, voice: null, pitch: 1, rate: 1, volume: 1, lang: 'en-US', onend: null, onerror: null }),
      recordedOnly: true, packBase: null,
    });
    page.tune('talk');
    for (let i = 0; i < 6; i++) await Promise.resolve();
    page.tick(1);
    expect(speak).not.toHaveBeenCalled();
    expect(page.status().text).toBe('No recordings to play');
    expect(page.director.activeTalk).toBe(page.talk);
    page.dispose();
  });
});

describe('RADIOLAB: on the page', () => {
  it('the lab is the last tile and lies past the last station; arrows move and vote; stations take votes', async () => {
    localStorage.clear();
    document.body.innerHTML = '';
    const page = new E.RadioPage({ speech: null, makeUtterance: (text) => ({ text, voice: null, pitch: 1, rate: 1, volume: 1, lang: 'en-US', onend: null, onerror: null }), recordedOnly: true });
    const root = document.createElement('div'); root.id = 'app'; document.body.appendChild(root);
    const off = U.mount(root, page, { reduced: true, raf: false, labLoad: async () => fakeList() });
    (root.querySelector('.c-rate .thumb.up') as HTMLButtonElement).click();
    expect(root.querySelector('.n-state')!.textContent).toBe('1 up, 0 down, 0 notes');
    const tiles = root.querySelector('.stations .dial')!;
    expect(tiles.lastElementChild!.classList.contains('labtile')).toBe(true);
    (tiles.lastElementChild as HTMLButtonElement).click();
    await new Promise((r) => setTimeout(r, 0));
    const title = () => root.querySelector('.lab-title')!.textContent;
    const key = (k: string) => document.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true }));
    expect(root.classList.contains('lab-open')).toBe(true);
    expect(title()).toBe('Buck');
    key('ArrowRight'); expect(title()).toBe('Deja');
    key('ArrowLeft'); expect(title()).toBe('Buck');
    key('ArrowDown');
    expect(root.querySelector('.lab .thumb.down')!.getAttribute('aria-pressed')).toBe('true');
    expect(root.querySelector('.n-state')!.textContent).toBe('1 up, 1 down, 0 notes');
    key('Escape');
    expect(root.classList.contains('lab-open')).toBe(false);
    off(); page.dispose();
    expect(typeof lab.loadLabList).toBe('function');
  });
});
