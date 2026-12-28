/** FRIENDS3: "Golden Hour". The offer, every step, sunset, giving up, a load, New game, the shorter second time, and the picture's tone curve. */
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { INTERIORS } from '@/world/interiors/defs';
import { Friends } from '@/game/npc/friends';
import { DELI, nextCartDay, offerOpen, PRINT_ITEM, SHOOT_FLAG, SHOOT_LINES, START, WALLS } from '@/game/npc/friendsShoot';
import { filmic } from '@/game/npc/friendsPhoto';
import { DT } from '../../sim/harness';
import { realStreet } from './realstreet';

function setup(hour = 14, day = 0, lite = false) {
  const st = realStreet({ seed: 7, hour, at: { x: -9, z: 40 } });
  const scene = new THREE.Group(), friends = new Friends({ host: st.traffic.npcHost().cameo, record: INTERIORS.deli.door, scene, lite });
  const bag = { got: [] as string[], itemCount: (id: string) => bag.got.filter((i) => i === id).length, giveItem: (id: string) => { bag.got.push(id); } };
  st.npc!.friends = friends; friends.connect(st.missions, bag);
  (friends.host as { seen?: () => boolean }).seen = () => false;
  // Los is left out of it: on the same pavement he would now and then take the word meant for Berserker
  const ready = friends.bodyReady.bind(friends);
  friends.bodyReady = (f) => f.key !== 'los' && ready(f);
  const day_ = { n: day };
  const run = (seconds: number, each?: () => boolean | void): void => {
    for (let i = 0; i < seconds / DT; i++) { st.step(); friends.update(0, { pos: st.player, hour: st.s.hour, day: day_.n }); if (each?.() === true) return; }
  };
  const to = (x: number, z: number): void => { st.player.x = x; st.player.z = z; };
  const beside = (): void => { const b = friends.berserker.ped!.body.pos; to(b.x - 0.6, b.z); };
  const talk = (): boolean => st.npc!.talk(st.player, Math.PI / 2);
  /** out with the cart and offered */
  const meet = (): void => {
    run(40, () => !!friends.cart);
    expect(friends.berserker.doing).toBe('cart');
    beside(); run(0.1);
  };
  const take = (): void => { meet(); expect(talk()).toBe(true); run(2); beside(); expect(talk()).toBe(true); run(0.1); };
  const shot: number[] = [];
  if (friends.shoot) friends.shoot.draw = (s) => { shot.push(s.subject.x); return null; };
  const close = (): void => { st.traffic.dispose(); friends.dispose(); };
  return { st, friends, scene, bag, run, to, beside, talk, meet, take, shot, day: day_, close };
}
type Rig = ReturnType<typeof setup>;

/** the pull, the way a player does it: walk ahead, clear each thing when he stops at it */
function pull(r: Rig, to: 'first' | 'again'): { stops: string[]; seconds: number } {
  const { friends, st, run } = r, w = WALLS[to], stops: string[] = [];
  let t = 0;
  run(400, () => {
    t += DT;
    const job = friends.shoot!.run!;
    if (st.missions.hud.step > (to === 'first' ? 3 : 1)) return true;
    const b = friends.berserker.ped!.body.pos;
    const o = job.obstacles.find((q) => !q.done);
    if (o && o.said) {
      stops.push(o.kind);
      if (o.kind === 'person') { r.to(o.at.x - 1, o.at.z); expect(r.talk()).toBe(true); } else r.to(o.at.x, o.at.z);
    } else r.to(b.x - 2.5, b.z);      // alongside, out of the way
    return false;
  });
  const b = friends.berserker.ped!.body.pos;
  expect(Math.hypot(b.x - w.way[w.way.length - 1].x, b.z - w.way[w.way.length - 1].z), 'at the wall').toBeLessThan(0.8);
  return { stops, seconds: t };
}

function finishUp(r: Rig, to: 'first' | 'again'): void {
  const w = WALLS[to];
  r.to(w.cross.x, w.cross.z);
  r.run(8, () => r.friends.shoot!.run === null);
}

