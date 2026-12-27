/** RP-FINAL: a baked glb read in node: each level's triangles and the joints' places. */
import { readFileSync } from 'node:fs';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import type { Soup } from './rocketLimbs';

const COMP: Record<number, [number, (dv: DataView, o: number) => number, number]> = {
  5121: [1, (dv, o) => dv.getUint8(o), 255], 5123: [2, (dv, o) => dv.getUint16(o, true), 65535], 5125: [4, (dv, o) => dv.getUint32(o, true), 1], 5126: [4, (dv, o) => dv.getFloat32(o, true), 1],
};
const SIZE: Record<string, number> = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };
export function open(path: string): { levels: Record<string, Soup & { uv: number[]; ji: number[]; jw: number[] }>; joints: Record<string, number[]>; order: string[] } {
  const buf = new Uint8Array(readFileSync(path)), all = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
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
  const read = (ai: number): number[] => {
    const a = json.accessors[ai], [b, st] = view(a.bufferView), [w, get, full] = COMP[a.componentType], c = SIZE[a.type], stride = json.bufferViews[a.bufferView].target === 34963 ? w * c : st || w * c, dv = new DataView(b.buffer, b.byteOffset, b.byteLength), out: number[] = [];
    for (let i = 0; i < a.count; i++) for (let k = 0; k < c; k++) out.push(get(dv, (a.byteOffset ?? 0) + i * stride + k * w) / (a.normalized ? full : 1));
    return out;
  };
  const parent = new Map<number, number>();
  json.nodes.forEach((n: { children?: number[] }, i: number) => n.children?.forEach((c) => parent.set(c, i)));
  const at = (i: number): number[] => { const t = json.nodes[i].translation ?? [0, 0, 0], p = parent.get(i); return p === undefined ? t : at(p).map((v, k) => v + t[k]); };
  const joints: Record<string, number[]> = {};
  const order: string[] = json.skins[0].joints.map((j: number) => json.nodes[j].name);
  for (const j of json.skins[0].joints) joints[json.nodes[j].name] = at(j);
  const levels: Record<string, Soup & { uv: number[]; ji: number[]; jw: number[] }> = {};
  for (const m of json.meshes) {
    const position: number[] = [], index: number[] = [], uv: number[] = [], ji: number[] = [], jw: number[] = [];
    for (const p of m.primitives) { const base = position.length / 3; position.push(...read(p.attributes.POSITION)); uv.push(...read(p.attributes.TEXCOORD_0)); ji.push(...read(p.attributes.JOINTS_0)); jw.push(...read(p.attributes.WEIGHTS_0)); index.push(...read(p.indices).map((i) => i + base)); }
    levels[m.name] = { position, index, uv, ji, jw };
  }
  return { levels, joints, order };
}

