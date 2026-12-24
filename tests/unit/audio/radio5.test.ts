// @vitest-environment jsdom
// RADIO5 (24 Dec): the 14-station dial, retired ids, the DJ announced over ducked music that never stops (streams and the SoundCloud
// player), and the crate. Fakes throughout: nothing here is heard.
import { describe, it, expect } from 'vitest';
import { readFileSync, statSync } from 'node:fs';
import { RadioDirector, migrateScLinks, CRATE_ANNOUNCE_S } from '@/audio/RadioDirector';
import { CATALOG, RETIRED_STATIONS, resolveStationId, catalogEntry } from '@/audio/stations';
import { Crate, CRATE_TRACKS, CRATE_MIX_S, matchRate, type CrateDeck } from '@/audio/crate';
import { ANNOUNCER_DUCK, ANNOUNCER_DJ_DUCK } from '@/audio/announcer/Announcer';
import { LiveStation, type AudioLike } from '@/audio/live/LiveStation';
import { ScStation, type ScApi } from '@/audio/sc/ScStation';
import { DANCE_SPECS } from '@/game/danceRecords';
import { Library } from '@/audio/library/Library';
import { TalkPlayer, type SpeechLike, type UtteranceLike } from '@/audio/talk/TalkPlayer';

class Deck implements CrateDeck {
  src = ''; volume = 1; paused = true; currentTime = 0; duration = 100; playbackRate = 1; preload = 'none';
  volumes: number[] = []; plays = 0; pauses = 0;
  private fns = new Map<string, Array<(e?: unknown) => void>>();
  play() { this.plays++; this.paused = false; }
  pause() { this.pauses++; this.paused = true; }
  load() { /* */ }
  addEventListener(t: string, fn: (e?: unknown) => void) { this.fns.set(t, [...(this.fns.get(t) ?? []), fn]); }
  removeEventListener() { /* */ }
  emit(t: string) { this.fns.get(t)?.forEach((f) => f()); }
}
const talk = () => new TalkPlayer({ speech: null, makeUtterance: () => { throw new Error('x'); }, audio: { sting: () => 0, setBed: () => undefined, volume: () => 1 } }, []);
const speech = () => {
  const said: UtteranceLike[] = [];
  const s: SpeechLike = { speak: (u) => { said.push(u); }, cancel() {}, pause() {}, resume() {}, getVoices: () => [{ name: 'Daniel', lang: 'en-GB', localService: true }] };
  return { s, said, finish: () => said[said.length - 1]?.onend?.() };
};
const mkUtt = (text: string): UtteranceLike => ({ text, voice: null, pitch: 1, rate: 1, volume: 1, lang: '', onend: null, onerror: null });
const run = (d: RadioDirector, seconds: number, step = 0.1) => { for (let t = 0; t < seconds - 1e-9; t += step) d.update(step); };

describe('the dial', () => {
  it('has 14 stations, no more than the 17 of the game the owner named; every retired id and name has a home', () => {
    expect(CATALOG).toHaveLength(14);
    for (const [old, to] of Object.entries(RETIRED_STATIONS)) {
      expect(catalogEntry(to), old).toBeDefined();
      expect(catalogEntry(old), old).toBeUndefined();
      expect(resolveStationId(old)).toBe(to);
    }
    expect(resolveStationId('constructor')).toBe('constructor');
    for (const [stored, to] of [['beat', 'hiphop'], ['dublab', 'sc'], ['groupchat', 'talk']]) {
      const d = new RadioDirector(new Library(), talk(), undefined, undefined, { feed: null, scEnv: { canLoad: () => false }, lastStore: { get: () => stored, set: () => undefined } });
      expect(d.current.id).toBe(to);
      d.dispose();
    }
    const d = new RadioDirector(new Library(), talk(), undefined, undefined, { feed: null, scEnv: { canLoad: () => false } });
    for (const [name, to] of [['181.FM The Beat', 'hiphop'], ['Dekmantel Podcast', 'sc'], ['WBSY Talk (voice unavailable on this device)', 'talk'], ['WNYC 93.9 FM', 'wnyc']]) {
      expect(d.selectByName(name), name).toBe(true);
      expect(d.current.id).toBe(to);
    }
  });

  it('moves links pasted under a retired SoundCloud station to its new home', () => {
    const k = 'gta-bedstuy.radio.sc.v1';
    localStorage.setItem(`${k}.dublab`, JSON.stringify({ v: 1, mixes: [{ url: 'https://soundcloud.com/a/one' }] }));
    migrateScLinks('dublab', 'sc');
    expect(localStorage.getItem(k)).toContain('soundcloud.com/a/one');
    expect(localStorage.getItem(`${k}.dublab`)).toBeNull();
    localStorage.removeItem(k);
  });
});

