/**
 * ROCKET: a second character path, Microsoft Rocketbox avatars (MIT, see docs/CREDITS.md) baked by scripts/rocketbox-bake.mjs onto our
 * 13 bones, so the same clips, Pedestrian behaviour and knock-down drive them. Off by default: the host imports this module dynamically
 * behind `?rocket=1` on hosted and native builds (medium and high), so the single file and phones never carry it.
 * Each person is two draw calls (body and head materials) per level against one for our own people.
 *
 * RP-MOVE: each body is prepared ONCE at load (softer shoulder weights, relaxed hands, torso widths for the arm clearance, shoe sizes);
 * a person is then fresh bones and six meshes over shared geometry, materials and textures. Nothing per person to free but the skeleton's
 * bone texture, which `Pedestrian.dispose` already frees.
 */
import * as THREE from 'three';
import { loadOutfit } from './cameoOutfit';
import { clothFor, wearCloth } from './rocketHasidicDress';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { Rng } from '@/core/Rng';
import { PED_SPECS, type PedSpec } from '@/textures/painters/ped';
import { Rng as RngClass } from '@/core/Rng';
import { measureFeet } from '@/entities/anim/footShape';
import { pickPedVariant } from './pedBody';
import { FAR_DIST, MID_DIST, PedLod } from './pedBodyHi';
import { BakedHandShapes, CURL, RocketHands, RocketHandShapes, curlHand, findHand, withShapes, type BakedHands, type HandFit, type HandFrame, type HandHolds, type HandShapes } from './rocketHands';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import type { PedModel } from './pedBody';
import type { HumanModel } from './humanModel';

export interface RocketEntry {
  name: string; file: string; bytes: number; height: number; tris: { close: number; mid: number; far: number };
  /** version 2 index fields (docs/swarm/tasks/RP-CAST.md); absent on the first seven */
  sex?: 'm' | 'f'; age?: 'child' | 'young' | 'adult' | 'elder'; tone?: string;
  /** mean linear colour of the skin in the picture */
  skin?: number[];
  tags?: string[];
  /** where things sit in its left and right hand, searched once and kept (HandFit in rocketHands.ts) */
  hold?: Array<HandFit | null>;
}
/** what each file's hands were given, stored or searched: for the test that writes the rows */
export const handFits = new Map<string, Array<HandFit | null>>();
/** a body made for one real cameo (MCBIBBIMS): built by name only, never dealt to the crowd */
export const isCameo = (e: { tags?: string[] }): boolean => !!e.tags?.includes('cameo');
/** a cameo, or clothes painted for one of CROWD's people (CROWD2): fetched and worn by name only */
export const byNameOnly = (e: { tags?: string[] }): boolean => isCameo(e) || !!e.tags?.includes('dressed');
/** HASIDIC: a body baked with the neighbours' own dress (scripts/rocketbox-hasidic.mjs): only for them, never recoloured, never dealt to anyone else */
export const isDressed = (e: { tags?: string[] }): boolean => !!e.tags?.includes('hasidic');
/** not part of the general crowd */
export const isApart = (e: { tags?: string[] }): boolean => byNameOnly(e) || isDressed(e);
const LEVELS = [['close', 0], ['mid', MID_DIST], ['far', FAR_DIST]] as const;
/** the bones every person needs, by the names our code uses (the glb calls all elbows and knees by side) */
const NEED = ['rig', 'hips', 'torso', 'head', 'armL', 'elbowL', 'armR', 'elbowR', 'legL', 'kneeL', 'legR', 'kneeR', 'ankleL', 'ankleR'] as const;
const OUR_NAME: Record<string, string> = { elbowL: 'elbow', elbowR: 'elbow', kneeL: 'knee', kneeR: 'knee' };

