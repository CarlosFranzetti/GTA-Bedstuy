// @vitest-environment jsdom
/**
 * RADIOSTART: the order on every station is music really moving, a few seconds of it alone, then the dip and the announcer.
 * The real RadioDirector with a fake SoundCloud widget, a fake media element and a fake speech engine. Nothing here is heard.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { ScStation, SC_BLOCKED_MS, type ScApi } from '@/audio/sc/ScStation';
import { RadioDirector } from '@/audio/RadioDirector';
import { Library } from '@/audio/library/Library';
import { TalkPlayer, type SpeechLike, type UtteranceLike, type VoiceLike } from '@/audio/talk/TalkPlayer';
import type { AudioLike } from '@/audio/live/LiveStation';

const EVENTS = { READY: 'ready', PLAY: 'play', PAUSE: 'pause', FINISH: 'finish', ERROR: 'error', PLAY_PROGRESS: 'playProgress' };

class FakeWidget {
  handlers = new Map<string, Array<(e?: unknown) => void>>();
  calls: string[] = [];
  volumes: number[] = [];
  posMs = 0;
  /** True while the fake media moves (progress messages arrive). */
  moving = false;
  constructor(public frame: HTMLIFrameElement) {}
  bind(e: string, fn: (x?: unknown) => void) { this.handlers.set(e, [...(this.handlers.get(e) ?? []), fn]); }
  emit(e: string, p?: unknown) { this.handlers.get(e)?.forEach((f) => f(p)); }
  load(_u: string, o?: { callback?: () => void }) { this.calls.push('load'); this.moving = false; this.posMs = 0; o?.callback?.(); }
  play() { this.calls.push('play'); }
  pause() { this.calls.push('pause'); this.moving = false; }
  setVolume(v: number) { this.volumes.push(v); }
  seekTo(ms: number) { this.posMs = ms; }
  next() { /* */ }
  prev() { /* */ }
  getCurrentSound(cb: (s: unknown) => void) { cb({ title: 'Late Mix', user: { username: 'DJ Fake' } }); }
  getDuration(cb: (ms: number) => void) { cb(3_600_000); }
  start() { this.moving = true; this.emit('play'); }
}

class FakeAudio implements AudioLike {
  src = ''; volume = 1; paused = true; currentTime = 0; preload = ''; moving = false;
  private h = new Map<string, Array<(e?: unknown) => void>>();
  play() { this.paused = false; return Promise.resolve(); }
  pause() { this.paused = true; this.moving = false; }
  load() { /* */ }
  removeAttribute() { this.src = ''; }
  addEventListener(t: string, fn: (e?: unknown) => void) { this.h.set(t, [...(this.h.get(t) ?? []), fn]); }
  removeEventListener() { /* */ }
  emit(t: string) { (this.h.get(t) ?? []).forEach((f) => f()); }
}

const VOICES: VoiceLike[] = [{ name: 'Daniel', lang: 'en-GB', localService: true }, { name: 'Samantha', lang: 'en-US', localService: true }];
class FakeSpeech implements SpeechLike {
  /** Lines started, with the test clock. */
  lines: Array<{ t: number; text: string }> = [];
  current: UtteranceLike | null = null;
  overlaps = 0;
  private left = 0;
  length = 4;
  speak(u: UtteranceLike) { if (this.current) this.overlaps++; this.current = u; this.left = this.length; this.lines.push({ t: clock, text: u.text }); }
  cancel() { this.current = null; }
  pause() { /* */ }
  resume() { /* */ }
  getVoices() { return VOICES; }
  tick(dt: number) { if (!this.current) return; this.left -= dt; if (this.left <= 0) { const u = this.current; this.current = null; u.onend?.(); } }
}

let clock = 0;
let widgets: FakeWidget[] = [];
let audios: FakeAudio[] = [];
let speech: FakeSpeech;
let readyAfter = 0;
beforeEach(() => { clock = 0; widgets = []; audios = []; speech = new FakeSpeech(); readyAfter = 0; vi.useFakeTimers(); document.body.innerHTML = ''; localStorage.clear(); });
afterEach(() => { vi.useRealTimers(); });

const flush = async () => { for (let i = 0; i < 20; i++) await Promise.resolve(); };

