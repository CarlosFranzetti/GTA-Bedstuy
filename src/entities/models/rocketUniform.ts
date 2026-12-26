/**
 * OFFICERS: the one uniform every officer on a realistic body wears, invented for this game. Dark navy shirt with a collar, shoulder straps,
 * two chest pockets and buttons, a plain metal shield with no lettering or number, a black belt with pouches and a radio, dark trousers and
 * black shoes. No real department's patch, words, badge colours or flag.
 * Shirt details are painted in the officer's own material, placed in rest space from the body's joints, over the folds of the photograph.
 * The shield, pouches, radio and holster are a little geometry joined to the body mesh, so there is no new draw call.
 */
import * as THREE from 'three';
import { join, type BodySource, type RocketDress } from './rocketBuild';
import { METAL, Shell, BAND, PATENT } from './rocketHats';
import type { Piece } from './pedPiecesKit';
import type { V3 } from './rocketLooks';

export const UNIFORM_KEY = 'rocket-look-3-uniform';
/** shirt and trousers, linear */
const SHIRT = 'vec3(0.0150, 0.0230, 0.0580)', TROUSER = 'vec3(0.0085, 0.0125, 0.0290)';

export interface UniformDims { neck: number; belt: number; shoulder: number; chin: number; shoulderX: number; shoulderZ: number; halfBelt: number; midZ: number }
export function uniformDims(src: Pick<BodySource, 'chinY' | 'cz'>, joints: V3[], fat: number): UniformDims {
  const hip = joints[8][1], sh = joints[4][1], belt = hip + 0.105;
  return { neck: src.chinY - 0.078, belt, shoulder: sh, chin: src.chinY, shoulderX: Math.abs(joints[4][0]), shoulderZ: joints[4][2], halfBelt: 0.19 * (1 + 0.8 * fat), midZ: src.cz((sh + belt) / 2) };
}