interface Part { geometry: THREE.BufferGeometry; material: THREE.Material; hands: HandShapes | null }
export interface RocketTemplate {
  entry: RocketEntry;
  female: boolean;
  /** skeleton in the glb's joint order: name, parent index (-1 the rig), rest transform (extra bones a later bake adds come along) */
  bones: Array<{ name: string; parent: number; position: THREE.Vector3; quaternion: THREE.Quaternion }>;
  levels: Part[][];
  halfWidth: (height: number) => number;
  feet: ReturnType<typeof measureFeet>;
  holdL: THREE.Vector3;
  holdR: THREE.Vector3;
  /** HANDS2: where things sit in each shape of each hand (null for a file without baked hands) */
  holds?: HandHolds | null;
  handScale: number;
}

const LOADED: RocketTemplate[] = [];
export const rocketCount = (): number => LOADED.length;
export const rocketTemplate = (i: number): RocketTemplate | undefined => LOADED[i];
let built = 0;
/** what exists: bodies loaded, people built from them, closed-hand geometries made so far */
export const rocketStats = (): { bodies: number; built: number; handGeometries: number } =>
  ({ bodies: LOADED.length, built, handGeometries: LOADED.reduce((s, t) => s + t.levels.reduce((a, l) => a + l.reduce((b, p) => b + (p.hands?.size ?? 0), 0), 0), 0) });
/** RP-LITE (rocketStock.ts): takes a body off the list, so nobody new wears it; people already wearing it keep it. The caller frees it. */
export function unlistRocket(name: string): RocketTemplate | null { const i = LOADED.findIndex((t) => t.entry.name === name); return i < 0 ? null : LOADED.splice(i, 1)[0]; }
/** RP-LITE: the live list, in the order `rocketPick` counts it (the looks' chooser reads it by index). */
export const rocketTemplates = (): readonly RocketTemplate[] => LOADED;
/** tests: forget everything loaded */
export function resetRocket(): void { LOADED.length = 0; built = 0; warm = null; for (const k of Object.keys(turn)) delete turn[k]; }

/**
 * The seats' hooks. RP-LOOKS: `dress` runs on every new person after the bones and meshes exist and before anything measures or animates
 * them (swap a mesh's material for a tinted one, scale bones for a build, add a hat); `choose` picks the body. Both may stay unset.
 */
export const rocketHooks: {
  choose?: (spec: PedSpec, pool: readonly number[], id: string) => number;
  dress?: (model: PedModel, spec: PedSpec, template: RocketTemplate, id: string) => void;
} = {};

/** The share of coverable adult pedestrians that get a Rocketbox body when the path is on (children, teens and elders keep ours). */
export const rocketOptions: {
  share: number;
  /** the look material of a plain one, so its shader is compiled behind the loading card */
  warmLook?: (m: THREE.Material) => THREE.Material;
  /** RP-FINAL (rocketStock.ts): told of every realistic person built by name, so their body is not freed while they stand */
  worn?: (group: THREE.Object3D) => void;
  /** a named person's body is not held: fetch it and keep it */
  want?: (name: string) => void;
  /** and one it has finished with (by-name bodies only) */
  unwant?: (name: string) => void;
  /** HASIDIC: a neighbour in their own dress was dealt: fetch another of those bodies if more may be held */
  wantDressed?: (female: boolean) => void;
  /** bodies kept for one person (the player, Pedro): never dealt to a stranger */
  reserved?: ReadonlySet<string>;
} = { share: 1 };

// ------------------------------------------------------------------ preparing a body, once

