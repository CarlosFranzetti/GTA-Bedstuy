// @vitest-environment jsdom
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { RadioUi } from '@/ui/RadioUi';
import { Library, type LibraryStorage, type PersistedLibrary } from '@/audio/library/Library';
import { LibraryController } from '@/audio/library/LibraryController';
import { memoryHandleStore } from '@/audio/library/import';

function memStorage(): LibraryStorage & { data: PersistedLibrary | null } {
  const s = { data: null as PersistedLibrary | null, load: () => (s.data ? JSON.parse(JSON.stringify(s.data)) : null), save: (d: PersistedLibrary) => { s.data = JSON.parse(JSON.stringify(d)); }, clear: () => { s.data = null; } };
  return s;
}

const importDeps = { probe: async () => 90, createUrl: (f: File) => `blob:${f.name}` };
const item = (path: string) => ({ path, size: path.length, lastModified: 1, duration: 90, url: `blob:${path}` });
const flush = () => new Promise((r) => setTimeout(r, 0));

function make(win: unknown = {}) {
  document.body.innerHTML = '';
  const parent = document.createElement('div');
  document.body.appendChild(parent);
  const storage = memStorage();
  const library = new Library(storage);
  const libraryController = new LibraryController(library, { handles: memoryHandleStore(), importDeps, win });
  const onToggle = vi.fn();
  const ui = new RadioUi(parent, { library, libraryController }, { onToggle });
  return { ui, library, libraryController, parent, storage, onToggle };
}

const q = <T extends Element>(root: ParentNode, sel: string) => root.querySelector(sel) as T;
const qa = (root: ParentNode, sel: string) => Array.from(root.querySelectorAll(sel));
const btn = (root: ParentNode, text: string) => qa(root, 'button').find((b) => b.textContent === text) as HTMLButtonElement;

// RADIOREAL: the radio screen is now: what is on, volume, Stations, More stations, My music, Advanced.
async function dirFixture(failed: (id: string) => boolean = () => false) {
  const { RadioDirector } = await import('@/audio/RadioDirector');
  const { TalkPlayer } = await import('@/audio/talk/TalkPlayer');
  document.body.innerHTML = '';
  const parent = document.createElement('div');
  document.body.appendChild(parent);
  const library = new Library(memStorage());
  const libraryController = new LibraryController(library, { handles: memoryHandleStore(), importDeps, win: {} });
  const talk = new TalkPlayer({ speech: null, makeUtterance: () => { throw new Error('x'); }, audio: { sting: () => 0, setBed: () => undefined, volume: () => 1 } }, []);
  const dir = new RadioDirector(library, talk, undefined, undefined, { feed: null, autoSkip: false, scEnv: { canLoad: () => false, storage: null }, liveEnv: { canLoad: () => false } });
  let bad = failed;
  const mixer = { v: 0.8, get() { return this.v; }, set(_k: 'radio', p: number) { this.v = p; subs.forEach((f) => f('radio')); }, onChange(fn: (k: string) => void) { subs.add(fn); return () => { subs.delete(fn); }; } };
  const subs = new Set<(k: string) => void>();
  const ui = new RadioUi(parent, {
    library, libraryController, scStations: dir.scStations,
    get radioStations() { return dir.stations; },
    get radioCurrentId() { return dir.current.id; },
    selectRadioStation: (id) => dir.selectById(id),
    onRadioChange: (f) => { const off = dir.onChange(f); return off; },
    radioFailed: (id) => bad(id),
    trackName: 'Rico | Boiler Room: Osaka',
    mixer,
  });
  return { ui, dir, library, libraryController, mixer, setFailed: (f: (id: string) => boolean) => { bad = f; } };
}

