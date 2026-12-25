/**
 * WAIST: the body stays closed at the waist in the GAME's walk and run. Rays go straight into the front of the belly; a ray that finds nothing while rays above and below it hit is a slit.
 * Three causes, one person each: the seat panel's top edge had the hips' weights under a body that leans with the torso (tee); a long coat's trunk was cut away higher than the coat began
 * (blouse, long); a cardigan's hem band had the chest's weights alone.
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { Rng } from '@/core/Rng';
import { buildMhPedModel, clearPeople, parseShape, registerShape } from '@/entities/models/pedMesh';
import { composeSpec } from '@/textures/painters/pedWardrobe';
import { registerSpec } from '@/textures/painters/ped';
import { PLAYER_GAIT } from '@/entities/anim/gait';
import { AnimController } from '@/entities/anim/controller';
import { fullLib } from './anim-measure';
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

describe('no slit at the waist in a walk or a run', () => {
  // the street people of scripts/dev/waist-sheet.html (same numbers), so a failure can be looked at there
  for (const i of [24, 46, 62, 2]) {
    it(`person ${i}`, () => {
      const age = i % 9 === 8 ? 'old' : 'adult', spec = composeSpec(1000 + i * 13, { group: ['wh', 'ba', 'la', 'ea', 'sa'][(i >> 1) % 5] as never, sex: i % 2 ? 'f' : 'm', age }, { look: age === 'old' ? 'elder' : 'street' });
      spec.id = `${spec.id}-w${i}`;
      const m = buildMhPedModel(materials, new Rng(100 + i), { variant: registerSpec(spec) })!;
      const body = m.group.getObjectByName('body') as THREE.SkinnedMesh, hip = new THREE.Vector3(), ray = new THREE.Raycaster();
      let holes = 0, rays = 0;
      for (const speed of [1.6, 5.4]) {
        const ctl = new AnimController(m, PLAYER_GAIT, fullLib());
        for (let k = 0; k < 240; k++) ctl.update(1 / 60, { speed, look: null });
        for (let phase = 0; phase < 2; phase++) {
          for (let k = 0; k < 11; k++) ctl.update(1 / 60, { speed, look: null });
          for (const a of m.arms) a.scale.setScalar(0.001);
          m.group.updateMatrixWorld(true);
          body.skeleton.update(); body.computeBoundingSphere(); body.computeBoundingBox();
          m.legs[0].getWorldPosition(hip);
          for (let x = -0.08; x <= 0.081; x += 0.02) {
            let under = false, gap = 0;
            for (let y = hip.y - 0.03; y < hip.y + 0.22; y += 0.004) {
              ray.set(new THREE.Vector3(x, y, -3), new THREE.Vector3(0, 0, 1)); rays++;
              if (ray.intersectObject(body, false).length) { if (under && gap <= 12) holes += gap; gap = 0; under = true; } else gap++;
            }
          }
          for (const a of m.arms) a.scale.setScalar(1);
        }
      }
      // before the fix tens of the 2,268 rays a person went through; a few may still pass between two strips at an edge
      expect(rays).toBeGreaterThan(2000);
      expect(holes).toBeLessThan(6);
    }, 300_000);
  }
});
