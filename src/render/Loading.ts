/**
 * Boot loading screen. Hosted and native builds: painted story pictures (src/ui/painted.ts), full bleed, one story line a picture and
 * a thin progress line. The single-file build has no picture files: graffiti panels drawn in code (src/ui/loadart), or the graded dark
 * backdrop where there is no 2D canvas; the logo lockup, tips, a load bar with a human stage label and a percentage that never moves
 * back and never reads 100 % until loading is done; the fan-tribute disclaimer. Safe to use before the game exists.
 * Hooks (constructor options): onShow when it appears, onFirstGesture on the first click/tap/key while it is up (the
 * moment browsers allow audio, so the loading tune can start), onHide when it starts to fade.
 */
import './loading.css';
import { LoadArt, sprayBarImage } from '@/ui/loadart';
import { PaintedStage, PAINTED_ON, type PaintedPicture } from '@/ui/painted';

export type StepState = 'pending' | 'active' | 'done' | 'skipped';

export interface LoadingStep { id: string; label: string; /** share of the bar; heavy stages weigh more */ weight?: number }

/** Boot stages in main.ts order, with human labels. */
export const BOOT_STEPS: readonly LoadingStep[] = [
  { id: 'materials', label: 'Streets', weight: 1 },
  { id: 'textures', label: 'Signs & paint', weight: 2 },
  { id: 'world', label: 'Buildings', weight: 4 },
  { id: 'lights', label: 'Lights', weight: 1 },
  { id: 'entities', label: 'People & cars', weight: 3 },
  { id: 'shaders', label: 'Radio & polish', weight: 2 },
];

/** Fraction complete (0..1) given step states and optional weights; the active step counts as half done. */
export function loadingProgress(states: readonly StepState[], weights?: readonly number[]): number {
  if (states.length === 0) return 1;
  let s = 0, t = 0;
  states.forEach((st, i) => { const w = weights?.[i] ?? 1; t += w; s += w * (st === 'done' || st === 'skipped' ? 1 : st === 'active' ? 0.5 : 0); });
  return t > 0 ? s / t : 1;
}

/** Resolves with `p`'s value, or `fallback` after `ms` (never rejects). */
export function withTimeout<T>(p: Promise<T>, ms: number, fallback: T): Promise<T> {
  return new Promise<T>((resolve) => {
    const t = setTimeout(() => resolve(fallback), ms);
    p.then((v) => { clearTimeout(t); resolve(v); }, () => { clearTimeout(t); resolve(fallback); });
  });
}

/** Lets the browser paint (rAF then a macrotask), so the overlay updates between long synchronous build steps. */
export function nextPaint(): Promise<void> {
  return new Promise((resolve) => {
    const done = () => setTimeout(resolve, 0);
    if (typeof requestAnimationFrame === 'function' && (typeof document === 'undefined' || !document.hidden)) requestAnimationFrame(done);
    else done();
  });
}

/** Milliseconds each drawn panel stays up (the crossfade is inside this), and each tip. */
export const PANEL_MS = 8000;
export const TIP_MS = 6500;

export const LOADING_TIPS: readonly string[] = [
  'Press F to get in or out of a car. Space is the handbrake, G the horn.',
  'Full stop and comma tune the radio up and down the dial, or roll the mouse wheel in a car.',
  'The up arrow opens your phone. M opens the map: drop a pin and the arrow follows it.',
  'Every block has a story. Walk up to a gold marker to hear it.',
  'Cabs, bikes and delivery vans all share Throop Ave: look both ways.',
  'The dusk light on the brownstones is best around 6 pm.',
  'Pull the right stick or drag the screen to look around on a controller or phone.',
  'Pick up cash on small jobs, then spend it at the record shop.',
];

export interface LoadingHooks {
  /** Fires once, when the screen is built and visible. */
  onShow?: () => void;
  /** Fires once, on the first pointer, touch or key press while the screen is up: audio may start now. */
  onFirstGesture?: () => void;
  /** Fires once, when the screen starts to fade out. */
  onHide?: () => void;
  /** Painted story pictures instead of the drawn panels. Default: on in the hosted and native builds, which ship the files. */
  painted?: boolean;
}

export class LoadingScreen {
  readonly root: HTMLElement;
  private readonly bar: HTMLElement;
  private readonly note: HTMLElement;
  private readonly stageEl: HTMLElement;
  private readonly pctEl: HTMLElement;
  private readonly tipEl: HTMLElement;
  private readonly chip: HTMLButtonElement;
  /** Two stacked pictures; the one in front fades out while the other fades in. */
  private readonly layers: [HTMLImageElement, HTMLImageElement];
  private front: 0 | 1 = 0;
  private current = -1;
  private readonly labels = new Map<string, string>();
  private readonly weights = new Map<string, number>();
  private readonly states = new Map<string, StepState>();
  private shown = 0;
  /** Graffiti panels drawn in code (src/ui/loadart); null when there is no 2D canvas, then the dark backdrop shows. */
  private art: LoadArt | null = null;
  private artAt = 0;
  /** Painted pictures (hosted and native builds); null where their files do not ship. */
  private painted: PaintedStage | null = null;
  private readonly marks: HTMLElement[] = [];
  private swaps = 0;
  private tip = 0;
  private timers: Array<ReturnType<typeof setTimeout> | ReturnType<typeof setInterval>> = [];
  private gestured = false;
  private hidden = false;
  private readonly onGesture = (): void => this.gesture();
  private static readonly GESTURES = ['pointerdown', 'keydown', 'touchstart'] as const;

