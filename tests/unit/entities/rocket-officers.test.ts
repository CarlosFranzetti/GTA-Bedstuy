// OFFICERS: an officer on a realistic body always wears the one uniform and nobody else does; glasses are two thin rims.
import { beforeAll, afterAll, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { PED_SPECS, pedVariantIndex, type PedSpec } from '@/textures/painters/ped';
import { adoptRocket, readBakedHands, resetRocket, type RocketEntry } from '@/entities/models/rocketPeople';
import { registerCast, type CastEntry } from '@/entities/models/rocketLooks';
import { buildNamed, BROKEN_PIECES, NAMED, OFFICER_BODIES, personFor, resetRocketNamed, UNIFORM, type Body } from '@/entities/models/rocketNamed';
import { rocketGlasses } from '@/entities/models/rocketHats';
import { UNIFORM_KEY } from '@/entities/models/rocketUniform';

const DIR = resolve(__dirname, '../../../public/rocket');
const index = JSON.parse(readFileSync(`${DIR}/index.json`, 'utf8')) as Array<RocketEntry & CastEntry>;
const bodies = index as unknown as Body[];
const of = (name: string): Body => bodies.find((b) => b.name === name)!;

beforeAll(async () => {
  resetRocket(); resetRocketNamed();
  vi.stubGlobal('self', globalThis);
  // the picture itself is not looked at here: a blank stands in for every texture the loader asks for
  vi.stubGlobal('createImageBitmap', async () => ({ width: 1, height: 1, close() {} }));
  vi.spyOn(THREE.TextureLoader.prototype, 'load').mockImplementation(function (_u, onLoad) { const t = new THREE.Texture(); setTimeout(() => onLoad?.(t as never), 0); return t as never; });
  const loader = new GLTFLoader(); loader.setMeshoptDecoder(MeshoptDecoder);
  for (const e of index) {
    const b = readFileSync(`${DIR}/${e.file}`);
    const g = await loader.parseAsync(b.buffer.slice(b.byteOffset, b.byteOffset + b.length) as ArrayBuffer, '');
    expect(adoptRocket(e, g.scene, await readBakedHands(g))).toBe(true);
    registerCast(e, new Uint8Array(4), 2, 2);
  }
}, 90_000);
afterAll(() => { resetRocket(); resetRocketNamed(); });

const person = (spec: PedSpec, seed = spec.seed ?? spec.id) => personFor(spec, seed, bodies);
const cop = (): PedSpec => PED_SPECS[pedVariantIndex('cop')];
const materialsOf = (m: { group: THREE.Group }): THREE.MeshStandardMaterial[] => { const out: THREE.MeshStandardMaterial[] = []; m.group.traverse((o) => { const x = o as THREE.SkinnedMesh; if (x.isSkinnedMesh) out.push(x.material as THREE.MeshStandardMaterial); }); return out; };
const closeOf = (m: { group: THREE.Group }): THREE.BufferGeometry => { let g: THREE.BufferGeometry | null = null; (m.group.getObjectByName('pedLod') as THREE.LOD).levels[0].object.traverse((o) => { const x = o as THREE.SkinnedMesh; if (x.isSkinnedMesh) g ??= x.geometry; }); return g!; };

describe('officers', () => {
  it('always wear the one uniform and the peaked cap, on men and a woman', () => {
    const seen = new Set<string>();
    for (let i = 0; i < 60; i++) {
      const p = person(cop(), `cop-${i}`)!;
      expect(p.officer).toBe(true); expect(OFFICER_BODIES).toContain(p.body); seen.add(p.body);
      expect([p.look.hat, p.look.colour.top, p.look.colour.skin, p.look.accessories]).toEqual(['peaked', UNIFORM, undefined, []]);
    }
    expect(seen.size).toBe(OFFICER_BODIES.length);
    const sexes = new Set([...seen].map((n) => of(n).sex));
    expect([...sexes].sort()).toEqual(['f', 'm']);
  });
  it('are never given to a child, a shopkeeper or anyone else', () => {
    for (const s of PED_SPECS) {
      if (s.role === 'cop') continue;
      const p = person(s); if (!p) continue;
      expect([p.officer, (p.look.hat as string) === 'peaked', p.look.colour.top === UNIFORM], s.id).toEqual([false, false, false]);
    }
  });
  it('carries the uniform paint and gear in the same one mesh a level; others carry neither', () => {
    for (let i = 0; i < 12; i++) {
      const m = buildNamed(cop(), `cop-${i}`, pedVariantIndex('cop'))!;
      for (const mat of materialsOf(m)) expect(mat.customProgramCacheKey()).toBe(UNIFORM_KEY);
      expect(materialsOf(m).length).toBe(3);
      const g = closeOf(m), a = g.getAttribute('aPiece'), P = g.getAttribute('position');
      let hat = 0, plain = 0, waist = 0;
      for (let k = 0; k < a.count; k++) { const c = Math.round(a.getW(k) * 4); if (c === 1) hat++; if (c === 3) { plain++; if (P.getY(k) < 1.2) waist++; } }
      expect(hat, 'cap crown').toBeGreaterThan(50); expect(plain).toBeGreaterThan(100); expect(waist, 'belt kit').toBeGreaterThan(40);
      for (let k = 0; k < P.count; k++) expect(Number.isFinite(P.getX(k) + P.getY(k) + P.getZ(k))).toBe(true);
      expect(g.getIndex()!.count / 3, 'close triangles').toBeLessThan(9000);
    }
    for (const id of ['odette', 'dj']) {
      const m = buildNamed(PED_SPECS[pedVariantIndex(id)], id, pedVariantIndex(id))!;
      for (const mat of materialsOf(m)) expect(mat.customProgramCacheKey(), id).not.toBe(UNIFORM_KEY);
    }
  });
});

describe('glasses', () => {
  it('are switched on: two rims with nothing across the eyes', () => {
    expect(BROKEN_PIECES).toEqual([]);
    const eyeY = 1.6, points = [0.032, eyeY, -0.09, -0.032, eyeY, -0.09, 0.08, eyeY, 0.02, -0.08, eyeY, 0.02];
    const g = rocketGlasses({ c: [0, eyeY + 0.02, 0], R: [0.079, 0.108, 0.103], eyeY, eyeX: 0.032, chinY: eyeY - 0.12, points }, false, false, 'hi').geo;
    const P = g.getAttribute('position');
    for (let i = 0; i < P.count; i++) { const inLens = Math.hypot((Math.abs(P.getX(i)) - 0.032) / 0.018, (P.getY(i) - eyeY + 0.002) / 0.011) < 1; expect(inLens).toBe(false); }
    expect(Math.min(...Array.from({ length: P.count }, (_v, i) => P.getZ(i)))).toBeLessThan(-0.092);      // stands in front of the face
    expect(NAMED.odette.acc).toContain('glasses');
    expect(person(PED_SPECS[pedVariantIndex('odette')])!.look.accessories).toContain('glasses');
  });
});
