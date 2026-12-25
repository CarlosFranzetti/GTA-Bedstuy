/** Every level of every street person has finite numbers in it. A NaN vertex gives its mesh a NaN bounding sphere, and three.js cannot cull it.
 * Before 25 Dec the far level of some women had NaN in up to 170 of its 388 vertices: no vertex near the waist, and `womanWaist` averaged none. */
import { afterAll, beforeAll, expect, it } from 'vitest';
import * as THREE from 'three';
import { Rng } from '@/core/Rng';
import { buildMhPedModel, clearPeople, parseShape, registerShape } from '@/entities/models/pedMesh';
import { composeSpec } from '@/textures/painters/pedWardrobe';
import { registerSpec } from '@/textures/painters/ped';
import type { IMaterialLibrary } from '@/world/types';

const materials = { get: () => new THREE.MeshStandardMaterial() } as unknown as IMaterialLibrary;
const DIR = new URL('../../../src/assets/models/people/', import.meta.url);
type Fs = { readFileSync(p: URL | string): { buffer: ArrayBufferLike; byteOffset: number; byteLength: number }; readdirSync(p: URL): string[] };
beforeAll(async () => {
  const fs = (await import(/* @vite-ignore */ 'node:' + 'fs')) as unknown as Fs;
  clearPeople();
  for (const f of fs.readdirSync(DIR).filter((n) => n.endsWith('.glb')).sort()) { const b = fs.readFileSync(new URL(f, DIR)); registerShape(await parseShape(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer)); }
});
afterAll(() => clearPeople());

it('has no NaN on any level of 72 street people', () => {
  const bad: string[] = [];
  for (let i = 0; i < 72; i++) {
    const age = i % 9 === 8 ? 'old' : 'adult';
    const spec = composeSpec(1000 + i * 13, { group: ['wh', 'ba', 'la', 'ea', 'sa'][(i >> 1) % 5] as never, sex: i % 2 ? 'f' : 'm', age }, { look: age === 'old' ? 'elder' : 'street' } as never);
    spec.id = `${spec.id}-n${i}`;
    const m = buildMhPedModel(materials, new Rng(100 + i), { variant: registerSpec(spec) })!;
    m.group.traverse((o) => {
      const g = (o as THREE.Mesh).geometry; if (!g) return;
      for (const [k, a] of Object.entries(g.attributes)) {
        const n = Array.from(a.array as ArrayLike<number>).filter((v) => !Number.isFinite(v)).length;
        if (n) bad.push(`${i} ${spec.sex} ${spec.top.kind}/${spec.bottom.kind}${spec.top.long ? ' long' : ''} ${o.name} ${k}: ${n} of ${a.array.length}`);
      }
    });
  }
  expect(bad).toEqual([]);
}, 240_000);
