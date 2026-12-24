// @vitest-environment jsdom
// RADIOCLEAN: `?radio2=1` auto-fill of a SoundCloud station from the account's own list (fake widget).
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { ScStation, type ScApi, type ScEnv } from '@/audio/sc/ScStation';
import { autoFillFor, djFromTitle, radio2On, AUTOFILL_STATIONS } from '@/audio/sc/radio2';
import type { CuratedMix } from '@/audio/sc/mixes';

const tick = async () => { await new Promise((r) => setTimeout(r, 0)); for (let i = 0; i < 8; i++) await Promise.resolve(); };
const min = (m: number) => m * 60000;
const snd = (i: number, mins: number, title = `Show ${i} @ The Lot Radio`) => ({ id: i, title, user: { username: 'Lot' }, duration: min(mins), permalink_url: `https://soundcloud.com/lot/s${i}` });
const pool: CuratedMix[] = [1, 2].map((i) => ({ url: `https://soundcloud.com/lot/pool${i}`, title: `Pool ${i}`, dj: `Pooler ${i}`, checked: 'page-opened', minutes: 60 }));

function make(pages: Array<ReturnType<typeof snd>[]>, over: Partial<ScEnv> = {}, af: ReturnType<typeof autoFillFor> | null = autoFillFor('weird', true)) {
  let shown = 1;
  const w = {
    skips: [] as number[], loads: [] as string[], plays: 0, vols: [] as number[], handlers: new Map<string, Array<() => void>>(),
    bind(e: string, fn: () => void) { const a = this.handlers.get(e) ?? []; a.push(fn); this.handlers.set(e, a); },
    load(u: string, o?: { callback?: () => void }) { this.loads.push(u); o?.callback?.(); },
    play() { this.plays++; }, pause() {}, setVolume(v: number) { this.vols.push(v); }, seekTo() {}, next() {}, prev() {},
    skip(i: number) { this.skips.push(i); if (i >= pages.slice(0, shown).flat().length - 1 && shown < pages.length) shown++; },
    getSounds(cb: (s: unknown[]) => void) { cb(pages.slice(0, shown).flat()); },
    getCurrentSound(cb: (s: unknown) => void) { cb(pages.flat()[w.skips.at(-1) ?? 0]); }, getDuration(cb: (n: number) => void) { cb(3600000); },
    getCurrentSoundIndex(cb: (i: number) => void) { cb(w.skips.at(-1) ?? 0); },
  };
  const api = { Widget: Object.assign(() => { queueMicrotask(() => w.handlers.get('ready')?.forEach((fn) => fn())); return w; }, { Events: { READY: 'ready', PLAY: 'play', FINISH: 'finish', ERROR: 'error', PLAY_PROGRESS: 'playProgress' } }) } as unknown as ScApi;
  const sc = new ScStation({
    config: { id: 'weird', name: 'The Lot Radio', match: null, storageKey: 'k.weird', sources: ['https://soundcloud.com/lot/tracks'], randomStart: true, mixes: pool, autoFill: af ?? undefined },
    loadApi: async () => api, canLoad: () => true, hour: () => 12, random: () => 0, storage: { load: () => [], save: () => undefined }, feed: null, ...over,
  });
  return { sc, w };
}
beforeEach(() => { document.body.innerHTML = ''; });

