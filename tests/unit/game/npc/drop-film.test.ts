/** CUTPREP: the first drop-off of a game is the cutscene: once, remembered, and never in a car, indoors, wanted or mid-job. */
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { DropOff } from '@/game/npc/friendsDropOff';
import { DROP_CUT_ID } from '@/game/npc/dropCut';
import { sceneRunner } from '@/game/cutscene/extra';
import { markSeen, newGameScenes, resetCutsceneCache, sceneSeen } from '@/game/cutscene/settings';

const mem = new Map<string, string>();
(globalThis as unknown as { localStorage: unknown }).localStorage = { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => { mem.set(k, v); } };

/** just enough of `Friends` for the bit to begin: him out with the cart, the player on his pavement */
function street() {
  const went: unknown[] = [];
  const missions = { isActive: false };
  const f = {
    berserker: { ped: { body: { pos: { x: 9.2, z: 40 } } }, doing: 'cart', booked: false, pace: 1 },
    cart: {}, missions, playerPos: { x: 9.2, z: 34 }, calm: true,
    goTo: (w: unknown) => { went.push(w); return true; },
  };
  return { f, went, missions, d: new DropOff(f as never, () => 0) };
}
function runner(o: { allowed?: boolean; here?: boolean; ready?: boolean } = {}) {
  const r = { allowed: o.allowed ?? true, ready: o.ready ?? true, played: [] as string[],
    plan: (_id: string) => (o.here === false ? [] : [1]), play(id: string) { if (!r.ready) return false; r.played.push(id); return true; } };
  sceneRunner.current = r;
  return r;
}
beforeEach(() => { mem.clear(); resetCutsceneCache(); });
afterEach(() => { sceneRunner.current = null; });

describe('the first drop off is the cutscene', () => {
  it('ships one of the three versions', () => { expect(['dropoff-a', 'dropoff-b', 'dropoff-c']).toContain(DROP_CUT_ID); });
  it('plays instead of the bit, once; remembered over a reload; owed again after New game', () => {
    const r = runner(), s = street();
    expect(s.d.begin()).toBe(true);
    expect(r.played).toEqual([DROP_CUT_ID]); expect(s.went).toHaveLength(0); expect(s.d.state).toBe('idle'); expect(s.d.tally).toMatchObject({ filmed: 1, offered: 0 });
    expect(sceneSeen(DROP_CUT_ID)).toBe(true);
    resetCutsceneCache();      // a reload: only what was stored is left
    const t = street();
    expect(t.d.begin()).toBe(true); expect(t.d.state).toBe('come'); expect(r.played).toHaveLength(1);
    newGameScenes();
    expect(street().d.begin()).toBe(true); expect(r.played).toHaveLength(2);
  });
  it('waits, with no bit either, while in a car, indoors or wanted (`calm` false)', () => {
    const r = runner(), s = street();
    s.f.calm = false;
    expect(s.d.begin()).toBe(false); expect(r.played).toHaveLength(0); expect(s.went).toHaveLength(0); expect(sceneSeen(DROP_CUT_ID)).toBe(false);
    s.f.calm = true;
    expect(s.d.begin()).toBe(true); expect(r.played).toHaveLength(1);
  });
  it('never starts during a mission', () => {
    const r = runner(), s = street();
    s.missions.isActive = true;
    expect(s.d.begin()).toBe(false); expect(r.played).toHaveLength(0);
  });
  it('a body still loading: asked again, and after fifteen goes the bit is no longer held back', () => {
    const r = runner({ ready: false }), s = street();
    for (let i = 0; i < 15; i++) expect(s.d.begin(), `try ${i}`).toBe(false);
    expect(s.went).toHaveLength(0);
    expect(s.d.begin()).toBe(true); expect(s.d.state).toBe('come'); expect(sceneSeen(DROP_CUT_ID)).toBe(false); expect(r.played).toHaveLength(0);
  });
  it('cutscenes off, no such scene (grid, phone) or no player for them: the street bit as it was, and nothing marked', () => {
    for (const o of [{ allowed: false }, { here: false }, null]) {
      if (o) runner(o); else sceneRunner.current = null;
      const s = street();
      expect(s.d.begin()).toBe(true); expect(s.d.state).toBe('come'); expect(sceneSeen(DROP_CUT_ID)).toBe(false);
    }
  });
  it('already seen: the bit', () => {
    markSeen(DROP_CUT_ID);
    const r = runner(), s = street();
    expect(s.d.begin()).toBe(true); expect(s.d.state).toBe('come'); expect(r.played).toHaveLength(0);
  });
});
