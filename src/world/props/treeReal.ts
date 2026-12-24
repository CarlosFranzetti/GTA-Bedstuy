/**
 * TREES3 (24 Dec 2026): the street trees of the REAL map. The grid map and the parks keep props/treeCloud.ts and
 * data/streetTrees.ts untouched. Same budget idea as before: one trunk mesh and one leaf-cloud mesh per 128 m chunk, the five
 * kinds live in the instance matrices (their y / x squash and trunk x / y ratio), and the shaders pick each kind's part of one
 * leaf sheet and one bark sheet painted here in code. No extra draw, no instance attribute (InstanceCuller copies matrices only).
 *
 * Kinds: London plane (mottled pale bark, wide forking limbs, big open crown), honey locust (fine light fronds, flat open
 * crown), broadleaf (oak, linden, maple, the rest), pear (small upright), deciduous conifer (dawn redwood: a feathery spire).
 */
import * as THREE from 'three';
import { Rng } from '@/core/Rng';
import type { IMaterialLibrary } from '@/world/types';
import type { TreeParts } from '@/world/data/streetTrees';
import { buildCloudGeometry } from './treeCloud';

export const REAL_KINDS = ['plane', 'locust', 'broadleaf', 'pear', 'conifer'] as const;

interface RealForm {
  /** trunk x/z and y scale: the ratio tells the shader which bark and tint (plane above 1.05, conifer below 0.65) */
  trunkW: number;
  trunkH: number;
  /** cloud y squash, jittered 5 %: the value tells the shader which leaf sprite (see KIND_SPLITS) */
  squash: number;
  /** x, y, z, radius in metres at scale 1; the first `lite` are all the phone and low tiers draw */
  clouds: ReadonlyArray<readonly [number, number, number, number]>;
}

export const REAL_FORMS: readonly RealForm[] = [
  { trunkW: 1.4, trunkH: 1.18, squash: 0.84, clouds: [[0.2, 8.3, -0.2, 2.5], [3.3, 6.7, 1.1, 2.3], [-3.1, 7.0, -1.3, 2.3], [0.9, 6.4, -3.2, 2.1], [-0.9, 6.2, 3.1, 2.1], [2.2, 8.4, -1.6, 1.7], [-2.1, 8.2, 1.7, 1.7]] },
  { trunkW: 0.86, trunkH: 1.0, squash: 0.65, clouds: [[0, 6.8, 0, 2.5], [2.9, 5.9, 0.7, 2.3], [-2.8, 6.2, -0.9, 2.3], [0.4, 5.6, -2.9, 2.1], [-0.5, 5.9, 2.9, 2.1], [1.7, 7.4, 1.5, 1.6], [-1.5, 7.3, -1.7, 1.6]] },
  { trunkW: 1.0, trunkH: 1.17, squash: 1.1, clouds: [[0, 8.2, 0, 2.2], [1.7, 6.6, 0.8, 2.3], [-1.7, 6.8, -0.8, 2.3], [-0.6, 5.7, 1.6, 2.0], [0.7, 5.9, -1.6, 2.0], [0.9, 8.9, -0.8, 1.4], [-1.0, 8.6, 1.0, 1.4]] },
  { trunkW: 0.72, trunkH: 0.95, squash: 1.34, clouds: [[0, 5.9, 0, 1.6], [0.8, 4.8, 0.4, 1.5], [-0.8, 4.9, -0.4, 1.5], [0, 4.5, 0.2, 1.4], [0, 6.9, 0, 1.0]] },
  { trunkW: 0.8, trunkH: 1.55, squash: 1.7, clouds: [[0.3, 6.0, 0.2, 2.6], [-0.3, 7.6, -0.2, 2.25], [0.2, 9.2, 0, 1.75], [0, 10.6, 0, 1.15], [-0.6, 5.4, -0.5, 2.1], [0.9, 6.8, -0.7, 1.8], [0, 11.7, 0, 0.65]] },
];
/** squash values between the kinds: locust | plane | broadleaf | pear | conifer */
const KIND_SPLITS = [0.74, 0.97, 1.22, 1.52] as const;
/** which of the four leaf sprites each kind wears (pear shares the broadleaf one) */
const SPRITE = { plane: 0, locust: 1, broadleaf: 2, conifer: 3 } as const;

