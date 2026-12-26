/**
 * People textures, the GTA III / IV way: the clothes, face, shoes and soft shading are PAINTED INTO ONE COLOUR MAP of one skinned body.
 * The map is baked by position: every texel of the body's UV tiles (a uniform cylinder unwrap per part, scripts/people-pipeline.mjs) is looked up in 3D and
 * coloured by what is at that spot of the body (a neckline, a hem, a cuff, an eyelid). So lines run straight across chart seams and
 * nothing is cut per triangle. A block at the top right of the map holds swatches for the few extra volumes (hair, hat, bag, hood, skirt).
 * No lettering, no logos, no traced art.
 */
import type { PedSpec } from './ped';
import { createCanvas } from '@/textures/canvas';
import { Px } from './pedPaintShared';
import { makeShader, locateEyes } from './pedPaintShade';
import { paintSwatches } from './pedPaintSwatch';
import { EYE_RECTS, EYE_SR, EYE_EYC } from './pedEyeShape';
import { faceBake, pickFace } from './pedFaceBake';

export { rgb } from './pedPaintShared';

export const SK_ATLAS = 512;
export interface PxRect { x: number; y: number; w: number; h: number }
/** tiles of the body parts (must equal TILES in scripts/people-pipeline.mjs): each is a cylinder unwrap, left and right limbs share a tile, mirrored */
export const SK_TILES: Record<'head' | 'torso' | 'upperArm' | 'foreArm' | 'hand' | 'neck' | 'thigh' | 'shin' | 'pelvis' | 'shoe', PxRect> = {
  head: { x: 0, y: 0, w: 256, h: 256 }, torso: { x: 256, y: 128, w: 256, h: 128 },
  upperArm: { x: 0, y: 256, w: 128, h: 128 }, foreArm: { x: 128, y: 256, w: 128, h: 128 }, hand: { x: 256, y: 256, w: 128, h: 64 }, neck: { x: 384, y: 256, w: 128, h: 64 },
  thigh: { x: 0, y: 384, w: 128, h: 128 }, shin: { x: 128, y: 384, w: 128, h: 128 }, pelvis: { x: 256, y: 384, w: 128, h: 128 }, shoe: { x: 384, y: 384, w: 128, h: 128 },
};
/** swatches for the few extra volumes: hair, hat, a bag, the top's fabric (hood, coat hem) and the bottom's (skirt) */
export const SK_RECTS: Record<'hair' | 'hat' | 'gear' | 'torso' | 'pelvis' | 'shoe', PxRect> = {
  shoe: { x: 384, y: 384, w: 128, h: 128 },
  hair: { x: 256, y: 0, w: 128, h: 64 }, hat: { x: 384, y: 0, w: 128, h: 64 }, torso: { x: 256, y: 64, w: 64, h: 64 }, pelvis: { x: 320, y: 64, w: 64, h: 64 }, gear: { x: 384, y: 64, w: 128, h: 64 },
};

export interface BakeInput {
  position: Float32Array; normal: Float32Array; uv: Float32Array; index: Uint32Array; joints: Uint16Array; weights: Float32Array;
  landmarks: { chinY: number; crownY: number; eyeY: number; eyeX: number; hemY: number; ankleY: number; wristY: number };
  rig: Record<string, number[]>;
  headRings: number[][];
  /** where the top ends (y) */
  topHem: number;
  /** BODY8: where the seat panel of a pair of trousers meets the legs (y); above it the cloth is painted as hips, below it as leg, whatever the bone weights say */
  seatY?: number;
  spec: PedSpec;
  /** FACES6: the body shape's name (the picture layer's warp is per shape) */
  shape?: string;
  /** FACES4: the arrays carry the eye patch (pedEyes.ts), whose UVs fall in the atlas rectangles of EYE_RECTS */
  eyePatch?: boolean;
}

