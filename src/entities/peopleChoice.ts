/**
 * RP-FINAL: the player's say on the people, "People: New / Classic". No imports, so that the menu can read it without pulling the realistic
 * people in. The row is offered only where they are the default or already running (rocketSwitch.ts sets `offered`); a change is read at the
 * next start.
 */
export type People = 'new' | 'classic';
export const PEOPLE_KEY = 'gtabs.people';
export const people: { offered: boolean; running: boolean } = { offered: false, running: false };

export function loadPeopleChoice(): People | null {
  try { const v = window.localStorage.getItem(PEOPLE_KEY); return v === 'new' || v === 'classic' ? v : null; } catch { return null; }
}
export function savePeopleChoice(v: People): void {
  try { window.localStorage.setItem(PEOPLE_KEY, v); } catch { /* private window: asked again next time */ }
}
