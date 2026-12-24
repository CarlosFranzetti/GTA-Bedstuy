/**
 * The voice pack plan: every fixed sentence that can be pre-rendered offline (scripts/voice/bake-pack.mjs bundles this
 * file and renders the plan in priority order). Pure data, no audio, no DOM.
 *
 * A clip is one sentence in one voice, keyed exactly like the runtime cache (`clipKey(text, voice, speed)`), so the
 * runtime asks the pack with the same key it would give ClipCache. Sentences that contain a slot with an open value set
 * (a real artist name, a time of day, a street) cannot be baked and fall through to live neural / system voices; slots
 * with a finite value set (station name and frequency, a neighbourhood, the weather phrase, a star count) are baked for
 * every value, up to MAX_VARIANTS per sentence.
 */
import { CAST_MAP } from './cast';
import { isBakedHost } from './bakedHosts';
import { fillSlots, parseLine, clipKey, slotsIn } from './script';
import { planSentence } from './prosody';
import { rhythmFor } from './rhythm';
import { ADS, DJ_COPY, HOODS, TALK_SHOWS } from './shows';
import type { KokoroVoice, ScriptLine, Show } from './types';

/** Which kind of content a clip belongs to; decides the bank file and the bitrate. */
export type PackKind = 'dj' | 'ad' | 'show' | 'story' | 'bark';

export interface PlanClip {
  key: string;
  /** Cast id, story speaker or ped voice-group id. */
  who: string;
  voice: KokoroVoice;
  speed: number;
  text: string;
  kind: PackKind;
  /** Bank (one lazily fetched file) this clip lives in. */
  bank: string;
  /** Which kind of line it is: 0 idents, 1 other DJ lines, 2 ads, 3 shows, 4 story, 5 barks, 6 DJ slot expansions. Also picks the bitrate and the `--tiers` filter. */
  tier: number;
  /** Bake and budget order, lower first. Defaults to BAKE_RANK[tier]; barks that are heard in the first minutes of play set their own. */
  prio?: number;
}

/**
 * Bake order. A player's first ten minutes: the station ident, the DJ's own lines, the first missions' dialogue and the
 * everyday street barks (greetings, small talk, horns, near misses); then commercials and the talk shows; then the rest
 * of the barks; the per-neighbourhood DJ shout-outs last. The pack budget drops from the end.
 */
export const BAKE_RANK: Readonly<Record<number, number>> = { 0: 0, 1: 1, 4: 2, 2: 4, 3: 5, 5: 7, 6: 8 };
/** Rank of the street barks heard in the first minutes (between the story lines and the commercials). */
export const EARLY_BARK_RANK = 3;
export const rankOf = (c: Pick<PlanClip, 'tier' | 'prio'>): number => c.prio ?? BAKE_RANK[c.tier] ?? c.tier;

export const MAX_VARIANTS = 16;
/** Open-valued slots: never baked. */
const OPEN = '\u0001';

/** Finite slot dimensions: choosing one entry fills all the slots it names. */
export type Dimension = Array<Record<string, string>>;

const WEATHER = ['light rain', 'steady rain', 'heavy rain', 'wet streets', 'drying out', 'a clear night', 'clear skies'];
const DAYPARTS = ['night', 'morning', 'afternoon', 'evening'];

export function baseDimensions(): Dimension[] {
  return [
    HOODS.map((hood) => ({ hood })),
    WEATHER.map((weather) => ({ weather })),
    DAYPARTS.map((daypart) => ({ daypart })),
    [1, 2, 3, 4, 5].map((n) => ({ stars: String(n), starsWord: n === 1 ? 'star' : 'stars' })),
  ];
}

/**
 * Sentences of one script line that the pack can hold: for every combination of the finite slots in the template,
 * fill them (open slots become a sentinel), split like the runtime does, keep the sentences without the sentinel.
 * Returns [] when the combination count exceeds `maxVariants`.
 */
/** A sentence as the player will plan it: its words and whether an [em] or [punch] leans on it. */
export interface Unit { text: string; em: boolean }

export function bakeableSentences(template: string, dims: readonly Dimension[] = baseDimensions(), maxVariants = MAX_VARIANTS): string[] {
  return [...new Set(bakeableUnits(template, dims, maxVariants).map((u) => u.text))];
}

export function bakeableUnits(template: string, dims: readonly Dimension[] = baseDimensions(), maxVariants = MAX_VARIANTS): Unit[] {
  const used = new Set(slotsIn(template));
  const picked = dims.filter((d) => Object.keys(d[0] ?? {}).some((k) => used.has(k)));
  let combos = 1;
  for (const d of picked) combos *= d.length;
  if (combos > maxVariants) return [];
  const open: Record<string, string> = {};
  for (const s of used) open[s] = OPEN;
  const out: Unit[] = [];
  const seen = new Set<string>();
  const rec = (i: number, slots: Record<string, string>) => {
    if (i === picked.length) {
      const filled = fillSlots(template, slots);
      if (!filled) return;
      let em = false;
      for (const d of parseLine(filled)) {
        if (d.t === 'em' || d.t === 'punch') { em = true; continue; }
        if (d.t !== 'say') continue;
        const k = `${em ? 1 : 0}${d.text}`;
        if (!d.text.includes(OPEN) && !seen.has(k)) { seen.add(k); out.push({ text: d.text, em }); }
        em = false;
      }
      return;
    }
    for (const choice of picked[i]) rec(i + 1, { ...slots, ...choice });
  };
  rec(0, open);
  return out;
}

