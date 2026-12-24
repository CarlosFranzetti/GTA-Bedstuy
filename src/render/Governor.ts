/**
 * SLOWDOWN (24 Dec): a governor that protects the frame time on EVERY tier.
 *
 * Before it, only `PerfMonitor` reacted, once, from medium to low: a Mac that starts on high at pixel ratio 1.75 with the whole post
 * chain had nothing that answered when frames got long (a heavy street, a laptop getting warm, a tab short of memory).
 *
 * How it behaves:
 *  - It looks at whole windows of about a second and takes the MEDIAN frame time, so one long frame (a shader build, a collection)
 *    never moves it.
 *  - Down is quick: one very slow window, or two slow ones in a row, and it steps down (two rungs when very slow).
 *  - The rungs cost no shader rebuild: pixel ratio first, then ambient occlusion and depth of field (passes switched off), then the
 *    sun shadow map drawn every second or third frame, then view distance, crowds and traffic. A tier change is NOT on the ladder.
 *  - Up is slow and careful: only after a long run of good windows, one rung at a time; if the step up has to be taken back within
 *    PROBE_S seconds, the wait before the next try doubles (up to HOLD_MAX_S). With vertical sync there is no way to see spare room
 *    from frame times, so trying is the only test, and backing off is what stops it going up and down for ever.
 *  - Nothing is judged in the first seconds of play or right after a change (buffers are being rebuilt).
 *
 * Pure: no three.js, no DOM. main.ts applies a level (see `GovernorLevel`) and feeds real frame intervals.
 */

export interface GovernorLevel {
  /** multiplier on the renderer's pixel ratio */
  pixelScale: number;
  /** ambient occlusion (and the passes that read its buffers) allowed */
  ao: boolean;
  dof: boolean;
  bloom: boolean;
  /** the sun shadow map is redrawn every n-th frame (1 = every frame) */
  shadowEvery: number;
  /** multiplier on cull ranges (props, parked cars, people, building detail, trees) */
  view: number;
  /** multiplier on the number of people and moving cars */
  crowd: number;
}

export const GOVERNOR_LEVELS: readonly GovernorLevel[] = [
  { pixelScale: 1, ao: true, dof: true, bloom: true, shadowEvery: 1, view: 1, crowd: 1 },
  { pixelScale: 0.85, ao: true, dof: true, bloom: true, shadowEvery: 1, view: 1, crowd: 1 },
  { pixelScale: 0.72, ao: true, dof: true, bloom: true, shadowEvery: 1, view: 1, crowd: 1 },
  { pixelScale: 0.72, ao: false, dof: false, bloom: true, shadowEvery: 1, view: 1, crowd: 1 },
  { pixelScale: 0.62, ao: false, dof: false, bloom: true, shadowEvery: 2, view: 1, crowd: 1 },
  { pixelScale: 0.62, ao: false, dof: false, bloom: true, shadowEvery: 3, view: 0.8, crowd: 0.85 },
  { pixelScale: 0.55, ao: false, dof: false, bloom: false, shadowEvery: 4, view: 0.65, crowd: 0.7 },
];

/** a window is slow when its median frame is longer than this (ms): under about 45 frames a second */
export const SLOW_MS = 22;
/** ...and very slow beyond this: under about 28 */
export const VERY_SLOW_MS = 36;
export const WINDOW_MS = 1000;
/** not judged: the first seconds of play, and the time right after a change */
export const WARMUP_MS = 6000;
export const SETTLE_MS = 1500;
/** seconds of good windows before a step up is tried */
export const HOLD_S = 20;
export const HOLD_MAX_S = 640;
/** a step up that is taken back within this many seconds counts as failed */
export const PROBE_S = 15;
/** a browser or display held at 30 (a power saving mode) gives steady frames in this range whatever is drawn (ms) */
export const LOCK_MIN_MS = 31;
export const LOCK_MAX_MS = 35.5;
/** windows in that range at the bottom rung before it is taken for such a hold: the picture goes back up and 30 becomes the yardstick */
export const LOCK_WINDOWS = 5;
/** frames longer than this are not frames (the tab was hidden, the machine slept): the window starts again */
export const GAP_MS = 1000;

export interface GovernorOptions {
  /** called with the new level whenever it changes */
  apply: (level: GovernorLevel, index: number) => void;
  enabled?: boolean;
  log?: (line: string) => void;
  levels?: readonly GovernorLevel[];
}

export class FrameGovernor {
  private readonly levels: readonly GovernorLevel[];
  private readonly buf = new Float32Array(512);
  private n = 0;
  private sum = 0;
  private ignoreMs = WARMUP_MS;
  private slowRun = 0;
  private goodS = 0;
  private holdS = HOLD_S;
  /** seconds since the last step up (Infinity when the last change was not a step up) */
  private sinceUp = Infinity;
  private clockS = 0;
  private slowMs = SLOW_MS;
  private verySlowMs = VERY_SLOW_MS;
  private on: boolean;
  /** true while every window since full quality sat in the 30 range: nothing the ladder did changed the frame time */
  private lockLike = true;
  private lockRun = 0;
  /** the frame rate was found to be held at 30 from outside */
  heldAt30 = false;
  private capMs = 0;
  index = 0;
  /** median frame time of the last full window (ms) */
  lastMedian = 0;
  /** what it did, newest last, for the `?debug=perf` text (bounded) */
  readonly history: string[] = [];
  downs = 0;
  ups = 0;

