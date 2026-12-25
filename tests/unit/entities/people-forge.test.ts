// STOPS2: looks made in slices during play. The forge's rules with stand-in parts; then the real thing on the people pack:
// a bake in slices is the whole bake pixel for pixel (also when another bake cuts in), a look made in slices leaves nothing to
// build, and a street pick of a look that is not made gets somebody who exists, without a bake and with the same random draws.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { Rng } from '@/core/Rng';
import type { IMaterialLibrary } from '@/world/types';
import { PeopleForge } from '@/entities/models/pedForge';
import { buildMhPedModel, clearPeople, dressLod, jointFor, lookReady, lookSteps, madeLooks, parseShape, registerShape, setLookDefer, shapeFor, topHemY, type MhShape } from '@/entities/models/pedMesh';
import { bodyTypeOf } from '@/entities/models/pedBodyTypes';
import { PED_SPECS } from '@/textures/painters/ped';
import { bakeSkin, bakeSkinSteps, bakeStats, type BakeInput } from '@/textures/painters/pedSkinPaint';
import { resetWardrobe, setWardrobeCap } from '@/textures/painters/pedWardrobe';

type Who = { group: string; sex: string; age: string; role: string };
function rig(people: Record<number, Who>, o: { slices?: number; sliceMs?: number; room?: number; think?: number[] } = {}) {
  let t = 0, room = o.room ?? 0;
  const ready = new Set<number>(), started: number[] = [], thinks = [...(o.think ?? [])];
  const f = new PeopleForge(null, {
    now: () => t, peopleReady: () => true, ready: (v) => ready.has(v), made: () => [...ready].sort((a, b) => a - b), who: (v) => people[v] ?? null,
    room: () => room, think: () => { const v = thinks.shift() ?? -1; if (!ready.has(v)) room--; return v; },
    steps: function* (v) { started.push(v); for (let i = 0; i < (o.slices ?? 4); i++) { t += o.sliceMs ?? 1; if (i < (o.slices ?? 4) - 1) yield; } ready.add(v); },
  });
  return { f, ready, started, tick: (ms: number) => { t += ms; } };
}
const civ = (group: string, sex: string, age = 'adult'): Who => ({ group, sex, age, role: 'civilian' });

describe('the forge: stand-ins and slices', () => {
  const people = { 1: civ('ba', 'm'), 2: civ('ba', 'f'), 3: civ('la', 'm'), 4: civ('ba', 'm'), 5: civ('wh', 'f'), 6: civ('ba', 'm', 'kid'), 7: { ...civ('ba', 'm'), role: 'cop' }, 8: civ('ea', 'x'), 9: civ('ba', 'm') };

  it('a look that is made is used as it is', () => {
    const r = rig(people); r.ready.add(1);
    expect(r.f.defer(1)).toBe(1);
    expect(r.f.pending).toBe(0);
  });

  it('a look that is not made is queued and somebody of the same group, sex and age stands in; then same sex and age; then same age', () => {
    const r = rig(people); r.ready.add(1); r.ready.add(2); r.ready.add(3);
    expect(r.f.defer(4)).toBe(1);            // ba man -> the ba man who exists
    expect(r.f.defer(5)).toBe(2);            // wh woman -> a woman of her age
    expect(r.f.defer(8)).toBe([1, 2, 3][8 % 3]); // nobody of that sex: any adult civilian
    expect(r.f.pending).toBe(3);
    expect(r.f.deferred).toBe(3);
    r.f.defer(4);
    expect(r.f.pending).toBe(3);             // queued once
  });

  it('nobody of that age yet: the nearest age stands in, then anybody, and the look is queued (built at once it cost 0.8 s in one frame)', () => {
    const r = rig(people); r.ready.add(1);
    expect(r.f.defer(6)).toBe(1);            // no child and no teenager made: a neighbour comes instead, the child is made for later
    expect(r.f.pending).toBe(1);
    expect(r.f.deferred).toBe(1);
    expect(r.f.direct).toBe(0);
    r.ready.add(6);
    expect(r.f.defer(6)).toBe(6);            // and from then on children are on the street
  });

  it('not a civilian, or nobody made at all: built at once, not queued', () => {
    const none = rig(people);
    expect(none.f.defer(6)).toBe(6);
    expect(none.f.direct).toBe(1);
    const r = rig(people); r.ready.add(1);
    expect(r.f.defer(7)).toBe(7);            // a uniform is never replaced
    expect(r.f.pending).toBe(0);
    expect(r.f.direct).toBe(1);
    r.ready.add(7);
    expect(r.f.defer(9)).toBe(1);            // and a uniform never stands in
  });

  it('works for about the budget each frame and no longer than one slice over it', () => {
    const r = rig(people, { slices: 10, sliceMs: 1 }); r.ready.add(1);
    r.f.defer(4);
    expect(r.f.step(3)).toBe(3);
    expect(r.ready.has(4)).toBe(false);
    r.f.step(3); r.f.step(3);
    expect(r.ready.has(4)).toBe(false);      // 9 of 10 slices
    r.f.step(3);
    expect(r.ready.has(4)).toBe(true);
    expect(r.f.built).toBe(1);
    expect(r.f.pending).toBe(0);
    expect(r.f.worstSliceMs).toBe(1);
    expect(r.f.defer(4)).toBe(4);            // from now on the street gets the look itself
  });

  it('a queued look the street built meanwhile is skipped', () => {
    const r = rig(people); r.ready.add(1);
    r.f.defer(4); r.f.defer(9);
    r.ready.add(4);
    for (let i = 0; i < 10; i++) r.f.step(2);
    expect(r.started).toEqual([9]);
  });

  it('with nothing asked for it thinks of new people while the wardrobe has room, then rests for good', () => {
    const r = rig(people, { room: 2, think: [3, 5, 2] });
    for (let i = 0; i < 40; i++) r.f.step(2);
    expect(r.started).toEqual([3, 5]);
    expect(r.f.built).toBe(2);
    for (let i = 0; i < 40; i++) r.f.step(2);
    expect(r.started).toEqual([3, 5]);
  });

  it('a look whose slices throw is dropped and the game goes on', () => {
    let n = 0;
    const f = new PeopleForge(null, { now: () => 0, peopleReady: () => true, ready: () => false, made: () => [], who: () => civ('ba', 'm'), room: () => 0, think: () => 0,
      steps: function* () { n++; yield; throw new Error('bake'); } });
    f.want(3);
    for (let i = 0; i < 5; i++) f.step(1);
    expect(n).toBe(1);
    expect(f.pending).toBe(0);
  });

  it('enable sets and clears the hook of the people builder', () => {
    const r = rig(people);
    r.f.enable(true); expect(r.f.enabled).toBe(true);
    r.f.dispose(); expect(r.f.enabled).toBe(false);
    setLookDefer(null);
  });
});

