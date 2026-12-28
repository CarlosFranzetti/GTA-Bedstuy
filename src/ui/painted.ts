/**
 * Painted loading pictures (LOADART4, 26 Dec 2026): our cast rendered from open 3D people and painted over (scripts/dev/loadart3).
 * Each picture is three files under public/art/painted: <id>.webp (1920x1080), <id>-p.webp (upright phone) and <id>-w.webp
 * (wide phone, 1600x740). Hosted and native builds only (PAINTED_ON): the loading screen, the title screen and the credits.
 */
import './painted.css';
import { PAINTED as EVERYBODY, type PaintedPicture } from './paintedList';
import { PAINTED_CAMEO, PAINTED_FRIENDS } from './paintedCameos';

export type { PaintedPicture };

/** the first picture is the one the page itself carries (vite.config.ts); the cameos come in between the others */
export const PAINTED: readonly PaintedPicture[] = [EVERYBODY[0]!, ...PAINTED_FRIENDS.slice(0, 1), EVERYBODY[1]!, ...PAINTED_FRIENDS.slice(1), EVERYBODY[2]!, ...PAINTED_CAMEO, ...EVERYBODY.slice(3)];

/** True in the hosted and native builds, where public/art exists. */
export const PAINTED_ON: boolean = (() => { try { return import.meta.env?.VITE_HOSTED === '1'; } catch { return false; } })();

/** Milliseconds a picture stays up; the cross-fade (1.4 s) is inside it. */
export const PAINTED_MS = 8000;
/** Which file a screen shape takes: the same queries as the boot copy in vite.config.ts. */
export const UP_MEDIA = '(max-aspect-ratio: 1/1)';
export const WIDE_MEDIA = '(min-aspect-ratio: 19/10)';

export function paintedUrl(doc: Document, id: string, shape: '' | '-p' | '-w'): string {
  try { return new URL(`art/painted/${id}${shape}.webp`, doc.baseURI).href; } catch { return `art/painted/${id}${shape}.webp`; }
}

/** Shows the pictures one after another: only the one on screen and the next are ever loaded, never more than three in the page. */
export class PaintedStage {
  readonly root: HTMLElement;
  /** Index into PAINTED of the picture on screen, or -1 until one has loaded. */
  current = -1;
  private readonly timer: ReturnType<typeof setInterval>;
  private readonly failed = new Set<number>();
  private pending: { i: number; el: HTMLElement; ready: boolean } | null = null;
  private stopped = false;

  constructor(private readonly doc: Document, parent: HTMLElement, private readonly opts: { onShow?: (p: PaintedPicture) => void } = {}) {
    this.root = doc.createElement('div');
    this.root.className = 'pa-stage';
    this.root.setAttribute('aria-hidden', 'true');
    parent.appendChild(this.root);
    this.load(0, true);
    this.timer = setInterval(() => this.next(), PAINTED_MS);
  }

  get picture(): PaintedPicture | null { return PAINTED[this.current] ?? null; }

  private load(i: number, showNow: boolean): void {
    const p = PAINTED[i];
    if (!p || this.stopped) return;
    const d = this.doc, el = d.createElement('picture');
    el.className = 'pa';
    el.dataset.id = p.id;
    el.style.setProperty('--pos', p.pos);
    el.style.setProperty('--pos-up', p.posUp);
    for (const [media, shape] of [[UP_MEDIA, '-p'], [WIDE_MEDIA, '-w']] as const) {
      const s = d.createElement('source'); s.media = media; s.srcset = paintedUrl(d, p.id, shape); el.append(s);
    }
    const img = d.createElement('img'); img.alt = ''; el.append(img);
    const mine = { i, el, ready: false };
    this.pending = mine;
    img.addEventListener('load', () => { if (this.stopped || this.pending !== mine) return; mine.ready = true; if (showNow || this.current < 0) this.reveal(); });
    img.addEventListener('error', () => {
      if (this.failed.has(i)) return;
      this.failed.add(i); el.remove();
      if (this.pending !== mine) return;
      this.pending = null;
      const n = this.after(i); if (n >= 0 && n !== this.current) this.load(n, showNow);
    });
    this.root.appendChild(el); // transparent, so the browser decodes it before it is needed
    img.src = paintedUrl(d, p.id, '');
  }

  private after(i: number): number {
    for (let k = 1; k <= PAINTED.length; k++) { const n = (i + k) % PAINTED.length; if (!this.failed.has(n)) return n; }
    return -1;
  }

  private reveal(): void {
    const m = this.pending;
    if (!m || !m.ready) return;
    const first = this.current < 0;
    for (const e of [...this.root.children] as HTMLElement[]) {
      if (e === m.el) continue;
      if (e.classList.contains('on')) { e.classList.remove('on'); e.classList.add('out'); } else e.remove();
    }
    m.el.classList.add('on');
    if (first) m.el.classList.add('first'); // no fade from black: the page's own copy (vite.config.ts) is already up
    this.current = m.i;
    this.pending = null;
    this.opts.onShow?.(PAINTED[m.i]!);
    const n = this.after(m.i); if (n >= 0 && n !== m.i) this.load(n, false);
  }

  /** The next picture, if its file has arrived; otherwise the one on screen stays a while longer. */
  next(): void { if (this.pending?.ready) this.reveal(); }

  release(): void {
    this.stopped = true;
    this.pending = null;
    clearInterval(this.timer);
    for (const im of this.root.querySelectorAll('img')) im.removeAttribute('src');
    this.root.remove();
  }
}