function director() {
  const api = { Widget: Object.assign((f: HTMLIFrameElement) => {
    const w = new FakeWidget(f); widgets.push(w);
    if (readyAfter > 0) setTimeout(() => w.emit('ready'), readyAfter * 1000); else queueMicrotask(() => w.emit('ready'));
    return w;
  }, { Events: EVENTS }) } as unknown as ScApi;
  const mixes = [{ url: 'https://soundcloud.com/a/one' }, { url: 'https://soundcloud.com/b/two' }, { url: 'https://soundcloud.com/c/three' }];
  return new RadioDirector(new Library(null), new TalkPlayer({ speech: null, makeUtterance: () => { throw new Error('x'); }, audio: { sting: () => 0, setBed: () => undefined, volume: () => 1 } }, []), undefined, undefined, {
    feed: null,
    scEnv: { loadApi: async () => api, canLoad: () => true, now: () => clock * 1000, hour: () => 12, storage: { load: () => mixes.map((m) => ({ ...m })), save: () => undefined } },
    liveEnv: { createAudio: () => { const a = new FakeAudio(); audios.push(a); return a; }, now: () => clock * 1000, canLoad: () => true, doc: () => null, fetchJson: async () => ({}) },
    voice: { speech, makeUtterance: (text) => ({ text, voice: null, pitch: 1, rate: 1, volume: 1, lang: '', onend: null, onerror: null }), volume: () => 1, random: () => 0.5 },
  });
}

/** Runs the radio for `s` seconds in 0.25 s steps; moving fakes send their positions. */
async function run(d: RadioDirector, s: number) {
  for (let t = 0; t < s - 1e-9; t += 0.25) {
    clock += 0.25;
    await vi.advanceTimersByTimeAsync(250);
    for (const w of widgets) if (w.moving) { w.posMs += 250; w.emit('playProgress', { currentPosition: w.posMs }); }
    for (const a of audios) if (a.moving) { a.currentTime += 0.25; a.emit('timeupdate'); }
    speech.tick(0.25);
    d.update(0.25);
  }
}

async function tune(d: RadioDirector, id: string) { d.setOn(true); d.selectById(id); await flush(); }
const sc = (d: RadioDirector, id: string) => d.scStation(id) as ScStation;
const widgetOf = (id: string) => widgets.find((w) => w.frame.isConnected && sc(dir!, id).isActive) ?? widgets[widgets.length - 1];
let dir: RadioDirector | null = null;
const make = () => (dir = director());
const lvl = (d: RadioDirector, id: string) => sc(d, id).duckLevel;

/** 4 to 8 seconds of music alone before the first word. */
function expectOrder(musicAt: number) {
  expect(speech.lines.length).toBeGreaterThan(0);
  expect(speech.lines[0].t - musicAt).toBeGreaterThanOrEqual(4);
  expect(speech.lines[0].t - musicAt).toBeLessThanOrEqual(8);
}