const N = SK_ATLAS;
const depthMap = new Float32Array(N * N), posMap = new Float32Array(N * N * 3), nrmMap = new Float32Array(N * N * 3), wMap = new Float32Array(N * N * 4), cover = new Uint8Array(N * N);

/** rasterise the chart: for every covered texel the 3D position, normal and the weights of head / torso+hips / arms / legs */
function* rasterise(b: BakeInput, size: number, mine: number): Generator<void, boolean, void> {
  let since = 0; // SHOPLOOK: texels looked at since the last pause
  const n = size * size;
  cover.fill(0, 0, n); wMap.fill(0, 0, n * 4); depthMap.fill(1e9, 0, n);
  const grp = (v: number, out: Float32Array | number[]): void => {
    out[0] = out[1] = out[2] = out[3] = 0;
    for (let k = 0; k < 4; k++) { const j = b.joints[v * 4 + k], w = b.weights[v * 4 + k]; if (j === 3) out[0] += w; else if (j <= 2) out[1] += w; else if (j <= 7) out[2] += w; else out[3] += w; }
  };
  const ga = [0, 0, 0, 0], gb = [0, 0, 0, 0], gc = [0, 0, 0, 0];
  for (let t = 0; t < b.index.length; t += 3) {
    const ia = b.index[t], ib = b.index[t + 1], ic = b.index[t + 2];
    const ax = b.uv[ia * 2] * size, ay = (1 - b.uv[ia * 2 + 1]) * size, bx = b.uv[ib * 2] * size, by = (1 - b.uv[ib * 2 + 1]) * size, cx = b.uv[ic * 2] * size, cy = (1 - b.uv[ic * 2 + 1]) * size;
    const den = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy);
    if (Math.abs(den) < 1e-9) {
      // a pole triangle: its three corners share one point of the pole block, the colour of the triangle's centre goes into that 2 x 2 texel block
      if (Math.abs(ax - bx) < 1e-3 && Math.abs(ay - by) < 1e-3 && Math.abs(ax - cx) < 1e-3) {
        grp(ia, ga); grp(ib, gb); grp(ic, gc);
        const tx = Math.round(ax) - (size > 256 ? 1 : 0), ty = Math.round(ay) - (size > 256 ? 1 : 0), w = size > 256 ? 2 : 1;
        for (let yy = 0; yy < w; yy++) for (let xx = 0; xx < w; xx++) {
          const q = (ty + yy) * size + tx + xx;
          for (let k = 0; k < 3; k++) { posMap[q * 3 + k] = (b.position[ia * 3 + k] + b.position[ib * 3 + k] + b.position[ic * 3 + k]) / 3; nrmMap[q * 3 + k] = (b.normal[ia * 3 + k] + b.normal[ib * 3 + k] + b.normal[ic * 3 + k]) / 3; }
          for (let k = 0; k < 4; k++) wMap[q * 4 + k] = (ga[k] + gb[k] + gc[k]) / 3;
          cover[q] = 1;
        }
      }
      continue;
    }
    grp(ia, ga); grp(ib, gb); grp(ic, gc);
    // on the head, a triangle that faces away from the front (the inside of a lid, the far side of a fold) never takes a texel from one that faces front, whatever their depth:
    // the eyeball and the lips share texels with the lid ring that hides them
    const headPen = (ga[0] + gb[0] + gc[0]) / 3 > 0.5 && (b.normal[ia * 3 + 2] + b.normal[ib * 3 + 2] + b.normal[ic * 3 + 2]) / 3 > 0.15 && b.position[ia * 3 + 2] < 0.02 ? 1 : 0;
    const x0 = Math.max(0, Math.floor(Math.min(ax, bx, cx) - 1)), x1 = Math.min(size - 1, Math.ceil(Math.max(ax, bx, cx) + 1));
    const y0 = Math.max(0, Math.floor(Math.min(ay, by, cy) - 1)), y1 = Math.min(size - 1, Math.ceil(Math.max(ay, by, cy) + 1));
    since += (x1 - x0 + 1) * (y1 - y0 + 1) + 40;
    if (since > 16000) { since = 0; yield; if (bakeSerial !== mine) return false; } // the maps are shared: a bake that started meanwhile owns them
    for (let py = y0; py <= y1; py++) for (let px = x0; px <= x1; px++) {
      const sx = px + 0.5, sy = py + 0.5;
      const l1 = ((by - cy) * (sx - cx) + (cx - bx) * (sy - cy)) / den, l2 = ((cy - ay) * (sx - cx) + (ax - cx) * (sy - cy)) / den, l3 = 1 - l1 - l2;
      const e = -0.04;
      if (l1 < e || l2 < e || l3 < e) continue;
      const q = py * size + px, c1 = Math.min(1.2, Math.max(-0.2, l1)), c2 = Math.min(1.2, Math.max(-0.2, l2)), c3 = 1 - c1 - c2;
      // where charts fold over each other (lids, nostrils, lips) the surface nearest the front owns the texel
      const zz = b.position[ia * 3 + 2] * c1 + b.position[ib * 3 + 2] * c2 + b.position[ic * 3 + 2] * c3 + headPen;
      if (cover[q] && zz > depthMap[q] + 0.0006) continue;
      depthMap[q] = zz;
      for (let k = 0; k < 3; k++) {
        posMap[q * 3 + k] = b.position[ia * 3 + k] * c1 + b.position[ib * 3 + k] * c2 + b.position[ic * 3 + k] * c3;
        nrmMap[q * 3 + k] = b.normal[ia * 3 + k] * c1 + b.normal[ib * 3 + k] * c2 + b.normal[ic * 3 + k] * c3;
      }
      for (let k = 0; k < 4; k++) wMap[q * 4 + k] = ga[k] * c1 + gb[k] * c2 + gc[k] * c3;
      cover[q] = 1;
    }
  }
  return true;
}

