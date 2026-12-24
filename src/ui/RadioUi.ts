/**
 * Radio screen, opened from the pause menu (RADIOREAL, 30 Nov; the owner: "the stations are looking a bit complex in options: clean it up").
 * Top to bottom: what is on now (station, title of the set, state), the radio volume, the stations one line each (name, genre under it,
 * small kind tag, the tuned one marked), "More stations" (built at run time from stations failing right now; hidden while none is),
 * "My music" (the player's own files: pick folder, add files, reconnect, reset; the remembered folder where the browser allows),
 * and "Advanced" (paste a SoundCloud link, the loading theme, HD voices). SoundCloud stations fill themselves from the account's newest
 * uploads (src/audio/sc/radio2.ts), so nothing here is needed to hear them. Nothing is uploaded; only names and station choices are
 * remembered on this device. The old per-station "My Library" slot lists are no longer shown (their saved data is left alone).
 */
import './radio.css';
import type { Library } from '@/audio/library/Library';
import type { LibraryController } from '@/audio/library/LibraryController';
import type { ScStation } from '@/audio/sc/ScStation';
import { scStationDef } from '@/audio/radio';
import { SOURCE_LABEL } from '@/audio/stations';
import type { RadioStationEntry } from '@/audio/RadioDirector';
import { SC_NO_STREAM, SC_TAP_PROMPT } from '@/audio/sc/ScStation';
import { createLoadingTheme, LOOP_SEC, type LoadingTheme } from '@/audio/loadingTheme';
import type { NavDir } from '@/core/Gamepad';

export interface RadioUiSource {
  library: Library;
  libraryController: LibraryController;
  /** Radio SC station (used when `scStations` is absent). */
  sc?: ScStation;
  /** All SoundCloud stations in dial order: the paste-a-link box in Advanced picks among them. */
  scStations?: readonly ScStation[];
  /** The dial (type tag, genre, about line, site link) and tuning; the Stations list is left out when absent. */
  readonly radioStations?: readonly RadioStationEntry[];
  readonly radioCurrentId?: string;
  selectRadioStation?(id: string): boolean;
  onRadioChange?(f: () => void): () => void;
  readonly radioNeedsTap?: boolean;
  radioUserStart?(): void;
  radioFailed?(id: string): boolean;
  /** What is on now: the credit link of the set (SoundCloud page of the mix, or the broadcaster's site). */
  radioNowLink?(): { label: string; url: string } | null;
  /** HUD line of what is on now ("Set title - DJ"); empty while loading. */
  readonly trackName?: string;
  /** The player's volume mixer (AudioSystem.mixer): the radio slider. The row is left out when absent. */
  readonly mixer?: { get(k: 'radio'): number; set(k: 'radio', pos: number): void; onChange(fn: (k: string) => void): () => void };
  /** AudioSystem's context + master bus (null until audio has started); the Loading theme row plays through it. */
  readonly djHost?: { ctx: AudioContext; dest: AudioNode } | null;
  /** VOX: HD voices (on-device neural TTS). The row is left out when `setHdVoices` is absent. */
  readonly hdVoices?: boolean;
  readonly hdState?: 'off' | 'waiting' | 'loading' | 'ready' | 'slow' | 'failed';
  readonly hdLabel?: string;
  setHdVoices?(on: boolean): void;
  onHdChange?(f: () => void): () => void;
}

export interface RadioUiOptions {
  /** Called when the panel opens or closes (the pause menu uses it to keep focus sane). */
  onToggle?: (open: boolean) => void;
}

/** What the small tag means (tooltip and screen-reader label). */
const TAG_MEANING: Record<string, string> = {
  SC: 'SoundCloud sets', RA: 'Resident Advisor sets', LIVE: 'Live internet radio stream', TALK: 'Talk radio, scripted',
};

export const PASTE_SENTENCE = 'Add a SoundCloud link to a station’s rotation. You do not need to: stations fill themselves.';

