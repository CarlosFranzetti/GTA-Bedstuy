// RP-NAMED: our old bodies against the realistic ones, rest pose, close level. Prints a markdown table.
//   npx vite-node --config vite.config.ts scripts/dev/rp-measure.ts
// Every number is read the same way from both meshes; "clothed" means the silhouette as drawn. Crown includes hair or a cap.
import { readFileSync, readdirSync } from 'node:fs';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { Rng } from '@/core/Rng';
import { PED_SPECS, type PedSpec } from '@/textures/painters/ped';
import { setPeopleMode } from '@/textures/painters/pedMode';
import { buildMhPedModel, parseShape, registerShape, dressLod, shapeByName } from '@/entities/models/pedMesh';
import { findHand } from '@/entities/models/rocketHands';
import type { PedModel } from '@/entities/models/pedBody';

(globalThis as { self?: unknown }).self = globalThis;
(globalThis as { createImageBitmap?: unknown }).createImageBitmap = async () => ({ width: 1, height: 1, close() {} });
THREE.TextureLoader.prototype.load = function () { return new THREE.Texture() as never; };
const mats = new Proxy({}, { get: () => () => new THREE.MeshBasicMaterial() }) as never;
const ab = (b: Buffer): ArrayBuffer => b.buffer.slice(b.byteOffset, b.byteOffset + b.length) as ArrayBuffer;
const DIR = 'src/assets/models/people/';
for (const f of readdirSync(DIR).filter((n) => n.endsWith('.glb')).sort()) registerShape(await parseShape(ab(readFileSync(DIR + f))));
setPeopleMode('skin');

interface V { x: number; y: number; z: number; j: number; w: number }
/** bone numbers: 0 rig 1 hips 2 torso 3 head 4 armL 5 elbowL 6 armR 7 elbowR 8 legL 9 kneeL 10 legR 11 kneeR 12 ankleL 13 ankleR */
function verts(g: THREE.BufferGeometry, order: number[]): V[] {
  const P = g.getAttribute('position'), I = g.getAttribute('skinIndex'), W = g.getAttribute('skinWeight'), out: V[] = [];
  for (let i = 0; i < P.count; i++) { let j = 0, w = 0; for (let k = 0; k < 4; k++) if (W.getComponent(i, k) > w) { w = W.getComponent(i, k); j = I.getComponent(i, k); } out.push({ x: P.getX(i), y: P.getY(i), z: P.getZ(i), j: order[j] ?? j, w }); }
  return out;
}
const ORDER = ['rig', 'hips', 'torso', 'head', 'armL', 'elbowL', 'armR', 'elbowR', 'legL', 'kneeL', 'legR', 'kneeR', 'ankleL', 'ankleR'];
const span = (a: number[]): number => (a.length ? Math.max(...a) - Math.min(...a) : NaN);
const arm = (v: V): boolean => v.j >= 4 && v.j <= 7;
type Row = Record<string, number>;
function measure(v: V[], joint: (n: string) => THREE.Vector3, g: THREE.BufferGeometry, elbowIdx: number[]): Row {
  const H = Math.max(...v.map((p) => p.y)), shL = joint('armL'), shR = joint('armR'), hip = joint('legL'), head = joint('head'), knee = joint('legL').y;
  const chinSet = v.filter((p) => p.j === 3 && p.w > 0.85 && Math.abs(p.x) < 0.02 && p.z < head.z - 0.055);
  const chin = Math.min(...chinSet.map((p) => p.y));
  // a true cross-section: where the mesh's edges cross the plane, each point taking the bone of its nearer end
  const ix = g.index!.array;
  const slice = (y: number, keep: (p: V) => boolean): V[] => {
    const out: V[] = [];
    for (let i = 0; i < ix.length; i += 3) for (let e = 0; e < 3; e++) {
      const a = v[ix[i + e]], b = v[ix[i + ((e + 1) % 3)]];
      if ((a.y - y) * (b.y - y) >= 0) continue;
      const t = (y - a.y) / (b.y - a.y), near = t < 0.5 ? a : b, q = { x: a.x + (b.x - a.x) * t, y, z: a.z + (b.z - a.z) * t, j: near.j, w: near.w };
      if (keep(q)) out.push(q);
    }
    return out;
  };
  const trunk = (y: number): V[] => slice(y, (p) => !arm(p));
  let neck = 9; for (let y = shL.y + 0.05; y < chin - 0.005; y += 0.008) { const w = span(slice(y, (p) => !arm(p) && Math.abs(p.x) < 0.14).map((p) => p.x)); if (w > 0.05) neck = Math.min(neck, w); }
  const ankle = joint('ankleL'), foot = v.filter((p) => p.j === 12);
  const hand = findHand(g, new Set(elbowIdx.slice(0, 1)), H, 0);
  const chestY = shL.y - 0.14 * (H / 1.75), waistY = hip.y + 0.32 * (shL.y - hip.y), thighY = hip.y - 0.14 * (H / 1.75), hemY = ankle.y + 0.07;
  const thigh = slice(thighY, (p) => !arm(p) && p.x < -0.005), hem = slice(hemY, (p) => !arm(p) && p.x < 0);
  return {
    'stature m': H, 'head (chin to crown) / stature': (H - chin) / H, 'shoulder breadth / stature': span(slice(shL.y - 0.05, () => true).map((p) => p.x)) / H,
    'shoulder joints apart / stature': Math.abs(shL.x - shR.x) / H, 'hip breadth / stature': span(trunk(hip.y).map((p) => p.x)) / H, 'neck width / stature': neck / H,
    'hand length / stature': (hand?.length ?? NaN) / H, 'foot length / stature': span(foot.map((p) => p.z)) / H, 'leg (hip joint height) / stature': knee / H,
    'chest width clothed cm': span(trunk(chestY).map((p) => p.x)) * 100, 'chest depth clothed cm': span(trunk(chestY).map((p) => p.z)) * 100,
    'waist width clothed cm': span(trunk(waistY).map((p) => p.x)) * 100, 'waist depth clothed cm': span(trunk(waistY).map((p) => p.z)) * 100,
    'thigh width clothed cm (one leg)': span(thigh.map((p) => p.x)) * 100, 'thigh depth clothed cm': span(thigh.map((p) => p.z)) * 100,
    'trouser hem width cm (one leg)': span(hem.map((p) => p.x)) * 100, 'trouser hem depth cm': span(hem.map((p) => p.z)) * 100,
  };
}

