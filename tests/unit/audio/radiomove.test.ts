// @vitest-environment jsdom
/**
 * RADIOMOVE: a tuned station really plays, or the radio moves on by itself and says so. The real RadioDirector with a fake
 * SoundCloud widget and a fake media element over a fake "network" that decides what answers. Nothing here is heard.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { ScStation, type ScApi } from '@/audio/sc/ScStation';
import { RadioDirector, type DirectorOptions } from '@/audio/RadioDirector';
import { Crate } from '@/audio/crate';
import { Library } from '@/audio/library/Library';
import { TalkPlayer } from '@/audio/talk/TalkPlayer';
import type { AudioLike } from '@/audio/live/LiveStation';
import { NUDGE_S, NEXT_MIX_S, STATION_GIVEUP_S, MAX_HOPS, localGoodStore } from '@/audio/startRule';

const EVENTS = { READY: 'ready', PLAY: 'play', PAUSE: 'pause', FINISH: 'finish', ERROR: 'error', PLAY_PROGRESS: 'playProgress' };
const URLS = ['https://soundcloud.com/a/one', 'https://soundcloud.com/b/two', 'https://soundcloud.com/c/three'];

/** Seconds from play() to moving media, or null when it never answers. */
let net: (station: string, url: string) => number | null;
let clock = 0;
let dir: RadioDirector;
let widgets: FakeWidget[] = [];
let audios: FakeAudio[] = [];
let toasts: string[] = [];
let hidden = false;
let offline = false;
/** False = the browser refuses sound until a tap: nothing answers play(). */
let allowed = true;

class Media { startsAt: number | null = null; moving = false; dead = false; }

class FakeWidget {
  handlers = new Map<string, Array<(e?: unknown) => void>>();
  calls: string[] = [];
  loaded: string[] = [];
  posMs = 0;
  m = new Media();
  constructor(readonly station: string, public url: string) { this.loaded.push(url); }
  bind(e: string, fn: (x?: unknown) => void) { this.handlers.set(e, [...(this.handlers.get(e) ?? []), fn]); }
  emit(e: string, p?: unknown) { this.handlers.get(e)?.forEach((f) => f(p)); }
  load(u: string, o?: { callback?: () => void }) { this.calls.push('load'); this.url = u; this.loaded.push(u); this.m = new Media(); this.posMs = 0; o?.callback?.(); }
  play() {
    this.calls.push('play');
    const d = allowed ? net(this.station, this.url) : null;
    if (d !== null && this.m.startsAt === null) this.m.startsAt = clock + d;
  }
  pause() { this.calls.push('pause'); this.m.moving = false; this.m.startsAt = null; }
  setVolume() { /* */ }
  seekTo(ms: number) { this.posMs = ms; }
  next() { /* */ }
  prev() { /* */ }
  getCurrentSound(cb: (s: unknown) => void) { cb({ title: 'Mix', user: { username: 'DJ Fake' } }); }
  getDuration(cb: (ms: number) => void) { cb(3_600_000); }
  step() {
    if (this.m.startsAt === null || this.m.dead || clock < this.m.startsAt) return;
    if (!this.m.moving) { this.m.moving = true; this.emit('play'); }
    this.posMs += 250;
    this.emit('playProgress', { currentPosition: this.posMs });
  }
}

class FakeAudio implements AudioLike {
  src = ''; volume = 1; paused = true; currentTime = 0; preload = '';
  m = new Media();
  station = '';
  private h = new Map<string, Array<(e?: unknown) => void>>();
  play() {
    this.paused = false;
    this.station = dir.current.id;
    if (!allowed) { this.paused = true; return Promise.reject(Object.assign(new Error('no'), { name: 'NotAllowedError' })); }
    const d = net(this.station, this.src);
    if (d !== null && this.m.startsAt === null) this.m.startsAt = clock + d;
    return Promise.resolve();
  }
  pause() { this.paused = true; this.m.moving = false; this.m.startsAt = null; }
  load() { this.m = new Media(); }
  removeAttribute() { this.src = ''; }
  addEventListener(t: string, fn: (e?: unknown) => void) { this.h.set(t, [...(this.h.get(t) ?? []), fn]); }
  removeEventListener() { /* */ }
  emit(t: string) { (this.h.get(t) ?? []).forEach((f) => f()); }
  step() {
    if (this.m.startsAt === null || this.m.dead || this.paused || clock < this.m.startsAt) return;
    if (!this.m.moving) { this.m.moving = true; this.emit('playing'); }
    this.currentTime += 0.25;
    this.emit('timeupdate');
  }
}

