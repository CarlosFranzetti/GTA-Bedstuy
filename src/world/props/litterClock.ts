/**
 * TRASH: the day and hour the litter goes by. The host calls `setLitterClock(gameDay, dayNight.timeOfDay)` each frame; without it
 * `noteLitterNight` (called by the real world) guesses from the night flag, and `applyClutterState` supplies the day.
 * Day 0 is a Monday (as clutterTier). Rubbish is collected Tuesday and Friday mornings: bags go out Monday and Thursday from 6 pm
 * and are gone from 9 am the next morning.
 */
export const BAGS_OUT_FROM = 18;
export const BAGS_GONE_AT = 9;

const clock = { day: 0, hour: 12, set: false };

export function setLitterClock(day: number, hour: number): void { clock.day = day; clock.hour = hour; clock.set = true; }
export function setLitterDay(day: number): void { clock.day = day; }
export function noteLitterNight(night: boolean): void { if (!clock.set) clock.hour = night ? 21 : 13; }

export function bagsOut(day: number, hour: number): boolean {
  const d = ((Math.floor(day) % 7) + 7) % 7;
  if (hour >= BAGS_OUT_FROM) return d === 0 || d === 3;
  if (hour < BAGS_GONE_AT) return d === 1 || d === 4;
  return false;
}
export const bagsOutNow = (): boolean => bagsOut(clock.day, clock.hour);
