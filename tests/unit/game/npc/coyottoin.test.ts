import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { BARTENDER_LINES, DOG2_LINES, DOOR_OPEN_LINES, INSIDE_LINES, LALILA_LINES, LALILA_NAME, WC_LINES } from '@/game/npc/coyottoInLines';
import { BAR_PLACES, BarFolk, WC_WHO, WcFolk } from '@/game/npc/coyottoInFolk';
import { BISCUIT_LOOK, BarDogs, Dog, FOLLOW_METRES, LALILA_LOOK, PET_HEAL, dogBody } from '@/game/npc/lalila';
import { CROWD } from '@/game/npc/crowd/crowdData';
import { COYOTTOIN_ON } from '@/game/npc/crowd/crowd';
import { BAR, LALILA_HOME, ROOM, SPIN_FRONT, WC, barSolids } from '@/world/interiors/coyotto/config';
import { WC_PLACES } from '@/world/interiors/coyotto/wc';
import type { Spot, SpotApi } from '@/world/interiors/rooms';
import { World2D } from '@/physics/World2D';

// the street crowd's own list (tests/unit/game/npc/crowd.test.ts)
const FORBIDDEN = /\b(fag\w*|dyke|trann\w*|queer\w*|homo\w*|shemale|bum|bums|hobo|wino|junkie|addict\w*|crack cocaine|meth|dope|weed|high as|drunk|crazy|psycho|lazy|dirty|filthy|smelly|fat|ugly|midget|cripple|retard\w*|illegal alien|ghetto|beggar|freak|sissy|butch)\b/i;
const LINES = [...INSIDE_LINES, ...BARTENDER_LINES, ...WC_LINES, ...LALILA_LINES, ...DOG2_LINES, ...DOOR_OPEN_LINES];
const mat = new THREE.MeshBasicMaterial();
const materials = { get: () => mat, awning: () => mat, sign: () => mat, carPaint: () => mat, setNight: () => undefined } as never;

const make = (origin: { x: number; z: number }, at = { x: 0, z: 5 }, hour = 22) => {
  const world = new World2D(), said: string[] = [], spots: Spot[] = [], group = new THREE.Group();
  const player = { id: 'player', kind: 'player' as const, shape: { kind: 'circle' as const, r: 0.3 }, pos: { x: origin.x + at.x, z: origin.z + at.z }, vel: { x: 0, z: 0 }, heading: 0, mass: 80 };
  world.addBody(player);
  const deps = { world, materials, getHour: () => hour, fx: { fade: () => undefined, wait: () => undefined, say: (t: string) => said.push(t) } };
  let healed = 0;
  const api = { say: (t: string) => said.push(t), eat: (n: number) => { healed += n; } } as unknown as SpotApi;
  const here = (): { x: number; z: number } => ({ x: player.pos.x - origin.x, z: player.pos.z - origin.z });
  return { deps, said, spots, group, player, api, here, healed: () => healed };
};

describe('the words inside Coyotto', () => {
  it('has at least 24 friendly lines, none repeated, none of them about who anybody is', () => {
    expect(INSIDE_LINES.length).toBeGreaterThanOrEqual(24);
    expect(new Set(LINES).size).toBe(LINES.length);
    for (const l of LINES) { expect(l, l).not.toMatch(FORBIDDEN); expect(l.length, l).toBeLessThanOrEqual(120); }
  });
  it('is off without a hosted build', () => { expect(COYOTTOIN_ON).toBe(false); });
});

describe('not walked through (REVIEW9)', () => {
  it('eases the player off a dog at rest and off somebody standing, without making a body of either', () => {
    const t = make(ROOM.origin, { x: LALILA_HOME.x + 0.1, z: LALILA_HOME.z });
    const folk = new BarFolk(t.deps, t.group, t.spots), dogs = new BarDogs(t.deps, t.group, t.spots);
    folk.enter(); dogs.enter();
    for (let c = 0; c < 2; c += 0.05) { folk.update(c, 0.05, t.here()); dogs.update(c, 0.05, t.here()); }
    expect(Math.hypot(t.here().x - LALILA_HOME.x, t.here().z - LALILA_HOME.z)).toBeGreaterThan(0.5);
    const p = BAR_PLACES.find((q, i) => i > 0 && q.kind === 'stand')!;
    t.player.pos.x = ROOM.origin.x + p.x + 0.05; t.player.pos.z = ROOM.origin.z + p.z;
    folk.update(2, 0.05, t.here());
    expect(Math.hypot(t.here().x - p.x, t.here().z - p.z)).toBeGreaterThan(0.55);
    expect([...t.deps.world.bodies()].filter((b) => b.kind !== 'player')).toHaveLength(0);
    folk.leave(); dogs.leave();
  });
});

