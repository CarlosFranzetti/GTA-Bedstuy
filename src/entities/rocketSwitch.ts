/**
 * ROCKET: the switch for the second character path. Off unless the page was opened with `?rocket=1` on a hosted or native build at
 * medium or high; the people and their loader arrive by dynamic import, so the single-file build and phones do not grow.
 * The host calls `maybeEnableRocket(quality)` once, before the crowd is made (people already standing keep their bodies).
 */
import { Pedestrian } from './Pedestrian';

export function rocketWanted(quality: string, search: string, hosted: boolean): boolean {
  return hosted && (quality === 'medium' || quality === 'high') && /[?&]rocket=1(&|$)/.test(search);
}

export async function maybeEnableRocket(quality: string): Promise<number> {
  let hosted = false;
  try { hosted = import.meta.env.VITE_HOSTED === '1'; } catch { hosted = false; }
  if (typeof location === 'undefined' || !rocketWanted(quality, location.search, hosted)) return 0;
  try { const m = await import('./models/rocketPeople'); return await m.enableRocket(Pedestrian); } catch { return 0; }
}