/**
 * FACES6: where a spot on the FRONT of the face lies in the head tile, as a grid over (x, y) round the eyes (2 mm cells): the eye patch has its own
 * rectangle of the atlas, and its texels read the skin picture at the spot of the head tile they cover. Built from the rasterised head tile.
 */
const FM_STEP = 0.002, FM_NX = 80, FM_NY = 48;
function frontMap(K: { lm: { eyeY: number }; zc: number; rzH: number }, size: number): { x0: number; y0: number; step: number; nx: number; ny: number; d: Float32Array } {
  const d = new Float32Array(FM_NX * FM_NY * 2).fill(NaN), zb = new Float32Array(FM_NX * FM_NY).fill(1e9), x0 = -FM_NX * FM_STEP / 2, y0 = K.lm.eyeY - FM_NY * FM_STEP / 2, S2 = size / 2;
  for (let py = 0; py < S2; py++) for (let px = 0; px < S2; px++) {
    const q = py * size + px; if (!cover[q]) continue;
    const z = posMap[q * 3 + 2]; if ((K.zc - z) / Math.max(0.05, K.rzH) < 0.2) continue;
    const gx = Math.floor((posMap[q * 3] - x0) / FM_STEP), gy = Math.floor((posMap[q * 3 + 1] - y0) / FM_STEP); if (gx < 0 || gy < 0 || gx >= FM_NX || gy >= FM_NY) continue;
    const g = gy * FM_NX + gx; if (z > zb[g]) continue;
    zb[g] = z; d[g * 2] = (px + 0.5) * 256 / S2; d[g * 2 + 1] = (py + 0.5) * 256 / S2;
  }
  for (let pass = 0; pass < 6; pass++) {
    const add: number[] = [];
    for (let gy = 0; gy < FM_NY; gy++) for (let gx = 0; gx < FM_NX; gx++) {
      const g = gy * FM_NX + gx; if (d[g * 2] === d[g * 2]) continue;
      let sx = 0, sy = 0, c = 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const xx = gx + dx, yy = gy + dy; if (xx < 0 || yy < 0 || xx >= FM_NX || yy >= FM_NY) continue; const o = (yy * FM_NX + xx) * 2; if (d[o] !== d[o]) continue; sx += d[o]; sy += d[o + 1]; c++; }
      if (c) add.push(g, sx / c, sy / c);
    }
    for (let i = 0; i < add.length; i += 3) { d[add[i] * 2] = add[i + 1]; d[add[i] * 2 + 1] = add[i + 2]; }
  }
  return { x0, y0, step: FM_STEP, nx: FM_NX, ny: FM_NY, d };
}

