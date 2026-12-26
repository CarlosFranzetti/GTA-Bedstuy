/**
 * TALKTHEMES: plays the music and effects of the talk shows on the voices' own output. Files are fetched and decoded on
 * first use (hosted and native builds only; nothing of this is in the single-file build). A file that is missing is
 * simply silent: no show waits more than a few seconds for one.
 */
import { gate, type Gated } from '../fade';
import { THEME_LEAD, type ThemeId } from './catalogue';

/** Punchline effects and motif cues are at least this far apart. Themes, outros, stings and the script's own tags are not cues. */
export const FX_GAP_S = 18;
/** A theme dips to this under the first words and is gone this long after the host starts. */
export const UNDER = 0.22;
export const TAIL_S = 2.8;

export interface Played { gated: Gated; /** Seconds before the next line may start. */ advance: number }

export class ShowSounds {
  private readonly buffers = new Map<string, AudioBuffer>();
  private readonly loading = new Map<string, Promise<void>>();
  private lastCue = -Infinity;
  private ctx: BaseAudioContext | null = null;

  constructor(private readonly base: string, private readonly fetchImpl?: (url: string) => Promise<Response>) {}

  has(name: string): boolean { return this.buffers.has(file(name)); }

  load(names: readonly string[], ctx: BaseAudioContext): Promise<void> {
    if (this.ctx !== ctx) { this.ctx = ctx; this.buffers.clear(); this.loading.clear(); this.lastCue = -Infinity; }
    return Promise.all(names.map((raw) => {
      const n = file(raw);
      let p = this.loading.get(n);
      if (!p) {
        const get = this.fetchImpl ?? ((u: string) => fetch(u));
        p = get(`${this.base}${n}.mp3`).then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.arrayBuffer(); })
          .then((b) => ctx.decodeAudioData(b)).then((b) => { this.buffers.set(n, b); }).catch(() => { this.loading.delete(n); });
        this.loading.set(n, p);
      }
      return p;
    })).then(() => undefined);
  }

  /** Starts `name` at time `at`; null when it is not loaded or a cue would come too soon after the last one. */
  play(name: string, ctx: AudioContext, dest: AudioNode, at: number): Played | null {
    const n = file(name);
    const buf = this.ctx === ctx ? this.buffers.get(n) : undefined;
    if (!buf) return null;
    const cue = name.startsWith('fx-') || name.endsWith('!');
    if (cue) {
      if (at - this.lastCue < FX_GAP_S) return null;
      this.lastCue = at;
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const level = ctx.createGain();
    level.gain.setValueAtTime(1, at);
    level.connect(dest);
    let advance: number;
    if (n.startsWith('theme-')) {
      advance = THEME_LEAD[n.slice(6) as ThemeId] ?? buf.duration;
      level.gain.setValueAtTime(1, at + advance - 0.3);
      level.gain.linearRampToValueAtTime(UNDER, at + advance + 0.15);
      level.gain.linearRampToValueAtTime(0, at + advance + TAIL_S);
    } else {
      // short sounds play out; a long one runs on a little, lower, under the next line
      advance = Math.min(buf.duration, n.startsWith('outro-') ? buf.duration - 0.25 : 1.7);
      if (buf.duration > advance + 0.3) {
        level.gain.setValueAtTime(1, at + advance);
        level.gain.linearRampToValueAtTime(0.3, at + advance + 0.25);
        level.gain.linearRampToValueAtTime(0, at + Math.min(buf.duration, advance + 2));
      }
    }
    const g = gate(ctx, src, level);
    src.start(at);
    return { gated: { src, gate: g }, advance };
  }
}

/** The file name of a sound ('!' marks a motif used as a cue). */
function file(name: string): string { return name.endsWith('!') ? name.slice(0, -1) : name; }
