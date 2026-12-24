import './credits.css';
import { AI_NOTE, DIRECTORS, DISCLAIMER, OWNER, STUDIO_LEAD, TEAMS, THANKS, type CreditPerson } from './creditsData';
import { badge } from './creditsBadges';
import { BACKDROPS, backdropUrl } from './backdrops';
import type { NavDir } from '@/core/Gamepad';

export interface CreditsOptions {
  /** The roll opened (the host can ask for music). */
  onOpen?: () => void;
  /** The roll closed (any way). */
  onClose?: () => void;
  doc?: Document;
}

/** Roll speed in CSS px per second. */
export const SPEED = 46;

/**
 * GTA-style credits roll over a dark backdrop. Opens from the title screen and the pause menu (`open()`), closes with
 * Esc, Backspace, gamepad B (`navigate('back')`) or the close button. Lives inside the overlay, above the menu.
 *
 * The roll: unless the player asks for reduced motion, the column is moved by one Web Animations transform, which the browser
 * can run on its compositor, so it does not stutter when the main thread is busy (rAF transform where there is no animate()).
 * The list's scrollTop stays 0 meanwhile. A wheel, touch, press or key hands over to a plain scrollable list at the same place.
 */
export class Credits {
  onOpen: (() => void) | null;
  onClose: (() => void) | null;
  readonly root: HTMLElement;
  private readonly doc: Document;
  private scroller: HTMLElement | null = null;
  private col: HTMLElement | null = null;
  private anim: Animation | null = null;
  private watch: ResizeObserver | null = null;
  /** where the current animation started, and where it ends (px) */
  private from = 0;
  private max = 0;
  private opened = false;
  private auto = false;
  private raf = 0;
  private pos = 0;
  private last: number | null = null;
  private returnFocus: HTMLElement | null = null;
  private readonly onKey = (e: KeyboardEvent): void => {
    if (!this.opened) return;
    if ((e.code === 'Escape' || e.code === 'Backspace') && !e.repeat) {
      e.preventDefault(); e.stopImmediatePropagation(); this.close();
    }
  };

  /** a hidden tab holds the roll where it is (the animation clock would run on by itself) */
  private readonly onVisibility = (): void => {
    if (!this.anim) return;
    if (this.doc.visibilityState === 'hidden') this.anim.pause(); else this.anim.play();
  };

  constructor(parent: HTMLElement, opts: CreditsOptions = {}) {
    this.doc = opts.doc ?? parent.ownerDocument;
    this.onOpen = opts.onOpen ?? null;
    this.onClose = opts.onClose ?? null;
    const root = this.doc.createElement('div');
    root.className = 'cr-root';
    root.hidden = true;
    root.setAttribute('role', 'dialog');
    root.setAttribute('aria-modal', 'true');
    root.setAttribute('aria-label', 'Credits');
    root.setAttribute('data-ui-modal', '');
    // a press here must never count as "start the game" for the overlay behind
    for (const t of ['pointerdown', 'mousedown', 'touchstart']) root.addEventListener(t, (e) => e.stopPropagation());
    this.root = root;
    parent.appendChild(root);
    this.doc.defaultView?.addEventListener('keydown', this.onKey, true);
    this.doc.addEventListener('visibilitychange', this.onVisibility);
  }

  get isOpen(): boolean { return this.opened; }

  open(): void {
    if (this.opened) return;
    if (!this.scroller) this.build();
    this.opened = true;
    this.returnFocus = this.doc.activeElement instanceof HTMLElement ? this.doc.activeElement : null;
    this.root.hidden = false;
    const win = this.doc.defaultView;
    const reduce = !!win?.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    this.root.classList.toggle('cr-still', reduce);
    const sc = this.scroller!;
    sc.scrollTop = 0;
    sc.focus({ preventScroll: true });
    if (!reduce && win?.requestAnimationFrame) this.startAuto();
    this.onOpen?.();
  }

  close(): void {
    if (!this.opened) return;
    this.opened = false;
    this.stopAuto();
    this.root.hidden = true;
    const back = this.returnFocus;
    this.returnFocus = null;
    if (back && back.isConnected) back.focus({ preventScroll: true });
    this.onClose?.();
  }

  toggle(): void { if (this.opened) this.close(); else this.open(); }

