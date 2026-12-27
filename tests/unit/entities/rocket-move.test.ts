// RP-MOVE: a Rocketbox person does what our own people do: clips, seats, hands, holding, falling, feet on the ground; and costs little to build.
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { Rng } from '@/core/Rng';
import { AnimController } from '@/entities/anim/controller';
import { makeGait } from '@/entities/anim/gait';
import { measureFeet } from '@/entities/anim/footShape';
import { sitPose } from '@/entities/models/sitPose';
import { handsOf } from '@/entities/models/pedHands';
import { BakedHandShapes, CURL, findHand } from '@/entities/models/rocketHands';
import { adoptRocket, buildRocketPerson, smoothShoulders, resetRocket, rocketCount, rocketPick, rocketStats, rocketTemplate, rocketWarmGroup, readBakedHands, type RocketEntry } from '@/entities/models/rocketPeople';
import { ROCKET_DEFAULT, rocketShare, rocketWanted } from '@/entities/rocketSwitch';
import type { PedModel } from '@/entities/models/pedBody';
import { Pedestrian } from '@/entities/Pedestrian';
import { World2D } from '@/physics/World2D';
import { EventBus } from '@/core/Events';
import type { Graph, IMaterialLibrary } from '@/world/types';

const DIR = resolve(__dirname, '../../../public/rocket');
const index = JSON.parse(readFileSync(`${DIR}/index.json`, 'utf8')) as RocketEntry[];

beforeAll(async () => {
  resetRocket();
  vi.stubGlobal('self', globalThis);
  vi.spyOn(THREE.TextureLoader.prototype, 'load').mockImplementation(function (_u, onLoad) { const t = new THREE.Texture(); setTimeout(() => onLoad?.(t as never), 0); return t as never; });
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  for (const e of index) {
    const b = readFileSync(`${DIR}/${e.file}`);
    const g = await loader.parseAsync(b.buffer.slice(b.byteOffset, b.byteOffset + b.length) as ArrayBuffer, '');
    expect(adoptRocket(e, g.scene, await readBakedHands(g))).toBe(true);
  }
}, 60_000);

/** lowest and highest skinned vertex of the close level, in the world */
function extent(m: PedModel, filter?: (p: THREE.Vector3) => void): { min: number; max: number } {
  m.group.updateMatrixWorld(true);
  const P = new THREE.Vector3(); let min = 9, max = -9;
  (m.group.getObjectByName('body') as THREE.Object3D).traverse((o) => {
    const s = o as THREE.SkinnedMesh; if (!s.isSkinnedMesh) return;
    s.skeleton.update();
    for (let i = 0; i < s.geometry.attributes.position.count; i++) { s.getVertexPosition(i, P).applyMatrix4(s.matrixWorld); expect(Number.isFinite(P.x + P.y + P.z)).toBe(true); min = Math.min(min, P.y); max = Math.max(max, P.y); filter?.(P); }
  });
  return { min, max };
}
const run = (a: AnimController, steps: number, input: Parameters<AnimController['update']>[1]): void => { for (let i = 0; i < steps; i++) a.update(1 / 60, input); };
const gait = makeGait(5, 'adult');

