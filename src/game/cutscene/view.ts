/** What a scene puts on the screen: two bars, the caption, a quiet "Skip", a short fade from black. It also listens for the skip. */
import './cutscene.css';

export interface SceneView {
  begin(onSkip: () => void): void;
  caption(line: string, who: string): void;
  /** `soft`: the shot already ended on the game's own view, so only the bars leave. Otherwise a short fade covers the cut. */
  end(soft: boolean): void;
  /** CUTDROP: 0 clear to 1 black, set every step by a scene that fades (the short fades of begin and end are the view's own) */
  fade?(black: number): void;
}

const SKIP_KEYS = new Set(['Space', 'Enter', 'NumpadEnter', 'Escape']);

export class CutsceneView implements SceneView {
  private readonly root: HTMLElement;
  private readonly text: HTMLElement;
  private readonly name: HTMLElement;
  private readonly hint: HTMLElement;
  private onSkip: (() => void) | null = null;
  private timer: ReturnType<typeof setTimeout> | undefined;
  private locked = false;
  private readonly black: HTMLElement;
  private faded = 0;

  constructor(parent: HTMLElement, private readonly mode: () => string = () => 'keyboard') {
    const el = (cls: string, to: HTMLElement): HTMLElement => { const d = document.createElement('div'); d.className = cls; to.appendChild(d); return d; };
    this.root = el('cs-root', parent);
    this.root.hidden = true;
    el('cs-bar cs-top', this.root);
    const low = el('cs-bar cs-low', this.root);
    const cap = el('cs-cap', this.root);
    cap.setAttribute('role', 'status');
    this.name = el('cs-who', cap); this.text = el('cs-line', cap);
    this.hint = el('cs-hint', low);
    el('cs-black', this.root);
    this.black = el('cs-fade', this.root);
    this.root.addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch' || e.pointerType === 'pen') this.onSkip?.(); });
    // Not swallowed: the game's input sees the key too, with its gate closed, and so knows to ignore it until it is let go. Except Esc,
    // which would open the pause menu if a panel listener came after this one.
    window.addEventListener('keydown', (e) => { if (this.onSkip && !e.repeat && SKIP_KEYS.has(e.code)) { e.preventDefault(); if (e.code === 'Escape') e.stopImmediatePropagation(); this.onSkip(); } }, true);
    // Esc while the pointer is captured never reaches the page as a key: the browser lets the pointer go instead
    // (a tick later, so the panel listener for the same event still finds the scene running and does not pause)
    document.addEventListener('pointerlockchange', () => { const on = !!document.pointerLockElement; if (this.locked && !on) setTimeout(() => this.onSkip?.(), 0); this.locked = on; });
  }

  begin(onSkip: () => void): void {
    clearTimeout(this.timer);
    this.onSkip = onSkip;
    const m = this.mode();
    this.hint.textContent = m === 'touch' ? 'Tap to skip' : m === 'gamepad' ? 'A  Skip' : 'Space  Skip';
    this.root.hidden = false;
    this.root.className = 'cs-root cs-dark';
    document.body.classList.add('cutscene-up');
    void this.root.offsetWidth; // the black is drawn first, then it lifts
    this.root.className = 'cs-root cs-on';
  }

  caption(line: string, who: string): void {
    this.text.textContent = line; this.name.textContent = who; this.name.hidden = !who;
  }

  fade(black: number): void {
    const v = Math.round(Math.max(0, Math.min(1, black)) * 100) / 100;
    if (v !== this.faded) { this.faded = v; this.black.style.opacity = String(v); }
  }

  end(soft: boolean): void {
    this.fade(0);
    this.onSkip = null;
    this.caption('', '');
    document.body.classList.remove('cutscene-up');
    this.root.className = soft ? 'cs-root' : 'cs-root cs-dark';
    void this.root.offsetWidth;
    this.root.className = 'cs-root';
    clearTimeout(this.timer);
    this.timer = setTimeout(() => { this.root.hidden = true; }, 450);
  }
}