describe('the crowd inside', () => {
  it('is the street crowd, each of them once, the sitters in trousers', () => {
    const who = [...BAR_PLACES.map((p) => p.who), ...WC_WHO];
    expect(new Set(who).size).toBe(who.length);
    for (const p of BAR_PLACES) { expect(CROWD[p.who]).toBeTruthy(); if (p.kind !== 'stand') expect(CROWD[p.who].spec.bottom.kind).not.toBe('skirt'); }
    for (const p of BAR_PLACES) expect(barSolids().some(([x, z, w, d]) => Math.abs(p.x - x) < w / 2 && Math.abs(p.z - z) < d / 2), `${p.who} stands in the bar`).toBe(false);
  });

  it('comes in one a frame, in twos, with a bartender; the regular spins from the customers side, then the bartender from behind', () => {
    const t = make(ROOM.origin);
    const folk = new BarFolk(t.deps, t.group, t.spots);
    folk.enter();
    let clock = 0;
    const run = (sec: number): void => { for (const end = clock + sec; clock < end; clock += 0.05) folk.update(clock, 0.05, t.here()); };
    run(0.05);
    expect(folk.tender).toBeTruthy(); expect(folk.people.filter(Boolean)).toHaveLength(0);
    run(1.5);
    expect(folk.people.filter(Boolean)).toHaveLength(BAR_PLACES.length);
    expect(folk.spinning).toBe('none');
    folk.force('front'); run(4);
    expect(folk.spinning).toBe('front');
    const reg = folk.people[0]!.m.group.position;
    expect(reg.x).toBeLessThan(BAR.x0); // on the customers' side of the counter
    expect(Math.hypot(reg.x - SPIN_FRONT.x, reg.z - SPIN_FRONT.z)).toBeLessThan(0.05);
    folk.force('back'); run(8);
    expect(folk.spinning).toBe('back');
    expect(folk.tender!.m.group.position.x).toBeGreaterThan(BAR.x0 + BAR.depth);
    folk.force('none'); run(8);
    expect(folk.spinning).toBe('none');
    // talking: a spot for every pair, a line of the pool with a name on it
    const spot = t.spots.find((s) => s.id === 'folk-1')!;
    expect(spot.r).toBeGreaterThan(0);
    spot.use!(t.api);
    expect(INSIDE_LINES.some((l) => t.said.at(-1)!.includes(l))).toBe(true);
    folk.leave();
    expect(t.group.children).toHaveLength(0);
    expect(t.spots.filter((s) => s.id.startsWith('folk-')).every((s) => s.r === 0)).toBe(true);
  });

  it('keeps three or four people in the large bathroom, who talk', () => {
    const t = make(WC.origin, { x: 0.9, z: 1.2 });
    const wc = new WcFolk(t.deps, t.group, t.spots);
    const counts: number[] = [];
    for (let v = 0; v < 4; v++) {
      wc.enter();
      for (let c = 0; c < 12; c += 0.05) wc.update(c, 0.05, t.here());
      counts.push(wc.people.filter(Boolean).length);
      wc.leave();
      expect(t.group.children).toHaveLength(0);
    }
    expect(counts.every((n) => n === 3 || n === 4)).toBe(true);
    expect(new Set(counts).size).toBe(2);
    expect(WC_LINES.some((l) => t.said.some((s) => s.includes(l)))).toBe(true);
    expect(WC_PLACES.length).toBe(4);
  });
});

