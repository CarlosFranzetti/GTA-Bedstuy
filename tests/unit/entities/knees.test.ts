// Nobody stands like that (the owner, on rocket-street-1.jpg): knees never inside the hip-to-ankle line, never touching, feet not crossed and not
// turned far in or out, on the Rocketbox bodies and on ours, standing, walking, setting off, stopping, turning on the spot and being pushed.
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { adoptRocket, buildRocketPerson, readBakedHands, resetRocket } from '@/entities/models/rocketPeople';
import { AnimController } from '@/entities/anim/controller';
import { makeGait } from '@/entities/anim/gait';
import { fullLib } from './anim-measure';
import { loadShapes, buildPerson, SIX } from './gait3-rig';
interface Worst { inward: number; kneeGap: number; ankleGap: number; toeOut: number; toeIn: number }
const index = JSON.parse(readFileSync('public/rocket/index.json', 'utf8'));
beforeAll(async () => {
  resetRocket(); vi.stubGlobal('self', globalThis);
  vi.spyOn(THREE.TextureLoader.prototype, 'load').mockImplementation(function (_u, onLoad) { const t = new THREE.Texture(); setTimeout(() => onLoad?.(t as never), 0); return t as never; });

  for (const e of index) { const b = readFileSync(`public/rocket/${e.file}`); const g = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(b.buffer.slice(b.byteOffset, b.byteOffset + b.length) as ArrayBuffer, ''); adoptRocket(e, g.scene, await readBakedHands(g)); }
  await loadShapes();
}, 60000);
const V = () => new THREE.Vector3();
function legs(m: any) {
  m.group.updateMatrixWorld(true);
  const inv = m.group.matrixWorld.clone().invert();
  const at = (o: THREE.Object3D) => V().setFromMatrixPosition(o.matrixWorld).applyMatrix4(inv);
  const hip = m.legs.map(at), knee = m.knees.map(at), ankle = m.ankles.map(at);
  // inward = how far the knee sits toward the midline from the hip-ankle line (front view)
  const inward = [0, 1].map((i) => { const t = (knee[i].y - hip[i].y) / (ankle[i].y - hip[i].y); const lx = hip[i].x + (ankle[i].x - hip[i].x) * t; return (knee[i].x - lx) * (i === 0 ? 1 : -1); });
  const toe = [0, 1].map((i) => { const f = V().set(0, 0, -1).applyQuaternion(m.ankles[i].getWorldQuaternion(new THREE.Quaternion())).applyQuaternion(m.group.getWorldQuaternion(new THREE.Quaternion()).invert()); if (Math.hypot(f.x, f.z) < 0.7) return 0; return Math.atan2(f.x, -f.z) * (i === 0 ? -1 : 1) * 57.3; });
  return { inward: Math.max(...inward), kneeGap: knee[1].x - knee[0].x, ankleGap: ankle[1].x - ankle[0].x, hipGap: hip[1].x - hip[0].x, toeOut: Math.max(...toe), toeIn: Math.min(...toe) };
}
const SCEN: Record<string, { s: number; speed: (t: number) => number; yaw?: (t: number) => number; push?: (t: number) => number; from?: number }> = {
  stand: { s: 24, speed: () => 0, from: 1 }, walk: { s: 6, speed: () => 1.3, from: 1 }, start: { s: 4, speed: (t) => (t < 1 ? 0 : 1.4), from: 1 },
  stop: { s: 5, speed: (t) => (t < 2 ? 1.4 : 0), from: 2 }, turn: { s: 6, speed: () => 0, yaw: (t) => (t > 1 ? 1.1 : 0), from: 1 }, push: { s: 6, speed: () => 0, push: (t) => (t > 1 && t < 2 ? 0.6 : 0), from: 1 },
};
function run(m: any, c: AnimController) {
  const out: Record<string, Worst> = {};
  for (const [name, sc] of Object.entries(SCEN)) {
    const ctl = c; let z = 0, x = 0, yaw = 0; const w: Worst = { inward: -9, kneeGap: 9, ankleGap: 9, toeOut: -999, toeIn: 999 };
    m.group.position.set(0, 0, 0); m.group.rotation.y = 0;
    for (let i = 0; i < sc.s * 60; i++) {
      const t = i / 60, v = sc.speed(t), yr = sc.yaw?.(t) ?? 0;
      yaw += yr / 60; x += (sc.push?.(t) ?? 0) / 60; z -= v * Math.cos(yaw) / 60; x -= v * Math.sin(yaw) / 60;
      m.group.position.set(x, 0, z); m.group.rotation.y = yaw; ctl.update(1 / 60, { speed: v, yawRate: yr });
      if (t < (sc.from ?? 0)) continue;
      const l = legs(m); w.inward = Math.max(w.inward, l.inward); w.kneeGap = Math.min(w.kneeGap, l.kneeGap); w.ankleGap = Math.min(w.ankleGap, l.ankleGap); w.toeOut = Math.max(w.toeOut, l.toeOut); w.toeIn = Math.min(w.toeIn, l.toeIn);
    }
    out[name] = w;
  }
  return out;
}
describe('knees and feet', () => {
  const lib = fullLib();
  const check = (who: string, out: Record<string, Worst>): string[] => Object.entries(out).flatMap(([name, w]) => {
    const bad: string[] = [];
    if (w.inward > (name === 'stand' ? 0.03 : 0.04)) bad.push(`knee ${(w.inward * 100).toFixed(1)} cm inside`);
    if (w.kneeGap < 0.09) bad.push(`knees ${(w.kneeGap * 100).toFixed(1)} cm apart`);
    if (w.ankleGap < 0.035) bad.push(`ankles ${(w.ankleGap * 100).toFixed(1)} cm apart`);
    // standing feet are what he sees: about 15 degrees out at most. A moving foot keeps the turn it touched down with (so it does not swivel
    // under a planted shoe), which lets a swinging or just planted one read a few degrees past that
    const [lo, hi] = name === 'stand' ? [-9, 16] : [-25, 22];
    if (w.toeIn < lo || w.toeOut > hi) bad.push(`toes ${w.toeIn.toFixed(0)}..${w.toeOut.toFixed(0)} deg`);
    return bad.map((b) => `${who} ${name}: ${b}`);
  });
  it('holds on the Rocketbox bodies', () => {
    const bad: string[] = [];
    for (let i = 0; i < index.length; i++) for (const seed of [3]) { const m = buildRocketPerson(i)!; bad.push(...check(`${m.group.userData.rocket}/${seed}`, run(m, new AnimController(m, makeGait(seed + i * 7, 'adult'), lib)))); }
    expect(bad).toEqual([]);
  }, 120000);
  it('holds on our own people, a child and an elder among them', () => {
    const bad: string[] = [];
    for (const id of SIX) { const p = buildPerson(id, lib); bad.push(...check(id, run(p.m, p.ctl))); }
    expect(bad).toEqual([]);
  }, 120000);
});
