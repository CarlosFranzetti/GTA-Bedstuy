/**
 * REFILL: the street must fill up again wherever the player goes. Real map, headless: every way of moving the player is, to the crowd,
 * a change of the position handed to `TrafficSystem.update` (driving and trains a moving one; waking in hospital or jail, loading a
 * save and a mission's move a jump). Before the fix, people walking in a group were never recycled, so those left behind stayed for good.
 */
import { describe, expect, it } from 'vitest';
import { realStreet, type Street } from './npc/realstreet';
import { DT } from '../sim/harness';

const run = (S: Street, s: number): void => { for (let i = 0; i < s / DT; i++) S.step(); };
const dist = (S: Street, p: { body: { pos: { x: number; z: number } } }): number => Math.hypot(p.body.pos.x - S.player.x, p.body.pos.z - S.player.z);
function look(S: Street): { n: number; near: number; left: number } {
  const P = S.traffic.peds.filter((p) => !p.regular);
  return { n: P.length, near: P.filter((p) => dist(S, p) < 130).length, left: P.filter((p) => dist(S, p) > 250).length };
}

describe('the crowd follows the player (REFILL)', () => {
  it('after a jump across the map (hospital, jail, a load, a mission)', () => {
    const S = realStreet({ seed: 7, life: false, hour: 15 });
    run(S, 20);
    S.player.x = -30; S.player.z = -915; run(S, 120);
    const a = look(S);
    expect(a.left, JSON.stringify(a)).toBe(0);
    expect(a.near).toBeGreaterThan(a.n * 0.7);
  }, 300_000);

  it('after a fast drive (a car or a train), and on foot', () => {
    const S = realStreet({ seed: 7, life: false, hour: 15 });
    run(S, 20);
    for (let i = 0; i < 60 / DT; i++) { S.player.x += 12 * DT; S.step(); }
    run(S, 100);
    const a = look(S);
    expect(a.left, JSON.stringify(a)).toBe(0);
    expect(a.near).toBeGreaterThan(a.n * 0.7);
  }, 300_000);

  it('when the hour empties the street at the same time (the state HASIDIC3 met: nobody near, and it stayed so)', () => {
    const S = realStreet({ seed: 7, life: false, hour: 20 });
    run(S, 10);
    S.player.x = -30; S.player.z = -915; S.traffic.setHour(21.5); run(S, 180);
    const a = look(S);
    expect(a.n).toBeLessThanOrEqual(S.traffic.pedTarget + 1);
    expect(a.left, JSON.stringify(a)).toBe(0);
    expect(a.near).toBeGreaterThan(a.n * 0.6);
  }, 300_000);
});
