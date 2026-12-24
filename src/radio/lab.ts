/**
 * RADIOLAB: the Voice Lab, a last "station" that exists on this page only (not in the game's CATALOG). It steps through the
 * recorded voices and skits; every sound comes from public/voice. No browser speech voice is used anywhere here.
 */
import { CAST, registerShowCast } from '@/audio/voice/cast';
import { ADS, TALK_SHOWS } from '@/audio/voice/shows';
import { parseExtraShows } from '@/audio/voice/shows/extra';
import { validManifest, type PackEntry, type PackManifest } from '@/audio/voice/pack';
import { buildLabList, LAB_GROUPS, type Entries, type LabGroup, type LabItem, type LabList } from './labItems';
import { rateBar, type Notes } from './notes';

export interface LabEnv {
  notes: Notes;
  /** The page's audio output, made on a tap. */
  audioOut: () => { ctx: AudioContext; dest: AudioNode } | null;
  /** Folder of the voice pack, relative to the page. */
  base?: string;
  /** Tests give a list; absent = the manifests and the show data are fetched on first open. */
  load?: () => Promise<LabList>;
  onClose: () => void;
}

export async function loadLabList(base: string): Promise<LabList> {
  const manifest = async (f: string): Promise<Entries> => {
    const r = await fetch(base + f);
    if (!r.ok) throw new Error(`${f}: ${r.status}`);
    const m = (await r.json()) as PackManifest;
    if (!validManifest(m)) throw new Error(`${f} is malformed`);
    return m.entries;
  };
  const [bank, talk, extraRaw, writersRaw] = await Promise.all([
    manifest('manifest.json'), manifest('manifest-talk.json'),
    import('@/audio/voice/shows/extra-shows.json'), import('@/audio/voice/shows/writers-shows.json'),
  ]);
  const extra = parseExtraShows(extraRaw.default), writers = parseExtraShows(writersRaw.default);
  registerShowCast(extra.cast); registerShowCast(writers.cast);
  return buildLabList({
    bank, talk,
    shows: [...TALK_SHOWS, ...extra.shows, ...writers.shows, ...ADS, ...extra.ads, ...writers.ads],
    cast: [...CAST, ...extra.cast, ...writers.cast],
  });
}

function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls: string, text = '', attrs: Record<string, string> = {}): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  e.className = cls;
  if (text) e.textContent = text;
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  return e;
}