export class RadioUi {
  readonly root: HTMLElement;
  private readonly doc: Document;
  private readonly lib: Library;
  private readonly ctl: LibraryController;
  private readonly host: RadioUiSource;
  private readonly panel: HTMLElement;
  private theme: LoadingTheme | null = null;
  private themeBtn: HTMLButtonElement | null = null;
  private readonly scs: readonly ScStation[];
  /** Floating bar: "Tap to start radio" when the browser blocked sound, or the no-stream notice with Retry. */
  readonly tapBar: HTMLElement;
  private readonly tapBtn: HTMLButtonElement;
  private readonly tapMsg: HTMLElement;
  private readonly fileInput: HTMLInputElement;
  private readonly pickBtn: HTMLButtonElement;
  private readonly reconnectBtn: HTMLButtonElement;
  private readonly fillBtn: HTMLButtonElement;
  private readonly resetBtn: HTMLButtonElement;
  private readonly closeBtn: HTMLButtonElement;
  private readonly status: HTMLElement;
  private readonly musicBtn: HTMLButtonElement;
  private readonly musicSub: HTMLElement;
  private readonly musicBox: HTMLElement;
  // now block
  private nowBox!: HTMLElement;
  private nowName!: HTMLElement;
  private nowTitle!: HTMLElement;
  private nowSrc!: HTMLElement;
  private nowState!: HTMLElement;
  // stations
  private dialList: HTMLElement | null = null;
  private moreBox: HTMLDetailsElement | null = null;
  private moreList: HTMLElement | null = null;
  private moreCount: HTMLElement | null = null;
  // advanced
  private pickSel: HTMLSelectElement | null = null;
  private linkList: HTMLElement | null = null;
  private linkMsg: HTMLElement | null = null;
  private raRow: HTMLElement | null = null;
  private raBox: HTMLInputElement | null = null;
  private linkInput: HTMLInputElement | null = null;
  private volInput: HTMLInputElement | null = null;
  private volOut: HTMLOutputElement | null = null;
  private readonly cleanup: Array<() => void> = [];
  private opened = false;
  private restoreFocus: HTMLElement | null = null;
  private confirmReset = false;