/** Softens the weights round each shoulder, so a raised arm bends the flesh over a wider band instead of creasing at one ring. */
export function smoothShoulders(parts: THREE.BufferGeometry[], shoulders: THREE.Vector3[], radius = 0.16, rounds = 6): void {
  const ids = new Map<string, number>(), at: THREE.Vector3[] = [], weight: Array<Map<number, number>> = [], near: Array<Set<number>> = [], refs: Array<[THREE.BufferGeometry, number, number]> = [];
  const P = new THREE.Vector3();
  for (const g of parts) {
    const pos = g.getAttribute('position'), si = g.getAttribute('skinIndex'), sw = g.getAttribute('skinWeight'), index = g.getIndex()!;
    const mine = new Int32Array(pos.count);
    for (let i = 0; i < pos.count; i++) {
      P.fromBufferAttribute(pos, i);
      const key = `${Math.round(P.x * 2000)},${Math.round(P.y * 2000)},${Math.round(P.z * 2000)}`;
      let v = ids.get(key);
      if (v === undefined) {
        v = at.length; ids.set(key, v); at.push(P.clone()); near.push(new Set());
        const w = new Map<number, number>();
        for (let k = 0; k < 4; k++) { const x = sw.getComponent(i, k); if (x > 0) w.set(si.getComponent(i, k), (w.get(si.getComponent(i, k)) ?? 0) + x); }
        weight.push(w);
      }
      mine[i] = v; refs.push([g, i, v]);
    }
    for (let t = 0; t < index.count; t += 3) for (let e = 0; e < 3; e++) { const a = mine[index.getX(t + e)], b = mine[index.getX(t + ((e + 1) % 3))]; if (a !== b) { near[a].add(b); near[b].add(a); } }
  }
  const amount = at.map((p) => { const d = Math.min(...shoulders.map((s) => p.distanceTo(s))); return d >= radius ? 0 : Math.min(1, (1 - d / radius) * 2) * 0.6; });
  let now = weight;
  for (let r = 0; r < rounds; r++) {
    now = now.map((w, v) => {
      const a = amount[v];
      if (a === 0 || near[v].size === 0) return w;
      const out = new Map<number, number>();
      for (const [j, x] of w) out.set(j, x * (1 - a));
      for (const n of near[v]) for (const [j, x] of now[n]) out.set(j, (out.get(j) ?? 0) + (x * a) / near[v].size);
      return out;
    });
  }
  for (const [g, i, v] of refs) {
    if (amount[v] === 0) continue;
    const top = [...now[v]].sort((a, b) => b[1] - a[1]).slice(0, 4), sum = top.reduce((s, e) => s + e[1], 0) || 1;
    const si = g.getAttribute('skinIndex') as THREE.BufferAttribute, sw = g.getAttribute('skinWeight') as THREE.BufferAttribute;
    for (let k = 0; k < 4; k++) { si.setComponent(i, k, top[k]?.[0] ?? 0); sw.setComponent(i, k, (top[k]?.[1] ?? 0) / sum); }
  }
}

/** Half the trunk's width by height (2 cm bands), arms left out: what the arm clearance of bodyLayers asks for. */
function trunkWidths(g: THREE.BufferGeometry, arms: ReadonlySet<number>): (height: number) => number {
  const pos = g.getAttribute('position'), si = g.getAttribute('skinIndex'), sw = g.getAttribute('skinWeight');
  const bands: number[] = new Array(120).fill(0);
  for (let i = 0; i < pos.count; i++) {
    let w = 0; for (let k = 0; k < 4; k++) if (arms.has(si.getComponent(i, k))) w += sw.getComponent(i, k);
    if (w > 0.25) continue;
    const b = Math.floor(pos.getY(i) / 0.02);
    if (b >= 0 && b < bands.length) bands[b] = Math.max(bands[b], Math.abs(pos.getX(i)));
  }
  return (height) => { const b = Math.min(bands.length - 1, Math.max(0, Math.floor(height / 0.02))); return Math.max(bands[b], bands[b - 1] ?? 0, bands[b + 1] ?? 0) || 0.15; };
}

/** how far the resting hand is closed toward the grip: the baked one stands with its fingers stiffly spread */
const REST_CURL = 0.3;
function relaxHands(g: THREE.BufferGeometry, b: BakedHands): void {
  for (const [name, at] of [['position', 0], ['normal', 1]] as const) {
    const a = g.getAttribute(name), to = b.grip[at];
    for (let i = 0; i < b.ids.length; i++) for (let c = 0; c < 3; c++) a.setComponent(b.ids[i], c, a.getComponent(b.ids[i], c) * (1 - REST_CURL) + to[i * 3 + c] * REST_CURL);
    a.needsUpdate = true;
  }
}

