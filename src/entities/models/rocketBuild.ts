/**
 * RP-LOOKS: builds and worn pieces for the realistic bodies. A build is one smooth offset field over the mesh by body region (belly, chest, hips, thighs, arms, neck,
 * face fullness, an elder's rounded back), driven by the survey BMI our own cast draws (`bodyBuildOf`). It depends on the place and the skin weights only, so
 * seams, the three detail levels and the joints all agree. Worked out once for a build and shared by everyone who has it.
 * Hats, glasses and bags are our own piece builders (pedPieces.ts), fitted by rays to the finished body; they join the head geometry, so they cost no draw call.
 */
import * as THREE from 'three';
import type { PedSpec } from '@/textures/painters/ped';
import { bodyTypeOf } from './pedBodyTypes';
import { accessoryPiece, makeCtx } from './pedPieces';
import { rocketGlasses, rocketHat, type RocketHat } from './rocketHats';
import { NEUTRAL, SWATCH, uvIn, type Piece } from './pedPiecesKit';
import type { MhLod, MhShape } from './pedMesh';
import { eyeAt, lookMaterial, maskOf, metaOf, setLook, type RocketLook, type V3 } from './rocketLooks';

/** joint names in the rig's order and their parents (the same as rocketPeople.ts) */
export const RK_BONES = ['rig', 'hips', 'torso', 'head', 'armL', 'elbowL', 'armR', 'elbowR', 'legL', 'kneeL', 'legR', 'kneeR', 'ankleL', 'ankleR'];
const PARENT = [-1, 0, 0, 0, 2, 4, 2, 6, 0, 8, 0, 10, 9, 11];
const LEVELS = ['close', 'mid', 'far'] as const;
export type LevelName = typeof LEVELS[number];
interface Part { part: string; geo: THREE.BufferGeometry; mat: THREE.MeshStandardMaterial }
export interface BodySource {
  name: string; female: boolean; height: number; levels: Record<LevelName, Part[]>;
  /** how the avatar was built, from the cast index */ build?: string;
  /** joints in body space (rest rotations are identity) */ joints: V3[];
  eyeY: number; eyeX: number; eyeZ: number; chinY: number; skullC: V3; skullR: V3;
  /** centre depth of the trunk by height */ cz: (y: number) => number;
}
/** the figure the sources were modelled on, in our survey's terms: an ordinary slim adult. A judgement from the silhouettes, not a measurement. */
export const SOURCE_BMI = { m: 23.5, f: 21.5 } as const;
/** the same for bodies the cast index calls something else than average */
export const BUILD_BMI: Record<string, { m: number; f: number }> = { slim: { m: 21.5, f: 20 }, average: SOURCE_BMI, athletic: { m: 24.5, f: 22 }, stocky: { m: 27.5, f: 26 }, heavy: { m: 31, f: 30 } };
/** what one body was modelled as; children are all `SOURCE_BMI`, so a child asked for at that is left as it is */
export const sourceBmi = (src: Pick<BodySource, 'female' | 'height' | 'build'>): number => ((src.height >= 1.5 && BUILD_BMI[src.build ?? '']) || SOURCE_BMI)[src.female ? 'f' : 'm'];
const clamp = (x: number, a = 0, b = 1): number => Math.min(b, Math.max(a, x));
const ss = (a: number, b: number, x: number): number => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const bell = (x: number, c: number, w: number): number => Math.exp(-((x - c) / w) * ((x - c) / w));
const curve = (k: Array<[number, number]>, x: number): number => { if (x <= k[0][0]) return k[0][1]; for (let i = 1; i < k.length; i++) if (x <= k[i][0]) return k[i - 1][1] + (k[i][1] - k[i - 1][1]) * ss(k[i - 1][0], k[i][0], x); return k[k.length - 1][1]; };