describe('RadioUi', () => {
  let ctx: ReturnType<typeof make>;
  beforeEach(() => { ctx = make(); });

  it('has an auditionable Loading theme row under Advanced that needs started audio', () => {
    const { ui } = ctx;
    const b = btn(ui.root, 'Play loading theme');
    expect(b).toBeTruthy();
    expect(b.closest('details.rl-adv')).not.toBeNull();
    b.click();
    expect(ui.root.textContent).toContain('Audio has not started yet');
    expect(b.textContent).toBe('Play loading theme');
  });

  it('is a hidden modal dialog until opened, and reports open/close', () => {
    const { ui, onToggle } = ctx;
    expect(ui.root.hidden).toBe(true);
    expect(ui.root.getAttribute('role')).toBe('dialog');
    expect(ui.root.hasAttribute('data-ui-modal')).toBe(true);
    ui.open();
    expect(ui.root.hidden).toBe(false);
    expect(ui.isOpen).toBe(true);
    ui.close();
    expect(ui.root.hidden).toBe(true);
    expect(onToggle.mock.calls).toEqual([[true], [false]]);
  });

  it('no longer shows the nine old slot lists (their data is untouched)', () => {
    const { ui, library } = ctx;
    library.addTracks([item('Pop/a.mp3')]);
    ui.open();
    expect(qa(ui.root, '.rl-station, .rl-slot, .rl-count')).toHaveLength(0);
    expect(ui.root.textContent).not.toMatch(/Not on a station yet|Empty/);
    expect(library.size).toBe(1);
    expect(library.countLabel('pop')).toBe('1/15');
  });

  it('My music is one button; the file controls sit behind it and the folder buttons follow the browser', () => {
    const { ui } = ctx;
    const mb = q<HTMLButtonElement>(ui.root, '.rl-music-btn');
    expect(mb.textContent).toContain('My music');
    expect(q<HTMLElement>(ui.root, '.rl-music').hidden).toBe(true);
    mb.click();
    expect(q<HTMLElement>(ui.root, '.rl-music').hidden).toBe(false);
    expect(mb.getAttribute('aria-expanded')).toBe('true');
    expect(btn(ui.root, 'Pick folder').hidden).toBe(true);
    expect(btn(ui.root, 'Fill from folder').hidden).toBe(true);
    expect(btn(ui.root, 'Reconnect folder').hidden).toBe(true);
    expect(btn(ui.root, 'Add files').hidden).toBe(false);
    const input = q<HTMLInputElement>(ui.root, 'input[type=file]');
    expect(input.multiple).toBe(true);
    expect(input.accept).toBe('audio/*');
  });

  it('shows Pick folder where showDirectoryPicker exists', () => {
    const c = make({ showDirectoryPicker: async () => null });
    expect(btn(c.ui.root, 'Pick folder').hidden).toBe(false);
  });

  it('imports picked files (the library still takes them) and says so', async () => {
    const { ui, library } = ctx;
    const input = q<HTMLInputElement>(ui.root, 'input[type=file]');
    const files = [new File([new Uint8Array(1)], 'Rap - a.mp3', { type: 'audio/mpeg', lastModified: 2 }), new File([new Uint8Array(1)], 'unknown.mp3', { type: 'audio/mpeg', lastModified: 4 })];
    Object.defineProperty(input, 'files', { value: files, configurable: true });
    input.dispatchEvent(new Event('change'));
    await flush(); await flush();
    expect(library.size).toBe(2);
    expect(q(ui.root, '.rl-status').textContent).toMatch(/2 files read/);
    expect(q(ui.root, '.rl-music-btn').textContent).toContain('2 songs on this device');
  });

  it('says when saved songs need their files again', () => {
    const storage = memStorage();
    const first = new Library(storage);
    first.addTracks([item('Pop/a.mp3')]);
    document.body.innerHTML = '';
    const parent = document.createElement('div');
    document.body.appendChild(parent);
    const library = new Library(storage);
    const ui = new RadioUi(parent, { library, libraryController: new LibraryController(library, { handles: memoryHandleStore(), importDeps, win: {} }) });
    ui.open();
    expect(q(ui.root, '.rl-status').textContent).toMatch(/need their files again/);
  });

  it('Reset library needs a second tap, then forgets everything', async () => {
    const { ui, library, storage } = ctx;
    library.addTracks([item('Pop/a.mp3')]);
    ui.open();
    btn(ui.root, 'Reset library').click();
    expect(library.size).toBe(1);
    const again = btn(ui.root, 'Tap again to forget everything');
    expect(again).toBeTruthy();
    again.click();
    await flush();
    expect(library.size).toBe(0);
    expect(storage.data).toBeNull();
  });

  it('closing resets a half-finished reset confirmation', () => {
    const { ui } = ctx;
    ui.open();
    btn(ui.root, 'Reset library').click();
    ui.close();
    ui.open();
    expect(btn(ui.root, 'Reset library')).toBeTruthy();
  });

  it('Escape closes the panel without reaching the pause menu', () => {
    const { ui } = ctx;
    ui.open();
    const seen = vi.fn();
    window.addEventListener('keydown', seen);
    ui.root.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    window.removeEventListener('keydown', seen);
    expect(ui.isOpen).toBe(false);
    expect(seen).not.toHaveBeenCalled();
  });

  it('dispose removes the panel', () => {
    const { ui, parent } = ctx;
    ui.dispose();
    expect(parent.querySelector('.rl-root')).toBeNull();
  });
});