/**
 * Several of the photographed people have hands far paler than their faces (the worst: three and a half times as bright), and the recolour keeps
 * the difference. The hands' corner of the picture is darkened toward the person's mean skin, which is what the recolour measures from.
 * Deep-toned people only (on others it mottles the skin). Browser only; measured on the hands' own pixels, so a new bake that is right is left alone.
 */
function matchHands(g: THREE.BufferGeometry, map: THREE.Texture | null, b: BakedHands, entry: RocketEntry): void {
  const img = map?.image as (CanvasImageSource & { width: number; height: number; close?: () => void }) | undefined;
  if (entry.tone !== 'deep' || !entry.skin || !map || !img?.width || typeof document === 'undefined') return;
  const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
  const x = c.getContext('2d', { willReadFrequently: true });
  if (!x) return;
  x.drawImage(img, 0, 0);
  const uv = g.getAttribute('uv'), at = (i: number): [number, number] => [uv.getX(i) * c.width, uv.getY(i) * c.height];
  const lin = (v: number): number => Math.pow(v / 255, 2.2), sum = [0, 0, 0];
  let n = 0;
  for (let i = 0; i < b.ids.length; i += 3) {
    const [u, v] = at(b.ids[i]), d = x.getImageData(Math.min(c.width - 1, u | 0), Math.min(c.height - 1, v | 0), 1, 1).data;
    for (let k = 0; k < 3; k++) sum[k] += lin(d[k]);
    n++;
  }
  // past the mean, because a face photographs darker than the mean of all the skin; palms may stay a little lighter
  const gain = entry.skin.map((ref, k) => Math.min(1, ref / Math.max(1e-4, sum[k] / Math.max(1, n))));
  if ((gain[0] + gain[1] + gain[2]) / 3 > 0.85) { c.width = c.height = 0; return; }
  const hand = new Set<number>(Array.from(b.ids)), ix = g.getIndex()!, path = new Path2D();
  for (let t = 0; t < ix.count; t += 3) {
    const tri = [ix.getX(t), ix.getX(t + 1), ix.getX(t + 2)];
    if (!tri.every((i) => hand.has(i))) continue;
    path.moveTo(...at(tri[0])); path.lineTo(...at(tri[1])); path.lineTo(...at(tri[2])); path.closePath();
  }
  x.globalCompositeOperation = 'multiply';
  x.fillStyle = x.strokeStyle = `rgb(${gain.map((v) => Math.round(255 * Math.pow(v, 1 / 2.2))).join(',')})`;
  x.lineWidth = 2;
  x.fill(path, 'nonzero'); x.stroke(path);      // the stroke covers the picture's seam round the island
  img.close?.();
  map.image = c;
  map.needsUpdate = true;
}

/**
 * The files keep skin weights in whole 255ths, which after rounding add up to as little as 0.996. A skinned vertex short of 1 is pulled that
 * share of the way to the WORLD origin: 40 cm at 100 m from it, so black spikes grew out of people. Floats that sum to 1 do not.
 */
function exactWeights(g: THREE.BufferGeometry): void {
  const sw = g.getAttribute('skinWeight'), out = new Float32Array(sw.count * 4);
  for (let i = 0; i < sw.count; i++) {
    const w = [sw.getX(i), sw.getY(i), sw.getZ(i), sw.getW(i)], sum = w[0] + w[1] + w[2] + w[3];
    for (let k = 0; k < 4; k++) out[i * 4 + k] = sum > 0 ? w[k] / sum : k ? 0 : 1;
  }
  g.setAttribute('skinWeight', new THREE.BufferAttribute(out, 4));
}