/** Reads one baked person: joints, where the eyes, chin and skull are, and the line of the trunk. */
export function bodySource(name: string, scene: THREE.Object3D, height: number, build?: string): BodySource {
  const pos: V3[] = [], levels = {} as BodySource['levels'];
  RK_BONES.forEach((n, i) => { const b = scene.getObjectByName(n); const p: V3 = b ? [b.position.x, b.position.y, b.position.z] : [0, 0, 0], q = PARENT[i] >= 0 ? pos[PARENT[i]] : [0, 0, 0]; pos.push([p[0] + q[0], p[1] + q[1], p[2] + q[2]]); });
  for (const l of LEVELS) {
    levels[l] = [];
    scene.getObjectByName(l)?.traverse((o) => { const s = o as THREE.SkinnedMesh; if (s.isSkinnedMesh) { const mat = s.material as THREE.MeshStandardMaterial; levels[l].push({ part: mat.name || 'all', geo: s.geometry, mat }); } });
  }
  return bodyFrom(name, height, pos, levels, build);
}
/** the same from joints (body space, `RK_BONES` order) and geometry already in hand */
export function bodyFrom(name: string, height: number, pos: V3[], levels: BodySource['levels'], build?: string): BodySource {
  // the eyeballs have their own corner of the head picture (bottom left, right of the mouth): their vertices say exactly where the eyes are
  let ex = 0, ey = 0, ez = 0, n = 0, top = 0;
  const one = levels.close.length === 1;      // version 2: body, head and opacity share one picture, the head in x 0..768 of 1024, y 1024..1792 of 1792
  for (const p of levels.close) {
    const P = p.geo.getAttribute('position'), U = p.geo.getAttribute('uv'), at = eyeAt(name);
    const eye = (i: number): boolean => (one ? Math.hypot(U.getX(i) * 1024 - at[0], U.getY(i) * 1792 - at[1]) < 62 : p.part !== 'body' && U.getY(i) > 0.86 && U.getY(i) < 1 && U.getX(i) > 0.19 && U.getX(i) < 0.36);
    for (let i = 0; i < P.count; i++) { top = Math.max(top, P.getY(i)); if (eye(i) && P.getY(i) > height * 0.85 && Math.abs(P.getX(i)) < 0.05) { ex += Math.abs(P.getX(i)); ey += P.getY(i); ez = Math.min(ez || 9, P.getZ(i)); n++; } }
  }
  const S = height / 1.75;
  if (!n) { ex = 0.032; ey = top - 0.125 * S; ez = pos[3][2] - 0.09; n = 1; }
  const eyeX = ex / n, eyeY = ey / n, eyeZ = ez, chinY = eyeY - 0.118 * S;
  const skullC: V3 = [0, eyeY + 0.022 * S, eyeZ + 0.083 * S], skullR: V3 = [0.079 * S, 0.108 * S, 0.103 * S];
  const slabs = 14, lo = new Array<number>(slabs).fill(9), hi = new Array<number>(slabs).fill(-9), y0 = pos[8][1] - 0.15, y1 = pos[3][1];
  for (const p of levels.close) { const P = p.geo.getAttribute('position'); for (let i = 0; i < P.count; i++) { const y = P.getY(i), k = Math.floor(((y - y0) / (y1 - y0)) * slabs); if (k < 0 || k >= slabs || Math.abs(P.getX(i)) > 0.13) continue; lo[k] = Math.min(lo[k], P.getZ(i)); hi[k] = Math.max(hi[k], P.getZ(i)); } }
  const c = lo.map((v, i) => (v < 9 ? (v + hi[i]) / 2 : 0)), sm = c.map((_v, i) => (c[Math.max(0, i - 1)] + c[i] * 2 + c[Math.min(slabs - 1, i + 1)]) / 4);
  const cz = (y: number): number => { const x = clamp(((y - y0) / (y1 - y0)) * slabs - 0.5, 0, slabs - 1), i = Math.min(slabs - 2, Math.floor(x)); return sm[i] + (sm[i + 1] - sm[i]) * (x - i); };
  return { name, female: /female/i.test(name), build, height, levels, joints: pos, eyeX, eyeY, eyeZ, chinY, skullC, skullR, cz };
}

// ---------------------------------------------------------------- the build
export interface BuildShape { /** BMI, one of `BMI_STEPS` */ bmi: number; old: boolean; /** -1, 0, 1 */ muscle: number; /** weight at the hips */ pear: boolean }
/** people share a build: the survey range in steps the eye can tell apart */
export const BMI_STEPS = [18, 20.5, 23, 26, 29.5, 33.5, 38.5] as const;
export function buildShapeOf(look: Pick<RocketLook, 'build' | 'age'>): BuildShape {
  const b = look.build.bmi; let s: number = BMI_STEPS[0]; for (const k of BMI_STEPS) if (Math.abs(k - b) < Math.abs(s - b)) s = k;
  return { bmi: s, old: look.age === 'old', muscle: look.build.muscle > 0.6 ? 1 : look.build.muscle < -0.6 ? -1 : 0, pear: look.build.type === 'pear' || look.build.type === 'elder-heavy' };
}
export const buildKey = (b: BuildShape): string => `${b.bmi}${b.old ? 'o' : ''}${b.muscle > 0 ? 'm' : b.muscle < 0 ? 's' : ''}${b.pear ? 'p' : ''}`;

