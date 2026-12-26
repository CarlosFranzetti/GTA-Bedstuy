// CLOTHESOPT: measures the neck join of every baked person (close level): the ring where head picture meets body picture.
//   node scripts/dev/clothesopt/necks.mjs [public/rocket]
import { readFileSync } from 'node:fs';
import { MeshoptDecoder } from 'meshoptimizer';
await MeshoptDecoder.ready;
const dir = process.argv[2] ?? 'public/rocket';
export function readClose(file) {
  const b = readFileSync(file), jl = b.readUInt32LE(12), j = JSON.parse(b.subarray(20, 20 + jl).toString()), bin = b.subarray(28 + jl);
  const view = (i) => { const v = j.bufferViews[i], e = v.extensions?.EXT_meshopt_compression;
    if (!e) return { data: bin.subarray(v.byteOffset ?? 0, (v.byteOffset ?? 0) + v.byteLength), stride: v.byteStride };
    const out = new Uint8Array(e.count * e.byteStride); MeshoptDecoder.decodeGltfBuffer(out, e.count, e.byteStride, bin.subarray(e.byteOffset ?? 0, (e.byteOffset ?? 0) + e.byteLength), e.mode, e.filter); return { data: Buffer.from(out.buffer), stride: e.byteStride }; };
  const acc = (i) => { const a = j.accessors[i], v = view(a.bufferView), n = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type], size = { 5121: 1, 5123: 2, 5125: 4, 5126: 4 }[a.componentType], stride = v.stride || n * size, out = new Float64Array(a.count * n), d = new DataView(v.data.buffer, v.data.byteOffset, v.data.byteLength);
    const get = { 5121: (o) => d.getUint8(o), 5123: (o) => d.getUint16(o, true), 5125: (o) => d.getUint32(o, true), 5126: (o) => d.getFloat32(o, true) }[a.componentType], k = a.normalized ? (a.componentType === 5121 ? 1 / 255 : 1 / 65535) : 1;
    for (let q = 0; q < a.count; q++) for (let c = 0; c < n; c++) out[q * n + c] = get((a.byteOffset ?? 0) + q * stride + c * size) * k; return out; };
  const p = j.meshes.find((m) => m.name === 'close').primitives[0];
  return { pos: acc(p.attributes.POSITION), uv: acc(p.attributes.TEXCOORD_0), joints: acc(p.attributes.JOINTS_0), weights: acc(p.attributes.WEIGHTS_0), index: acc(p.indices) };
}
export const partOf = (u, v) => (v * 1792 < 1024 ? 'body' : u * 1024 < 768 ? 'head' : 'opacity');
/** the ring: welded places used by both a head and a body triangle */
export function neckRing(g) {
  const key = (i) => `${g.pos[i * 3].toFixed(3)},${g.pos[i * 3 + 1].toFixed(3)},${g.pos[i * 3 + 2].toFixed(3)}`, use = new Map();
  for (let t = 0; t < g.index.length; t += 3) { const i = g.index[t], part = partOf(g.uv[i * 2], g.uv[i * 2 + 1]); for (let c = 0; c < 3; c++) { const v = g.index[t + c], k = key(v); if (!use.has(k)) use.set(k, { p: [g.pos[v * 3], g.pos[v * 3 + 1], g.pos[v * 3 + 2]], s: new Set() }); use.get(k).s.add(part); } }
  return [...use.values()].filter((e) => e.s.has('head') && e.s.has('body')).map((e) => e.p);
}
if (process.argv[1].endsWith('necks.mjs')) {
  const index = JSON.parse(readFileSync(`${dir}/index.json`));
  for (const e of index) {
    const r = neckRing(readClose(`${dir}/${e.file}`)); if (!r.length) { console.log(e.name, 'no ring'); continue; }
    const mm = [0, 1, 2].map((c) => [Math.min(...r.map((p) => p[c])), Math.max(...r.map((p) => p[c]))]);
    console.log(e.name.padEnd(22), e.sex, e.age.padEnd(6), 'h', e.height, 'n', r.length, 'cy', ((mm[1][0] + mm[1][1]) / 2 / e.height).toFixed(3), 'w', (mm[0][1] - mm[0][0]).toFixed(3), 'd', (mm[2][1] - mm[2][0]).toFixed(3), 'tall', (mm[1][1] - mm[1][0]).toFixed(3), 'cz', ((mm[2][0] + mm[2][1]) / 2).toFixed(3));
  }
}
