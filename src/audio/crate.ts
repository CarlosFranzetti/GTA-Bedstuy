/**
 * RADIO5 "In the crate": openly licensed tracks shipped with the game, mixed by the game itself on two decks (tempo matched where the
 * two tempos are within 8 percent, then a cross-fade). The radio plays this while a station is still connecting or when there is no
 * network, and fades it out under the stream when that is ready. Licences: docs/CREDITS.md (dc-* RECORDS2, cr-* RADIO5).
 * Hosted and native builds only; nothing is fetched until first needed, one clip at a time plus the next one during a mix.
 * These are the game's own files: nothing from SoundCloud or a live stream is ever recorded, cached or saved.
 */
import type { AudioLike } from './live/LiveStation';

export interface CrateTrack { id: string; artist: string; title: string; licence: string; page: string; bpm: number }
export type CrateDeck = AudioLike & { duration?: number; playbackRate?: number };

const IA = 'https://archive.org/details/';
const FMA = 'https://freemusicarchive.org/music/holiznacc0/';
const KM = 'https://incompetech.com/music/royalty-free/index.html?isrc=';
const T = (id: string, artist: string, title: string, licence: string, page: string, bpm: number): CrateTrack => ({ id, artist, title, licence, page, bpm });
/** dc-*: the same facts as src/game/danceRecords.ts (a test keeps them in step). cr-*: tempo measured from the file. */
export const CRATE_TRACKS: readonly CrateTrack[] = [
  T('dc-anaconda', 'Beat Doctor', 'Anaconda (original mix)', 'CC BY 3.0', `${IA}tou269`, 130),
  T('dc-itchy', 'Beat Doctor', 'Itchy And Scratchy', 'CC BY 3.0', `${IA}tou269`, 123),
  T('dc-aerial', 'Marc Burt & Beat Doctor', 'Aerial Photograph (Marc Burt mix)', 'CC BY-SA 2.5', `${IA}tou220`, 133),
  T('dc-house', 'Pasquale', 'H.O.U.S.E', 'CC BY-SA 2.5', `${IA}tek07`, 125),
  T('dc-sunshine', 'Pasquale', 'Sunshine Come Back', 'CC BY-SA 2.5', `${IA}tek07`, 121),
  T('dc-iliketoknow', 'Pasquale', 'I Like To Know', 'CC BY-SA 2.5', `${IA}tek07`, 125),
  T('dc-caribbean', 'Das Boogie', 'Caribbean Vibes', 'CC BY-SA 2.5', `${IA}tek03`, 125),
  T('dc-cuba', 'Das Boogie', 'Cuba Libre', 'CC BY-SA 2.5', `${IA}tek03`, 123),
  T('dc-lineoffly', 'Battle Breaks', 'Line of Fly', 'CC BY-SA 3.0', `${IA}Bo010-BattleBreaks-LineOfFlight`, 128),
  T('dc-lineofflight', 'Battle Breaks', 'Line of Flight', 'CC BY-SA 3.0', `${IA}Bo010-BattleBreaks-LineOfFlight`, 122),
  T('cr-busted-ac-unit', 'HoliznaCC0', 'Busted AC Unit', 'CC0', `${FMA}city-slacker/busted-ac-unit/`, 95),
  T('cr-bus-stop', 'HoliznaCC0', 'Bus Stop', 'CC0', `${FMA}city-slacker/bus-stop/`, 88.5),
  T('cr-hooptie-with-the-windows-down', 'HoliznaCC0', 'Hooptie With The Windows Down', 'CC0', `${FMA}city-slacker/hooptie-with-the-windows-down/`, 80),
  T('cr-bouncing', 'HoliznaCC0', 'Bouncing', 'CC0', `${FMA}power-pop/bouncing/`, 120),
  T('cr-funky-pop', 'HoliznaCC0', 'Funky Pop', 'CC0', `${FMA}power-pop/funky-pop/`, 121),
  T('cr-funky-chunk', 'Kevin MacLeod', 'Funky Chunk', 'CC BY 4.0', `${KM}USUAN1500054`, 115),
  T('cr-disco-con-tutti', 'Kevin MacLeod', 'Disco con Tutti', 'CC BY 4.0', `${KM}USUAN1200091`, 115),
  T('cr-montego', 'Kevin MacLeod', 'Montego', 'CC BY 4.0', `${KM}USUAN1100808`, 73),
  T('cr-wepa', 'Kevin MacLeod', 'Wepa', 'CC BY 4.0', `${KM}USUAN1700020`, 120),
  T('cr-peppy-pepe', 'Kevin MacLeod', 'Peppy Pepe', 'CC BY 4.0', `${KM}USUAN1100115`, 124),
];