describe('the DJ is named over music that ducks and never stops', () => {
  it('live stream: the element volume goes down under the voice and comes back; it is never paused, reloaded or silenced', () => {
    const audio = new Deck();
    const sp = speech();
    const d = new RadioDirector(new Library(), talk(), undefined, undefined, {
      feed: null, scEnv: { canLoad: () => false }, liveEnv: { createAudio: () => audio as AudioLike, canLoad: () => true, fetchJson: async () => ({}), random: () => 0 },
      voice: { speech: sp.s, makeUtterance: mkUtt, volume: () => 1, random: () => 0 },
    });
    d.selectById('wfmu');
    d.setScVolume(0.8);
    d.setOn(true);
    audio.emit('playing');
    const src = audio.src;
    const seen: number[] = [];
    for (let i = 0; i < 200; i++) { d.update(0.1); seen.push(audio.volume); if (sp.said.length && i % 20 === 0) sp.finish(); }
    for (let i = 0; i < 8; i++) { sp.finish(); run(d, 1); }
    expect(sp.said.length).toBeGreaterThan(0);
    expect(Math.min(...seen)).toBeLessThan(0.8 * 0.6);
    expect(Math.min(...seen)).toBeGreaterThan(0.1);
    expect(audio.volume).toBeCloseTo(0.8, 5);
    expect(audio.pauses).toBe(0);
    expect(audio.src).toBe(src);
    d.dispose();
  });

  it('SoundCloud: the duck goes through the widget\'s own setVolume and pause is never called', async () => {
    const vols: number[] = [];
    let pauses = 0;
    const api = {
      Widget: Object.assign(() => {
        const h = new Map<string, () => void>();
        const w = {
          bind: (e: string, fn: () => void) => { h.set(e, fn); }, load: (_u: string, o?: { callback?: () => void }) => o?.callback?.(),
          play: () => h.get('play')?.(), pause: () => { pauses++; }, setVolume: (v: number) => { vols.push(v); }, seekTo() {}, skip() {}, next() {}, prev() {},
          getSounds: (cb: (s: unknown[]) => void) => cb([]), getCurrentSound: (cb: (s: unknown) => void) => cb({ title: 'T', user: { username: 'U' } }), getDuration: (cb: (n: number) => void) => cb(3600000),
        };
        queueMicrotask(() => h.get('ready')?.());
        return w;
      }, { Events: { READY: 'ready', PLAY: 'play', PAUSE: 'pause', FINISH: 'finish', ERROR: 'error', PLAY_PROGRESS: 'playProgress' } }),
    } as unknown as ScApi;
    const sc = new ScStation({ config: { id: 'sc', name: 'T', match: null, storageKey: 'r5' }, feed: null, loadApi: async () => api, canLoad: () => true, storage: { load: () => [{ url: 'https://soundcloud.com/a/b' }], save: () => undefined } });
    sc.setVolume(0.8);
    sc.setActive(true);
    for (let k = 0; k < 4; k++) { await new Promise((r) => setTimeout(r, 0)); for (let i = 0; i < 8; i++) await Promise.resolve(); }
    sc.setDuck(ANNOUNCER_DJ_DUCK);
    expect(vols.at(-1)).toBe(Math.round(0.8 * ANNOUNCER_DJ_DUCK * 100));
    sc.setDuck(ANNOUNCER_DUCK);
    expect(vols.at(-1)).toBe(Math.round(0.8 * ANNOUNCER_DUCK * 100));
    expect(vols.at(-1)!).toBeGreaterThan(0);
    sc.setDuck(1);
    expect(vols.at(-1)).toBe(80);
    expect(pauses).toBe(0);
    sc.dispose();
  });
});