describe('rocket people move like ours', () => {
  it('has both hands and a shoe on every body', () => {
    expect(rocketCount()).toBe(index.length);
    for (let i = 0; i < rocketCount(); i++) {
      const t = rocketTemplate(i)!;
      expect(t.feet, t.entry.name).not.toBeNull();
      expect(t.levels[0].some((p) => p.hands)).toBe(true);
      for (const h of [t.holdL, t.holdR]) { expect(h.length()).toBeGreaterThan(0.15); expect(h.length()).toBeLessThan(0.45); }
      const m = buildRocketPerson(i)!;
      delete m.group.userData.feet;
      expect(measureFeet(m.group, m.ankles)![0].ankleH).toBeCloseTo(t.feet![0].ankleH, 3);
    }
  });

  it('stands, walks and runs with the feet on the ground and the hands close to the body', () => {
    for (let i = 0; i < rocketCount(); i++) {
      const m = buildRocketPerson(i)!, a = new AnimController(m, gait), name = index[i].name;
      for (const speed of [0, 1.3, 3.8]) {
        run(a, 90, { speed });
        const e = extent(m);
        expect(e.min, `${name} ${speed}`).toBeGreaterThan(-0.06);
        expect(e.min, `${name} ${speed}`).toBeLessThan(speed > 2 ? 0.2 : 0.05);
        expect(e.max, name).toBeGreaterThan(index[i].height * 0.83);      // the children are 1.36 m
      }
      run(a, 120, { speed: 0 });
      let wide = 0; extent(m, (p) => { wide = Math.max(wide, Math.abs(p.x)); });
      expect(wide, name).toBeLessThan(0.46);   // the heaviest body in the set: 0.442
    }
  });

  it('closes its hands, holds a bat in them and opens them again, sharing the closed copies', () => {
    const m = buildRocketPerson(0)!, other = buildRocketPerson(0)!, a = new AnimController(m, gait), b = new AnimController(other, gait);
    const body = (p: PedModel): THREE.BufferGeometry => ((p.group.getObjectByName('body') as THREE.Object3D).children[0] as THREE.Mesh).geometry;
    const open = body(m);
    run(a, 30, { speed: 0, action: { kind: 'punchR', k: 0.5 } });
    expect(handsOf(m.group)!.pose).toBe('fist:fist');
    expect(body(m)).not.toBe(open);
    run(b, 30, { speed: 0, action: { kind: 'punchR', k: 0.5 } });
    expect(body(other)).toBe(body(m));
    run(a, 60, { speed: 0 });
    expect(body(m)).toBe(open);
    // what the combat view does when a bat goes into this hand (view.ts setHeld)
    const h = handsOf(m.group)!, knob = new THREE.Object3D();
    knob.position.copy(h.holdR).add(new THREE.Vector3(0, 0, -0.09)); m.elbows[1].add(knob);
    h.held = 'grip'; h.heldOff = 'grip'; h.offTarget = knob;
    run(a, 40, { speed: 0, action: { kind: 'swingR', k: 0.4 } });
    expect(h.pose).toBe('grip:grip');
    // the left hand reaches the thing held
    m.group.updateMatrixWorld(true);
    const hand = m.elbows[0].localToWorld(h.holdL.clone()), want = knob.getWorldPosition(new THREE.Vector3());
    expect(hand.distanceTo(want)).toBeLessThan(0.15);
    extent(m);
    expect(rocketStats().handGeometries).toBeLessThanOrEqual(8);
  });

  it('a fist shortens the hand', () => {
    const t = rocketTemplate(0)!, part = t.levels[0].find((p) => p.hands)!, elbow = t.bones.findIndex((b, i) => b.name === 'elbow' && t.bones[b.parent].name === 'armR' && i > 0);
    const h = findHand(part.geometry, new Set([elbow]), t.entry.height, 1)!, P = new THREE.Vector3();
    const reach = (g: THREE.BufferGeometry): number => Math.max(...h.ids.map((v) => P.fromBufferAttribute(g.getAttribute('position'), v).sub(h.wrist).dot(h.u)));
    expect(reach(part.hands!.get('open', 'fist'))).toBeLessThan(reach(part.geometry) - 0.025);
    expect(reach(part.hands!.get('open', 'grip'))).toBeLessThan(reach(part.geometry) - 0.01);
    expect(CURL.fist).toBeGreaterThan(CURL.grip);
  });

  it('sits, lies knocked down, hurts, vaults and gets in without a fault', () => {
    for (let i = 0; i < rocketCount(); i++) {
      const m = buildRocketPerson(i)!;
      sitPose(m, 0.47);
      const s = extent(m);
      expect(s.min, `${index[i].name} seated`).toBeGreaterThan(-0.08);
      expect(s.max).toBeLessThan(1.5);
      const n = buildRocketPerson(i)!, a = new AnimController(n, gait);
      for (const action of [{ kind: 'hurt', k: 0.6 }, { kind: 'kickF', k: 0.5 }, { kind: 'aim', k: 1 }] as const) { run(a, 20, { speed: 0, action }); extent(n); }
      run(a, 20, { speed: 3, jump: { phase: 'air', t: 0.2, vy: 1 } as never }); extent(n);
      n.group.rotation.x = Math.PI / 2; n.group.position.y = 0.22;
      expect(extent(n).max).toBeLessThan(0.9);
    }
  });

  it('gives each age its own bodies (teenagers keep ours), takes the bodies in turn, and builds a person in under 2 ms', () => {
    const rng = new Rng(3), seen: string[] = [];
    let ours = 0;
    for (let i = 0; i < 400; i++) {
      const r = rocketPick(rng, `ped${i}`), m = typeof r === 'string' ? null : r;      // a string: our own, as that person (HASIDIC)
      if (!m) { ours++; continue; }
      const body = index.find((e) => e.name === m.group.userData.rocket)!.age ?? 'adult', age = m.spec.age ?? 'adult';
      expect(age).not.toBe('teen');
      expect(body === 'child', `${m.group.userData.rocket} for ${age}`).toBe(age === 'kid');      // never an adult in a child's body, never a child in an adult's
      expect(age === 'kid' ? ['child'] : age === 'old' ? ['elder'] : ['young', 'adult']).toContain(body);
      expect(m.spec.gear).toBe('none');
      seen.push(m.group.userData.rocket as string);
    }
    expect(seen.length).toBeGreaterThan(80);
    expect(ours).toBeGreaterThan(0);
    // the wardrobe has no girl among its passers-by (PED_SPECS), so the two girls' bodies wait for one
    expect(new Set(seen).size).toBe(index.length - index.filter((e) => (e.age === 'child' && e.sex === 'f') || e.tags?.includes('dressed')).length);      // CROWD2: painted clothes are worn by name only
    buildRocketPerson(0);
    const t0 = performance.now();
    for (let i = 0; i < 100; i++) buildRocketPerson(i);
    const ms = (performance.now() - t0) / 100;
    console.log('rocket build ms', ms.toFixed(3));
    expect(ms).toBeLessThan(2);
  });

  it('keeps the skin whole with an arm raised high', { timeout: 120_000 }, async () => {
    let sum0 = 0, sum1 = 0;
    for (const e of index) {
    const b = readFileSync(`${DIR}/${e.file}`);
    const raw = (await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(b.buffer.slice(b.byteOffset, b.byteOffset + b.length) as ArrayBuffer, '')).scene;
    const worst = (soft: boolean): number => {
      const meshes: THREE.SkinnedMesh[] = [];
      raw.updateMatrixWorld(true);
      raw.getObjectByName('close')!.traverse((o) => { if ((o as THREE.SkinnedMesh).isSkinnedMesh) meshes.push(o as THREE.SkinnedMesh); });
      const arm = raw.getObjectByName('armR')!;
      if (soft) smoothShoulders(meshes.map((m) => m.geometry), [arm, raw.getObjectByName('armL')!].map((o) => new THREE.Vector3().setFromMatrixPosition(o.matrixWorld)));
      arm.rotation.x = 2.3; raw.updateMatrixWorld(true);
      const P = new THREE.Vector3(), Q = new THREE.Vector3(), ratios: number[] = [];
      for (const m of meshes) {
        m.skeleton.update();
        const i = m.geometry.getIndex()!, pos = m.geometry.getAttribute('position');
        for (let t = 0; t < i.count; t += 3) for (let k = 0; k < 3; k++) {
          const a = i.getX(t + k), c = i.getX(t + ((k + 1) % 3)), rest = P.fromBufferAttribute(pos, a).distanceTo(Q.fromBufferAttribute(pos, c));
          if (rest > 0.005) ratios.push(m.getVertexPosition(a, P).distanceTo(m.getVertexPosition(c, Q)) / rest);
        }
      }
      arm.rotation.x = 0;
      return ratios.sort((x, y) => y - x)[Math.floor(ratios.length * 0.002)];
    };
    const before = worst(false), after = worst(true);
    sum0 += before; sum1 += after;
    expect(after - before, e.name).toBeLessThan(0.6);      // Construction_Male_08 is the worst: 1.34 to 1.90 (26 Dec); most bodies gain
    }
    console.log('shoulder stretch, 99.8th percentile of edges, arm up 2.3 rad, mean over bodies: before', (sum0 / index.length).toFixed(2), 'after', (sum1 / index.length).toFixed(2));
    expect(sum1).toBeLessThan(sum0);
  });

  it('goes through a Pedestrian\'s whole day: walk, stand, phone, sit, watch, film, cower, fight, stagger, knock-down, out, up, gone', () => {
    const nodes = [{ id: 'a', pos: { x: -200, z: 0 } }, { id: 'b', pos: { x: 200, z: 0 } }];
    const graph: Graph = { nodes: { a: nodes[0], b: nodes[1] }, edges: [{ from: 'a', to: 'b', length: 400 }, { from: 'b', to: 'a', length: 400 }], adjacency: { a: [0], b: [1] } };
    const materials = { get: () => new THREE.MeshBasicMaterial() } as unknown as IMaterialLibrary, world = new World2D(), events = new EventBus();
    Pedestrian.rocket = rocketPick;
    try {
      let k = 0, p!: Pedestrian;
      while (!p?.object3D.userData.rocket) { p = new Pedestrian(`day${k}`, nodes[0], graph, world, materials, events, new Rng(`day${k}`)); k++; }
      world.addBody(p.body);
      const step = (seconds: number, label: string, lying = false): void => {
        for (let i = 0; i < seconds * 60; i++) p.update(1 / 60);
        p.object3D.updateMatrixWorld(true);
        const P = new THREE.Vector3(); let min = 9, max = -9;
        (p.object3D.getObjectByName('body') as THREE.Object3D).traverse((o) => {
          const m = o as THREE.SkinnedMesh; if (!m.isSkinnedMesh) return;
          m.skeleton.update();
          for (let i = 0; i < m.geometry.attributes.position.count; i += 4) { m.getVertexPosition(i, P).applyMatrix4(m.matrixWorld); min = Math.min(min, P.y); max = Math.max(max, P.y); }
        });
        const ground = 0.15;
        expect(Number.isFinite(min + max), label).toBe(true);
        expect(min, label).toBeGreaterThan(label === 'cower' ? -0.35 : -ground - 0.1);   // cowering sinks our own people 0.24 m too (specialPose)
        expect(max - min, label).toBeLessThan(lying ? 1.0 : 2.3);
      };
      step(2, 'walk');
      p.npcStand({ pos: { x: p.body.pos.x + 1, z: p.body.pos.z }, outward: { x: 0, z: 1 }, hold: 3, phone: true }); step(2, 'phone'); p.npcRelease(); step(1, 'back');
      p.npcStand({ pos: { x: p.body.pos.x + 1, z: p.body.pos.z }, outward: { x: 0, z: 1 }, hold: 4, sit: true }); step(2.5, 'sit'); p.npcRelease(); step(1.5, 'up');
      const by = { x: p.body.pos.x + 1, z: p.body.pos.z };
      p.react('wave'); step(0.7, 'wave');
      p.watch(by, 1.5); step(1, 'watch'); p.endSpecial(false);
      p.film(by, 1.5); step(1, 'film'); p.endSpecial(false);
      p.cower(by, 1.5); step(1, 'cower'); p.endSpecial(false);
      p.fightBack({ pos: by, vel: { x: 0, z: 0 } } as never, () => {}); step(2.5, 'fight'); p.endSpecial(false);
      p.hitBy(by, 'light'); step(0.3, 'stagger');
      p.hitBy(by, 'heavy'); step(1.5, 'down', true);
      p.hitBy(by, 'club', 500); step(2, 'out', true);
      step(60, 'up again');
      expect(p.state).not.toBe('down');
      p.flee(by, 2); step(1.5, 'run');
      p.dispose();
      expect(p.object3D.parent).toBeNull();
    } finally { Pedestrian.rocket = null; }
  });

  it('warms one hidden mesh per material, and the switch stays shut unless asked', () => {
    const g = rocketWarmGroup();
    expect(g.visible).toBe(false);
    const mats = new Set<THREE.Material>();
    g.traverse((o) => { const m = (o as THREE.Mesh).material as THREE.Material | undefined; if (m) mats.add(m); });
    expect(mats.size).toBe(index.length);
    expect(rocketWanted('medium', '?rocket=1', true)).toBe(true);
    expect(rocketWanted('low', '?rocket=1', true)).toBe(true);
    expect(rocketWanted('phone', '?rocket=1', true)).toBe(true);
    // on by default on computers since 26 Dec 2026, phones wait for the owner's test; a player's choice beats the default, ?rocket=0 beats both
    expect(ROCKET_DEFAULT).toEqual({ phone: false, low: true, medium: true, high: true });
    expect(rocketWanted('medium', '', true)).toBe(true);
    expect(rocketWanted('phone', '', true)).toBe(false);
    expect(rocketWanted('medium', '', true, null, { medium: false })).toBe(false);
    expect(rocketWanted('medium', '', true, 'new')).toBe(true);
    expect(rocketWanted('medium', '', true, null, { medium: true })).toBe(true);
    expect(rocketWanted('medium', '', true, 'classic', { medium: true })).toBe(false);
    expect(rocketWanted('medium', '?rocket=0', true, 'new', { medium: true })).toBe(false);
    expect(rocketWanted('medium', '?rocket=1', true, 'classic')).toBe(true);
    expect(rocketWanted('medium', '', false, 'new')).toBe(false);
    expect(rocketShare('?rocket=1')).toBe(1);
    expect(rocketShare('?rocket=1&rocketshare=0.5')).toBe(0.5);
  });
});