type Field = (p: V3, w: Float64Array) => V3;
export interface Shaped { field: Field; joints: V3[]; splay: number; fat: number; /** nothing is moved enough to turn a normal */ plain: boolean }
/** The offset field of one build on one body, and where its joints go. */
export function shapeField(src: BodySource, b: BuildShape): Shaped {
  const J = src.joints, ref = sourceBmi(src), f = Math.sqrt(Math.max(b.bmi, ref - 3.5) / ref) - 1;      // a stocky or heavy avatar is not starved thin
  // girth goes with the square root of mass at one height
  const up = Math.max(0, f), hipY = J[8][1], shY = J[4][1], fem = src.female ? 1 : 0, pear = b.pear ? 1 : 0, mus = b.muscle;
  const T = (y: number): number => (y - hipY) / (shY - hipY);
  // gains per unit of f, by height: hip joint 0, navel about 0.3, chest 0.7, shoulder joint 1
  const wide: Array<[number, number]> = [[-0.25, 0.85 + 0.35 * pear + 0.15 * fem], [0, 0.95 + 0.4 * pear + 0.15 * fem], [0.27, 1.15 - 0.25 * pear], [0.65, 0.85], [0.95, 0.42], [1.12, 0]];
  const front: Array<[number, number]> = [[-0.25, 0.5], [0, 0.95], [0.24, 2.05 - 0.6 * pear - 0.35 * fem], [0.45, 1.6 - 0.4 * pear], [0.72, 0.95 + 0.25 * fem], [0.95, 0.45], [1.12, 0]];
  const back: Array<[number, number]> = [[-0.25, 0.7 + 0.5 * pear], [0, 1.0 + 0.5 * pear], [0.3, 0.75], [0.7, 0.8], [0.95, 0.5], [1.12, 0]];
  const armShift = f * (f > 0 ? 0.105 : 0.06) + mus * 0.006, S = src.height / 1.75;
  const neckY = src.chinY - 0.045 * S, axN = (J[3][2] + src.cz(shY)) / 2, chin = src.chinY, hc = src.skullC;
  const bow = b.old ? 0.042 : 0, bowAt = (y: number): number => bow * ss(0.42, 1.2, T(y)) * (1 + 0.35 * ss(chin - 0.05, chin + 0.1, y));
  const seg = (p: V3, a: V3, c: V3): V3 => { const t = clamp((a[1] - p[1]) / (a[1] - c[1] || 1), -0.4, 1.2); return [a[0] + (c[0] - a[0]) * t, p[1], a[2] + (c[2] - a[2]) * t]; };
  const field: Field = (p, w) => {
    const y = p[1]; let dx = 0, dz = 0, dy = 0;
    const tr = w[0] + w[1] + w[2], hd = w[3], t = T(y);
    if (tr > 0) {
      const c = src.cz(y), rz = p[2] - c, fr = ss(0.03, -0.03, rz), g = front, dF = curve(g, t), dB = curve(back, t);
      dx += tr * (p[0] * (f * curve(wide, t) + mus * 0.05 * bell(t, 0.85, 0.25)));
      dz += tr * rz * (f * (dB + (dF - dB) * fr) * (f < 0 ? 0.75 : 1) + mus * 0.05 * bell(t, 0.75, 0.2));
      // the source women are pinched at the waist: weight fills it, or a heavy woman stays an hourglass
      const fill = fem * up * bell(t, 0.36, 0.22); dx += tr * p[0] * fill * 1.1; dz += tr * rz * fill * 0.6;
      dy -= tr * up * 0.05 * fr * bell(t, 0.3, 0.16) * ss(0.02, 0.09, -rz);      // a heavy belly hangs a little
    }
    // neck and face: fuller under the jaw, never at the eyes, nose or mouth
    if (tr + hd > 0) {
      const k = (tr + hd) * ss(0.13, 0.085, Math.abs(p[0])), nk = f * 0.62 + mus * 0.05, bn = bell(y, neckY, 0.05 * S) * k;
      dx += bn * p[0] * nk; dz += bn * (p[2] - axN) * nk * 0.8;
      const jaw = bell(y, chin + 0.022 * S, 0.042 * S) * hd * ss(0.02, 0.05, Math.abs(p[0])) * ss(hc[2] + 0.045, hc[2] - 0.02, p[2]);
      dx += jaw * p[0] * f * 0.55;
      dy -= hd * up * 0.05 * bell(y, chin - 0.008, 0.02) * ss(0.05, 0.02, Math.abs(p[0])) * ss(hc[2] + 0.02, hc[2] - 0.05, p[2]);
    }
    for (const [s, up1, lo1] of [[-1, 4, 5], [1, 6, 7]] as const) {
      const a = w[up1] + w[lo1]; if (a <= 0) continue;
      const E = J[lo1], A = J[up1], W: V3 = [E[0] + s * 0.012, E[1] - 0.25 * S, E[2] - 0.02], c = y > E[1] ? seg(p, A, E) : seg(p, E, W), q = clamp((A[1] - y) / (A[1] - W[1]), -0.2, 1.3);
      const g = f * curve([[-0.2, 0.5], [0.15, 0.95], [0.4, 0.95], [0.55, 0.7], [0.75, 0.75], [1, 0.12], [1.3, 0.1]], q) + mus * 0.07 * bell(q, 0.3, 0.2);
      dx += a * (s * armShift + (p[0] - c[0]) * g); dz += a * (p[2] - c[2]) * g;
    }
    for (const [s, h, k, an] of [[-1, 8, 9, 12], [1, 10, 11, 13]] as const) {
      const a = w[h] + w[k] + w[an]; if (a <= 0) continue;
      const c = y > J[k][1] ? seg(p, J[h], J[k]) : seg(p, J[k], J[an]), q = (J[h][1] - y) / (J[h][1] - J[an][1]);
      const g = f * curve([[-0.1, 1.0 + 0.3 * pear], [0.2, 0.95 + 0.3 * pear], [0.47, 0.6], [0.68, 0.72], [0.93, 0.2], [1, 0]], q) + mus * 0.03 * bell(q, 0.2, 0.2);
      const rx = p[0] - c[0], inner = rx * s < 0 ? (f > 0 ? 0.35 : 0.8) : 1;
      dx += a * (rx * g * inner + s * f * 0.045 * ss(0.5, 0, q)); dz += a * (p[2] - c[2]) * g;
    }
    if (bow) { const up2 = tr + hd + w[4] + w[6] + w[5] + w[7], yy = w[4] + w[5] + w[6] + w[7] > 0.5 ? Math.max(y, shY - 0.02) : y; dz -= up2 * bowAt(yy); dy -= up2 * bow * 0.28 * ss(0.6, 1.2, T(yy)); }
    return [p[0] + dx, y + dy, p[2] + dz];
  };
  const joints = J.map((j): V3 => [...j]);
  for (const i of [4, 5]) joints[i][0] -= armShift; for (const i of [6, 7]) joints[i][0] += armShift;
  if (bow) { for (const i of [4, 5, 6, 7]) { joints[i][2] -= bowAt(shY); joints[i][1] -= bow * 0.28 * ss(0.6, 1.2, 1); } joints[3][2] -= bowAt(J[3][1]); joints[3][1] -= bow * 0.28 * ss(0.6, 1.2, T(J[3][1])); }
  return { field, joints, splay: 0.04 + up * (0.62 + 0.2 * fem), fat: f, plain: Math.abs(f) < 0.012 && !mus && !bow };
}

