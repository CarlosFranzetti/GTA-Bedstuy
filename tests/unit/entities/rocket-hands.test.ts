// HANDS2: thumb and fingers as two parts on the realistic people. Each thing people hold has its shape, its place is between the thumb's and the
// fingers' skin on every body, and the hand that shoots takes the gun shape.
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import * as THREE from 'three';
import { adoptRocket, buildRocketPerson, readBakedHands, resetRocket, rocketTemplates, type RocketEntry } from '@/entities/models/rocketPeople';
import { RocketHands, type BakedHands } from '@/entities/models/rocketHands';
import { BRICK_FIT, PINCH_GAP, PISTOL_FIT, SHOTGUN_FIT, depthIn, sideHand, type Fit } from '@/entities/models/rocketPinch';
import { CombatView } from '@/game/combat/view';
import { HELD } from '@/game/combat/weaponModels';
import { NpcProps, PROP_HAND } from '@/game/npc/props';
import type { Pedestrian } from '@/entities/Pedestrian';

const ROOT = resolve(__dirname, '../../..'), DIRS = ['public/rocket', 'cameo/rocket'];
const baked: BakedHands[] = [];

beforeAll(async () => {
  vi.stubGlobal('self', globalThis);
  vi.stubGlobal('createImageBitmap', async () => ({ width: 1, height: 1, close() {} }));
  vi.spyOn(THREE.TextureLoader.prototype, 'load').mockImplementation(function (_u, onLoad) { const t = new THREE.Texture(); setTimeout(() => onLoad?.(t as never), 0); return t as never; });
  resetRocket();
  const loader = new GLTFLoader(); loader.setMeshoptDecoder(MeshoptDecoder);
  for (const d of DIRS) for (const e of JSON.parse(readFileSync(`${ROOT}/${d}/index.json`, 'utf8')) as RocketEntry[]) {
    const b = readFileSync(`${ROOT}/${d}/${e.file}`), g = await loader.parseAsync(b.buffer.slice(b.byteOffset, b.byteOffset + b.length) as ArrayBuffer, '');
    const h = (await readBakedHands(g))!;
    expect(adoptRocket(e, g.scene, h), e.name).toBe(true);
    baked.push(h);
  }
  // the combat view draws two little canvases of its own (stubbed only now: loading must see no document)
  const ctx = new Proxy({}, { get: (_t, k) => (k === 'createRadialGradient' || k === 'createLinearGradient' ? () => ({ addColorStop() {} }) : () => {}) });
  vi.stubGlobal('document', { createElement: () => ({ width: 0, height: 0, getContext: () => ctx }) });
}, 120_000);

/** this body's right hand in a shape: thumb and finger vertices, in the forearm bone's space */
function rightHand(i: number, shape: 'grip' | 'gun' | 'cup' | 'pinch' | 'phone'): { thumb: THREE.Vector3[]; fingers: THREE.Vector3[] } {
  const t = rocketTemplates()[i], shapes = t.levels[0][0].hands!, open = shapes.get('open', 'open'), posed = shapes.get('open', shape), h = baked[i];
  const m = buildRocketPerson(i)!; m.group.updateMatrixWorld(true);
  const elbow = new THREE.Vector3().setFromMatrixPosition(m.elbows[1].matrixWorld);
  const ids = Array.from(h.ids), O = new Float32Array(ids.length * 3), P = open.getAttribute('position'), Q = posed.getAttribute('position');
  // the hand as baked, before it was relaxed 0.3 of the way to the grip
  ids.forEach((v, k) => { for (let c = 0; c < 3; c++) O[k * 3 + c] = (P.getComponent(v, c) - 0.3 * h.grip[0][k * 3 + c]) / 0.7; });
  const slot = new Map(ids.map((v, k) => [v, k])), ix = open.getIndex()!, tris: number[] = [];
  for (let k = 0; k < ix.count; k += 3) { const a = slot.get(ix.getX(k)), b = slot.get(ix.getX(k + 1)), c = slot.get(ix.getX(k + 2)); if (a !== undefined && b !== undefined && c !== undefined) tris.push(a, b, c); }
  const side = sideHand(O, tris, h.n, ids.length, { side: 1, ids: [], wrist: new THREE.Vector3(), u: new THREE.Vector3(0, -1, 0), n: new THREE.Vector3(-1, 0, 0), length: 0, t0: 0 })!;
  const thumb: THREE.Vector3[] = [], fingers: THREE.Vector3[] = [];
  for (let k = h.n; k < ids.length; k++) {
    const p = new THREE.Vector3(Q.getX(ids[k]), Q.getY(ids[k]), Q.getZ(ids[k])).sub(elbow), w = side.thumb[k - h.n];
    if (w > 0.8) thumb.push(p); else if (w < 0.05) fingers.push(p);
  }
  return { thumb, fingers };
}
const nearest = (pts: THREE.Vector3[], at: THREE.Vector3): THREE.Vector3 => pts.reduce((a, b) => (b.distanceToSquared(at) < a.distanceToSquared(at) ? b : a));

