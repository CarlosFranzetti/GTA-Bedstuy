/**
 * Title-screen music on its own AudioContext: the recorded track (src/audio/titleTrack.ts) on the hosted and native builds, fetched and decoded while
 * the game loads; the synthesized boom-bap theme (src/audio/titleTheme.ts) in the single-file build and whenever the track cannot be had in time.
 * Usage: start() when the title screen shows (after stopping the loading music), stop(3) a few seconds after the player
 * presses start, start() again under the credits. Restartable: every start() builds a fresh context and theme.
 *
 * Safe when the browser keeps the context locked: start() never throws, the theme simply waits (its clock does not run
 * while suspended) and a one-time pointer/key listener resumes it on the first gesture. The theme is imported lazily.
 */
import { storedMusicGain } from '@/audio/Mixer';
import { makeMusicContext } from '@/audio/ambient/context';

export interface TitleThemeApi { start(): void; stop(fadeSec?: number): void; setVolume(v: number): void; readonly playing: boolean }
export type TitleThemeFactory = (ctx: BaseAudioContext, dest: AudioNode, opts?: { volume?: number; lookAhead?: number }) => TitleThemeApi;

export interface TitleMusicOptions {
  volume?: number;
  /** Override the module loader (tests). */
  load?: () => Promise<{ createTitleTheme?: unknown }>;
  /** The recorded track. Default: the real one on the hosted and native builds, none in the single-file build or when `load` is given. null = none. */
  track?: Promise<{ take(): Promise<AudioBuffer | null>; player(ctx: BaseAudioContext, dest: AudioNode, buf: AudioBuffer, volume: number): TitleThemeApi } | null> | null;
  /** Override the context factory (tests). Return null when Web Audio is unavailable. */
  makeContext?: () => AudioContext | null;
  /** Where the unlock listeners go (tests); defaults to globalThis when it has addEventListener. */
  unlockTarget?: Pick<EventTarget, 'addEventListener' | 'removeEventListener'> | null;
}
export interface TitleMusic {
  /** Safe to call more than once; a no-op while playing or loading. */
  start(): void;
  /** Fade out and free everything. Safe before the module finished loading (the tune then never starts). */
  stop(fadeSec?: number): void;
  readonly playing: boolean;
}

/**
 * Seconds of notes the title theme schedules ahead of the audio clock (AMBIENT, 27 Nov 2026). Its sequencer runs on a main-thread timer
 * and drops a note whose time has passed, so a main-thread stall longer than this makes a hole in the beat. Streaming the world in,
 * shader compiles and a slow first frame stall the thread for one to two seconds; 2.5 s of lookahead rides that out (tests/unit/audio/ambient-stall.test.ts).
 */
export const TITLE_LOOKAHEAD = 2.5;
/** With sound allowed and the track still not decoded, wait this long, then play the synthesised theme instead of silence. */
export const TRACK_GRACE_MS = 1500;
const sleep = (ms: number): Promise<null> => new Promise((r) => { setTimeout(() => r(null), ms); });
/** Resolves null TRACK_GRACE_MS after the context is allowed to run. While it is locked there is nothing to hear, so waiting costs nothing. */
async function graceOver(c: AudioContext): Promise<null> {
  if (c.state === 'suspended' && typeof c.addEventListener === 'function') await new Promise<void>((r) => { c.addEventListener('statechange', () => r(), { once: true }); });
  return sleep(TRACK_GRACE_MS);
}
/** `?theme=old` plays the synthesised theme for comparison. */
async function recordedTrack(): Promise<Awaited<NonNullable<TitleMusicOptions['track']>>> {
  try {
    if (typeof location !== 'undefined' && new URLSearchParams(location.search).get('theme') === 'old') return null;
    const m = await import('@/audio/titleTrack');
    if (m.TITLE_TRACK === ('synth' as string)) return null;
    const l = m.createTrackLoader();
    return { take: () => l.take(), player: (c, d, b, v) => m.createTrackPlayer(c, d, b, v * TRACK_LEVEL) };
  } catch { return null; }
}
/** Sits the recorded track at the synthesised theme's loudness (docs/swarm/tasks/THEME.md, "Level"). */
export const TRACK_LEVEL = 0.85;
const UNLOCK = ['pointerdown', 'keydown', 'touchstart'];
type Hook = Pick<EventTarget, 'addEventListener' | 'removeEventListener'> | null;