/** hair pressed in under a hat: nothing of the head stands outside the skull above the rim (`all`: nor behind the face down to the neck, for a scarf that covers the hair) */
function press(src: BodySource, p: V3, hd: number, all: boolean): V3 {
  if (hd < 0.05) return p;
  const c = src.skullC, R = src.skullR, y = p[1], q = Math.hypot((p[0] - c[0]) / R[0], (p[1] - c[1]) / R[1], (p[2] - c[2]) / R[2]);
  const above = ss(src.eyeY - 0.022, src.eyeY + 0.014, y), behind = all ? ss(c[2] - 0.045, c[2] + 0.005, p[2]) : 0;
  let k = Math.max(above, behind * ss(src.chinY - 0.02, src.chinY + 0.05, y)), out = p;
  if (q > 1 && k > 0) { const t = 1 + (1 / q - 1) * k; out = [c[0] + (p[0] - c[0]) * t, c[1] + (p[1] - c[1]) * t, c[2] + (p[2] - c[2]) * t]; }
  if (all && y < src.eyeY) {      // long hair below: drawn in to the neck
    const r = Math.hypot(out[0], out[2] - c[2]), lim = 0.058; k = ss(src.eyeY, src.chinY + 0.02, y) * ss(c[2] - 0.05, c[2] - 0.02, p[2]) * hd;
    if (r > lim && k > 0) { const t = 1 + (lim / r - 1) * k; out = [out[0] * t, out[1], c[2] + (out[2] - c[2]) * t]; }
  }
  return out;
}

