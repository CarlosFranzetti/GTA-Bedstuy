/**
 * TALKTHEMES: which music and effects go with which talk show. Pure data plus `decorate`, which marks the lines of a block
 * with the sounds to play before and after them (`ResolvedLine.pre` / `post`). The script texts are not touched, so the
 * recorded clips keep their keys. The audio files are made by scripts/dev/talkthemes/compose.py (public/voice/themes/).
 */
import type { ResolvedLine } from '../SpeechPlayer';

/**
 * THE SWITCH. Off until the owner has heard the music on the radio review page and voted (26 Dec 2026): the shows then sound
 * as before. `?showmusic=1` turns it on for one page.
 */
export const SHOW_MUSIC_ON: boolean = (typeof location !== 'undefined' && /[?&]showmusic=1/.test(location.search));

export const THEMES = ['mercer', 'flip', 'board', 'breathe', 'deadair', 'blocktalk', 'news', 'fielddesk', 'billionaire', 'phonestudies', 'defender', 'quiz', 'pivot', 'wisdom', 'laststop'] as const;
export type ThemeId = (typeof THEMES)[number];

/** Seconds of each theme the host stays silent for; the music then dips and is gone within `TAIL_S`. */
export const THEME_LEAD: Readonly<Record<ThemeId, number>> = {
  mercer: 5.6, flip: 6.0, board: 5.4, breathe: 6.2, deadair: 6.0, blocktalk: 5.6, news: 5.8, fielddesk: 5.2,
  billionaire: 5.8, phonestudies: 5.6, defender: 5.4, quiz: 5.6, pivot: 5.6, wisdom: 5.8, laststop: 5.8,
};

export const SHOW_THEME: Readonly<Record<string, ThemeId>> = {
  'mercer-morning': 'mercer', 'wr-the-spot': 'mercer', 'wr-the-apology': 'mercer',
  'flip-brownstone': 'flip', 'wr-open-house': 'flip', 'wr-name-that-rent': 'flip',
  'board-live': 'board', 'wr-administration': 'board', 'wr-minority-report': 'board',
  'breathe-build': 'breathe', 'dead-air': 'deadair', 'wbsy-dear-lorraine': 'deadair', 'block-talk': 'blocktalk',
  'news-top': 'news', 'wbsy-world-briefly': 'news', 'wbsy-field-desk': 'fielddesk', 'wbsy-billionaire-hour': 'billionaire',
  'wbsy-phone-studies': 'phonestudies', 'wbsy-defender': 'defender', 'wr-on-hold': 'defender', 'wbsy-stoop-quiz': 'quiz',
  'wbsy-tech-tuesday': 'pivot', 'wbsy-stoop-wisdom': 'wisdom', 'wr-last-stop': 'laststop',
};

export type StingKind = 'jingle' | 'bargain' | 'corporate' | 'local';
const STINGS: Readonly<Record<StingKind, string>> = {
  jingle: 'silomilk kombucha deli delivery wellness water sleep',
  bargain: 'smartfridge car lottery crypto airhorn moving hotline pigeon phase-forty x-moon',
  corporate: 'lawfirm bank insurance coworking consultant permit flipco nerve-pass',
  local: 'gym school vinyl psychic open-door cable-family patience',
};
/** The tag in front of an advert (null for the station breaks, which get none). */
export function stingFor(adId: string): StingKind | null {
  if (adId.includes('-break-')) return null;
  const name = adId.replace(/^(wr-)?ad-/, '');
  for (const [kind, names] of Object.entries(STINGS)) if (names.split(' ').includes(name)) return kind as StingKind;
  return 'local';
}

/** Effect files, `fx-<name>.mp3`. The first nine are made in code, the rest are CC0 recordings (docs/CREDITS.md). */
export const EFFECTS = ['rimshot', 'scratch', 'trombone', 'siren', 'subway', 'buzzer', 'gavel', 'airhorn', 'gong',
  'laugh', 'chuckle', 'groan', 'applause', 'door', 'click', 'hangup', 'paper', 'sip', 'dog', 'register'] as const;
export type Effect = (typeof EFFECTS)[number];

/**
 * The cue sheet, placed by hand: [words of the line, effect or 'motif', 'pre' to play before the line]. Effects come after
 * the line that lands the joke, never over it; the player also keeps them 18 seconds apart (player.ts `FX_GAP_S`).
 */
