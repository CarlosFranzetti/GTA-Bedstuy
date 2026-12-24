/** FEEL seat (24 Dec): what a shot, a hit and a blow taken tell the view, the reticle and the pad. */
import { describe, expect, it } from 'vitest';
import { Combat } from '@/game/combat/Combat';
import { PlayerVitals } from '@/game/combat/vitals';
import type { GunId } from '@/game/combat/arsenal';
import type { Pedestrian } from '@/entities/Pedestrian';
import { EventBus, World2D, fakeInput, fakePlayer, makePed } from './helpers';

function rig() {
  const events = new EventBus(), world = new World2D(), player = fakePlayer(), input = fakeInput();
  const peds: Pedestrian[] = [], kicks: number[] = [], hits: boolean[] = [], nudges: number[] = [], struck: boolean[] = [];
  const combat = new Combat({ events, world, peds: () => peds, player, vitals: new PlayerVitals(), kick: (a) => kicks.push(a), onShotHit: (d) => hits.push(d), nudge: (a) => nudges.push(a), onPlayerStruck: (h) => struck.push(h) });
  const strike = (dmg: number) => (combat as unknown as { playerHit(d: number, f: { x: number; z: number }): void }).playerHit(dmg, { x: 0, z: -1 });
  return { events, world, player, input, peds, combat, kicks, hits, nudges, struck, strike };
}

describe('gun kick', () => {
  it('every gun kicks once a shot, the heavier the more, and the shot goes where it did', () => {
    const r = rig(); const got: Partial<Record<GunId, number>> = {};
    for (const id of ['pistol', 'revolver', 'shotgun'] as GunId[]) {
      r.combat.hands.add(id); const n = r.kicks.length;
      const s = r.combat.fire(0.4, id)!;
      expect(r.kicks.length).toBe(n + 1); got[id] = r.kicks[n];
      expect(Math.atan2(s.dir.x, -s.dir.z)).toBeCloseTo(0.4, 9);
    }
    expect(got.pistol!).toBeLessThan(got.revolver!); expect(got.revolver!).toBeLessThan(got.shotgun!); expect(got.shotgun!).toBeLessThanOrEqual(1);
  });
  it('an empty gun does not kick', () => { const r = rig(); expect(r.combat.fire(0, 'pistol')).toBeNull(); expect(r.kicks).toEqual([]); });
});

describe('the aim view and the aim help', () => {
  it('a person under the reticle is hit, not a nearer one beside the line; without the aim view the help picks as before', () => {
    const r = rig(); r.combat.hands.add('pistol');
    const near = makePed(r.world, r.events, 'near', 0.42, -6), far = makePed(r.world, r.events, 'far', 0, -12); r.peds.push(near, far);
    expect(r.combat.fire(0, 'pistol', true)!.body?.id).toBe(far.body.id);
    expect(r.combat.fire(0, 'pistol')!.body?.id).toBe(near.body.id);
    const b = rig(); b.combat.hands.add('pistol'); b.peds.push(makePed(b.world, b.events, 'beside', 0.42, -6));
    expect(b.combat.fire(0, 'pistol', true)!.body?.id).toBe('beside'); // nobody under it: the help still works
  });
});

describe('hit mark', () => {
  it('a shot that lands says so once, a miss and an explosion do not', () => {
    const r = rig(); r.combat.hands.add('pistol');
    r.combat.fire(0, 'pistol'); expect(r.hits).toEqual([]);
    const p = makePed(r.world, r.events, 'a', 0, -6); r.peds.push(p);
    r.combat.fire(0, 'pistol'); expect(r.hits.length).toBe(1);
    r.combat.hurt(p, 'blast', 'shot', { x: 3, z: -6 }, false, 5); expect(r.hits.length).toBe(1);
  });
});

describe('being hit', () => {
  it('a stagger nudges and thumps, a knock-down does so harder, and nothing once he is out', () => {
    const r = rig(); r.strike(4); r.strike(4);
    expect(r.struck).toEqual([false, true]); expect(r.nudges[0]).toBeLessThan(r.nudges[1]); expect(r.nudges[1]).toBeLessThan(0.35);
    r.strike(1000); const n = r.struck.length; r.strike(10); expect(r.struck.length).toBe(n);
  });
});
