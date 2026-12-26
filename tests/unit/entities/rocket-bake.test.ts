// ROCKET, then RP-CAST: the baked Rocketbox people (public/rocket and its half-size set in low/, scripts/rocketbox-bake.mjs) carry our rig, three levels inside
// their budgets in one draw each, stand on the ground, and bring a garment mask and closed hands. An index row without `v: 2` is an old file and still has to read.
import { beforeAll, describe, expect, it } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import * as THREE from 'three';
import type { GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { BONES } from '@/entities/anim/clipPack';
import { posedGeometry, readHands, type RocketEntry, type RocketHands } from '@/entities/models/rocketFormat';

const ROOT = resolve(__dirname, '../../../public/rocket');
const SETS = [
  { dir: ROOT, tag: 'full', close: 9000, mid: 2600, far: 650, bytes: 420_000 },
  { dir: `${ROOT}/low`, tag: 'low', close: 4300, mid: 1600, far: 500, bytes: 190_000 },
];
const COMP: Record<number, [number, (dv: DataView, o: number) => number, number]> = {
  5121: [1, (dv, o) => dv.getUint8(o), 255], 5123: [2, (dv, o) => dv.getUint16(o, true), 65535], 5125: [4, (dv, o) => dv.getUint32(o, true), 1], 5126: [4, (dv, o) => dv.getFloat32(o, true), 1],
};
const SIZE: Record<string, number> = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };
/** a baked file: its JSON and a reader for accessors, packed (v2) or plain (v1) */
function open(path: string): { bytes: number; json: any; read: (ai: number) => number[] } { // eslint-disable-line @typescript-eslint/no-explicit-any
  const buf = new Uint8Array(readFileSync(path)), all = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
  expect(all.getUint32(0, true)).toBe(0x46546c67);
  const jl = all.getUint32(12, true), json = JSON.parse(new TextDecoder().decode(buf.subarray(20, 20 + jl))), bin = buf.subarray(20 + jl + 8);
  const views = new Map<number, [Uint8Array, number]>();
  const view = (vi: number): [Uint8Array, number] => {
    if (!views.has(vi)) {
      const v = json.bufferViews[vi], x = v.extensions?.EXT_meshopt_compression;
      if (x) { const out = new Uint8Array(x.count * x.byteStride); MeshoptDecoder.decodeGltfBuffer(out, x.count, x.byteStride, bin.subarray(x.byteOffset ?? 0, (x.byteOffset ?? 0) + x.byteLength), x.mode, x.filter); views.set(vi, [out, x.byteStride]); }
      else views.set(vi, [bin.slice(v.byteOffset ?? 0, (v.byteOffset ?? 0) + v.byteLength), v.byteStride ?? 0]);
    }
    return views.get(vi)!;
  };
  return { bytes: buf.length, json, read: (ai) => {
    const a = json.accessors[ai], [b, st] = view(a.bufferView), [w, get, full] = COMP[a.componentType], c = SIZE[a.type], stride = json.bufferViews[a.bufferView].target === 34963 ? w * c : st || w * c, dv = new DataView(b.buffer, b.byteOffset, b.byteLength), out: number[] = [];
    for (let i = 0; i < a.count; i++) for (let k = 0; k < c; k++) out.push(get(dv, (a.byteOffset ?? 0) + i * stride + k * w) / (a.normalized ? full : 1));
    return out;
  } };
}
const { default: sharp } = await import('sharp');
beforeAll(async () => { await MeshoptDecoder.ready; });

describe('rocketbox cast', () => {
  const index = JSON.parse(readFileSync(`${ROOT}/index.json`, 'utf8')) as RocketEntry[];
  it('is a street: about thirty people, both sexes, every age, most tones, work clothes', () => {
    expect(index.length).toBeGreaterThanOrEqual(28);
    const n = (f: (e: RocketEntry) => boolean): number => index.filter(f).length;
    expect(n((e) => e.sex === 'f')).toBeGreaterThanOrEqual(12); expect(n((e) => e.sex === 'm')).toBeGreaterThanOrEqual(12);
    for (const a of ['child', 'young', 'adult', 'elder']) expect(n((e) => e.age === a), a).toBeGreaterThanOrEqual(3);
    expect(n((e) => e.tone === 'deep' || e.tone === 'brown')).toBeGreaterThanOrEqual(10);
    expect(new Set(index.map((e) => e.build)).size).toBeGreaterThanOrEqual(3);
  });
  it('has the same people in the half-size set', () => {
    const low = JSON.parse(readFileSync(`${ROOT}/low/index.json`, 'utf8')) as RocketEntry[];
    expect(low.map((e) => e.name)).toEqual(index.map((e) => e.name));
    expect(low.reduce((s, e) => s + e.bytes, 0)).toBeLessThan(index.reduce((s, e) => s + e.bytes, 0) * 0.6);
  });
});

