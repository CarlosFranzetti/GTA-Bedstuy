import { codeBound } from '@/core/Bindings';
import './phone.css';
import { angleDiff, headingFromVec, type Vec2 } from '@/core/Math2';
import type { Phone, PhoneMessage } from '@/game/Phone';
import type { SaveManager } from './GameSave';
import { SavePanel } from './SavePanel';
import { isConfirmKey, releasePointerLock, setPanelClass, type NavDir } from './panelKeys';

const TOAST_MS = 4600;
type App = 'home' | 'messages' | 'next' | 'save';
/** Apps the phone hands to the game (opening them closes the phone). The phone always opens on the app grid; these add their tiles to it. */
export interface PhoneApps {
  map?: () => void;
  radio?: () => void;
  settings?: () => void;
}
const ICON = (body: string): string => `<svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;
const APP_ICONS = {
  messages: ICON('<path d="M4 5h16v11H9l-4 4v-4H4z"/>'),
  goals: ICON('<path d="M12 3v18M12 3l7 4-7 4"/>'),
  map: ICON('<path d="M3 6l6-2.5 6 2.5 6-2.5v14.5l-6 2.5-6-2.5-6 2.5z M9 3.5v14.5 M15 6v14.5"/>'),
  save: ICON('<path d="M5 4h11l3 3v13H5z"/><path d="M8 4v5h7V4M8 20v-6h8v6"/>'),
  radio: ICON('<rect x="3" y="8" width="18" height="12" rx="2"/><path d="M7 8l9-5M8 14h5M17 13v2"/>'),
  settings: ICON('<circle cx="12" cy="12" r="3"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M18.4 5.6l-2.1 2.1M7.7 16.3l-2.1 2.1"/>'),
} as const;
const TITLES: Record<App, string> = { home: 'Phone', messages: 'Messages', next: 'Next job', save: 'Save' };
const HINT = 'Arrows move    Enter open    Backspace back';

function setText(node: Element, text: string): void {
  if (node.textContent !== text) node.textContent = text;
}

/**
 * The phone on screen: a PHONE button with an unread badge (the touch button; keyboard is P), an incoming-text toast,
 * the panel (at most six apps: Messages, Next job, Map, Radio, Save, Settings; each one press deep) and the "F  Talk to ..." interaction prompt that missions feed in.
 * Works on a detached root. `update()` writes the DOM only when something changed.
 */
export interface PhoneHudOptions {
  /** Adds a Save app (slots, export / import) to the phone. */
  saves?: SaveManager;
  /** false while a save would store a nonsense pose (inside a room). */
  canSave?: () => boolean;
  /** Game hooks for the Map / Radio / Settings apps. */
  apps?: PhoneApps;
}

export class PhoneHud {
  private savePanel: SavePanel | null = null;
  private saveMore: HTMLButtonElement | null = null;
  private readonly doc: Document;
  private readonly button: HTMLButtonElement;
  private readonly badge: HTMLElement;
  private readonly toastEl: HTMLElement;
  private readonly panel: HTMLElement;
  private readonly body: HTMLElement;
  private readonly titleEl: HTMLElement;
  private readonly backBtn: HTMLButtonElement;
  private readonly promptEl: HTMLElement;
  private app: App = 'home';
  private readonly apps: PhoneApps;
  private rows: HTMLElement[] = [];
  private sel = 0;
  private cols = 1;
  /** Texts that were unread when the phone opened and have not been looked at yet (the red count on Messages). */
  private fresh = new Set<number>();
  private keysOn = false;
  private readonly keyHandler = (e: KeyboardEvent): void => this.onKey(e);
  private contact: string | null = null;
  private seenVersion = -1;
  private toastTimer: ReturnType<typeof setTimeout> | null = null;
  private heading = 0;
  private playerPos: Vec2 = { x: 0, z: 0 };

  constructor(root: HTMLElement, private readonly phone: Phone, opts: PhoneHudOptions = {}) {
    this.doc = root.ownerDocument;
    this.apps = opts.apps ?? {};
    if (opts.saves) this.savePanel = new SavePanel(null, opts.saves, { canSave: opts.canSave, shown: () => this.phone.isOpen && this.app === 'save' });
    this.button = this.doc.createElement('button');
    this.button.type = 'button';
    this.button.className = 'ph-button';
    this.button.setAttribute('aria-label', 'Phone');
    this.button.insertAdjacentHTML('afterbegin', '<span class="hb-lbl">PHONE</span><svg class="hb-ico" viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><rect x="7" y="2.5" width="10" height="19" rx="2.2" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="18" r="1.1" fill="currentColor"/></svg>');
    this.badge = this.make('span', 'ph-badge');
    this.badge.hidden = true;
    this.button.appendChild(this.badge);
    const press = (e: Event): void => { e.preventDefault(); e.stopPropagation(); this.toggle(); };
    this.button.addEventListener('click', press);
    this.button.addEventListener('touchstart', press, { passive: false });

    this.toastEl = this.make('div', 'ph-toast');
    this.toastEl.hidden = true;
    this.toastEl.setAttribute('role', 'status');

    this.panel = this.make('div', 'ph-panel');
    this.panel.hidden = true;
    const head = this.make('div', 'ph-head');
    this.backBtn = this.btn('ph-back', '\u2039', () => this.navigate('back'));
    this.backBtn.setAttribute('aria-label', 'Back');
    this.titleEl = this.make('span', 'ph-title');
    const close = this.btn('ph-close', '\u00d7', () => this.closePhone());
    close.setAttribute('aria-label', 'Close phone');
    head.append(this.backBtn, this.titleEl, close);
    this.body = this.make('div', 'ph-body');
    const hint = this.make('div', 'ph-hint');
    hint.textContent = HINT;
    this.panel.append(head, this.body, hint);

    this.promptEl = this.make('div', 'ph-prompt');
    this.promptEl.hidden = true;

    root.append(this.button, this.toastEl, this.panel, this.promptEl);

    const prev = phone.onText;
    phone.onText = (m) => { prev?.(m); this.showToast(m); };
    this.render();
  }

  private make(tag: string, cls: string): HTMLElement {
    const el = this.doc.createElement(tag);
    el.className = cls;
    return el;
  }

  private btn(cls: string, text: string, run: () => void): HTMLButtonElement {
    const b = this.make('button', cls) as HTMLButtonElement;
    b.type = 'button'; b.textContent = text;
    b.addEventListener('click', run);
    return b;
  }

  /** The phone key / touch button. Always opens on the app grid. */
  toggle(): void {
    this.phone.toggle();
    if (this.phone.isOpen) {
      this.fresh = new Set(this.phone.messages.filter((m) => !m.read).map((m) => m.seq));
      this.phone.markAllRead();
      this.app = 'home'; this.contact = null; this.sel = 0;
    }
    this.render();
  }

  /**
   * @param prompt MissionSystem.hud.prompt ("F  Talk to Ms. Odette"), or ''.
   * @param pos player position and `headingRad` (camera or player heading), for the Next job arrow.
   */
  update(prompt = '', pos?: Vec2, headingRad = 0): void {
    if (pos) this.playerPos = pos;
    this.heading = headingRad;
    this.promptEl.hidden = prompt === '';
    setText(this.promptEl, prompt);
    if (this.phone.version !== this.seenVersion) this.render();
    else if (this.phone.isOpen && this.app === 'next') this.renderNext();
  }

  get isOpen(): boolean { return this.phone.isOpen; }

  /**
   * Keyboard / gamepad while the phone is open. Arrows move (two across on the app grid), confirm opens the selected
   * row, back goes up one step and then closes. Down past the last row is also back (`held`: a repeating key stops there).
   */
  navigate(dir: NavDir, held = false): void {
    if (!this.phone.isOpen) return;
    switch (dir) {
      case 'up': this.moveSel(-this.cols); break;
      case 'down':
        if (Math.floor(this.sel / this.cols) < Math.floor((this.rows.length - 1) / this.cols)) this.moveSel(this.cols);
        else if (!held) this.navigate('back');
        break;
      case 'left': if (this.cols > 1 || this.app === 'save') this.moveSel(-1); else this.navigate('back'); break;
      case 'right': if (this.cols > 1 || this.app === 'save') this.moveSel(1); else this.rows[this.sel]?.click(); break;
      case 'confirm': this.rows[this.sel]?.click(); break;
      case 'back':
        if (this.app === 'home') this.closePhone();
        else if (this.contact) { const who = this.contact; this.contact = null; this.render(); this.select(this.rows.findIndex((r) => r.dataset.from === who)); }
        else { const from = this.app === 'next' ? 'goals' : this.app; this.app = 'home'; this.sel = 0; this.render(); this.select(this.rows.findIndex((r) => r.dataset.app === from)); }
        break;
    }
  }

  private closePhone(): void { this.phone.close(); this.render(); }

  private openApp(a: App): void {
    this.app = a; this.contact = null; this.sel = 0;
    this.savePanel?.root.classList.remove('ph-more-open');
    this.render();
  }

  private openThread(name: string): void { this.contact = name; this.sel = Number.MAX_SAFE_INTEGER; this.render(); }

  private select(i: number): void { if (i >= 0) { this.sel = i; this.applySel(); } }

  private moveSel(d: number): void {
    if (this.rows.length === 0) return;
    this.select(Math.max(0, Math.min(this.rows.length - 1, this.sel + d)));
  }

  private applySel(): void {
    this.rows.forEach((r, i) => r.classList.toggle('sel', i === this.sel));
    (this.rows[this.sel] as { scrollIntoView?: (o: object) => void } | undefined)?.scrollIntoView?.({ block: 'nearest' });
  }

  /** Document-level, capture phase, only while open: the arrow keys must not reach the camera. */
  private onKey(e: KeyboardEvent): void {
    if (!this.phone.isOpen || e.ctrlKey || e.metaKey || e.altKey) return;
    const tg = e.target as HTMLElement | null;
    if (tg && (tg.tagName === 'TEXTAREA' || tg.tagName === 'SELECT')) return; // typing / picking in the save app
    let dir: NavDir | null = null;
    if (e.code === 'ArrowLeft' || e.key === 'ArrowLeft') dir = 'left';
    else if (e.code === 'ArrowRight' || e.key === 'ArrowRight') dir = 'right';
    else if (e.code === 'ArrowUp' || e.key === 'ArrowUp') dir = 'up';
    else if (e.code === 'ArrowDown' || e.key === 'ArrowDown') dir = 'down';
    else if (codeBound('phone', e.code)) { if (!e.repeat) this.closePhone(); }
    else if (e.code === 'Backspace') { if (!e.repeat) this.navigate('back'); }
    else if (isConfirmKey(e) && e.code !== 'KeyF' && e.code !== 'Space') { if (!e.repeat) this.navigate('confirm'); }
    else return; // WASD, F, Shift ... keep reaching the game; only the keys the phone uses are swallowed. Esc is the PanelManager's.
    if (dir) this.navigate(dir, e.repeat);
    e.preventDefault(); e.stopPropagation();
  }

  private syncOpen(open: boolean): void {
    if (open === this.keysOn) return;
    this.keysOn = open;
    setPanelClass(this.doc, 'phone-open', open);
    if (open) { this.doc.addEventListener('keydown', this.keyHandler, true); releasePointerLock(this.doc); }
    else this.doc.removeEventListener('keydown', this.keyHandler, true);
  }

  dispose(): void {
    this.syncOpen(false);
    if (this.toastTimer) clearTimeout(this.toastTimer);
    this.savePanel?.dispose(); this.button.remove(); this.toastEl.remove(); this.panel.remove(); this.promptEl.remove();
  }

  private showToast(m: PhoneMessage): void {
    if (this.phone.isOpen) return;
    this.toastEl.hidden = false;
    this.toastEl.textContent = '';
    const from = this.make('b', 'ph-toast-from');
    from.textContent = `Text from ${m.from}`;
    const txt = this.make('span', 'ph-toast-text');
    txt.textContent = m.text.length > 90 ? `${m.text.slice(0, 87)}...` : m.text;
    this.toastEl.append(from, txt);
    this.toastEl.classList.remove('show'); void this.toastEl.offsetWidth; this.toastEl.classList.add('show');
    if (this.toastTimer) clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => { this.toastEl.hidden = true; }, TOAST_MS);
  }

  private render(): void {
    this.seenVersion = this.phone.version;
    if (this.phone.isOpen && this.phone.unread > 0) { // a text that lands while the phone is out is read, and still counts as new
      for (const m of this.phone.messages) if (!m.read) this.fresh.add(m.seq);
      this.phone.markAllRead();
      this.seenVersion = this.phone.version;
    }
    const n = this.phone.unread;
    this.badge.hidden = n === 0;
    setText(this.badge, String(n));
    this.panel.hidden = !this.phone.isOpen;
    this.syncOpen(this.phone.isOpen);
    this.button.classList.toggle('on', this.phone.isOpen);
    if (!this.phone.isOpen) return;
    this.panel.dataset.app = this.app;
    this.backBtn.hidden = this.app === 'home';
    setText(this.titleEl, this.contact ?? TITLES[this.app]);
    this.body.textContent = '';
    this.rows = [];
    this.cols = 1;
    if (this.app === 'home') this.renderHome();
    else if (this.app === 'messages') this.renderMessages();
    else if (this.app === 'save') this.renderSave();
    else this.renderNext();
    this.sel = Math.max(0, Math.min(this.sel, this.rows.length - 1));
    this.applySel();
  }

  /** The app grid: at most six tiles. Map, Radio and Settings need game hooks; Save needs a save manager. */
  private renderHome(): void {
    const grid = this.make('div', 'ph-apps');
    // a short wide screen (a phone held sideways) gets three across; the arrows step by the same number
    const wide = (this.doc.defaultView?.innerHeight ?? 800) <= 480;
    this.cols = wide ? 3 : 2;
    grid.classList.toggle('wide', wide);
    const add = (id: keyof typeof APP_ICONS, label: string, run: () => void, badge = 0): void => {
      const b = this.btn(`ph-app ph-app-${id}`, '', run);
      b.dataset.app = id;
      b.insertAdjacentHTML('afterbegin', `<span class="ph-app-ico">${APP_ICONS[id]}</span>`);
      b.appendChild(this.line('ph-app-lbl', label));
      if (badge > 0) b.appendChild(this.line('ph-app-badge', String(badge)));
      this.hover(b);
      grid.appendChild(b); this.rows.push(b);
    };
    const game = (fn?: () => void) => (): void => { this.closePhone(); fn?.(); };
    add('messages', 'Messages', () => this.openApp('messages'), this.fresh.size);
    add('goals', 'Next job', () => this.openApp('next'));
    if (this.apps.map) add('map', 'Map', game(this.apps.map));
    if (this.apps.radio) add('radio', 'Radio', game(this.apps.radio));
    if (this.savePanel) add('save', 'Save', () => this.openApp('save'));
    if (this.apps.settings) add('settings', 'Settings', game(this.apps.settings));
    this.body.appendChild(grid);
  }

  /** The mouse and the keys share one highlight. */
  private hover(el: HTMLElement): void {
    el.addEventListener('pointerenter', (e) => { if (e.pointerType !== 'touch') this.select(this.rows.indexOf(el)); });
  }

  private line(cls: string, text: string): HTMLElement {
    const el = this.make('div', cls);
    el.textContent = text;
    return el;
  }

  /** One row per person with their latest text (that is the contacts list); a row opens the whole conversation. */
  private renderMessages(): void {
    if (this.phone.messages.length === 0) { this.body.appendChild(this.line('ph-empty', 'No texts yet. Walk up to a gold marker.')); return; }
    if (this.contact) {
      for (const m of this.phone.thread(this.contact)) {
        const row = this.line('ph-msg', '');
        row.appendChild(this.line('ph-text', m.text));
        this.body.appendChild(row);
        this.rows.push(row);
        this.fresh.delete(m.seq);
      }
      return;
    }
    for (const c of this.phone.contacts) {
      const thread = this.phone.thread(c.name);
      const b = this.btn('ph-contact', '', () => this.openThread(c.name));
      b.dataset.from = c.name;
      const isNew = thread.some((m) => this.fresh.has(m.seq));
      b.classList.toggle('new', isNew);
      b.append(this.line('ph-from', c.name), this.line('ph-preview', thread[thread.length - 1].text));
      this.hover(b);
      this.body.appendChild(b);
      this.rows.push(b);
    }
    this.fresh.clear(); // the new ones have been shown
  }

  /** The four slots; export and import are one step down, behind one button. */
  private renderSave(): void {
    const panel = this.savePanel!;
    if (!this.saveMore) {
      this.saveMore = this.btn('sv-btn ph-save-more', 'Export and import', () => {
        const open = panel.root.classList.toggle('ph-more-open');
        setText(this.saveMore!, open ? 'Hide export and import' : 'Export and import');
        this.saveRows();
      });
      // a press can raise or drop the "Overwrite?" buttons: read the rows again afterwards
      panel.root.addEventListener('click', () => this.saveRows());
    }
    setText(this.saveMore, panel.root.classList.contains('ph-more-open') ? 'Hide export and import' : 'Export and import');
    panel.refresh();
    this.body.append(panel.root, this.saveMore);
    this.saveRows();
  }

  private saveRows(): void {
    if (this.app !== 'save' || !this.savePanel) return;
    const more = this.savePanel.root.classList.contains('ph-more-open');
    const current = this.rows[this.sel];
    this.rows = Array.from(this.body.querySelectorAll<HTMLElement>('button:not(:disabled), summary'))
      .filter((b) => !b.closest('[hidden]') && !(b.tagName === 'BUTTON' && b.closest('details:not([open])')) && (more || !b.closest('.sv-tools, .sv-paste') && !b.classList.contains('sv-export')));
    const ask = this.rows.findIndex((b) => b.classList.contains('sv-yes'));
    const kept = this.rows.indexOf(current);
    this.sel = ask >= 0 ? ask : kept >= 0 ? kept : Math.min(this.sel, this.rows.length - 1);
    this.applySel();
  }

  private renderNext(): void {
    const p = this.phone.pointer;
    if (this.app !== 'next') return;
    let wrap = this.body.querySelector<HTMLElement>('.ph-next');
    if (!p.title) {
      this.body.textContent = '';
      this.body.appendChild(this.line('ph-empty', 'Nothing on your list. Wander.'));
      return;
    }
    if (!wrap) {
      this.body.textContent = '';
      wrap = this.make('div', 'ph-next');
      wrap.append(this.make('span', 'ph-arrow'), this.make('b', 'ph-next-title'), this.make('span', 'ph-next-dist'), this.make('span', 'ph-next-blurb'), this.make('span', 'ph-next-hint'));
      this.body.appendChild(wrap);
    }
    const [arrow, title, dist, blurb, hint] = Array.from(wrap.children) as HTMLElement[];
    const rel = angleDiff(this.heading, headingFromVec({ x: p.x - this.playerPos.x, z: p.z - this.playerPos.z }));
    const deg = Math.round(((rel * 180) / Math.PI) / 3) * 3;
    arrow.textContent = '↑';
    arrow.style.transform = `rotate(${deg}deg)`;
    setText(title, p.title);
    setText(dist, `${Math.round(p.distance / 5) * 5} m`);
    setText(blurb, p.blurb);
    setText(hint, p.hint);
  }
}
