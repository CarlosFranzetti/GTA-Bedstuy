// VOICEHUMAN: the two shows as the game schedules them today (same stand-in context as radiodeck/sample-entry.ts).
/**
 * TALKTHEMES: one show sample per theme, scheduled by the game's OWN player (SpeechPlayer + ShowSounds + the cue sheet)
 * against a stand-in audio context that only writes down what starts when. build.py mixes the files from that list.
 * So the order, the gaps, the dips and the 18-second rule are the game's; the voices' radio polish is not applied.
 */
import { SpeechPlayer, expand, type ResolvedLine } from '../../../src/audio/voice/SpeechPlayer';
import { keepRecorded, resolveShow } from '../../../src/audio/voice/Scheduler';
import { decorate, SHOW_THEME, soundNames, CUES, EFFECTS, THEMES } from '../../../src/audio/voice/themes/catalogue';
import { ShowSounds } from '../../../src/audio/voice/themes/player';
import { packVoiceFor } from '../../../src/audio/voice/bakedHosts';
import { clipKey } from '../../../src/audio/voice/script';
import { ClipCache } from '../../../src/audio/voice/ClipCache';
import { registerShowCast, CAST_MAP } from '../../../src/audio/voice/cast';
import { TALK_SHOWS } from '../../../src/audio/voice/shows';
import { parseExtraShows, airable } from '../../../src/audio/voice/shows/extra';
import extraRaw from '../../../src/audio/voice/shows/extra-shows.json';
import writersRaw from '../../../src/audio/voice/shows/writers-shows.json';

type Entry = { file: string; off: number; len: number; dur: number };
export interface Event { kind: 'clip' | 'sound'; at: number; rate: number; dur: number; who?: string; text?: string; file?: string; off?: number; len?: number; name?: string; gain: [string, number, number][] }

export async function samples(manifest: Record<string, Entry>, sounds: Record<string, { sec: number }>) {
  const extra = parseExtraShows(extraRaw), writers = parseExtraShows(writersRaw);
  registerShowCast(extra.cast); registerShowCast(writers.cast);
  const onAir = [...TALK_SHOWS, ...extra.shows, ...airable(writers).shows];
  const out: { theme: string; show: string; title: string; events: Event[]; end: number }[] = [];
  for (const theme of ['mercer', 'flip'] as const) {
    const want = theme === 'mercer' ? 'mercer-morning' : 'flip-brownstone';
    // the show of this theme with the most recorded lines that the game would really air
    let best: { id: string; title: string; lines: ResolvedLine[] } | null = null;
    for (const s of onAir.filter((x) => x.id === want)) {
      const all = resolveShow(s, { hour: 9, weather: 'dry', rain: 0, street: 'Throop Avenue', stars: 0 }, () => 0.3);
      const kept = keepRecorded(all, (l) => { const says = expand([l]).filter((i) => i.k === 'say'); return says.length > 0 && says.every((i) => i.k === 'say' && !!manifest[clipKey(i.text, packVoiceFor(i.cast.id, i.cast.voice), i.speed)]); });
      if (kept && (!best || (CUES[s.id] && !CUES[best.id]) || (!!CUES[s.id] === !!CUES[best.id] && kept.length > best.lines.length))) best = { id: s.id, title: s.title, lines: kept };
    }
    if (!best) continue;
    const events: Event[] = [];
    const starts: { buffer: { file?: string; name?: string; entry?: Entry; duration: number }; playbackRate: { value: number }; level?: { gain: [string, number, number][] } }[] = [];
    let now = 0;
    const param = (log: [string, number, number][]) => ({ value: 1, setValueAtTime: (v: number, t: number) => void log.push(['set', v, t]), linearRampToValueAtTime: (v: number, t: number) => void log.push(['ramp', v, t]), cancelScheduledValues: () => undefined });
    const clipQueue: Entry[] = [];
    const ctx = {
      get currentTime() { return now; }, sampleRate: 24000,
      createGain: () => { const log: [string, number, number][] = []; const g = { gain: param(log), log, to: null as unknown, connect(n: unknown) { g.to = n; }, disconnect() { /* */ } }; return g; },
      createBuffer: (_c: number, n: number, sr: number) => ({ duration: n / sr, copyToChannel: () => undefined, clip: true }),
      createBufferSource: () => {
        const s = { buffer: null as any, playbackRate: { value: 1 }, to: null as any, connect(n: unknown) { s.to = n; }, disconnect() { /* */ }, stop() { /* */ },
          start(t: number) {
            if (s.buffer.clip) { const e = clipQueue.shift()!; events.push({ kind: 'clip', at: t, rate: s.playbackRate.value, dur: e.dur, file: e.file, off: e.off, len: e.len, gain: [], who: (e as any).who, text: (e as any).text }); }
            else events.push({ kind: 'sound', at: t, rate: 1, dur: s.buffer.duration, name: s.buffer.name, gain: s.to.to.log });
          } };
        return s;
      },
      decodeAudioData: async (b: ArrayBuffer) => { const name = new TextDecoder().decode(b); return { name, duration: sounds[name].sec }; },
    } as unknown as AudioContext;
    const show = new ShowSounds('', async (u) => ({ ok: true, arrayBuffer: async () => new TextEncoder().encode(u.replace('.mp3', '')).buffer }) as Response);
    const lines = decorate(best.id, false, best.lines, 0);
    await show.load(soundNames(lines), ctx);
    const pack = {
      state: 'ready' as const, has: (k: string) => !!manifest[k], warm: () => undefined, ensureTalk: async () => undefined, talkReady: true,
      get: async (k: string) => { const e = manifest[k]; clipQueue.push(e); return { samples: new Float32Array(Math.round(e.dur * 24000)).fill(0.2), sampleRate: 24000 }; },
    };
    const player = new SpeechPlayer({ ctx: () => ctx, dest: () => ({}) as AudioNode, speech: null, makeUtterance: (text) => ({ text }) as never, engine: () => null,
      cache: new ClipCache(null), volume: () => 1, pack: () => pack as never, sounds: () => show, fxBank: () => ({ input: () => ({}) }) as never });
    player.play(lines, {}, { recordedOnly: true });
    // the player schedules as fast as the clips resolve; wait until nothing new has appeared for a while
    for (let last = -1; events.length !== last;) { last = events.length; await new Promise((r) => setTimeout(r, 150)); }
    player.cancel();
    out.push({ theme, show: best.id, title: best.title, lines: best.lines.map((l) => ({ who: (l as any).who ?? (l as any).cast?.id, text: l.text })), events, end: Math.max(...events.map((e) => e.at + e.dur / e.rate)) });
  }
  return { out, cast: [...CAST_MAP.keys()].length, effects: EFFECTS };
}
