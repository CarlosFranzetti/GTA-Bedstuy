/** FRIENDS4: Los Fiesta's days, his loitering and karate, Berserker's shout and the drop-off bit (docs/swarm/tasks/FRIENDS4.md). */
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { Friends, FRIEND_LINES, LOITER, losWhere } from '@/game/npc/friends';
import { HEAVY_FROM, heavyDelta, lookDay, lookKey, lookOfId, losLook, losSpec, capGeometry, CAP_GREY } from '@/game/npc/friendsLooks';
import { KARATE, KATA, KATA_LENGTH, kataAt, biteAt } from '@/game/npc/friendsMoves';
import { DROP_LINES, DROP_PAY, DROP_WAY, SHOUT } from '@/game/npc/friendsDropOff';
import { BUY, BUY_WAY, buyAt } from '@/game/npc/friendsInside';
import { LOS_SPEC } from '@/textures/painters/pedFriends';
import { INTERIORS } from '@/world/interiors/defs';

describe('his days', () => {
  it('the first day is the look he signed off; later days mix moustache, outfit and cap; the same day is the same him', () => {
    expect(losLook(0)).toEqual({ clean: false, black: false, cap: false, heavy: false });
    const n = { clean: 0, black: 0, cap: 0, heavy: 0 }, keys = new Set<string>();
    for (let d = 0; d < 120; d++) {
      const l = losLook(d); expect(losLook(d)).toEqual(l);
      for (const k of Object.keys(n) as Array<keyof typeof n>) if (l[k]) n[k]++;
      if (d < HEAVY_FROM) expect(l.heavy, `day ${d}`).toBe(false);
      keys.add(lookKey(l)); expect(lookOfId(losSpec(l).id)).toEqual(l);
    }
    expect(n.clean).toBeGreaterThan(42); expect(n.clean).toBeLessThan(78);      // about half and half
    expect(n.black).toBeGreaterThan(28); expect(n.cap).toBeGreaterThan(25); expect(n.cap).toBeLessThan(65);
    expect(n.heavy).toBeGreaterThan(25); expect(n.heavy).toBeLessThan(70);      // some days, not most
    expect(keys.size).toBeGreaterThanOrEqual(12);
    // each of the looks turns up inside the first two weeks
    const early = Array.from({ length: 14 }, (_, d) => losLook(d));
    for (const k of ['clean', 'black', 'cap'] as const) { expect(early.some((l) => l[k]), k).toBe(true); expect(early.some((l) => !l[k]), k).toBe(true); }
    console.log('120 days', JSON.stringify(n), 'looks', keys.size);
  });
  it('his night out wears the day it started on, and the plain bodies are dressed from the same look, with no lettering', () => {
    expect(lookDay(23, 4)).toBe(4); expect(lookDay(1.5, 5)).toBe(4); expect(lookDay(5, 5)).toBe(5);
    expect(losSpec(losLook(0))).toBe(LOS_SPEC);
    const s = losSpec({ clean: true, black: true, cap: true, heavy: true });
    expect(s.seed).toBe(LOS_SPEC.seed); expect(s.face.mustache).toBe(false); expect(s.hat).toBe('cap'); expect(s.hatColor).toBe(CAP_GREY); expect(s.hatLogo).toBe('');
    expect(s.top.print).toBe('none'); expect(s.build).not.toBe(LOS_SPEC.build);
  });
  it('the heavier shape moves the belly forward and leaves hands and feet alone; the cap is small and sits on the head', () => {
    // a stand-in skin: a column of points, weighted to the hips, torso, head, an arm and a shin
    const pos: number[] = [], ji: number[] = [], jw: number[] = [];
    const put = (x: number, y: number, z: number, b: number): void => { pos.push(x, y, z); ji.push(b, 0, 0, 0); jw.push(1, 0, 0, 0); };
    for (let y = 0.95; y < 1.5; y += 0.05) for (const [x, z] of [[0, -0.11], [0.15, 0], [-0.15, 0], [0, 0.1]]) put(x, y, z, y < 1.1 ? 1 : 2);
    for (let y = 1.52; y < 1.78; y += 0.02) for (const [x, z] of [[0, -0.09], [0.075, 0], [-0.075, 0], [0, 0.09]]) put(x, y, z, 3);
    put(0.4, 1.1, 0, 5); put(0.1, 0.05, -0.12, 12); put(0.1, 0.06, -0.1, 12);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(ji, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(jw, 4));
    const at = [[0, 0, 0], [0, 0.98, 0], [0, 1.15, 0], [0, 1.52, 0], [-0.18, 1.45, 0], [-0.2, 1.15, 0], [0.18, 1.45, 0], [0.2, 1.15, 0], [-0.1, 0.95, 0], [-0.1, 0.5, 0], [0.1, 0.95, 0], [0.1, 0.5, 0], [-0.1, 0.08, 0], [0.1, 0.08, 0]];
    const frame = { head: 3, torso: 2, hips: 1, legs: [8, 10], knees: [9, 11], at: (i: number) => new THREE.Vector3(...at[i]), front: -1, top: 1.78 };
    const d = heavyDelta({ geometry: g } as THREE.SkinnedMesh, frame);
    let front = 0, back = 0, max = 0;
    for (let i = 0; i < pos.length / 3; i++) {
      const dz = d[i * 3 + 2], len = Math.hypot(d[i * 3], d[i * 3 + 1], dz); max = Math.max(max, len);
      if (ji[i * 4] <= 2 && pos[i * 3 + 2] < -0.1) front = Math.min(front, dz);
      if (ji[i * 4] <= 2 && pos[i * 3 + 2] > 0.09) back = Math.max(back, Math.abs(dz));
      if (ji[i * 4] === 5 || ji[i * 4] === 12) expect(len).toBe(0);
    }
    expect(front).toBeLessThan(-0.035); expect(front).toBeGreaterThan(-0.065);      // a belly of four to six centimetres: about 25 pounds, not a costume
    expect(back).toBeLessThan(0.012); expect(max).toBeLessThan(0.06);
    const cap = capGeometry({ geometry: g } as THREE.SkinnedMesh, frame); cap.computeBoundingBox();
    const b = cap.boundingBox!;
    expect(cap.index!.count / 3).toBeLessThan(400);
    expect(b.max.y).toBeGreaterThan(1.78); expect(b.max.y).toBeLessThan(1.84); expect(b.min.y).toBeGreaterThan(1.63);      // hair shows below it
    expect(b.min.z).toBeLessThan(-0.15); expect(b.max.z).toBeLessThan(0.11);      // the bill is at the front
    console.log('belly', (-front * 100).toFixed(1), 'cm; cap triangles', cap.index!.count / 3);
  });
});