beforeEach(() => { clock = 0; widgets = []; audios = []; toasts = []; hidden = false; offline = false; allowed = true; net = () => 1; vi.useFakeTimers(); document.body.innerHTML = ''; localStorage.clear(); });
afterEach(() => { dir?.dispose(); vi.useRealTimers(); });

const flush = async () => { for (let i = 0; i < 20; i++) await Promise.resolve(); };
const crate = () => new Crate({ createAudio: () => new FakeCrateDeck(), base: './records/', offline: () => offline });
class FakeCrateDeck extends FakeAudio { duration = 200; playbackRate = 1; override play() { this.paused = false; return Promise.resolve(); } }

function make(opts: Partial<DirectorOptions> = {}): RadioDirector {
  const api = { Widget: Object.assign((f: HTMLIFrameElement) => {
    const w = new FakeWidget(dir.current.id, decodeURIComponent(f.src.split('url=')[1].split('&')[0]));
    widgets.push(w);
    queueMicrotask(() => w.emit('ready'));
    return w;
  }, { Events: EVENTS }) } as unknown as ScApi;
  dir = new RadioDirector(new Library(null), new TalkPlayer({ speech: null, makeUtterance: () => { throw new Error('x'); }, audio: { sting: () => 0, setBed: () => undefined, volume: () => 1 } }, []), undefined, undefined, {
    feed: null,
    phone: true,
    hidden: () => hidden,
    offline: () => offline,
    scEnv: { loadApi: async () => api, canLoad: () => !offline, now: () => clock * 1000, hour: () => 12, touch: () => false, storage: { load: () => URLS.map((url) => ({ url })), save: () => undefined } },
    liveEnv: { createAudio: () => { const a = new FakeAudio(); audios.push(a); return a; }, now: () => clock * 1000, canLoad: () => !offline, doc: () => null, fetchJson: async () => ({}), random: () => 0 },
    ...opts,
  });
  dir.onToast = (m) => toasts.push(m);
  return dir;
}

async function run(s: number) {
  for (let t = 0; t < s - 1e-9; t += 0.25) {
    clock += 0.25;
    await vi.advanceTimersByTimeAsync(250);
    for (const w of widgets) w.step();
    for (const a of audios) a.step();
    dir.update(0.25);
  }
}
/** Tunes in; `tap` is the listener's next key or click once the player is up (what tells a dead mix from a browser block on a fresh page). */
async function tune(id: string, tap = true) { dir.setOn(true); dir.selectById(id); await flush(); if (tap) dir.userStart(); }
const sc = (id: string) => dir.scStation(id) as ScStation;
const moving = () => (dir.current.kind === 'sc' ? widgets.some((w) => w.station === dir.current.id && w.m.moving) : audios.some((a) => a.station === dir.current.id && a.m.moving));
const plays = (w: FakeWidget) => w.calls.filter((c) => c === 'play').length;

