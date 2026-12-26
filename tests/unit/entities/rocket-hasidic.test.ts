// HASIDIC: the neighbours' own dress on the realistic bodies (scripts/rocketbox-hasidic.mjs): in budget, weights whole, the dress kept, never
// dealt to anyone else, never recoloured, five different men.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { open } from './rocketGlb';
import { personFor, type Body } from '@/entities/models/rocketNamed';
import { RocketStock, STOCK, stockOrder } from '@/entities/models/rocketStock';
import { isDressed, type RocketEntry, type RocketTemplate } from '@/entities/models/rocketPeople';
import { PED_SPECS } from '@/textures/painters/ped';
import { CLOTHS, clothFor, dressMaterial } from '@/entities/models/rocketHasidicDress';
import { MeshStandardMaterial } from 'three';

const ROOT = resolve(__dirname, '../../..');
const read = (p: string): RocketEntry[] => JSON.parse(readFileSync(`${ROOT}/public/rocket/${p}index.json`, 'utf8')) as RocketEntry[];
const index = read(''), mine = index.filter(isDressed);
const cast = JSON.parse(readFileSync(`${ROOT}/scripts/rocketbox-cast.json`, 'utf8')) as Record<string, { src: string; beard: string; kit?: string }>;

const men = mine.filter((e) => e.sex === 'm'), women = mine.filter((e) => e.sex === 'f');

describe('the Hasidic neighbours on realistic bodies', () => {
  it('are at least five men, each a different body and a beard of his own colour', () => {
    expect(men.length).toBeGreaterThanOrEqual(5);
    const five = men.slice(0, 5).map((e) => cast[e.name]);
    expect(new Set(five.map((c) => c.src)).size).toBe(5);
    expect(new Set(five.map((c) => c.beard)).size).toBe(5);
    expect(new Set(men.map((e) => (e as { build?: string }).build)).size).toBeGreaterThanOrEqual(3);
  });

  it('are at least four women, each a different body, in one cut and many cloths', () => {
    expect(women.length).toBeGreaterThanOrEqual(4);
    expect(new Set(women.map((e) => cast[e.name].src)).size).toBe(women.length);
    expect(women.every((e) => cast[e.name].kit === 'hasidic-woman')).toBe(true);
    expect(CLOTHS.length).toBeGreaterThanOrEqual(8);
    expect(new Set(Array.from({ length: 400 }, (_, i) => clothFor(`ped${i}`))).size).toBe(CLOTHS.length);
    expect(clothFor('ped7')).toBe(clothFor('ped7'));
    // one program for every cloth, one material a body and cloth, and the body's own is left as it was
    const base = new MeshStandardMaterial(), a = dressMaterial(base, 1), b = dressMaterial(base, 2);
    expect(a).not.toBe(base);
    expect(dressMaterial(base, 1)).toBe(a);
    expect(a.customProgramCacheKey()).toBe(b.customProgramCacheKey());
    expect(base.userData.cloth).toBeUndefined();
  });

  it('stay inside the budgets, with whole weights and indices inside the vertices', async () => {
    const { MeshoptDecoder } = await import('three/examples/jsm/libs/meshopt_decoder.module.js');
    await MeshoptDecoder.ready;
    for (const [dir, budget, bytes] of [['', { close: 8600, mid: 2600, far: 660 }, 330_000], ['low/', { close: 4300, mid: 1600, far: 510 }, 160_000]] as const) {
      for (const e of read(dir).filter(isDressed)) {
        const buf = readFileSync(`${ROOT}/public/rocket/${dir}${e.file}`), m = open(`${ROOT}/public/rocket/${dir}${e.file}`);
        expect(buf.length, e.name).toBeLessThan(bytes);
        for (const lv of ['close', 'mid', 'far'] as const) {
          const s = m.levels[lv];
          expect(s.index.length / 3, `${e.name} ${lv}`).toBeLessThanOrEqual(budget[lv]);
          expect(Math.max(...Array.from(s.index))).toBeLessThan(s.position.length / 3);
        }
        // the weights are kept in 255ths that add to one (the bake's promise; a short vertex flies to the world origin)
        const jl = new DataView(buf.buffer, buf.byteOffset, buf.byteLength).getUint32(12, true), json = JSON.parse(new TextDecoder().decode(buf.subarray(20, 20 + jl)));
        for (const mesh of json.meshes) {
          const a = json.accessors[mesh.primitives[0].attributes.WEIGHTS_0], v = json.bufferViews[a.bufferView], x = v.extensions.EXT_meshopt_compression;
          const bin = buf.subarray(20 + jl + 8), out = new Uint8Array(x.count * x.byteStride);
          MeshoptDecoder.decodeGltfBuffer(out, x.count, x.byteStride, bin.subarray(x.byteOffset ?? 0, (x.byteOffset ?? 0) + x.byteLength), x.mode, x.filter);
          for (let i = 0; i < x.count; i++) expect(out[i * 4] + out[i * 4 + 1] + out[i * 4 + 2] + out[i * 4 + 3]).toBe(255);
        }
      }
    }
  }, 120_000);

  it('keep their dress: nobody else is dealt it, and ours are never built on a stranger body', () => {
    const bodies = index as unknown as Body[];
    for (const spec of PED_SPECS) {
      if (spec.group === 'hj') { expect(personFor(spec, spec.id, bodies), spec.id).toBeNull(); continue; }
      const who = personFor(spec, spec.id, bodies);
      if (who) expect(mine.map((e) => e.name), spec.id).not.toContain(who.body);
    }
  });

  it('are fetched only when one is dealt, one at a time, up to the tier\'s number, and are never changed for others', async () => {
    const got: string[] = [];
    const s = new RocketStock(STOCK.low, stockOrder(index), async (e) => { got.push(e.name); return true; }, (name) => ({ entry: { name } }) as unknown as RocketTemplate, () => undefined);
    await s.fill();
    expect(got.filter((n) => n.startsWith('Hasid'))).toEqual([]);
    await s.firstDressed();
    expect(s.names.filter((n) => n.startsWith('Hasid_Male')).length).toBe(2);
    expect(s.names.filter((n) => n.startsWith('Hasid_Female')).length).toBe(2);
    for (let i = 0; i < mine.length + 2; i++) { s.wantDressed(i % 2 === 0); await new Promise((r) => setTimeout(r, 0)); }
    const held = (): number[] => ['Hasid_Male', 'Hasid_Female'].map((p) => s.names.filter((n) => n.startsWith(p)).length);
    expect(held()).toEqual([STOCK.low.dressed, STOCK.low.dressed]);
    for (let t = 0; t < 2000; t += 60) { s.step(t); await new Promise((r) => setTimeout(r, 0)); }
    expect(held()).toEqual([STOCK.low.dressed, STOCK.low.dressed]);
  });
});