for (const S of SETS) describe(`rocketbox bake, ${S.tag}`, () => {
  const index = JSON.parse(readFileSync(`${S.dir}/index.json`, 'utf8')) as RocketEntry[];
  for (const e of index) it(`${e.name}: our bones, budgets, finite and grounded, masked`, async () => {
    const { bytes, json, read } = open(`${S.dir}/${e.file}`);
    expect(bytes).toBe(e.bytes);
    expect(bytes).toBeLessThan(e.v === 2 ? S.bytes : 800_000);
    // the rig: 'rig' then the clips' thirteen bones, in the clip order, bind rotations identity (translation only)
    const joints = json.skins[0].joints.map((j: number) => json.nodes[j]);
    expect(joints.map((n: { name: string }) => n.name)).toEqual(['rig', ...BONES]);
    for (const n of joints) { expect(n.rotation).toBeUndefined(); expect(n.scale).toBeUndefined(); }
    expect(json.asset.copyright).toContain('Microsoft');
    expect(json.meshes.map((m: { name: string }) => m.name)).toEqual(['close', 'mid', 'far']);
    const tris = json.meshes.map((m: { primitives: Array<{ indices: number }> }) => m.primitives.reduce((s, p) => s + json.accessors[p.indices].count / 3, 0));
    expect(tris[0]).toBe(e.tris.close);
    expect(tris[0]).toBeLessThanOrEqual(S.close); expect(tris[1]).toBeLessThanOrEqual(S.mid); expect(tris[2]).toBeLessThanOrEqual(S.far);
    let minY = 9, maxY = -9, bad = 0, worst = 0, maxJ = 0;
    for (const m of json.meshes) for (const p of m.primitives) {
      const pos = read(p.attributes.POSITION), ji = read(p.attributes.JOINTS_0), jw = read(p.attributes.WEIGHTS_0);
      for (let i = 0; i < pos.length; i++) { if (!Number.isFinite(pos[i])) bad++; if (i % 3 === 1 && m.name === 'close') { minY = Math.min(minY, pos[i]); maxY = Math.max(maxY, pos[i]); } }
      for (let i = 0; i < jw.length; i += 4) { worst = Math.max(worst, Math.abs(jw[i] + jw[i + 1] + jw[i + 2] + jw[i + 3] - 1)); maxJ = Math.max(maxJ, ji[i], ji[i + 1], ji[i + 2], ji[i + 3]); }
    }
    // loose hair and scarf cards: a corner's normal is on the side its triangle is drawn from. A card seen from its back with the front's normal takes a grazing
    // sheen and turns the hair flat grey against anything (RP-HAIR). By area, so the lashes (tiny, lit from the head) do not count.
    if (e.v === 2 && !e.tags!.includes('hardhat')) for (const m of json.meshes) for (const p of m.primitives) {      // (under a hard hat that column holds the hat and the belt)
      const pos = read(p.attributes.POSITION), nor = read(p.attributes.NORMAL), uv = read(p.attributes.TEXCOORD_0), idx = read(p.indices);
      let cards = 0, away = 0;
      for (let t = 0; t < idx.length; t += 3) {
        const c = [idx[t], idx[t + 1], idx[t + 2]];
        if (!c.every((i) => uv[i * 2] >= 0.75 && uv[i * 2 + 1] >= 1024 / 1792)) continue;      // the picture's column of loose things
        const u = [0, 1, 2].map((k) => pos[c[1] * 3 + k] - pos[c[0] * 3 + k]), v = [0, 1, 2].map((k) => pos[c[2] * 3 + k] - pos[c[0] * 3 + k]);
        const g = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], len = Math.hypot(...g);
        for (const i of c) { cards += len; if ((g[0] * nor[i * 3] + g[1] * nor[i * 3 + 1] + g[2] * nor[i * 3 + 2]) / (len || 1) < -0.1) away += len; }
      }
      if (cards > 0.02) expect(away / cards, `${m.name}: card area lit from behind`).toBeLessThan(0.05);
    }
    // every index points at a vertex, on every level
    for (const m of json.meshes) for (const p of m.primitives) { const n = json.accessors[p.attributes.POSITION].count; expect(read(p.indices).filter((i) => i >= n).length, `${m.name} indices past the last vertex`).toBe(0); }
    // a triangle joins neighbours: total surface is a clothed body's, not a shredded one (a doubled vertex order once passed every other check here)
    const P = read(json.meshes[0].primitives[0].attributes.POSITION), I = read(json.meshes[0].primitives[0].indices); let area = 0;
    for (let t = 0; t < I.length; t += 3) { const [a, b, c] = [I[t] * 3, I[t + 1] * 3, I[t + 2] * 3], u = [0, 1, 2].map((k) => P[b + k] - P[a + k]), v = [0, 1, 2].map((k) => P[c + k] - P[a + k]); area += Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]) / 2; }
    if (json.meshes[0].primitives.length === 1) { expect(area).toBeGreaterThan(e.age === 'child' ? 0.9 : 1.2); expect(area).toBeLessThan(5.5); }
    expect(bad).toBe(0); expect(worst).toBeLessThan(e.v === 2 ? 0.012 : 1e-3); expect(maxJ).toBeLessThan(14);
    expect(Math.abs(minY)).toBeLessThan(0.01);
    expect(maxY).toBeGreaterThan(e.age === 'child' ? 1.2 : 1.5); expect(maxY).toBeLessThan(e.age === 'child' ? 1.5 : 1.95);
    // our left is -x, people face -z: the left shoulder sits at negative x
    expect(json.nodes[4].name).toBe('armL');
    expect(json.nodes[4].translation[0]).toBeLessThan(0);
    if (e.v !== 2) return;
    // version 2: one material, one draw a level, the mask beside it, both hands closed three ways
    expect(json.materials.length).toBe(1); for (const m of json.meshes) expect(m.primitives.length).toBe(1);
    expect(existsSync(`${S.dir}/${e.mask}`)).toBe(true);
    const { data, info } = await sharp(`${S.dir}/${e.mask}`).greyscale().raw().toBuffer({ resolveWithObject: true });
    expect([info.width, info.height]).toEqual(S.tag === 'full' ? [512, 896] : [256, 448]);
    const seen = new Set<number>(data as Uint8Array); for (const v of seen) { expect(v % 36).toBe(0); expect(v).toBeLessThanOrEqual(252); }
    for (const r of [1, 3, 5, 6]) expect(seen.has(r * 36), `region ${r}`).toBe(true);
    for (const v of e.skin!) { expect(v).toBeGreaterThan(0.005); expect(v).toBeLessThan(0.8); }
    const h = json.meshes[0].extras.hands, ids = read(h.ids), base = read(json.meshes[0].primitives[0].attributes.POSITION);
    expect(h.n).toBeGreaterThan(40); expect(ids.length - h.n).toBeGreaterThan(40);
    for (const pose of ['fist', 'grip', 'gun']) {
      const p = read(h[pose][0]); expect(p.length).toBe(ids.length * 3);
      let far = 0, wrong = 0; ids.forEach((v, i) => { far = Math.max(far, Math.hypot(p[i * 3] - base[v * 3], p[i * 3 + 1] - base[v * 3 + 1], p[i * 3 + 2] - base[v * 3 + 2])); if ((base[v * 3] < 0) !== i < h.n) wrong++; });
      expect(wrong).toBe(0); expect(far).toBeGreaterThan(0.02); expect(far).toBeLessThan(0.2);
    }
  });
});

describe('closed hands', () => {
  const attr = (n: number, v: number): THREE.BufferAttribute => new THREE.BufferAttribute(new Float32Array(n * 3).fill(v), 3);
  it('are null for an old file', async () => { expect(await readHands({ parser: { json: { meshes: [{ name: 'close' }] } } } as unknown as GLTF)).toBeNull(); });
  it('move only the asked hand and leave the shared shape alone', () => {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', attr(4, 0)); g.setAttribute('normal', attr(4, 0)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(8), 2));
    const pair = (): [Float32Array, Float32Array] => [new Float32Array(6).fill(1), new Float32Array(6).fill(1)], h: RocketHands = { ids: new Uint16Array([1, 3]), n: 1, fist: pair(), grip: pair(), gun: pair() };
    const o = posedGeometry(g, h, 'fist', 'right');
    expect(o.attributes.position.getX(3)).toBe(1); expect(o.attributes.position.getX(1)).toBe(0); expect(g.attributes.position.getX(3)).toBe(0); expect(o.attributes.uv).toBe(g.attributes.uv);
  });
});