  /** Gamepad / programmatic navigation. Returns true while the roll is open (it eats the input). */
  navigate(dir: NavDir): boolean {
    if (!this.opened) return false;
    if (dir === 'back') this.close();
    else if (dir === 'up' || dir === 'down') { this.stopAuto(); if (this.scroller) this.scroller.scrollTop += dir === 'up' ? -140 : 140; }
    return true;
  }

  dispose(): void {
    this.close();
    this.doc.defaultView?.removeEventListener('keydown', this.onKey, true);
    this.doc.removeEventListener('visibilitychange', this.onVisibility);
    this.root.remove();
  }

  private startAuto(): void {
    this.auto = true;
    this.root.classList.add('cr-auto');
    this.play(0);
    const RO = this.doc.defaultView?.ResizeObserver;
    if (!RO) return;
    // fonts arriving or a phone turning changes the length of the roll: carry on from the same place to the new end
    this.watch = new RO(() => {
      if (!this.auto || this.max === this.length()) return;
      const y = this.offset();
      this.halt();
      this.play(y);
    });
    this.watch.observe(this.col!);
    this.watch.observe(this.scroller!);
  }

  /** How far the roll travels (offsetHeight does not change with the transform). */
  private length(): number { return Math.max(0, this.col!.offsetHeight - this.scroller!.clientHeight); }

  private play(from: number): void {
    const col = this.col!;
    this.max = this.length();
    this.from = Math.min(from, this.max);
    this.pos = this.from;
    const at = (y: number): string => `translate3d(0, ${-y}px, 0)`;
    col.style.transform = at(this.from);
    if (typeof col.animate === 'function') {
      if (this.max <= this.from) return; // no layout yet, or already at the end
      const a = col.animate([{ transform: at(this.from) }, { transform: at(this.max) }],
        { duration: ((this.max - this.from) / SPEED) * 1000, easing: 'linear', fill: 'forwards' });
      a.onfinish = () => { if (this.anim === a) this.stopAuto(); };
      this.anim = a;
      if (this.doc.visibilityState === 'hidden') a.pause();
    } else {
      this.last = null;
      this.raf = this.doc.defaultView!.requestAnimationFrame((t) => this.tick(t));
    }
  }

  /** How far the roll has moved. Reads the wall clock while the animation runs: after a busy frame `currentTime` is stale. */
  private offset(): number {
    const a = this.anim;
    if (!a) return this.pos;
    const now = this.doc.defaultView?.performance.now();
    const ms = typeof a.startTime === 'number' && a.playState === 'running' && now !== undefined ? now - a.startTime : Number(a.currentTime ?? 0);
    return Math.min(this.max, this.from + (Math.max(0, ms) / 1000) * SPEED);
  }

  /** Stops whatever moves the column (the caller decides where the list goes next). */
  private halt(): void {
    if (this.raf) this.doc.defaultView?.cancelAnimationFrame(this.raf);
    this.raf = 0;
    const a = this.anim;
    this.anim = null;
    a?.cancel();
    if (this.col) this.col.style.transform = '';
  }

  /** Hands over to a plain list at the same place. Anything the browser already scrolled is added, so there is no jump. */
  private stopAuto(): void {
    if (!this.auto) return;
    const sc = this.scroller!;
    const y = this.offset() + sc.scrollTop;
    this.auto = false;
    this.watch?.disconnect();
    this.watch = null;
    this.halt();
    this.root.classList.remove('cr-auto');
    sc.scrollTop = y;
    this.pos = 0;
  }

  /** The fallback for a browser without animate(): the same transform, set each frame, in fractions of a pixel. */
  private tick(t: number): void {
    if (!this.opened || !this.auto || !this.col) return;
    const dt = this.last === null ? 0 : Math.min(0.1, (t - this.last) / 1000);
    this.last = t;
    this.pos = Math.min(this.max, this.pos + SPEED * dt);
    this.col.style.transform = `translate3d(0, ${-this.pos}px, 0)`;
    if (this.max > 0 && this.pos >= this.max) { this.stopAuto(); return; }
    this.raf = this.doc.defaultView!.requestAnimationFrame((n) => this.tick(n));
  }

  private el<K extends keyof HTMLElementTagNameMap>(tag: K, cls: string, text?: string, parent?: HTMLElement): HTMLElementTagNameMap[K] {
    const e = this.doc.createElement(tag);
    e.className = cls;
    if (text !== undefined) e.textContent = text;
    parent?.appendChild(e);
    return e;
  }

