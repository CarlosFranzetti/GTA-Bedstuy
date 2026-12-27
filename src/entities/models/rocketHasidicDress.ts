/**
 * HASIDIC2: the neighbours' dresses, one cut in many cloths. The bake (scripts/rocketbox-hasidic-women.mjs) paints the dress mid grey with
 * its folds and marks those texels with alpha 200; here the pattern and colour are drawn on them from each point's place on the standing
 * body, so they have no seams, move with the cloth and cost no picture. One material a body and cloth, one draw a person.
 */
import * as THREE from 'three';
import { Rng } from '@/core/Rng';

/** kind: 0 plain, 1 dots, 2 small flowers, 3 check, 4 herringbone, 5 pinstripe, 6 tweed */
export interface Cloth { name: string; kind: number; base: string; a: string; b: string }
export const CLOTHS: readonly Cloth[] = [
  { name: 'navy', kind: 0, base: '#232c4a', a: '#232c4a', b: '#232c4a' },
  { name: 'black dots', kind: 1, base: '#1d1d22', a: '#77767a', b: '#1d1d22' },
  { name: 'wine flowers', kind: 2, base: '#4c1f2b', a: '#8a5a5c', b: '#5c4a3a' },
  { name: 'bottle green check', kind: 3, base: '#1f382c', a: '#17241f', b: '#56705f' },
  { name: 'charcoal herringbone', kind: 4, base: '#36383e', a: '#4c4f57', b: '#36383e' },
  { name: 'navy flowers', kind: 2, base: '#202a48', a: '#7784a0', b: '#4a5c60' },
  { name: 'grey tweed', kind: 6, base: '#4a4a4e', a: '#65656a', b: '#323236' },
  { name: 'black pinstripe', kind: 5, base: '#1e1e22', a: '#56565e', b: '#1e1e22' },
  { name: 'bottle green', kind: 0, base: '#1e3a2e', a: '#1e3a2e', b: '#1e3a2e' },
  // the livelier ones
  { name: 'plum flowers', kind: 2, base: '#4a2a4e', a: '#c7aec4', b: '#7d8a6a' },
  { name: 'teal dots', kind: 1, base: '#1f4a50', a: '#b9d0c8', b: '#1f4a50' },
  { name: 'black', kind: 0, base: '#202024', a: '#202024', b: '#202024' },
];

/** which cloth this person wears: the same every time for the same person */
export const clothFor = (id: string): number => (Rng.hash(`${id}:cloth`) >>> 0) % CLOTHS.length;

const DECL = `
uniform vec3 uBase; uniform vec3 uA; uniform vec3 uB; uniform float uKind;
varying vec3 vRest; varying vec3 vRestN;
float hjHash(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233))) * 43758.5453); }
vec3 hjCloth(vec3 p, vec3 n){
  // laid flat from the front or the side, whichever the cloth faces (from above on the shoulders): metres, never squeezed at neck or flank
  vec3 f3 = abs(n);
  vec2 q = f3.y > 0.75 ? p.xz : (f3.x > f3.z ? p.zy : p.xy);
  if (uKind < 0.5) return uBase;
  if (uKind < 1.5) { vec2 c = q / 0.019; c.x += 0.5 * step(1.0, mod(c.y, 2.0)); return mix(uBase, uA, 1.0 - smoothstep(0.13, 0.24, length(fract(c) - 0.5))); }
  if (uKind < 2.5) {
    vec2 c = q / 0.028; vec2 i = floor(c); vec2 f = fract(c) - 0.5 - (vec2(hjHash(i), hjHash(i + 7.0)) - 0.5) * 0.4;
    float r = length(f), petal = 0.22 + 0.07 * cos(atan(f.y, f.x) * 5.0);
    vec3 col = mix(uBase, uB, 1.0 - smoothstep(0.1, 0.17, length(f - vec2(0.29, -0.22))));
    col = mix(col, uA, 1.0 - smoothstep(petal - 0.05, petal + 0.03, r));
    return mix(col, uBase, 1.0 - smoothstep(0.04, 0.08, r));
  }
  if (uKind < 3.5) { vec2 c = fract(q / 0.034); vec3 col = mix(uBase, uA, 0.55 * (step(0.55, c.x) + step(0.55, c.y))); return mix(col, uB, 0.35 * max(1.0 - step(0.06, abs(c.x - 0.25)), 1.0 - step(0.06, abs(c.y - 0.25)))); }
  if (uKind < 4.5) { float col = floor(q.x / 0.014); return mix(uBase, uA, step(0.5, fract((q.y + (mod(col, 2.0) * 2.0 - 1.0) * q.x) / 0.009))); }
  if (uKind < 5.5) return mix(uBase, uA, 1.0 - smoothstep(0.06, 0.14, abs(fract(q.x / 0.016) - 0.5)));
  float h = hjHash(floor(q / 0.0045)); return mix(uBase, h > 0.5 ? uA : uB, 0.55 * abs(h - 0.5) * 2.0);
}
`;
// the grey the bake painted, in linear light: what a fold-free texel reads
const APPLY = `#include <map_fragment>
  {
    // marked texels only, and never the loose hair's corner of the picture
    float dress = (1.0 - smoothstep(0.84, 0.93, sampledDiffuseColor.a)) * (1.0 - step(0.75, vMapUv.x) * step(0.786, vMapUv.y)) * step(0.6, sampledDiffuseColor.a);
    float plain = 1.0 - step(0.72, sampledDiffuseColor.a);      // alpha 170: collar, belt and lining keep the cloth's own colour, no print
    if (dress > 0.0) diffuseColor.rgb = mix(diffuseColor.rgb, mix(hjCloth(vRest, vRestN), uBase, plain) * clamp(sampledDiffuseColor.g / 0.216, 0.3, 1.8), dress);
  }`;
// a swung skirt turns some faces edge on: a normal that leans away from the eye takes a grazing sheen and the dark cloth goes pale
const NORMAL = `#include <normal_fragment_maps>
  { vec3 hjV = normalize(vViewPosition); float hjF = dot(normal, hjV); if (hjF < 0.35) normal = normalize(normal + hjV * (0.35 - hjF)); }`;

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
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vRest; varying vec3 vRestN;').replace('#include <begin_vertex>', '#include <begin_vertex>\n  vRest = position; vRestN = normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${DECL}`).replace('#include <map_fragment>', APPLY).replace('#include <normal_fragment_maps>', NORMAL);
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
