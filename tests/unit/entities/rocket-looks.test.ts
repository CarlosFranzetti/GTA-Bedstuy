import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { PED_SPECS } from '@/textures/painters/ped';
import { hasMask, lookMaterial, setLook, lookFor, LookPicker, maskOf, metaOf, registerCast, response, signature, SKIN_RANGE, SKIN_TONES, skinTarget, skinTone, lin, type CastEntry, type RocketLook, type V3 } from '@/entities/models/rocketLooks';
import { BMI_STEPS, bodySource, bakeRocketSteps, buildKey, buildShapeOf, dressRocket, RK_BONES, rocketBuildStats, shapeField, sourceBmi, type BodySource } from '@/entities/models/rocketBuild';
import { byAge, drawOrder, joinRocketLooks, releaseRocketLook, stepRocketLooks, TONE_WEIGHT } from '@/entities/models/rocketDress';
import { ROCKET_HATS } from '@/entities/models/rocketHats';
import { hsv, lstar } from '@/textures/painters/pedMix';

const index = JSON.parse(readFileSync('public/rocket/index.json', 'utf8')) as Array<CastEntry & { file: string; height: number; age: string; build: string; sex: string }>;
const { default: sharp } = await import('sharp');
await MeshoptDecoder.ready;
for (const e of index) { const { data, info } = await sharp(`public/rocket/${e.mask}`).greyscale().raw().toBuffer({ resolveWithObject: true }); registerCast(e, data, info.width, info.height); }
/** the glb read by hand (no browser): the same node names and attributes the loader gives */
function scene(file: string): THREE.Group {
  const b = readFileSync(`public/rocket/${file}`), n = new DataView(b.buffer, b.byteOffset).getUint32(12, true), j = JSON.parse(new TextDecoder().decode(b.subarray(20, 20 + n))), bin = b.subarray(28 + n);
  const T: Record<number, any> = { 5121: Uint8Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array }, K: Record<string, number> = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };
  const views = new Map<number, Uint8Array>();
  const view = (i: number): Uint8Array => { let out = views.get(i); if (!out) { const v = j.bufferViews[i], x = v.extensions?.EXT_meshopt_compression; if (x) { out = new Uint8Array(x.count * x.byteStride); MeshoptDecoder.decodeGltfBuffer(out, x.count, x.byteStride, bin.subarray(x.byteOffset ?? 0, (x.byteOffset ?? 0) + x.byteLength), x.mode, x.filter); } else out = new Uint8Array(bin.subarray(v.byteOffset ?? 0, (v.byteOffset ?? 0) + v.byteLength)); views.set(i, out); } return out; };
  const acc = (i: number): THREE.BufferAttribute => { const a = j.accessors[i], u = view(a.bufferView), C = T[a.componentType], k = K[a.type], stride = j.bufferViews[a.bufferView].byteStride ?? k * C.BYTES_PER_ELEMENT, out = new C(a.count * k), one = k * C.BYTES_PER_ELEMENT;
    for (let v = 0; v < a.count; v++) new Uint8Array(out.buffer, v * one, one).set(u.subarray((a.byteOffset ?? 0) + v * stride, (a.byteOffset ?? 0) + v * stride + one)); return new THREE.BufferAttribute(out, k, !!a.normalized); };
  const g = new THREE.Group();
  for (const node of j.nodes) { const o = new THREE.Object3D(); o.name = node.name ?? ''; if (node.translation) o.position.fromArray(node.translation); if (RK_BONES.includes(o.name)) g.add(o); }
  for (const m of j.meshes) { const l = new THREE.Group(); l.name = m.name; g.add(l); for (const p of m.primitives) { const geo = new THREE.BufferGeometry(); for (const [k, v] of Object.entries({ POSITION: 'position', NORMAL: 'normal', TEXCOORD_0: 'uv', JOINTS_0: 'skinIndex', WEIGHTS_0: 'skinWeight' })) geo.setAttribute(v, acc(p.attributes[k])); geo.setIndex(acc(p.indices)); const mat = new THREE.MeshStandardMaterial({ name: j.materials[p.material].name }); l.add(new THREE.SkinnedMesh(geo, mat)); } }
  return g;
}
const PAR = [-1, 0, 1, 2, 2, 4, 2, 6, 1, 8, 1, 10, 9, 11];
const bodies = index.map((e): BodySource => bodySource(e.name, scene(e.file), e.height, e.build));
const grown = bodies.filter((b) => b.height >= 1.5);
const lum = (c: V3): number => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
const civ = PED_SPECS.filter((s) => s.role === 'civilian' && ['adult', 'old'].includes(s.age ?? 'adult'));
const withBuild = (l: RocketLook, bmi: number, old = false): RocketLook => ({ ...l, age: old ? 'old' : 'adult', hat: null, accessories: [], build: { ...l.build, bmi, muscle: 0, type: 'avg' } });
const girth = (b: BodySource, l: RocketLook, y: number): { x: number; z: number } => { const d = dressRocket(b, l, civ[0]); let x = 0, z0 = 9, z1 = -9; for (const m of d.levels[0].meshes) { const P = m.geometry.getAttribute('position'), I = m.geometry.getAttribute('skinIndex'); for (let i = 0; i < P.count; i++) if (Math.abs(P.getY(i) - y) < 0.04 && I.getX(i) < 4) { x = Math.max(x, Math.abs(P.getX(i))); z0 = Math.min(z0, P.getZ(i)); z1 = Math.max(z1, P.getZ(i)); } } d.release(); return { x: x * 2, z: z1 - z0 }; };