export function createTitleMusic(opts: TitleMusicOptions = {}): TitleMusic {
  const load = opts.load ?? (() => import('@/audio/titleTheme'));
  const makeContext = opts.makeContext ?? ((): AudioContext | null => {
    try { const w = globalThis as unknown as { AudioContext?: typeof AudioContext; webkitAudioContext?: typeof AudioContext }; const C = w.AudioContext ?? w.webkitAudioContext; return C ? makeMusicContext(C) : null; } catch { return null; }
  });
  const track = opts.track !== undefined ? opts.track : import.meta.env?.VITE_HOSTED === '1' && !opts.load ? recordedTrack() : null; // starts loading now, not at the first start()
  const volume = opts.volume ?? 0.8; let ctx: AudioContext | null = null, theme: TitleThemeApi | null = null, gen = 0, busy = false, unlock: (() => void) | null = null;
  const target = (): Hook => (opts.unlockTarget !== undefined ? opts.unlockTarget : typeof (globalThis as { addEventListener?: unknown }).addEventListener === 'function' ? (globalThis as unknown as Hook) : null);
  const unhook = (): void => { const t = target(), f = unlock; unlock = null; if (t && f) for (const e of UNLOCK) t.removeEventListener(e, f); };
  const free = (c: AudioContext | null, fade: number): void => { if (c) setTimeout(() => { try { void c.close(); } catch { /* already closed */ } }, Math.max(0, fade) * 1000 + 300); };

  return {
    get playing(): boolean { return !!theme?.playing; },
    start(): void {
      if (busy || theme) return;
      busy = true;
      const my = ++gen;
      void (async () => {
        try {
          const tr = track ? await track : null;
          const synth = async (): Promise<unknown> => (await load()).createTitleTheme;
          let factory = tr ? null : await synth();
          if (!tr && typeof factory !== 'function') return;
          if (my !== gen) return; // stopped while loading
          const c = makeContext();
          if (!c) return;
          ctx = c;
          // A locked context may keep resume() pending until a gesture (Chrome): never wait on it alone, or the gesture hook below is never set.
          try { await Promise.race([c.resume(), sleep(60)]); } catch { /* locked: the gesture hook below resumes it */ }
          if (my !== gen) { if (ctx === c) ctx = null; free(c, 0); return; }
          const t = c.state === 'suspended' ? target() : null;
          if (t) { unlock = () => { void c.resume(); if (c.state !== 'suspended') unhook(); }; for (const e of UNLOCK) t.addEventListener(e, unlock); }
          if (tr) {
            const buf = await Promise.race([tr.take(), graceOver(c)]);
            if (my !== gen) return; // stop() has closed the context
            if (buf) { theme = tr.player(c, c.destination, buf, volume * storedMusicGain()); theme.start(); return; }
            factory = await synth();
            if (my !== gen || typeof factory !== 'function') return;
          }
          theme = (factory as TitleThemeFactory)(c, c.destination, { volume: volume * storedMusicGain(), lookAhead: TITLE_LOOKAHEAD });
          theme.start();
        } catch { if (my === gen) { theme = null; unhook(); free(ctx, 0); ctx = null; } } finally { if (my === gen) busy = false; }
      })();
    },
    stop(fadeSec = 2.5): void {
      gen++; busy = false; // a start() right after this stop must not be swallowed
      unhook();
      try { theme?.stop(fadeSec); } catch { /* ignore */ }
      theme = null;
      free(ctx, fadeSec); ctx = null;
    },
  };
}