describe('radio2 switch', () => {
  it('is ON by default and off only for ?radio2=0 (the way back to the old behaviour)', () => {
    expect(radio2On('')).toBe(true); expect(radio2On('?radio2=0')).toBe(false); expect(radio2On('?x=1&radio2=1')).toBe(true); expect(radio2On('?x=1&radio2=0')).toBe(false);
    expect(autoFillFor('weird', radio2On(''))?.minMs).toBe(min(30));
    expect(autoFillFor('weird', radio2On('?radio2=0'))).toBeUndefined();
    expect(autoFillFor('weird', false)).toBeUndefined();
    expect(autoFillFor('hiphop', true)).toBeUndefined(); expect(autoFillFor('sc', true)).toBeUndefined();
    expect(autoFillFor('weird', true)?.minMs).toBe(min(30));
    expect(Object.keys(AUTOFILL_STATIONS)).toContain('dublab');
  });
  it('prewarm is allowed on desktop tiers and never on the phone tier', async () => {
    const { prewarmAllowed } = await import('@/audio/sc/radio2');
    expect(prewarmAllowed(false, true)).toBe(true);
    expect(prewarmAllowed(true, true)).toBe(false);
    expect(prewarmAllowed(false, false)).toBe(false);
  });
  it('a phone-tier director never builds the neighbouring stations; a desktop one does, after a few seconds', async () => {
    vi.useFakeTimers();
    try {
      const { RadioDirector } = await import('@/audio/RadioDirector');
      const { TalkPlayer } = await import('@/audio/talk/TalkPlayer');
      const { Library } = await import('@/audio/library/Library');
      const mk = (phone: boolean) => {
        const talk = new TalkPlayer({ speech: null, makeUtterance: () => { throw new Error('x'); }, audio: { sting: () => 0, setBed: () => undefined, volume: () => 1 } }, []);
        // not "classic" (no injected feed key): every SoundCloud station has auto-fill. canLoad false keeps the widget out of it.
        const d = new RadioDirector(new Library(null), talk, undefined, undefined, { phone, scEnv: { canLoad: () => false, storage: null }, liveEnv: { canLoad: () => false }, autoSkip: false, shuffleStart: false });
        const spies = d.scStations.map((s) => vi.spyOn(s, 'prewarm'));
        d.setOn(true); d.selectById('bkhouse');
        return { d, spies };
      };
      const ph = mk(true); await vi.advanceTimersByTimeAsync(6000);
      expect(ph.spies.some((x) => x.mock.calls.length > 0)).toBe(false);
      const dk = mk(false); await vi.advanceTimersByTimeAsync(6000);
      expect(dk.spies.filter((x) => x.mock.calls.length > 0).length).toBeGreaterThan(0);
    } finally { vi.useRealTimers(); }
  });
  it('the hip hop and Radio SC stations are not auto-filled (hip hop keeps its hand-checked pool); every account station is, at 30 minutes', () => {
    expect(autoFillFor('hiphop', true)).toBeUndefined();
    expect(autoFillFor('sc', true)).toBeUndefined();
    for (const id of ['bkhouse', 'dublab', 'boogie', 'weird', 'yard', 'flashback', 'latin']) expect(autoFillFor(id, true)?.minMs).toBe(min(30));
  });
  it('reads the DJ name from a title', () => {
    expect(djFromTitle('Rico | Boiler Room: Osaka')).toBe('Rico');
    expect(djFromTitle('Caim  @ The Lot Radio 11-19-2026')).toBe('Caim');
    expect(djFromTitle('', 'User')).toBe('User');
    // RADIOAIR: titles the in-game run of 30 Nov showed giving a show or mix name instead of a person
    expect(djFromTitle('Human Pitch with Simisea: Fishmans special @ The Lot Radio 11-30-2026')).toBe('Simisea');
    expect(djFromTitle('Dekmantel Mix 521 - Ma Sha')).toBe('Ma Sha');
    expect(djFromTitle('Hannah Laing / Boiler Room LA: Teletech')).toBe('Hannah Laing');
    expect(djFromTitle('Plastician - 25 October 2026')).toBe('Plastician');
  });
});

describe('auto-fill from the widget list', () => {
  it('skips short sounds (under 30 min) and plays one of the long ones, with a title and a DJ name', async () => {
    const { sc, w } = make([[snd(0, 5), snd(1, 60), snd(2, 8), snd(3, 90)]]);
    sc.setActive(true); await tick();
    expect(w.skips).toEqual([1]); // random() = 0 -> first eligible, index 1 (the 5 minute clip is skipped)
    expect(sc.nowPlaying?.title).toMatch(/Show 1/);
    expect(sc.djClock === null || sc.djClock.dj === 'Show 1').toBe(true);
  });

  it('plays an unheard set each time and starts a new round when all were heard', async () => {
    const { sc, w } = make([[snd(0, 60), snd(1, 60), snd(2, 60)]]);
    sc.setActive(true); await tick();
    sc.next(); await tick(); sc.next(); await tick(); sc.next(); await tick();
    expect(new Set(w.skips.slice(0, 3)).size).toBe(3);
    expect(w.skips.length).toBeGreaterThanOrEqual(4); // fourth pick: new round, no crash
  });

  it('loads another page, muted, when the first holds nothing long enough', async () => {
    const { sc, w } = make([[snd(0, 4), snd(1, 6)], [snd(2, 70), snd(3, 5)]]);
    sc.setActive(true); await tick();
    await new Promise((r) => setTimeout(r, 2700)); await tick();
    expect(w.vols).toContain(0);
    expect(w.skips).toContain(1); // the page-load skip to the last sound
    expect(w.skips.at(-1)).toBe(2); // then the long set of page two
  }, 10000);

  it('falls back to the hand-checked pool when the list is empty', async () => {
    const { sc, w } = make([[]]);
    sc.setActive(true); await tick(); await tick();
    expect(w.loads.some((u) => u.includes('/lot/pool'))).toBe(true);
  });

  it('falls back to the pool when nothing is long enough', async () => {
    const { sc, w } = make([[snd(0, 4), snd(1, 6)]]);
    sc.setActive(true); await tick(); await new Promise((r) => setTimeout(r, 2700)); await tick();
    expect(w.loads.some((u) => u.includes('/lot/pool'))).toBe(true);
  }, 10000);

  it('prewarm builds the player without playing, and tuning then picks a set and plays', async () => {
    const { sc, w } = make([[snd(0, 60), snd(1, 60)]]);
    sc.prewarm(); await tick();
    expect(sc.status).toBe('ready'); expect(w.plays).toBe(0); expect(w.skips).toEqual([]);
    sc.setActive(true); await tick();
    expect(w.skips.length).toBe(1); expect(w.plays).toBeGreaterThan(0);
  });

  it('without the switch the station behaves as before: the curated pool leads, no auto-fill picking', async () => {
    const { sc, w } = make([[snd(0, 60), snd(1, 60)]], {}, null);
    sc.setActive(true); await tick();
    expect(sc.mixUrl).toContain('/lot/pool'); // the hand-checked pool leads, the account is only the fallback
    sc.prewarm(); expect(sc.status === 'ready' || sc.status === 'loading').toBe(true);
  });
});
