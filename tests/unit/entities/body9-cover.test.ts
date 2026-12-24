/** BODY9: what lies on the clothes stays on them in the GAME's poses (long hair, scarves, straps); no scrap of beard behind the ears; the mid level closes its hands. */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { Rng } from '@/core/Rng';
import { buildMhPedModel, clearPeople, dressLod, parseShape, peopleRig, registerShape, shapeByName, type MhShape } from '@/entities/models/pedMesh';
import { bodyTypeOf } from '@/entities/models/pedBodyTypes';
import { makeCtx } from '@/entities/models/pedPiecesKit';
import { personPieces } from '@/entities/models/pedPieces';
import { handsOf, mapMitten } from '@/entities/models/pedHands';
import { PED_SPECS } from '@/textures/painters/ped';
import { PLAYER_GAIT } from '@/entities/anim/gait';
import { AnimController } from '@/entities/anim/controller';
import { fullLib } from './anim-measure';
import type { IMaterialLibrary } from '@/world/types';

const materials = { get: () => new THREE.MeshStandardMaterial() } as unknown as IMaterialLibrary;
const DIR = new URL('../../../src/assets/models/people/', import.meta.url), all: MhShape[] = [];
type Fs = { readFileSync(p: URL | string): { buffer: ArrayBufferLike; byteOffset: number; byteLength: number }; readdirSync(p: URL): string[] };
beforeAll(async () => {
  const fs = (await import(/* @vite-ignore */ 'node:' + 'fs')) as unknown as Fs;
  clearPeople();
  for (const f of fs.readdirSync(DIR).filter((n) => n.endsWith('.glb')).sort()) { const b = fs.readFileSync(new URL(f, DIR)), s = await parseShape(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer); all.push(s); registerShape(s); }
});
afterAll(() => clearPeople());

describe('hair, scarves and straps follow the clothes under them', () => {
  // [person, piece]: how far a point near the body (within 4.5 cm at rest) may drift from the nearest corner of the skin: was 44 to 144 mm, now up to 13
  for (const [id, want] of [['player-wh-1', 'hair'], ['player-ea-2', 'hair'], ['ba-hoodie-fade', 'scarf'], ['ba-work', 'scarf'], ['ba-denim-open', 'scarf'], ['la-delivery', 'backpack'], ['wh-flannel', 'backpack']] as const) {
    it(`${id}: ${want}`, () => {
      const m = buildMhPedModel(materials, new Rng('player'), { variant: id as never, heightScale: 1 })!, spec = PED_SPECS.find((s) => s.id === id)!;
      const s = shapeByName(m.group.userData.pedShape as string)!, L = dressLod(s, spec, s.lods.hi, true);
      const piece = personPieces(makeCtx(s, spec, bodyTypeOf(spec), L, peopleRig(s, spec), 'hi')).pieces.find((p) => (want === 'hair' ? p.slot === 'hair' : p.id.includes(want)))!;
      expect(piece).toBeTruthy();
      const mesh = m.group.getObjectByName('body') as THREE.SkinnedMesh, bones = mesh.skeleton.bones, inv = mesh.skeleton.boneInverses;
      const g = piece.geo, P = g.getAttribute('position'), J = g.getAttribute('skinIndex'), W = g.getAttribute('skinWeight'), q = new THREE.Vector3();
      const skin = (x: number, y: number, z: number, j: (k: number) => number, w: (k: number) => number): THREE.Vector3 => {
        const o = new THREE.Vector3();
        for (let k = 0; k < 4; k++) if (w(k) > 0) o.addScaledVector(q.set(x, y, z).applyMatrix4(inv[j(k)]).applyMatrix4(bones[j(k)].matrixWorld), w(k));
        return o;
      };
      const low = want === 'hair' ? s.landmarks.chinY - 0.05 : 9, rest = (i: number): THREE.Vector3 => new THREE.Vector3(P.getX(i), P.getY(i), P.getZ(i));
      // the spot of the body under each point, at rest: the nearest corner of the skin
      const pairs: Array<{ i: number; b: number; d: number }> = [];
      for (let i = 0; i < P.count; i++) {
        const c = rest(i); if (c.y > low) continue;
        let d = 0.045, b = -1;
        for (let v = 0; v < L.position.length / 3; v++) { const e = Math.hypot(L.position[v * 3] - c.x, L.position[v * 3 + 1] - c.y, L.position[v * 3 + 2] - c.z); if (e < d) { d = e; b = v; } }
        if (b >= 0) pairs.push({ i, b, d });
      }
      expect(pairs.length).toBeGreaterThan(10);
      const drift: number[] = [];
      for (const [speed, yaw] of [[0, 0], [1.6, 0], [5.4, 0], [0, 0.9], [0, -0.9]]) {
        const ctl = new AnimController(m, PLAYER_GAIT, fullLib());
        for (let i = 0; i < 180; i++) ctl.update(1 / 60, { speed, look: yaw ? { yaw, pitch: 0 } : null });
        m.group.updateMatrixWorld(true);
        for (const { i, b, d } of pairs) {
          const a = skin(P.getX(i), P.getY(i), P.getZ(i), (k) => J.getComponent(i, k), (k) => W.getComponent(i, k));
          const o = skin(L.position[b * 3], L.position[b * 3 + 1], L.position[b * 3 + 2], (k) => L.joints[b * 4 + k], (k) => L.weights[b * 4 + k]);
          drift.push(Math.abs(a.distanceTo(o) - d));
        }
      }
      drift.sort((a, b) => a - b);
      const p95 = drift[Math.floor(drift.length * 0.95)];
      if ((globalThis as unknown as { process: { env: Record<string, string> } }).process.env.B9_PRINT) console.log(id, want, 'p95', p95.toFixed(4), 'max', drift[drift.length - 1].toFixed(4), 'n', pairs.length);
      expect(p95).toBeLessThan(0.016);
    }, 120_000);
  }
});

