// RP-NAMED: our own people on the realistic bodies: who gets which body, that the named are fixed, that children stay children, that nothing changes while off.
import { beforeAll, afterAll, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { Rng } from '@/core/Rng';
import { PED_SPECS, pedVariantIndex, type PedSpec } from '@/textures/painters/ped';
import { AnimController } from '@/entities/anim/controller';
import { PLAYER_GAIT } from '@/entities/anim/gait';
import { sitPose } from '@/entities/models/sitPose';
import { handsOf } from '@/entities/models/pedHands';
import { adoptRocket, readBakedHands, resetRocket, rocketTemplate, rocketCount, type RocketEntry } from '@/entities/models/rocketPeople';
import { registerCast, type CastEntry } from '@/entities/models/rocketLooks';
import { rocketOptions } from '@/entities/models/rocketPeople';
import { RocketStock, STOCK, stockOrder } from '@/entities/models/rocketStock';
import { sourceOf } from '@/entities/models/rocketDress';
import { dressRocket } from '@/entities/models/rocketBuild';
import type { RocketTemplate } from '@/entities/models/rocketPeople';
import { buildNamed, DARK_SPEC, NAMED, OFFICER_BODIES, PLAYER_BODY, personFor, resetRocketNamed, type Body } from '@/entities/models/rocketNamed';
import { buildPerson, personSwap } from '@/entities/models/pedMesh';
import { CAST_MEMBERS } from '@/game/story/cast/cast';
import { castSpec } from '@/game/story/cast/specs';
import { lstar } from '@/textures/painters/pedMix';
import { OUTFIT_KEYS } from '@/game/story/cast/types';

const DIR = resolve(__dirname, '../../../public/rocket');
const index = JSON.parse(readFileSync(`${DIR}/index.json`, 'utf8')) as Array<RocketEntry & CastEntry>;
const bodies = index as unknown as Body[];
const of = (name: string): Body => bodies.find((b) => b.name === name)!;

beforeAll(async () => {
  resetRocket(); resetRocketNamed();
  vi.stubGlobal('self', globalThis);
  // the picture itself is not looked at here: a blank stands in for every texture the loader asks for
  vi.stubGlobal('createImageBitmap', async () => ({ width: 1, height: 1, close() {} }));
  vi.spyOn(THREE.TextureLoader.prototype, 'load').mockImplementation(function (_u, onLoad) { const t = new THREE.Texture(); setTimeout(() => onLoad?.(t as never), 0); return t as never; });
  const loader = new GLTFLoader(); loader.setMeshoptDecoder(MeshoptDecoder);
  for (const e of index) {
    const b = readFileSync(`${DIR}/${e.file}`);
    const g = await loader.parseAsync(b.buffer.slice(b.byteOffset, b.byteOffset + b.length) as ArrayBuffer, '');
    expect(adoptRocket(e, g.scene, await readBakedHands(g))).toBe(true);
    registerCast(e, new Uint8Array(4), 2, 2);
  }
}, 90_000);
afterAll(() => { resetRocket(); resetRocketNamed(); });

const person = (spec: PedSpec, seed = spec.seed ?? spec.id) => personFor(spec, seed, bodies);

describe('one person of ours, one realistic body', () => {
  it('every named character has one fixed body, the same in every outfit, and no two share it', () => {
    const used = new Map<string, string>();
    for (const [key, n] of Object.entries(NAMED)) {
      expect(of(n.body), `${key} ${n.body}`).toBeDefined();
      expect(of(n.body).age, key).not.toBe('child');
      expect(used.get(n.body), `${key} shares ${n.body}`).toBeUndefined();
      used.set(n.body, key);
    }
    for (const m of CAST_MEMBERS) {
      const all = OUTFIT_KEYS.map((k) => person(castSpec(m.id, k))!);
      expect(all.map((p) => p.body), m.id).toEqual(all.map(() => NAMED[`cast-${m.id}`].body));
      expect(of(all[0].body).sex, m.id).toBe(m.sex);
      expect(new Set(all.map((p) => JSON.stringify([p.look.colour.skin, p.look.colour.hair, p.look.build.bmi]))).size, `${m.id} is one person`).toBe(1);
    }
  });
  it('gives a deep-skinned person a face photographed deep or brown', () => {
    for (const s of PED_SPECS) {
      const p = person(s); if (!p || s.role === 'cop' || s.role === 'player') continue;
      if (!NAMED[s.seed ?? s.id] && lstar(s.skin) < DARK_SPEC) expect(['brown', 'deep'], s.id).toContain(of(p.body).tone);
    }
  });
  it('keeps the player one person through every outfit', () => {
    const players = PED_SPECS.filter((s) => s.role === 'player' && s.group);
    expect(players.length).toBeGreaterThanOrEqual(40);
    for (const g of new Set(players.map((s) => s.group))) {
      const all = players.filter((s) => s.group === g).map((s) => person(s)!);
      expect(new Set(all.map((p) => p.body)).size, g).toBe(1);
      expect(new Set(all.map((p) => JSON.stringify(p.look.build))).size, g).toBe(1);
      expect(all[0].body, g).toBe(PLAYER_BODY[g!]);
    }
  });
  it('gives children the children bodies, plain, and grown-ups never a child body', () => {
    let kids = 0;
    for (const s of PED_SPECS) {
      const p = person(s);
      if (!p) continue;
      const b = of(p.body);
      if (s.age === 'kid') { kids++; expect(b.age, s.id).toBe('child'); expect(p.look.hat, s.id).toBeNull(); expect(p.look.accessories, s.id).toEqual([]); }
      else expect(b.age, s.id).not.toBe('child');
      if (s.role === 'civilian' && s.sex !== 'x') expect(b.sex, s.id).toBe(s.sex);
    }
    expect(kids).toBeGreaterThan(0);
  });
  it('keeps our own body where the set cannot show who they are: teenagers and the Hasidic neighbours', () => {
    for (const s of PED_SPECS) if (s.age === 'teen' || s.group === 'hj') expect(person(s), s.id).toBeNull();
  });
  it('puts officers in a plain dark uniform on one of three bodies', () => {
    const cop = PED_SPECS[pedVariantIndex('cop')], seen = new Set<string>();
    for (let i = 0; i < 24; i++) {
      const p = person(cop, `cop-${i}`)!;
      expect(OFFICER_BODIES).toContain(p.body); seen.add(p.body);
      expect(p.look.colour.skin).toBeUndefined();
      expect(p.look.colour.bottom).toBe('#161c2e');
      expect(p.look.accessories).toEqual([]);
    }
    expect(seen.size).toBeGreaterThan(1);
  });
  it('never dresses a stranger as a cook, a builder or in a faith they do not have, and never as a named one kept apart', () => {
    for (const s of PED_SPECS.filter((s) => s.role === 'civilian')) {
      const p = person(s); if (!p) continue;
      const t = of(p.body).tags ?? [];
      for (const bad of ['cook', 'hardhat']) expect(t, s.id).not.toContain(bad);
      if (t.includes('hijab')) expect(s.hat, s.id).toBe('hijab');
      expect(['Male_Adult_12', 'Female_Adult_01', 'Elder_Female_02', 'Elder_Male_02', 'East_Male_01', 'East_Female_02']).not.toContain(p.body);
    }
  });
});

describe('the built person', () => {
  const finite = (g: THREE.Object3D): { min: number; max: number } => {
    g.updateMatrixWorld(true);
    const P = new THREE.Vector3(); let min = 9, max = -9;
    (g.getObjectByName('body') as THREE.Object3D).traverse((o) => {
      const s = o as THREE.SkinnedMesh; if (!s.isSkinnedMesh) return;
      s.skeleton.update();
      for (let i = 0; i < s.geometry.attributes.position.count; i++) { s.getVertexPosition(i, P).applyMatrix4(s.matrixWorld); expect(Number.isFinite(P.x + P.y + P.z)).toBe(true); min = Math.min(min, P.y); max = Math.max(max, P.y); }
    });
    return { min, max };
  };
  const named = (): Array<[string, PedSpec]> => [...CAST_MEMBERS.map((m): [string, PedSpec] => [m.id, castSpec(m.id)]), ...['odette', 'dj', 'cop'].map((n): [string, PedSpec] => [n, PED_SPECS[pedVariantIndex(n)]]),
    ...(['kid', 'old'] as const).map((a): [string, PedSpec] => [a, PED_SPECS.find((s) => s.age === a && s.role === 'civilian' && s.group !== 'hj')!]),
    // the population has no girl among its children yet: one made from a boy's spec, so the girls' bodies are built too
    ['girl', { ...PED_SPECS.find((s) => s.age === 'kid')!, id: 'girl', seed: 'girl', sex: 'f' }]];

  it('stands on the ground, walks, vaults, sits and closes a hand', () => {
    expect(rocketCount()).toBe(index.length);
    for (const [name, spec] of named()) {
      const m = buildNamed(spec, spec.seed ?? spec.id, 0)!;
      expect(m, name).not.toBeNull();
      expect(m.spec.age, name).toBe(spec.age);
      const a = new AnimController(m, PLAYER_GAIT);
      for (let i = 0; i < 40; i++) a.update(1 / 60, { speed: 0 });
      const e = finite(m.group);
      expect(Math.abs(e.min), name).toBeLessThan(0.06);
      expect(e.max, name).toBeGreaterThan(spec.age === 'kid' ? 1.15 : 1.45);
      expect(e.max, name).toBeLessThan(2.1);
      for (let i = 0; i < 20; i++) a.update(1 / 60, { speed: 1.3 });
      finite(m.group);
      for (let i = 0; i < 20; i++) a.update(1 / 60, { speed: 3, jump: { phase: 'air', t: 0.2, vy: 0.5 } });
      finite(m.group);
      sitPose(m, 0.47); finite(m.group);
      const h = handsOf(m.group)!; h.set('fist', 'grip'); finite(m.group); h.set('open', 'open');
      const t = rocketTemplate(index.findIndex((x) => x.name === m.group.userData.rocket))!;
      expect(t, name).toBeDefined();
    }
  });
  it('changes nothing while the switch is off', () => {
    expect(personSwap.fn).toBeNull();
    const materials = new Proxy({}, { get: () => () => new THREE.MeshBasicMaterial() }) as never;
    const m = buildPerson(materials, new Rng('off'), { variant: 'odette' });
    expect(m.group.userData.rocket).toBeUndefined();
  });
});

describe('nobody in the wrong body', () => {
  it('a child is only ever on a child body and a grown person never, whatever is held', () => {
    const only = (age: string) => bodies.filter((b) => (b.age === 'child') === (age === 'child'));
    for (const spec of PED_SPECS) {
      for (const pool of [bodies, only('child'), only('grown'), bodies.slice(0, 5)]) {
        const who = personFor(spec, spec.id, pool);
        if (who) expect(of(who.body).age === 'child', `${spec.id} on ${who.body}`).toBe(spec.age === 'kid');
      }
    }
  });
});

describe('the stock knows who is wearing what', () => {
  it('never frees the body of the player, an officer or a shopkeeper, however long it rotates', async () => {
    const freed: string[] = [], scene = new THREE.Group();
    const s = new RocketStock(STOCK.phone, stockOrder(index), async () => true, (name) => ({ entry: { name } }) as unknown as RocketTemplate, (t) => { freed.push(t.entry.name); });
    await s.fill();
    rocketOptions.worn = (g) => s.wore(g);
    const worn = ['player', 'cop', 'odette'].map((id) => {
      const variant = pedVariantIndex(id), spec = PED_SPECS[variant], m = buildNamed(spec, spec.seed ?? spec.id, variant)!;
      expect(m, id).not.toBeNull();
      scene.add(m.group);
      return String(m.group.userData.rocket);
    });
    delete rocketOptions.worn;
    for (let t = 100; t < 6000; t += 2) { s.step(t); await new Promise((r) => setTimeout(r, 0)); }
    expect(freed.length).toBeGreaterThan(20);
    for (const name of worn) expect(freed, name).not.toContain(name);
  });
});

describe('a named person on a body that is already heavy or thin', () => {
  it('is bent from the build that body has, not from an average one', () => {
    let found = 0;
    for (let variant = 0; variant < PED_SPECS.length && found < 4; variant++) {
      const spec = PED_SPECS[variant], seed = `build-${variant}`, who = personFor(spec, spec.seed ?? seed, bodies);
      if (!who || spec.role === 'cop' || !['heavy', 'stocky', 'slim'].includes(of(who.body).build ?? '')) continue;
      const m = buildNamed(spec, spec.seed ?? seed, variant)!;
      const t = [...Array(rocketCount()).keys()].map((i) => rocketTemplate(i)!).find((x) => x.entry.name === who.body)!;
      // the same bake under another name, so that nothing kept from the line above is handed back
      const want = dressRocket({ ...sourceOf(t as never), name: `again-${variant}` }, who.look, spec).levels[0].meshes[0].geometry.getAttribute('position');
      let got: THREE.BufferAttribute | null = null;
      m.group.getObjectByName('body')!.traverse((o) => { const x = o as THREE.SkinnedMesh; if (x.isSkinnedMesh && !got) got = x.geometry.getAttribute('position') as THREE.BufferAttribute; });
      let worst = 0;
      for (let i = 0; i < want.count * 3; i++) worst = Math.max(worst, Math.abs((got as unknown as THREE.BufferAttribute).array[i] - (want as THREE.BufferAttribute).array[i]));
      expect((got as unknown as THREE.BufferAttribute).count, spec.id).toBe(want.count);
      expect(worst, `${spec.id} on ${who.body}`).toBeLessThan(1e-4);
      found++;
    }
    expect(found).toBeGreaterThan(0);
  });
});
