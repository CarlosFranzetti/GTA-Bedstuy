/**
 * SLOWDOWN (24 Dec): `?debug=perf`, a small record the owner can copy and send back. He is the only one with a real graphics card.
 *
 * It keeps, per 30 seconds of play: the median and the worst frame time, how many frames were long, and a snapshot of what the
 * renderer holds (draws, triangles, textures, geometries, programs, heap). Plain text, no personal data (the GPU model string is the
 * only thing about the machine), and nothing is sent anywhere: the text is shown on screen with a Copy button.
 * `PerfRecorder` is pure; `mountPerfOverlay` is the only DOM code.
 */

export const PERF_WINDOW_S = 30;
/** windows kept (the newest): 20 x 30 s = the last ten minutes */
export const PERF_WINDOWS_KEPT = 20;
/** a frame longer than this counts as a stop */
export const LONG_FRAME_MS = 50;

export interface PerfSnapshot {
  draws: number; triangles: number; textures: number; geometries: number; programs: number;
  /** JS heap in MB, or -1 where the browser does not say */
  heapMB: number;
  /** anything else worth a column: people, cars, storefront sheets, governor level... */
  extra?: Record<string, number>;
}

export interface PerfWindow extends PerfSnapshot { atS: number; frames: number; medianMs: number; worstMs: number; long: number }

/** What one long frame was made of. `beforeMs`: our own code before drawing; `drawMs`: handing the picture to the browser. */
export interface StopParts { beforeMs: number; drawMs: number; programs: number; geometries: number; textures: number; heapMB: number; extra?: Record<string, number> }
export interface PerfStop { atS: number; ms: number; waitMs: number; beforeMs: number; drawMs: number; changed: string; cause: string }
/** long frames kept, the newest */
export const PERF_STOPS_KEPT = 20;

/** A plain-words guess from where the time went and what changed in that frame. A guess: the browser does not say. */
export function stopCause(ms: number, now: StopParts, was: StopParts | null): string {
  const wait = ms - now.beforeMs - now.drawMs;
  if (was && now.heapMB > 0 && was.heapMB - now.heapMB > 8 && wait < ms * 0.8) return 'memory clean-up';
  if (was && now.programs > was.programs && now.drawMs >= now.beforeMs) return 'new shader';
  if (wait > ms * 0.6) return 'graphics card or browser';
  if (now.beforeMs > now.drawMs) return 'game code';
  return was && (now.geometries > was.geometries || now.textures > was.textures) ? 'drawing, new objects' : 'drawing';
}

export function perfDebugRequested(search: string): boolean {
  try { return new URLSearchParams(search).get('debug') === 'perf'; } catch { return false; }
}

export class PerfRecorder {
  readonly windows: PerfWindow[] = [];
  readonly stops: PerfStop[] = [];
  private was: StopParts | null = null;
  /** shortest typical gap between frames seen in a window (ms): the screen's own beat */
  private beatMs = Infinity;
  private readonly buf = new Float32Array(4096);
  private n = 0;
  private count = 0;
  private sumMs = 0;
  private worst = 0;
  private long = 0;
  private clockS = 0;

  constructor(private readonly snapshot: () => PerfSnapshot, private readonly windowS = PERF_WINDOW_S) {}

  /** call once per drawn frame with the real time since the frame before (ms). Gaps over 2 s (hidden tab) are left out. */
  frame(ms: number, parts?: StopParts): void {
    const was = this.was;
    this.was = parts ?? null;
    if (!(ms > 0) || ms > 2000) return;
    this.clockS += ms / 1000;
    if (parts && ms > LONG_FRAME_MS) this.stop(ms, parts, was);
    if (this.n < this.buf.length) this.buf[this.n++] = ms; // beyond 4096 frames a window the median is of the first 4096
    this.count++;
    this.sumMs += ms;
    if (ms > this.worst) this.worst = ms;
    if (ms > LONG_FRAME_MS) this.long++;
    if (this.sumMs >= this.windowS * 1000) this.close();
  }

  private stop(ms: number, now: StopParts, was: StopParts | null): void {
    const changed: string[] = [];
    const d = (name: string, a: number | undefined, b: number): void => { const k = a === undefined ? 0 : Math.round(b - a); if (k !== 0) changed.push(`${name} ${k > 0 ? '+' : ''}${k}`); };
    if (was) {
      d('shaders', was.programs, now.programs); d('objects', was.geometries, now.geometries); d('textures', was.textures, now.textures);
      if (now.heapMB > 0) d('heapMB', was.heapMB, now.heapMB);
      for (const [k, v] of Object.entries(now.extra ?? {})) d(k, was.extra?.[k], v);
    }
    this.stops.push({ atS: Math.round(this.clockS), ms, waitMs: Math.max(0, ms - now.beforeMs - now.drawMs), beforeMs: now.beforeMs, drawMs: now.drawMs, changed: changed.join(', '), cause: stopCause(ms, now, was) });
    if (this.stops.length > PERF_STOPS_KEPT) this.stops.shift();
  }