const HIDES_HAIR = new Set(['hijab', 'headscarf', 'durag']);
interface Baked { geos: Record<LevelName, Array<{ part: string; geo: THREE.BufferGeometry; mat: THREE.MeshStandardMaterial }>>; joints: V3[]; splay: number; users: number; tris: number }
const cache = new Map<string, Baked>();
export const rocketBuildStats = (): { kept: number; bytes: number } => { let bytes = 0; for (const b of cache.values()) for (const l of LEVELS) for (const g of b.geos[l]) for (const a of Object.values(g.geo.attributes)) bytes += (a as THREE.BufferAttribute).array.byteLength; return { kept: cache.size, bytes }; };

/** stops every 600 points, so no single step is long */
function* bend(src: BodySource, geo: THREE.BufferGeometry, S: Shaped, hat: 'none' | 'hat' | 'all'): Generator<void, THREE.BufferGeometry, void> {
  const g = new THREE.BufferGeometry(), P = geo.getAttribute('position'), N = geo.getAttribute('normal'), I = geo.getAttribute('skinIndex'), W = geo.getAttribute('skinWeight');
  const n = P.count, pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), w = new Float64Array(14), e = 0.002;
  const F = (p: V3): V3 => { const a = S.field(hat === 'none' ? p : press(src, p, w[3], hat === 'all'), w); return a; };
  const plain = S.plain && hat === 'none';
  for (let i = 0; i < n; i++) {
    if (i && i % 300 === 0) yield;
    w.fill(0); for (let k = 0; k < 4; k++) w[I.getComponent(i, k)] += W.getComponent(i, k);
    const p: V3 = [P.getX(i), P.getY(i), P.getZ(i)], q = F(p), nx = N.getX(i), ny = N.getY(i), nz = N.getZ(i);
    pos[i * 3] = q[0]; pos[i * 3 + 1] = q[1]; pos[i * 3 + 2] = q[2];
    if (plain) { nor[i * 3] = nx; nor[i * 3 + 1] = ny; nor[i * 3 + 2] = nz; continue; }
    // the normal goes through the inverse transpose of the field's own slope
    const a = F([p[0] + e, p[1], p[2]]), b = F([p[0], p[1] + e, p[2]]), c = F([p[0], p[1], p[2] + e]);
    const m = [a[0] - q[0], a[1] - q[1], a[2] - q[2], b[0] - q[0], b[1] - q[1], b[2] - q[2], c[0] - q[0], c[1] - q[1], c[2] - q[2]];
    let x = (m[4] * m[8] - m[5] * m[7]) * nx + (m[7] * m[2] - m[8] * m[1]) * ny + (m[1] * m[5] - m[2] * m[4]) * nz;
    let y = (m[5] * m[6] - m[3] * m[8]) * nx + (m[8] * m[0] - m[6] * m[2]) * ny + (m[2] * m[3] - m[0] * m[5]) * nz;
    let z = (m[3] * m[7] - m[4] * m[6]) * nx + (m[6] * m[1] - m[7] * m[0]) * ny + (m[0] * m[4] - m[1] * m[3]) * nz;
    const l = Math.hypot(x, y, z); if (l > 1e-14) { x /= l; y /= l; z /= l; } else { x = nx; y = ny; z = nz; }
    if (x * nx + y * ny + z * nz < 0) { x = nx; y = ny; z = nz; }
    nor[i * 3] = x; nor[i * 3 + 1] = y; nor[i * 3 + 2] = z;
  }
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  g.setAttribute('uv', geo.getAttribute('uv')); g.setAttribute('skinIndex', I); g.setAttribute('skinWeight', W); g.setIndex(geo.getIndex());
  g.setAttribute('aPiece', new THREE.BufferAttribute(new Uint8Array(n * 4), 4, true));
  return g;
}

function toLod(parts: THREE.BufferGeometry[]): MhLod {
  const V = parts.reduce((s, g) => s + g.getAttribute('position').count, 0), T = parts.reduce((s, g) => s + g.getIndex()!.count, 0);
  const o = { position: new Float32Array(V * 3), normal: new Float32Array(V * 3), uv: new Float32Array(V * 2), joints: new Uint16Array(V * 4), weights: new Float32Array(V * 4), index: new Uint32Array(T) };
  let v = 0, t = 0;
  for (const g of parts) {
    const n = g.getAttribute('position').count, ix = g.getIndex()!, J = g.getAttribute('skinIndex'), W = g.getAttribute('skinWeight');
    o.position.set(g.getAttribute('position').array as Float32Array, v * 3); o.normal.set(g.getAttribute('normal').array as Float32Array, v * 3);      // always this file's own plain arrays (bend)
    for (let i = 0; i < n * 4; i++) { o.joints[v * 4 + i] = J.getComponent(i >> 2, i & 3); o.weights[v * 4 + i] = W.getComponent(i >> 2, i & 3); }
    for (let i = 0; i < ix.count; i++) o.index[t + i] = ix.getX(i) + v;
    v += n; t += ix.count;
  }
  return o;
}