describe('the crate', () => {
  it('lists only tracks that are in the repository and credited; the added files stay under 25 MB', () => {
    const credits = readFileSync('docs/CREDITS.md', 'utf8');
    let added = 0;
    for (const t of CRATE_TRACKS) {
      const size = statSync(`public/records/${t.id}.mp3`).size;
      expect(size, t.id).toBeGreaterThan(10000);
      expect(t.licence).toMatch(/^CC(0| BY(-SA)? \d\.\d)$/);
      expect(credits, t.id).toContain(t.id.startsWith('cr-') ? t.id : t.artist);
      if (t.id.startsWith('cr-')) added += size;
    }
    expect(added).toBeLessThan(25e6);
    for (const t of CRATE_TRACKS.filter((x) => x.id.startsWith('dc-'))) {
      const r = DANCE_SPECS.find((x) => x.id.endsWith(t.id.slice(3)))!;
      expect(r, t.id).toBeDefined();
      expect(JSON.stringify(r)).toContain(t.artist);
      expect(r.bpm, t.id).toBe(t.bpm);
    }
  });

  it('loads nothing until wanted, then mixes: tempo met within 8 percent, both decks cross-faded, one left playing', () => {
    const decks: Deck[] = [];
    const tracks = CRATE_TRACKS.filter((t) => t.id === 'cr-bouncing' || t.id === 'cr-peppy-pepe');
    const c = new Crate({ createAudio: () => { const d = new Deck(); decks.push(d); return d; }, base: 'r/', random: () => 0, tracks, offline: () => false });
    expect(decks).toHaveLength(0);
    c.setVolume(1);
    c.want(true);
    expect(decks).toHaveLength(1);
    expect(decks[0].src).toBe('r/cr-bouncing.mp3');
    decks[0].currentTime = decks[0].duration - CRATE_MIX_S;
    for (let i = 0; i < 30; i++) c.update(0.1);
    expect(decks).toHaveLength(2);
    expect(decks[1].playbackRate).toBeCloseTo(120 / 124, 3);
    expect(decks[0].volume).toBeGreaterThan(0.3);
    expect(decks[1].volume).toBeGreaterThan(0.3);
    for (let i = 0; i < 40; i++) c.update(0.1);
    expect(c.mixing).toBe(false);
    expect(decks[0].paused).toBe(true);
    expect(decks[1].volume).toBe(1);
    expect(c.track!.id).toBe('cr-peppy-pepe');
    expect(matchRate(90, 180)).toBe(1);
    expect(matchRate(100, 140)).toBe(1);
    c.setDuck(0.3);
    expect(decks[1].volume).toBeCloseTo(0.3, 5);
  });

  it('covers a station that is still connecting, fades under it when it plays, and stops when the radio goes off', () => {
    const stream = new Deck(); const clip = new Deck();
    const d = new RadioDirector(new Library(), talk(), undefined, undefined, {
      feed: null, scEnv: { canLoad: () => false }, liveEnv: { createAudio: () => stream as AudioLike, canLoad: () => true, fetchJson: async () => ({}), random: () => 0 },
      crate: new Crate({ createAudio: () => clip, base: 'r/', random: () => 0, offline: () => false }),
    });
    d.selectById('wfmu');
    d.setScVolume(1);
    d.setOn(true);
    expect(clip.plays).toBe(0);
    run(d, 2);
    expect(clip.paused).toBe(false);
    expect(d.crateCovers).toBe(true);
    expect(d.trackName).toContain('In the crate:');
    expect(d.nowLink!.url).toMatch(/^https:/);
    stream.emit('playing');
    d.update(1);
    expect(stream.volume).toBeGreaterThan(0.2);
    expect(stream.volume).toBeLessThan(0.8);
    expect(clip.volume).toBeGreaterThan(0.2);
    run(d, 3);
    expect(stream.volume).toBe(1);
    expect(clip.paused).toBe(true);
    d.selectById('u80s');
    run(d, 2);
    d.setOn(false);
    expect(clip.paused).toBe(true);
    d.dispose();
  });

  it('with no network it stays on the station instead of hopping the dial, and the host introduces the crate', () => {
    const clip = new Deck(); clip.duration = 1e6;
    const sp = speech();
    let offline = true;
    const d = new RadioDirector(new Library(), talk(), undefined, undefined, {
      feed: null, scEnv: { canLoad: () => false },
      crate: new Crate({ createAudio: () => clip, base: 'r/', random: () => 0, offline: () => offline }),
      voice: { speech: sp.s, makeUtterance: mkUtt, volume: () => 1, random: () => 0.5 },
    });
    d.setOn(true);
    for (let t = 0; t < CRATE_ANNOUNCE_S + 20; t += 0.5) { d.update(0.5); if (t % 3 === 0) sp.finish(); }
    expect(d.current.id).toBe('bkhouse');
    expect(clip.paused).toBe(false);
    expect(sp.said.filter((u) => /from our own crate/.test(u.text))).toHaveLength(1);
    for (let t = 0; t < 300; t += 1) { d.update(1); sp.finish(); }
    expect(sp.said.filter((u) => /from our own crate/.test(u.text))).toHaveLength(1);
    offline = false;
    d.dispose();
  });
});
