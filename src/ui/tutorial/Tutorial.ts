/**
 * The mini tutorial (lane TUTORIAL, 22 Nov 2026), as the game sees it. main.ts builds one `Tutorial` and calls `update(dt)` once a frame;
 * `replay()` and `cancel()` are for the pause menu and for a loaded save; the police grace period is the tutorial's to manage.
 *
 *  - Starts once, on a new game with no save, the moment the title is gone. Never when a save was loaded. Never again on this device
 *    unless the player asks ("Replay tutorial", Settings, Game).
 *  - A chain of small prompts on a card that never takes the pointer. Each step is done by doing the thing. `Backspace` (pad: d-pad
 *    down, phone: the button) skips all of it; `Enter` moves past one step once the card offers it.
 *  - Afterwards: one-time hints (hints.ts) teach the rest when its moment comes, one at a time with a gap between, remembered
 *    with the settings, off with "Hints: Off".
 */
import type { EventBus } from '@/core/Events';
import { TouchPrefs } from '../TouchControls';
import { TutorialCard } from './card';
import { fillContext, newContext, type TutorialHost } from './context';
import { TutorialEngine, type Outcome } from './engine';
import { HINTS, HINT_GAP_S, type HintDef, type HintMemory } from './hints';
import { STEPS } from './steps';
import { TutorialStore } from './store';
import type { CardView, StepDef, TutorialCtx } from './types';

/**
 * Seconds of police grace: while the tutorial runs it is topped up to this; after it ends a short while is left. Never less than
 * what remains of the new game's `GRACE_NEW_GAME`, however fast the short walk-through goes by.
 */
export const GRACE_RUNNING = 40;
export const GRACE_AFTER_DONE = 60;
export const GRACE_AFTER_SKIP = 20;
/** The grace a new game has always had when there is no tutorial to run (main.ts used to set it). */
export const GRACE_NEW_GAME = 120;
export const HINT_SECONDS = 7;
/** An event that raised a hint is forgotten if the hint could not show within this much play. */
export const EVENT_WAIT_S = 30;
/** Steps that need a car: what a player who was never near one gets the first time they get into one. */
export const CAR_CHAIN: readonly string[] = ['car', 'drive'];
/** The cars, pickups and hands are looked at this often for the hints (every frame while the walk-through runs). */
const SCAN_EVERY_S = 0.25;

export interface TutorialOptions {
  host: TutorialHost;
  /** Where the card goes (main.ts's overlay). */
  root: HTMLElement;
  police: { setGrace(seconds: number): void };
  events: EventBus;
  /** A save was loaded at boot: no tutorial, no hints. */
  loadedSave: boolean;
  /** The title screen is up. */
  splashUp(): boolean;
  store?: TutorialStore;
  steps?: readonly StepDef[];
  hints?: readonly HintDef[];
  /** Hints on a loaded save too (default false: "none of it shown when a save is loaded"). */
  hintsWithSave?: boolean;
  /** True on the frame the pad's d-pad down goes down. Default: reads `navigator.getGamepads()`. */
  padSkipEdge?: () => boolean;
  /** A key listener target (tests pass a fake window). */
  keyTarget?: Pick<Window, 'addEventListener' | 'removeEventListener'>;
}

export class Tutorial {
  readonly engine: TutorialEngine;
  readonly store: TutorialStore;
  readonly card: TutorialCard;
  readonly ctx: TutorialCtx = newContext();
  /** Every outcome, for tests and the debug hook. */
  readonly log: string[] = [];

  private readonly o: TutorialOptions;
  private readonly hints: readonly HintDef[];
  private pendingStart: boolean;
  /** A save was loaded, at boot or since (the pause menu's Load): no hints for the rest of the session. */
  private loaded: boolean;
  private graceT = 0;
  private unboundT = 0;
  private padDown = false;
  private disposed = false;
  /** Seconds of play since a new game began: the police grace counts down from there. */
  private age: number;
  /** Events that raised a hint, and for how many seconds of play they have waited. */
  private readonly raised = new Map<string, number>();
  private readonly memory = new Map<string, HintMemory>();
  private shown: { def: HintDef; t: number } | null = null;
  private gapT = HINT_GAP_S;
  private scanT = SCAN_EVERY_S;
  private readonly offs: Array<() => void> = [];
  private lastView: CardView | null = null;