describe('what Los does', () => {
  it('loiters by a stoop, outside the arcade and by the taco truck, and keeps his old hours otherwise', () => {
    const want: Array<[number, string | null]> = [[9, 'walk'], [10.5, 'stoop'], [11, 'walk'], [13.5, 'shop'], [15.5, 'arcade'], [16.5, 'walk'], [18, 'taco'], [19.4, 'taco'], [19.6, 'walk'], [20.5, 'coyotto'], [6, 'door'], [3, null]];
    for (const [h, w] of want) expect(losWhere(h, 1), `hour ${h}`).toBe(w);
    expect(losWhere(23, 0)).toBe('club');
    for (const p of Object.values(LOITER)) expect(Math.hypot(p.at.x - p.face.x, p.at.z - p.face.z)).toBeGreaterThan(1);
  });
  it('has thirty more lines: his car, his dog, the block; short, and nothing about anybody', () => {
    const l = FRIEND_LINES.los;
    expect(l.length).toBeGreaterThanOrEqual(38); expect(new Set(l).size).toBe(l.length);
    for (const s of l) { expect(s.length, s).toBeLessThanOrEqual(90); expect(s).not.toMatch(/fat|weight|pound|turk|colomb/i); }
    expect(l.filter((s) => /Lalila|She /.test(s)).length).toBeGreaterThanOrEqual(4);
    expect(l.filter((s) => /car|ITALO|park|tape deck/i.test(s)).length).toBeGreaterThanOrEqual(4);
  });
  it('karate: four moves, and an idle that starts and ends standing', () => {
    expect(Object.keys(KARATE).sort()).toEqual(['block', 'kick', 'punch', 'stance']);
    expect(KARATE.punch.hands[1][2]).toBeLessThan(-0.55);      // the right fist well out in front
    expect(KARATE.block.hands[0][1]).toBeGreaterThan(1.75);    // the left forearm over the head
    expect(KARATE.kick.legs[1]).toBeGreaterThan(1.1);          // the right leg up
    expect(kataAt(0).weight).toBe(0); expect(kataAt(KATA_LENGTH).weight).toBe(0); expect(kataAt(2.2).weight).toBe(1);
    expect(kataAt(1.7).move.hands[1][2]).toBeCloseTo(KARATE.punch.hands[1][2], 3);
    for (let t = 0; t < KATA_LENGTH; t += 0.05) { const a = kataAt(t).move, b = kataAt(t + 0.05).move; expect(Math.abs(a.legs[1] - b.legs[1])).toBeLessThan(0.6); }      // a kick snaps, it does not jump
    expect(new Set(KATA.map((k) => k[1])).size).toBe(4);
    expect(biteAt(0)).toBe(0); expect(biteAt(4.8)).toBe(1);
  });
  it('buying a record: crate, counter, door, at a walk, inside the room', () => {
    const room = INTERIORS.deli;
    expect(buyAt(0)).toMatchObject({ x: BUY_WAY[0][1], z: BUY_WAY[0][2] });
    for (let t = 0; t < BUY.ends; t += 0.1) {
      const a = buyAt(t), b = buyAt(t + 0.1);
      expect(Math.hypot(b.x - a.x, b.z - a.z) / 0.1).toBeLessThan(1.6);
      expect(Math.abs(a.x)).toBeLessThan(room.w / 2 - 0.3); expect(Math.abs(a.z)).toBeLessThan(room.d / 2 - 0.3);
    }
    expect(buyAt(7).walking).toBe(false); expect(buyAt(7).face).toBeCloseTo(Math.PI / 2);      // at the counter, facing the till
    expect(buyAt(BUY.ends).z).toBeGreaterThan(room.d / 2 - 1);                                // at the door
  });
});