describe('music first, then the announcer', () => {
  it('slow load: quiet until the music moves, then a few seconds of it alone, then the dip and the voice, then back up', async () => {
    readyAfter = 12;
    const d = make();
    await tune(d, 'bkhouse');
    await run(d, 14);
    expect(speech.lines).toHaveLength(0);
    const musicAt = clock;
    widgetOf('bkhouse').start();
    await run(d, 3.5);
    expect(speech.lines).toHaveLength(0);
    expect(lvl(d, 'bkhouse')).toBe(1);
    await run(d, 3);
    expectOrder(musicAt);
    expect(lvl(d, 'bkhouse')).toBeLessThan(0.4);
    await run(d, 40);
    expect(lvl(d, 'bkhouse')).toBe(1);
    expect(widgetOf('bkhouse').calls).not.toContain('pause');
  });

  it('PLAY without progress: the announcer stays quiet and the screen says it is waiting', async () => {
    const d = make();
    await tune(d, 'bkhouse');
    widgetOf('bkhouse').emit('play');
    await run(d, 9);
    expect(speech.lines).toHaveLength(0);
    expect(d.trackName).toMatch(/waiting|connecting/i);
  });

  it('blocked by the browser until a tap: quiet, the screen asks for the tap, and after it the same order', async () => {
    const d = make();
    await tune(d, 'bkhouse');
    await run(d, SC_BLOCKED_MS / 1000 + 20);
    expect(sc(d, 'bkhouse').needsTap).toBe(true);
    expect(speech.lines).toHaveLength(0);
    d.userStart();
    const musicAt = clock;
    widgetOf('bkhouse').start();
    await run(d, 9);
    expectOrder(musicAt);
  });

  it('a mix that fails is skipped, and the voice waits for the next one to move', async () => {
    const d = make();
    await tune(d, 'bkhouse');
    const w = widgetOf('bkhouse');
    w.start();
    await run(d, 2);
    w.moving = false;
    w.emit('error');
    await run(d, 6);
    expect(speech.lines).toHaveLength(0);
    const musicAt = clock;
    w.start();
    await run(d, 9);
    expectOrder(musicAt);
  });

  it('a station change while the announcer waits or talks: one announcer, never two', async () => {
    const d = make();
    await tune(d, 'bkhouse');
    widgetOf('bkhouse').start();
    await run(d, 2);
    await tune(d, 'flashback'); // within the 20 s cooldown of tune-in IDs
    widgets[widgets.length - 1].start();
    await run(d, 25);
    expect(speech.lines.every((l) => l.t > 2)).toBe(true);
    await tune(d, 'yard');
    const musicAt = clock;
    speech.lines = [];
    widgets[widgets.length - 1].start();
    await run(d, 6);
    expectOrder(musicAt);
    expect(speech.current).not.toBeNull();
    await tune(d, 'latin'); // while it talks
    expect(speech.current).toBeNull();
    expect(lvl(d, 'latin')).toBe(1);
    expect(speech.overlaps).toBe(0);
  });

  it('pause and resume: nothing over the silence; the music runs alone again first', async () => {
    const d = make();
    await tune(d, 'bkhouse');
    const w = widgetOf('bkhouse');
    w.start();
    await run(d, 3);
    d.setPaused(true);
    await run(d, 10);
    expect(speech.lines).toHaveLength(0);
    d.setPaused(false);
    await run(d, 3); // play() was sent, the media has not moved yet
    expect(speech.lines).toHaveLength(0);
    const musicAt = clock;
    w.start();
    await run(d, 9);
    expectOrder(musicAt);
  });

  it('the music stops while the announcer talks: the voice stops too, and the level comes back', async () => {
    const d = make();
    speech.length = 20;
    await tune(d, 'bkhouse');
    const w = widgetOf('bkhouse');
    w.start();
    await run(d, 7);
    expect(speech.current).not.toBeNull();
    w.moving = false;
    await run(d, 3.5);
    expect(speech.current).toBeNull();
    expect(lvl(d, 'bkhouse')).toBe(1);
  });

  it('a warm station follows the same order, and a blocked warm one asks for the tap', async () => {
    const d = make();
    await tune(d, 'bkhouse');
    await run(d, 1);
    const next = sc(d, 'hiphop');
    (next.config as { autoFill?: unknown }).autoFill = { minMs: 0, order: 'shuffle' };
    next.prewarm();
    await flush();
    expect(next.isWarm).toBe(true);
    const warm = widgets[widgets.length - 1];
    // as the game runs it: the warm station picks a set from the account's list and calls play() itself
    (next.config as { randomStart?: boolean }).randomStart = true;
    Object.assign(warm, { getSounds: (cb: (s: unknown[]) => void) => cb([{ id: 1, duration: 3_600_000, title: 'A' }, { id: 2, duration: 3_600_000, title: 'B' }]), skip: () => undefined });
    await tune(d, 'hiphop');
    await run(d, SC_BLOCKED_MS / 1000 + 2);
    expect(next.needsTap).toBe(true);
    expect(speech.lines).toHaveLength(0);
    d.userStart();
    speech.lines = [];
    warm.start();
    await run(d, 25);
    expect(speech.lines.length).toBeLessThanOrEqual(1);
  });

  it('a live stream that says "playing" but whose clock stands still gets no voice; once it moves, the same order', async () => {
    const d = make();
    await tune(d, 'wfmu');
    audios[audios.length - 1].emit('playing');
    await run(d, 8);
    expect(speech.lines).toHaveLength(0);
    const musicAt = clock;
    audios[audios.length - 1].moving = true;
    await run(d, 9);
    expectOrder(musicAt);
  });
});
