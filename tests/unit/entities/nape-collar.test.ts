import { beforeAll, describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { Rng } from '@/core/Rng';
import { buildMhPedModel, clearPeople, dressLod, neckCollar, parseShape, registerShape, shapeByName } from '@/entities/models/pedMesh';
import { PED_SPECS } from '@/textures/painters/ped';
import { PLAYER_GAIT } from '@/entities/anim/gait';
import { AnimController } from '@/entities/anim/controller';
import { fullLib } from './anim-measure';
import type { IMaterialLibrary } from '@/world/types';

// NAPE: the collar ring lies on the neck in the GAME's poses, not only in the bind pose. Every ring vertex is skinned like the point of skin under it, so its distance to that skin hardly changes.
// Before the fix (one body vertex's weights for a whole column) the ring sank 1 to 3 cm into the neck of the player look me-2 standing idle.
const materials = { get: () => new THREE.MeshStandardMaterial() } as unknown as IMaterialLibrary;
const DIR = new URL('../../../src/assets/models/people/', import.meta.url);
type Fs = { readFileSync(p: URL | string): { buffer: ArrayBufferLike; byteOffset: number; byteLength: number }; readdirSync(p: URL): string[] };

describe('the collar follows the neck', () => {
  beforeAll(async () => {
    const fs = (await import(/* @vite-ignore */ 'node:' + 'fs')) as unknown as Fs;
    clearPeople();
    for (const f of fs.readdirSync(DIR).filter((n) => n.endsWith('.glb')).sort()) { const b = fs.readFileSync(new URL(f, DIR)); registerShape(await parseShape(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer)); }
  });

  for (const id of ['player-me-2', 'player-wh-2', 'player-ba-0', 'player-la-1', 'player-ea-4', 'player-sa-3']) {
    it(`${id}: standing, walking, running, head turned`, () => {
      const m = buildMhPedModel(materials, new Rng('player'), { variant: id as never, heightScale: 1 })!, spec = PED_SPECS.find((s) => s.id === id)!;
      const s = shapeByName(m.group.userData.pedShape as string)!, L = dressLod(s, spec, s.lods.hi, true), g = neckCollar(s, spec, L, true)!;
      const mesh = m.group.getObjectByName('body') as THREE.SkinnedMesh, bones = mesh.skeleton.bones, inv = mesh.skeleton.boneInverses;
      const P = g.getAttribute('position'), J = g.getAttribute('skinIndex'), W = g.getAttribute('skinWeight'), n = P.count, v = new THREE.Vector3(), out = new THREE.Vector3(), q = new THREE.Vector3();
      // the body's vertices near the collar, and each ring vertex's nearest one in the bind pose
      const near: number[] = []; let y0 = 9, y1 = -9; for (let i = 0; i < n; i++) { y0 = Math.min(y0, P.getY(i)); y1 = Math.max(y1, P.getY(i)); }
      for (let i = 0; i < L.position.length / 3; i++) if (L.position[i * 3 + 1] > y0 - 0.03 && L.position[i * 3 + 1] < y1 + 0.03) near.push(i);
      const skin = (px: number, py: number, pz: number, j: (k: number) => number, w: (k: number) => number, o: THREE.Vector3): THREE.Vector3 => {
        o.set(0, 0, 0);
        for (let k = 0; k < 4; k++) if (w(k) > 0) o.addScaledVector(q.set(px, py, pz).applyMatrix4(inv[j(k)]).applyMatrix4(bones[j(k)].matrixWorld), w(k));
        return o;
      };
      const pose = (): { c: THREE.Vector3[]; b: THREE.Vector3[] } => {
        m.group.updateMatrixWorld(true);
        return {
          c: Array.from({ length: n }, (_, i) => skin(P.getX(i), P.getY(i), P.getZ(i), (k) => J.getComponent(i, k), (k) => W.getComponent(i, k), out).clone()),
          b: near.map((i) => skin(L.position[i * 3], L.position[i * 3 + 1], L.position[i * 3 + 2], (k) => L.joints[i * 4 + k], (k) => L.weights[i * 4 + k], out).clone()),
        };
      };
      // each ring vertex's closest point of the skin at rest (a triangle and the shares of its corners), then how far the vertex stands off that same point in a pose
      const at = new Map(near.map((i, k) => [i, k])), tris: number[][] = [];
      for (let t = 0; t < L.index.length; t += 3) { const k = [0, 1, 2].map((e) => at.get(L.index[t + e])); if (k.every((e) => e !== undefined)) tris.push(k as number[]); }
      const rest = pose(), T = new THREE.Triangle(), cp = new THREE.Vector3(), bc = new THREE.Vector3();
      const pick = rest.c.map((c) => { let d = 9, best = { t: tris[0], s: [1, 0, 0] }; for (const t of tris) { T.set(rest.b[t[0]], rest.b[t[1]], rest.b[t[2]]); if (T.getArea() < 1e-9) continue; T.closestPointToPoint(c, cp); const e = cp.distanceTo(c); if (e < d) { d = e; T.getBarycoord(cp, bc); best = { t, s: [bc.x, bc.y, bc.z] }; } } return best; });
      const gap = (a: ReturnType<typeof pose>): number[] => a.c.map((c, i) => { const { t, s: w } = pick[i]; return v.set(0, 0, 0).addScaledVector(a.b[t[0]], w[0]).addScaledVector(a.b[t[1]], w[1]).addScaledVector(a.b[t[2]], w[2]).distanceTo(c); });
      const g0 = gap(rest); let worst = 0;
      for (const [speed, yaw] of [[0, 0], [1.6, 0], [5.4, 0], [0, 0.9], [0, -0.9]]) {
        const ctl = new AnimController(m, PLAYER_GAIT, fullLib());
        for (let i = 0; i < 180; i++) ctl.update(1 / 60, { speed, look: yaw ? { yaw, pitch: 0 } : null });
        gap(pose()).forEach((d, i) => { worst = Math.max(worst, Math.abs(d - g0[i])); });
      }
      expect(worst).toBeLessThan(0.012);
    }, 120_000);
  }
});
