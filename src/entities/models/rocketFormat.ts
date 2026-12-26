/**
 * RP-CAST: reading version 2 of the baked real people (scripts/rocketbox-bake.mjs; the format is in docs/swarm/tasks/RP-CAST.md):
 * the index row, the garment mask's regions, the closed hands kept beside the close level, and the skin tone curve.
 * Every reader copes with an old file: missing parts come back as null.
 */
import * as THREE from 'three';
import type { GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';

/** what one pixel of the mask means; the stored value is region x 36 */
export const REGION = { keep: 0, skin: 1, hair: 2, top: 3, layer: 4, bottom: 5, shoes: 6, hat: 7 } as const;
export type Region = keyof typeof REGION;
export const MASK_STEP = 36;

export interface RocketEntry {
  name: string; file: string; bytes: number; height: number; tris: { close: number; mid: number; far: number };
  v?: number; mask?: string; sex?: 'm' | 'f'; age?: 'child' | 'young' | 'adult' | 'elder'; build?: 'slim' | 'average' | 'athletic' | 'stocky' | 'heavy';
  tone?: 'deep' | 'brown' | 'tan' | 'light'; tags?: string[];
  /** mean skin colour of the face, linear */
  skin?: [number, number, number];
  /** mean colour of each region the person has, linear */
  mean?: Partial<Record<Region, [number, number, number]>>;
}

export type RocketHandPose = 'fist' | 'grip' | 'gun';
export interface RocketHands {
  /** vertex numbers of the close level; the first `n` are the left hand (-x), the rest the right */
  ids: Uint16Array; n: number;
  fist: [Float32Array, Float32Array]; grip: [Float32Array, Float32Array]; gun: [Float32Array, Float32Array];
}

/** The closed hands of a loaded file, or null for a file without them. */
export async function readHands(gltf: GLTF): Promise<RocketHands | null> {
  const meshes = (gltf.parser.json.meshes ?? []) as Array<{ name: string; extras?: { hands?: { ids: number; n: number; fist: number[]; grip: number[]; gun: number[] } } }>;
  const h = meshes.find((m) => m.name === 'close')?.extras?.hands;
  if (!h) return null;
  const get = async (i: number): Promise<THREE.BufferAttribute> => (await gltf.parser.getDependency('accessor', i)) as THREE.BufferAttribute;
  const pair = async (p: number[]): Promise<[Float32Array, Float32Array]> => [(await get(p[0])).array as Float32Array, (await get(p[1])).array as Float32Array];
  return { ids: (await get(h.ids)).array as Uint16Array, n: h.n, fist: await pair(h.fist), grip: await pair(h.grip), gun: await pair(h.gun) };
}

/** The close level with one or both hands closed: new positions and normals, every other buffer shared with `geometry`. */
export function posedGeometry(geometry: THREE.BufferGeometry, hands: RocketHands, pose: RocketHandPose, side: 'left' | 'right' | 'both' = 'both'): THREE.BufferGeometry {
  const out = new THREE.BufferGeometry();
  for (const [k, a] of Object.entries(geometry.attributes)) out.setAttribute(k, k === 'position' || k === 'normal' ? (a as THREE.BufferAttribute).clone() : a);
  out.setIndex(geometry.index);
  const pos = out.attributes.position.array as Float32Array, nor = out.attributes.normal.array as Float32Array, [p, n] = hands[pose];
  const from = side === 'right' ? hands.n : 0, to = side === 'left' ? hands.n : hands.ids.length;
  for (let i = from; i < to; i++) for (let c = 0; c < 3; c++) { pos[hands.ids[i] * 3 + c] = p[i * 3 + c]; nor[hands.ids[i] * 3 + c] = n[i * 3 + c]; }
  out.boundingBox = geometry.boundingBox; out.boundingSphere = geometry.boundingSphere;
  return out;
}

/** Skin tones to aim for, linear, dark to light. Measured on this set's own faces (deep, brown, tan, light) with steps between. */
export const SKIN_TONES: Record<string, [number, number, number]> = {
  ebony: [0.075, 0.03, 0.018], deep: [0.13, 0.053, 0.029], umber: [0.19, 0.082, 0.043], brown: [0.27, 0.122, 0.062],
  bronze: [0.36, 0.165, 0.082], tan: [0.45, 0.21, 0.107], olive: [0.51, 0.245, 0.13], light: [0.57, 0.265, 0.155],
};
/**
 * One skin texel moved to another tone, linear in and out. The photograph over its own mean gives shade and colour apart: shade is softened a
 * little when going darker (pores and folds stay readable, nostrils do not go black) and redness is damped, so lips and ears do not glow.
 */
export function skinTone(c: readonly number[], mean: readonly number[], to: readonly number[]): [number, number, number] {
  const r = [c[0] / mean[0], c[1] / mean[1], c[2] / mean[2]], l = Math.max(1e-3, 0.2126 * r[0] + 0.7152 * r[1] + 0.0722 * r[2]);
  const darker = to[1] < mean[1], s = l ** (darker ? 0.85 : 1.08), k = darker ? 0.6 : 0.85;
  return [to[0] * s * Math.max(1e-3, r[0] / l) ** k, to[1] * s * Math.max(1e-3, r[1] / l) ** k, to[2] * s * Math.max(1e-3, r[2] / l) ** k];
}
/** The same curve for a shader: `vec3 rpSkin(vec3 c, vec3 mean, vec3 to)`. */
export const SKIN_GLSL = /* glsl */ `vec3 rpSkin(vec3 c, vec3 mean, vec3 to) {
  vec3 r = c / mean; float l = max(1e-3, dot(r, vec3(0.2126, 0.7152, 0.0722))); bool d = to.g < mean.g;
  return to * pow(l, d ? 0.85 : 1.08) * pow(max(r / l, vec3(1e-3)), vec3(d ? 0.6 : 0.85));
}`;