const GLSL = /* glsl */`
uniform vec4 uCut; uniform vec4 uBody; uniform float uRefL[8];
float rkIn(float a, float b, float x) { return smoothstep(a - 0.002, a + 0.002, x) * (1.0 - smoothstep(b - 0.002, b + 0.002, x)); }
float rkDot(vec2 p, vec2 c, float r) { return 1.0 - smoothstep(r - 0.0015, r + 0.0015, length(p - c)); }
vec3 rkUniform(vec3 col, vec3 tex, vec3 m, vec3 x) {
  vec3 n = 1.0 - m;
  float skin = m.r * n.g * n.b, hair = m.r * m.g * n.b, cloth = clamp(1.0 - skin - hair, 0.0, 1.0);
  if (x.y > uCut.w - 0.02 || cloth < 0.02) return col;
  float ref = uRefL[0] * (n.r * n.g * n.b) + uRefL[3] * (m.r * n.g * m.b) + uRefL[4] * (m.r * m.g * m.b) + uRefL[5] * (n.r * n.g * m.b) + uRefL[6] * (n.r * m.g * m.b) + uRefL[7] * (n.r * m.g * n.b);
  ref = ref / max(0.001, (n.r * n.g * n.b) + (m.r * n.g * m.b) + (m.r * m.g * m.b) + (n.r * n.g * m.b) + (n.r * m.g * m.b) + (n.r * m.g * n.b));
  float fold = clamp(pow(max(0.001, dot(tex, vec3(0.2126, 0.7152, 0.0722))) / max(0.01, ref), 0.34), 0.62, 1.45);
  float neck = uCut.x, belt = uCut.y, sh = uCut.z, ax = abs(x.x);
  vec3 c = x.y > belt ? ${SHIRT} : ${TROUSER}; rkRough = 0.82;
  float light = 1.0, dark = 0.0, metal = 0.0, black = 0.0;
  if (x.y > belt && x.z < uBody.w && ax < 0.19) {
    /* the placket and its buttons */
    if (x.y < neck - 0.02) { dark = max(dark, rkIn(0.012, 0.016, ax)); float k = mod(neck - 0.055 - x.y, 0.078); metal = max(metal, rkDot(vec2(x.x, min(k, 0.078 - k)), vec2(0.0), 0.0058)); }
    /* two patch pockets with flaps */
    float y0 = sh - 0.2, y1 = sh - 0.1, in0 = rkIn(0.034, 0.132, ax) * rkIn(y0, y1, x.y), in1 = rkIn(0.039, 0.127, ax) * rkIn(y0 + 0.005, y1 - 0.005, x.y);
    light += 0.22 * in1; dark = max(dark, in0 - in1); float flap = y1 - 0.028 - 0.012 * (1.0 - clamp(abs(ax - 0.083) / 0.047, 0.0, 1.0));
    light += 0.25 * in1 * step(flap, x.y); dark = max(dark, in1 * rkIn(flap - 0.006, flap, x.y)); metal = max(metal, rkDot(vec2(ax, x.y), vec2(0.083, y1 - 0.024), 0.0065));
  }
  /* collar points and the neck band */
  if (x.y > neck - 0.075 && ax < 0.11) {
    float tri = x.z < uBody.w ? max(0.0, 0.066 - abs(ax - 0.044) * 1.35) : 0.012, edge = neck - tri;
    float on = smoothstep(edge - 0.002, edge + 0.002, x.y) * step(0.009, ax + step(neck + 0.012, x.y));
    light += 0.75 * on; dark = max(dark, rkIn(edge - 0.006, edge, x.y) * step(0.009, ax));
  }
  /* shoulder straps */
  if (x.y > sh - 0.025) {
    float zz = abs(x.z - uBody.y - 0.004), on = rkIn(0.072, uBody.x - 0.004, ax) * (1.0 - smoothstep(0.024, 0.028, zz));
    light += 0.8 * on; dark = max(dark, on * smoothstep(0.018, 0.022, zz)); metal = max(metal, rkDot(vec2(ax, zz), vec2(0.088, 0.0), 0.0065));
  }
  /* the belt and its buckle */
  if (abs(x.y - belt) < 0.031 && ax < uBody.z) {
    black = rkIn(belt - 0.028, belt + 0.028, x.y);
    if (x.z < uBody.w) { float b = rkIn(-0.03, 0.03, x.x) * rkIn(belt - 0.022, belt + 0.022, x.y), h = rkIn(-0.02, 0.02, x.x) * rkIn(belt - 0.012, belt + 0.012, x.y); metal = max(metal, b - h); }
  }
  c *= light * (1.0 - 0.6 * dark);
  if (x.y < 0.115) black = max(black, max(n.r * m.g * m.b, step(x.y, 0.085)));
  if (black > 0.0) { c = mix(c, vec3(0.0045, 0.0045, 0.005), black); rkRough = mix(rkRough, x.y < 0.3 ? 0.34 : 0.65, black); }
  c *= fold;
  if (metal > 0.0) { c = mix(c, vec3(0.36, 0.37, 0.4), metal); rkRough = mix(rkRough, 0.3, metal); }
  return mix(col, c, smoothstep(0.1, 0.7, cloth));
}
`;

/** Puts the uniform on a look material (once). `mean` is the cast index's mean linear colour by region of this body. */
export function uniformMaterial(m: THREE.MeshStandardMaterial, d: UniformDims, mean: Record<string, number[]> = {}): void {
  if (m.userData.uniform) return;
  const lum = (c?: number[]): number => (c ? 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2] : 0.15);
  const u = { uCut: { value: new THREE.Vector4(d.neck, d.belt, d.shoulder, d.chin) }, uBody: { value: new THREE.Vector4(d.shoulderX, d.shoulderZ, d.halfBelt, d.midZ) },
    uRefL: { value: ['keep', 'skin', 'hair', 'top', 'layer', 'bottom', 'shoes', 'hat'].map((r) => lum(mean[r])) } };
  m.userData.uniform = u;
  const before = m.onBeforeCompile;
  m.onBeforeCompile = (s, r) => {
    before.call(m, s, r); Object.assign(s.uniforms, u);
    s.fragmentShader = s.fragmentShader.replace('void main() {', `${GLSL}\nvoid main() {`)
      .replace('#include <alphamap_fragment>', 'if (vPiece.a <= 0.12) diffuseColor.rgb = rkUniform(diffuseColor.rgb, texture2D(map, vMapUv).rgb, texture2D(uMask, vMapUv).rgb, vRest);\n#include <alphamap_fragment>');
  };
  m.customProgramCacheKey = () => UNIFORM_KEY;
}