describe('RADIOMOVE: the start rule', () => {
  it('numbers: one more play, then the next mix, then the next station', () => {
    expect(NUDGE_S).toBeLessThan(NEXT_MIX_S);
    expect(NEXT_MIX_S).toBeLessThan(STATION_GIVEUP_S);
    expect(NEXT_MIX_S).toBeGreaterThan(8); // a slow phone that starts at 8 s keeps its mix
  });

  it('a mix that never moves gets one more play(), then the next mix', async () => {
    net = (_s, url) => (url === URLS[0] ? null : 1);
    make(); await tune('bkhouse');
    const w = widgets[0];
    const n = plays(w);
    await run(NUDGE_S - 1);
    expect(plays(w)).toBe(n);
    await run(2);
    expect(plays(w)).toBe(n + 1);
    expect(w.loaded).toEqual([URLS[0]]);
    await run(NEXT_MIX_S - NUDGE_S);
    expect(w.loaded).toEqual([URLS[0], URLS[1]]);
    await run(20);
    expect(dir.current.id).toBe('bkhouse');
    expect(moving()).toBe(true);
    expect(toasts).toEqual([]);
  });

  it('slow at 8 s: the same mix, no move', async () => {
    net = () => 8;
    make(); await tune('bkhouse');
    await run(40);
    expect(widgets[0].loaded).toEqual([URLS[0]]);
    expect(dir.current.id).toBe('bkhouse');
    expect(moving()).toBe(true);
  });

  it('a mix that dies in the middle is treated the same way', async () => {
    make(); await tune('bkhouse');
    const w = widgets[0];
    await run(20);
    expect(moving()).toBe(true);
    w.m.dead = true; w.m.moving = false;
    const n = plays(w);
    await run(NUDGE_S + 3);
    expect(plays(w)).toBe(n + 1);
    await run(NEXT_MIX_S - NUDGE_S + 1);
    expect(w.loaded.length).toBe(2);
    await run(5);
    expect(moving()).toBe(true);
    expect(dir.current.id).toBe('bkhouse');
  });

  it('the next mix is one that worked on this device before, ahead of the list order', async () => {
    const good = localGoodStore();
    good.add('bkhouse', URLS[2]);
    net = (_s, url) => (url === URLS[0] ? null : 1);
    make(); await tune('bkhouse');
    await run(NEXT_MIX_S + 4);
    expect(widgets[0].loaded).toEqual([URLS[0], URLS[2]]);
  });

  it('what moves is remembered: station and mix', async () => {
    make(); await tune('bkhouse');
    await run(5);
    expect(localGoodStore().stations()[0]).toBe('bkhouse');
    expect(localGoodStore().mixes('bkhouse')[0]).toBe(URLS[0]);
  });

  it('a whole station dead: the next station, in plain words', async () => {
    net = (s) => (s === 'bkhouse' ? null : 1);
    make(); await tune('bkhouse');
    await run(STATION_GIVEUP_S - 2);
    expect(dir.current.id).toBe('bkhouse');
    await run(4);
    expect(dir.current.id).toBe('hiphop');
    expect(toasts).toEqual(['Boiler Room is not answering. Playing Stoop Hip Hop Radio instead.']);
    expect(dir.trackName).toBe(toasts[0]);
    await run(20);
    expect(moving()).toBe(true);
    expect(toasts).toHaveLength(1);
  });

  it('the next station is one that worked before', async () => {
    localGoodStore().add('yard');
    net = (s) => (s === 'bkhouse' ? null : 1);
    make(); await tune('bkhouse');
    await run(STATION_GIVEUP_S + 2);
    expect(dir.current.id).toBe('yard');
  });

  it('all stations dead: a few moves, then our own records, and no going round', async () => {
    net = () => null;
    make({ crate: crate() }); await tune('bkhouse');
    await run(STATION_GIVEUP_S * (MAX_HOPS + 1) + 10);
    const at = dir.current.id;
    expect(toasts).toHaveLength(MAX_HOPS + 1);
    expect(toasts.at(-1)).toBe('Nothing online is answering. Playing our own records instead.');
    await run(300);
    expect(dir.current.id).toBe(at);
    expect(toasts).toHaveLength(MAX_HOPS + 1);
    expect(dir.crateCovers).toBe(true);
    expect(dir.trackName).toMatch(/^In the crate/);
  });

  it('all stations dead and no crate: settles on the talk station', async () => {
    net = () => null;
    make(); await tune('bkhouse');
    await run(STATION_GIVEUP_S * (MAX_HOPS + 1) + 10);
    expect(dir.current.id).toBe('talk');
    expect(toasts.at(-1)).toBe('Nothing online is answering. Playing WBSY Talk instead.');
    await run(300);
    expect(dir.current.id).toBe('talk');
  });

  it('two SoundCloud stations dead: the third try is a live stream', async () => {
    net = (s) => (['bkhouse', 'hiphop', 'dublab', 'sc', 'flashback', 'boogie', 'yard', 'latin', 'weird'].includes(s) ? null : 1);
    make(); await tune('bkhouse');
    await run(STATION_GIVEUP_S * 2 + 6);
    expect(dir.current.kind).toBe('live');
    await run(10);
    expect(moving()).toBe(true);
  });

  it('blocked by the browser until a tap: "Tap to start", no move; after the tap it plays', async () => {
    allowed = false;
    make({ crate: crate() }); await tune('bkhouse', false);
    await run(120);
    expect(dir.current.id).toBe('bkhouse');
    expect(dir.needsTap).toBe(true);
    expect(toasts).toEqual([]);
    allowed = true;
    dir.userStart();
    await run(5);
    expect(moving()).toBe(true);
    expect(dir.needsTap).toBe(false);
  });

  it('nobody tapped but music has played here: a dead station is not taken for a block', async () => {
    net = (s) => (s === 'hiphop' ? null : 1);
    make(); await tune('bkhouse', false);
    await run(5);
    await tune('hiphop', false);
    await run(STATION_GIVEUP_S + 3);
    expect(dir.current.id).not.toBe('hiphop');
  });

  it('picking the station that waits for its tap again does not rebuild its player', async () => {
    allowed = false;
    make(); await tune('bkhouse', false);
    await run(10);
    await tune('bkhouse', false);
    await run(10);
    expect(widgets).toHaveLength(1);
    expect(dir.needsTap).toBe(true);
  });

  it('paused and hidden tab do not count against a station', async () => {
    net = () => null;
    make(); await tune('bkhouse');
    await run(3);
    dir.setPaused(true);
    await run(100);
    dir.setPaused(false);
    hidden = true;
    await run(100);
    expect(dir.current.id).toBe('bkhouse');
    expect(toasts).toEqual([]);
  });

  it('no internet: straight to our own records with one line; the station comes back with the network', async () => {
    offline = true;
    make({ crate: crate() }); await tune('bkhouse');
    await run(3);
    expect(dir.current.id).toBe('bkhouse');
    expect(toasts).toEqual(['No internet. Playing our own records instead.']);
    expect(dir.crateCovers).toBe(true);
    await run(200);
    expect(toasts).toHaveLength(1);
    offline = false;
    await run(8);
    expect(moving()).toBe(true);
    expect(dir.crateCovers).toBe(false);
  });

  it('no internet and no crate: the talk station, one line', async () => {
    offline = true;
    make(); await tune('bkhouse');
    await run(10);
    expect(dir.current.id).toBe('talk');
    expect(toasts).toEqual(['No internet. Playing WBSY Talk instead.']);
  });

  it('a station that failed earlier gets its full chance when picked by hand', async () => {
    let up = false;
    net = (s) => (s === 'bkhouse' && !up ? null : 1);
    make(); await tune('bkhouse');
    await run(STATION_GIVEUP_S + 5);
    expect(dir.current.id).toBe('hiphop');
    up = true;
    await tune('bkhouse');
    await run(STATION_GIVEUP_S - 2);
    expect(dir.current.id).toBe('bkhouse');
    expect(moving()).toBe(true);
    expect(sc('bkhouse').playState).toBe('playing');
  });

  it('a live station that never moves goes the same way', async () => {
    net = (s) => (s === 'wfmu' ? null : 1);
    make(); await tune('wfmu');
    await run(STATION_GIVEUP_S + 3);
    expect(dir.current.id).toBe('kexp');
    expect(toasts.at(-1)).toBe('WFMU Live is not answering. Playing Indie & Rock Live instead.');
  });
});