// ---------------------------------------------------------------- the real pack

type Fs = { readFileSync(p: URL): { buffer: ArrayBufferLike; byteOffset: number; byteLength: number }; readdirSync(p: URL): string[] };
const nodeFs = async (): Promise<Fs> => (await import(/* @vite-ignore */ 'node:' + 'fs')) as unknown as Fs;
const DIR = new URL('../../../src/assets/models/people/', import.meta.url);
const g = globalThis as unknown as Record<string, unknown>;
let last: Uint8ClampedArray | null = null, puts = 0;
const shapes: MhShape[] = [];
const hash = (a: Uint8ClampedArray): number => { let h = 2166136261 >>> 0; for (let i = 0; i < a.length; i++) { h ^= a[i]; h = Math.imul(h, 16777619); } return h >>> 0; };
class Mats implements IMaterialLibrary {
  private m = new THREE.MeshBasicMaterial();
  get(): THREE.Material { return this.m; } awning(): THREE.Material { return this.m; } sign(): THREE.Material { return this.m; } carPaint(): THREE.Material { return this.m; } setNight(): void { /* none */ }
}
function input(id: string): BakeInput {
  const v = PED_SPECS.findIndex((s) => s.id === id), spec = PED_SPECS[v], s = shapes.find((x) => x.name === shapeFor(spec))!;
  const L = dressLod(s, spec, s.lods.hi, true), bt = bodyTypeOf(spec), R: Record<string, number[]> = {};
  for (const [k, p] of Object.entries(s.rig)) R[k] = jointFor(k, p, bt);
  return { position: L.faceDelta ? L.position.map((x, i) => x - L.faceDelta![i]) : L.position, normal: L.normal, uv: L.uv, index: L.index, joints: L.joints, weights: L.weights,
    landmarks: s.landmarks, rig: R, headRings: s.headRings as number[][], topHem: topHemY(s, spec), spec };
}