describe('RadioUi Advanced: paste a link', () => {
  it('is absent without a station; with one it states the true sentence, adds, validates, removes and tests', async () => {
    const { ScStation } = await import('@/audio/sc/ScStation');
    const { PASTE_SENTENCE } = await import('@/ui/RadioUi');
    expect(make().ui.root.querySelector('.rl-sc-input')).toBeNull();
    document.body.innerHTML = '';
    const parent = document.createElement('div');
    document.body.appendChild(parent);
    const library = new Library(memStorage());
    const libraryController = new LibraryController(library, { handles: memoryHandleStore(), importDeps, win: {} });
    const sc = new ScStation({ storage: null, canLoad: () => false });
    const ui = new RadioUi(parent, { library, libraryController, sc });
    ui.open();
    const adv = q<HTMLDetailsElement>(ui.root, 'details.rl-adv');
    expect(adv.open).toBe(false);
    expect(adv.textContent).toContain(PASTE_SENTENCE);
    expect(PASTE_SENTENCE).toBe('Add a SoundCloud link to a station’s rotation. You do not need to: stations fill themselves.');
    const input = q<HTMLInputElement>(ui.root, '.rl-sc-input');
    input.value = 'https://example.com/a/b';
    q<HTMLButtonElement>(ui.root, '.rl-sc-add').click();
    expect(sc.mixes.filter((m) => !m.builtin)).toHaveLength(0);
    expect(q(ui.root, '.rl-sc-msg').textContent).toContain('soundcloud.com');
    for (const u of ['https://soundcloud.com/a/one', 'https://soundcloud.com/b/two']) { input.value = u; q<HTMLButtonElement>(ui.root, '.rl-sc-add').click(); }
    expect(qa(ui.root, '.rl-links .rl-link')).toHaveLength(2);
    input.value = 'https://soundcloud.com/x/y';
    q<HTMLButtonElement>(ui.root, '.rl-sc-test').click();
    await flush();
    expect(q(ui.root, '.rl-sc-msg').textContent).toContain('Radio SC (needs the hosted build');
    qa(ui.root, '.rl-sc-remove')[0].dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(sc.mixes.filter((m) => !m.builtin)).toHaveLength(1);
  });

  it('a save with pasted links still loads and shows them for the right station', async () => {
    const { ScStation } = await import('@/audio/sc/ScStation');
    const parent = document.createElement('div');
    document.body.appendChild(parent);
    const library = new Library(memStorage());
    const libraryController = new LibraryController(library, { handles: memoryHandleStore(), importDeps, win: {} });
    const saved = [{ url: 'https://soundcloud.com/old/set-1' }, { url: 'https://soundcloud.com/old/set-2', afterhours: true }];
    const sc = new ScStation({ canLoad: () => false, feed: null, storage: { load: () => saved, save: () => undefined } });
    const ui = new RadioUi(parent, { library, libraryController, scStations: [sc] });
    ui.open();
    expect(qa(ui.root, '.rl-links .rl-link').map((e) => e.textContent?.replace('×', ''))).toEqual(['old/set-1', 'old/set-2']);
  });

  it('with several stations the box has a station picker and each station keeps its own links', async () => {
    const f = await dirFixture();
    f.ui.open();
    const sel = q<HTMLSelectElement>(f.ui.root, '.rl-pick');
    expect(Array.from(sel.options).map((o) => o.value)).toEqual(['bkhouse', 'hiphop', 'dublab', 'boogie', 'weird', 'yard', 'flashback', 'latin', 'sc']);
    sel.value = 'weird';
    sel.dispatchEvent(new Event('change'));
    const input = q<HTMLInputElement>(f.ui.root, '.rl-sc-input');
    input.value = 'https://soundcloud.com/a/one';
    q<HTMLButtonElement>(f.ui.root, '.rl-sc-add').click();
    expect(f.dir.scStation('weird')!.mixes.filter((m) => !m.builtin)).toHaveLength(1);
    expect(f.dir.scStation('bkhouse')!.mixes.filter((m) => !m.builtin)).toHaveLength(0);
    expect(qa(f.ui.root, '.rl-links .rl-link')).toHaveLength(1);
    sel.value = 'bkhouse';
    sel.dispatchEvent(new Event('change'));
    expect(qa(f.ui.root, '.rl-links .rl-link')).toHaveLength(0);
  });
});