/** census / Forestry species class -> kind */
const KIND_OF_SPECIES: readonly number[] = [2, 0, 1, 3, 2, 2, 2, 2, 3, 4];
export const realKindOf = (species: number): number => KIND_OF_SPECIES[species] ?? 2;

/** Clouds drawn per tree: the close tiers get the full crown. */
export const cloudsFor = (lite: boolean): number => (lite ? 5 : 6);

/** Model scale for a trunk of `dbhIn` inches (a 3 in sapling 0.62, 15 in 1, 30 in and more 1.4). */
export const realScaleForDbh = (dbhIn: number): number => Math.min(1.4, Math.max(0.62, 0.55 + 0.03 * dbhIn));

/**
 * Trunk and clouds of one tree in its own frame (same shape as data/streetTrees.treePartsFor). `scale` is the instance's
 * uniform scale: very big trees get a little less spread so crowns do not fill the houses; `u` jitters the lobes.
 */
export function realPartsFor(species: number, scale: number, u: number, lite: boolean): TreeParts {
  const f = REAL_FORMS[realKindOf(species)];
  const k = 1 / Math.sqrt(Math.max(1, scale / 1.1));
  const n = Math.min(cloudsFor(lite), f.clouds.length);
  const clouds: Array<[number, number, number, number, number]> = [];
  for (let i = 0; i < n; i++) {
    const [x, y, z, r] = f.clouds[i];
    const j = (u * 7.31 + i * 0.618) % 1, j2 = (j * 5.3) % 1, j3 = (j * 3.1) % 1;
    // the lite crown has two clouds fewer: a tenth bigger so it is not thinner
    const R = r * k * (lite ? 1.08 : 1) * (0.88 + 0.24 * j2);
    clouds.push([(x + (j - 0.5) * 0.9) * k, y * (f.trunkH > 1.4 ? 1 : (1 + f.trunkH) / 2) + (j3 - 0.5) * 0.7, (z + (j2 - 0.5) * 0.9) * k, R, f.squash * (0.95 + 0.1 * j3)]);
  }
  return { trunk: [f.trunkW, f.trunkH, f.trunkW], clouds };
}

// ------------------------------------------------------------------------------------------------ geometry

/** Leaf cloud: cards turned every way (a ragged outline with sky through it). 24 triangles lite, 32 full. */
export const buildRealCloud = (lite: boolean): THREE.BufferGeometry => buildCloudGeometry(lite ? 12 : 16, 0.45);

/**
 * Trunk with a root flare that forks into wide limbs (plane-tree habit; the locust, oak and conifer get the same skeleton,
 * squeezed by their trunk scale). About 56 triangles lite, 130 full.
 */
