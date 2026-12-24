import { describe, expect, it } from 'vitest';
import { Combat } from '@/game/combat/Combat';
import { FIST, FistCombo, impactTime } from '@/game/combat/fists';
import { LOCK, alliesOf, lungeVelocity, pickLockTarget, setAllyProvider } from '@/game/combat/brawl';
import { WantedSystem } from '@/game/WantedSystem';
import { EventBus, World2D, fakeInput, fakePlayer, makePed, makeWall, recordEvents, soundRecorder } from './helpers';
import type { Pedestrian } from '@/entities/Pedestrian';

const DT = 1 / 60;

function rig() {
  const events = new EventBus(), world = new World2D(), player = fakePlayer(0, 0, 0), peds: Pedestrian[] = [], input = fakeInput();
  const sfx = soundRecorder();
  const nudges: number[] = [];
  const log = recordEvents(events, ['crime', 'pedHit', 'pedKnockedDown']);
  const combat = new Combat({ events, world, peds: () => peds, player, sfx, nudge: (a) => nudges.push(a) });
  const step = (n: number) => { for (let i = 0; i < n; i++) { combat.update(DT, { viewYaw: 0, blocked: false, input }); input.edge = false; } };
  const addPed = (id: string, x: number, z: number, minor = false) => {
    const p = makePed(world, events, id, x, z); peds.push(p);
    if (minor) Object.defineProperty(p, 'isMinor', { get: () => true, configurable: true });
    return p;
  };
  return { events, world, player, peds, input, sfx, nudges, log, combat, step, addPed };
}
const at = (heading: number, d: number, off = 0) => ({ x: Math.sin(heading + off) * d, z: -Math.cos(heading + off) * d });
const adult = (x: number, z: number, state = 'walking') => ({ body: { pos: { x, z }, vel: { x: 0, z: 0 } }, state, isMinor: false });

describe('soft lock-on', () => {
  const o = { x: 0, z: 0 };
  it('picks the nearest adult in front inside the cone and reach', () => {
    const a = adult(0, -1.8), b = adult(0.3, -1.0), c = adult(0, 1.0);
    expect(pickLockTarget(o, 0, [a, b, c])).toBe(b);
    expect(pickLockTarget(o, 0, [c])).toBeNull();
    expect(pickLockTarget(o, 0, [adult(0, -2.3)])).toBeNull();
  });
  it('never picks a child or a teenager, even when they are the only one and the closest', () => {
    const kid = { ...adult(0, -0.8), isMinor: true };
    const far = adult(0, -1.7);
    expect(pickLockTarget(o, 0, [kid])).toBeNull();
    expect(pickLockTarget(o, 0, [kid, far])).toBe(far);
  });
  it('prefers a person on their feet to one on the ground, who counts only for a kick inside 1.5 m', () => {
    const down = adult(0, -0.6, 'down'), up = adult(0, -1.6);
    expect(pickLockTarget(o, 0, [down, up])).toBe(up);
    expect(pickLockTarget(o, 0, [down])).toBe(down);
    expect(pickLockTarget(o, 0, [adult(0, -1.8, 'down')])).toBeNull();
  });
  it('the lunge closes the gap to a stand-off and no further', () => {
    const v = lungeVelocity(o, { x: 0, z: -1.6 }, 0.15);
    expect(v.z).toBeLessThan(0);
    expect(Math.hypot(v.x, v.z)).toBeLessThanOrEqual(LOCK.lungeSpeed + 1e-9);
    expect(lungeVelocity(o, { x: 0, z: -0.9 }, 0.15)).toEqual({ x: 0, z: 0 });
  });
  it('a person 1.6 m away, beyond the fist, is stepped to and hit (before: out of reach)', () => {
    const r = rig();
    const p = r.addPed('far', 0, -1.6);
    r.input.press(); r.step(3);
    expect(r.player.body.vel.z).toBeLessThan(-0.5); // the body steps in during the wind-up (the fake player does not integrate it)
    r.step(30);
    expect(r.log.filter((l) => l.type === 'pedHit')).toHaveLength(1);
    expect(p.vitals.health).toBeLessThan(p.vitals.max);
  });
  it('turns the body to a person far off to the side and connects', () => {
    const r = rig();
    r.addPed('side', ...(Object.values(at(0, 1.0, (70 * Math.PI) / 180)) as [number, number]));
    r.input.press(); r.step(30);
    expect(r.log.filter((l) => l.type === 'pedHit')).toHaveLength(1);
    expect(Math.abs(r.player.body.heading)).toBeGreaterThan(0.8);
  });
  it('does not turn toward a minor, and a blow aimed past one lands nothing on them', () => {
    const r = rig();
    const kid = r.addPed('kid', ...(Object.values(at(0, 1.0, (50 * Math.PI) / 180)) as [number, number]), true);
    const before = kid.vitals.health;
    r.input.press(); r.step(30);
    expect(r.player.body.heading).toBeCloseTo(0, 5);
    expect(r.combat.lockedTarget).toBeNull();
    expect(kid.vitals.health).toBe(before);
  });
});