describe('looks on the realistic bodies', () => {
  it('finds the eyes of every body in the head picture', () => { for (const b of bodies) { expect(b.eyeY / b.height, b.name).toBeGreaterThan(0.89); expect(b.eyeY / b.height, b.name).toBeLessThan(0.96); expect(b.eyeX / Math.min(1, b.height / 1.75), b.name).toBeGreaterThan(0.025); expect(b.eyeX, b.name).toBeLessThan(0.04); } });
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
      for (const bmi of BMI_STEPS) { const g = girth(b, withBuild(l, bmi), y); if (bmi > sourceBmi(b) - 3.5) { expect(g.x + g.z, `${b.name} ${bmi}`).toBeGreaterThan(last); } last = g.x + g.z; }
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
      if (process.env.RK_REPORT) console.log(b.name, bmi, hat, d.triangles);
      expect(d.triangles, b.name).toBeLessThan(8500 + 1000); expect(d.joints.flat().every(Number.isFinite)).toBe(true); d.release();      // the final bake allows 8,500 bare (it was about 7,900); a hat, a bag and glasses go on top
    }
  });
  it('shares one geometry between people of one build and lets unused ones go', () => {
    const b = bodies[0], l = withBuild(lookFor(metaOf(b.name)!, civ[0]), 26), a = dressRocket(b, l, civ[0]), c = dressRocket(b, { ...l, seed: 'x' }, civ[1]);
    expect(a.levels[0].meshes[0].geometry).toBe(c.levels[0].meshes[0].geometry); expect(a.levels[0].meshes[0].material).not.toBe(c.levels[0].meshes[0].material); a.release(); c.release();
    for (let i = 0; i < 60; i++) dressRocket(bodies[i % bodies.length], withBuild(l, BMI_STEPS[i % BMI_STEPS.length], i % 2 === 0), civ[0]).release();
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
describe('joined to the people the game builds', () => {
  it('colours at once, bends later in steps, moves the joints with the skin and lets go', () => {
    const hooks: any = {}, ts = index.map((e, k) => { const b = bodies[k], bones = RK_BONES.map((n, i) => ({ name: /^(elbow|knee)/.test(n) ? n.slice(0, -1) : n, parent: PAR[i], position: new THREE.Vector3(...b.joints[i]).sub(PAR[i] < 0 ? new THREE.Vector3() : new THREE.Vector3(...b.joints[PAR[i]])) })); return { entry: e, bones, levels: (['close', 'mid', 'far'] as const).map((l) => b.levels[l].map((p) => ({ geometry: p.geo, material: Object.assign(p.mat, { name: p.part }) }))), halfWidth: () => 0.2 }; });
    joinRocketLooks(hooks, ts);
    const people = civ.slice(0, 12).map((spec, i) => {
      const pool = ts.map((_t, k) => k).filter((k) => bodies[k].female === (spec.sex === 'f') && bodies[k].height >= 1.5), t = ts[hooks.choose(spec, pool, `p${i}`)];
      const bones = t.bones.map((b) => { const o = new THREE.Bone(); o.name = b.name; o.position.copy(b.position); return o; }), group = new THREE.Group(), lod = new THREE.LOD(); lod.name = 'pedLod';
      bones.forEach((b, k) => (PAR[k] < 0 ? group : bones[PAR[k]]).add(b)); group.updateMatrixWorld(true); const sk = new THREE.Skeleton(bones);
      for (const l of t.levels) { const g = new THREE.Group(); for (const p of l) { const m = new THREE.SkinnedMesh(p.geometry, p.material); m.bind(sk, new THREE.Matrix4()); g.add(m); } lod.addLevel(g, 1); } group.add(lod);
      hooks.dress({ group }, spec, t, `p${i}`); return { group, sk, bones };
    });
    let steps = 0; while (stepRocketLooks(0.5) && steps++ < 1e5); expect(steps).toBeGreaterThan(5);
    for (const p of people) { p.group.scale.setScalar(1); p.group.updateMatrixWorld(true); p.sk.update(); const id = new THREE.Matrix4(); p.bones.forEach((_b, i) => { const m = new THREE.Matrix4().fromArray(p.sk.boneMatrices as Float32Array, i * 16); m.elements.forEach((v, k) => expect(Math.abs(v - id.elements[k])).toBeLessThan(1e-4)); }); releaseRocketLook(p.group); }
  });
});
describe('hats laid round the measured head', () => {
  it('cover the head above the rim, face outward and stay cheap', () => {
    const report: string[] = [];
    for (const b of bodies.filter((x) => !metaOf(x.name)!.ownHat)) for (const hat of [...ROCKET_HATS].filter((h) => h !== 'kippah')) {
      const look: RocketLook = { ...lookFor(metaOf(b.name)!, civ[0]), hat: hat as RocketLook['hat'], accessories: [] }, d = dressRocket(b, look, civ[0]), bare = dressRocket(b, { ...look, hat: null }, civ[0]);
      const g = d.levels[0].meshes.map((m) => m.geometry).find((x) => { const a = x.getAttribute('aPiece'); for (let i = 0; i < a.count; i++) if (a.getW(i) > 0.1) return true; return false; })!;
      const a = g.getAttribute('aPiece'), P = g.getAttribute('position'), N = g.getAttribute('normal'), y0 = d.joints[3][1], c = [0, b.skullC[1], b.skullC[2] + d.joints[3][2] - b.joints[3][2]]; void y0;
      let out = 0, n = 0; for (let i = 0; i < a.count; i++) if (a.getW(i) > 0.1 && P.getY(i) > c[1] + 0.03) { n++; if ((P.getX(i) - c[0]) * N.getX(i) + (P.getY(i) - c[1]) * N.getY(i) + (P.getZ(i) - c[2]) * N.getZ(i) > 0) out++; }
      const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })), ray = new THREE.Raycaster(), idx = g.getIndex()!; let bad = 0, all = 0;
      const piece = new THREE.BufferGeometry(); piece.setAttribute('position', P); const keep: number[] = []; for (let i = 0; i < idx.count; i += 3) if (a.getW(idx.getX(i)) > 0.1) keep.push(idx.getX(i), idx.getX(i + 1), idx.getX(i + 2)); piece.setIndex(keep); m.geometry = piece;
      const used = new Set<number>(idx.array as ArrayLike<number> as number[]), W = g.getAttribute('skinWeight'), I = g.getAttribute('skinIndex');
      for (let i = 0; i < a.count; i++) { if (!used.has(i) || a.getW(i) > 0.1 || I.getX(i) !== 3 || W.getX(i) < 0.9 || P.getY(i) < b.eyeY + d.joints[3][1] - b.joints[3][1] + 0.066) continue; all++; const o = new THREE.Vector3().fromBufferAttribute(P, i), dir = o.clone().sub(new THREE.Vector3(c[0], c[1], c[2])).normalize(); ray.set(o, dir); if (!ray.intersectObject(m).length) bad++; }
      report.push(`${b.name} ${hat} +${d.triangles - bare.triangles} tris ${d.triangles} outward ${out}/${n} uncovered ${bad}/${all}`);
      expect(out / n, `${b.name} ${hat} outward`).toBeGreaterThan(0.85); expect(bad / Math.max(1, all), `${b.name} ${hat} uncovered`).toBeLessThan(0.02); expect(d.triangles).toBeLessThan(9000);
      d.release(); bare.release();
    }
    if (process.env.RK_REPORT) console.log(report.join('\n'));
  });
});
describe('a street of seventeen people', () => {
  it('shows no body twice in the same top and trousers', () => {
    const rows: string[] = []; let pairs = 0, twins = 0, near = 0;
    const lab = (c: string): number[] => { const n = parseInt(c.slice(1), 16), f = [n >> 16, (n >> 8) & 255, n & 255].map((v) => Math.pow(v / 255, 2.2)), X = (0.4124 * f[0] + 0.3576 * f[1] + 0.1805 * f[2]) / 0.95, Y = 0.2126 * f[0] + 0.7152 * f[1] + 0.0722 * f[2], Z = (0.0193 * f[0] + 0.1192 * f[1] + 0.9505 * f[2]) / 1.089, k = Math.cbrt; return [116 * k(Y) - 16, 500 * (k(X) - k(Y)), 200 * (k(Y) - k(Z))]; };
    const dE = (a: string, b: string): number => { const p = lab(a), q = lab(b); return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]); };
    for (let street = 0; street < 40; street++) {
      const pick = new LookPicker(), out: Array<{ body: string; look: RocketLook }> = [];
      for (let i = 0; i < 17; i++) { const s = civ[(street * 53 + i * 29) % civ.length], c = grown.filter((b) => b.female === (s.sex === 'f')).flatMap((b) => [0, 1, 2].map((t) => ({ t, body: b.name, look: lookFor(metaOf(b.name)!, s, `${street}:${i}`, t) }))).sort((a, b) => a.t - b.t), w = pick.choose(c, 0, 0); pick.add({}, w.body, w.look, 0, 0); out.push(w); }
      for (let i = 0; i < 17; i++) for (let j = 0; j < i; j++) if (out[i].body === out[j].body) { pairs++; const a = out[i].look.colour, b = out[j].look.colour, big = (c: typeof a): string => (c.layer ?? c.top)!, t = dE(big(a), big(b)), l = dE(a.bottom!, b.bottom!); if (t < 10 && l < 10) twins++; else if (t < 10) near++; }
    }
    rows.push(`same-body pairs ${pairs}, same outfit ${twins}, same top or jacket only ${near}`); if (process.env.RK_REPORT) console.log(rows.join('\n'));
    expect(twins / Math.max(1, pairs)).toBeLessThan(0.02);
  });
});
describe('the cast format, version 2', () => {
  it('reads every body, its regions and clothes, and keeps what is a job', () => {
    expect(index.length).toBe(54);      // 39 of the street, 6 painted for Coyotto and the regulars (CROWD2), 5 Hasidic men and 4 Hasidic women in their own dress (HASIDIC); the cameo's row is in cameo/rocket/, not here
    for (const e of index) { const m = metaOf(e.name)!; expect(m.ref.skin, e.name).toBeDefined(); expect(m.tone, e.name).toBe(e.tone); expect(maskOf(e.name)).not.toBeNull(); expect(hasMask(e.name)).toBe(true); }
    for (const e of index.filter((x) => x.tags?.some((t) => ['cook', 'medic', 'builder'].includes(t)))) expect(metaOf(e.name)!.ref.top, e.name).toBeUndefined();
    expect(metaOf('Female_Adult_06')!.ownHat).toBe(true); expect(civ.every((s) => lookFor(metaOf('Female_Adult_06')!, s).hat === null)).toBe(true);
  });
  it('turns regions into colour corners', () => {
    registerCast({ name: 'T', v: 2, tone: 'deep', skin: [0.1, 0.06, 0.04], mean: { hair: [0.01, 0.01, 0.01] } }, [0, 36, 72, 108, 144, 180, 216, 252], 4, 2);
    expect(Array.from((maskOf('T') as THREE.DataTexture).image.data as Uint8Array).slice(0, 3)).toEqual([0, 36, 72]);      // one channel: the region number x 36
  });
  it('moves a face only a few steps from its photograph, and never repaints a light one deep', () => {
    for (const e of index) {
      const own = metaOf(e.name)!.ref.skin!, [lo, hi] = SKIN_RANGE[e.tone!];
      for (const hex of SKIN_TONES) { const t = skinTarget(own, lin(hex), e.tone), stops = Math.log2(lum(t) / lum(own)); expect(stops).toBeGreaterThan(lo - 0.02); expect(stops).toBeLessThan(hi + 0.02); expect(t[0]).toBeGreaterThan(t[1]); expect(t[1]).toBeGreaterThan(t[2]); }
    }
  });
});
describe('who appears', () => {
  const ts = index.map((e) => ({ entry: e })) as never;
  const all = index.map((_e, i) => i);
  it('gives an elder an elder face and a child a child body', () => { expect(byAge('old', all, ts).every((i) => index[i].age === 'elder')).toBe(true); expect(byAge('kid', all, ts).every((i) => index[i].age === 'child')).toBe(true); expect(byAge(undefined, all, ts).some((i) => ['elder', 'child'].includes(index[i].age))).toBe(false); });
  it('draws deep and brown bodies much more often than their share of the set', () => {
    const count: Record<string, number> = {};
    for (let i = 0; i < 3000; i++) { const s = civ.filter((x) => (x.age ?? 'adult') === 'adult')[i % 40], sex = s.sex === 'f' ? 'f' : 'm', e = index[drawOrder(s, all.filter((k) => index[k].sex === sex), ts, `q${i}`)[0]]; count[e.tone!] = (count[e.tone!] ?? 0) + 1; }
    const dark = ((count.deep ?? 0) + (count.brown ?? 0)) / 3000;
    if (process.env.RK_REPORT) console.log(count);
    expect(dark).toBeGreaterThan(0.55); expect((count.light ?? 0) / 3000).toBeLessThan(0.22); expect(Object.keys(TONE_WEIGHT)).toContain('tan');
  });
});
describe('an elder', () => {
  it('is offered elder faces and aged deep and brown bodies, and only the young faces get lines', () => {
    const ts = index.map((e) => ({ entry: e })) as never, old = civ.filter((s) => s.age === 'old'), seen = new Set<string>();
    for (let i = 0; i < 400; i++) { const s = old[i % old.length], sex = s.sex === 'f' ? 'f' : 'm'; const e = index[drawOrder(s, index.map((_e, k) => k).filter((k) => index[k].sex === sex), ts, `o${i}`)[0]]; expect(e.age === 'elder' || e.tone === 'deep' || e.tone === 'brown', e.name).toBe(true); expect(e.age).not.toBe('child'); seen.add(e.age + e.tone); }
    expect([...seen].some((k) => k.startsWith('elder'))).toBe(true); expect([...seen].some((k) => /deep|brown/.test(k))).toBe(true);
    for (const name of ['Male_Adult_12', 'Male_Adult_03']) { const m = metaOf(name)!, look = lookFor(m, old[0]), mat = lookMaterial(new THREE.MeshStandardMaterial(), null); setLook(mat, m, look); expect((mat.userData.look as { uAge: { value: number } }).uAge.value).toBe(name === 'Male_Adult_12' ? 1 : 0); expect(hsv(look.colour.hair!)[1]).toBeLessThan(0.2); }
  });
});
describe('a heavy woman', () => {
  it('fills at the waist, not only at the hips', () => {
    const b = bodies[index.findIndex((e) => e.name === 'Female_Adult_01')], l = lookFor(metaOf(b.name)!, civ[0]), at = (k: number): number => b.joints[8][1] + k * (b.joints[4][1] - b.joints[8][1]);
    const w = (bmi: number, k: number): number => girth(b, withBuild(l, bmi), at(k)).x;
    expect(w(38.5, 0.36) / w(38.5, 0)).toBeGreaterThan(w(22, 0.36) / w(22, 0) + 0.05);
  });
});
