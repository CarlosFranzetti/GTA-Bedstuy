/** Bundled by plan.mjs: every talk line in order, with the recorded clips it resolves to, plus the cast and the station list. */
import { planHostClips } from '../../../src/audio/voice/hostPlan';
import { TALK_SHOWS, ADS } from '../../../src/audio/voice/shows';
import { parseExtraShows } from '../../../src/audio/voice/shows/extra';
import { registerShowCast, CAST } from '../../../src/audio/voice/cast';
import { CATALOG } from '../../../src/audio/stations';
import { LANDMARKS } from '../../../src/world/landmarks/landmarks';

export function plan(extraRaw: unknown, writersRaw: unknown) {
  const extra = parseExtraShows(extraRaw as never), writers = parseExtraShows(writersRaw as never);
  registerShowCast(extra.cast); registerShowCast(writers.cast);
  const shows = [...TALK_SHOWS, ...extra.shows, ...writers.shows, ...ADS, ...extra.ads, ...writers.ads];
  return {
    shows: shows.map((s) => ({ id: s.id, title: s.title, kind: s.kind, lines: s.lines.map((l) => {
      const p = planHostClips([{ ...s, lines: [l] }]);
      return { who: l.who, text: l.text, parodyOf: l.parodyOf, keys: p.unbakedLines ? [] : p.clips.map((c) => c.key) };
    }) })),
    cast: [...CAST, ...extra.cast, ...writers.cast].map((c) => ({ id: c.id, name: c.name, kind: c.kind, persona: c.persona })),
    places: LANDMARKS.map((l) => ({ id: l.id, name: l.name, kind: l.kind, district: l.district, blurb: l.blurb, x: Math.round(l.site.ax + (l.site.fx * l.site.w + l.site.nx * l.site.d) / 2), z: Math.round(l.site.az + (l.site.fz * l.site.w + l.site.nz * l.site.d) / 2) })),
    stations: CATALOG.map((s) => ({ id: s.id, name: s.name, kind: s.kind, genre: s.genre, dj: (s as { dj?: string }).dj, site: s.site })),
  };
}