  constructor(opts: TutorialOptions) {
    this.o = opts;
    this.store = opts.store ?? new TutorialStore();
    this.engine = new TutorialEngine(opts.steps ?? STEPS);
    this.hints = opts.hints ?? HINTS;
    this.ctx.presses = (code) => opts.host.input.pressCount(code);
    this.ctx.held = (code) => opts.host.input.isDown(code);
    this.card = new TutorialCard(opts.root, { onSkip: () => this.skip(), onNext: () => this.next() });

    this.loaded = opts.loadedSave;
    this.age = opts.loadedSave ? GRACE_NEW_GAME : 0;
    this.pendingStart = !opts.loadedSave && !this.store.started;
    if (!opts.loadedSave) opts.police.setGrace(GRACE_NEW_GAME); // the first two minutes of a new game, as before; the tutorial tops it up
    if (this.pendingStart) this.markTouchCardSeen(); // the old first-run card on a phone is folded into this one

    this.engine.onStepDone = (id) => this.log.push(`done:${id}`);
    this.engine.onFinish = (outcome, deferred) => this.onFinish(outcome, deferred);

    const kt = opts.keyTarget ?? (typeof window !== 'undefined' ? window : null);
    if (kt) {
      const onKey = (e: Event): void => this.onKey(e as KeyboardEvent);
      kt.addEventListener('keydown', onKey, true);
      this.offs.push(() => kt.removeEventListener('keydown', onKey, true));
    }
    const ev = opts.events;
    for (const type of ['wantedChanged', 'interior:entered', 'shop:bought'] as const) {
      this.offs.push(ev.on(type, (p) => this.onEvent(type, p)));
    }
    this.offs.push(ev.on('enterVehicle', () => this.maybeResumeChapter()));
  }

  /** The tutorial card is on screen now (the card shows an instruction, a tick or the goodbye). */
  get active(): boolean { return this.engine.running; }
  get hintsOn(): boolean { return this.store.hintsOn; }
  setHints(on: boolean): void { this.store.setHints(on); if (!on) { this.raised.clear(); this.drop(); } }
  /** What the card shows right now (tests, screenshots). */
  get view(): CardView | null { return this.lastView; }

  // ---- control -------------------------------------------------------------------------------------------------------

  /** "Replay tutorial": forget that it ran (and the hints) and start now (or when the title goes). Asked for, so hints are on even after a load. */
  replay(): void {
    this.store.resetTutorial();
    this.engine.cancel();
    this.raised.clear(); this.memory.clear(); this.drop(); this.gapT = HINT_GAP_S;
    this.loaded = false;
    this.pendingStart = true;
    this.log.push('replay');
  }

  /** "Skip tutorial". */
  skip(): void { if (this.engine.running) { this.log.push('skip'); this.engine.skipAll(); } }
  /** Move past the step on the card. */
  next(): void { if (this.engine.running) { this.log.push('next'); this.engine.skipStep(); } }

  /** A save was loaded or a new game began under the tutorial: whatever is on the card goes. */
  cancel(): void {
    this.pendingStart = false; this.loaded = true;
    this.engine.cancel();
    this.raised.clear(); this.shown = null;
    this.card.hide();
  }

  /** New game from the pause menu: the old grace period, no tutorial (it runs once; "Replay tutorial" runs it again). */
  newGame(): void { this.age = 0; this.o.police.setGrace(GRACE_NEW_GAME); }

  // ---- the frame -----------------------------------------------------------------------------------------------------