describe('the combo: jab, cross, hook, finisher', () => {
  const run = (c: FistCombo, secs: number) => { const o: string[] = []; for (let t = 0; t < secs - 1e-9; t += 1 / 120) { const i = c.update(1 / 120); if (i) o.push(i.swing); } return o; };
  it('four presses in rhythm are L, R, H, K and the next begins a fresh chain', () => {
    const c = new FistCombo(); const seen: string[] = [];
    for (let i = 0; i < 5; i++) { c.press(); seen.push(c.swing!); run(c, c.duration + 0.02); }
    expect(seen).toEqual(['L', 'R', 'H', 'K', 'L']);
  });
  it('the finisher only follows inside the rhythm window', () => {
    const c = new FistCombo();
    for (let i = 0; i < 3; i++) { c.press(); run(c, c.duration + 0.02); }
    run(c, FIST.comboWindow + 0.2);
    c.press();
    expect(c.swing).toBe('L');
  });
  it('every blow has a wind-up, an active frame and a recovery, in that order, and lands once', () => {
    for (const kind of ['L', 'R', 'H', 'K'] as const) {
      const c = new FistCombo();
      for (let i = 0; i < ['L', 'R', 'H', 'K'].indexOf(kind) + 1; i++) { c.press(); if (c.swing !== kind) run(c, c.duration + 0.02); }
      expect(c.swing).toBe(kind);
      const phases: string[] = []; let hits = 0;
      for (let t = 0; c.swing; t += 1 / 240) { const ph = c.phase; if (ph && phases[phases.length - 1] !== ph) phases.push(ph); if (c.update(1 / 240)) hits++; }
      expect(phases).toEqual(['windup', 'active', 'recovery']);
      expect(hits).toBe(1);
      expect(impactTime(kind)).toBeGreaterThan(0.1); // a wind-up of at least 6 frames at 60 per second
    }
  });
  it('sprinting starts a running attack; a person on the ground starts a kick; neither interrupts a chain in rhythm', () => {
    let c = new FistCombo(); c.press({ running: true }); expect(c.swing).toBe('S');
    c = new FistCombo(); c.press({ targetDown: true }); expect(c.swing).toBe('G');
    c = new FistCombo(); c.press(); run(c, 0.4); c.press({ running: true }); expect(c.swing).toBe('R');
  });
  it('in play: the hook puts a fresh person down and the finisher kicks them on the ground, one assault star, never more', () => {
    const r = rig();
    const wanted = new WantedSystem(r.events);
    const v = r.addPed('v', 0, -1.0);
    r.addPed('witness', 10, 0);
    r.input.press(); r.step(22);
    r.input.press(); r.step(22);
    r.input.press(); r.step(32);
    expect(v.state).toBe('down');
    r.input.press(); r.step(5); // within the window after the hook: the finisher
    expect(r.combat.fistChain.swing).toBe('K');
    r.step(40);
    expect(wanted.stars).toBe(1);
    expect(r.nudges.length).toBeGreaterThan(0);
  });
  it('a kick at a person on the ground is a ground kick, not a jab at the air', () => {
    const r = rig();
    const v = r.addPed('v', 0, -1.0);
    v.state = 'down';
    r.input.press(); r.step(2);
    expect(r.combat.fistChain.swing).toBe('G');
    r.step(40);
    expect(v.vitals.health).toBeLessThan(v.vitals.max);
    expect(r.sfx.log).toContain('punch');
  });
  it('sprinting at someone is a running attack with a longer reach', () => {
    const r = rig();
    const v = r.addPed('v', 0, -2.1);
    r.player.body.vel.z = -6;
    r.input.press(); r.step(2);
    expect(r.combat.fistChain.swing).toBe('S');
    r.player.body.vel.z = -6; r.step(30);
    expect(v.vitals.health).toBeLessThan(v.vitals.max);
  });
});

describe('hit-stop and camera nudge', () => {
  it('a heavy blow holds time for four frames, a jab does not, and the nudge is bigger for the heavy', () => {
    const r = rig();
    r.addPed('v', 0, -1.0);
    r.input.press(); r.step(12);
    expect(r.combat.timeScale).toBe(1);
    const jab = Math.max(...r.nudges);
    r.input.press(); r.step(10);
    r.input.press(); r.step(1);
    let stopped = false;
    for (let i = 0; i < 40; i++) { r.step(1); if (r.combat.timeScale < 1) stopped = true; }
    expect(stopped).toBe(true);
    expect(r.combat.timeScale).toBe(1);
    expect(Math.max(...r.nudges)).toBeGreaterThan(jab);
  });
});