/** Crate in under 2 s, and the same under the stream when it is ready. */
export const CRATE_FADE_S = 2;
/** Length of the cross-fade between two tracks. */
export const CRATE_MIX_S = 6;
/** A tempo is bent at most this much to meet the track that is playing. */
export const CRATE_MAX_BEND = 0.08;

/** Playback rate that brings `next` to the tempo now playing (half and double time count); 1 when that would bend it too far. */
export function matchRate(playingBpm: number, nextBpm: number): number {
  for (const m of [1, 2, 0.5]) {
    const r = (playingBpm * m) / nextBpm;
    if (Math.abs(r - 1) <= CRATE_MAX_BEND) return r;
  }
  return 1;
}

export interface CrateEnv {
  createAudio: () => CrateDeck;
  /** Folder of the clips, with a trailing slash. */
  base: string;
  offline: () => boolean;
  random: () => number;
  tracks: readonly CrateTrack[];
}

function defaultBase(): string {
  let b = './';
  try { b = import.meta.env?.BASE_URL || './'; } catch { /* default */ }
  return `${b.endsWith('/') ? b : `${b}/`}records/`;
}

interface Side { el: CrateDeck; track: CrateTrack | null; rate: number }

export class Crate {
  private readonly env: CrateEnv;
  private sides: Side[] = [];
  private live = 0;
  /** 0..1 through a mix into the other side, or -1. */
  private mix = -1;
  private wanted = false;
  private paused = false;
  private playing = false;
  private gain = 0;
  private volume = 1;
  private duck = 1;
  private errors = 0;
  private bag: CrateTrack[] = [];

  constructor(env: Partial<CrateEnv> = {}) {
    this.env = {
      createAudio: () => new Audio() as unknown as CrateDeck,
      base: defaultBase(),
      offline: () => typeof navigator !== 'undefined' && navigator.onLine === false,
      random: Math.random,
      tracks: CRATE_TRACKS,
      ...env,
    };
  }

  offline(): boolean { return this.env.offline(); }
  /** RADIOMOVE: its own files will not play (offline and never fetched): it cannot be the last resort. */
  get broken(): boolean { return this.errors >= 3; }
  get track(): CrateTrack | null { return this.sides[this.mix >= 0.5 ? 1 - this.live : this.live]?.track ?? null; }
  /** 0..1: how much of the crate is in the radio now. */
  get level(): number { return this.playing ? this.gain : 0; }
  get audible(): boolean { return this.level > 0; }
  get mixing(): boolean { return this.mix >= 0; }
  get line(): string { const t = this.track; return t ? `In the crate: ${t.artist} - ${t.title} (${t.licence})` : ''; }
  get link(): { label: string; url: string } | null { const t = this.track; return t ? { label: this.line, url: t.page } : null; }

  want(on: boolean): void {
    if (on === this.wanted) return;
    this.wanted = on;
    if (on && !this.playing) this.start();
  }

  setVolume(v: number): void { this.volume = Math.max(0, Math.min(1, Number.isFinite(v) ? v : 0)); this.push(); }
  /** The announcer's ducking, as on the stations: the music goes down under the voice and keeps playing. */
  setDuck(level: number): void { this.duck = Math.max(0, Math.min(1, Number.isFinite(level) ? level : 1)); this.push(); }

  setPaused(p: boolean): void {
    if (p === this.paused) return;
    this.paused = p;
    if (p) for (const s of this.sides) s.el.pause();
    else if (this.playing) { this.play(this.live); if (this.mix >= 0) this.play(1 - this.live); }
  }