const pick = (sex: string): PedSpec[] => PED_SPECS.filter((s) => s.role === 'civilian' && s.sex === sex && s.age === 'adult' && s.bottom.kind !== 'skirt' && s.group !== 'hj' && !s.top.long && s.build === 'avg').slice(0, 10);
const mean = (rows: Row[]): Row => Object.fromEntries(Object.keys(rows[0]).map((k) => { const a = rows.map((r) => r[k]).filter(Number.isFinite); return [k, a.reduce((s, x) => s + x, 0) / a.length]; }));

function old(sex: string): { row: Row; ease: Row } {
  const rows: Row[] = [], eases: Row[] = [];
  for (const spec of pick(sex)) {
    const m = buildMhPedModel(mats, new Rng('measure' + spec.id), { variant: PED_SPECS.indexOf(spec), heightScale: 1 }) as PedModel;
    m.group.updateMatrixWorld(true);
    const at = (n: string): THREE.Vector3 => new THREE.Vector3().setFromMatrixPosition((n.startsWith('leg') || n.startsWith('arm') || n === 'head' ? m.group.getObjectByName(n)! : m.group.getObjectByName('knee' + n.slice(-1))!).matrixWorld);
    const jt = (n: string): THREE.Vector3 => (n.startsWith('ankle') ? m.ankles![n.endsWith('L') ? 0 : 1].getWorldPosition(new THREE.Vector3()) : at(n));
    const g = (m.group.getObjectByName('body') as THREE.SkinnedMesh).geometry, r = measure(verts(g, []), jt, g, [5]);
    rows.push(r);
    // what the clothes add: the same person's skin without them
    const shape = shapeByName(m.group.userData.pedShape as string)!, bare = dressLod(shape, spec, shape.lods.hi, false), bg = new THREE.BufferGeometry();
    bg.setAttribute('position', new THREE.BufferAttribute(bare.position, 3)); bg.setAttribute('skinIndex', new THREE.BufferAttribute(bare.joints, 4)); bg.setAttribute('skinWeight', new THREE.BufferAttribute(bare.weights, 4)); bg.setIndex(new THREE.BufferAttribute(bare.index, 1));
    const b = measure(verts(bg, []), jt, bg, [5]);
    eases.push(Object.fromEntries(Object.keys(r).filter((k) => k.includes(' cm')).map((k) => [k, r[k] - b[k]])));
  }
  return { row: mean(rows), ease: mean(eases) };
}

const index = JSON.parse(readFileSync('public/rocket/index.json', 'utf8')) as Array<{ name: string; file: string; sex: string; age: string; build: string; tags?: string[] }>;
const loader = new GLTFLoader(); loader.setMeshoptDecoder(MeshoptDecoder);
async function rocket(sex: string): Promise<Row> {
  const rows: Row[] = [];
  for (const e of index.filter((e) => e.sex === sex && (e.age === 'adult' || e.age === 'young') && !(e.tags ?? []).some((t) => ['skirt', 'dress', 'cook', 'medic', 'hijab', 'kufi', 'hardhat'].includes(t)))) {
    const gltf = await loader.parseAsync(ab(readFileSync(`public/rocket/${e.file}`)), '');
    let s: THREE.SkinnedMesh | null = null; gltf.scene.getObjectByName('close')!.traverse((o) => { if ((o as THREE.SkinnedMesh).isSkinnedMesh) s ??= o as THREE.SkinnedMesh; });
    const mesh = s as unknown as THREE.SkinnedMesh; gltf.scene.updateMatrixWorld(true);
    const bones = mesh.skeleton.bones.map((b) => b.name);
    const order = bones.map((n, i) => { if (n === 'elbow' || n === 'knee') n += mesh.skeleton.bones[i].parent!.name.slice(-1); return ORDER.indexOf(n); });
    const jt = (n: string): THREE.Vector3 => mesh.skeleton.bones[bones.indexOf(n)].getWorldPosition(new THREE.Vector3());
    rows.push(measure(verts(mesh.geometry, order), jt, mesh.geometry, [order.indexOf(5)]));
  }
  return mean(rows);
}

const fmt = (k: string, x: number): string => (k.includes('/') ? x.toFixed(3) : x.toFixed(k.startsWith('stature') ? 2 : 1));
for (const sex of ['m', 'f']) {
  const o = old(sex), r = await rocket(sex);
  console.log(`\n**${sex === 'm' ? 'Men' : 'Women'}** (mean of ${pick(sex).length} old, adults of average build, against the set's adults in trousers)\n`);
  console.log('| measure | ours (old) | realistic | old / realistic | old clothes over skin |');
  console.log('|---|---|---|---|---|');
  for (const k of Object.keys(o.row)) console.log(`| ${k} | ${fmt(k, o.row[k])} | ${fmt(k, r[k])} | ${(o.row[k] / r[k]).toFixed(2)} | ${k in o.ease ? '+' + o.ease[k].toFixed(1) + ' cm' : ''} |`);
}
