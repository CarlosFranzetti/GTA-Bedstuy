import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { PED_SPECS } from '@/textures/painters/ped';
import { lookFor, LookPicker, metaOf, registerLook, response, signature, SKIN_TONES, skinTone, type RocketLook } from '@/entities/models/rocketLooks';
import { BMI_STEPS, bodySource, bakeRocketSteps, buildKey, buildShapeOf, dressRocket, RK_BONES, rocketBuildStats, shapeField, type BodySource } from '@/entities/models/rocketBuild';
import { hsv, lstar } from '@/textures/painters/pedMix';

const index = JSON.parse(readFileSync('public/rocket/index.json', 'utf8')) as Array<{ name: string; file: string; height: number }>;
const refs = JSON.parse(readFileSync('public/rocketlooks/looks.json', 'utf8'));
for (const e of index) if (refs[e.name]) registerLook(e.name, refs[e.name]);
/** the glb read by hand (no browser): the same node names and attributes the loader gives */
function scene(file: string): THREE.Group {
  const b = readFileSync(`public/rocket/${file}`), n = new DataView(b.buffer, b.byteOffset).getUint32(12, true), j = JSON.parse(new TextDecoder().decode(b.subarray(20, 20 + n))), at = 28 + n;
  const T: Record<number, any> = { 5121: Uint8Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array }, K: Record<string, number> = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };
  const acc = (i: number): THREE.BufferAttribute => { const a = j.accessors[i], v = j.bufferViews[a.bufferView], s = at + (v.byteOffset ?? 0) + (a.byteOffset ?? 0), C = T[a.componentType], len = a.count * K[a.type]; return new THREE.BufferAttribute(new C(b.buffer.slice(b.byteOffset + s, b.byteOffset + s + len * C.BYTES_PER_ELEMENT)), K[a.type], !!a.normalized); };
  const g = new THREE.Group();
  for (const node of j.nodes) { const o = new THREE.Object3D(); o.name = node.name ?? ''; if (node.translation) o.position.fromArray(node.translation); if (RK_BONES.includes(o.name)) g.add(o); }
  for (const m of j.meshes) { const l = new THREE.Group(); l.name = m.name; g.add(l); for (const p of m.primitives) { const geo = new THREE.BufferGeometry(); for (const [k, v] of Object.entries({ POSITION: 'position', NORMAL: 'normal', TEXCOORD_0: 'uv', JOINTS_0: 'skinIndex', WEIGHTS_0: 'skinWeight' })) geo.setAttribute(v, acc(p.attributes[k])); geo.setIndex(acc(p.indices)); const mat = new THREE.MeshStandardMaterial({ name: j.materials[p.material].name }); l.add(new THREE.SkinnedMesh(geo, mat)); } }
  return g;
}
const bodies = index.map((e): BodySource => bodySource(e.name, scene(e.file), e.height));
const civ = PED_SPECS.filter((s) => s.role === 'civilian' && ['adult', 'old'].includes(s.age ?? 'adult'));
const withBuild = (l: RocketLook, bmi: number, old = false): RocketLook => ({ ...l, age: old ? 'old' : 'adult', hat: null, accessories: [], build: { ...l.build, bmi, muscle: 0, type: 'avg' } });
const girth = (b: BodySource, l: RocketLook, y: number): { x: number; z: number } => { const d = dressRocket(b, l, civ[0]); let x = 0, z0 = 9, z1 = -9; for (const m of d.levels[0].meshes) { const P = m.geometry.getAttribute('position'), I = m.geometry.getAttribute('skinIndex'); for (let i = 0; i < P.count; i++) if (Math.abs(P.getY(i) - y) < 0.02 && I.getX(i) < 4) { x = Math.max(x, Math.abs(P.getX(i))); z0 = Math.min(z0, P.getZ(i)); z1 = Math.max(z1, P.getZ(i)); } } d.release(); return { x: x * 2, z: z1 - z0 }; };