export interface BakeResult { canvas: HTMLCanvasElement | OffscreenCanvas }

/** bake time of the maps so far (ms, count): the showcase prints it */
export const bakeStats = { ms: 0, count: 0, last: 0 };
/** bake the whole colour map of a person */
export function bakeSkin(b: BakeInput, size = SK_ATLAS): HTMLCanvasElement {
  const t0 = typeof performance !== 'undefined' ? performance.now() : 0;
  try {
    const it = bakeSkinSteps(b, size, Infinity);
    for (;;) { const r = it.next(); if (r.done) return r.value; }
  } finally { if (t0) { bakeStats.last = performance.now() - t0; bakeStats.ms += bakeStats.last; bakeStats.count++; } }
}
/** STOPS2: counts the bakes started. The rasterised maps above are shared, so a bake that finds another one started while it was paused starts again. */
let bakeSerial = 0;
/** texels shaded between two pauses of a bake made in slices (about a millisecond of work on a desktop) */
export const BAKE_SLICE_TEXELS = 1024;
/**
 * STOPS2: the same bake as `bakeSkin`, in slices: it pauses (yields) after the rasteriser, every `chunk` shaded texels, after each
 * padding pass and before the canvas is filled, so a caller can spend a millisecond or two a frame on it. The pixels are the ones
 * `bakeSkin` makes (which is this generator run to its end). If another bake runs while this one is paused it starts over.
 */