describe('version 2 hands', () => {
  it('closes the baked vertex sets on the side asked for, and shares the copy', () => {
    const open = new THREE.BufferGeometry();
    open.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, 0, 0, 1, 0, 0, 0, 1, 0]), 3));
    open.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(9), 3));
    const one = (v: number): [Float32Array, Float32Array] => [new Float32Array([-1, v, 0, 1, v, 0]), new Float32Array(6)];
    const s = new BakedHandShapes(open, { ids: [0, 1], n: 1, fist: one(3), grip: one(2) });
    expect(s.get('open', 'open')).toBe(open);
    const g = s.get('grip', 'open');
    expect([g.attributes.position.getY(0), g.attributes.position.getY(1), open.attributes.position.getY(0)]).toEqual([2, 0, 0]);
    expect(s.get('fist', 'fist').attributes.position.getY(1)).toBe(3);
    expect(s.get('grip', 'open')).toBe(g);
    s.dispose();
  });
});

describe('the looks choose the body', () => {
  it('never gives a grown person a child\'s body, nor a child a grown one, with the looks on', async () => {
    const { joinRocketLooks } = await import('@/entities/models/rocketDress');
    const { registerCast } = await import('@/entities/models/rocketLooks');
    const { rocketHooks } = await import('@/entities/models/rocketPeople');
    for (const e of index) registerCast(e as never, new Uint8Array(4), 2, 2, 1);
    joinRocketLooks(rocketHooks as never, Array.from({ length: index.length }, (_, i) => rocketTemplate(i)!) as never);
    const rng = new Rng(17), seen = new Set<string>();
    try {
      for (let i = 0; i < 1500; i++) {
        const r = rocketPick(rng, `look${i}`), m = typeof r === 'string' ? null : r;
        if (!m) continue;
        const body = index.find((e) => e.name === m.group.userData.rocket)!.age ?? 'adult', age = m.spec.age ?? 'adult';
        expect(age).not.toBe('teen');
        expect(body === 'child', `${m.group.userData.rocket} for ${age}`).toBe(age === 'kid');
        if (age === 'adult') expect(['young', 'adult']).toContain(body);
        seen.add(age);
      }
    } finally { delete rocketHooks.choose; delete rocketHooks.dress; }
    expect([...seen].sort()).toEqual(['adult', 'kid', 'old']);
  }, 60_000);
});

describe('skin weights', () => {
  // a weight sum short of one pulls a vertex toward the world origin, by that share of its distance: 0.8 % at 200 m is a spike of 1.6 m
  it('sum to one on every vertex of every level of every body', () => {
    let worst = 0, where = '';
    for (let id = 0; id < index.length; id++) {
      const m = buildRocketPerson(id);
      m!.group.traverse((o) => { const s = o as THREE.SkinnedMesh; if (!s.isSkinnedMesh) return; const W = s.geometry.getAttribute('skinWeight');
        for (let i = 0; i < W.count; i++) { const e = Math.abs(W.getX(i) + W.getY(i) + W.getZ(i) + W.getW(i) - 1); if (e > worst) { worst = e; where = `${index[id].name} ${s.parent?.name}`; } } });
    }
    expect(worst * 1000, `metres of pull at 1 km from the origin, worst on ${where}`).toBeLessThan(0.01);
  }, 120_000);
});