export interface StationFill { id: string; name: string; freq: string }

/** Station dial entries the idents are filled for (name and spoken frequency come from the radio table). */
export type StationTable = readonly StationFill[];

/** The clips one sentence needs: one per phrase, each at its own speed (prosody.ts), exactly what SpeechPlayer will ask for. */
function clips(who: string, u: Unit | string, kind: PackKind, bank: string, tier: number, voiceOverride?: { voice: KokoroVoice; speed: number }): PlanClip[] {
  // the three recorded hosts are planned whole-sentence by hostPlan.ts and baked by bake-hosts.mjs, not with the Kokoro preset here
  if (isBakedHost(who) && !voiceOverride) return [];
  const m = CAST_MAP.get(who);
  const voice = voiceOverride?.voice ?? m?.voice;
  const speed = voiceOverride?.speed ?? m?.speed;
  if (!voice || speed === undefined) return [];
  const unit = typeof u === 'string' ? { text: u, em: false } : u;
  return planSentence(unit.text, who, speed, rhythmFor(who), { em: unit.em }).map((p) => ({ key: clipKey(p.text, voice, p.speed), who, voice, speed: p.speed, text: p.text, kind, bank, tier }));
}

function showClips(show: Show, kind: PackKind, bank: string, tier: number): PlanClip[] {
  const out: PlanClip[] = [];
  for (const l of show.lines as readonly ScriptLine[]) for (const u of bakeableUnits(l.text)) out.push(...clips(l.who, u, kind, bank, tier));
  return out;
}

/** DJ idents (tier 0) and the other bakeable DJ sentences (tier 1), for the given station table. */
export function planDjs(stations: StationTable): PlanClip[] {
  const out: PlanClip[] = [];
  for (const st of stations) {
    const copy = (DJ_COPY as Record<string, (typeof DJ_COPY)[keyof typeof DJ_COPY] | undefined>)[st.id];
    if (!copy) continue;
    const dims: Dimension[] = [...baseDimensions(), [{ station: st.name, freq: st.freq }]];
    const bank = `dj-${copy.who}`;
    for (const t of copy.idents) for (const u of bakeableUnits(t, dims)) out.push(...clips(copy.who, u, 'dj', bank, 0));
    // Sentences without any slot first (tier 1); the finite-slot expansions (a neighbourhood shout-out for each of the
    // twelve hoods) are many clips and come last (tier 6).
    for (const cat of ['blind', 'intros', 'outros', 'shouts', 'hours', 'traffic'] as const) {
      for (const t of copy[cat]) {
        const expands = /\{(hood|weather|daypart|stars)\}/.test(t);
        for (const u of bakeableUnits(t, dims)) out.push(...clips(copy.who, u, 'dj', bank, expands && /[{]/.test(t) ? 6 : 1));
      }
    }
  }
  // The DJs' lead-in to a commercial.
  for (const who of new Set(Object.values(DJ_COPY).map((c) => c.who))) {
    out.push(...clips(who, 'A word from our sponsors.', 'dj', `dj-${who}`, 1));
  }
  return out;
}

export function planAds(): PlanClip[] { return ADS.flatMap((a) => showClips(a, 'ad', 'ads', 2)); }
export function planShows(): PlanClip[] { return TALK_SHOWS.flatMap((s) => showClips(s, 'show', `show-${s.id}`, 3)); }

export interface PlanOptions {
  stations: StationTable;
  /** Extra clips from other modules (story lines, ped barks), already tiered. */
  extra?: readonly PlanClip[];
}

/** The whole plan, deduplicated by key (first occurrence wins), stable order: bake rank (see BAKE_RANK), then declaration order. */
export function planPack(opts: PlanOptions): PlanClip[] {
  const all = [...planDjs(opts.stations), ...planAds(), ...planShows(), ...(opts.extra ?? [])];
  const seen = new Set<string>();
  const out: PlanClip[] = [];
  for (const c of all) { if (!seen.has(c.key)) { seen.add(c.key); out.push(c); } }
  return out.map((c, i) => ({ c, i })).sort((a, b) => rankOf(a.c) - rankOf(b.c) || a.i - b.i).map((x) => x.c);
}

/** Rough speech seconds and characters of a plan (for budgets before rendering). */
export function planStats(plan: readonly PlanClip[]): { clips: number; chars: number; approxSec: number; byTier: Record<number, { clips: number; approxSec: number }> } {
  const byTier: Record<number, { clips: number; approxSec: number }> = {};
  let chars = 0; let approxSec = 0;
  for (const c of plan) {
    const sec = Math.max(0.6, c.text.split(/\s+/).length / (2.6 * c.speed) + 0.25);
    chars += c.text.length; approxSec += sec;
    const t = (byTier[c.tier] ??= { clips: 0, approxSec: 0 });
    t.clips++; t.approxSec += sec;
  }
  return { clips: plan.length, chars, approxSec, byTier };
}