describe('looks in slices on the people pack', () => {
  beforeAll(async () => {
    g.ImageData = class { constructor(public data: Uint8ClampedArray, public width: number, public height: number) {} };
    g.document = { createElement: () => ({ width: 0, height: 0, getContext: () => ({ putImageData: (d: { data: Uint8ClampedArray }) => { last = d.data; puts++; } }) }) };
    clearPeople(); resetWardrobe();
    const fs = await nodeFs();
    for (const f of fs.readdirSync(DIR).filter((n) => n.endsWith('.glb')).sort()) {
      const b = fs.readFileSync(new URL(f, DIR));
      const s = await parseShape(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer);
      shapes.push(s); registerShape(s);
    }
  }, 60000);
  afterAll(() => { delete g.document; delete g.ImageData; clearPeople(); resetWardrobe(); setWardrobeCap(null); setLookDefer(null); });

  it('a bake in slices gives the pixels of the whole bake, in many slices, also when another bake cuts in', () => {
    for (const id of ['ba-hoodie-fade', 'me-hijabi', 'ba-elder']) {
      const a = input(id), other = input('wh-flannel');
      bakeSkin(a, 256); const whole = hash(last!);
      let n = 0, worst = 0, sum = 0;
      const it = bakeSkinSteps(a, 256, 512);
      for (;;) { const t0 = performance.now(), r = it.next(), ms = performance.now() - t0; n++; sum += ms; if (ms > worst) worst = ms; if (r.done) break; }
      expect(hash(last!), id).toBe(whole);
      expect(n, id).toBeGreaterThan(30);
      expect(worst, `${id}: longest slice ${worst.toFixed(1)} of ${sum.toFixed(1)} ms`).toBeLessThan(sum * 0.5);
      console.log(`[forge] ${id} 256 px: ${n} slices, whole ${sum.toFixed(0)} ms, longest slice ${worst.toFixed(1)} ms`);
      // another person is baked while this one is paused half way: the shared maps are overwritten, so it starts over and still ends right
      const it2 = bakeSkinSteps(a, 256, 512);
      for (let i = 0; i < 20; i++) it2.next();
      bakeSkin(other, 256);
      expect(hash(last!)).not.toBe(whole);
      for (;;) if (it2.next().done) break;
      expect(hash(last!), `${id} after an interruption`).toBe(whole);
    }
  }, 300000);

  it('a look made in slices leaves nothing to paint or mesh for its first person', () => {
    const mats = new Mats(), v = PED_SPECS.findIndex((s) => s.id === 'ba-sundress');
    expect(lookReady(mats, v)).toBe(false);
    let n = 0, worst = 0, sum = 0;
    const it = lookSteps(mats, v);
    for (;;) { const t0 = performance.now(), r = it.next(), ms = performance.now() - t0; n++; sum += ms; if (ms > worst) worst = ms; if (r.done) break; }
    console.log(`[forge] a whole look (512 px map, three levels): ${n} slices, ${sum.toFixed(0)} ms, longest slice ${worst.toFixed(0)} ms (${(100 * worst / sum).toFixed(0)} percent)`);
    expect(lookReady(mats, v)).toBe(true);
    expect(madeLooks(mats)).toContain(v);
    const bakes = bakeStats.count, t0 = performance.now();
    const m = buildMhPedModel(mats, new Rng(5), { variant: v })!;
    const ms = performance.now() - t0;
    expect(bakeStats.count).toBe(bakes);                 // no bake
    expect(m.variant).toBe(v);
    expect(ms).toBeLessThan(sum * 0.25);                 // assembling bones and meshes only
    // and the same look built the old way, on another library, has the same triangles
    const m2 = buildMhPedModel(new Mats(), new Rng(5), { variant: v })!;
    expect(m.triangles).toBe(m2.triangles);
  }, 300000);

  it('a street pick of a look that is not made is given somebody who exists: no bake in that call, the same draws, and the look arrives in slices', () => {
    const mats = new Mats();
    resetWardrobe(); setWardrobeCap(1000);
    // the people who exist: the opening crowd, built the old way
    const crowd = new Rng('crowd');
    for (let i = 0; i < 30; i++) buildMhPedModel(mats, crowd);
    const made0 = madeLooks(mats).length;
    expect(made0).toBeGreaterThan(10);
    // the same street stream with and without the forge
    const plain = new Rng('street'), with_ = new Rng('street');
    const uploaded: THREE.Texture[] = [];
    const forge = new PeopleForge(mats, { upload: (t) => uploaded.push(t) });
    const bakes0 = bakeStats.count;
    forge.enable(true);
    const got: number[] = [];
    for (let i = 0; i < 25; i++) { const m = buildMhPedModel(mats, with_)!; got.push(m.variant); expect(PED_SPECS[m.variant]).toBeTruthy(); }
    forge.enable(false);
    const bakedWith = bakeStats.count - bakes0;
    expect(forge.deferred).toBeGreaterThan(10);
    expect(bakedWith).toBe(forge.direct);                // only the people nobody could stand in for were baked in their frame
    expect(bakedWith).toBe(0);
    const after = with_.next();
    // without the forge (a second library, the wardrobe as it was): the stream ends at the same place
    const mats2 = new Mats();
    for (let i = 0; i < 25; i++) buildMhPedModel(mats2, plain);
    expect(plain.next()).toBe(after);
    // the queued looks are made in slices and then worn by the next people who pick them
    const pending = forge.pending;
    expect(pending).toBeGreaterThan(10);
    for (let i = 0; i < 200000 && forge.pending > 0; i++) forge.step(1);
    expect(forge.pending).toBe(0);
    expect(forge.built).toBeGreaterThanOrEqual(pending);
    expect(uploaded.length).toBe(forge.built);            // each finished map is handed over for its upload, once
    expect(new Set(uploaded).size).toBe(uploaded.length);
    expect(madeLooks(mats).length).toBeGreaterThanOrEqual(made0 + pending);
    console.log(`[forge] 25 newcomers: ${forge.deferred} stand-ins, ${forge.direct} built at once; ${forge.built} looks made in slices, longest slice ${forge.worstSliceMs.toFixed(0)} ms`);
  }, 900000);
});