  constructor(private readonly o: GovernorOptions) {
    this.levels = o.levels ?? GOVERNOR_LEVELS;
    this.on = o.enabled ?? true;
  }

  get level(): GovernorLevel { return this.levels[this.index]; }
  get enabled(): boolean { return this.on; }

  /** off: back to the full level at once, and stay there */
  setEnabled(on: boolean): void {
    if (on === this.on) return;
    this.on = on;
    if (!on && this.index !== 0) this.change(0, 'governor off');
    this.restartWindow(SETTLE_MS);
  }

  /** a frame cap in Settings moves the yardstick: under a 30 cap a 33 ms frame is on time */
  setFrameCap(fps: number): void {
    this.capMs = fps > 0 ? 1000 / fps : 0;
    this.yardstick();
  }
  private yardstick(): void {
    const base = this.heldAt30 ? Math.max(this.capMs, 1000 / 30) : this.capMs;
    this.slowMs = Math.max(SLOW_MS, base * 1.3);
    this.verySlowMs = Math.max(VERY_SLOW_MS, base * 2.1);
  }

  /** forget the running window (after a tier change, a resize, leaving a menu) */
  restartWindow(ignoreMs = SETTLE_MS): void { this.n = 0; this.sum = 0; this.slowRun = 0; this.ignoreMs = Math.max(this.ignoreMs, ignoreMs); }

  /** call once per drawn frame with the REAL time since the frame before (ms, not clamped) */
  frame(ms: number): void {
    if (!this.on || !(ms > 0)) return;
    if (ms > GAP_MS) { this.restartWindow(SETTLE_MS); return; }
    this.clockS += ms / 1000;
    if (this.ignoreMs > 0) { this.ignoreMs -= ms; return; }
    if (this.n < this.buf.length) this.buf[this.n++] = ms;
    this.sum += ms;
    if (this.sum < WINDOW_MS || this.n < 4) return;
    const view = this.buf.subarray(0, this.n);
    view.sort();
    const median = view[this.n >> 1];
    const windowS = this.sum / 1000;
    this.lastMedian = median;
    this.n = 0; this.sum = 0;
    this.sinceUp += windowS;
    if (median > this.slowMs) {
      if (this.index === 0) this.lockLike = true;
      const inLock = median >= LOCK_MIN_MS && median <= LOCK_MAX_MS;
      if (!inLock) { this.lockLike = false; this.lockRun = 0; }
      if (this.lockLike && !this.heldAt30 && this.index === this.levels.length - 1 && ++this.lockRun >= LOCK_WINDOWS) {
        this.heldAt30 = true;
        this.yardstick();
        this.goodS = 0; this.holdS = HOLD_S; this.sinceUp = Infinity;
        this.change(0, 'the browser holds 30 frames a second: full picture again');
        return;
      }
      this.goodS = 0;
      this.slowRun++;
      const very = median > this.verySlowMs;
      if (very || this.slowRun >= 2) this.down(very ? 2 : 1, median);
      return;
    }
    this.slowRun = 0;
    if (median < LOCK_MIN_MS) {
      this.lockLike = false; this.lockRun = 0;
      if (this.heldAt30 && median < SLOW_MS) { this.heldAt30 = false; this.yardstick(); } // the hold is gone (plugged in again): the old yardstick
    }
    if (this.sinceUp !== Infinity && this.sinceUp >= PROBE_S) { this.sinceUp = Infinity; this.holdS = HOLD_S; } // the last step up held
    this.goodS += windowS;
    if (this.index > 0 && this.goodS >= this.holdS) this.up(median);
  }

  private down(steps: number, median: number): void {
    if (this.index >= this.levels.length - 1) { this.slowRun = 0; return; }
    if (this.sinceUp < PROBE_S) this.holdS = Math.min(HOLD_MAX_S, this.holdS * 2); // the step up did not hold: wait longer next time
    this.sinceUp = Infinity;
    this.downs++;
    this.change(Math.min(this.levels.length - 1, this.index + steps), `median ${median.toFixed(0)} ms`);
  }

  private up(median: number): void {
    this.ups++;
    this.change(this.index - 1, `steady ${Math.round(this.goodS)} s at ${median.toFixed(0)} ms`);
    this.sinceUp = 0;
  }

  private change(to: number, why: string): void {
    const from = this.index;
    this.index = to;
    this.goodS = 0;
    this.restartWindow(SETTLE_MS);
    const line = `${Math.round(this.clockS)}s level ${from}>${to} (${why})`;
    this.history.push(line);
    if (this.history.length > 24) this.history.splice(0, this.history.length - 24);
    this.o.log?.(`[governor] ${line}`);
    this.o.apply(this.levels[to], to);
  }
}
