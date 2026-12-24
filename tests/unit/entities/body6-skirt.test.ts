// BODY6: nothing of the body comes through a skirt, a dress or a long coat while the legs swing. The built person is posed as in a walk, and from every body triangle that lies
// between the waist and above the hem a level ray is cast outward: it must hit cloth (a triangle of the garment),
// or cloth must be there within 6 cm above (the hem itself).
import { describe, expect, it, beforeAll } from 'vitest';
import * as THREE from 'three';
import { Rng } from '@/core/Rng';
import { buildPerson, clearPeople, dressLod, legCutY, parseShape, registerShape, shapeByName, type MhShape } from '@/entities/models/pedMesh';
import { composeSpec } from '@/textures/painters/pedWardrobe';
import { registerSpec } from '@/textures/painters/ped';
import type { IMaterialLibrary } from '@/world/types';

const materials = { get: () => new THREE.MeshStandardMaterial() } as unknown as IMaterialLibrary;
type Fs = { readFileSync(p: URL): { buffer: ArrayBufferLike; byteOffset: number; byteLength: number }; readdirSync(p: URL): string[] };
const DIR = new URL('../../../src/assets/models/people/', import.meta.url);
beforeAll(async () => {
  const fs = (await import(/* @vite-ignore */ 'node:' + 'fs')) as unknown as Fs;
  clearPeople();
  for (const f of fs.readdirSync(DIR).filter((n) => n.endsWith('.glb'))) { const b = fs.readFileSync(new URL(f, DIR)); registerShape(await parseShape(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer)); }
}, 120000);

const TYPES = ['avg', 'slim', 'pear', 'heavy', 'obese'];
const GARMENTS = ['skirt:pencil', 'skirt:mini', 'skirt:pleated', 'skirt:wrap', 'coat'];
const PHASES = [0, 0.25, 0.5, -0.5];

function person(type: string, garment: string, i: number) {
  const spec = composeSpec(3 + i * 7, { group: 'wh', sex: 'f', age: 'adult' }, { look: 'street' });
  if (garment === 'coat') { spec.bottom = { ...spec.bottom, kind: 'jeans', cut: 'straight' }; spec.top = { ...spec.top, kind: 'jacket', long: true, open: false, sleeves: 'long', under: undefined }; }
  else { spec.bottom = { ...spec.bottom, kind: 'skirt', cut: garment.split(':')[1] as never, long: false }; spec.top = { ...spec.top, kind: 'dress', long: false, style: undefined, open: false, under: undefined, sleeves: 'short' }; }
  spec.body = type as never; spec.id = `${spec.id}-b6${type}${garment}`;
  return buildPerson(materials, new Rng(i + 1), { variant: registerSpec(spec) });
}

describe('BODY6: skirts, dresses and long coats in a walk', () => {
  it('no body triangle under the cloth is seen, on any build, at the close and middle levels', () => {
    const faults: string[] = [];
    let i = 0;
    for (const type of TYPES) for (const garment of GARMENTS) {
      const m = person(type, garment, i++);
      const shape = shapeByName(m.group.userData.pedShape as string) as MhShape, spec = m.spec!;
      const lod = m.group.getObjectByName('pedLod') as THREE.LOD;
      const cut = legCutY(shape, spec)!;
      for (const level of ['hi', 'mid'] as const) {
        const mesh = lod.levels[level === 'hi' ? 0 : 1].object as THREE.SkinnedMesh;
        const dressed = dressLod(shape, spec, shape.lods[level], true), nBody = dressed.position.length / 3;
        const g = mesh.geometry, pos = g.getAttribute('position'), idx = g.index!.array, ji = g.getAttribute('skinIndex'), jw = g.getAttribute('skinWeight');
        const arm = (v: number): boolean => [0, 1, 2, 3].reduce((t, k) => t + ([4, 5, 6, 7].includes(ji.getComponent(v, k)) ? jw.getComponent(v, k) : 0), 0) > 0.3;
        for (const a of PHASES) {
          m.legs[0].rotation.x = a; m.legs[1].rotation.x = -a; m.knees![0].rotation.x = Math.max(0, -a) * 1.3; m.knees![1].rotation.x = Math.max(0, a) * 1.3;
          m.group.updateMatrixWorld(true); mesh.skeleton.update();
          const P: THREE.Vector3[] = [];
          for (let v = 0; v < pos.count; v++) { const p = new THREE.Vector3().fromBufferAttribute(pos, v); mesh.applyBoneTransform(v, p); P.push(p); }
          const cloth: number[] = [], body: number[] = [];
          for (let t = 0; t < idx.length; t += 3) (idx[t] < nBody ? body : cloth).push(t);
          const ray = new THREE.Ray(), hit = new THREE.Vector3(), c = new THREE.Vector3();
          let n = 0;
          for (const t of body) {
            const v = [idx[t], idx[t + 1], idx[t + 2]];
            if (v.some(arm)) continue;
            const bindY = v.reduce((s, k) => s + pos.getY(k), 0) / 3;
            if (bindY < cut + 0.02 || bindY > shape.torsoRings[0][0] - 0.02) continue;
            c.set(0, 0, 0); for (const k of v) c.addScaledVector(P[k], 1 / 3);
            ray.origin.copy(c); ray.direction.set(c.x, 0, c.z).normalize();
            const hidden = (): boolean => cloth.some((u) => ray.intersectTriangle(P[idx[u]], P[idx[u + 1]], P[idx[u + 2]], false, hit) !== null);
            // within 6 cm of the hem a leg is rightly seen from below it: only what has no cloth 6 cm higher either is a fault
            if (!hidden()) { ray.origin.y += 0.06; if (!hidden()) n++; }
          }
          // up to two triangles are let through: the forward knee at the widest stride can touch the front of a narrow skirt
          if (n > 2) faults.push(`${type} ${garment} ${level} phase ${a}: ${n}`);
        }
      }
    }
    expect(faults).toEqual([]);
  }, 600000);
});
