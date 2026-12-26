/**
 * ROCKET: the switch for the second character path, on hosted and native builds only; the people and their loader arrive by dynamic import,
 * so the single-file build does not grow. Who gets them, in this order: `?rocket=0` nobody; `?rocket=1` yes; the player's own choice in
 * Settings ("People: New / Classic", peopleChoice.ts); else `ROCKET_DEFAULT` for the tier. `&rocketshare=0.5` gives half the adults.
 * The host calls `maybeEnableRocket(quality)` once, before the crowd is made (people already standing keep their bodies) and
 * before the loading card's shader warm-up.
 */
import type { Quality } from '@/render/Shadows';
import { Pedestrian } from './Pedestrian';
import { loadPeopleChoice, people, type People } from './peopleChoice';

/** THE SWITCH (the lead's to flip): the tiers that get the realistic people without asking for them. On for computers since the owner's
 * "merge everything go live" (26 Dec 2026); phones wait for his own test with `?rocket=1&debug=mem`. */
export const ROCKET_DEFAULT: Record<Quality, boolean> = { phone: false, low: true, medium: true, high: true };

export function rocketWanted(quality: string, search: string, hosted: boolean, choice: People | null = null, defaults: Readonly<Record<string, boolean>> = ROCKET_DEFAULT): boolean {
  if (!hosted || !(quality in ROCKET_DEFAULT) || /[?&]rocket=0(&|$)/.test(search)) return false;
  if (/[?&]rocket=1(&|$)/.test(search)) return true;
  return choice ? choice === 'new' : defaults[quality] === true;
}

export function rocketShare(search: string): number {
  const m = /[?&]rocketshare=([0-9.]+)(&|$)/.exec(search);
  const v = m ? Number(m[1]) : 1;
  return Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : 1;
}

let step: ((ms: number) => number) | undefined;
/** once a frame, after `maybeEnableRocket`: the next slice of a waiting person's build and hat */
export function stepRocketPeople(ms = 1.5): void { step?.(ms); }

export async function maybeEnableRocket(quality: string, scene?: import('three').Object3D): Promise<number> {
  // the condition is written so that a build without VITE_HOSTED drops the whole branch, import and all
  if (import.meta.env.VITE_HOSTED === '1') {
    if (typeof location === 'undefined') return 0;
    people.offered = ROCKET_DEFAULT[quality as Quality] === true;
    if (!rocketWanted(quality, location.search, true, loadPeopleChoice())) return 0;
    try {
      const m = await import('./models/rocketPeople');
      m.rocketOptions.share = rocketShare(location.search);
      // RP-LITE: a few bodies at a time by tier, the low set on low and phone (models/rocketStock.ts)
      const stock = await import('./models/rocketStock');
      const bodies = await stock.startRocketStock(quality as Quality, Pedestrian, undefined, scene);
      step = stock.stepStock;
      if (bodies > 0) people.offered = people.running = true;
      // for scripts that stop the game's loop and step it by hand
      (window as unknown as { __gtaRocketDress?: (ms: number) => void }).__gtaRocketDress = stock.stepStock;
      return bodies;
    } catch (e) { console.warn('rocket people failed', e); return 0; }
  }
  return 0;
}