export function buildRealTrunk(lite: boolean): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const up = new THREE.Vector3(0, 1, 0);
  const lathe = new THREE.LatheGeometry(
    (lite ? [[0.42, 0], [0.24, 0.55], [0.2, 3.1]] : [[0.48, 0], [0.29, 0.25], [0.23, 0.9], [0.2, 3.1]]).map(([r, y]) => new THREE.Vector2(r, y)),
    lite ? 6 : 8);
  parts.push(lathe.toNonIndexed());
  lathe.dispose();
  const limb = (a: [number, number, number], b: [number, number, number], r0: number, r1: number, sides: number): void => {
    // the trunk scale widens the limbs with the trunk (1.4 on a plane): drawn narrow here so no bare tip leaves the crown
    a = [a[0] * 0.65, a[1], a[2] * 0.65];
    b = [b[0] * 0.65, b[1], b[2] * 0.65];
    const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    const len = d.length();
    const g = new THREE.CylinderGeometry(r1, r0, len, sides, 1, true).translate(0, len / 2, 0);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(up, d.normalize()));
    g.translate(a[0], a[1], a[2]);
    parts.push(g.toNonIndexed());
    g.dispose();
  };
  const s = lite ? 3 : 5;
  limb([0, 2.9, 0], [0.3, 7.0, -0.2], 0.19, 0.06, s); // leader
  limb([0, 2.8, 0], [1.9, 5.2, 0.7], 0.15, 0.09, s);
  limb([0, 2.6, 0], [-1.8, 5.4, -0.9], 0.15, 0.09, s);
  limb([0, 3.2, 0], [-0.3, 5.3, 1.9], 0.12, 0.07, s);
  limb([1.9, 5.2, 0.7], [3.3, 6.5, 1.2], 0.09, 0.035, 3);
  limb([-1.8, 5.4, -0.9], [-3.1, 6.7, -1.3], 0.09, 0.035, 3);
  if (!lite) {
    limb([0, 3.4, 0], [0.8, 5.4, -2.0], 0.11, 0.06, s);
    limb([0.8, 5.4, -2.0], [1.0, 6.5, -3.2], 0.06, 0.025, 3);
    limb([-0.3, 5.3, 1.9], [-0.9, 6.3, 3.0], 0.07, 0.025, 3);
    limb([1.9, 5.2, 0.7], [2.1, 7.0, -0.9], 0.08, 0.025, 3);
    limb([-1.8, 5.4, -0.9], [-2.0, 7.0, 1.2], 0.08, 0.025, 3);
  }
  let n = 0;
  for (const p of parts) n += p.getAttribute('position').count;
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2);
  let o = 0;
  for (const p of parts) {
    const c = p.getAttribute('position').count;
    pos.set(p.getAttribute('position').array as Float32Array, o * 3);
    nor.set(p.getAttribute('normal').array as Float32Array, o * 3);
    uv.set(p.getAttribute('uv').array as Float32Array, o * 2);
    o += c;
    p.dispose();
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return g;
}

// ------------------------------------------------------------------------------------------------ painters

type Ctx = CanvasRenderingContext2D;
const hsl = (h: number, s: number, l: number): string => `hsl(${h.toFixed(0)},${s.toFixed(0)}%,${l.toFixed(0)}%)`;

function leaf(ctx: Ctx, x: number, y: number, len: number, wid: number, ang: number, fill: string): void {
  const c = Math.cos(ang), s = Math.sin(ang);
  const mx = x + c * len * 0.5, my = y + s * len * 0.5;
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.quadraticCurveTo(mx - s * wid, my + c * wid, x + c * len, y + s * len);
  ctx.quadraticCurveTo(mx + s * wid, my - c * wid, x, y);
  ctx.fill();
}

/** a broad five-pointed leaf (plane, maple) */
function palm(ctx: Ctx, x: number, y: number, r: number, ang: number, fill: string): void {
  ctx.fillStyle = fill;
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = ang + (i / 10) * Math.PI * 2, rr = r * (i % 2 ? 0.55 : i === 0 ? 1.15 : 0.95);
    const px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr;
    if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
}

function twig(ctx: Ctx, x0: number, y0: number, x1: number, y1: number, w: number, color: string): void {
  ctx.strokeStyle = color;
  ctx.lineWidth = w;
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.quadraticCurveTo((x0 + x1) / 2 + (y1 - y0) * 0.12, (y0 + y1) / 2 - (x1 - x0) * 0.12, x1, y1);
  ctx.stroke();
}

/**
 * One leaf sprite in the square at (ox, oy), size S: sprigs round the middle, each its own small clump, gaps between them so the
 * sky shows through; lighter toward the top. `kind`: 0 plane, 1 honey locust, 2 broadleaf, 3 deciduous conifer.
 */
