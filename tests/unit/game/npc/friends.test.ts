/** FRIENDS1: the two friends on the street. Hours and days, never hurt, the cart towed by its handle, and the switch. */
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { INTERIORS } from '@/world/interiors/defs';
import { FRIENDS_ON } from '@/game/npc/loader';
import { berserkerWhere, cartDay, cartCorners, CART_ROUND, COYOTTO_POSTS, FRIEND_LINES, Friends, losWhere, clearRound } from '@/game/npc/friends';
import { rocketOptions } from '@/entities/models/rocketPeople';
import { LOS_SPEC } from '@/textures/painters/pedFriends';
import { Cart, TOW } from '@/game/npc/friendsCart';
import { headingTo } from '@/game/npc/places';
import { DT } from '../../sim/harness';
import { realStreet, type Street } from './realstreet';

describe('who is where, when', () => {
  it('Los: the door at sunrise, about by day, COYOTTO from eight to two, nowhere after', () => {
    const want: Array<[number, string | null]> = [[5, 'door'], [7.9, 'door'], [8, 'walk'], [19.9, 'walk'], [20, 'coyotto'], [25, 'coyotto'], [1.99, 'coyotto'], [2, null], [4.9, null]];
    for (const [h, w] of want) expect(losWhere(h), `hour ${h}`).toBe(w);
  });
  it('the cart comes out on Monday, Wednesday and Saturday from ten to five, by the count of days', () => {
    expect([0, 1, 2, 3, 4, 5, 6].filter(cartDay)).toEqual([0, 2, 5]);
    expect([7, 9, 12].every(cartDay)).toBe(true);
    expect(berserkerWhere(10, 0)).toBe('cart');
    expect(berserkerWhere(16.9, 2)).toBe('cart');
    expect(berserkerWhere(17, 0)).toBe('walk');
    expect(berserkerWhere(12, 1)).toBe('walk');
    expect(berserkerWhere(21, 0)).toBe('coyotto');
    expect(berserkerWhere(0.5, 1)).toBe('coyotto');
    expect(berserkerWhere(3, 0)).toBeNull();
  });
  it('has about eight lines each, none long, and nothing about where anybody is from', () => {
    for (const who of ['los', 'berserker'] as const) {
      expect(FRIEND_LINES[who].length).toBeGreaterThanOrEqual(8);
      for (const l of [...FRIEND_LINES[who], ...FRIEND_LINES.dodge[who]]) { expect(l.length, l).toBeLessThanOrEqual(90); expect(l).not.toMatch(/turk|colomb|istanbul/i); }
    }
  });
});