export type Cue = readonly [string, Effect | 'motif', 'pre'?];
export const CUES: Readonly<Record<string, readonly Cue[]>> = {
  'mercer-morning': [['The mute button is pacing', 'rimshot'], ['Line one, you are on WBSY', 'click', 'pre'], ['Line two, go ahead', 'motif'], ['informative and also I am hanging up', 'hangup']],
  'flip-brownstone': [['Please welcome Garrett', 'applause'], ['In a font we chose', 'groan'], ['Please hold, forever', 'hangup'], ['Let us do the lightning round', 'motif'], ['Asking price', 'register'], ['appreciation is', 'trombone']],
  'breathe-build': [['converted bakery', 'chuckle'], ['one thank you', 'groan'], ['And release the fear', 'gong'], ['interview the oven', 'chuckle']],
  'block-talk': [['First up: Marisol', 'door'], ['retired subway motorman', 'subway'], ['He says that every time', 'chuckle'], ['He shredded it', 'applause']],
  'news-top': [['Our top story', 'siren', 'pre'], ['Bread has been', 'chuckle'], ['City Hall hung up', 'hangup'], ['One more thing', 'motif', 'pre'], ['do not feed the meters', 'rimshot']],
  'wbsy-billionaire-hour': [['Line one, you are on the air', 'click'], ['Gus has dropped', 'hangup', 'pre'], ['for a parking spot yesterday', 'rimshot'], ['We have the stoop', 'applause']],
  'wbsy-dear-lorraine': [['the coffee went cold', 'sip'], ['First letter', 'paper', 'pre'], ['You were the plus one', 'trombone'], ['Last letter', 'paper', 'pre'], ['who smile too much', 'rimshot']],
  'wbsy-field-desk': [['We go live to Rico', 'click'], ['It is not working', 'buzzer'], ['for one ride', 'subway'], ['The door was a curtain', 'trombone'], ['pigeon taking pictures', 'chuckle']],
  'wbsy-tech-tuesday': [['went to law school', 'chuckle'], ['because it was moving', 'trombone'], ['Let us pivot', 'motif'], ['asked me to leave', 'groan'], ['You cannot live in a shoe', 'rimshot']],
  'wbsy-world-briefly': [['Request denied', 'buzzer'], ['to label his lunch', 'rimshot'], ['We can confirm it was green', 'trombone']],
};

/** Sounds a set of decorated lines will ask for (so they can be fetched before the first one plays). */
export function soundNames(lines: readonly ResolvedLine[]): string[] {
  const out = new Set<string>();
  for (const l of lines) {
    for (const n of [...(l.pre ?? []), ...(l.post ?? [])]) out.add(n);
    for (const m of l.text.matchAll(/\[(laugh|sfx)(?:\s+([a-z]+))?\]/g)) {
      if (m[1] === 'laugh') out.add('fx-laugh').add('fx-chuckle');
      else { const f = tagEffect(m[2] ?? 'sting'); if (f) out.add(f); }
    }
  }
  return [...out];
}

/** The file behind an old `[sfx name]` script tag; null for the opening sting, which the theme replaces. */
export function tagEffect(tag: string): string | null {
  const to: Record<string, Effect> = { gavel: 'gavel', buzz: 'buzzer', airhorn: 'airhorn', phone: 'click', cash: 'register' };
  return to[tag] ? `fx-${to[tag]}` : null;
}

/**
 * A copy of the block's lines from `from` on, marked with the block's music and cues. `from` is where the listener joins:
 * 0 opens a show with its theme (an advert with its sting), anywhere later with the motif. A show's last line gets the outro.
 */
export function decorate(showId: string, ad: boolean, lines: readonly ResolvedLine[], from: number): ResolvedLine[] {
  const out: ResolvedLine[] = lines.slice(from).map((l) => ({ ...l }));
  if (out.length === 0) return out;
  const add = (l: ResolvedLine, at: 'pre' | 'post', name: string): void => { l[at] = [...(l[at] ?? []), name]; };
  if (ad) {
    const kind = from === 0 ? stingFor(showId) : null;
    if (kind) add(out[0], 'pre', `sting-${kind}`);
    return out;
  }
  const theme = SHOW_THEME[showId];
  if (!theme) return out;
  add(out[0], 'pre', from === 0 ? `theme-${theme}` : `motif-${theme}`);
  for (const [words, fx, where] of CUES[showId] ?? []) {
    const l = out.find((x) => x.text.replace(/\[[^\]]*\]\s*/g, '').includes(words));
    if (l) add(l, where ?? 'post', fx === 'motif' ? `motif-${theme}!` : `fx-${fx}`);
  }
  add(out[out.length - 1], 'post', `outro-${theme}`);
  return out;
}