// ---------------------------------------------------------------- the hard parts

function face(s: Shell, q: V3[], col: V3, out: V3): void {
  const at = s.row(q, col), u = [q[1][0] - q[0][0], q[1][1] - q[0][1], q[1][2] - q[0][2]], v = [q[2][0] - q[0][0], q[2][1] - q[0][1], q[2][2] - q[0][2]];
  const flip = (u[1] * v[2] - u[2] * v[1]) * out[0] + (u[2] * v[0] - u[0] * v[2]) * out[1] + (u[0] * v[1] - u[1] * v[0]) * out[2] < 0;
  for (let i = 1; i + 1 < q.length; i++) s.ix.push(at, at + (flip ? i + 1 : i), at + (flip ? i : i + 1));
}
/** a case worn at angle `th` round the body (0 the front): `w` wide, `h` tall, `d` deep, its back at radius `r` */
function pouch(s: Shell, th: number, r: number, cz: number, y: number, w: number, h: number, d: number, col: V3): void {
  const n: V3 = [Math.sin(th), 0, -Math.cos(th)], t: V3 = [Math.cos(th), 0, Math.sin(th)];
  const at = (a: number, b: number, c: number): V3 => [n[0] * (r + c) + t[0] * a, y + b, cz + n[2] * (r + c) + t[2] * a];
  const W = w / 2, H = h / 2;
  face(s, [at(-W, -H, d), at(W, -H, d), at(W, H, d), at(-W, H, d)], col, n);
  for (const k of [-1, 1]) { face(s, [at(k * W, -H, 0), at(k * W, -H, d), at(k * W, H, d), at(k * W, H, 0)], col, [t[0] * k, 0, t[2] * k]); face(s, [at(-W, k * H, 0), at(W, k * H, 0), at(W, k * H, d), at(-W, k * H, d)], col, [0, k, 0]); }
  // the flap: a lip over the top third, so it reads as a case and not a brick
  face(s, [at(-W, H * 0.25, d + 0.004), at(W, H * 0.25, d + 0.004), at(W, H + 0.002, d + 0.004), at(-W, H + 0.002, d + 0.004)], [col[0] * 1.8, col[1] * 1.8, col[2] * 1.8], n);
}

const SHIELD: ReadonlyArray<[number, number]> = [[-0.026, 0.028], [-0.009, 0.033], [0, 0.03], [0.009, 0.033], [0.026, 0.028], [0.027, 0.004], [0.017, -0.02], [0, -0.034], [-0.017, -0.02], [-0.027, 0.004]];

