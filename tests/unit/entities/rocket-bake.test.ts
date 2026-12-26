// ROCKET: the baked Rocketbox people (public/rocket, scripts/rocketbox-bake.mjs) carry our rig, three levels inside their budgets, and stand on the ground.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { BONES } from '@/entities/anim/clipPack';

const DIR = resolve(__dirname, '../../../public/rocket');
const index = JSON.parse(readFileSync(`${DIR}/index.json`, 'utf8')) as Array<{ name: string; file: string; bytes: number; height: number; tris: Record<string, number> }>;
const COMP: Record<number, [number, (dv: DataView, o: number) => number]> = {
  5121: [1, (dv, o) => dv.getUint8(o)], 5123: [2, (dv, o) => dv.getUint16(o, true)], 5126: [4, (dv, o) => dv.getFloat32(o, true)],
};
const SIZE: Record<string, number> = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };

describe('rocketbox bake', () => {
  it('lists at least six adults, men and women', () => {
    expect(index.length).toBeGreaterThanOrEqual(6);
    expect(index.some((e) => /^Female/.test(e.name)) && index.some((e) => /^Male/.test(e.name))).toBe(true);
  });
  for (const e of index) {
    it(`${e.name}: our bones, budgets, finite and grounded`, () => {
      const buf = new Uint8Array(readFileSync(`${DIR}/${e.file}`)), all = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
      expect(buf.length).toBe(e.bytes);
      expect(buf.length).toBeLessThan(800_000);
      expect(all.getUint32(0, true)).toBe(0x46546c67);
      const jl = all.getUint32(12, true), json = JSON.parse(new TextDecoder().decode(buf.subarray(20, 20 + jl)));
      const bin = buf.subarray(20 + jl + 8), dv = new DataView(bin.buffer, bin.byteOffset, bin.byteLength);
      const read = (ai: number): number[] => {
        const a = json.accessors[ai], v = json.bufferViews[a.bufferView], [w, get] = COMP[a.componentType], n = a.count * SIZE[a.type], out = new Array<number>(n);
        for (let i = 0; i < n; i++) out[i] = get(dv, v.byteOffset + i * w);
        return out;
      };
      // the rig: 'rig' then the clips' thirteen bones, in the clip order, bind rotations identity (translation only)
      const joints = json.skins[0].joints.map((j: number) => json.nodes[j]);
      expect(joints.map((n: { name: string }) => n.name)).toEqual(['rig', ...BONES]);
      for (const n of joints) { expect(n.rotation).toBeUndefined(); expect(n.scale).toBeUndefined(); }
      expect(json.asset.copyright).toContain('Microsoft');
      expect(json.meshes.map((m: { name: string }) => m.name)).toEqual(['close', 'mid', 'far']);
      const tris = json.meshes.map((m: { primitives: Array<{ indices: number }> }) => m.primitives.reduce((s, p) => s + json.accessors[p.indices].count / 3, 0));
      expect(tris[0]).toBe(e.tris.close);
      expect(tris[0]).toBeLessThanOrEqual(9000);
      expect(tris[1]).toBeLessThanOrEqual(2600);
      expect(tris[2]).toBeLessThanOrEqual(650);
      let minY = 9, maxY = -9;
      for (const m of json.meshes) for (const p of m.primitives) {
        const pos = read(p.attributes.POSITION), ji = read(p.attributes.JOINTS_0), jw = read(p.attributes.WEIGHTS_0);
        for (let i = 0; i < pos.length; i++) { expect(Number.isFinite(pos[i])).toBe(true); if (i % 3 === 1 && m.name === 'close') { minY = Math.min(minY, pos[i]); maxY = Math.max(maxY, pos[i]); } }
        let worst = 0, maxJ = 0;
        for (let i = 0; i < jw.length; i += 4) { worst = Math.max(worst, Math.abs(jw[i] + jw[i + 1] + jw[i + 2] + jw[i + 3] - 1)); maxJ = Math.max(maxJ, ji[i], ji[i + 1], ji[i + 2], ji[i + 3]); }
        expect(worst).toBeLessThan(1e-3);
        expect(maxJ).toBeLessThan(14);
      }
      expect(Math.abs(minY)).toBeLessThan(0.01);
      expect(maxY).toBeGreaterThan(1.55);
      expect(maxY).toBeLessThan(1.86);
      // our left is -x, people face -z: the left shoulder sits at negative x
      expect(json.nodes[4].name).toBe('armL');
      expect(json.nodes[4].translation[0]).toBeLessThan(0);
    });
  }
});
