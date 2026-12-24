/** Entry bundled by bake-hosts.mjs: the plan of the recorded hosts, from the bundled shows plus extra-shows.json. */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { planHostClips, approxSeconds } from '../../src/audio/voice/hostPlan';
import { TALK_SHOWS, ADS } from '../../src/audio/voice/shows';
import { parseExtraShows } from '../../src/audio/voice/shows/extra';
import { registerShowCast } from '../../src/audio/voice/cast';
import { BAKED_HOSTS } from '../../src/audio/voice/bakedHosts';

export function buildHostPlan(root: string) {
  const extra = parseExtraShows(JSON.parse(readFileSync(join(root, 'src/audio/voice/shows/extra-shows.json'), 'utf8')));
  registerShowCast(extra.cast);
  const writers = parseExtraShows(JSON.parse(readFileSync(join(root, 'src/audio/voice/shows/writers-shows.json'), 'utf8')));
  registerShowCast(writers.cast);
  const shows = [...TALK_SHOWS, ...ADS, ...extra.shows, ...extra.ads, ...writers.shows, ...writers.ads];
  const plan = planHostClips(shows);
  const per: Record<string, { clips: number; sec: number; chars: number }> = {};
  for (const id of Object.keys(BAKED_HOSTS)) {
    const c = plan.clips.filter((x) => x.who === id);
    per[id] = { clips: c.length, sec: +approxSeconds(c).toFixed(1), chars: c.reduce((n, x) => n + x.text.length, 0) };
  }
  return { ...plan, per, hosts: BAKED_HOSTS };
}