/** the shield, and (near levels only) the belt kit, fitted to this body's close mesh */
export function officerGear(geo: THREE.BufferGeometry, d: UniformDims, kit: boolean): Piece[] {
  const P = geo.getAttribute('position'), I = geo.getAttribute('skinIndex'), W = geo.getAttribute('skinWeight'), trunk: number[] = [];
  for (let i = 0; i < P.count; i++) { let w = 0; for (let k = 0; k < 4; k++) { const b = I.getComponent(i, k); if (b <= 2 || b === 8 || b === 10) w += W.getComponent(i, k); } if (w > 0.6) trunk.push(P.getX(i), P.getY(i), P.getZ(i)); }
  const front = (x: number, y: number): number => { let z = 9; for (const near of [0.025, 0.06]) { for (let i = 0; i < trunk.length; i += 3) if (Math.abs(trunk[i] - x) < near && Math.abs(trunk[i + 1] - y) < near) z = Math.min(z, trunk[i + 2]); if (z < 9) break; } return z < 9 ? z : d.midZ - 0.12; };
  const out: Piece[] = [];
  const shield = new Shell(), bx = -0.084, by = d.shoulder - 0.062;
  // the plate stands clear of the furthest thing under it (a jacket's pocket or seam), leaning a little with the chest: found by rays, the vertices are too far apart
  const surface = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })), ray = new THREE.Raycaster(), ahead = new THREE.Vector3(0, 0, 1), from = new THREE.Vector3();
  const under = (y: number): number => { let z = 9; for (const dx of [-0.028, -0.014, 0, 0.014, 0.028]) for (const dy of [-0.012, 0, 0.012]) { ray.set(from.set(bx + dx, y + dy, -1), ahead); const hit = ray.intersectObject(surface)[0]; if (hit) z = Math.min(z, hit.point.z); } return z < 9 ? z : front(bx, y); };
  const top = under(by + 0.022), bottom = under(by - 0.022), mid = (top + bottom) / 2, push = Math.max(0, mid - under(by));
  const plate = (k: number, lift: number): V3[] => SHIELD.map(([x, y]): V3 => [bx + x * k, by + y * k, mid + (top - bottom) * ((y * k) / 0.044) - push - lift]);
  (surface.material as THREE.Material).dispose();
  face(shield, plate(1, 0.008), [0.2, 0.21, 0.23], [0, 0, -1]); face(shield, plate(0.78, 0.0095), METAL, [0, 0, -1]); face(shield, plate(0.3, 0.0105), [0.16, 0.17, 0.19], [0, 0, -1]);
  const back = plate(1, -0.012), lip = plate(1, 0.008);
  for (let i = 0; i < SHIELD.length; i++) { const j = (i + 1) % SHIELD.length; face(shield, [back[i], back[j], lip[j], lip[i]], METAL, [(SHIELD[i][0] + SHIELD[j][0]) / 2, (SHIELD[i][1] + SHIELD[j][1]) / 2, 0]); }
  out.push(shield.piece(2));
  if (!kit) return out;
  const hips = new Shell(), cz = d.midZ;
  const reach = (th: number): number => { let r = 0; const sx = Math.sin(th), c = -Math.cos(th); for (let i = 0; i < trunk.length; i += 3) { if (Math.abs(trunk[i + 1] - d.belt) > 0.045) continue; const x = trunk[i], zz = trunk[i + 2] - cz, along = x * sx + zz * c; if (along > r && Math.abs(x * c - zz * sx) < 0.03) r = along; } return (r || 0.14) - 0.004; };
  const wear = (deg: number, w: number, h: number, dp: number, dy: number, col: V3): number => { const th = (deg * Math.PI) / 180, r = reach(th); pouch(hips, th, r, cz, d.belt + dy, w, h, dp, col); return r; };
  wear(38, 0.052, 0.068, 0.028, -0.006, PATENT); wear(68, 0.04, 0.085, 0.024, -0.012, BAND); wear(152, 0.075, 0.07, 0.03, -0.008, PATENT); wear(-150, 0.06, 0.07, 0.03, -0.008, BAND);
  wear(104, 0.052, 0.13, 0.036, -0.055, PATENT);      // the holster: a plain closed case
  const r = wear(-78, 0.058, 0.11, 0.032, 0.012, BAND), th = (-78 * Math.PI) / 180;
  pouch(hips, th, r + 0.012, cz, d.belt + 0.1, 0.01, 0.07, 0.01, BAND);      // the radio's aerial
  out.push(hips.piece(1));
  return out;
}

/** Joins the gear to each level of a freshly dressed officer and paints the materials. The geometry is this officer's own, not the shared build's. */
export function wearUniform(src: BodySource, dress: RocketDress, mean: Record<string, number[]> | undefined, fat: number): { levels: RocketDress['levels']; triangles: number } {
  const dims = uniformDims(src, dress.joints, fat), close = dress.levels[0].meshes[0].geometry;
  let triangles = 0;
  const levels = dress.levels.map((l, i) => ({ name: l.name, meshes: l.meshes.map((x, k) => {
    uniformMaterial(x.material, dims, mean);
    if (k) return x;
    const geometry = join(x.geometry, officerGear(close, dims, l.name !== 'far'));
    if (!i) triangles += geometry.getIndex()!.count / 3;
    return { geometry, material: x.material };
  }) }));
  for (const x of levels[0].meshes.slice(1)) triangles += x.geometry.getIndex()!.count / 3;
  return { levels, triangles };
}