export function paintLeafSprite(ctx: Ctx, ox: number, oy: number, S: number, kind: number, rng: Rng): void {
  const cx = ox + S / 2, cy = oy + S / 2, R = S * 0.46, u = S / 256;
  const HUE = [80, 80, 98, 84][kind], SAT = [38, 40, 34, 36][kind], LIGHT = [28, 27, 22, 26][kind];
  const tone = (y: number, d = 0): string => hsl(HUE + rng.range(-9, 9), SAT + rng.range(-8, 8), LIGHT + (1 - (y - oy) / S) * 18 + rng.range(-6, 7) + d);
  const clumps = [26, 34, 30, 30][kind];
  for (let c = 0; c < clumps; c++) {
    const a = c * 2.399 + rng.range(-0.3, 0.3), d = Math.sqrt((c + 0.4) / clumps) * R * 0.82;
    const px = cx + Math.cos(a) * d, py = cy + Math.sin(a) * d * 0.9;
    twig(ctx, cx + (px - cx) * 0.25, cy + (py - cy) * 0.25 + R * 0.1, px, py, 2 * u, 'rgba(58,52,34,0.85)');
    if (kind === 0) {
      for (let i = 0; i < 7; i++) {
        const x = px + rng.range(-19, 19) * u, y = py + rng.range(-16, 16) * u;
        palm(ctx, x, y, rng.range(8, 12.5) * u, rng.range(0, 6.28), tone(y));
      }
    } else if (kind === 1) {
      // pinnate fronds: paired leaflets along a fine stem
      for (let f = 0; f < 4; f++) {
        const fa = a + rng.range(-1.6, 1.6), len = rng.range(24, 38) * u;
        const ex = px + Math.cos(fa) * len, ey = py + Math.sin(fa) * len + 7 * u;
        twig(ctx, px, py, ex, ey, 1.2 * u, tone(py, -6));
        for (let i = 1; i <= 7; i++) {
          const t = i / 7.5, lx = px + (ex - px) * t, ly = py + (ey - py) * t;
          for (const side of [-1, 1]) leaf(ctx, lx, ly, rng.range(7, 10) * u, 2.6 * u, fa + side * 1.15, tone(ly, 3));
        }
      }
    } else if (kind === 2) {
      for (let i = 0; i < 15; i++) {
        const x = px + rng.range(-18, 18) * u, y = py + rng.range(-15, 15) * u;
        leaf(ctx, x, y, rng.range(11, 17) * u, rng.range(4.5, 6.5) * u, rng.range(0, 6.28), tone(y));
      }
    } else {
      // feathery sprays: a drooping stem combed with short needles
      for (let f = 0; f < 3; f++) {
        const fa = Math.PI / 2 + Math.cos(a) * -1.1 + rng.range(-0.7, 0.7), len = rng.range(30, 46) * u;
        const sx = px + rng.range(-9, 9) * u, sy = py - len * 0.45;
        const ex = sx + Math.cos(fa) * len, ey = sy + Math.sin(fa) * len;
        twig(ctx, sx, sy, ex, ey, 1.3 * u, tone(sy, -5));
        ctx.lineWidth = 1.7 * u;
        for (let i = 1; i <= 13; i++) {
          const t = i / 14, lx = sx + (ex - sx) * t, ly = sy + (ey - sy) * t;
          ctx.strokeStyle = tone(ly, 4);
          for (const side of [-1, 1]) {
            const na = fa + side * 0.95, nl = rng.range(6, 10) * u * (1 - t * 0.35);
            ctx.beginPath(); ctx.moveTo(lx, ly); ctx.lineTo(lx + Math.cos(na) * nl, ly + Math.sin(na) * nl); ctx.stroke();
          }
        }
      }
    }
  }
}