// ---------------------------------------------------------------- the street, with stand-ins

interface FakePed { body: { pos: { x: number; z: number }; vel: { x: number; z: number }; heading: number }; script: { x: number; z: number; speed: number; face: number } | null; dodge: unknown; afterPose: unknown; reacts: string[]; regular: boolean; isFree: boolean; npcOnJob: boolean; holdAt(x: number, z: number, h: number): void; react(k: string): void }
function street(hour: number, day: number) {
  const peds: FakePed[] = [], said: Array<[string, string]> = [], player = { x: 9.3, z: 0 };
  const jobs = new Map<string, { def: { objectives: unknown[]; reward?: { cash?: number } }; index: number; status: 'available' | 'active' | 'complete' }>();
  const missions = {
    isActive: false, isFailed: false, objectiveIndex: 0, markers: [], story: { choiceOf: () => null },
    say: (who: string, text: string) => { said.push([who, text]); },
    addStreetJob: (def: { id: string; objectives: unknown[] }) => { jobs.set(def.id, { def, index: 0, status: 'available' }); return true; },
    removeStreetJob: (id: string) => { jobs.delete(id); },
    statusOf: (id: string) => jobs.get(id)?.status ?? null,
    start: (id: string) => { const j = jobs.get(id); if (!j) return false; j.status = 'active'; missions.isActive = true; missions.objectiveIndex = 0; return true; },
  };
  const host = {
    add: (at: { x: number; z: number }) => { const p: FakePed = { body: { pos: { ...at }, vel: { x: 0, z: 0 }, heading: 0 }, script: null, dodge: null, afterPose: null, reacts: [], regular: false, isFree: true, npcOnJob: false, holdAt(x, z, h) { this.body.pos.x = x; this.body.pos.z = z; this.body.heading = h; }, react(k) { this.reacts.push(k); } }; peds.push(p); return p as never; },
    remove: (p: unknown) => { const i = peds.indexOf(p as FakePed); if (i >= 0) peds.splice(i, 1); },
    peds: () => peds as never, solidAt: (q: { x: number }) => q.x > 12.2, seen: () => false, cars: () => [],
  };
  const friends = new Friends({ host: host as never, record: INTERIORS.deli.door, scene: new THREE.Group() });
  friends.connect(missions as never);
  const step = (seconds: number, each?: () => void): void => {
    for (let t = 0; t < seconds; t += 1 / 30) {
      friends.update(1 / 30, { pos: player, hour, day });
      for (const p of peds) { const s = p.script; if (!s) continue; const dx = s.x - p.body.pos.x, dz = s.z - p.body.pos.z, d = Math.hypot(dx, dz), k = Math.min(1, (s.speed / 30) / Math.max(d, 1e-9)); p.body.pos.x += dx * k; p.body.pos.z += dz * k; p.body.heading = s.face; }
      each?.();
    }
  };
  return { friends, peds, said, player, missions, jobs, step };
}

