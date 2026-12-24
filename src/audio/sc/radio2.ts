/**
 * RADIOREAL (30 Nov): ON BY DEFAULT since the owner's yes ("go ahead", "pushed asap"); `?radio2=0` is the way back to the old behaviour for comparison.
 * RADIOCLEAN prototype: SoundCloud stations fill themselves from the account's latest uploads, read through the official
 * widget (`getSounds` on the account's /tracks page). With `?radio2=0` nothing here runs.
 * Measured 30 Nov: the widget returns the newest 20 sounds in about 1 s and loads 20 more each time the last one is skipped to.
 */
export interface AutoFill { minMs: number; order: 'newest' | 'shuffle' }

/** Which sets are played from the loaded list: 'shuffle' = random among the newest eligible unheard ones (a radio should not always open
 * with the same set, and a tune-in already starts mid-set); 'newest' = strictly newest first. One constant, owner's choice pending. */
export const SC_AUTOFILL_ORDER: AutoFill['order'] = 'shuffle';
/** Default minimum length of a set, in minutes (the owner: "mixes"; the hand-checked pools were all 45 minutes or more). */
export const SC_AUTOFILL_MIN_MIN = 30;
/** Only this many of the newest eligible sets are drawn from for the shuffle ("last 20 or so"). */
export const SC_AUTOFILL_WINDOW = 20;
/** At most this many extra pages (about 20 sounds each) are loaded when too few long sets are in the first one. */
export const SC_AUTOFILL_MAX_MORE = 3;

/** Per station: minutes, or null = no auto-fill (the account is not a feed of sets, so the hand-checked pool stays). */
export const AUTOFILL_STATIONS: Readonly<Record<string, number | null>> = {
  bkhouse: 30, weird: 30, flashback: 30, boogie: 30, latin: 30, yard: 30,
  dublab: 30, // Dekmantel: the first page is mostly 3-8 minute clips; the long festival sets sit on later pages
  hiphop: null, // the old Universal Hip Hop account holds 2 tracks from 2017: keeps its 13-DJ hand-checked pool
  sc: null, // Resident Advisor already mixes in the RA NYC event pool
};

export function radio2On(search?: string): boolean {
  try {
    const s = search ?? (typeof location !== 'undefined' ? location.search : '');
    return new URLSearchParams(s).get('radio2') !== '0';
  } catch { return true; }
}

/** Prewarming the neighbouring stations (hidden extra frames): desktop tiers only; the phone's memory with extra frames is unmeasured. */
export function prewarmAllowed(phone: boolean, on: boolean = radio2On()): boolean { return on && !phone; }

export function autoFillFor(id: string, on: boolean = radio2On()): AutoFill | undefined {
  if (!on) return undefined;
  const m = AUTOFILL_STATIONS[id];
  return typeof m === 'number' ? { minMs: m * 60000, order: SC_AUTOFILL_ORDER } : undefined;
}

/**
 * A DJ name from a SoundCloud title (RADIOAIR: the announcer names this person, so a show or mix name must not come out):
 * "Rico | Boiler Room: Osaka" -> "Rico"; "Hannah Laing / Boiler Room LA: Teletech" -> "Hannah Laing"; "Caim @ The Lot Radio 11-19-2026" -> "Caim";
 * "Human Pitch with Simisea: Fishmans special @ The Lot Radio" -> "Simisea"; "Dekmantel Mix 521 - Ma Sha" -> "Ma Sha".
 */
export function djFromTitle(title: string, user = ''): string {
  const t = (title ?? '').replace(/\s+/g, ' ').trim();
  const fallback = user || '';
  const dek = /^dekmantel\s+(?:podcast|mix|selectors)?\s*\d*\s*[-–—:]\s*(.+)$/i.exec(t);
  if (dek) { const n = dek[1].replace(/\s*[([].*$/, '').split(/\s+(?:@|\||\/)\s+/)[0].trim(); if (n && n.length <= 60) return n; }
  const w = /\bwith\s+([^:@|/\-–—]+?)\s*(?:[:@|/]|\s[-–—]\s|$)/i.exec(t);
  if (w && w[1].trim().length >= 2 && w[1].trim().length <= 60) return w[1].trim();
  const m = t.split(/\s+(?:@|\||\/|–|—|-)\s+|\s+at\s+/i)[0].trim();
  return (m && m.length <= 60 ? m : fallback) || fallback;
}