export function* bakeSkinSteps(b: BakeInput, size = SK_ATLAS, chunk = BAKE_SLICE_TEXELS): Generator<void, HTMLCanvasElement, void> {
  for (;;) {
    const canvas = yield* bakeSkinOnce(b, size, chunk, ++bakeSerial);
    if (canvas) return canvas;
  }
}
function* bakeSkinOnce(b: BakeInput, size: number, chunk: number, mine: number): Generator<void, HTMLCanvasElement | null, void> {
  (globalThis as { __pedBakeHook?: (b: BakeInput) => void }).__pedBakeHook?.(b);
  if (!(yield* rasterise(b, size, mine))) return null;
  yield; if (bakeSerial !== mine) return null;
  const { K, shade } = makeShader(b), px = new Px();
  { const fb = faceBake(); K.fb = fb ? pickFace(fb, K, b.shape) : null; K.fbFront = fb && b.eyePatch ? frontMap(K, size) : null; }      // FACES6
  locateEyes(K, size, cover, posMap, wMap);
  if (b.eyePatch) K.eyeRect = EYE_RECTS.map((r) => {
    const f = size / 512, x0 = r.x * f, y0 = r.y * f, w = r.w * f, h = r.h * f, sr = EYE_SR / f;
    return { x0, y0, w, h, cx: x0 + w / 2 - 0.5, cy: y0 + h / 2 + EYE_EYC / sr - 0.5, dirx: 1, sx: sr, sy: sr };
  });
  const img = new Uint8ClampedArray(size * size * 4), filled = new Uint8Array(size * size), sk = K.skin;
  for (let q = 0; q < size * size; q++) { img[q * 4] = sk[0]; img[q * 4 + 1] = sk[1]; img[q * 4 + 2] = sk[2]; img[q * 4 + 3] = 255; }
  yield; if (bakeSerial !== mine) return null;
  /** shades up to `max` covered texels from `q0` on; returns where it stopped */
  const shadeFrom = (q0: number, max: number): number => {
    let q = q0;
    for (let done = 0; q < size * size && done < max; q++) {
      if (!cover[q]) continue;
      shade(posMap[q * 3], posMap[q * 3 + 1], posMap[q * 3 + 2], nrmMap[q * 3], nrmMap[q * 3 + 1], nrmMap[q * 3 + 2], wMap[q * 4], wMap[q * 4 + 1], wMap[q * 4 + 2], wMap[q * 4 + 3], q, px);
      img[q * 4] = px.r; img[q * 4 + 1] = px.g; img[q * 4 + 2] = px.b; img[q * 4 + 3] = 255; filled[q] = 1;
      done++;
    }
    return q;
  };
  for (let q = 0; q < size * size;) {
    q = shadeFrom(q, chunk);
    if (q < size * size) { yield; if (bakeSerial !== mine) return null; }
  }
  // pad the charts outward so filtering and mip levels never pull in the background
  for (let pass = 0; pass < 9; pass++) {      // BODY7: 3 to 9: seen at a slant the top of a shoulder takes a coarse mip, and skin colour from beyond the chart glowed through the cloth beside the neck
    const add: number[] = [];
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      if (x === 0 && y && y % 96 === 0) yield;
      const q = y * size + x;
      if (filled[q]) continue;
      let r = 0, g = 0, bl = 0, n = 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const xx = x + dx, yy = y + dy; if (xx < 0 || yy < 0 || xx >= size || yy >= size) continue;
        const o = yy * size + xx; if (!filled[o]) continue;
        r += img[o * 4]; g += img[o * 4 + 1]; bl += img[o * 4 + 2]; n++;
      }
      if (n) add.push(q, r / n, g / n, bl / n);
    }
    for (let i = 0; i < add.length; i += 4) { const q = add[i]; img[q * 4] = add[i + 1]; img[q * 4 + 1] = add[i + 2]; img[q * 4 + 2] = add[i + 3]; img[q * 4 + 3] = 255; filled[q] = 1; }
    yield;
  }
  // whatever is still empty (the holes the pole triangles leave, the unused corners) takes the colour of the nearest painted texel along its row, then its column,
  // so a coarser LOD that lands there never samples a stray colour
  const nearest = (n: number, at: (i: number) => number): void => {
    const left = new Int32Array(n).fill(-1), right = new Int32Array(n).fill(-1);
    let last = -1;
    for (let i = 0; i < n; i++) { if (filled[at(i)]) last = i; left[i] = last; }
    last = -1;
    for (let i = n - 1; i >= 0; i--) { if (filled[at(i)]) last = i; right[i] = last; }
    const todo: number[] = [];
    for (let i = 0; i < n; i++) { const q = at(i); if (filled[q]) continue; const l = left[i], r = right[i]; const pick = l < 0 ? r : r < 0 ? l : i - l <= r - i ? l : r; if (pick >= 0) todo.push(q, at(pick)); }
    for (let k = 0; k < todo.length; k += 2) { const q = todo[k], f = todo[k + 1]; img[q * 4] = img[f * 4]; img[q * 4 + 1] = img[f * 4 + 1]; img[q * 4 + 2] = img[f * 4 + 2]; }
    for (let k = 0; k < todo.length; k += 2) filled[todo[k]] = 1;
  };
  for (let y = 0; y < size; y++) { nearest(size, (x) => y * size + x); if (y % 64 === 63) yield; }
  yield;
  for (let x = 0; x < size; x++) { nearest(size, (y) => y * size + x); if (x % 64 === 63) yield; }
  yield;
  yield* paintSwatches(img, size, K, SK_RECTS);
  yield;
  const canvas = createCanvas(size, size) as HTMLCanvasElement, ctx = canvas.getContext('2d')!;
  ctx.putImageData(new ImageData(img, size, size), 0, 0);
  return canvas;
}