export function mountLab(env: LabEnv): { el: HTMLElement; open(): void; close(): void; key(e: KeyboardEvent): void } {
  const base = env.base ?? '../voice/';
  const box = el('section', 'lab card', '', { 'aria-label': 'Voice Lab' });
  box.hidden = true;
  const head = el('div', 'lab-head');
  const back = el('button', 'lab-back', 'Back to the radio', { type: 'button' });
  head.append(el('h2', '', 'Voice Lab'), back);
  const tabs = el('div', 'lab-tabs', '', { role: 'group', 'aria-label': 'What to go through' });
  const count = el('p', 'lab-count num');
  const title = el('h3', 'lab-title');
  const tag = el('span', 'lab-tag', 'PARODY');
  const sub = el('p', 'lab-sub note');
  const state = el('p', 'lab-state', '', { role: 'status' });
  const prev = el('button', 'lab-prev', '← Prev', { type: 'button' });
  const play = el('button', 'lab-play go', 'Play', { type: 'button' });
  const next = el('button', 'lab-next', 'Next →', { type: 'button' });
  const nav = el('div', 'lab-nav');
  nav.append(prev, play, next);
  const rate = rateBar(env.notes, 'Rate this voice or skit');
  const lines = el('ol', 'lab-lines');
  const totals = el('p', 'note lab-totals');
  box.append(head, tabs, count, title, tag, sub, nav, state, rate.el, lines, totals);

  let list: LabList | null = null;
  let loading = false;
  let group: LabGroup = 'hosts';
  const at: Record<LabGroup, number> = { hosts: 0, street: 0, story: 0, skits: 0 };
  const banks = new Map<string, Promise<ArrayBuffer>>();
  let sources: AudioBufferSourceNode[] = [];
  let token = 0;

  const mine = (): LabItem[] => list?.items.filter((i) => i.group === group) ?? [];
  const current = (): LabItem | null => mine()[at[group]] ?? null;

  const stop = (): void => {
    token++;
    for (const s of sources) { try { s.stop(); } catch { /* already done */ } }
    sources = [];
    play.textContent = 'Play';
    state.textContent = '';
  };

  const bankOf = (file: string): Promise<ArrayBuffer> => {
    let p = banks.get(file);
    if (!p) {
      p = fetch(base + file).then((r) => { if (!r.ok) throw new Error(`${file}: ${r.status}`); return r.arrayBuffer(); });
      p.catch(() => banks.delete(file));
      banks.set(file, p);
    }
    return p;
  };
  const decode = async (ctx: AudioContext, e: PackEntry): Promise<AudioBuffer> => ctx.decodeAudioData((await bankOf(e.file)).slice(e.off, e.off + e.len));

  async function start(): Promise<void> {
    const item = current();
    if (!item) return;
    stop();
    const out = env.audioOut(); // inside the tap: phones only allow sound from it
    if (!out) { state.textContent = 'This browser gives the page no sound.'; return; }
    const my = token;
    play.textContent = 'Stop';
    state.textContent = 'Loading the clips...';
    try {
      const buffers = await Promise.all(item.clips.map((c) => decode(out.ctx, c)));
      if (my !== token) return;
      let t = out.ctx.currentTime + 0.05;
      buffers.forEach((b, i) => {
        const s = out.ctx.createBufferSource();
        s.buffer = b;
        s.connect(out.dest);
        s.start(t);
        t += b.duration + item.gaps[i];
        sources.push(s);
      });
      sources[sources.length - 1].onended = () => { if (my === token) stop(); };
      state.textContent = 'Playing';
    } catch {
      if (my !== token) return;
      stop();
      state.textContent = 'The clips did not load. Tap Play to try again.';
    }
  }

  function paint(): void {
    const item = current();
    const all = mine();
    for (const b of Array.from(tabs.children) as HTMLButtonElement[]) {
      const g = b.dataset.group as LabGroup;
      b.setAttribute('aria-pressed', String(g === group));
      b.textContent = `${LAB_GROUPS.find(([k]) => k === g)![1]} (${list?.items.filter((i) => i.group === g).length ?? 0})`;
    }
    for (const x of [prev, next, play]) x.disabled = !item;
    count.textContent = item ? `${at[group] + 1} of ${all.length}` : '';
    title.textContent = item?.title ?? '';
    tag.hidden = !item?.parody;
    sub.textContent = item?.sub ?? '';
    rate.show(item);
    lines.textContent = '';
    for (const l of item?.lines ?? []) {
      const li = el('li', '');
      if (l.who) li.append(el('b', '', `${l.who}: `));
      li.append(l.text);
      lines.append(li);
    }
    totals.textContent = list
      ? `Not recorded, so not here: ${list.unrecordedLines} lines of the shows and ads, ${list.showsLeftOut} whole shows or ads, ${list.silentCast} cast members. Left and right arrows move, up and down vote, space plays.`
      : '';
  }

  const go = (d: number): void => {
    const all = mine();
    if (!all.length) return;
    const was = play.textContent === 'Stop';
    stop();
    at[group] = (at[group] + d + all.length) % all.length;
    paint();
    if (was) void start();
  };

  for (const [g] of LAB_GROUPS) {
    const b = el('button', 'lab-tab', '', { type: 'button', 'data-group': g, 'aria-pressed': 'false' });
    b.addEventListener('click', () => { stop(); group = g; paint(); });
    tabs.append(b);
  }
  prev.addEventListener('click', () => go(-1));
  next.addEventListener('click', () => go(1));
  play.addEventListener('click', () => { if (play.textContent === 'Stop') stop(); else void start(); });
  back.addEventListener('click', () => env.onClose());

  return {
    el: box,
    open() {
      box.hidden = false;
      if (list || loading) { paint(); return; }
      loading = true;
      state.textContent = 'Loading the list of recordings...';
      paint();
      (env.load ?? (() => loadLabList(base)))().then(
        (l) => { loading = false; list = l; state.textContent = ''; paint(); },
        () => { loading = false; state.textContent = 'The recordings did not load. Go back and open the Voice Lab again.'; },
      );
    },
    close() { stop(); box.hidden = true; },
    key(e) {
      const t = e.target as HTMLElement | null;
      if (e.ctrlKey || e.metaKey || e.altKey || t?.tagName === 'TEXTAREA' || t?.tagName === 'INPUT') return;
      const acts: Record<string, () => void> = { ArrowLeft: () => go(-1), ArrowRight: () => go(1), ArrowUp: () => rate.vote('up'), ArrowDown: () => rate.vote('down'), Escape: () => env.onClose() };
      if (t?.tagName !== 'BUTTON') acts[' '] = () => play.click();
      const a = acts[e.key];
      if (a) { e.preventDefault(); a(); }
    },
  };
}