  update(dt: number): void {
    if (this.disposed) return;
    const o = this.o;
    const running = this.engine.running;
    this.scanT += dt;
    const scan = this.scanT >= SCAN_EVERY_S && this.hints.some((h) => h.scans && !this.store.hintSeen(h.id)) && !this.loaded;
    if (scan) this.scanT = 0;
    fillContext(this.ctx, o.host, running || this.pendingStart || this.store.deferred.length > 0 || scan);
    const c = this.ctx;
    if (o.splashUp() || c.mission) c.blocked = true; // the title, or a mission (its dialogue owns the bottom of the screen): the card waits

    if (this.pendingStart && !o.splashUp()) {
      this.pendingStart = false;
      this.store.markStarted();
      this.markTouchCardSeen();
      this.engine.start();
      this.protect(GRACE_RUNNING);
      this.log.push('start');
    }

    if (!c.blocked) this.age += dt;
    this.watchHints(dt, c);

    if (this.engine.running) {
      this.graceT += dt;
      if (this.graceT >= 5) { this.graceT = 0; this.protect(GRACE_RUNNING); }
      if (!c.blocked && c.device === 'gamepad' && this.padEdge()) this.skip();
      if (this.engine.running) this.engine.update(dt, c.indoors ? { ...c, blocked: true } : c);
    }
    if (this.engine.running) {
      const v = this.engine.view(c.indoors ? { ...c, blocked: true } : c);
      this.lastView = v;
      const r = this.card.render(v, { device: c.device, inVehicle: c.inVehicle, bindings: o.host.input.bindings }, { bindingsVersion: o.host.input.bindings.version, raised: c.prompt.trim() !== '' });
      // a step whose key has no binding can never be done: move on after a moment
      if (r.unbound && v.visible && v.kind === 'step' && !v.tick) { this.unboundT += dt; if (this.unboundT >= 2.5) { this.unboundT = 0; this.engine.skipStep(); } } else this.unboundT = 0;
      return;
    }
    this.hintFrame(dt, c);
  }

  // ---- hints ---------------------------------------------------------------------------------------------------------

  private hintsAllowed(): boolean {
    return this.store.hintsOn && (!this.loaded || !!this.o.hintsWithSave) && !this.engine.running && !this.pendingStart;
  }

  private onEvent(type: NonNullable<HintDef['event']>, payload: unknown): void {
    if (this.disposed || !this.hintsAllowed()) return;
    for (const h of this.hints) if (h.event === type && !this.store.hintSeen(h.id) && (!h.match || h.match(payload))) this.raised.set(h.id, 0);
  }

  private memoryOf(h: HintDef): HintMemory {
    let m = this.memory.get(h.id);
    if (!m) { m = {}; this.memory.set(h.id, m); }
    return m;
  }

  /** Every frame of play, walk-through or not: count what the player does, and mark seen what they have already done. */
  private watchHints(dt: number, c: TutorialCtx): void {
    if (this.loaded && !this.o.hintsWithSave) return;
    for (const h of this.hints) {
      if (this.store.hintSeen(h.id) && this.shown?.def !== h) continue;
      const m = this.memoryOf(h);
      if (!c.blocked) h.watch?.(c, m, dt);
      // a panel blocks the game, and opening it is how some of these are done
      if (h.done?.(c, m)) { this.store.markHint(h.id); this.raised.delete(h.id); if (this.shown?.def === h) this.drop(); }
    }
  }

  /** Take the hint off the screen and start the quiet gap. */
  private drop(): void {
    if (!this.shown) return;
    this.shown = null; this.gapT = 0;
    this.card.hide(); this.lastView = null;
  }

  /** An event waits this long (seconds of play) for its turn, then the moment has passed. */
  private ready(h: HintDef, c: TutorialCtx): boolean {
    if (this.store.hintSeen(h.id)) return false;
    if (c.indoors && !h.indoors) return false;
    if (c.stars > 0 && !h.urgent) return false;                   // a chase: only the police line
    if (!h.urgent && this.gapT < HINT_GAP_S) return false;
    return this.raised.has(h.id) || !!h.when?.(c, this.memoryOf(h));
  }

