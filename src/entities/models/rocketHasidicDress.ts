/**
 * HASIDIC2: the neighbours' dresses, one cut in many cloths. The bake (scripts/rocketbox-hasidic-women.mjs) paints the dress mid grey with
 * its folds and marks those texels with alpha 200; here the pattern and colour are drawn on them from each point's place on the standing
 * body, so they have no seams, move with the cloth and cost no picture. One material a body and cloth, one draw a person.
 */
import * as THREE from 'three';
import { Rng } from '@/core/Rng';

/** kind: 0 plain, 1 dots, 2 small flowers, 3 check, 4 herringbone, 5 pinstripe, 6 tweed, 7 bands, 8 leaves */
export interface Cloth { name: string; kind: number; base: string; a: string; b: string }
export const CLOTHS: readonly Cloth[] = [
  { name: 'navy', kind: 0, base: '#2a3660', a: '#2a3660', b: '#2a3660' },
  { name: 'black dots', kind: 1, base: '#1d1d22', a: '#d9d2bf', b: '#1d1d22' },
  { name: 'wine flowers', kind: 2, base: '#5a2230', a: '#d8b9a0', b: '#7d8a5a' },
  { name: 'green check', kind: 3, base: '#2c4a3a', a: '#1c2540', b: '#c9c2a4' },
  { name: 'charcoal herringbone', kind: 4, base: '#3d3f46', a: '#6d7079', b: '#3d3f46' },
  { name: 'plum pinstripe', kind: 5, base: '#4a2a4e', a: '#c7b4c9', b: '#4a2a4e' },
  { name: 'brown tweed', kind: 6, base: '#5a4330', a: '#8a7052', b: '#2c2018' },
  { name: 'slate bands', kind: 7, base: '#43566e', a: '#2a3648', b: '#d0ccc0' },
  { name: 'olive leaves', kind: 8, base: '#4d5230', a: '#c2bd8e', b: '#2f3420' },
  { name: 'cream pinstripe navy', kind: 5, base: '#1f2a48', a: '#e2ddc8', b: '#1f2a48' },
  { name: 'teal dots', kind: 1, base: '#1f4a50', a: '#cfe0d8', b: '#1f4a50' },
  { name: 'black', kind: 0, base: '#202024', a: '#202024', b: '#202024' },
];

/** which cloth this person wears: the same every time for the same person */
export const clothFor = (id: string): number => (Rng.hash(`${id}:cloth`) >>> 0) % CLOTHS.length;

const DECL = `
uniform vec3 uBase; uniform vec3 uA; uniform vec3 uB; uniform float uKind;
varying vec3 vRest;
float hjHash(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233))) * 43758.5453); }
vec3 hjCloth(vec3 p){
  // round the body and up it, in metres
  vec2 q = vec2(atan(p.x, -p.z) * 0.165, p.y);
  if (uKind < 0.5) return uBase;
  if (uKind < 1.5) { vec2 c = q / 0.032; c.x += 0.5 * step(1.0, mod(c.y, 2.0)); return mix(uBase, uA, 1.0 - smoothstep(0.17, 0.25, length(fract(c) - 0.5))); }
  if (uKind < 2.5) {
    vec2 c = q / 0.052; vec2 i = floor(c); vec2 f = fract(c) - 0.5 - (vec2(hjHash(i), hjHash(i + 7.0)) - 0.5) * 0.4;
    float r = length(f), petal = 0.2 + 0.08 * cos(atan(f.y, f.x) * 5.0);
    vec3 col = mix(uBase, uB, 1.0 - smoothstep(0.1, 0.16, length(f - vec2(0.27, -0.2))));
    col = mix(col, uA, 1.0 - smoothstep(petal - 0.04, petal + 0.02, r));
    return mix(col, uBase, 1.0 - smoothstep(0.04, 0.07, r));
  }
  if (uKind < 3.5) { vec2 c = fract(q / 0.085); vec3 col = mix(uBase, uA, 0.6 * (step(0.55, c.x) + step(0.55, c.y))); return mix(col, uB, 0.55 * max(1.0 - step(0.045, abs(c.x - 0.25)), 1.0 - step(0.045, abs(c.y - 0.25)))); }
  if (uKind < 4.5) { float col = floor(q.x / 0.022); return mix(uBase, uA, step(0.5, fract((q.y + (mod(col, 2.0) * 2.0 - 1.0) * q.x) / 0.014))); }
  if (uKind < 5.5) return mix(uBase, uA, 1.0 - smoothstep(0.07, 0.14, abs(fract(q.x / 0.024) - 0.5)));
  if (uKind < 6.5) { float h = hjHash(floor(q / 0.0045)); return mix(uBase, h > 0.5 ? uA : uB, 0.55 * abs(h - 0.5) * 2.0); }
  if (uKind < 7.5) { float v = fract(q.y / 0.11); return v < 0.3 ? uA : (v < 0.36 ? uB : uBase); }
  vec2 c = q / 0.062; c.x += 0.5 * step(1.0, mod(c.y, 2.0)); vec2 f = fract(c) - 0.5; float t = (hjHash(floor(c)) - 0.5) * 2.4;
  f = mat2(cos(t), -sin(t), sin(t), cos(t)) * f;
  float leaf = 1.0 - smoothstep(0.85, 1.05, length(f * vec2(2.6, 6.0)));
  return mix(mix(uBase, uA, leaf), uB, leaf * (1.0 - step(0.025, abs(f.y))));
}
`;
// the grey the bake painted, in linear light: what a fold-free texel reads
const APPLY = `#include <map_fragment>
  {
    // marked texels only, and never the loose hair's corner of the picture
    float dress = (1.0 - smoothstep(0.84, 0.93, sampledDiffuseColor.a)) * (1.0 - step(0.75, vMapUv.x) * step(0.786, vMapUv.y)) * step(0.6, sampledDiffuseColor.a);
    if (dress > 0.0) diffuseColor.rgb = mix(diffuseColor.rgb, hjCloth(vRest) * clamp(sampledDiffuseColor.g / 0.216, 0.3, 1.8), dress);
  }`;

const made = new WeakMap<THREE.Material, Map<number, THREE.MeshStandardMaterial>>();
/** `base` wearing cloth `which` (kept: people who share both share the material) */
export function dressMaterial(base: THREE.Material, which: number): THREE.MeshStandardMaterial {
  let by = made.get(base);
  if (!by) made.set(base, by = new Map());
  let m = by.get(which);
  if (m) return m;
  const c = CLOTHS[which % CLOTHS.length];
  m = (base as THREE.MeshStandardMaterial).clone();
  m.userData = { ...base.userData, cloth: c.name };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uBase: { value: new THREE.Color(c.base) }, uA: { value: new THREE.Color(c.a) }, uB: { value: new THREE.Color(c.b) }, uKind: { value: c.kind } });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vRest;').replace('#include <begin_vertex>', '#include <begin_vertex>\n  vRest = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${DECL}`).replace('#include <map_fragment>', APPLY);
  };
  m.customProgramCacheKey = () => 'hasidic-dress';
  by.set(which, m);
  return m;
}

/** puts the cloth on one person (a woman's body baked with the marked dress) */
export function wearCloth(group: THREE.Object3D, which: number): void {
  group.traverse((o) => { const s = o as THREE.SkinnedMesh; if (s.isSkinnedMesh) s.material = dressMaterial(s.material as THREE.Material, which); });
  group.userData.cloth = CLOTHS[which % CLOTHS.length].name;
}