  /** Moves the fades on; a faded-out crate stops. */
  update(dt: number): void {
    if (!this.playing || this.paused) return;
    const step = dt / CRATE_FADE_S;
    this.gain = this.wanted ? Math.min(1, this.gain + step) : Math.max(0, this.gain - step);
    if (!this.wanted && this.gain <= 0) { this.stop(); return; }
    const out = this.sides[this.live];
    const d = out.el.duration ?? 0;
    if (this.mix < 0 && Number.isFinite(d) && d > CRATE_MIX_S * 2 && out.el.currentTime >= d - CRATE_MIX_S) this.startMix();
    if (this.mix >= 0) {
      this.mix = Math.min(1, this.mix + dt / CRATE_MIX_S);
      if (this.mix >= 1) this.endMix();
    }
    this.push();
  }

  /** Silence at once (radio off, or a station that is not music takes over). */
  stop(): void {
    this.wanted = false;
    this.gain = 0;
    this.mix = -1;
    if (!this.playing) return;
    this.playing = false;
    for (const s of this.sides) s.el.pause();
  }

  dispose(): void {
    this.stop();
    for (const s of this.sides) s.el.removeAttribute?.('src');
    this.sides = [];
  }

  private push(): void {
    for (let i = 0; i < this.sides.length; i++) {
      const x = this.mix < 0 ? (i === this.live ? 1 : 0) : i === this.live ? Math.cos((this.mix * Math.PI) / 2) : Math.sin((this.mix * Math.PI) / 2);
      this.sides[i].el.volume = Math.max(0, Math.min(1, this.volume * this.gain * this.duck * x));
    }
  }

  private side(i: number): Side | null {
    if (this.sides[i]) return this.sides[i];
    let el: CrateDeck;
    try { el = this.env.createAudio(); } catch { this.errors = 3; return null; }
    const s: Side = { el, track: null, rate: 1 };
    el.addEventListener('ended', () => { if (!this.playing || this.sides[this.live] !== s) return; if (this.mix >= 0) this.endMix(); else this.cut(); });
    el.addEventListener('error', () => { if (!this.playing) return; if (++this.errors >= 3) this.stop(); else if (this.sides[this.live] === s) this.cut(); else this.mix = -1; });
    el.addEventListener('playing', () => { this.errors = 0; });
    this.sides[i] = s;
    return s;
  }

  private draw(): CrateTrack {
    if (this.bag.length === 0) this.bag = this.env.tracks.filter((t) => this.env.tracks.length < 2 || !this.sides.some((s) => s.track === t));
    const i = Math.min(this.bag.length - 1, Math.floor(this.env.random() * this.bag.length));
    return this.bag.splice(i, 1)[0];
  }

  private load(s: Side, track: CrateTrack, rate: number): void {
    s.track = track;
    s.rate = rate;
    s.el.src = `${this.env.base}${track.id}.mp3`;
    s.el.playbackRate = rate;
  }

  private start(): void {
    if (this.errors >= 3 || this.env.tracks.length === 0) return;
    const s = this.side(this.live);
    if (!s) return;
    // A short stop and start again (a quick retune) carries on with the same track.
    if (!s.track) this.load(s, this.draw(), 1);
    this.playing = true;
    this.gain = 0.5; // heard at once, full within a second
    this.mix = -1;
    this.push();
    this.play(this.live);
  }

  private startMix(): void {
    const from = this.sides[this.live];
    const to = this.side(1 - this.live);
    if (!to || !from.track) return;
    const next = this.draw();
    this.load(to, next, matchRate(from.track.bpm * from.rate, next.bpm));
    this.mix = 0;
    this.push();
    this.play(1 - this.live);
  }

  private endMix(): void {
    this.sides[this.live].el.pause();
    this.live = 1 - this.live;
    this.mix = -1;
    this.push();
  }

  /** No length known, or the deck failed: straight on to the next track. */
  private cut(): void {
    const s = this.sides[this.live];
    this.load(s, this.draw(), 1);
    this.push();
    this.play(this.live);
  }

  private play(i: number): void {
    const s = this.sides[i];
    if (this.paused || !s) return;
    const refused = (): void => { this.stop(); };
    try { const r = s.el.play(); if (r && typeof r.catch === 'function') r.catch(refused); } catch { refused(); }
  }
}
