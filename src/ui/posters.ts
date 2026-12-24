/**
 * Story posters (SCREENS seat, 24 Dec 2026): our own cast posed in the game's own models and streets, inked by scripts/dev/posters.
 * Each is two layers, so the figure can stand in front of its framed picture, break the frame and drift against it:
 *   public/art/posters/<id>-fig.webp   the cut-out figure (alpha)
 *   public/art/posters/<id>-bg.webp    the picture in the frame, landscape; <id>-bg-p.webp is the phone portrait crop
 * Hosted and native builds only: the single-file build has none of these files and never creates a stage (POSTERS_ON is false).
 * Scenes and lines: docs/story/POSTERS.md and the Act 1 missions, so nothing here gives away a later act.
 */
import './posters.css';

import { STORY_POSTERS, type StoryPoster } from './posterList';

export { STORY_POSTERS, type StoryPoster };

/** True in the hosted and native builds, where public/art exists. */
export const POSTERS_ON: boolean = (() => { try { return import.meta.env?.VITE_HOSTED === '1'; } catch { return false; } })();

/** Milliseconds a poster stays up; the cross-fade (1.4 s, posters.css) is inside it. */
export const POSTER_MS = 8000;

export function posterUrl(doc: Document, id: string, layer: 'fig' | 'bg' | 'bg-p'): string {
  try { return new URL(`art/posters/${id}-${layer}.webp`, doc.baseURI).href; } catch { return `art/posters/${id}-${layer}.webp`; }
}

/**
 * Shows the posters one after another in `parent`. Only the poster on screen and the next one are ever loaded, and at most two are in
 * the page, so a phone holds two decoded pictures. `bleed` drops the black surround and lets the picture fill the parent (title screen).
 */
export class PosterStage {
  readonly root: HTMLElement;
  /** Index into STORY_POSTERS of the poster on screen, or -1 until the first one has loaded. */
  current = -1;
  private readonly timer: ReturnType<typeof setInterval>;
  private readonly failed = new Set<number>();
  private pending: { i: number; el: HTMLElement; ready: boolean } | null = null;
  private stopped = false;

  constructor(private readonly doc: Document, parent: HTMLElement, private readonly opts: { bleed?: boolean; start?: number; onShow?: (p: StoryPoster) => void } = {}) {
    this.root = doc.createElement('div');
    this.root.className = `po-stage${opts.bleed ? ' po-bleed' : ''}`;
    this.root.setAttribute('aria-hidden', 'true');
    parent.appendChild(this.root);
    const start = (opts.start ?? 0) % STORY_POSTERS.length;
    this.load(start, true);
    this.timer = setInterval(() => this.next(), POSTER_MS);
  }

  get poster(): StoryPoster | null { return STORY_POSTERS[this.current] ?? null; }

  /** Builds one poster off screen; it joins the page's flow only when both layers have loaded. */
  private load(i: number, showNow: boolean): void {
    const p = STORY_POSTERS[i];
    if (!p || this.stopped) return;
    const d = this.doc, el = d.createElement('div');
    el.className = 'po';
    el.dataset.id = p.id;
    for (const [k, v] of [['--x', p.x], ['--h', p.h], ['--xp', p.xp], ['--hp', p.hp]] as const) el.style.setProperty(k, String(v));
    const frame = d.createElement('div'); frame.className = 'po-frame';
    const pic = d.createElement('picture');
    const src = d.createElement('source'); src.media = '(max-aspect-ratio: 1/1)'; src.srcset = posterUrl(d, p.id, 'bg-p');
    const bg = d.createElement('img'); bg.className = 'po-bg'; bg.alt = '';
    pic.append(src, bg); frame.append(pic);
    const clip = d.createElement('div'); clip.className = 'po-clip';
    const fig = d.createElement('img'); fig.className = 'po-fig'; fig.alt = '';
    clip.append(fig); el.append(frame, clip);
    const mine = { i, el, ready: false };
    this.pending = mine;
    let left = 2;
    const ok = (): void => { if (--left > 0 || this.stopped || this.pending !== mine) return; mine.ready = true; if (showNow || this.current < 0) this.reveal(); };
    const bad = (): void => {
      if (this.failed.has(i)) return;
      this.failed.add(i); el.remove();
      if (this.pending !== mine) return;
      this.pending = null;
      const n = this.after(i); if (n >= 0 && n !== this.current) this.load(n, showNow);
    };
    for (const im of [bg, fig]) { im.addEventListener('load', ok); im.addEventListener('error', bad); }
    this.root.appendChild(el); // in the page but transparent, so the browser decodes it before it is needed
    bg.src = posterUrl(d, p.id, 'bg'); fig.src = posterUrl(d, p.id, 'fig');
  }

  private after(i: number): number {
    for (let k = 1; k <= STORY_POSTERS.length; k++) { const n = (i + k) % STORY_POSTERS.length; if (!this.failed.has(n)) return n; }
    return -1;
  }

  private reveal(): void {
    const p = this.pending;
    if (!p) return;
    this.pending = null;
    for (const c of [...this.root.children] as HTMLElement[]) {
      if (c === p.el) continue;
      if (c.classList.contains('on')) { c.classList.remove('on'); c.classList.add('out'); } else c.remove(); // the one before last has long faded
    }
    if (this.current < 0) p.el.classList.add('first'); // no fade from black: the first picture is simply there
    p.el.classList.add('on');
    this.current = p.i;
    const s = STORY_POSTERS[p.i];
    if (s) this.opts.onShow?.(s);
    const n = this.after(p.i);
    if (n >= 0 && n !== p.i) this.load(n, false);
  }

  /** The next poster, if it has arrived; otherwise the one on screen stays. */
  next(): void { if (!this.stopped && this.pending?.ready) this.reveal(); }

  /** Stops the clock and lets go of the pictures. */
  release(): void {
    if (this.stopped) return;
    this.stopped = true;
    clearInterval(this.timer);
    for (const im of [...this.root.querySelectorAll('img')]) im.removeAttribute('src');
    this.root.remove();
  }
}