describe('the cart', () => {
  it('trails its handle at one distance, through both turns of its round, without a jump, and its wheels turn with the way gone', () => {
    const path = clearRound(cartCorners(), () => false);
    const cart = new Cart(path[0], { x: 0, z: -1 });
    let gone = 0, i = 1;
    const at = { x: path[0].x, z: path[0].z }, last = { x: cart.axle.x, z: cart.axle.z }, lastAt = { x: cart.group.position.x, z: cart.group.position.z };
    let lastYaw = cart.group.rotation.y;
    for (let f = 0; f < 60 * 130; f++) {      // once round and more
      let move = DT * 1.0;
      while (move > 1e-9) { const to = path[i], d = Math.hypot(to.x - at.x, to.z - at.z), k = Math.min(1, move / Math.max(d, 1e-9)); at.x += (to.x - at.x) * k; at.z += (to.z - at.z) * k; move -= d * k; if (k === 1) i = (i + 1) % path.length; }
      cart.tow(at.x, at.z, 0);
      expect(Math.abs(Math.hypot(cart.axle.x - at.x, cart.axle.z - at.z) - TOW)).toBeLessThan(1e-6);
      expect(Math.hypot(cart.axle.x - last.x, cart.axle.z - last.z)).toBeLessThan(0.05);
      expect(Math.hypot(cart.group.position.x - lastAt.x, cart.group.position.z - lastAt.z)).toBeLessThan(0.05);
      const turned = Math.abs(Math.atan2(Math.sin(cart.group.rotation.y - lastYaw), Math.cos(cart.group.rotation.y - lastYaw)));
      expect(turned).toBeLessThan(0.08);
      // never wider than the round itself
      expect(cart.axle.x).toBeGreaterThan(CART_ROUND.x0 - 0.3); expect(cart.axle.x).toBeLessThan(CART_ROUND.x1 + 0.3);
      gone += Math.hypot(cart.axle.x - last.x, cart.axle.z - last.z);
      last.x = cart.axle.x; last.z = cart.axle.z; lastAt.x = cart.group.position.x; lastAt.z = cart.group.position.z; lastYaw = cart.group.rotation.y;
    }
    expect(gone).toBeGreaterThan(95);
    expect(cart.roll * 0.152).toBeGreaterThan(gone * 0.9);
    expect(cart.group.children).toHaveLength(3);      // three draws
    let tris = 0; cart.group.traverse((o) => { const m = o as THREE.InstancedMesh; if (m.isMesh) tris += (m.geometry.index!.count / 3) * (m.isInstancedMesh ? m.count : 1); });
    expect(tris).toBeLessThan(5000);
    console.log('cart triangles', tris);
    cart.dispose();
  });
});

function setup(hour: number, day = 0, lite = false) {
  const st = realStreet({ seed: 7, hour, at: { x: -9, z: 40 } });
  const scene = new THREE.Group(), friends = new Friends({ host: st.traffic.npcHost().cameo, record: INTERIORS.deli.door, scene, lite });
  st.npc!.friends = friends; friends.connect(st.missions);
  const step = st.step.bind(st);
  st.step = () => { step(); st.npc!.host(0, { pos: st.player, inVehicle: false, hour: st.s.hour, stars: 0, raining: false, blocked: false, day }); };
  friends.update(0, { pos: st.player, hour, day });
  return { st, friends, scene };
}
// the host's day goes in with every frame
const run = (st: Street, friends: Friends, day: number, seconds: number, each?: () => void): void => {
  for (let i = 0; i < seconds / DT; i++) { friends.update(0, { pos: st.player, hour: st.s.hour, day }); st.step(); each?.(); }
};

