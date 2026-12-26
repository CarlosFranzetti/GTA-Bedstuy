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

const ROOT = resolve(__dirname, '../../..');
const read = (p: string): RocketEntry[] => JSON.parse(readFileSync(`${ROOT}/public/rocket/${p}index.json`, 'utf8')) as RocketEntry[];
const index = read(''), mine = index.filter(isDressed);
const cast = JSON.parse(readFileSync(`${ROOT}/scripts/rocketbox-cast.json`, 'utf8')) as Record<string, { src: string; beard: string; kit?: string }>;

describe('the Hasidic neighbours on realistic bodies', () => {
  it('are at least five men, each a different body and a beard of his own colour', () => {
    expect(mine.length).toBeGreaterThanOrEqual(5);
    expect(mine.every((e) => e.sex === 'm')).toBe(true);
    const five = mine.slice(0, 5).map((e) => cast[e.name]);
    expect(new Set(five.map((c) => c.src)).size).toBe(5);
    expect(new Set(five.map((c) => c.beard)).size).toBe(5);
    expect(new Set(mine.map((e) => (e as { build?: string }).build)).size).toBeGreaterThanOrEqual(3);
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
    for (let i = 0; i < mine.length + 2; i++) { s.wantDressed(); await new Promise((r) => setTimeout(r, 0)); }
    expect(s.names.filter((n) => n.startsWith('Hasid')).length).toBe(Math.min(mine.length, STOCK.low.dressed));
    for (let t = 0; t < 2000; t += 60) { s.step(t); await new Promise((r) => setTimeout(r, 0)); }
    expect(s.names.filter((n) => n.startsWith('Hasid')).length).toBe(Math.min(mine.length, STOCK.low.dressed));
  });
});