  private build(): void {
    const root = this.root;
    const art = this.el('div', 'cr-art', undefined, root);
    art.setAttribute('aria-hidden', 'true');
    const img = this.doc.createElement('img'); // the last backdrop shot, very dark; absent in the single-file build
    img.alt = '';
    img.addEventListener('load', () => img.classList.add('on'));
    img.addEventListener('error', () => img.remove());
    const shot = BACKDROPS[BACKDROPS.length - 1];
    const url = shot ? backdropUrl(this.doc, shot.file) : null;
    if (shot && url) { img.style.objectPosition = shot.pos; img.src = url; art.appendChild(img); }
    this.el('div', 'cr-shade', undefined, root);
    const x = this.el('button', 'cr-x', '✕', root);
    x.type = 'button';
    x.setAttribute('aria-label', 'Close credits');
    x.addEventListener('click', () => this.close());
    this.el('p', 'cr-hint', 'Esc · Backspace · B to close', root);

    const sc = this.el('div', 'cr-scroll', undefined, root);
    sc.tabIndex = 0;
    sc.setAttribute('aria-label', 'Credits list');
    for (const t of ['touchstart', 'pointerdown']) sc.addEventListener(t, () => this.stopAuto(), { passive: true });
    // the first wheel tick during the roll is applied by hand, so it moves from where the roll is, not from the top
    sc.addEventListener('wheel', (e) => {
      if (!this.auto || e.ctrlKey) return;
      e.preventDefault();
      this.stopAuto();
      sc.scrollTop += e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? sc.clientHeight : 1);
    }, { passive: false });
    sc.addEventListener('keydown', (e) => { if (e.code.startsWith('Arrow') || e.code.startsWith('Page') || e.code === 'Space' || e.code === 'Home' || e.code === 'End' || e.code === 'Tab') this.stopAuto(); });
    this.scroller = sc;

    const col = this.el('div', 'cr-col', undefined, sc);
    this.col = col;
    this.el('h2', 'cr-title', 'Credits', col);
    const big = (p: CreditPerson): HTMLElement => {
      const b = this.el('div', 'cr-block', undefined, col);
      this.el('div', 'cr-label', p.role, b);
      b.appendChild(badge(this.doc, p.name, p.emblem));
      this.el('div', 'cr-name cr-huge', p.name, b);
      return b;
    };
    const own = big(OWNER);
    own.classList.add('cr-owner');
    this.el('div', 'cr-real', OWNER.realName, own);
    const links = this.el('div', 'cr-links', undefined, own);
    for (const [label, href] of [['GitHub', OWNER.github], ['LinkedIn', OWNER.linkedin]] as const) {
      if (!href) continue;
      const a = this.el('a', 'cr-link', label, links);
      a.href = href;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      a.setAttribute('aria-label', `${OWNER.realName} on ${label} (opens in a new tab)`);
    }
    big(STUDIO_LEAD);
    const dir = this.el('div', 'cr-block', undefined, col);
    this.el('div', 'cr-label', 'Directors', dir);
    for (const d of DIRECTORS) this.pair(dir, d);
    for (const team of TEAMS) {
      const b = this.el('div', 'cr-block', undefined, col);
      this.el('div', 'cr-label', team.title, b);
      this.el('div', 'cr-note', team.note, b);
      for (const p of team.people) this.pair(b, p);
    }
    const ai = this.el('div', 'cr-block cr-ai', undefined, col);
    this.el('p', 'cr-honest', AI_NOTE, ai);
    const th = this.el('div', 'cr-block', undefined, col);
    this.el('div', 'cr-label', 'With thanks to', th);
    for (const t of THANKS) {
      const row = this.el('p', 'cr-thanks', undefined, th);
      this.el('b', 'cr-thanks-k', t.title, row);
      row.appendChild(this.doc.createTextNode(` ${t.text}`));
    }
    const end = this.el('div', 'cr-block cr-end', undefined, col);
    this.el('div', 'cr-name', 'GTA BED-STUY', end);
    this.el('p', 'cr-fine', DISCLAIMER, end);
    this.el('p', 'cr-fine', 'Press Esc to return', end);
  }

  private pair(parent: HTMLElement, p: CreditPerson): void {
    const row = this.el('div', 'cr-pair', undefined, parent);
    this.el('span', 'cr-role', p.role, row);
    row.appendChild(badge(this.doc, p.name, p.emblem));
    this.el('span', 'cr-name', p.name, row);
  }
}