const box = (r: Parameters<typeof uvIn>[0]): [number, number, number, number] => { const a = uvIn(r, 0, 0), b = uvIn(r, 1, 1); return [Math.min(a[0], b[0]) - 0.004, Math.min(a[1], b[1]) - 0.004, Math.max(a[0], b[0]) + 0.004, Math.max(a[1], b[1]) + 0.004]; };
const HAT_BOX = box(SWATCH.hat), NEU_BOX = box(NEUTRAL), inBox = (b: number[], u: number, v: number): boolean => u >= b[0] && u <= b[2] && v >= b[1] && v <= b[3];

/** joins worn pieces to a body part: colour class 1 hat, 2 bag, 3 plain (frames, straps' metal) in the fourth number of `aPiece` */
export function join(base: THREE.BufferGeometry, pieces: Piece[], hideY = Infinity, behind: [number, number] | null = null): THREE.BufferGeometry {
  const V0 = base.getAttribute('position').count, add = pieces.reduce((s, p) => s + p.geo.getAttribute('position').count, 0), V = V0 + add, g = new THREE.BufferGeometry();
  const pos = new Float32Array(V * 3), nor = new Float32Array(V * 3), uv = new Float32Array(V * 2), si = new Uint8Array(V * 4), sw = new Float32Array(V * 4), ap = new Uint8Array(V * 4), bi = base.getIndex()!, idx: number[] = Array.from(bi.array as ArrayLike<number>);
  pos.set(base.getAttribute('position').array as Float32Array); nor.set(base.getAttribute('normal').array as Float32Array);
  const A = base.getAttribute('aPiece'); if (A) ap.set(A.array as Uint8Array);      // pieces joined before keep their class
  const U = base.getAttribute('uv'), I = base.getAttribute('skinIndex'), W = base.getAttribute('skinWeight');
  for (let i = 0; i < V0; i++) { uv[i * 2] = U.getX(i); uv[i * 2 + 1] = U.getY(i); for (let k = 0; k < 4; k++) { si[i * 4 + k] = I.getComponent(i, k); sw[i * 4 + k] = W.getComponent(i, k); } }
  if (hideY < Infinity) {      // the scalp under a hat is never seen: its triangles pay for the hat's
    let n = 0; const hid = (i: number): boolean => (pos[i * 3 + 1] > hideY || (!!behind && pos[i * 3 + 1] > behind[0] && pos[i * 3 + 2] > behind[1])) && si[i * 4] === 3 && sw[i * 4] > 0.9;
    for (let i = 0; i < idx.length; i += 3) if (!(hid(idx[i]) && hid(idx[i + 1]) && hid(idx[i + 2]))) { idx[n] = idx[i]; idx[n + 1] = idx[i + 1]; idx[n + 2] = idx[i + 2]; n += 3; }
    idx.length = n;
  }
  let v = V0;
  for (const p of pieces) {
    const q = p.geo, n = q.getAttribute('position').count, pu = q.getAttribute('uv'), pc = q.getAttribute('color'), pj = q.getAttribute('skinIndex'), pw = q.getAttribute('skinWeight');
    for (let i = 0; i < n; i++) { uv[(v + i) * 2] = 0.25; uv[(v + i) * 2 + 1] = 0.25; }      // an opaque place: the shadow pass cuts by the picture's alpha
    pos.set(q.getAttribute('position').array as Float32Array, v * 3); nor.set(q.getAttribute('normal').array as Float32Array, v * 3);
    for (let i = 0; i < n; i++) {
      const u = pu.getX(i), t = pu.getY(i), cls = inBox(NEU_BOX, u, t) ? 3 : inBox(HAT_BOX, u, t) ? 1 : 2;
      ap[(v + i) * 4] = Math.round(clamp(pc.getX(i)) * 255); ap[(v + i) * 4 + 1] = Math.round(clamp(pc.getY(i)) * 255); ap[(v + i) * 4 + 2] = Math.round(clamp(pc.getZ(i)) * 255); ap[(v + i) * 4 + 3] = Math.round((cls / 4) * 255);
      for (let k = 0; k < 4; k++) { si[(v + i) * 4 + k] = pj.getComponent(i, k); sw[(v + i) * 4 + k] = pw.getComponent(i, k); }
    }
    const ix = q.getIndex()!; for (let i = 0; i < ix.count; i++) idx.push(ix.getX(i) + v);
    v += n; q.dispose();
  }
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4)); g.setAttribute('aPiece', new THREE.BufferAttribute(ap, 4, true));
  g.setIndex(V > 65535 ? idx : new THREE.BufferAttribute(Uint16Array.from(idx), 1));
  return g;
}