describe('RadioUi tap to start radio', () => {
  it('shows "Tap to start radio" when the browser blocks sound, calls play() inside the click, and hides on PLAY', async () => {
    vi.useFakeTimers();
    try {
      const { ScStation, SC_TAP_PROMPT } = await import('@/audio/sc/ScStation');
      const handlers = new Map<string, Array<(e?: unknown) => void>>();
      const calls: string[] = [];
      const w = {
        bind: (e: string, f: (x?: unknown) => void) => { handlers.set(e, [...(handlers.get(e) ?? []), f]); },
        load: () => undefined, play: () => { calls.push('play'); }, pause: () => undefined, setVolume: () => undefined, seekTo: () => undefined,
        next: () => undefined, prev: () => undefined,
        getCurrentSound: (cb: (s: unknown) => void) => cb({ title: 'T', user: { username: 'DJ' } }), getDuration: (cb: (n: number) => void) => cb(600000),
      };
      const api = { Widget: Object.assign(() => { queueMicrotask(() => handlers.get('ready')?.forEach((f) => f())); return w; }, { Events: { READY: 'ready', PLAY: 'play', ERROR: 'error', PLAY_PROGRESS: 'playProgress', FINISH: 'finish' } }) };
      const sc = new ScStation({ loadApi: async () => api as never, canLoad: () => true, feed: null, blockedMs: 100, storage: { load: () => [{ url: 'https://soundcloud.com/a/b' }], save: () => undefined } });
      document.body.innerHTML = '';
      const parent = document.createElement('div');
      document.body.appendChild(parent);
      const library = new Library(memStorage());
      const ui = new RadioUi(parent, { library, libraryController: new LibraryController(library, { handles: memoryHandleStore(), importDeps, win: {} }), scStations: [sc] });
      expect(ui.tapBar.hidden).toBe(true);
      sc.setActive(true);
      await vi.advanceTimersByTimeAsync(10);
      expect(ui.tapBar.hidden).toBe(true);
      await vi.advanceTimersByTimeAsync(200);
      expect(ui.tapBar.hidden).toBe(false);
      const b = q<HTMLButtonElement>(ui.tapBar, '.rl-tap');
      expect(b.textContent).toBe(SC_TAP_PROMPT);
      const before = calls.length;
      b.click();
      expect(calls.length).toBe(before + 1); // once, not twice (the page-wide hook already fired)
      handlers.get('play')?.forEach((f) => f());
      expect(ui.tapBar.hidden).toBe(true);
    } finally { vi.useRealTimers(); }
  });
});