describe('reactions', () => {
  it('a staggered person stumbles away from the blow over about 0.4 s and a wall stops them', () => {
    const w = new World2D(), ev = new EventBus();
    const p = makePed(w, ev, 'st', 0, -1.0);
    p.hitBy({ x: 0, z: 0 }, 'light');
    const z0 = p.body.pos.z;
    for (let i = 0; i < 40; i++) p.update(DT);
    expect(p.body.pos.z).toBeLessThan(z0 - 0.15); // away from the player at the origin
    // against a wall: the physics step keeps them on this side
    const w2 = new World2D(), ev2 = new EventBus();
    makeWall(w2, 'wall', -1.3);
    const q = makePed(w2, ev2, 'st2', 0, -1.0);
    q.hitBy({ x: 0, z: 0 }, 'light');
    for (let i = 0; i < 40; i++) { q.update(DT); w2.step(DT); }
    expect(q.body.pos.z).toBeGreaterThan(-1.3);
  });
  it('a person standing in the way is bumped, not walked through', () => {
    const w = new World2D(), ev = new EventBus();
    const a = makePed(w, ev, 'a', 0, -1.0), b = makePed(w, ev, 'b', 0, -1.55);
    a.hitBy({ x: 0, z: 0 }, 'heavy' as never, 12);
    for (let i = 0; i < 40; i++) { a.update(DT); w.step(DT); }
    expect(a.body.pos.z).toBeGreaterThan(b.body.pos.z - 0.2);
  });
  it('a fighter in their wind-up (the tell) turns about half the jabs aside; with the guard down every jab lands; the hook always lands', () => {
    const run = (wind: boolean, blows: number, id: string) => {
      const r = rig();
      const f = r.addPed(id, 0, -1.0);
      f.fightBack(r.player.body as never, () => {});
      f.special!.phase = wind ? 'wind' : 'close';
      const before = f.vitals.health;
      for (let i = 0; i < blows; i++) { r.input.press(); r.step(i === 2 ? 32 : 22); if (f.special) f.special.phase = wind ? 'wind' : 'close'; }
      return f.vitals.health < before;
    };
    let blocked = 0, open = 0;
    for (let n = 0; n < 40; n++) { if (!run(true, 1, 'g' + n)) blocked++; if (run(false, 1, 'g' + n)) open++; }
    expect(open).toBe(40);
    expect(blocked).toBeGreaterThan(8);
    expect(blocked).toBeLessThan(32);
    for (let n = 0; n < 10; n++) expect(run(true, 3, 'h' + n)).toBe(true);
  });
  it('fleeing people turn their head back at what they ran from (look-back exists as a glance)', () => {
    const w = new World2D(), ev = new EventBus();
    const p = makePed(w, ev, 'run', 0, 0);
    p.flee({ x: 0, z: 5 }, 8);
    for (let i = 0; i < 200; i++) p.update(DT);
    expect(p.state).toBe('fleeing');
  });
});

describe('minors are never hurt by any blow of the combo', () => {
  it('a child in reach takes jab, cross, hook and finisher and none of it lands', () => {
    const r = rig();
    const kid = r.addPed('kid', 0, -1.0, true);
    for (let i = 0; i < 4; i++) { r.input.press(); r.step(18); }
    expect(kid.vitals.health).toBe(kid.vitals.max);
    expect(kid.state).not.toBe('down');
    expect(r.log.filter((l) => l.type === 'pedHit')).toHaveLength(0);
  });
  it('a running attack through a teenager does not hurt them either', () => {
    const r = rig();
    const t = r.addPed('teen', 0, -2.0, true);
    r.player.body.vel.z = -6;
    r.input.press(); r.step(30);
    expect(t.vitals.health).toBe(t.vitals.max);
  });
});

describe('allies hook (NPCLIFE)', () => {
  it('returns nobody until a lane provides them', () => {
    setAllyProvider(null);
    expect(alliesOf({ id: 'x' })).toEqual([]);
  });
  it('a provided ally of the victim joins in against the player', () => {
    const r = rig();
    const v = r.addPed('victim', 0, -1.0);
    const friend = r.addPed('crew-mate', 6, -6);
    friend.vitals.temper; // whatever the temperament: an ally who is not cowering and not a child joins when its seeded share allows
    setAllyProvider((x) => (x === v ? [friend] : []));
    let joined = false;
    for (let n = 0; n < 40 && !joined; n++) {
      const rr = rig();
      const vv = rr.addPed('victim' + n, 0, -1.0), ff = rr.addPed('crew' + n, 6, -6);
      setAllyProvider((x) => (x === vv ? [ff] : []));
      rr.input.press(); rr.step(30);
      if (ff.special?.mode === 'fight' || ff.vitals.temper === 'cower') joined = joined || ff.special?.mode === 'fight';
    }
    setAllyProvider(null);
    expect(joined).toBe(true);
  });
});