describe('looks on the realistic bodies', () => {
  it('finds the eyes of every body in the head picture', () => { for (const b of bodies) { expect(b.eyeY / b.height, b.name).toBeGreaterThan(0.91); expect(b.eyeY / b.height, b.name).toBeLessThan(0.96); expect(b.eyeX).toBeGreaterThan(0.025); expect(b.eyeX).toBeLessThan(0.04); } });
  it('is the same person every time, and different people differ', () => {
    const m = metaOf(index[0].name)!; for (const s of civ.slice(0, 60)) expect(lookFor(m, s)).toEqual(lookFor(m, s));
    expect(new Set(civ.map((s) => JSON.stringify(lookFor(m, s).colour))).size).toBeGreaterThan(civ.length * 0.75);
  });
  it('keeps skin on the curve and inside the range a face can carry', () => {
    for (let i = 1; i < SKIN_TONES.length; i++) expect(lstar(SKIN_TONES[i])).toBeLessThan(lstar(SKIN_TONES[i - 1]));
    for (const s of civ) { const c = skinTone(s.skin, [30, 70], s.id), h = hsv(c); expect(lstar(c)).toBeGreaterThan(26); expect(lstar(c)).toBeLessThan(74); expect(h[0]).toBeGreaterThan(8); expect(h[0]).toBeLessThan(36); }
  });
  it('keeps the light and shade response in a safe band', () => { for (const a of [0.01, 0.1, 0.5]) for (const b of [0.01, 0.1, 0.5]) for (const c of ['skin', 'hair', 'top'] as const) { const r = response(c, [a, a, a], [b, b, b]); expect(r[1]).toBeGreaterThan(0.35); expect(r[1]).toBeLessThanOrEqual(1); } });
  it('greys the hair of elders', () => { const m = metaOf(index[0].name)!; for (const s of civ.filter((x) => x.age === 'old')) expect(hsv(lookFor(m, s).colour.hair!)[1]).toBeLessThan(0.2); });
});
describe('builds', () => {
  it('grow the trunk with weight, front more than side, and leave the eyes and the soles alone', () => {
    for (const b of bodies) {
      const l = lookFor(metaOf(b.name)!, civ[0]), y = b.joints[8][1] + 0.27 * (b.joints[4][1] - b.joints[8][1]); let last = 0;
      for (const bmi of BMI_STEPS) { const g = girth(b, withBuild(l, bmi), y); expect(g.x + g.z, `${b.name} ${bmi}`).toBeGreaterThan(last); last = g.x + g.z; }
      const S = shapeField(b, buildShapeOf(withBuild(l, 38.5))), w = new Float64Array(14); w[3] = 1; const e = S.field([b.eyeX, b.eyeY, b.eyeZ], w); expect(Math.hypot(e[0] - b.eyeX, e[1] - b.eyeY, e[2] - b.eyeZ)).toBeLessThan(0.003);
      w.fill(0); w[12] = 1; const s = S.field([b.joints[12][0], 0, 0], w); expect(Math.abs(s[1])).toBeLessThan(1e-6);
    }
  });
  it('has finite places and unit normals on every level, build and kit, and closed seams', () => {
    for (const b of bodies) for (const [bmi, old, hat] of [[18, false, 'beanie'], [38.5, false, null], [26, true, 'hijab'], [33.5, false, 'fitted']] as const) {
      const l = { ...withBuild(lookFor(metaOf(b.name)!, civ[3]), bmi, old), hat, accessories: ['glasses', 'backpack'] as RocketLook['accessories'] }, d = dressRocket(b, l, civ[3]);
      for (const lv of d.levels) for (const m of lv.meshes) {
        const P = m.geometry.getAttribute('position').array, N = m.geometry.getAttribute('normal').array, n = P.length / 3; let bad = 0;
        for (let i = 0; i < P.length; i++) if (!Number.isFinite(P[i]) || !Number.isFinite(N[i])) bad++;
        expect(bad, `${b.name} ${lv.name}`).toBe(0); expect(m.geometry.getAttribute('aPiece').count).toBe(n); const ix = m.geometry.getIndex()!; let mx = 0; for (let i = 0; i < ix.count; i++) mx = Math.max(mx, ix.getX(i)); expect(mx).toBeLessThan(n);
      }
      expect(d.triangles).toBeLessThan(10500); expect(d.joints.flat().every(Number.isFinite)).toBe(true); d.release();
    }
  });
  it('shares one geometry between people of one build and lets unused ones go', () => {
    const b = bodies[0], l = withBuild(lookFor(metaOf(b.name)!, civ[0]), 26), a = dressRocket(b, l, civ[0]), c = dressRocket(b, { ...l, seed: 'x' }, civ[1]);
    expect(a.levels[0].meshes[0].geometry).toBe(c.levels[0].meshes[0].geometry); expect(a.levels[0].meshes[0].material).not.toBe(c.levels[0].meshes[0].material); a.release(); c.release();
    for (let i = 0; i < 60; i++) dressRocket(bodies[i % 7], withBuild(l, BMI_STEPS[i % BMI_STEPS.length], i % 2 === 0), civ[0]).release();
    expect(rocketBuildStats().kept).toBeLessThanOrEqual(24); expect(buildKey(buildShapeOf(l))).toBe('26');
    let steps = 0; const it = bakeRocketSteps(b, { ...l, hat: 'kufi' }, civ[0]); while (!it.next().done) steps++; expect(steps).toBeGreaterThan(3);
  });
});
describe('the picker', () => {
  it('avoids the same body in the same colours near another', () => {
    const p = new LookPicker(), m = metaOf(index[0].name)!, A = { body: 'a', look: lookFor(m, civ[0]) }; p.add(A, 'a', A.look, 0, 0);
    const B = { body: 'b', look: lookFor(m, civ.find((s) => signature(lookFor(m, s)).split('/')[0] !== signature(A.look).split('/')[0])!) };
    expect(p.choose([A, B], 5, 0)).toBe(B); expect(p.choose([A, B], 500, 0)).toBe(A); p.remove(A); expect(p.size).toBe(0);
  });
});