/** Bark sheet, 256 x 256: left half London plane (cream, olive and grey plates peeling), right half dark ridged bark. */
export function paintBarkSheet(ctx: Ctx, W: number, H: number, rng: Rng): void {
  const half = W / 2;
  ctx.fillStyle = hsl(52, 15, 58);
  ctx.fillRect(0, 0, half, H);
  const plates = [hsl(46, 30, 76), hsl(68, 18, 50), hsl(40, 12, 40), hsl(55, 22, 66), hsl(80, 16, 42)];
  ctx.save();
  ctx.beginPath(); ctx.rect(0, 0, half, H); ctx.clip();
  for (let i = 0; i < 150; i++) {
    const x = rng.range(0, half), y = rng.range(0, H), rx = rng.range(5, 17) * (W / 256), ry = rng.range(4, 12) * (H / 256);
    ctx.fillStyle = plates[Math.floor(rng.next() * plates.length)];
    // ragged plate; drawn three times so it wraps round the trunk and up it
    const pts = Array.from({ length: 9 }, (_, k) => { const a = (k / 9) * 6.283, m = rng.range(0.55, 1.2); return [Math.cos(a) * rx * m, Math.sin(a) * ry * m]; });
    for (const [wx, wy] of [[0, 0], [x < half / 2 ? half : -half, 0], [0, y < H / 2 ? H : -H]]) {
      ctx.beginPath();
      pts.forEach(([px, py], k) => (k ? ctx.lineTo(x + wx + px, y + wy + py) : ctx.moveTo(x + wx + px, y + wy + py)));
      ctx.closePath();
      ctx.fill();
    }
  }
  ctx.restore();
  ctx.fillStyle = hsl(28, 16, 30);
  ctx.fillRect(half, 0, half, H);
  for (let x = half; x < W; x += 3) {
    ctx.fillStyle = hsl(26 + rng.range(-5, 6), 15, rng.range(20, 42));
    let px = x;
    for (let y = rng.range(-12, 0); y < H; y += 10) {
      px = Math.min(W - 2, Math.max(half, px + rng.range(-1.8, 1.8)));
      ctx.fillRect(px, y, rng.range(1.5, 4), rng.range(8, 13));
    }
  }
}

// ------------------------------------------------------------------------------------------------ materials

function canvasOf(w: number, h: number): { canvas: HTMLCanvasElement | OffscreenCanvas; ctx: Ctx } | null {
  try {
    const canvas = typeof document !== 'undefined' ? Object.assign(document.createElement('canvas'), { width: w, height: h })
      : typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(w, h) : null;
    const ctx = canvas?.getContext('2d') as Ctx | null | undefined;
    return canvas && ctx ? { canvas, ctx } : null;
  } catch { return null; }
}