/** Adds one baked person (a parsed glb) to the set. Returns false, and adds nothing, when the file lacks a bone or a level. */
export function adoptRocket(entry: RocketEntry, scene: THREE.Object3D, baked: BakedHands | null = null): boolean {
  const byLevel = LEVELS.map(([name]) => {
    const meshes: THREE.SkinnedMesh[] = [];
    scene.getObjectByName(name)?.traverse((o) => { if ((o as THREE.SkinnedMesh).isSkinnedMesh) meshes.push(o as THREE.SkinnedMesh); });
    return meshes;
  });
  const skeleton = byLevel[0][0]?.skeleton;
  if (!skeleton || byLevel.some((l) => !l.length)) return false;
  scene.updateMatrixWorld(true);
  const joints = skeleton.bones, names = joints.map((b) => b.name);
  if (NEED.some((n) => !names.includes(n))) return false;
  const order = joints.map((b) => ({ name: OUR_NAME[b.name] ?? b.name, parent: joints.indexOf(b.parent as THREE.Bone), position: b.position.clone(), quaternion: b.quaternion.clone() }));
  const world = (n: string): THREE.Vector3 => new THREE.Vector3().setFromMatrixPosition(joints[names.indexOf(n)].matrixWorld);
  /** a bone and everything hung on it (a later bake may keep finger bones under the elbows) */
  const chain = (n: string): Set<number> => { const root = joints[names.indexOf(n)], s = new Set<number>(); joints.forEach((b, i) => { for (let o: THREE.Object3D | null = b; o; o = o.parent) if (o === root) { s.add(i); break; } }); return s; };
  const arms = new Set([...chain('armL'), ...chain('armR')]), shoulders = [world('armL'), world('armR')];
  for (const meshes of byLevel) for (const m of meshes) exactWeights(m.geometry);
  for (const meshes of byLevel.slice(0, 2)) smoothShoulders(meshes.map((m) => m.geometry), shoulders);
  const halfWidth = trunkWidths(byLevel[0][0].geometry, arms);
  let holds: HandFrame[] = [], table: HandHolds | null = null;
  const levels: Part[][] = byLevel.map((meshes, level) => meshes.map((m) => {
    const g = m.geometry, mat = m.material as THREE.MeshStandardMaterial;
    // the look shader reads `aPiece` (worn pieces); a body that waits for its build must say "none", or it is painted as a hat
    if (!g.getAttribute('aPiece')) g.setAttribute('aPiece', new THREE.BufferAttribute(new Uint8Array(g.getAttribute('position').count * 4), 4, true));
    const cloth = isCameo(entry) || isDressed(entry);      // black wool and cotton, not CROWD2's satin and sequins
    mat.roughness = cloth ? 0.98 : 0.86; mat.metalness = 0; mat.envMapIntensity = cloth ? 0.24 : 0.35;      // MCBIBBIMS: matte cotton
    if (cloth) mat.userData.keepRough = 0.97;
    if (mat.map) { mat.map.colorSpace = THREE.SRGBColorSpace; mat.map.anisotropy = 4; }
    let hands: HandShapes | null = null;
    if (baked) {
      // a version 2 file: the resting hand is already curled, and the closed ones are kept beside the close level
      if (level === 0) {
        const found = [findHand(g, chain('elbowL'), entry.height, 0), findHand(g, chain('elbowR'), entry.height, 1)];
        // HANDS2: the pinch, the cup and the hold points, from the hand as baked (before it is relaxed)
        const made = withShapes(g, baked, found, [world('elbowL'), world('elbowR')], entry.hold);
        handFits.set(entry.file, made.fit); table = made.holds;
        relaxHands(g, made.baked);
        matchHands(g, mat.map, made.baked, entry);
        hands = new BakedHandShapes(g, made.baked);
        holds = found.filter(Boolean) as HandFrame[];
      }
    } else if (level < 2) {
      const found = [findHand(g, chain('elbowL'), entry.height, 0), findHand(g, chain('elbowR'), entry.height, 1)];
      if (found[0] || found[1]) {
        for (const h of found) if (h) curlHand(g.getAttribute('position') as THREE.BufferAttribute, (g.getAttribute('normal') ?? null) as THREE.BufferAttribute | null, h, CURL.relaxed);
        hands = new RocketHandShapes(g, found);
        if (level === 0 && found[0] && found[1]) holds = found as HandFrame[];
      }
    }
    g.computeBoundingSphere();
    return { geometry: g, material: mat, hands };
  }));
  // where a handle sits, in the forearm bone's space: just past the knuckles, against the palm
  const hold = (i: 0 | 1): THREE.Vector3 => {
    const measured = (table as HandHolds | null)?.grip[i];
    if (measured) return measured.at.clone();
    const h = holds[i], elbow = world(i ? 'elbowR' : 'elbowL');
    return h ? h.wrist.clone().addScaledVector(h.u, h.length * 0.48).addScaledVector(h.n, h.t0 + 0.03).sub(elbow) : new THREE.Vector3(0, -0.3, -0.01);
  };
  const t: RocketTemplate = { entry, female: entry.sex ? entry.sex === 'f' : /female/i.test(entry.name), bones: order, levels, halfWidth, feet: null, holdL: hold(0), holdR: hold(1), holds: table, handScale: holds[0] ? holds[0].length / 0.19 : 1 };
  LOADED.push(t);
  // the shoe is read from the skin once here and handed to every person of this body (measureFeet walks the whole mesh)
  const sample = buildRocketPerson(LOADED.length - 1);
  if (sample) { delete sample.group.userData.feet; t.feet = measureFeet(sample.group, sample.ankles); sample.group.traverse((o) => (o as THREE.SkinnedMesh).skeleton?.dispose()); built--; }
  return true;
}

