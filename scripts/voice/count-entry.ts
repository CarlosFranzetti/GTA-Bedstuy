/** Counts, per cast id, the bakeable sentences and rough seconds across the bundled shows, ads and extra shows (VOICEPICK). */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { TALK_SHOWS, ADS } from '../../src/audio/voice/shows';
import { parseExtraShows } from '../../src/audio/voice/shows/extra';
import { registerShowCast, CAST_MAP } from '../../src/audio/voice/cast';
import { bakeableUnits } from '../../src/audio/voice/packPlan';

export function count(root: string) {
  const extra = parseExtraShows(JSON.parse(readFileSync(join(root, 'src/audio/voice/shows/extra-shows.json'), 'utf8')));
  registerShowCast(extra.cast);
  const writers = parseExtraShows(JSON.parse(readFileSync(join(root, 'src/audio/voice/shows/writers-shows.json'), 'utf8')));
  registerShowCast(writers.cast);
  const shows = [...TALK_SHOWS, ...ADS, ...extra.shows, ...extra.ads, ...writers.shows, ...writers.ads];
  const per: Record<string, { lines: number; sentences: number; words: number; voice?: string }> = {};
  for (const s of shows) for (const l of s.lines) {
    const p = (per[l.who] ??= { lines: 0, sentences: 0, words: 0, voice: CAST_MAP.get(l.who)?.voice });
    p.lines++;
    const u = bakeableUnits(l.text); p.sentences += u.length; p.words += u.reduce((n, x) => n + x.text.split(/\s+/).length, 0);
  }
  return per;
}
