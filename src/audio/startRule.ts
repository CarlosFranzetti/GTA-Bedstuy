/**
 * RADIOMOVE (26 Dec): the one rule for "a tuned station must really play", used by RadioDirector (game and /radio).
 * "Plays" means the media position is moving (MusicGate). Seconds below are silent seconds: they do not count while the game is
 * paused, the tab is hidden or the browser is waiting for a tap. Measured starts on this network were 0.4 to 5 s.
 */

/** Silent this long on one mix: one more play(). */
export const NUDGE_S = 6;
/** Silent this long on one mix: the station's next mix (ones that worked on this device first). */
export const NEXT_MIX_S = 12;
/** Silent this long on one station, every mix counted: the next station (ones that worked before first). */
export const STATION_GIVEUP_S = 30;
/** After this many automatic moves without a note of music, stop: settle on what needs no network. */
export const MAX_HOPS = 2;
/** A station that was given up is passed over by automatic moves for this long (by hand it is tried at once). */
export const RETRY_LATER_S = 300;
/** A station that was playing and has stood still this long is covered by the crate (when there is one). */
export const CRATE_STALL_S = 5;

export const GOOD_KEY = 'gta-bedstuy.radio.good.v1';
const KEEP_STATIONS = 8;
const KEEP_MIXES = 20;

/** What has really played on this device (newest first): station ids and, per station, mix keys. Only links and ids, never audio. */
export interface GoodStore {
  stations(): readonly string[];
  mixes(station: string): readonly string[];
  add(station: string, mix?: string): void;
}

interface Good { s: string[]; m: Record<string, string[]> }

export function localGoodStore(key = GOOD_KEY): GoodStore {
  let data: Good | null = null;
  const read = (): Good => {
    if (data) return data;
    data = { s: [], m: {} };
    try {
      const j = JSON.parse(globalThis.localStorage?.getItem(key) ?? 'null') as Partial<Good> | null;
      const strings = (a: unknown): string[] => (Array.isArray(a) ? a.filter((x): x is string => typeof x === 'string') : []);
      if (j && typeof j === 'object') {
        data.s = strings(j.s).slice(0, KEEP_STATIONS);
        for (const [k, v] of Object.entries(j.m ?? {})) data.m[k] = strings(v).slice(0, KEEP_MIXES);
      }
    } catch { /* blocked or damaged: start empty */ }
    return data;
  };
  const front = (list: string[], x: string, max: number): string[] => [x, ...list.filter((y) => y !== x)].slice(0, max);
  return {
    stations: () => read().s,
    mixes: (station) => read().m[station] ?? [],
    add(station, mix) {
      const d = read();
      if (d.s[0] === station && (!mix || d.m[station]?.[0] === mix)) return;
      d.s = front(d.s, station, KEEP_STATIONS);
      if (mix) d.m[station] = front(d.m[station] ?? [], mix, KEEP_MIXES);
      try { globalThis.localStorage?.setItem(key, JSON.stringify(d)); } catch { /* blocked or full */ }
    },
  };
}