it('no triangle by the ear reaches across the map of the head', () => {
  for (const s of all) for (const L of [s.lods.hi]) {
    let bad = 0;
    for (let t = 0; t < L.index.length; t += 3) {
      const v = [L.index[t], L.index[t + 1], L.index[t + 2]];
      if (!v.every((i) => { const y = L.position[i * 3 + 1]; return Math.abs(L.position[i * 3]) > 0.03 && y > s.landmarks.chinY + 0.03 && y < s.landmarks.eyeY + 0.02 && L.position[i * 3 + 2] > -0.03 && L.uv[i * 2] <= 0.5; })) continue;
      const u = v.map((i) => L.uv[i * 2]); if (Math.max(...u) - Math.min(...u) > 0.1) bad++;
    }
    expect(bad, s.name).toBe(0);
  }
});

it('the mid level closes into a mitten: same triangles, a shorter hand, and it opens again', () => {
  for (const s of all) for (const [w, bone, side] of [['wristL', 5, -1], ['wristR', 7, 1]] as const) expect(mapMitten(s.lods.mid, s.rig[w], bone, side)?.ids.length ?? 0, s.name).toBeGreaterThan(12);
  const m = buildMhPedModel(materials, new Rng('grip'), { variant: 'player-ba-0' as never, heightScale: 1 })!, h = handsOf(m.group)!;
  expect(h.also).toHaveLength(1);
  const mid = h.also[0].mesh, open = mid.geometry, map = h.also[0].shapes.hands[1]!;
  const reach = (g: THREE.BufferGeometry): number => { const P = g.getAttribute('position'); return Math.max(...[...map.ids].map((i) => map.wrist[1] - P.getY(i))); };
  h.set('fist', 'gun');
  expect(mid.geometry).not.toBe(open);
  expect(mid.geometry.index).toBe(open.index);
  expect(reach(mid.geometry)).toBeLessThan(reach(open) * 0.75);
  expect([...(mid.geometry.getAttribute('position').array as Float32Array)].every(Number.isFinite)).toBe(true);
  h.set('open', 'open');
  expect(mid.geometry).toBe(open);
});