/** Fetches all the baked people under `base` at once, for the sheet pages in scripts/dev (the game holds a few at a time: rocketStock.ts). */
export async function loadRocket(base = `${import.meta.env.BASE_URL ?? '/'}rocket/`): Promise<number> {
  if (LOADED.length) return LOADED.length;
  const index = (await (await fetch(`${base}index.json`)).json()) as RocketEntry[];
  const loader = new GLTFLoader();
  loader.setMeshoptDecoder(MeshoptDecoder);
  const files = await Promise.all(index.map((e) => loader.loadAsync(base + e.file).catch((err) => { console.warn('rocket person failed', e.name, err); return null; })));
  // prepared one per task, in index order, so the loading card keeps painting and the order never depends on the network
  for (let i = 0; i < index.length; i++) {
    const gltf = files[i];
    if (!gltf) continue;
    await loadOutfit(index[i] as never, base);      // MCBIBBIMS5: a cameo's second outfit
    adoptRocket(index[i], gltf.scene, await readBakedHands(gltf));
    await new Promise((r) => setTimeout(r, 0));
  }
  return LOADED.length;
}

/** The closed hands of a version 2 file, or null. (RP-CAST's `rocketFormat.readHands` reads the same block.) */
export async function readBakedHands(gltf: { parser: { json: unknown; getDependency(type: string, i: number): Promise<unknown> } }): Promise<BakedHands | null> {
  const meshes = (gltf.parser.json as { meshes?: Array<{ name: string; extras?: { hands?: { ids: number; n: number; fist: number[]; grip: number[]; gun?: number[] } } }> }).meshes;
  const h = meshes?.find((m) => m.name === 'close')?.extras?.hands;
  if (!h) return null;
  const get = async (i: number): Promise<THREE.BufferAttribute> => (await gltf.parser.getDependency('accessor', i)) as THREE.BufferAttribute;
  const pair = async (p: number[]): Promise<[Float32Array, Float32Array]> => [(await get(p[0])).array as Float32Array, (await get(p[1])).array as Float32Array];
  return { ids: (await get(h.ids)).array as Uint16Array, n: h.n, fist: await pair(h.fist), grip: await pair(h.grip), gun: h.gun ? await pair(h.gun) : undefined };
}

// ------------------------------------------------------------------ one person

