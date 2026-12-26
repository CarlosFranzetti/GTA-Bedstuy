/**
 * ROCKET: the switch for the second character path. Off unless the page was opened with `?rocket=1` on a hosted or native build (any
 * tier); the people and their loader arrive by dynamic import, so the single-file build does not grow.
 * The host calls `maybeEnableRocket(quality)` once, before the crowd is made (people already standing keep their bodies) and
 * before the loading card's shader warm-up. `?rocket=1` gives every adult the set can cover; `&rocketshare=0.5` gives half.
 */
import type { Quality } from '@/render/Shadows';
import { Pedestrian } from './Pedestrian';

export function rocketWanted(quality: string, search: string, hosted: boolean): boolean {
  return hosted && ['phone', 'low', 'medium', 'high'].includes(quality) && /[?&]rocket=1(&|$)/.test(search);
}

export function rocketShare(search: string): number {
  const m = /[?&]rocketshare=([0-9.]+)(&|$)/.exec(search);
  const v = m ? Number(m[1]) : 1;
  return Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : 1;
}

export async function maybeEnableRocket(quality: string): Promise<number> {
  // the condition is written so that a build without VITE_HOSTED drops the whole branch, import and all
  if (import.meta.env.VITE_HOSTED === '1') {
    if (typeof location === 'undefined' || !rocketWanted(quality, location.search, true)) return 0;
    try {
      const m = await import('./models/rocketPeople');
      m.rocketOptions.share = rocketShare(location.search);
      // RP-LITE: a few bodies at a time by tier, the low set on low and phone (models/rocketStock.ts)
      return await (await import('./models/rocketStock')).startRocketStock(quality as Quality, Pedestrian);
    } catch (e) { console.warn('rocket people failed', e); return 0; }
  }
  return 0;
}
