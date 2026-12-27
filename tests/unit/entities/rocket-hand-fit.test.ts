// The places where guns, bricks and handles sit in a hand are searched once per body file and kept in its index row (`hold`): the search takes about a second a
// body and froze the street while people loaded. After a new bake write the rows again:  WRITE_HAND_FIT=1 npx vitest run tests/unit/entities/rocket-hand-fit.test.ts
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import * as THREE from 'three';
import { adoptRocket, handFits, readBakedHands, resetRocket, type RocketEntry } from '@/entities/models/rocketPeople';

const ROOT = resolve(__dirname, '../../..'), DIRS = ['public/rocket', 'public/rocket/low', 'cameo/rocket', 'cameo/rocket/low', 'cameo/losfiesta', 'cameo/losfiesta/low', 'cameo/berserker', 'cameo/berserker/low'], WRITE = process.env.WRITE_HAND_FIT === '1';
const loader = new GLTFLoader();
const rows = (d: string): RocketEntry[] => JSON.parse(readFileSync(`${ROOT}/${d}/index.json`, 'utf8')) as RocketEntry[];
/** loads one file as the game does; `kept`: with its stored places. Returns what its hands were given and the time spent building it (ms). */
async function build(d: string, e: RocketEntry, kept: boolean): Promise<{ fit: ReturnType<typeof handFits.get>; ms: number }> {
  const b = readFileSync(`${ROOT}/${d}/${e.file}`), g = await loader.parseAsync(b.buffer.slice(b.byteOffset, b.byteOffset + b.length) as ArrayBuffer, '');
  const h = (await readBakedHands(g))!, t = performance.now();
  resetRocket(); handFits.clear();
  expect(adoptRocket(kept ? e : { ...e, hold: undefined }, g.scene, h), `${d}/${e.name}`).toBe(true);
  return { fit: handFits.get(e.file), ms: performance.now() - t };
}
beforeAll(() => {
  vi.stubGlobal('self', globalThis);
  vi.stubGlobal('createImageBitmap', async () => ({ width: 1, height: 1, close() {} }));
  vi.spyOn(THREE.TextureLoader.prototype, 'load').mockImplementation(function (_u, onLoad) { const t = new THREE.Texture(); setTimeout(() => onLoad?.(t as never), 0); return t as never; });
  loader.setMeshoptDecoder(MeshoptDecoder);
});

describe('stored hand places', () => {
  it.runIf(WRITE)('writes them into every index row', async () => {
    for (const d of DIRS) {
      const list = rows(d);
      for (const e of list) e.hold = (await build(d, e, false)).fit!;
      writeFileSync(`${ROOT}/${d}/index.json`, `[\n${list.map((r) => JSON.stringify(r)).join(',\n')}\n]\n`);
    }
  }, 900_000);
  it('every shipped file has them, so no body is searched while the game runs', () => {
    for (const d of DIRS) for (const e of rows(d)) {
      expect(existsSync(`${ROOT}/${d}/${e.file}`), `${d}/${e.file}`).toBe(true);
      expect(e.hold?.length, `${d}/${e.name}`).toBe(2);
      for (const s of e.hold!) if (s) { expect(s, `${d}/${e.name}`).toHaveLength(14); expect(s.every(Number.isFinite)).toBe(true); }
    }
  });
  it('they are what the search finds today, and building with them is many times quicker', async () => {
    for (const [d, i] of [['public/rocket', 0], ['public/rocket/low', 7], ['cameo/rocket', 0]] as const) {
      const e = rows(d)[i], slow = await build(d, e, false), quick = await build(d, e, true);
      expect(e.hold, `${d}/${e.name}: write the rows again`).toEqual(slow.fit);
      expect(quick.fit).toEqual(slow.fit);
      expect(quick.ms, e.name).toBeLessThan(slow.ms / 3);
    }
  }, 60_000);
});
