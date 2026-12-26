// MCBIBBIMS: the cameo's baked body. Weights, budgets, and that the body is his alone.
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { readFileSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import * as THREE from 'three';
import { isCameo, type RocketEntry } from '@/entities/models/rocketPeople';
import { NAMED, personFor, type Body } from '@/entities/models/rocketNamed';
import { PED_SPECS } from '@/textures/painters/ped';
import { MCBIBBIMS_SEED, MCBIBBIMS_SPEC, MCBIBBIMS_NAME, mcbibbimsVariant } from '@/textures/painters/pedCameo';
import { registerCast } from '@/entities/models/rocketLooks';

// he exists only with the switch on (hosted builds); his files are in cameo/rocket/, outside public/
vi.hoisted(() => { vi.stubEnv('VITE_HOSTED', '1'); });

const DIR = resolve(__dirname, '../../../cameo/rocket'), PUB = resolve(__dirname, '../../../public/rocket');
const read = (file: string): RocketEntry[] => JSON.parse(readFileSync(file, 'utf8')) as RocketEntry[];
const rows = (set: string): RocketEntry[] => read(`${DIR}/${set}index.json`);
const index = [...read(`${PUB}/index.json`), ...rows('')], bodies = index as unknown as Body[];
beforeAll(() => { for (const e of index) registerCast(e as never, new Uint8Array(4), 2, 2); });

describe('McBibbims, a cameo', () => {
  it('is one body, his alone: nobody else is ever dealt it', () => {
    expect(MCBIBBIMS_NAME).toBe('McBibbims');
    expect(index.filter(isCameo).map((e) => e.name)).toEqual([NAMED[MCBIBBIMS_SEED].body]);
    expect(personFor(MCBIBBIMS_SPEC, MCBIBBIMS_SEED, bodies)?.body).toBe('McBibbims_Male');
    mcbibbimsVariant();
    for (const s of PED_SPECS) for (let k = 0; k < 4; k++) if (!s.id.startsWith(MCBIBBIMS_SEED)) expect(personFor(s, `${s.id}-${k}`, bodies)?.body, s.id).not.toBe('McBibbims_Male');
    expect(MCBIBBIMS_SPEC.role).not.toBe('civilian'); expect(MCBIBBIMS_SPEC.weight).toBe(0);
  });
  it('has two outfits on the one body, the second a small picture laid over the first', () => {
    const night = mcbibbimsVariant(true);
    expect(night).not.toBe(mcbibbimsVariant());
    expect(personFor(PED_SPECS[night], MCBIBBIMS_SEED, bodies)?.body).toBe('McBibbims_Male');
    for (const set of ['', 'low/']) {
      const n = (rows(set).find(isCameo) as unknown as { night: { file: string; at: number[] } }).night;
      expect(statSync(`${DIR}/${set}${n.file}`).size).toBeLessThan(20_000);
      expect(n.at.length).toBe(4);
    }
  });
  it('wears nothing added at run time and keeps the build he was dressed at', () => {
    const p = personFor(MCBIBBIMS_SPEC, MCBIBBIMS_SEED, bodies)!;
    expect(p.look.hat).toBeNull(); expect(p.look.accessories).toEqual([]); expect(p.look.wear).toBe(0); expect(p.look.build.muscle).toBe(0);
  });
  for (const [set, close, mid, far, bytes] of [['', 9500, 2600, 650, 420_000], ['low/', 4300, 1600, 500, 190_000]] as const) {
    it(`${set || 'full/'} is one mesh a level within budget, and every vertex's weights add to one`, async () => {
      vi.stubGlobal('self', globalThis);
      vi.stubGlobal('createImageBitmap', async () => ({ width: 1, height: 1, close() {} }));
      vi.spyOn(THREE.TextureLoader.prototype, 'load').mockImplementation(function (_u, onLoad) { const t = new THREE.Texture(); setTimeout(() => onLoad?.(t as never), 0); return t as never; });
      const e = rows(set).find(isCameo)!;
      expect(e.bytes).toBeLessThanOrEqual(bytes); expect(e.tris.close).toBeLessThanOrEqual(close); expect(e.tris.mid).toBeLessThanOrEqual(mid); expect(e.tris.far).toBeLessThanOrEqual(far);
      const loader = new GLTFLoader(); loader.setMeshoptDecoder(MeshoptDecoder);
      const b = readFileSync(`${DIR}/${set}${e.file}`), g = await loader.parseAsync(b.buffer.slice(b.byteOffset, b.byteOffset + b.length) as ArrayBuffer, '');
      let meshes = 0;
      g.scene.traverse((o) => {
        const m = o as THREE.SkinnedMesh; if (!m.isSkinnedMesh) return; meshes++;
        const w = m.geometry.getAttribute('skinWeight');
        for (let i = 0; i < w.count; i++) expect(Math.round((w.getX(i) + w.getY(i) + w.getZ(i) + w.getW(i)) * 255)).toBe(255);
      });
      expect(meshes).toBe(3);
    }, 60_000);
  }
});