  private hintFrame(dt: number, c: TutorialCtx): void {
    if (!this.hintsAllowed()) { this.drop(); this.lastView = null; return; }
    const live = c.blocked || c.mission ? 0 : dt;
    if (!this.shown) this.gapT += live;
    for (const [id, age] of this.raised) { if (age + live > EVENT_WAIT_S) this.raised.delete(id); else this.raised.set(id, age + live); }
    if (!c.blocked && !c.mission && !this.shown?.def.urgent) {
      const def = this.hints.find((h) => (!this.shown || h.urgent) && this.ready(h, c));
      if (def) { this.shown = { def, t: 0 }; this.raised.delete(def.id); this.store.markHint(def.id); this.log.push(`hint:${def.id}`); }
    }
    const s = this.shown;
    if (!s) { this.lastView = null; return; }
    // out of its place (indoors, or a chase began): it goes
    if ((c.indoors && !s.def.indoors) || (c.stars > 0 && !s.def.urgent)) { this.drop(); return; }
    s.t += live;
    if (s.t >= HINT_SECONDS) { this.drop(); return; }
    const v: CardView = { visible: !c.blocked && !c.mission, kind: 'step', id: `hint:${s.def.id}`, device: c.device, stage: 'hint', text: s.def.text[c.device], why: '', tick: false, dots: [], index: -1 };
    this.lastView = v;
    this.card.render(v, { device: c.device, inVehicle: c.inVehicle, bindings: this.o.host.input.bindings }, { hint: true, bindingsVersion: this.o.host.input.bindings.version, raised: c.prompt.trim() !== '' });
  }

  // ---- ending --------------------------------------------------------------------------------------------------------

  private onFinish(outcome: Outcome, deferred: string[]): void {
    if (outcome === 'done' || outcome === 'skipped') this.store.finish(outcome, outcome === 'done' ? deferred.filter((id) => CAR_CHAIN.includes(id)) : []);
    this.protect(outcome === 'skipped' ? GRACE_AFTER_SKIP : GRACE_AFTER_DONE);
    this.gapT = 0;                                                // a quiet moment before the first hint
    this.card.hide();
    this.lastView = null;
    this.log.push(`finish:${outcome}${deferred.length ? `:${deferred.join(',')}` : ''}`);
  }

  /** The player was never near a car during the tutorial: the first car they get into brings the car steps back, once. */
  private maybeResumeChapter(): void {
    if (this.disposed || this.engine.running || this.pendingStart || this.loaded) return;
    if (this.store.outcome !== 'done') return;
    const ids = this.store.deferred.filter((id) => CAR_CHAIN.includes(id) && id !== 'car');
    if (ids.length === 0) return;
    this.store.setDeferred([]);
    this.drop();
    this.engine.start(ids, false);
    this.protect(GRACE_RUNNING);
    this.log.push('chapter:cars');
  }

  /** At least `seconds` of police grace, and never less than what is left of the new game's. */
  private protect(seconds: number): void { this.o.police.setGrace(Math.max(seconds, GRACE_NEW_GAME - this.age)); }

  // ---- input ---------------------------------------------------------------------------------------------------------

  private onKey(e: KeyboardEvent): void {
    if (this.disposed || !this.engine.running || e.repeat || this.ctx.blocked || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.code === 'Backspace') { e.preventDefault(); this.skip(); }
    else if (e.code === 'Enter' && this.engine.stage === 'offer') { e.preventDefault(); this.next(); }
  }

  private padEdge(): boolean {
    if (this.o.padSkipEdge) return this.o.padSkipEdge();
    let down = false;
    try { for (const p of navigator.getGamepads?.() ?? []) if (p?.buttons?.[13]?.pressed) down = true; } catch { /* no pads */ }
    const edge = down && !this.padDown;
    this.padDown = down;
    return edge;
  }

  private markTouchCardSeen(): void {
    try { localStorage.setItem(TouchPrefs.TUTORIAL_KEY, '1'); } catch { /* storage blocked */ }
  }

  dispose(): void {
    this.disposed = true;
    for (const f of this.offs) f();
    this.card.dispose();
  }
}
