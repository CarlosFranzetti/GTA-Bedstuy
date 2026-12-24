/** Settings, Game, "Cutscenes: On / Off" (default On), and which mission scenes this device has already seen (a retry never replays one). */
import type { RowSpec } from '@/ui/menuRows';

const KEY = 'gta-bedstuy.cutscenes.v1', SEEN = 'gta-bedstuy.cutscenes-seen.v1', DUE = 'gta-bedstuy.opening-due';
const local = (): Storage | null => { try { return typeof localStorage !== 'undefined' ? localStorage : null; } catch { return null; } };
const read = (s: Storage | null, k: string): string | null => { try { return s?.getItem(k) ?? null; } catch { return null; } };
const write = (s: Storage | null, k: string, v: string): void => { try { s?.setItem(k, v); } catch { /* storage may be blocked */ } };
let on: boolean | null = null, seen: Set<string> | null = null;

export const cutscenesOn = (): boolean => (on ??= read(local(), KEY) !== '0');
export function setCutscenes(v: boolean): void { on = v; write(local(), KEY, v ? '1' : '0'); }

const seenSet = (): Set<string> => (seen ??= new Set((read(local(), SEEN) ?? '').split(',').filter(Boolean)));
export const sceneSeen = (id: string): boolean => seenSet().has(id);
export function markSeen(id: string): void { seenSet().add(id); write(local(), SEEN, [...seenSet()].join(',')); }

/** "New game" reloads the page to change the player's look: the opening is owed after the reload. Mission scenes play again too. */
export function newGameScenes(): void { seen = new Set(); write(local(), SEEN, ''); write(local(), DUE, '1'); }
/** True once: a new game was started from the menu before this page loaded. */
export function takeOpeningDue(): boolean { const v = read(local(), DUE) === '1'; if (v) write(local(), DUE, ''); return v; }

/** Tests: forget what was read. */
export function resetCutsceneCache(): void { on = null; seen = null; }

export function cutsceneRows(): RowSpec[] {
  return [{
    id: 'cutscenes', label: 'Cutscenes', kind: 'toggle', def: () => true,
    desc: 'Short scenes with captions: one when a new game starts, one before some missions. Space, Enter, Esc, a tap, or A or Start on a pad skips. Off goes straight to playing.',
    get: () => cutscenesOn(), set: ((v: boolean) => setCutscenes(v)) as RowSpec['set'],
  }];
}