function texture(canvas: HTMLCanvasElement | OffscreenCanvas): THREE.CanvasTexture {
  const t = new THREE.CanvasTexture(canvas as HTMLCanvasElement);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/** Which kind an instance is, from its matrix; shared by the two shaders. */
const LEAF_VERTEX = `
#ifdef USE_INSTANCING
{
  float tt = length( instanceMatrix[1].xyz ) / max( length( instanceMatrix[0].xyz ), 1e-4 );
  float th = fract( sin( dot( instanceMatrix[3].xz, vec2( 12.9898, 78.233 ) ) ) * 43758.5453 );
  float sprite = tt < ${KIND_SPLITS[0].toFixed(2)} ? ${SPRITE.locust}.0 : ( tt < ${KIND_SPLITS[1].toFixed(2)} ? ${SPRITE.plane}.0 : ( tt < ${KIND_SPLITS[3].toFixed(2)} ? ${SPRITE.broadleaf}.0 : ${SPRITE.conifer}.0 ) );
  #ifdef USE_MAP
    vec2 cell = vec2( mod( sprite, 2.0 ) * 0.5, sprite < 1.5 ? 0.5 : 0.0 );
    vMapUv = vMapUv * 0.5 + cell;
  #endif
  // lit crown: the top of every cloud lighter, the underside in shade; each tree its own shade of green
  vTreeTint = vec3( 0.86 + 0.42 * smoothstep( -0.6, 0.85, transformed.y ) ) * ( 0.9 + 0.2 * th ) * mix( vec3( 1.07, 1.02, 0.86 ), vec3( 0.93, 1.0, 1.05 ), fract( th * 7.13 ) );
  if ( tt > ${KIND_SPLITS[2].toFixed(2)} && tt < ${KIND_SPLITS[3].toFixed(2)} ) vTreeTint *= vec3( 0.86, 0.98, 0.98 ); // pear: darker, glossier green
}
#endif`;
const BARK_VERTEX = `
#ifdef USE_INSTANCING
{
  float tt = length( instanceMatrix[0].xyz ) / max( length( instanceMatrix[1].xyz ), 1e-4 );
  float th = fract( sin( dot( instanceMatrix[3].xz, vec2( 12.9898, 78.233 ) ) ) * 43758.5453 );
  #ifdef USE_MAP
    vMapUv = vec2( vMapUv.x * 0.48 + ( tt > 1.05 ? 0.01 : 0.51 ), vMapUv.y );
  #endif
  vec3 sp = tt > 1.05 ? vec3( 1.12 ) : ( tt < 0.65 ? vec3( 1.25, 0.95, 0.8 ) : ( tt < 0.8 ? vec3( 1.2, 1.2, 1.2 ) : vec3( 1.0 ) ) );
  vTreeTint = sp * ( 0.9 + 0.2 * th );
}
#endif`;

function patch(m: THREE.MeshStandardMaterial, vertex: string, key: string, doubleSided: boolean): void {
  m.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vTreeTint;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>\nvTreeTint = vec3( 1.0 );${vertex}`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vTreeTint;')
      .replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb *= vTreeTint;');
    // the cards have one winding: keep the outward canopy normal on the back face
    if (doubleSided) shader.fragmentShader = shader.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n#ifdef DOUBLE_SIDED\n  normal *= faceDirection;\n#endif');
  };
  m.customProgramCacheKey = () => key;
}

export interface TreeMaterials { leaves: THREE.Material; trunk: THREE.Material }
const made = new Map<boolean, TreeMaterials>();

/** The real map's two tree materials (painted once). Without a canvas (tests) the library's materials are used. */
export function treeMaterials(library: IMaterialLibrary, small: boolean): TreeMaterials {
  const hit = made.get(small);
  if (hit) return hit;
  const S = small ? 256 : 512;
  const lc = canvasOf(S, S), bc = canvasOf(256, 256);
  if (!lc || !bc) return { leaves: library.get('treeLeaves'), trunk: library.get('treeTrunk') };
  for (let k = 0; k < 4; k++) paintLeafSprite(lc.ctx, (k % 2) * (S / 2), Math.floor(k / 2) * (S / 2), S / 2, k, new Rng(`real-leaf-${k}`));
  paintBarkSheet(bc.ctx, 256, 256, new Rng('real-bark'));
  const bark = texture(bc.canvas);
  bark.wrapT = THREE.RepeatWrapping;
  const leaves = new THREE.MeshStandardMaterial({ name: 'treeLeaves:real', map: texture(lc.canvas), alphaTest: 0.36, side: THREE.DoubleSide, vertexColors: true, roughness: 0.85, metalness: 0 });
  const trunk = new THREE.MeshStandardMaterial({ name: 'treeTrunk:real', map: bark, roughness: 0.92, metalness: 0 });
  patch(leaves, LEAF_VERTEX, 'treereal1-leaves', true);
  patch(trunk, BARK_VERTEX, 'treereal1-bark', false);
  const out = { leaves, trunk };
  made.set(small, out);
  return out;
}