describe('RadioUi the radio screen (three groups)', () => {
  it('shows what is on, the volume, the stations one per line with genre and a tag, and the tuned one marked', async () => {
    const f = await dirFixture();
    f.ui.open();
    const ui = f.ui;
    expect(q(ui.root, '.rl-now-name').textContent).toBe('Boiler Room');
    expect(q(ui.root, '.rl-now-title').textContent).toContain('Rico | Boiler Room: Osaka');
    const items = qa(ui.root, '.rl-dial-list')[0].querySelectorAll('.rl-dial-item');
    expect(items).toHaveLength(16);
    const badges = Array.from(items).map((li) => q(li, '.rl-badge').textContent);
    expect(badges.filter((b) => b === 'SC')).toHaveLength(8);
    expect(badges.filter((b) => b === 'RA')).toHaveLength(1);
    expect(badges.filter((b) => b === 'LIVE')).toHaveLength(6);
    expect(badges.filter((b) => b === 'TALK')).toHaveLength(1);
    // a tag always says what it means
    for (const li of Array.from(items)) { const b = q(li, '.rl-badge'); expect(b.getAttribute('aria-label')).toBeTruthy(); expect(b.getAttribute('title')).toBeTruthy(); }
    expect(q(items[0], '.rl-dial-genre').textContent).not.toBe('');
    expect(q(ui.root, '.rl-dial-current')).toBe(items[0]);
    expect(q(items[0], 'button').getAttribute('aria-current')).toBe('true');
    // no jargon spelled out on screen: the old legend is gone
    expect(ui.root.textContent).not.toMatch(/SC = SoundCloud|RA = Resident/);
  });

  it('tunes on click and marks the new station', async () => {
    const f = await dirFixture();
    f.ui.open();
    const kexp = qa(f.ui.root, '.rl-dial-item').find((li) => (li as HTMLElement).dataset.station === 'kexp')!;
    q<HTMLButtonElement>(kexp, 'button').click();
    expect(f.dir.current.id).toBe('kexp');
    expect((q(f.ui.root, '.rl-dial-current') as HTMLElement).dataset.station).toBe('kexp');
    expect(q(f.ui.root, '.rl-now-name').textContent).toBe(f.dir.current.name);
  });

  it('More stations is hidden while nothing fails, then collects the failing ones and gives them back on recovery', async () => {
    const f = await dirFixture();
    f.ui.open();
    const more = q<HTMLDetailsElement>(f.ui.root, 'details.rl-more');
    expect(more.hidden).toBe(true);
    expect(more.open).toBe(false);
    f.setFailed((id) => id === 'kexp' || id === 'wfmu');
    f.dir.selectById('hiphop'); // any change repaints
    expect(more.hidden).toBe(false);
    expect(more.open).toBe(false);
    expect(q(more, '.rl-more-count').textContent).toBe('2 off the air');
    const ids = qa(more, '.rl-dial-item').map((li) => (li as HTMLElement).dataset.station);
    expect(ids.sort()).toEqual(['kexp', 'wfmu']);
    expect(qa(f.ui.root, '.rl-dial-list')[0].querySelectorAll('.rl-dial-item')).toHaveLength(14);
    f.setFailed(() => false);
    f.dir.selectById('bkhouse');
    expect(more.hidden).toBe(true);
    expect(qa(f.ui.root, '.rl-dial-list')[0].querySelectorAll('.rl-dial-item')).toHaveLength(16);
  });

  it('the tuned station stays in the main list even when it is failing, and the now line says so', async () => {
    const f = await dirFixture((id) => id === 'bkhouse');
    f.ui.open();
    expect(q<HTMLElement>(f.ui.root, 'details.rl-more').hidden).toBe(true);
    expect(q(f.ui.root, '.rl-now-state').textContent).toBe('Off the air');
  });

  it('the volume slider moves the radio mixer and follows it', async () => {
    const f = await dirFixture();
    f.ui.open();
    const r = q<HTMLInputElement>(f.ui.root, '.rl-vol input');
    expect(r.value).toBe('80');
    r.value = '35';
    r.dispatchEvent(new Event('input'));
    expect(f.mixer.v).toBeCloseTo(0.35);
    f.mixer.set('radio', 0.6);
    expect(r.value).toBe('60');
  });

  it('the first view has no control under 44 px high or wide where CSS applies, and no per-station paste boxes', async () => {
    const f = await dirFixture();
    f.ui.open();
    expect(qa(f.ui.root, '.rl-sc-input')).toHaveLength(1);
    expect(qa(f.ui.root, 'details.rl-adv')).toHaveLength(1);
    // the stylesheet states 44 px minimums for every control class used on the screen
    const css = (await import('node:fs')).readFileSync('src/ui/radio.css', 'utf8') as string;
    for (const sel of ['.rl-btn', '.rl-dial-btn', '.rl-select, .rl-input', '.rl-x', '.rl-more > summary']) expect(css).toContain(sel);
    expect(/\.rl-btn\s*\{[^}]*min-height:\s*(4[4-9]|[5-9]\d)px/.test(css)).toBe(true);
    expect(/\.rl-dial-btn\s*\{[^}]*min-height:\s*(4[4-9]|[5-9]\d)px/.test(css)).toBe(true);
  });

  it('keyboard and pad: down and up walk the controls, confirm presses, back closes; folded controls are skipped', async () => {
    const f = await dirFixture();
    f.ui.open();
    const ui = f.ui;
    expect(document.activeElement).toBe(q(ui.root, '.rl-dial-current button'));
    ui.navigate('down');
    expect((document.activeElement as HTMLElement).closest('.rl-dial-item')).toBe(qa(ui.root, '.rl-dial-item')[1]);
    ui.navigate('confirm');
    expect(f.dir.current.id).toBe(qa(ui.root, '.rl-dial-item')[1].getAttribute('data-station'));
    ui.navigate('up');
    expect((document.activeElement as HTMLElement).closest('.rl-dial-item')).toBe(qa(ui.root, '.rl-dial-item')[0]);
    // the Advanced fold is closed: its input is not reachable by the pad
    const adv = q<HTMLDetailsElement>(ui.root, 'details.rl-adv');
    for (let i = 0; i < 40; i++) ui.navigate('down');
    expect(document.activeElement).not.toBe(q(ui.root, '.rl-sc-input'));
    expect(document.activeElement).toBe(q(adv, 'summary'));
    ui.navigate('back');
    expect(ui.isOpen).toBe(false);
  });
});