describe('Berserker', () => {
  it('shouts now and then, walking and pulling the cart alike, one to three times in a row, and nothing answers it', () => {
    for (const day of [1, 0]) {      // Tuesday on foot, Monday with the cart
      const s = street(12, day);
      s.player.z = 30;
      const b = s.friends.berserker;
      for (let i = 0; i < 80 && !b.ped; i++) s.step(5);      // on foot he turns up when his round brings him near
      expect(b.ped, `day ${day}`).not.toBeNull(); expect(b.doing).toBe(day ? 'walk' : 'cart');
      // the player walks beside him for ten minutes (the bit with the cart is tried apart, below)
      (s.friends.dropOff as unknown as { nextTry: number }).nextTry = 1e9;
      const times: number[] = []; let n = 0, clock = 0;
      s.step(600, () => { clock += 1 / 30; s.player.x = b.ped ? b.ped.body.pos.x - 3 : s.player.x; s.player.z = b.ped ? b.ped.body.pos.z : s.player.z; while (n < s.said.length) { if (s.said[n][1] === SHOUT.text) times.push(clock); n++; } });
      expect(times.length, `day ${day}`).toBeGreaterThanOrEqual(5);
      expect(s.said.filter((l) => l[0] === 'Berserker').every((l) => l[1] === SHOUT.text)).toBe(true);
      expect(s.said.every((l) => l[0] === 'Berserker' || l[0] === 'Los')).toBe(true);      // nobody answers
      // in bursts of one, two or three, a good while apart
      const bursts: number[] = []; let run = 1;
      for (let i = 1; i <= times.length; i++) { if (i < times.length && times[i] - times[i - 1] < 3) run++; else { bursts.push(run); run = 1; } }
      expect(Math.max(...bursts)).toBeLessThanOrEqual(3); expect(new Set(bursts).size).toBeGreaterThanOrEqual(2);
      for (let i = 1; i < times.length; i++) { const gap = times[i] - times[i - 1]; expect(gap < 3 || gap > 40, `gap ${gap}`).toBe(true); }
      expect(s.friends.tally.shouts).toBe(times.length);
      console.log(day ? 'walking' : 'with the cart', 'shouts in ten minutes', times.length, 'bursts', bursts.join(','));
    }
    expect(SHOUT.said).toBe('VAJ-een');
  });
  it('the drop off: he asks, runs off with the cart yelling, and a player who keeps up carries three boxes for a few dollars', () => {
    const s = street(12, 0), b = s.friends.berserker, d = s.friends.dropOff;
    s.player.z = 30; s.step(5);
    s.player.x = 9.2; s.player.z = b.ped!.body.pos.z - 6;      // on his pavement, a few steps off
    const from = { ...b.ped!.body.pos };
    expect(d.begin()).toBe(true);
    s.step(12);
    expect(s.said.some((l) => (DROP_LINES.ask as readonly string[]).includes(l[1]))).toBe(true);
    expect(d.state).toBe('run');
    let fastest = 0;
    // the player runs after him, six metres behind
    for (let i = 0; i < 80 && d.state === 'run'; i++) { const z0 = b.ped!.body.pos.z; s.step(0.5, () => { s.player.x = b.ped!.body.pos.x - 1; s.player.z = b.ped!.body.pos.z - 6; }); fastest = Math.max(fastest, (b.ped!.body.pos.z - z0) / 0.5); }
    expect(d.state).toBe('door');
    expect(fastest).toBeGreaterThan(3); expect(b.ped!.body.pos.z).toBeGreaterThan(DROP_WAY[DROP_WAY.length - 1].z - 1);
    expect(Math.hypot(b.ped!.body.pos.x - from.x, b.ped!.body.pos.z - from.z)).toBeGreaterThan(35);      // a block or so
    expect(s.said.filter((l) => l[1] === DROP_LINES.run).length).toBeGreaterThanOrEqual(2);
    expect(s.said.filter((l) => l[1] === SHOUT.text).length).toBeGreaterThanOrEqual(1);
    expect(s.friends.cart).not.toBeNull();
    const boxes = s.friends.scene!.getObjectByName('dropoff-boxes')!;
    expect(boxes.children.filter((x) => x.visible)).toHaveLength(3);
    // up to the cart: the job starts
    s.player.x = s.friends.cart!.axle.x + 1; s.player.z = s.friends.cart!.axle.z; s.step(0.5);
    expect(d.state).toBe('job');
    const job = [...s.jobs.values()][0];
    expect(job.def.objectives).toHaveLength(6); expect(job.def.reward?.cash).toBe(DROP_PAY);
    expect(Math.hypot(d.door!.x - b.ped!.body.pos.x, d.door!.z - b.ped!.body.pos.z)).toBeLessThan(5);
    const seenAtDoor: number[] = [];
    for (let i = 1; i <= 6; i++) { s.missions.objectiveIndex = i; if (i === 6) { job.status = 'complete'; s.missions.isActive = false; } s.step(0.3); seenAtDoor.push(boxes.children.slice(3).filter((x) => x.visible).length); }
    expect(seenAtDoor).toEqual([0, 1, 1, 2, 2, 3]);
    expect(s.said.some((l) => (DROP_LINES.done as readonly string[]).includes(l[1]))).toBe(true);
    s.step(9);
    expect(d.state).toBe('idle'); expect(d.tally).toMatchObject({ offered: 1, kept: 1, carried: 1, alone: 0 });
    expect(s.friends.scene!.getObjectByName('dropoff-boxes')).toBeUndefined();
    expect(b.booked).toBe(false); expect(b.doing).toBe('cart');      // back to his round
  });
  it('not followed, he is gone round the corner and back on his round later; and never while another job runs', () => {
    const s = street(12, 0), b = s.friends.berserker, d = s.friends.dropOff;
    s.player.z = 30; s.step(5);
    s.missions.isActive = true; expect(d.begin()).toBe(false); s.missions.isActive = false;
    s.player.x = 2; expect(d.begin(), 'not to somebody out in the road').toBe(false);
    s.player.x = 9.2; s.player.z = b.ped!.body.pos.z - 6;      // on his pavement, a few steps off
    const stay = { ...s.player };
    expect(d.begin()).toBe(true);
    s.step(60, () => { s.player.x = stay.x; s.player.z = stay.z; });      // the player does not move
    expect(d.tally.alone).toBe(1); expect(d.tally.kept).toBe(0); expect(d.state).toBe('idle');
    expect(s.jobs.size).toBe(0);
    s.step(60);
    expect(b.ped).not.toBeNull(); expect(b.doing).toBe('cart');      // out again where nobody was looking
    // a job starting in the middle of it takes him out of the bit at once
    (d as unknown as { nextTry: number }).nextTry = 1e9;
    s.player.x = 9.2; s.player.z = b.ped!.body.pos.z - 6;      // on his pavement, a few steps off
    if (d.begin()) { s.step(1); s.missions.isActive = true; s.step(0.5); expect(d.state).toBe('idle'); }
  });
});
