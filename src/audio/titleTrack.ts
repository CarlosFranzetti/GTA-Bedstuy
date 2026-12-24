/**
 * The recorded title track (THEME, 24 Dec 2026): one mp3 in public/theme/, played as a seamless loop. Hosted and native builds only; the
 * single-file build keeps the synthesised theme (titleTheme.ts). Composition, licences and measures: docs/swarm/tasks/THEME.md.
 *
 * TO SWITCH VERSIONS: `scripts/theme/use.sh a|b|c` copies that version's mp3 into public/theme/ and changes TITLE_TRACK below. 'synth' is the old theme.
 *
 * The file holds MARGIN seconds of the loop's end, the whole loop, then MARGIN seconds of its beginning. An mp3 decoder may add up to about 50 ms of
 * silence in front and browsers differ; because the loop points are exactly one loop apart INSIDE that repeated material, the join is the same music whatever the shift.
 */
export type TitleTrackId = 'a' | 'b' | 'c' | 'synth';
export const TITLE_TRACK: TitleTrackId = 'a';
export const MARGIN = 0.25;
export const TITLE_TRACKS: Record<Exclude<TitleTrackId, 'synth'>, { name: string; bpm: number; bars: number }> = {
  a: { name: 'Stoop Gold', bpm: 112, bars: 40 },
  b: { name: 'Nobody Owns The Block', bpm: 118, bars: 44 },
  c: { name: 'Block By Block', bpm: 108, bars: 40 },
};
export const loopSec = (id: Exclude<TitleTrackId, 'synth'>): number => (TITLE_TRACKS[id].bars * 240) / TITLE_TRACKS[id].bpm;

export function titleTrackUrl(id: TitleTrackId = TITLE_TRACK): string {
  let base = './';
  try { base = import.meta.env?.BASE_URL ?? './'; } catch { /* default */ }
  return `${base.endsWith('/') ? base : base + '/'}theme/title-${id}.mp3`;
}

/** A decoded minute and a half of stereo is about 30 MB; a phone gets it at 24 kHz (about 17 MB), which its speaker cannot tell apart. */
export function decodeRate(): number {
  try { return globalThis.matchMedia?.('(pointer: coarse)').matches ? 24000 : 44100; } catch { return 44100; }
}
/** Decoding needs no user gesture on an offline context, so the track is ready before the first key press. */
export async function decodeTrack(bytes: ArrayBuffer): Promise<AudioBuffer> {
  try { return await new OfflineAudioContext(2, 1, decodeRate()).decodeAudioData(bytes.slice(0)); } catch { return new OfflineAudioContext(2, 1, 44100).decodeAudioData(bytes.slice(0)); }
}

export interface TrackLoader {
  /** The decoded track, or null when it cannot be had (offline, missing file, no Web Audio). Never rejects. */
  take(): Promise<AudioBuffer | null>;
}
/**
 * Fetches and decodes at once. The first take() hands over that buffer and forgets it (nothing keeps 30 MB alive during play); a later take()
 * (the credits) decodes again from the small compressed copy, or tries the network again after a failure.
 */
export function createTrackLoader(url = titleTrackUrl(), get: (u: string) => Promise<ArrayBuffer> = fetchBytes, decode: (b: ArrayBuffer) => Promise<AudioBuffer> = decodeTrack): TrackLoader {
  let bytes: ArrayBuffer | null = null;
  const run = async (): Promise<AudioBuffer | null> => { try { bytes ??= await get(url); return await decode(bytes); } catch { return null; } };
  let ready: Promise<AudioBuffer | null> | null = run();
  return { take() { const r = ready ?? run(); ready = null; return r; } };
}
async function fetchBytes(url: string): Promise<ArrayBuffer> {
  const r = await fetch(url, { priority: 'low' } as RequestInit);
  if (!r.ok || /text\/html/.test(r.headers.get('content-type') ?? '')) throw new Error(`title track ${r.status}`);
  return r.arrayBuffer();
}

/** Same shape as the synthesised theme (TitleThemeApi in render/TitleMusic.ts), so the wrapper does not care which one it holds. */
export function createTrackPlayer(ctx: BaseAudioContext, dest: AudioNode, buffer: AudioBuffer, volume = 1, loop = TITLE_TRACK === 'synth' ? 0 : loopSec(TITLE_TRACK)): { start(): void; stop(fadeSec?: number): void; setVolume(v: number): void; readonly playing: boolean } {
  const gain = ctx.createGain(); gain.gain.value = volume; gain.connect(dest);
  let src: AudioBufferSourceNode | null = null;
  return {
    get playing() { return !!src; },
    start() {
      if (src) return;
      src = ctx.createBufferSource(); src.buffer = buffer; src.loop = true; src.loopStart = MARGIN; src.loopEnd = MARGIN + loop;
      src.connect(gain); src.start(0, MARGIN);
    },
    stop(fadeSec = 2.5) {
      const s = src; src = null; if (!s) return;
      const t = ctx.currentTime; gain.gain.cancelScheduledValues(t); gain.gain.setValueAtTime(gain.gain.value, t); gain.gain.linearRampToValueAtTime(0, t + Math.max(0.01, fadeSec));
      s.onended = () => { s.disconnect(); s.buffer = null; gain.disconnect(); };
      s.stop(t + Math.max(0.01, fadeSec) + 0.05);
    },
    setVolume(v) { gain.gain.setTargetAtTime(v, ctx.currentTime, 0.05); },
  };
}