/** One Rocketbox person as a PedModel. `which` picks the body; `rng` gives the 3 percent height jitter our own people have. */
export function buildRocketPerson(which: number, rng?: Rng): PedModel | null {
  if (!LOADED.length) return null;
  const L = LOADED[((which % LOADED.length) + LOADED.length) % LOADED.length];
  const group = new THREE.Group(); group.name = 'human';
  const bones = L.bones.map((s) => { const b = new THREE.Bone(); b.name = s.name; b.position.copy(s.position); b.quaternion.copy(s.quaternion); return b; });
  bones.forEach((b, i) => { const p = L.bones[i].parent; if (p >= 0) bones[p].add(b); });
  const bone = (n: (typeof NEED)[number]): THREE.Bone => {
    const side = n.endsWith('R') ? 'R' : 'L';
    if (n.startsWith('elbow')) return bone(`arm${side}`).children.find((c) => c.name === 'elbow') as THREE.Bone;
    if (n.startsWith('knee')) return bone(`leg${side}`).children.find((c) => c.name === 'knee') as THREE.Bone;
    return bones[L.bones.findIndex((s) => s.name === n)];
  };
  bones.forEach((b, i) => { if (L.bones[i].parent < 0) group.add(b); });
  group.updateMatrixWorld(true);
  const skeleton = new THREE.Skeleton(bones);
  const lod = new PedLod(); lod.name = 'pedLod';
  const handy: Array<{ mesh: THREE.Mesh; shapes: HandShapes }> = [];
  LEVELS.forEach(([name, dist], level) => {
    const g = new THREE.Group(); g.name = level === 0 ? 'body' : `body-${name}`;
    for (const part of L.levels[level]) {
      const m = new THREE.SkinnedMesh(part.geometry, part.material);
      // the far level's shadow is a few pixels: not worth a draw
      m.frustumCulled = false; m.castShadow = level < 2; m.bind(skeleton, new THREE.Matrix4());
      if (part.hands) handy.push({ mesh: m, shapes: part.hands });
      g.add(m);
    }
    lod.addLevel(g, dist);
  });
  group.add(lod);
  if (rng) group.scale.setScalar(rng.range(0.97, 1.03));
  group.userData.rocket = L.entry.name;
  group.userData.splay = 0.02;
  // the bake leaves the arms a little out from straight down (the elbow joint says how far): the pose layers take it back
  const elbow = group.getObjectByName('armL')?.children.find((c) => c.name === 'elbow');
  if (elbow) group.userData.armRest = Math.atan2(Math.abs(elbow.position.x), Math.abs(elbow.position.y)) + 0.05;
  // judged on pictures (26 Dec): a jacket's width must not hold the arms out, the idle lean and glances read large on these bodies, feet a hip apart
  group.userData.splayMax = 0.07; group.userData.calm = 0.55; group.userData.stance = 0.033;
  group.userData.hands = new RocketHands(handy, L.holdL, L.holdR, L.handScale, L.holds ?? null);
  group.userData.halfWidth = (y: number): number => L.halfWidth(y / group.scale.y) * group.scale.x;
  if (L.feet) group.userData.feet = L.feet;
  const sex = L.female ? 'f' : 'm';
  const variant = Math.max(0, PED_SPECS.findIndex((s) => s.role === 'civilian' && s.sex === sex && (s.age ?? 'adult') === 'adult'));
  const legs = [bone('legL'), bone('legR')] as [THREE.Bone, THREE.Bone];
  built++;
  return {
    group, rig: bone('rig'), hips: bone('hips'), torso: bone('torso'), head: bone('head'), arms: [bone('armL'), bone('armR')], elbows: [bone('elbowL'), bone('elbowR')],
    legs, knees: [bone('kneeL'), bone('kneeR')], ankles: [bone('ankleL'), bone('ankleR')],
    spec: bare(PED_SPECS[variant]), variant, triangles: L.entry.tris.close,
  };
}

/** The cast's person without their bag or cane: the Rocketbox body carries none, so no arm may be held as if it did. */
const bare = (s: PedSpec): PedSpec => ({ ...s, gear: 'none' });

/** bodies go round in turn per sex and age band, so two newcomers in a row are never the same one */
const turn: Record<string, number> = {};

/**
 * The hook for `Pedestrian.rocket`: draws the crowd's own pick first, so children, teens and elders keep our bodies and the mix of
 * sexes holds, then gives `rocketOptions.share` of the adults a Rocketbox body of the same sex. Returns null for "use our own", and the
 * spec's id for "use our own, as exactly this one": the Hasidic neighbours are never dealt somebody else's clothes (HASIDIC).
 */