describe('Lalila', () => {
  it('is a black dog with a grey-white muzzle and a pale collar, a few hundred triangles a pose', () => {
    const lum = (hex: string): number => { const c = new THREE.Color(hex); return c.r + c.g + c.b; };
    expect(lum(LALILA_LOOK.coat)).toBeLessThan(0.1); expect(lum(LALILA_LOOK.muzzle)).toBeGreaterThan(0.9); expect(lum(LALILA_LOOK.collar)).toBeGreaterThan(1.5);
    expect(LALILA_LOOK.ears).toBe('fold'); expect(LALILA_LOOK.grey).toBe(1);
    for (const pose of ['sit', 'lie', 'stand', 'walk1'] as const) {
      const b = dogBody(LALILA_LOOK, pose), p = b.body.getAttribute('position');
      let low = Infinity; for (let i = 0; i < p.count; i++) { expect(Number.isFinite(p.getY(i))).toBe(true); low = Math.min(low, p.getY(i)); }
      expect(low, pose).toBeGreaterThan(-0.03); expect(low, pose).toBeLessThan(0.06); // on the floor, not in it
      expect(b.triangles).toBeLessThan(900);
    }
    expect(dogBody(LALILA_LOOK, 'sit').neck[1]).toBeGreaterThan(dogBody(LALILA_LOOK, 'lie').neck[1]);
    const d = new Dog(BISCUIT_LOOK, ['lie']);
    expect(d.group.children.filter((c) => c.visible)).toHaveLength(3);
  });

  it('is always in, sits at her spot, is petted by name, wags, follows a few steps and goes back; she has no body to hit', () => {
    const t = make(ROOM.origin, { x: LALILA_HOME.x + 0.8, z: LALILA_HOME.z });
    const dogs = new BarDogs(t.deps, t.group, t.spots);
    for (const hour of [15, 22, 3]) { const m = make(ROOM.origin, { x: 0, z: 5 }, hour), d = new BarDogs(m.deps, m.group, m.spots); d.enter(); expect(m.group.getObjectByName('lalila')).toBeTruthy(); expect(m.group.children.length).toBeGreaterThanOrEqual(1); expect(m.group.children.length).toBeLessThanOrEqual(2); }
    dogs.enter();
    let clock = 0;
    const run = (sec: number): void => { for (const end = clock + sec; clock < end; clock += 0.05) dogs.update(clock, 0.05, t.here()); };
    run(1);
    expect(dogs.lalila!.pose).toBe('sit');
    expect(dogs.lalila!.head.rotation.x).toBeGreaterThan(0.2); // looking up at you
    const calm = Math.abs(dogs.lalila!.tail.rotation.y);
    const spot = t.spots.find((s) => s.id === 'lalila')!;
    expect(spot.r).toBeGreaterThan(0); expect(spot.label).toContain(LALILA_NAME);
    spot.use!(t.api);
    expect(t.said.at(-1)).toContain(LALILA_NAME);
    expect(t.healed()).toBe(PET_HEAL);
    let wag = 0; for (let i = 0; i < 20; i++) { run(0.05); wag = Math.max(wag, Math.abs(dogs.lalila!.tail.rotation.y)); }
    expect(wag).toBeGreaterThan(Math.max(0.5, calm));
    spot.use!(t.api); expect(t.healed()).toBe(PET_HEAL); // the good it does is once a visit
    run(3);
    // the player walks off down the room: she comes after, a few steps, no further
    t.player.pos.z -= 6; t.player.pos.x = ROOM.origin.x - 0.5;
    let far = 0; for (let i = 0; i < 400; i++) { run(0.05); far = Math.max(far, Math.hypot(dogs.at.x - LALILA_HOME.x, dogs.at.z - LALILA_HOME.z)); }
    expect(far).toBeGreaterThan(1.5); expect(far).toBeLessThanOrEqual(FOLLOW_METRES + 0.2);
    expect(dogs.state).toBe('home');
    expect(Math.hypot(dogs.at.x - LALILA_HOME.x, dogs.at.z - LALILA_HOME.z)).toBeLessThan(0.1);
    expect(dogs.lalila!.pose).toBe('sit');
    expect([...t.deps.world.bodies()].filter((b) => b.kind !== 'player')).toHaveLength(0);
    dogs.leave();
    expect(t.group.children).toHaveLength(0);
  });
});
