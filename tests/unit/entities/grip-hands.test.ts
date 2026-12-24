/** GRIP: hands that close at run time, a weapon in the fist, the left hand on it. */
import { beforeAll, describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { Rng } from '@/core/Rng';
import { buildMhPedModel, parseShape, registerShape, clearPeople } from '@/entities/models/pedMesh';
import { HAND_POSES, handsOf, mapHand, poseHand, type HandPose } from '@/entities/models/pedHands';
import { AnimController, type ActionPose } from '@/entities/anim/controller';
import { PLAYER_GAIT } from '@/entities/anim/gait';
import { HeldItem, heldMesh, HELD } from '@/game/combat/weaponModels';
import { PED_SPECS } from '@/textures/painters/ped';
import { bodyTypeId } from '@/entities/models/pedBodyTypes';
import { setPeopleMode } from '@/textures/painters/pedMode';
import type { IMaterialLibrary } from '@/world/types';
import type { MhShape } from '@/entities/models/pedMesh';
import { afterAll } from 'vitest';

type Fs = { readFileSync(p: URL): { buffer: ArrayBufferLike; byteOffset: number; byteLength: number }; readdirSync(p: URL): string[] };
const DIR = new URL('../../../src/assets/models/people/', import.meta.url), shapes: MhShape[] = [];
const mats = new Proxy({}, { get: () => () => new THREE.MeshBasicMaterial() }) as unknown as IMaterialLibrary;
beforeAll(async () => {
  const fs = (await import(/* @vite-ignore */ 'node:' + 'fs')) as unknown as Fs;
  for (const f of fs.readdirSync(DIR).filter((n) => n.endsWith('.glb')).sort()) {
    const b = fs.readFileSync(new URL(f, DIR)), s = await parseShape(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer);
    shapes.push(s); registerShape(s);
  }
  setPeopleMode('skin');
}, 60000);
afterAll(() => clearPeople());

const person = (variant: string | number = 'player') => buildMhPedModel(mats, new Rng('grip'), { variant, heightScale: 1 })!;
const act = (m: ReturnType<typeof person>, held: HeldItem | null, a: ActionPose | null, n = 40): void => {
  const c = new AnimController(m as never, PLAYER_GAIT);
  for (let i = 0; i < n; i++) { held?.settle(m.group); c.update(1 / 60, { speed: 0, action: a }); }
  m.group.updateMatrixWorld(true); held?.settle(m.group); m.group.updateMatrixWorld(true);
};
const give = (m: ReturnType<typeof person>, item: keyof typeof HELD): HeldItem => {
  const h = handsOf(m.group)!, it = new HeldItem(item, h.holdR, h.scale);
  h.held = it.def.hand; h.heldOff = it.def.off; h.offTarget = it.off; m.elbows[1].add(it.root);
  return it;
};

describe('GRIP: the hands of every shape', () => {
  it('finds both hands with their thumbs, the resting thumb on the palm side', () => {
    for (const s of shapes) for (const [w, bone, side] of [['wristL', 5, -1], ['wristR', 7, 1]] as const) {
      const m = mapHand(s.lods.hi, (s.rig as unknown as Record<string, number[]>)[w], bone, side);
      expect(m, `${s.name} ${w}`).not.toBeNull();
      expect(m!.tip[0], `${s.name} ${w}`).toBeLessThan(-0.01);      // it was at +0.005: over the back of the hand
      expect(m!.tip[1], `${s.name} ${w}`).toBeGreaterThan(-0.16);   // shorter than the fingers
    }
  });
  it('a fist is much shorter than the open hand, moves nothing but the hand, and no vertex flies off', () => {
    for (const s of shapes) {
      const L = s.lods.hi, W = (s.rig as unknown as Record<string, number[]>).wristR, m = mapHand(L, W, 7, 1)!, mine = new Set(m.ids);
      const reach = (p: Float32Array): number => Math.max(...[...m.ids].map((v) => (W[1] - p[v * 3 + 1]) / m.k));
      for (const pose of HAND_POSES) {
        const p = new Float32Array(L.position); poseHand(p, m, pose);
        for (let i = 0; i < p.length / 3; i++) if (!mine.has(i) && (p[i * 3] !== L.position[i * 3] || p[i * 3 + 1] !== L.position[i * 3 + 1])) throw new Error(`${s.name} moved ${i}`);
        for (const v of m.ids) expect(Math.hypot(p[v * 3] - W[0], p[v * 3 + 1] - W[1], p[v * 3 + 2] - W[2]) / m.k).toBeLessThan(0.21);
        if (pose === 'open') expect(reach(p)).toBeCloseTo(0.198, 3);
        if (pose === 'fist') expect(reach(p), s.name).toBeLessThan(0.135);
      }
    }
  });
});

describe('GRIP: what it costs', () => {
  it('a closed hand shares every buffer but positions and normals, has the same triangles, and is made once per look', () => {
    const a = person(), b = person(), ha = handsOf(a.group)!, hb = handsOf(b.group)!, open = ha.mesh.geometry;
    ha.set('fist', 'fist'); hb.set('fist', 'fist');
    const shut = ha.mesh.geometry;
    expect(shut).not.toBe(open); expect(hb.mesh.geometry).toBe(shut);
    expect(shut.index).toBe(open.index);
    for (const k of Object.keys(open.attributes)) expect(shut.getAttribute(k) === open.getAttribute(k), k).toBe(k !== 'position' && k !== 'normal');
    ha.set('open', 'open'); expect(ha.mesh.geometry).toBe(open);
  });
  it('a held thing is one mesh of under 400 triangles with finite numbers', () => {
    for (const item of Object.keys(HELD) as Array<keyof typeof HELD>) {
      const g = heldMesh(item).geometry, p = g.getAttribute('position');
      expect(p.count / 3, item).toBeLessThan(400);
      expect([...p.array].every(Number.isFinite), item).toBe(true);
    }
  });
});

describe('GRIP: in use', () => {
  it('a punch closes both fists, on the player and on people who fight; standing opens them', () => {
    const m = person(PED_SPECS.findIndex((s) => s.role === 'civilian' && s.age !== 'kid'));
    act(m, null, { kind: 'punchR', k: 0.4 }); expect(handsOf(m.group)!.pose).toBe('fist:fist');
    act(m, null, null); expect(handsOf(m.group)!.pose).toBe('open:open');
  });
  it('a gun points where the body faces, on every build, with the left hand on it', () => {
    const seen = new Set<string>();
    for (const sp of PED_SPECS) {
      const id = bodyTypeId(sp); if (seen.has(id) || sp.age === 'kid' || sp.age === 'teen') continue; seen.add(id);
      for (const [item, kind] of [['pistol', 'aim'], ['revolver', 'aim'], ['shotgun', 'longgun']] as const) {
        const m = person(PED_SPECS.indexOf(sp)), it = give(m, item); m.group.rotation.y = 0.8;
        act(m, it, { kind, k: 1 });
        const d = new THREE.Vector3(0, -1, 0).transformDirection(it.body.matrixWorld), f = new THREE.Vector3(0, 0, -1).transformDirection(m.group.matrixWorld);
        expect(Math.abs(Math.atan2(d.x * f.z - d.z * f.x, d.x * f.x + d.z * f.z)) * 57.3, `${id} ${item} sideways`).toBeLessThan(2);
        expect(Math.abs(Math.asin(d.y)) * 57.3, `${id} ${item} up or down`).toBeLessThan(9);
        const h = handsOf(m.group)!, L = m.elbows[0].localToWorld(h.holdL.clone()), T = new THREE.Vector3().setFromMatrixPosition(it.off!.matrixWorld);
        expect(L.distanceTo(T), `${id} ${item} left hand`).toBeLessThan(0.06);
        expect(h.pose).toBe('cup:gun');
      }
    }
    expect(seen.size).toBeGreaterThan(8);
  }, 120000);
  it('both hands stay on a bat through the swing (within 6 cm), and the right hand keeps its grip at rest', () => {
    const m = person(), it = give(m, 'bat'), h = handsOf(m.group)!;
    for (const kind of ['swingR', 'swingL'] as const) for (const k of [0.15, 0.3, 0.45, 0.6]) {
      act(m, it, { kind, k });
      const L = m.elbows[0].localToWorld(h.holdL.clone());
      expect(L.distanceTo(new THREE.Vector3().setFromMatrixPosition(it.off!.matrixWorld)), `${kind} ${k}`).toBeLessThan(0.06);
    }
    act(m, it, null); expect(h.pose).toBe('open:grip' satisfies `${HandPose}:${HandPose}`);
  });
});