export function rocketPick(rng: Rng, id: string): PedModel | string | null {
  if (!LOADED.length) return null;
  const h = RngClass.hash(`${id}:rocket`) >>> 0;
  if ((h % 1000) / 1000 >= rocketOptions.share) return null;
  const spec = PED_SPECS[pickPedVariant(rng)];
  if (spec.group === 'hj' && spec.role === 'civilian') return dressedPerson(spec, rng, id);
  // children onto child bodies, elders onto elder bodies, grown-ups onto grown ones; teenagers keep our own (the set has none)
  const age = spec.age ?? 'adult';
  if (spec.role !== 'civilian' || age === 'teen') return null;
  // the rule that never bends: a child's body for a child and nobody else. Elders and grown-ups are told apart by the looks' `choose`
  // (which may give an old man a grown body it greys and lines); without it, here.
  const female = spec.sex === 'f', kid = age === 'kid';
  const pool = LOADED.map((_, i) => i).filter((i) => LOADED[i].female === female && !isApart(LOADED[i].entry) && (LOADED[i].entry.age === 'child') === kid && !rocketOptions.reserved?.has(LOADED[i].entry.name) && (rocketHooks.choose || kid || (LOADED[i].entry.age === 'elder') === (age === 'old')));
  if (!pool.length) return null;
  const which = rocketHooks.choose ? rocketHooks.choose(spec, pool, id) : pool[(turn[`${female ? 'f' : 'm'}${age}`] = (turn[`${female ? 'f' : 'm'}${age}`] ?? -1) + 1) % pool.length];
  const m = buildRocketPerson(which, rng);
  if (!m) return null;
  m.spec = bare(spec); m.group.userData.pedVariant = spec.id;
  rocketHooks.dress?.(m, spec, LOADED[which], id);
  return m;
}

/**
 * A Hasidic man or woman in a body and dress baked for them, in turn; each woman in her own cloth. Children and teenagers, and grown-ups
 * before a body has arrived, keep our own dress.
 */
function dressedPerson(spec: PedSpec, rng: Rng, id: string): PedModel | string {
  if ((spec.age ?? 'adult') === 'kid' || spec.age === 'teen') return spec.id;
  const female = spec.sex === 'f';
  rocketOptions.wantDressed?.(female);
  const pool = LOADED.map((_, i) => i).filter((i) => isDressed(LOADED[i].entry) && LOADED[i].female === female);
  if (!pool.length) return spec.id;
  const key = female ? 'hjf' : 'hj', m = buildRocketPerson(pool[(turn[key] = (turn[key] ?? -1) + 1) % pool.length], rng);
  if (!m) return spec.id;
  // no dress hook: nothing of this person's clothes, hat or beard is anybody's to change
  m.spec = bare(spec); m.group.userData.pedVariant = spec.id;
  if (female) wearCloth(m.group, clothFor(id));
  return m;
}

// ------------------------------------------------------------------ ready before first use

let warm: THREE.Group | null = null;
/**
 * One hidden mesh per material, to be added to the scene BEFORE the loading card's warm-up: `compileAsync`, the texture upload loop and
 * `drawOneOfEach` all walk invisible objects, so no shader or texture is left for the frame a person first appears on. Never drawn after.
 */
export function rocketWarmGroup(most = LOADED.length): THREE.Group {
  if (warm) return warm;
  warm = new THREE.Group(); warm.name = 'rocket-warm'; warm.visible = false;
  for (let i = 0; i < Math.min(most, LOADED.length); i++) {
    const m = buildRocketPerson(i);
    if (!m) continue;
    built--;
    const lod = m.group.getObjectByName('pedLod') as THREE.LOD;
    lod.autoUpdate = false;
    lod.levels.slice(1).forEach((l) => l.object.removeFromParent());
    // one program serves every look: compiling it once here keeps it off the first person's frame
    if (rocketOptions.warmLook && !warm.children.length) lod.levels[0].object.traverse((o) => { const s = o as THREE.SkinnedMesh; if (s.isSkinnedMesh) s.material = rocketOptions.warmLook!(s.material as THREE.Material); });
    warm.add(m.group);
  }
  return warm;
}