/** yields between its ray searches: together they were the longest step of a person's first dressing */
function* piecesFor(src: BodySource, S: Shaped, parts: THREE.BufferGeometry[], look: RocketLook, spec: PedSpec, detail: 'hi' | 'mid'): Generator<void, Piece[], void> {
  const J = S.joints, L = toLod(parts), dz = S.joints[3][2] - src.joints[3][2], dy = S.joints[3][1] - src.joints[3][1];
  const rig: Record<string, number[]> = { shoulderL: J[4], shoulderR: J[6], elbowL: J[5], elbowR: J[7], wristL: [J[5][0] - 0.01, J[5][1] - 0.25, J[5][2] - 0.02], wristR: [J[7][0] + 0.01, J[7][1] - 0.25, J[7][2] - 0.02], ankleL: J[12], ankleR: J[13], hipL: J[8], hipR: J[10] };
  let crown = 0; for (let i = 0; i < L.position.length; i += 3) crown = Math.max(crown, L.position[i + 1]);
  const lm = { chinY: src.chinY + dy, crownY: crown, eyeY: src.eyeY + dy, eyeX: src.eyeX, hemY: J[8][1] - 0.02, ankleY: J[12][1], wristY: rig.wristL[1] };
  const rings = [[src.chinY - 0.1, 0.06, src.skullC[2] + dz, 0.06], [crown, 0.07, src.skullC[2] + dz, 0.09]] as unknown as MhShape['headRings'];
  yield;
  const ctx = makeCtx({ landmarks: lm, headRings: rings }, spec, bodyTypeOf(spec), L, rig, detail);
  yield;
  const low = detail === 'mid' ? ctx : makeCtx({ landmarks: lm, headRings: rings }, spec, bodyTypeOf(spec), L, rig, 'mid'), out: Piece[] = [];
  yield;
  const specs = look.accessories.some((a) => a === 'glasses' || a === 'sunglasses');
  if (look.hat || specs) {
    const pts: number[] = [];      // the head as worn: hair already pressed in
    for (const g of parts) { const P = g.getAttribute('position'), I = g.getAttribute('skinIndex'), W = g.getAttribute('skinWeight'); for (let i = 0; i < P.count; i++) { let h = 0; for (let k = 0; k < 4; k++) if (I.getComponent(i, k) === 3) h += W.getComponent(i, k); if (h > 0.35) pts.push(P.getX(i), P.getY(i), P.getZ(i)); } }
    const fit = { c: [src.skullC[0], src.skullC[1] + dy, src.skullC[2] + dz] as V3, R: src.skullR, eyeY: src.eyeY + dy, eyeX: src.eyeX, chinY: src.chinY + dy, points: pts };
    if (look.hat) { out.push(rocketHat(look.hat as RocketHat, fit, detail)); yield; }
    for (const a of look.accessories) if (a === 'glasses' || a === 'sunglasses') { out.push(rocketGlasses(fit, a === 'sunglasses', look.age === 'old', detail)); yield; }
  }
  for (const a of look.accessories) { if ((a === 'headphones' && look.hat) || a === 'glasses' || a === 'sunglasses') continue; out.push(accessoryPiece(a, low)); yield; }
  return out.filter((p) => { const a = p.geo.getAttribute('position'); if (!a?.count) return false; for (let i = 0; i < a.array.length; i++) if (!Number.isFinite(a.array[i])) return false; return true; });
}

const kitKey = (l: RocketLook, spec: PedSpec): string => (l.hat || l.accessories.length ? `${l.hat ?? ''}+${l.accessories.join('+')}${l.hat && ['flatCap', 'fedora', 'headscarf'].includes(l.hat) ? '' : ''}|${spec.face.glasses ?? ''}` : '');

