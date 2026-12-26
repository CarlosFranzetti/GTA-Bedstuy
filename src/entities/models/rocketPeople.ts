/**
 * ROCKET: a second character path, Microsoft Rocketbox avatars (MIT, see docs/CREDITS.md) baked by scripts/rocketbox-bake.mjs onto our
 * 13 bones, so the same clips, Pedestrian behaviour and knock-down drive them. Off by default: the host imports this module dynamically
 * behind `?rocket=1` on hosted and native builds (medium and high), so the single file and phones never carry it.
 * Each person is two draw calls (body and head materials) per level against one for our own people.
 */
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { Rng } from '@/core/Rng';
import { PED_SPECS } from '@/textures/painters/ped';
import { Rng as RngClass } from '@/core/Rng';
import { pickPedVariant } from './pedBody';
import { FAR_DIST, MID_DIST, PedLod } from './pedBodyHi';
import type { PedModel } from './pedBody';
import type { HumanModel } from './humanModel';

interface Entry { name: string; file: string; bytes: number; height: number; tris: { close: number; mid: number; far: number } }
interface Loaded { entry: Entry; scene: THREE.Group; female: boolean }
const LOADED: Loaded[] = [];
export const rocketCount = (): number => LOADED.length;

/** Fetches the baked people under `base` (default: the site's /rocket/). Safe to call twice. */
export async function loadRocket(base = `${import.meta.env.BASE_URL ?? '/'}rocket/`): Promise<number> {
  if (LOADED.length) return LOADED.length;
  const index = (await (await fetch(`${base}index.json`)).json()) as Entry[];
  const loader = new GLTFLoader();
  for (const entry of index) {
    const gltf = await loader.loadAsync(base + entry.file);
    gltf.scene.traverse((o) => {
      const m = o as THREE.SkinnedMesh;
      if (!m.isSkinnedMesh) return;
      const mat = m.material as THREE.MeshStandardMaterial;
      mat.roughness = 0.86; mat.metalness = 0; mat.envMapIntensity = 0.35;
      if (mat.map) { mat.map.colorSpace = THREE.SRGBColorSpace; mat.map.anisotropy = 4; }
    });
    LOADED.push({ entry, scene: gltf.scene, female: /^female/i.test(entry.name) });
  }
  return LOADED.length;
}

const BONES = ['rig', 'hips', 'torso', 'head', 'armL', 'elbowL', 'armR', 'elbowR', 'legL', 'kneeL', 'legR', 'kneeR', 'ankleL', 'ankleR'];
const PARENT = [-1, 0, 0, 0, 2, 4, 2, 6, 0, 8, 0, 10, 9, 11];

/** One Rocketbox person as a PedModel. `which` picks the body; `rng` gives the 3 percent height jitter our own people have. */
export function buildRocketPerson(which: number, rng?: Rng): PedModel | null {
  if (!LOADED.length) return null;
  const L = LOADED[((which % LOADED.length) + LOADED.length) % LOADED.length];
  const group = new THREE.Group(); group.name = 'human';
  group.userData.rocket = L.entry.name; group.userData.splay = 0.04;
  // fresh bones at the baked joints (rest rotations are identity, as on our own rig)
  const src = BONES.map((n) => L.scene.getObjectByName(n) as THREE.Object3D);
  const bones = BONES.map((n, i) => { const b = new THREE.Bone(); b.name = i === 5 || i === 7 ? 'elbow' : i === 9 || i === 11 ? 'knee' : n; b.position.copy(src[i].position); return b; });
  bones.forEach((b, i) => { if (PARENT[i] >= 0) bones[PARENT[i]].add(b); });
  group.add(bones[0]); group.updateMatrixWorld(true);
  const skeleton = new THREE.Skeleton(bones);
  const lod = new PedLod(); lod.name = 'pedLod';
  for (const [name, dist] of [['close', 0], ['mid', MID_DIST], ['far', FAR_DIST]] as Array<[string, number]>) {
    const level = new THREE.Group(); level.name = dist === 0 ? 'body' : `body-${name}`;
    const node = L.scene.getObjectByName(name);
    node?.traverse((o) => {
      const s = o as THREE.SkinnedMesh;
      if (!s.isSkinnedMesh) return;
      const m = new THREE.SkinnedMesh(s.geometry, s.material);
      m.frustumCulled = false; m.castShadow = true; m.bind(skeleton, new THREE.Matrix4());
      level.add(m);
    });
    lod.addLevel(level, dist);
  }
  group.add(lod);
  if (rng) group.scale.setScalar(rng.range(0.97, 1.03));
  const sex = L.female ? 'f' : 'm';
  const variant = Math.max(0, PED_SPECS.findIndex((s) => s.role === 'civilian' && s.sex === sex && (s.age ?? 'adult') === 'adult'));
  return {
    group, rig: bones[0], hips: bones[1], torso: bones[2], head: bones[3], arms: [bones[4], bones[6]], elbows: [bones[5], bones[7]],
    legs: [bones[8], bones[10]], knees: [bones[9], bones[11]], ankles: [bones[12], bones[13]],
    spec: PED_SPECS[variant], variant, triangles: L.entry.tris.close,
  };
}

/** The share of adult pedestrians that get a Rocketbox body when the path is on. */
export const ROCKET_SHARE = 0.5;

/**
 * The hook for `Pedestrian.rocket`: draws the crowd's own pick first, so children, teens and elders keep our bodies and the mix of
 * sexes holds, then gives about half of the adults a Rocketbox body of the same sex. Returns null for "use our own".
 */
export function rocketPick(rng: Rng, id: string): PedModel | null {
  if (!LOADED.length) return null;
  const h = RngClass.hash(`${id}:rocket`) >>> 0;
  if ((h % 1000) / 1000 >= ROCKET_SHARE) return null;
  const spec = PED_SPECS[pickPedVariant(rng)];
  if (spec.role !== 'civilian' || (spec.age ?? 'adult') !== 'adult') return null;
  const pool = LOADED.map((l, i) => [l, i] as const).filter(([l]) => l.female === (spec.sex === 'f'));
  if (!pool.length) return null;
  const m = buildRocketPerson(pool[(h >>> 10) % pool.length][1], rng);
  if (m) { m.spec = spec; m.group.userData.pedVariant = spec.id; }
  return m;
}

/** Loads the people and switches the path on for pedestrians made from now on. The host calls this behind `?rocket=1`. */
export async function enableRocket(ped: { rocket: ((rng: Rng, id: string) => HumanModel | null) | null }, base?: string): Promise<number> {
  const n = await loadRocket(base);
  ped.rocket = n ? rocketPick : null;
  return n;
}