  constructor(parent: HTMLElement, src: RadioUiSource, private readonly opts: RadioUiOptions = {}) {
    this.doc = parent.ownerDocument;
    this.host = src;
    this.lib = src.library;
    this.ctl = src.libraryController;
    this.scs = src.scStations && src.scStations.length > 0 ? src.scStations : src.sc ? [src.sc] : [];

    this.root = this.el('div', 'rl-root');
    this.root.hidden = true;
    this.root.setAttribute('role', 'dialog');
    this.root.setAttribute('aria-modal', 'true');
    this.root.setAttribute('aria-labelledby', 'rl-title');
    this.root.setAttribute('data-ui-modal', '');
    this.panel = this.el('div', 'rl-panel');

    const head = this.el('div', 'rl-head');
    const ttl = this.el('div', '');
    const kick = this.el('div', 'rl-kick');
    kick.textContent = 'GTA BED-STUY';
    const title = this.el('h2', 'rl-title');
    title.id = 'rl-title';
    title.textContent = 'Radio';
    ttl.append(kick, title);
    this.closeBtn = this.button('Back', 'rl-btn rl-close');
    this.closeBtn.setAttribute('aria-label', 'Close the radio screen');
    head.append(ttl, this.closeBtn);
    this.panel.appendChild(head);

    this.panel.appendChild(this.buildNow());
    if (this.host.mixer) this.panel.appendChild(this.buildVolume());
    if (this.host.radioStations && this.host.radioStations.length > 0) this.panel.append(...this.buildDial());

    // ---- My music: one button; the player's own files sit behind it
    this.fileInput = this.el('input', 'rl-file');
    this.fileInput.type = 'file';
    this.fileInput.multiple = true;
    this.fileInput.accept = 'audio/*';
    this.fileInput.hidden = true;
    this.musicBtn = this.el('button', 'rl-big rl-music-btn');
    this.musicBtn.type = 'button';
    const mt = this.el('b', '');
    mt.textContent = 'My music';
    mt.style.font = 'inherit';
    this.musicSub = this.el('span', '');
    this.musicBtn.append(mt, this.musicSub);
    this.musicBtn.setAttribute('aria-expanded', 'false');
    this.musicBox = this.el('div', 'rl-music');
    this.musicBox.hidden = true;
    const actions = this.el('div', 'rl-actions');
    this.pickBtn = this.button('Pick folder', 'rl-btn rl-primary');
    const filesBtn = this.button('Add files', 'rl-btn');
    this.reconnectBtn = this.button('Reconnect folder', 'rl-btn');
    this.fillBtn = this.button('Fill from folder', 'rl-btn');
    this.resetBtn = this.button('Reset library', 'rl-btn rl-danger');
    actions.append(this.pickBtn, filesBtn, this.reconnectBtn, this.fillBtn, this.resetBtn);
    this.status = this.el('p', 'rl-status');
    this.status.setAttribute('role', 'status');
    this.status.setAttribute('aria-live', 'polite');
    const musicNote = this.el('p', 'rl-note');
    musicNote.textContent = 'Your own songs on this device. They are never uploaded; only their names are remembered here. Records you press at a shop play on the decks.';
    this.musicBox.append(musicNote, actions, this.status, this.fileInput);
    this.panel.append(this.musicBtn, this.musicBox);

    this.panel.appendChild(this.buildAdvanced());
    this.root.appendChild(this.panel);
    parent.appendChild(this.root);

    // ---- wiring
    this.closeBtn.addEventListener('click', () => this.close());
    this.root.addEventListener('pointerdown', (e) => { if (e.target === this.root) this.close(); });
    this.musicBtn.addEventListener('click', () => {
      this.musicBox.hidden = !this.musicBox.hidden;
      this.musicBtn.setAttribute('aria-expanded', this.musicBox.hidden ? 'false' : 'true');
    });
    this.pickBtn.addEventListener('click', () => { void this.ctl.chooseFolder(); });
    filesBtn.addEventListener('click', () => this.fileInput.click());
    this.fileInput.addEventListener('change', () => {
      const files = this.fileInput.files;
      if (files && files.length > 0) void this.ctl.addFiles(Array.from(files));
      this.fileInput.value = '';
    });
    this.reconnectBtn.addEventListener('click', () => { void this.ctl.reconnect(); });
    this.fillBtn.addEventListener('click', () => { void this.ctl.fillFromFolder(); });
    this.resetBtn.addEventListener('click', () => this.onReset());
    this.root.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); this.close(); }
    });
    // Dropping audio files anywhere on the panel imports them.
    this.root.addEventListener('dragover', (e) => { if (e.dataTransfer?.types?.includes('Files')) e.preventDefault(); });
    this.root.addEventListener('drop', (e) => {
      const files = e.dataTransfer?.files;
      if (files && files.length > 0) { e.preventDefault(); void this.ctl.addFiles(Array.from(files)); }
    });
    this.cleanup.push(this.lib.onChange(() => this.render()), this.ctl.onChange(() => this.render()));
    for (const sc of this.scs) this.cleanup.push(sc.onChange(() => { this.renderNow(); this.renderLinks(); this.renderTap(); }));

    this.tapBar = this.el('div', 'rl-tapbar');
    this.tapBar.hidden = true;
    this.tapBar.setAttribute('role', 'status');
    this.tapBar.setAttribute('aria-live', 'polite');
    this.tapMsg = this.el('span', 'rl-tapmsg');
    this.tapBtn = this.button(SC_TAP_PROMPT, 'rl-btn rl-primary rl-tap');
    this.tapBar.append(this.tapMsg, this.tapBtn);
    parent.appendChild(this.tapBar);
    // Calls play() inside the click/tap itself: the one thing browsers (iOS above all) accept as permission for sound.
    this.tapBtn.addEventListener('click', () => {
      for (const sc of this.scs) if (sc.isActive && sc.playState !== 'starting') sc.userStart();
      this.host.radioUserStart?.();
    });
    const offDial = this.host.onRadioChange?.(() => { this.renderDial(); this.renderNow(); this.renderTap(); });
    if (offDial) this.cleanup.push(offDial);
    if (this.host.mixer) this.cleanup.push(this.host.mixer.onChange((k) => { if (k === 'radio' || k === 'master') this.renderVolume(); }));
    this.render();
    this.renderTap();
  }

  /** Shows the tap button while an active SoundCloud station is blocked, or the no-stream notice (with Retry). */
  private renderTap(): void {
    const sc = this.scs.find((x) => x.isActive && x.notice !== '' && (x.needsTap || x.notice === SC_NO_STREAM));
    if (!sc) {
      // Live streams share the tap-to-start bar.
      if (this.host.radioNeedsTap) {
        this.tapMsg.textContent = 'Your browser blocked the radio sound.';
        this.tapBtn.textContent = SC_TAP_PROMPT;
        this.tapBar.hidden = false;
      } else this.tapBar.hidden = true;
      return;
    }
    const blocked = sc.needsTap;
    this.tapMsg.textContent = blocked ? 'Your browser blocked the radio sound.' : SC_NO_STREAM;
    this.tapBtn.textContent = blocked ? SC_TAP_PROMPT : 'Retry';
    this.tapBar.hidden = false;
  }

  get isOpen(): boolean { return this.opened; }

  open(): void {
    if (this.opened) return;
    this.opened = true;
    this.restoreFocus = this.doc.activeElement instanceof HTMLElement ? this.doc.activeElement : null;
    this.root.hidden = false;
    this.render();
    this.renderDial();
    this.renderNow();
    this.renderVolume();
    this.renderLinks();
    (this.tunedButton() ?? this.closeBtn).focus();
    this.opts.onToggle?.(true);
  }

  close(): void {
    if (!this.opened) return;
    this.opened = false;
    this.confirmReset = false;
    this.stopTheme();
    this.root.hidden = true;
    this.restoreFocus?.focus?.();
    this.opts.onToggle?.(false);
  }

  toggle(): void { if (this.opened) this.close(); else this.open(); }

  dispose(): void {
    this.stopTheme();
    this.cleanup.splice(0).forEach((fn) => fn());
    this.tapBar.remove();
    this.root.remove();
  }

  /** Gamepad / keyboard: up and down walk the controls, confirm presses the focused one, left and right move the volume, back leaves. */
  navigate(dir: NavDir): void {
    if (!this.opened) return;
    if (dir === 'back') { this.close(); return; }
    const items = this.focusables();
    const cur = this.doc.activeElement as HTMLElement | null;
    const i = cur ? items.indexOf(cur) : -1;
    if (dir === 'down') (items[Math.min(items.length - 1, i + 1)] ?? items[0])?.focus();
    else if (dir === 'up') (items[Math.max(0, i - 1)] ?? items[0])?.focus();
    else if (dir === 'confirm') { if (cur && items.includes(cur) && !(cur instanceof HTMLInputElement && cur.type === 'range')) cur.click(); }
    else if ((dir === 'left' || dir === 'right') && this.host.mixer && cur === this.volInput) {
      const v = Math.min(1, Math.max(0, this.host.mixer.get('radio') + (dir === 'right' ? 0.05 : -0.05)));
      this.host.mixer.set('radio', v);
      this.renderVolume();
    }
  }

  /** Controls a pad or arrow key can reach: not disabled, not hidden, not inside a closed fold. */
  private focusables(): HTMLElement[] {
    const all = Array.from(this.panel.querySelectorAll<HTMLElement>('button, summary, input:not([type=hidden]):not([type=file]), select, a[href]'));
    return all.filter((e) => {
      if ((e as HTMLButtonElement).disabled) return false;
      for (let n: HTMLElement | null = e; n && n !== this.panel; n = n.parentElement) {
        if (n.hidden) return false;
        const p = n.parentElement;
        if (p instanceof HTMLDetailsElement && !p.open && n.tagName !== 'SUMMARY') return false;
      }
      return true;
    });
  }

  private tunedButton(): HTMLElement | null { return this.dialList?.querySelector<HTMLElement>('[aria-current="true"] button, .rl-dial-current button') ?? null; }

  /* ---------- now on ---------- */

  private buildNow(): HTMLElement {
    this.nowBox = this.el('div', 'rl-now');
    this.nowBox.setAttribute('role', 'status');
    this.nowBox.setAttribute('aria-live', 'polite');
    const dot = this.el('i', 'rl-now-dot');
    const txt = this.el('div', 'rl-now-text');
    this.nowName = this.el('b', 'rl-now-name');
    this.nowTitle = this.el('span', 'rl-now-title');
    this.nowSrc = this.el('span', 'rl-now-src');
    txt.append(this.nowName, this.nowTitle, this.nowSrc);
    this.nowState = this.el('span', 'rl-now-state');
    this.nowBox.append(dot, txt, this.nowState);
    return this.nowBox;
  }

  private renderNow(): void {
    if (!this.nowName) return;
    const cur = this.host.radioStations?.find((e) => e.id === this.host.radioCurrentId);
    this.nowName.textContent = cur?.name ?? 'Radio';
    const failed = !!cur && !!this.host.radioFailed?.(cur.id);
    const tap = !!this.host.radioNeedsTap;
    const track = this.host.trackName ?? '';
    this.nowTitle.replaceChildren();
    const text = failed ? 'This station is not answering. Pick another or try again later.' : track || cur?.info?.genre || '';
    this.nowTitle.append(text);
    this.nowSrc.replaceChildren();
    const link = failed ? null : this.host.radioNowLink?.();
    if (link && /^https:\/\//.test(link.url) && track) {
      const a = this.doc.createElement('a');
      a.href = link.url; a.target = '_blank'; a.rel = 'noopener noreferrer';
      a.textContent = 'Open the set';
      a.setAttribute('aria-label', `Open ${link.label}`);
      this.nowSrc.appendChild(a);
    }
    this.nowState.textContent = failed ? 'Off the air' : tap ? 'Tap to start' : 'Tuned';
    this.nowBox.classList.toggle('rl-now-off', failed);
  }

  /* ---------- volume ---------- */

  private buildVolume(): HTMLElement {
    const row = this.el('div', 'rl-vol');
    const lab = this.el('label', 'rl-vol-label');
    lab.textContent = 'Volume';
    const inp = this.el('input', '');
    inp.type = 'range'; inp.min = '0'; inp.max = '100'; inp.step = '1';
    inp.id = 'rl-vol'; lab.htmlFor = 'rl-vol';
    inp.setAttribute('aria-label', 'Radio volume');
    const out = this.el('output', '');
    this.volInput = inp; this.volOut = out;
    inp.addEventListener('input', () => { this.host.mixer?.set('radio', Number(inp.value) / 100); out.textContent = `${inp.value}%`; });
    row.append(lab, inp, out);
    this.renderVolume();
    return row;
  }

  private renderVolume(): void {
    if (!this.volInput || !this.volOut || !this.host.mixer) return;
    const v = Math.round(this.host.mixer.get('radio') * 100);
    this.volInput.value = String(v);
    this.volOut.textContent = `${v}%`;
  }

  /* ---------- stations ---------- */

  private buildDial(): HTMLElement[] {
    const h = this.el('h3', 'rl-h');
    h.textContent = 'Stations';
    this.dialList = this.el('ul', 'rl-dial-list');
    // More stations: only while some are failing; they move back to the list when they recover
    const more = this.el('details', 'rl-more');
    more.hidden = true;
    const sum = this.el('summary', '');
    const sn = this.el('span', '');
    sn.textContent = 'More stations';
    this.moreCount = this.el('span', 'rl-more-count');
    sum.append(sn, this.moreCount);
    const fold = this.el('div', 'rl-fold');
    const note = this.el('p', 'rl-note');
    note.textContent = 'These did not answer just now (a stream that is down, or one your browser or network blocked). They come back to the list when they work. Tap one to try it again.';
    this.moreList = this.el('ul', 'rl-dial-list');
    fold.append(note, this.moreList);
    more.append(sum, fold);
    this.moreBox = more;
    this.renderDial();
    return [h, this.dialList, more];
  }

  private renderDial(): void {
    const list = this.dialList;
    const src = this.host.radioStations;
    if (!list || !src || !this.moreList || !this.moreBox) return;
    const cur = this.host.radioCurrentId;
    // a repaint replaces the rows: keep keyboard / pad focus on the same station
    const active = this.doc.activeElement;
    const keep = active && this.panel.contains(active) ? active.closest<HTMLElement>('.rl-dial-item')?.dataset.station : undefined;
    const entries = src.filter((e) => e.info);
    const failed = (e: RadioStationEntry) => !!this.host.radioFailed?.(e.id) && e.id !== cur;
    list.replaceChildren(...entries.filter((e) => !failed(e)).map((e) => this.dialRow(e, cur)));
    const off = entries.filter(failed);
    this.moreList.replaceChildren(...off.map((e) => this.dialRow(e, cur, true)));
    this.moreBox.hidden = off.length === 0;
    if (this.moreCount) this.moreCount.textContent = `${off.length} off the air`;
    if (keep) this.panel.querySelector<HTMLElement>(`.rl-dial-item[data-station="${keep}"] button`)?.focus();
  }

  private dialRow(e: RadioStationEntry, cur: string | undefined, off = false): HTMLElement {
    const li = this.el('li', 'rl-dial-item');
    li.dataset.station = e.id;
    const btn = this.button('', 'rl-dial-btn');
    const tuned = e.id === cur;
    btn.setAttribute('aria-pressed', tuned ? 'true' : 'false');
    if (tuned) { li.classList.add('rl-dial-current'); btn.setAttribute('aria-current', 'true'); }
    if (off) li.classList.add('rl-dial-off');
    const nm = this.el('span', 'rl-dial-name');
    nm.textContent = e.name;
    const gen = this.el('span', 'rl-dial-genre');
    gen.textContent = off ? `Off the air. ${e.info!.genre}` : e.info!.genre;
    const badge = this.el('span', 'rl-badge');
    const tag = e.badge ?? '';
    badge.textContent = tag;
    const meaning = TAG_MEANING[tag] ?? (e.source ? SOURCE_LABEL[e.source] : '');
    badge.title = meaning;
    if (meaning) badge.setAttribute('aria-label', meaning);
    btn.append(nm, gen, badge);
    btn.addEventListener('click', () => { this.host.selectRadioStation?.(e.id); this.renderDial(); this.renderNow(); });
    li.appendChild(btn);
    return li;
  }

  /* ---------- Advanced ---------- */

  private stopTheme(): void {
    if (this.theme) { this.theme.stop(0.3); this.theme = null; }
    if (this.themeBtn) this.themeBtn.textContent = 'Play loading theme';
  }

  private buildAdvanced(): HTMLElement {
    const det = this.el('details', 'rl-adv');
    const sum = this.el('summary', '');
    sum.textContent = 'Advanced';
    const fold = this.el('div', 'rl-fold');
    if (this.scs.length > 0) {
      const note = this.el('p', 'rl-note');
      note.textContent = PASTE_SENTENCE;
      const sel = this.el('select', 'rl-select rl-pick');
      sel.setAttribute('aria-label', 'Station for the link');
      for (const sc of this.scs) { const o = this.doc.createElement('option'); o.value = sc.config.id; o.textContent = sc.config.name; sel.appendChild(o); }
      this.pickSel = sel;
      const input = this.el('input', 'rl-input rl-sc-input');
      input.type = 'url';
      input.placeholder = 'https://soundcloud.com/artist/mix';
      input.setAttribute('aria-label', 'SoundCloud link');
      this.linkInput = input;
      const field = this.el('div', 'rl-field');
      const add = this.button('Add link', 'rl-btn rl-primary rl-sc-add');
      const testBtn = this.button('Test link', 'rl-btn rl-sc-test');
      field.append(sel, input, add, testBtn);
      this.linkMsg = this.el('p', 'rl-status rl-sc-msg');
      this.linkMsg.setAttribute('role', 'status');
      this.linkList = this.el('ul', 'rl-links');
      const raRow = this.el('label', 'rl-note rl-sc-ra');
      const raBox = this.el('input', 'rl-sc-ra-toggle');
      raBox.type = 'checkbox';
      raRow.append(raBox, this.doc.createTextNode(' Mix in random Resident Advisor sets'));
      this.raRow = raRow; this.raBox = raBox;
      raBox.addEventListener('change', () => { const sc = this.pickedSc(); if (sc) sc.setRandomSets(raBox.checked); });
      fold.append(note, field, this.linkMsg, this.linkList, raRow);
      const say = (t: string) => { if (this.linkMsg) this.linkMsg.textContent = t; };
      const doAdd = () => {
        const sc = this.pickedSc(); if (!sc) return;
        const r = sc.addMix(input.value);
        if (r.ok) { input.value = ''; say('Added.'); this.renderLinks(); } else say(r.error);
      };
      add.addEventListener('click', doAdd);
      input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); doAdd(); } });
      testBtn.addEventListener('click', () => this.runTest(input.value));
      sel.addEventListener('change', () => { say(''); this.renderLinks(); });
      this.renderLinks();
    }
    fold.appendChild(this.buildThemeRow());
    if (this.host.setHdVoices) fold.appendChild(this.buildHdRow());
    det.append(sum, fold);
    return det;
  }

  private pickedSc(): ScStation | undefined {
    const id = this.pickSel?.value;
    return this.scs.find((s) => s.config.id === id) ?? this.scs[0];
  }

  private runTest(url: string): void {
    const sc = this.pickedSc();
    if (!sc || !this.linkMsg) return;
    const msg = this.linkMsg;
    msg.textContent = 'Testing…';
    void sc.test(url).then((r) => { msg.textContent = r.ok ? `Works: ${r.title}` : r.error; });
  }

  /** The pasted links of the picked station (saved ones included): each can be removed. */
  private renderLinks(): void {
    const list = this.linkList;
    const sc = this.pickedSc();
    if (!list || !sc) return;
    if (this.raRow && this.raBox) {
      const def = scStationDef(sc.config.id);
      this.raRow.hidden = !def?.usesPool;
      this.raBox.checked = sc.randomSets;
    }
    // builtin entries (the hand-checked pool and the account) are not the player's links
    const own = sc.mixes.map((m, i) => ({ m, i })).filter((x) => !x.m.builtin);
    const frag = this.doc.createDocumentFragment();
    for (const { m, i } of own) {
      const li = this.el('li', 'rl-link');
      const label = this.el('span', 'rl-name');
      label.textContent = m.url.replace('https://soundcloud.com/', '');
      label.title = m.url;
      const rm = this.button('×', 'rl-btn rl-x rl-sc-remove');
      rm.setAttribute('aria-label', `Remove link ${label.textContent}`);
      rm.addEventListener('click', () => { sc.removeMix(i); this.renderLinks(); });
      li.append(label, rm);
      frag.appendChild(li);
    }
    list.replaceChildren(frag);
    list.hidden = own.length === 0;
  }

  /** "Loading theme": audition the original funk / disco loading-screen tune (src/audio/loadingTheme.ts). */
  private buildThemeRow(): HTMLElement {
    const row = this.el('div', 'rl-actions rl-theme');
    row.style.margin = '0 14px';
    const label = this.el('span', 'rl-note');
    label.textContent = `Loading theme: "Bed-Stuy Boogie", an original funk and disco tune made in the game (${Math.round(LOOP_SEC)} s loop).`;
    const btn = this.button('Play loading theme', 'rl-btn');
    this.themeBtn = btn;
    btn.addEventListener('click', () => {
      if (this.theme?.playing) { this.theme.stop(0.4); this.theme = null; btn.textContent = 'Play loading theme'; return; }
      const h = this.host.djHost;
      if (!h) { label.textContent = 'Audio has not started yet: tap anywhere in the game first.'; return; }
      void h.ctx.resume?.();
      this.theme = createLoadingTheme(h.ctx, h.dest, { volume: 0.8 });
      this.theme.start();
      btn.textContent = 'Stop loading theme';
    });
    row.append(btn, label);
    return row;
  }

  /** HD voices toggle: on-device neural TTS for the DJs and WBSY Talk; system voices stay the fallback. */
  private buildHdRow(): HTMLElement {
    const row = this.el('div', 'rl-actions rl-hd');
    row.style.margin = '0 14px';
    const btn = this.button('', 'rl-btn');
    const label = this.el('span', 'rl-note');
    const STATE: Record<string, string> = {
      off: 'Off: the DJs and talk shows use your system voices.',
      waiting: 'On: downloads once the radio starts.',
      loading: 'Downloading the voice model, one time. Radio keeps working with system voices meanwhile.',
      ready: 'On: DJs and talk shows are speaking with HD voices.',
      slow: 'This device renders too slowly for HD voices; using system voices.',
      failed: 'HD voices could not load; using system voices.',
    };
    const paint = () => {
      const on = !!this.host.hdVoices;
      btn.textContent = on ? 'HD voices: on' : 'HD voices: off';
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
      label.textContent = `${this.host.hdLabel ?? 'HD voices'}. ${STATE[this.host.hdState ?? 'off'] ?? ''}`;
    };
    btn.addEventListener('click', () => { this.host.setHdVoices?.(!this.host.hdVoices); paint(); });
    const off = this.host.onHdChange?.(paint);
    if (off) this.cleanup.push(off);
    paint();
    row.append(btn, label);
    return row;
  }

  /* ---------- My music ---------- */

  private onReset(): void {
    if (!this.confirmReset) {
      this.confirmReset = true;
      this.render();
      return;
    }
    this.confirmReset = false;
    void this.ctl.reset();
  }

  private render(): void {
    const ctl = this.ctl;
    this.pickBtn.hidden = !ctl.folderSupported;
    this.reconnectBtn.hidden = ctl.status !== 'needs-permission';
    this.fillBtn.hidden = !ctl.folderSupported || !ctl.hasFolder;
    this.fillBtn.disabled = ctl.status === 'busy';
    this.resetBtn.textContent = this.confirmReset ? 'Tap again to forget everything' : 'Reset library';
    const parts: string[] = [];
    if (this.lib.folderName) parts.push(`Folder: ${this.lib.folderName}.`);
    if (ctl.message) parts.push(ctl.message);
    else if (!ctl.folderSupported) parts.push('This browser cannot remember a folder: add your files each time you play.');
    else if (this.lib.size === 0) parts.push('Pick the folder where your music lives, or add files.');
    if (this.lib.needsReconnect && ctl.status !== 'needs-permission') {
      parts.push('Some saved songs need their files again (Add files or Pick folder).');
    }
    this.status.textContent = parts.join(' ');
    this.musicSub.textContent = this.lib.size > 0 ? `${this.lib.size} song${this.lib.size === 1 ? '' : 's'} on this device` : 'Your own files on this device';
  }

  private el<K extends keyof HTMLElementTagNameMap>(tag: K, className: string): HTMLElementTagNameMap[K] {
    const n = this.doc.createElement(tag);
    if (className) n.className = className;
    return n;
  }

  private button(text: string, className: string): HTMLButtonElement {
    const b = this.el('button', className);
    b.type = 'button';
    b.textContent = text;
    return b;
  }
}