  constructor(parent: HTMLElement, steps: readonly LoadingStep[] = BOOT_STEPS, private readonly doc: Document = document, private readonly hooks: LoadingHooks = {}) {
    const d = this.doc;
    const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls: string, parentEl?: HTMLElement): HTMLElementTagNameMap[K] => {
      const n = d.createElement(tag);
      n.className = cls;
      parentEl?.appendChild(n);
      return n;
    };
    const root = el('div', '');
    this.root = root;
    root.id = 'loading';
    root.setAttribute('role', 'progressbar');
    root.setAttribute('aria-label', 'Loading');
    root.setAttribute('aria-valuemin', '0');
    root.setAttribute('aria-valuemax', '100');

    const stage = el('div', 'ld-stage', root);
    stage.setAttribute('aria-hidden', 'true');
    const mk = (): HTMLImageElement => { const im = el('img', 'ld-shot', stage); im.alt = ''; im.decoding = 'async'; return im; };
    this.layers = [mk(), mk()];
    el('div', 'ld-shade', root);

    const logo = el('div', 'ld-logo', root);
    const gta = el('span', 'ld-logo-a', logo); gta.textContent = 'GTA';
    const bs = el('span', 'ld-logo-b', logo); bs.textContent = 'BED-STUY';
    el('span', 'ld-logo-rule', logo);
    const tag = el('span', 'ld-logo-c', logo); tag.textContent = 'a fan tribute';

    const bottom = el('div', 'ld-bottom', root);
    this.tipEl = el('div', 'ld-tip', bottom);
    const row = el('div', 'ld-row', bottom);
    this.stageEl = el('span', 'ld-stage-label', row);
    this.note = el('span', 'ld-note', row);
    this.pctEl = el('span', 'ld-pct', row);
    this.chip = el('button', 'ld-sound', row);
    this.chip.type = 'button';
    this.chip.textContent = (() => { try { return typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches ? 'Tap for sound' : 'Click for sound'; } catch { return 'Click for sound'; } })();
    const marks = el('div', 'ld-marks', bottom);
    marks.setAttribute('aria-hidden', 'true');
    for (let k = 0; k < steps.length; k++) this.marks.push(el('span', 'ld-mark', marks));
    const track = el('div', 'ld-track', bottom);
    this.bar = el('div', 'ld-fill', track);
    const disc = el('p', 'ld-disclaimer', bottom);
    disc.textContent = 'GTA Bed-Stuy is a non-commercial fan tribute to the Brooklyn neighbourhood. Not affiliated with or endorsed by Rockstar Games or Take-Two Interactive. Made with our own work and openly licensed work, named in the Credits.';

    for (const s of steps) { this.labels.set(s.id, s.label); this.weights.set(s.id, s.weight ?? 1); this.states.set(s.id, 'pending'); }
    parent.appendChild(root);
    this.tipEl.textContent = LOADING_TIPS[0] ?? '';
    this.refresh();
    if (this.hooks.painted ?? PAINTED_ON) this.startPainted();
    else this.startArt();