  private close(): void {
    const view = this.buf.subarray(0, this.n);
    view.sort();
    this.beatMs = Math.min(this.beatMs, view[Math.floor(this.n * 0.1)] ?? Infinity);
    this.windows.push({ atS: Math.round(this.clockS), frames: this.count, medianMs: view[this.n >> 1] ?? 0, worstMs: this.worst, long: this.long, ...this.snapshot() });
    if (this.windows.length > PERF_WINDOWS_KEPT) this.windows.splice(0, this.windows.length - PERF_WINDOWS_KEPT);
    this.n = 0; this.count = 0; this.sumMs = 0; this.worst = 0; this.long = 0;
  }

  /** the record as plain text. `head` lines come first (tier, pixel ratio, GPU), `tail` last (what the governor did). */
  text(head: readonly string[], tail: readonly string[] = []): string {
    const lines = ['GTA Bed-Stuy performance record', ...head, ''];
    lines.push('time  frames  median  worst  long  draws  tris(k)  tex  geo  prog  heapMB  more');
    const first = this.windows[0];
    for (const w of this.windows) {
      const more = w.extra ? Object.entries(w.extra).map(([k, v]) => `${k} ${Math.round(v * 100) / 100}`).join(' ') : '';
      lines.push([`${w.atS}s`, w.frames, `${w.medianMs.toFixed(1)}ms`, `${w.worstMs.toFixed(0)}ms`, w.long, w.draws, Math.round(w.triangles / 1000), w.textures, w.geometries, w.programs, w.heapMB < 0 ? '?' : Math.round(w.heapMB), more].join('  '));
    }
    if (!first) lines.push(`(the first line appears after ${this.windowS} s of play)`);
    else if (this.windows.length > 1) {
      const last = this.windows[this.windows.length - 1];
      const d = (a: number, b: number): string => (a > 0 ? `${b >= a ? '+' : ''}${Math.round((b / a - 1) * 100)}%` : '?');
      lines.push('', `first to last line: median ${d(first.medianMs, last.medianMs)}, textures ${d(first.textures, last.textures)}, geometries ${d(first.geometries, last.geometries)}, heap ${first.heapMB > 0 ? d(first.heapMB, last.heapMB) : '?'}`);
    }
    if (this.beatMs < Infinity) lines.push(`quickest steady gap between pictures: ${this.beatMs.toFixed(1)} ms`);
    if (this.stops.length) {
      lines.push('', `last ${this.stops.length} stops (over ${LONG_FRAME_MS} ms): time, length = game + drawing + waiting, likely cause, what changed`);
      for (const s of this.stops) lines.push(`${s.atS}s  ${s.ms.toFixed(0)}ms = ${s.beforeMs.toFixed(0)} + ${s.drawMs.toFixed(0)} + ${s.waitMs.toFixed(0)}  ${s.cause}${s.changed ? `  (${s.changed})` : ''}`);
    }
    if (tail.length) lines.push('', ...tail);
    return lines.join('\n');
  }
}

/** The on-screen box: the text, refreshed every second, and a Copy button. Returns a function that removes it. */
export function mountPerfOverlay(getText: () => string): () => void {
  const box = document.createElement('div');
  box.style.cssText = 'position:fixed;left:8px;bottom:8px;z-index:900;max-width:min(96vw,860px);max-height:46vh;overflow:auto;background:rgba(10,10,12,.82);color:#e8e2d2;font:11px/1.35 ui-monospace,Menlo,Consolas,monospace;padding:8px 10px;border-radius:6px;white-space:pre;pointer-events:auto';
  const pre = document.createElement('div');
  const btn = document.createElement('button');
  btn.textContent = 'Copy';
  btn.style.cssText = 'float:right;margin-left:12px;font:inherit;padding:2px 10px;cursor:pointer';
  const copy = (): void => {
    const t = getText();
    const done = (): void => { btn.textContent = 'Copied'; setTimeout(() => { btn.textContent = 'Copy'; }, 1500); };
    const fallback = (): void => {
      const ta = document.createElement('textarea');
      ta.value = t; ta.style.cssText = 'position:fixed;left:-999px;top:0';
      document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); done(); } catch { btn.textContent = 'Select the text'; }
      ta.remove();
    };
    try { if (navigator.clipboard?.writeText) navigator.clipboard.writeText(t).then(done, fallback); else fallback(); } catch { fallback(); }
  };
  btn.addEventListener('click', (e) => { e.stopPropagation(); copy(); });
  box.append(btn, pre);
  document.body.appendChild(box);
  const tick = (): void => { pre.textContent = getText(); };
  tick();
  const id = setInterval(tick, 1000);
  return () => { clearInterval(id); box.remove(); };
}
