/**
 * WBSY Talk as a station: shows and commercials in rotation (Scheduler.TalkSchedule), spoken by the cast through the
 * VoiceHub player (HD voices when on, SpeechSynthesis otherwise). Same surface as the old TalkPlayer so the radio
 * director can use either. State lives in the schedule, so tuning away and back resumes at the line that was on.
 */
import { castMember } from './cast';
import { keepRecorded, TalkSchedule } from './Scheduler';
import { HOSTED } from './bakedHosts';
import { decorate, SHOW_MUSIC_ON } from './themes/catalogue';
import type { PlayHandle } from './SpeechPlayer';
import type { VoiceHub } from './VoiceHub';
import type { VoiceContext } from './types';
import type { TalkProgress } from '../talk/TalkPlayer';

export const TALK_NAME = 'WBSY Talk';
export const TALK_NAME_UNAVAILABLE = 'WBSY Talk (voice unavailable on this device)';

/** What RadioDirector needs from a talk station. */
export interface TalkLike {
  readonly isActive: boolean;
  readonly stationName: string;
  readonly caption: string;
  readonly progress: TalkProgress;
  setActive(on: boolean): void;
  setPaused(p: boolean): void;
  update(dt: number): void;
  dispose(): void;
}

const BED_DUCKED = 0.25;
const BED_OPEN = 0.7;

export interface TalkStationEnv {
  hub: VoiceHub;
  context: () => Partial<VoiceContext>;
  setBed: (level: number) => void;
  random?: () => number;
  /** TALK3: the first tune-in lands part-way into a show (default true). */
  midStart?: boolean;
  /**
   * RADIOLAB: play recorded lines only, never the browser's speech voice. Unrecorded lines are skipped and a show with
   * too few recordings is not scheduled (Scheduler.keepRecorded). Default false. The /radio page turns it on.
   */
  recordedOnly?: boolean;
}

export class TalkStation implements TalkLike {
  readonly schedule: TalkSchedule;
  private active = false;
  private handle: PlayHandle | null = null;
  private who = '';
  /** BOOMBOX: the line being spoken and the real person it parodies, for the radio page's caption (read-only). */
  private text = '';
  private parody = '';
  private base = 0;
  private lineCount = 0;
  private peeked = false;
  private gen = 0;
  /** RADIOLAB: recordedOnly state. */
  private ready = false;
  private mute = 0;
  /** RADIOLAB: true when recordedOnly is on and nothing recorded could be played. */
  noRecordings = false;

  constructor(private readonly env: TalkStationEnv) { this.schedule = new TalkSchedule(env.random ?? Math.random, undefined, undefined, { midStart: env.midStart ?? true }); }

  get isActive(): boolean { return this.active; }
  get stationName(): string { return this.env.hub.canSpeak ? TALK_NAME : TALK_NAME_UNAVAILABLE; }
  get caption(): string {
    if (!this.active) return '';
    const b = this.schedule.current;
    if (b?.ad) return 'Ad break';
    return this.who || (b ? castMember(b.show.host)?.name ?? '' : '');
  }
  /** BOOMBOX: the line on air now ('' between lines or off air) and the person a parody line sends up. */
  get lineText(): string { return this.active ? this.text : ''; }
  get lineParodyOf(): string { return this.active ? this.parody : ''; }
  get progress(): TalkProgress {
    const b = this.schedule.current;
    const total = b?.lines.length ?? 0;
    return { segment: b?.at ?? 0, total, fraction: this.schedule.fraction, speaker: this.who, kind: b?.show.kind ?? '', elapsed: 0, duration: 0 };
  }

  setActive(on: boolean): void {
    if (on === this.active) return;
    this.active = on;
    if (on) { this.noRecordings = false; this.mute = 0; this.env.setBed(BED_OPEN); this.playCurrent(); }
    else { this.gen++; this.handle?.cancel(); this.handle = null; this.env.hub.player.cancel(); this.env.setBed(0); this.who = ''; this.text = ''; this.parody = ''; }
  }

  setPaused(p: boolean): void { this.env.hub.player.setPaused(p); }

  update(dt: number): void { if (this.active) this.env.hub.player.tick(dt); }

  dispose(): void { this.setActive(false); }

  private playCurrent(): void {
    if (!this.active) return;
    const only = !!this.env.recordedOnly;
    const player = this.env.hub.player;
    if (only && !this.ready) {
      const wait = ++this.gen;
      const done = (ok: boolean): void => {
        if (wait !== this.gen || !this.active) return;
        if (!ok) { this.noRecordings = true; return; }
        this.ready = true;
        this.schedule.keep = (lines) => keepRecorded(lines, (l) => player.isRecorded(l));
        this.playCurrent();
      };
      void player.loadRecorded().then(done, () => done(false));
      return;
    }
    const ctx = this.env.context();
    const block = this.schedule.ensure(ctx);
    const my = ++this.gen;
    this.base = Math.min(block.at, Math.max(0, block.lines.length - 1));
    this.lineCount = 0;
    this.peeked = false;
    // TALKTHEMES: theme or motif, sting, cues and outro ride along with the lines
    const lines = HOSTED && SHOW_MUSIC_ON ? decorate(block.show.id, block.ad, block.lines, this.base) : block.lines.slice(this.base);
    const music = !!lines[0]?.pre?.length;
    if (music) this.env.setBed(0); // the chord bed is in another key: silent until the host speaks
    if (lines.length === 0) { if (only) this.noRecordings = true; else this.next(my); return; }
    this.handle = this.env.hub.player.play(lines, {
      onStart: () => { if (!music) this.env.setBed(BED_DUCKED); },
      onLine: (who, text) => {
        if (my !== this.gen) return;
        if (music) this.env.setBed(BED_DUCKED);
        this.who = who.name;
        this.text = text;
        this.parody = block.lines.find((l) => l.text === text)?.parodyOf ?? '';
        this.schedule.setAt(this.base + this.lineCount);
        this.lineCount++;
        // Pre-render the next block while this one plays out.
        if (!this.peeked && this.lineCount >= Math.ceil(lines.length * 0.6)) {
          this.peeked = true;
          const nxt = this.schedule.peekNext(this.env.context());
          this.env.hub.player.prefetch(HOSTED && SHOW_MUSIC_ON ? decorate(nxt.show.id, nxt.ad, nxt.lines, 0) : nxt.lines);
        }
      },
      // RADIOLAB: three blocks in a row with no sound means the clips cannot be fetched: stop instead of spinning.
      onEnd: () => {
        this.mute = this.lineCount ? 0 : this.mute + 1;
        if (only && this.mute >= 3) { this.noRecordings = true; this.who = ''; this.text = ''; return; }
        this.next(my);
      },
    }, { recordedOnly: only });
  }

  private next(my: number): void {
    if (my !== this.gen || !this.active) return;
    this.env.setBed(BED_OPEN);
    this.who = ''; this.text = ''; this.parody = '';
    this.schedule.advance(this.env.context());
    this.playCurrent();
  }
}