describe('what is held, and in what shape', () => {
  it('every prop in a hand and every weapon has a shape', () => {
    expect(PROP_HAND).toMatchObject({ flyers: 'pinch', phone: 'phone', bag: 'grip', dog: 'grip' });
    for (const id of ['pistol', 'revolver', 'shotgun'] as const) expect(HELD[id].hand).toBe('gun');
    for (const id of ['bat', 'pipe', 'fish', 'bottle'] as const) expect(HELD[id].hand).toBe('grip');
    expect(HELD.brick.hand).toBe('block');
  });

  it('a pinched thing lies between the skin of the thumb and of the fingers, on every body', () => {
    rocketTemplates().forEach((t, i) => {
      const f = t.holds!.pinch[1]!, name = t.entry.name, h = rightHand(i, 'pinch');
      expect(f, name).toBeTruthy();
      const T = nearest(h.thumb, f.at), F = nearest(h.fingers, f.at);
      for (const [p, want] of [[T, 1], [F, -1]] as const) {
        const off = p.clone().sub(f.at).dot(f.palm) * want;
        expect(off, `${name} ${want > 0 ? 'thumb' : 'fingers'} side`).toBeGreaterThan(-0.004);
        expect(p.distanceTo(f.at), `${name} touches`).toBeLessThan(PINCH_GAP / 2 + 0.018);
      }
    });
  });

  it('a handle sits in the hollow of the closed hand: skin round it, none deep inside it', () => {
    rocketTemplates().forEach((t, i) => {
      for (const shape of ['grip'] as const) {
        const f = t.holds![shape][1]!, h = rightHand(i, shape), all = [...h.thumb, ...h.fingers], near = nearest(all, f.at).distanceTo(f.at);
        expect(near, `${t.entry.name} ${shape}`).toBeLessThan(0.035);
        // between the two sides of the palm's line: skin on both
        const side = all.filter((p) => p.distanceTo(f.at) < 0.045).map((p) => p.clone().sub(f.at).dot(f.palm));
        expect(Math.min(...side), `${t.entry.name} ${shape} back`).toBeLessThan(-0.008);
        expect(Math.max(...side), `${t.entry.name} ${shape} fingers`).toBeGreaterThan(0.008);
      }
    });
  });

  it('the hand that shoots takes the baked gun hand, and the other supports with a grip', () => {
    const t = rocketTemplates()[0], m = buildRocketPerson(0)!, hands = m.group.userData.hands as RocketHands;
    let mesh!: THREE.SkinnedMesh;
    m.group.getObjectByName('body')!.traverse((o) => { if ((o as THREE.SkinnedMesh).isSkinnedMesh) mesh = o as THREE.SkinnedMesh; });
    hands.set('cup', 'gun');
    const P = mesh.geometry.getAttribute('position'), h = baked[0], gun = h.gun![0], grip = h.grip[0];
    for (let i = 0; i < h.n; i += 7) expect(P.getX(h.ids[i])).toBeCloseTo(grip[i * 3], 5);
    // the right is the baked gun hand with its thumb laid along the gun: nearly every corner is where the bake put it
    let same = 0; for (let i = h.n; i < h.ids.length; i++) if (Math.abs(P.getX(h.ids[i]) - gun[i * 3]) < 1e-5) same++;
    expect(same / (h.ids.length - h.n)).toBeGreaterThan(0.75);
    expect(mesh.geometry).not.toBe(t.levels[0][0].hands!.get('open', 'open'));
  });

  it('a realistic person given a weapon closes the gun hand round it, where it was measured', () => {
    const view = new CombatView(new THREE.Scene()), m = buildRocketPerson(0)!, hands = m.group.userData.hands as RocketHands;
    view.setHeld('pistol', m.elbows[1]);
    expect(hands.held).toBe('gun');
    const root = m.elbows[1].children.at(-1)!;
    expect(root.position.distanceTo(hands.frame('gun', 1)!.at)).toBeLessThan(1e-6);
    view.setHeld('shotgun', m.elbows[1]);
    expect(m.elbows[1].children.at(-1)!.position.distanceTo(hands.frame('long', 1)!.at)).toBeLessThan(1e-6);
    view.setHeld('fists', m.elbows[1]);
    expect(hands.held).toBeNull();
  });

  it('a flyer is pinched, stands up from the pinch and is let go with the prop', () => {
    const scene = new THREE.Scene(), props = new NpcProps(scene, 2), m = buildRocketPerson(0)!, hands = m.group.userData.hands as RocketHands;
    scene.add(m.group);
    const ped = { object3D: m.group, npcElbow: () => m.elbows[1], body: { pos: { x: 0, z: 0 }, heading: 0 }, pose: 'stand', npcOffer: false, npcInside: false } as unknown as Pedestrian;
    const p = props.add('flyers', ped, 1)!;
    m.group.updateMatrixWorld(true);
    props.update(0.016, { x: 0, z: 0 });
    expect(hands.pose).toBe('open:pinch');
    expect(ped.npcOffer).toBe(true);
    const at = hands.frame('pinch', 1)!.at.clone().applyMatrix4(m.elbows[1].matrixWorld), box = new THREE.Box3();
    const pos = props.mesh.geometry.getAttribute('position');
    for (let i = 0; i < props.mesh.geometry.drawRange.count; i++) box.expandByPoint(new THREE.Vector3().fromBufferAttribute(pos, i));
    expect(box.distanceToPoint(at)).toBeLessThan(0.006);
    // the sheet is above the hand, not through the wrist: its middle stands well off the pinch
    expect(box.getCenter(new THREE.Vector3()).distanceTo(at)).toBeGreaterThan(0.06);
    props.remove(p);
    expect(hands.pose).toBe('open:open');
    expect(ped.npcOffer).toBe(false);
    props.dispose();
  });

  /** the right hand's corners in the space of an item whose origin was fitted to it */
  const inItem = (i: number, fit: Fit, kind: 'gun' | 'long' | 'cup') => {
    const f = rocketTemplates()[i].holds![kind][1]!, h = rightHand(i, kind === 'cup' ? 'cup' : 'gun'), c = Math.cos(-fit.tilt), s = Math.sin(-fit.tilt);
    const to = (p: THREE.Vector3): THREE.Vector3 => { const q = p.clone().sub(f.at); return new THREE.Vector3(q.x, q.y * c - q.z * s, q.y * s + q.z * c); };
    return { thumb: h.thumb.map(to), fingers: h.fingers.map(to) };
  };
  const deepest = (pts: THREE.Vector3[], fit: Fit): number => Math.max(...pts.map((p) => Math.max(...fit.blocks.map((b) => depthIn(b, p)))));

  it('the pistol grip lies between the palm and the fingers, and the index is by the trigger guard, on every body', () => {
    rocketTemplates().forEach((t, i) => {
      const h = inItem(i, PISTOL_FIT, 'gun'), name = t.entry.name, grip = PISTOL_FIT.blocks[0];
      const touching = h.fingers.filter((p) => depthIn(grip, p) > -0.01);
      expect(touching.filter((p) => p.x > 0.008).length, `${name} palm side`).toBeGreaterThan(3);
      expect(touching.filter((p) => p.y < -0.012).length, `${name} front of the grip`).toBeGreaterThan(3);
      const trigger = new THREE.Vector3(...PISTOL_FIT.trigger!);
      expect(Math.min(...h.fingers.map((p) => p.distanceTo(trigger))), `${name} trigger`).toBeLessThan(0.022);
    });
  });

  it('the wrist of the shotgun stock is in the hand', () => {
    rocketTemplates().forEach((t, i) => {
      const h = inItem(i, SHOTGUN_FIT, 'long'), wrist = SHOTGUN_FIT.blocks[0];
      expect(h.fingers.filter((p) => depthIn(wrist, p) > -0.01).length, t.entry.name).toBeGreaterThan(12);
    });
  });

  it('no gun or brick lies deep inside a hand', () => {
    const worst = { gun: 0, long: 0, cup: 0 }, per: string[] = [];
    rocketTemplates().forEach((_t, i) => {
      for (const [kind, fit] of [['gun', PISTOL_FIT], ['long', SHOTGUN_FIT], ['cup', BRICK_FIT]] as const) {
        const h = inItem(i, fit, kind);
        worst[kind] = Math.max(worst[kind], deepest(h.fingers, fit));
        per.push(`${kind} ${deepest(h.fingers, fit).toFixed(3)}/${deepest(h.thumb, fit).toFixed(3)}`);
      }
    });
    console.log('deepest skin inside a block (m)', JSON.stringify(worst), JSON.stringify(per));
    // a finger's own half-thickness is about 9 mm: skin may sit that far in where a hand closes on a thing, not half way through a finger more
    for (const d of Object.values(worst)) expect(d).toBeLessThan(0.0135);
  });
});