    // rotation: the next drawn panel crossfades in every PANEL_MS (the painted pictures have their own clock)
    this.timers.push(setInterval(() => this.swap(), PANEL_MS));
    this.timers.push(setInterval(() => this.nextTip(), TIP_MS));
    for (const ev of LoadingScreen.GESTURES) d.addEventListener(ev, this.onGesture, true);
    this.chip.addEventListener('click', this.onGesture);
    this.hooks.onShow?.();
  }

  /** Mark a step as the one in progress. */
  begin(id: string): void { this.set(id, 'active'); }
  done(id: string): void { this.set(id, 'done'); }
  skip(id: string, why = ''): void { this.set(id, 'skipped'); if (why) this.warn(why); }
  /** Show a non-fatal warning line (e.g. texture timeout). */
  warn(text: string): void { this.note.textContent = text; }
  /** Raw fraction complete (0..1). */
  get progress(): number { const ids = [...this.states.keys()]; return loadingProgress(ids.map((i) => this.states.get(i)!), ids.map((i) => this.weights.get(i) ?? 1)); }
  /** Whole percent on the bar: monotonic, and 100 only once every stage is done or skipped. */
  get percent(): number { return this.shown; }
  stateOf(id: string): StepState | undefined { return this.states.get(id); }
  /** Index of the drawn panel on screen, or -1 while there is none. */
  get shotIndex(): number { return this.current; }
  get stageLabel(): string { return this.stageEl.textContent ?? ''; }
  get tipText(): string { return this.tipEl.textContent ?? ''; }
  /** True once a user gesture was seen (the "Click for sound" chip is gone). */
  get soundUnlocked(): boolean { return this.gestured; }

  private set(id: string, st: StepState): void {
    if (!this.states.has(id)) return;
    this.states.set(id, st);
    this.refresh();
  }

  private refresh(): void {
    const all = [...this.states.entries()];
    const complete = all.every(([, st]) => st === 'done' || st === 'skipped');
    const raw = Math.round(this.progress * 100);
    this.shown = Math.max(this.shown, complete ? 100 : Math.min(99, raw));
    this.bar.style.width = `${this.shown}%`;
    this.pctEl.textContent = `${this.shown}%`;
    this.root.setAttribute('aria-valuenow', String(this.shown));
    const active = all.find(([, st]) => st === 'active') ?? all.find(([, st]) => st === 'pending');
    all.forEach(([, st], k) => { const m = this.marks[k]; if (m) m.className = `ld-mark ${st === 'skipped' ? 'done' : st}`; });
    this.stageEl.textContent = all.length === 0 ? '' : active ? this.labels.get(active[0]) ?? '' : 'Ready';
  }

  /** Painted pictures: the first one is preloaded by the page itself (vite.config.ts), so it is up as soon as the script runs. */
  private startPainted(): void {
    this.root.classList.add('ld-painted');
    const stage = this.layers[0].parentElement ?? this.root;
    this.painted = new PaintedStage(this.doc, stage, { onShow: (p) => this.onPicture(p) });
  }

  /** Each picture brings its own lead (small, above) and line (large). */
  private onPicture(p: PaintedPicture): void {
    this.doc.getElementById('ld-boot')?.remove(); // the page's own copy of the first picture, shown while the script loaded
    this.tipEl.textContent = p.line;
    this.tipEl.dataset.lead = p.lead;
    this.tipEl.classList.add('ld-story');
    this.root.dataset.picture = p.id;
  }

  /** Graffiti panels: each is drawn once, shown as an image, and its canvas freed at once (src/ui/loadart). Without a canvas the dark backdrop stays. */
  private startArt(): void {
    const win = this.doc.defaultView;
    if (!win) return;
    let phone = win.innerWidth <= 820;
    try { phone = phone || (typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches); } catch { /* keep */ }
    const art = LoadArt.create(this.doc, ((Date.now() ^ ((Math.random() * 2147483647) | 0)) >>> 0), phone);
    if (!art) return;
    this.art = art;
    this.root.classList.add('ld-spray');
    const bar = sprayBarImage(this.doc, 7);
    if (bar) this.root.style.setProperty('--ld-bar', `url(${bar})`);
    void art.next().then((u) => { if (u && !this.hidden && this.current < 0) this.showUrl(u); });
  }

  /** Shows a panel image on the front layer (crossfade and a gentle push-in). */
  private showUrl(url: string): void {
    const next = (this.current < 0 ? this.front : 1 - this.front) as 0 | 1;
    const img = this.layers[next], old = this.layers[this.front];
    img.src = url;
    img.classList.remove('on'); void img.offsetWidth; img.classList.add('on');
    if (old !== img) old.classList.remove('on');
    this.front = next;
    this.artAt = this.art ? Math.max(0, this.art.urlList.indexOf(url)) : 0;
    this.current = this.artAt;
  }

  private swapArt(): void {
    const art = this.art;
    if (!art || this.hidden) return;
    if (art.rendered < art.total) { void art.next().then((u) => { if (u && !this.hidden) this.showUrl(u); }); return; }
    const list = art.urlList;
    if (list.length > 1) this.showUrl(list[(this.artAt + 1) % list.length]!);
  }

  private swap(): void {
    if (this.art) this.swapArt();
  }

  private nextTip(): void {
    if (this.painted?.picture) return; // the pictures tell the opening of the story: no tips in between
    this.tip = (this.tip + 1) % LOADING_TIPS.length;
    this.tipEl.textContent = LOADING_TIPS[this.tip] ?? '';
  }

  private gesture(): void {
    if (this.gestured || this.hidden) return;
    this.gestured = true;
    this.chip.hidden = true;
    for (const ev of LoadingScreen.GESTURES) this.doc.removeEventListener(ev, this.onGesture, true);
    this.hooks.onFirstGesture?.();
  }

  private stop(): void {
    this.hidden = true;
    for (const t of this.timers) { clearTimeout(t as ReturnType<typeof setTimeout>); clearInterval(t as ReturnType<typeof setInterval>); }
    this.timers = [];
    for (const ev of LoadingScreen.GESTURES) this.doc.removeEventListener(ev, this.onGesture, true);
  }

  /** Fade out and remove. Resolves once removed. */
  hide(fadeMs = 500): Promise<void> {
    return new Promise((resolve) => {
      if (this.hidden) { resolve(); return; }
      this.stop();
      this.root.style.pointerEvents = 'none';
      this.root.classList.add('fading');
      this.hooks.onHide?.();
      setTimeout(() => {
        this.root.remove();
        for (const l of this.layers) l.removeAttribute('src');
        this.doc.getElementById('ld-boot')?.remove();
        this.painted?.release(); this.painted = null;
        this.art?.release(); this.art = null; // panel images and their memory go back once the screen is gone
        resolve();
      }, fadeMs);
    });
  }
}