describe('small parts', () => {
  it('is offered from one to five, names the next cart day, and tone maps black to black and light to white', () => {
    expect([12.9, 13, 16.9, 17].map(offerOpen)).toEqual([false, true, true, false]);
    expect([0, 1, 2, 3, 5, 6].map(nextCartDay)).toEqual(['Wednesday', 'Wednesday', 'Saturday', 'Saturday', 'Monday', 'Monday']);
    expect(filmic([0, 0, 0], 1.05)[0]).toBeLessThan(0.01);
    const mid = filmic([0.18, 0.18, 0.18], 1.05)[1];
    expect(mid).toBeGreaterThan(0.3); expect(mid).toBeLessThan(0.65);
    expect(filmic([30, 30, 30], 1.05)[0]).toBeGreaterThan(0.95);
  });
});

describe('the job', () => {
  it('runs from the pitch to the paid print: battery, pull past three things, the tape, the picture', () => {
    const r = setup(14), { friends, st, run, to } = r, shoot = friends.shoot!;
    r.meet();
    expect(r.talk()).toBe(true);
    expect(st.missions.hud.subText).toBe(SHOOT_LINES.pitch);
    expect(st.missions.isActive, 'a pitch is not yet a job').toBe(false);
    run(2); r.beside(); r.talk(); run(0.2);
    expect(st.missions.isActive).toBe(true);
    expect(st.missions.hud.title).toBe('Golden Hour');
    let t = 0;
    to(DELI.x, DELI.z); run(0.5);
    expect(st.missions.hud.step).toBe(2);
    to(START.x - 2, START.z); run(0.5);
    expect(st.missions.hud.step).toBe(3);
    expect(shoot.run!.obstacles.map((o) => o.kind)).toEqual(['bags', 'barrier', 'person']);
    const p = pull(r, 'first');
    expect(p.stops).toEqual(['bags', 'barrier', 'person']);
    expect(r.scene.getObjectByName('shootCross')).toBeTruthy();
    console.log('pull seconds', p.seconds.toFixed(1));
    t = p.seconds;
    expect(t, 'fits between five and sunset').toBeLessThan(130);
    const cash = st.purse.cash;
    finishUp(r, 'first');
    expect(shoot.run).toBeNull();
    expect(st.missions.isActive).toBe(false);
    expect(st.purse.cash - cash).toBe(120);
    expect(r.bag.got).toEqual([PRINT_ITEM]);
    expect(r.shot).toHaveLength(1);
    expect(st.missions.story.has(SHOOT_FLAG)).toBe(true);
    expect(st.missions.serialize().completed).toEqual([]);
    // not twice the same day
    r.beside(); r.talk(); expect(shoot.tally.pitched).toBe(1);
    r.close();
    expect(r.scene.children).toHaveLength(0);
  }, 900000);

  it('the second time is shorter: the other wall, no errand, one thing in the way, less money', () => {
    const r = setup(14, 2), { friends, st, run } = r, shoot = friends.shoot!;
    st.missions.story.set(SHOOT_FLAG);
    r.meet(); r.talk();
    expect(st.missions.hud.subText).toBe(SHOOT_LINES.pitchAgain);
    run(2); r.beside(); r.talk(); run(0.2);
    expect(st.missions.hud.steps).toBe(3);
    const p = pull(r, 'again');
    expect(p.stops).toEqual(['bags']);
    expect(p.seconds).toBeLessThan(70);
    const cash = st.purse.cash;
    finishUp(r, 'again');
    expect(shoot.tally.done).toBe(1);
    expect(st.purse.cash - cash).toBe(80);
    r.close();
  }, 900000);

  it('he waits when left more than forty metres behind', () => {
    const r = setup(14, 0), { friends, st, run, to } = r;
    st.missions.story.set(SHOOT_FLAG);
    r.take();
    to(-20, 110); run(3);
    const b = friends.berserker.ped!.body.pos, at = { x: b.x, z: b.z };
    expect(st.missions.hud.subText).toBe(SHOOT_LINES.wait);
    run(4);
    expect(Math.hypot(b.x - at.x, b.z - at.z)).toBeLessThan(0.1);
    r.beside(); to(b.x - 3, b.z); run(4);
    expect(Math.hypot(b.x - at.x, b.z - at.z)).toBeGreaterThan(1);
    r.close();
  }, 900000);

  it('sunset ends it, kindly, with no retry, and it can be offered another day', () => {
    const r = setup(16, 0), { friends, st, run } = r, shoot = friends.shoot!;
    r.take();
    st.s.hour = 19.49; run(0.2);
    st.s.hour = 19.55; run(0.5);
    expect(st.missions.isFailed).toBe(true);
    expect(st.missions.hud.toast).toContain('We go again Wednesday');
    run(6);
    expect(shoot.run).toBeNull();
    expect(st.missions.isFailed).toBe(false);
    expect(st.missions.retry(19.6)).toBe(false);
    expect(shoot.tally.failed).toBe(1);
    r.to(-20, 180); run(1);
    expect(r.scene.getObjectByName('shootBags')).toBeUndefined();
    expect(friends.berserker.doing).not.toBe('led');
    expect(st.missions.story.has(SHOOT_FLAG)).toBe(false);
    r.close();
  }, 900000);

  it('giving it up, a load in the middle and New game all drop it and leave nothing behind', () => {
    for (const how of ['abandon', 'load', 'new'] as const) {
      const r = setup(14, 0), { friends, st, run } = r, shoot = friends.shoot!;
      r.take();
      const to = how === 'abandon' ? DELI : START;
      r.to(to.x, to.z); run(1);
      if (how === 'abandon') st.missions.abandon();
      else { st.missions.restore({ v: 1, completed: [], cash: 0 }); if (how === 'new') st.missions.story.reset(); }
      run(1);
      expect(shoot.run, how).toBeNull();
      expect(shoot.tally.withdrawn, how).toBe(1);
      expect(st.missions.isActive).toBe(false);
      expect(st.missions.hud.carrying).toBe('');
      expect(friends.berserker.doing, how).not.toBe('led');
      expect(st.missions.statusOf('street:golden:0')).toBeNull();
      // and it can be asked for again
      run(3); r.beside(); expect(r.talk()).toBe(true);
      expect(shoot.tally.pitched).toBe(2);
      r.close();
    }
  }, 900000);

  it('REVIEW7: a save from before the shoot, loaded the same day, gets the offer back', () => {
    const r = setup(14), { friends, st, run } = r, shoot = friends.shoot!;
    r.take();
    r.to(DELI.x, DELI.z); run(0.5);
    r.to(START.x - 2, START.z); run(0.5);
    pull(r, 'first');
    finishUp(r, 'first');
    expect(shoot.tally.done).toBe(1);
    st.missions.restore({ v: 1, completed: [], cash: 0 });
    r.to(-30, 150); run(1);      // well clear: he goes back to his round
    run(150, () => friends.berserker.doing === 'cart');
    r.beside(); run(0.1);
    expect(r.talk()).toBe(true);
    expect(st.missions.hud.subText).toBe(SHOOT_LINES.pitch);
    run(2); r.beside(); r.talk(); run(2);
    expect(st.missions.isActive).toBe(true);
    expect(friends.berserker.doing, 'the old hand-back does not take him off the new job').toBe('led');
    run(50);
    expect(friends.berserker.doing).toBe('led');
    r.close();
  }, 900000);

  it('is not offered on foot without the cart, out of hours, or on a phone', () => {
    const late = setup(17.5, 0);
    late.run(5);
    expect(late.friends.shoot!.talk()).toBe(false);
    late.close();
    const phone = setup(14, 0, true);
    expect(phone.friends.shoot).toBeNull();
    phone.close();
    const r = setup(14, 1);
    r.run(30);
    expect(r.friends.cart).toBeNull();
    expect(r.friends.shoot!.talk()).toBe(false);
    r.close();
  }, 900000);
});