describe('on the street', () => {
  it('walk their round by day without a jump, one of them with the cart and his arm out to it', () => {
    const { st, friends, scene } = setup(12);
    run(st, friends, 0, 20);
    const los = friends.los.ped!, b = friends.berserker.ped!;
    expect(los, 'Los is about').toBeTruthy(); expect(b, 'Berserker is about').toBeTruthy();
    expect(friends.berserker.doing).toBe('cart');
    expect(scene.getObjectByName('berserkerCart')).toBeTruthy();
    const from = { x: los.body.pos.x, z: los.body.pos.z }, lp = { x: from.x, z: from.z }, bp = { x: b.body.pos.x, z: b.body.pos.z };
    let worst = 0, walked = 0, pulled = 0;
    run(st, friends, 0, 60, () => {
      const l = Math.hypot(los.body.pos.x - lp.x, los.body.pos.z - lp.z), c = Math.hypot(b.body.pos.x - bp.x, b.body.pos.z - bp.z);
      worst = Math.max(worst, l, c); walked += l; pulled += c;
      lp.x = los.body.pos.x; lp.z = los.body.pos.z; bp.x = b.body.pos.x; bp.z = b.body.pos.z;
      const cart = friends.cart!;
      expect(Math.abs(Math.hypot(cart.axle.x - cart.handle.x, cart.axle.z - cart.handle.z) - TOW)).toBeLessThan(1e-6);
    });
    console.log('walked', walked.toFixed(1), 'pulled', pulled.toFixed(1), 'worst step', worst.toFixed(3));
    expect(walked).toBeGreaterThan(30); expect(pulled).toBeGreaterThan(30); expect(worst).toBeLessThan(0.3);
    st.traffic.dispose(); friends.dispose();
    expect(scene.getObjectByName('berserkerCart')).toBeUndefined();
  }, 900000);

  it('takes the cart round both turns without being pushed along by it', () => {
    const { st, friends } = setup(12);
    run(st, friends, 0, 20);
    const b = friends.berserker.ped!, bp = { x: b.body.pos.x, z: b.body.pos.z };
    let way = 0, worst = 0, z0 = 999, z1 = -999;
    run(st, friends, 0, 130, () => {
      const c = Math.hypot(b.body.pos.x - bp.x, b.body.pos.z - bp.z); way += c; worst = Math.max(worst, c); bp.x = b.body.pos.x; bp.z = b.body.pos.z;
      z0 = Math.min(z0, bp.z); z1 = Math.max(z1, bp.z);
    });
    console.log('round', way.toFixed(1), worst.toFixed(3), z0.toFixed(1), z1.toFixed(1));
    expect(way).toBeGreaterThan(110); expect(way).toBeLessThan(145); expect(worst).toBeLessThan(0.1);
    expect(z0).toBeLessThan(CART_ROUND.z0 + 0.5); expect(z1).toBeGreaterThan(CART_ROUND.z1 - 0.5);
    st.traffic.dispose(); friends.dispose();
  }, 900000);

  it('can be led somewhere by a job: waits when told, reports arriving, shows its screens, and goes back to his day', () => {
    const { st, friends } = setup(19);      // no cart hour
    run(st, friends, 1, 5);
    friends.book();
    st.player.x = -9; st.player.z = 40;
    const host = (friends as unknown as { o: { host: { seen?(): boolean } } }).o.host;
    host.seen = () => false;
    for (let i = 0; i < 40 && !(friends.berserker.doing === 'cart' && friends.cart); i++) run(st, friends, 1, 3);
    const b = friends.berserker.ped!;
    expect(friends.cart, 'out with the cart although it is evening').toBeTruthy();
    expect(friends.cart!.screen).toBeInstanceOf(THREE.MeshBasicMaterial);
    const goal = { x: b.body.pos.x, z: b.body.pos.z > 40 ? b.body.pos.z - 9 : b.body.pos.z + 9 };
    expect(friends.goTo(goal)).toBe(true);
    friends.halt(true); run(st, friends, 1, 1);
    const at = { x: b.body.pos.x, z: b.body.pos.z };
    run(st, friends, 1, 4);
    expect(Math.hypot(b.body.pos.x - at.x, b.body.pos.z - at.z), 'waiting').toBeLessThan(0.1);
    expect(friends.arrived).toBe(false);
    friends.halt(false); run(st, friends, 1, 20);
    expect(friends.arrived).toBe(true);
    expect(Math.hypot(b.body.pos.x - goal.x, b.body.pos.z - goal.z)).toBeLessThan(0.6);
    friends.release(); run(st, friends, 1, 3);
    expect(friends.arrived).toBe(false);
    expect(friends.berserker.doing).not.toBe('led');
    st.traffic.dispose(); friends.dispose();
  }, 900000);

  it('no cart on the other days, or on a phone', () => {
    for (const [day, lite] of [[1, false], [0, true]] as const) {
      const { st, friends } = setup(12, day, lite);
      run(st, friends, day, 90);
      expect(friends.berserker.doing).toBe('walk');
      expect(friends.cart).toBeNull();
      st.traffic.dispose(); friends.dispose();
    }
  }, 900000);

  it('are outside COYOTTO in the evening, and never come, go or change where the player is looking', () => {
    const { st, friends } = setup(21);
    const host = (friends as unknown as { o: { host: { seen?(at: { x: number; z: number }): boolean } } }).o.host;
    st.player.x = -9; st.player.z = 130;
    let looking = true; host.seen = () => looking;
    run(st, friends, 0, 5);
    expect(friends.los.ped).toBeNull(); expect(friends.berserker.ped).toBeNull();
    looking = false; run(st, friends, 0, 5);
    const los = friends.los.ped!, b = friends.berserker.ped!;
    expect(Math.hypot(los.body.pos.x - COYOTTO_POSTS.los.x, los.body.pos.z - COYOTTO_POSTS.los.z)).toBeLessThan(0.6);
    expect(Math.hypot(b.body.pos.x - COYOTTO_POSTS.berserker.x, b.body.pos.z - COYOTTO_POSTS.berserker.z)).toBeLessThan(0.6);
    looking = true; st.s.hour = 3; run(st, friends, 0, 5);
    expect(st.traffic.peds).toContain(los);
    looking = false; run(st, friends, 0, 3);
    expect(friends.los.ped).toBeNull(); expect(friends.berserker.ped).toBeNull();
    expect(st.traffic.peds).not.toContain(los);
    st.traffic.dispose(); friends.dispose();
  }, 900000);

  it('cannot be hurt, frightened or cast, and have a word on the action key', () => {
    const { st, friends } = setup(21);
    st.player.x = -9; st.player.z = 130;
    run(st, friends, 0, 8);
    for (const f of friends.all) {
      const p = f.ped!;
      expect(p.unhurtable).toBe(true); expect(p.isFree).toBe(false);
      expect(st.npc!.affiliationOf(p)).toBeNull();
      p.hitBy({ x: p.body.pos.x + 1, z: p.body.pos.z }, 'heavy', 500);
      p.flee({ x: p.body.pos.x + 1, z: p.body.pos.z }, 5);
      expect(p.state).not.toBe('fleeing'); expect(p.state).not.toBe('down');
    }
    run(st, friends, 0, 8);
    const p = friends.los.ped!, at = { x: p.body.pos.x - 1.2, z: p.body.pos.z };
    expect(st.npc!.talk(at, Math.PI / 2)).toBe(true);
    expect(st.missions.hud.subWho).toBe('Los');
    expect(FRIEND_LINES.los).toContain(st.missions.hud.subText);
    st.traffic.dispose(); friends.dispose();
  }, 900000);

  it('REVIEW7: with both in reach, the nearer one has the word', () => {
    const { st, friends } = setup(21);
    st.player.x = -9; st.player.z = 130;
    run(st, friends, 0, 8);
    const b = friends.berserker.ped!.body.pos, l = friends.los.ped!.body.pos;
    // stood by Berserker, facing him, with Los a step behind him
    const k = 0.9 / Math.hypot(l.x - b.x, l.z - b.z), at = { x: b.x - (l.x - b.x) * k, z: b.z - (l.z - b.z) * k };
    expect(Math.hypot(l.x - at.x, l.z - at.z)).toBeLessThan(2.6);
    expect(st.npc!.talk(at, headingTo(l.x - b.x, l.z - b.z))).toBe(true);
    expect(FRIEND_LINES.berserker).toContain(st.missions.hud.subText);
    st.traffic.dispose(); friends.dispose();
  }, 900000);

  it('the switch: off outside a hosted build', () => { expect(FRIENDS_ON).toBe(false); });
});

describe('himself or not yet', () => {
  it('a body still on its way is asked for and waited for, however long; with no realistic people there is nothing to wait for', () => {
    const ready = (Friends.prototype as unknown as { bodyReady(f: { spec: typeof LOS_SPEC }): boolean }).bodyReady, was = rocketOptions.want, asked: string[] = [];
    try {
      rocketOptions.want = (n) => { asked.push(n); };
      if (FRIENDS_ON) { for (let i = 0; i < 5000; i++) expect(ready({ spec: LOS_SPEC })).toBe(false); expect(asked[0]).toBe('LosFiesta_Male'); }
      rocketOptions.want = undefined; expect(ready({ spec: LOS_SPEC })).toBe(true);
    } finally { rocketOptions.want = was; }
  });
});