/** The three levels of one body in one build with one kit of pieces. A generator: it stops after each level, so a caller can spread it over frames. */
export function* bakeRocketSteps(src: BodySource, look: RocketLook, spec: PedSpec): Generator<void, string, void> {
  const b = buildShapeOf(look), key = `${src.name}|${buildKey(b)}|${kitKey(look, spec)}`;
  if (cache.has(key)) return key;
  const S = shapeField(src, b), hat = !look.hat || look.hat === 'kippah' ? 'none' : HIDES_HAIR.has(look.hat) ? 'all' : 'hat', geos = {} as Baked['geos'];
  let tris = 0, midPieces: Piece[] | null = null;
  for (const l of LEVELS) {
    const parts: Baked['geos'][LevelName] = [];
    for (const p of src.levels[l]) parts.push({ part: p.part, mat: p.mat, geo: yield* bend(src, p.geo, S, hat) });
    yield;
    if (look.hat || look.accessories.length) {
      const home = Math.max(0, parts.findIndex((p) => p.part !== 'body'));
      // far away the middle set stands in: the far body is too coarse to fit rays to
      const pieces: Piece[] = l === 'far' ? midPieces ?? [] : yield* piecesFor(src, S, parts.map((p) => p.geo), look, spec, l === 'close' ? 'hi' : 'mid');
      if (l === 'mid') midPieces = pieces.map((p) => ({ ...p, geo: p.geo.clone() }));
      if (pieces.length) { const old = parts[home].geo; parts[home].geo = join(old, pieces, look.hat && look.hat !== 'kippah' ? src.eyeY + 0.078 + S.joints[3][1] - src.joints[3][1] : Infinity, look.hat === 'hijab' ? [src.chinY + S.joints[3][1] - src.joints[3][1], src.skullC[2] + S.joints[3][2] - src.joints[3][2]] : null); old.dispose(); }
      yield;
    }
    if (l === 'close') tris = parts.reduce((s, p) => s + p.geo.getIndex()!.count / 3, 0);
    geos[l] = parts;
  }
  cache.set(key, { geos, joints: S.joints, splay: S.splay, users: 0, tris });
  return key;
}

/** RP-LITE: the body is being let go, so are its unused builds (nobody wears it by then) */
export function forgetBakes(name: string): void { for (const [k, b] of cache) { if (b.users > 0 || !k.startsWith(`${name}|`)) continue; for (const l of LEVELS) for (const g of b.geos[l]) g.geo.dispose(); cache.delete(k); } }

export interface RocketDress {
  key: string; levels: Array<{ name: LevelName; meshes: Array<{ geometry: THREE.BufferGeometry; material: THREE.MeshStandardMaterial }> }>;
  /** joints in body space, in `RK_BONES` order */ joints: V3[]; splay: number; scale: number; triangles: number;
  /** call when the person is gone: materials go at once, the shared geometry when `KEEP` newer builds have come */ release: () => void;
}
/** unused builds kept for the next person who has them */
export const KEEP = 24;
function trim(): void { if (cache.size <= KEEP) return; for (const [k, b] of cache) { if (cache.size <= KEEP) break; if (b.users > 0) continue; for (const l of LEVELS) for (const g of b.geos[l]) g.geo.dispose(); cache.delete(k); } }

/** Everything a person needs: geometry for the build and pieces, look materials (one a picture, shared by the three levels), joints, the arm splay and the stature scale. */
export function dressRocket(src: BodySource, look: RocketLook, spec: PedSpec): RocketDress {
  const it = bakeRocketSteps(src, look, spec); let r = it.next(); while (!r.done) r = it.next();
  return dressBaked(src, look, r.value);
}
export const isBaked = (key: string): boolean => cache.has(key);
export const bakeKey = (src: BodySource, look: RocketLook, spec: PedSpec): string => `${src.name}|${buildKey(buildShapeOf(look))}|${kitKey(look, spec)}`;
/** as `dressRocket`, for a key `bakeRocketSteps` already finished */
export function dressBaked(src: BodySource, look: RocketLook, key: string): RocketDress {
  const b = cache.get(key)!, meta = metaOf(src.name), mats = new Map<string, THREE.MeshStandardMaterial>(); b.users++;
  cache.delete(key); cache.set(key, b);      // newest last
  const matOf = (part: string, base: THREE.MeshStandardMaterial): THREE.MeshStandardMaterial => {
    let m = mats.get(part);
    if (!m) { m = lookMaterial(base, maskOf(src.name)); if (meta) setLook(m, meta, look); mats.set(part, m); }
    return m;
  };
  const levels = LEVELS.map((name) => ({ name, meshes: b.geos[name].map((g) => ({ geometry: g.geo, material: matOf(g.part, g.mat) })) }));
  let gone = false;
  return { key, levels, joints: b.joints, splay: b.splay, scale: clamp((look.build.statureM * 1.015) / src.height, 0.9, 1.1), triangles: b.tris, release: () => { if (gone) return; gone = true; for (const m of mats.values()) m.dispose(); b.users--; trim(); } };
}
