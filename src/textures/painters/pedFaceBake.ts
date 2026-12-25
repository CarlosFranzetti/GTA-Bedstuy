/**
 * FACES6: faces from pictures. `scripts/face-bake.mjs` resamples the head of MakeHuman's CC0 skin pictures (docs/CREDITS.md) into our head tile through
 * the shared base mesh and stores each as a DETAIL layer: per channel the ratio to that skin's own colour (128 = no change, log scale). The face painter
 * multiplies a mix of two of them onto the person's own skin colour: sockets, nostrils, lips, folds, ears and the small hue shifts of real skin come from
 * the pictures, the colour comes from the person. A warp per body shape lines the reference tile up with that shape's own unwrap.
 *
 * Nothing here is required: until `setFaceBake` is called (or if the files fail to load) `faceBake()` is null and the painter paints as before.
 */
import { hash, type Look } from './pedPaintShared';

export interface FaceSource { id: string; age: 'young' | 'middleage' | 'old'; group: 'african' | 'asian' | 'caucasian'; sex: 'female' | 'male' }
export interface FaceMeta { tile: number; lite: number; cols: number; rows: number; logK: number; ref: string; eyes: number[][]; sources: FaceSource[]; warpN: number; warpStep: number; shapes: Record<string, string> }
export interface FaceBake {
  /** texels a side of one source's tile */
  tile: number; logK: number; sources: FaceSource[];
  /** per source: tile * tile * 3 bytes (rgb) */
  data: Uint8Array[];
  warpN: number; warpStep: number; warps: Record<string, Int8Array>;
}
/** which two pictures a person's face is mixed from, and how */
export interface FacePick { a: number; b: number; mirror: boolean; split: number; wTop: number; wLow: number; gain: number; hue: number; warp: Int8Array | null }

let bake: FaceBake | null = null;
/** the sheets switch the layer off to show the old painter beside it */
export const faceBakeDebug = { on: true };
export function setFaceBake(b: FaceBake | null): void { bake = b; }
export function faceBake(): FaceBake | null { return faceBakeDebug.on ? bake : null; }

const b64 = (s: string): Int8Array => {
  if (typeof atob === 'function') { const bin = atob(s), out = new Int8Array(bin.length); for (let i = 0; i < bin.length; i++) out[i] = (bin.charCodeAt(i) << 24) >> 24; return out; }
  const buf = (globalThis as unknown as { Buffer: { from(s: string, e: string): Uint8Array } }).Buffer.from(s, 'base64'); return new Int8Array(buf.buffer, buf.byteOffset, buf.byteLength).slice();
};

/** split the decoded atlas (rgb or rgba, `width` x `height`) into one tile per source; throws when the picture does not fit the description */
export function decodeFaceBake(meta: FaceMeta, pixels: ArrayLike<number>, width: number, height: number, channels = 4): FaceBake {
  const tile = width / meta.cols;
  if (!Number.isInteger(tile) || tile < 16 || height !== tile * meta.rows || meta.sources.length > meta.cols * meta.rows || pixels.length < width * height * channels) throw new Error('face bake: atlas does not match its description');
  const data = meta.sources.map((_, i) => {
    const out = new Uint8Array(tile * tile * 3), ox = (i % meta.cols) * tile, oy = Math.floor(i / meta.cols) * tile;
    for (let y = 0; y < tile; y++) for (let x = 0; x < tile; x++) { const p = ((oy + y) * width + ox + x) * channels, q = (y * tile + x) * 3; out[q] = pixels[p]; out[q + 1] = pixels[p + 1]; out[q + 2] = pixels[p + 2]; }
    return out;
  });
  const warps: Record<string, Int8Array> = {};
  for (const [k, v] of Object.entries(meta.shapes)) { const w = b64(v); if (w.length === meta.warpN * meta.warpN * 2) warps[k] = w; }
  return { tile, logK: meta.logK, sources: meta.sources, data, warpN: meta.warpN, warpStep: meta.warpStep, warps };
}

let loading: Promise<boolean> | null = null;
/**
 * Load the layer once (the people loader awaits it, so it is there before the first person is painted). The picture is decoded by the browser off the
 * main thread (`createImageBitmap`); reading it back is one 1280 x 1024 `getImageData`. Never rejects: on any failure the old painter stays.
 */
export function loadFaceBake(): Promise<boolean> {
  if (!loading) loading = (async () => {
    try {
      if (typeof document === 'undefined' || typeof createImageBitmap !== 'function') return false;
      const [{ default: meta }, { default: url }] = await Promise.all([import('@/assets/faces/faces.json'), import('@/assets/faces/faces.jpg')]);
      const bmp = await createImageBitmap(await (await fetch(url)).blob());
      const c = document.createElement('canvas'); c.width = bmp.width; c.height = bmp.height;
      const ctx = c.getContext('2d', { willReadFrequently: true })!;
      ctx.drawImage(bmp, 0, 0); bmp.close?.();
      const img = ctx.getImageData(0, 0, c.width, c.height);
      setFaceBake(decodeFaceBake(meta as unknown as FaceMeta, img.data, c.width, c.height));
      c.width = 1; c.height = 1;
      return true;
    } catch (e) { console.warn('[faces] picture layer not loaded, painted faces stay', e); return false; }
  })();
  return loading;
}

const GROUP_W: Record<string, [number, number, number]> = {      // african, asian, caucasian pictures by crowd group (a starting point: the person's own skin lightness moves it)
  ba: [1, 0, 0.04], ca: [0.85, 0.03, 0.15], la: [0.12, 0.34, 0.54], wh: [0, 0.1, 0.9], hj: [0, 0.1, 0.9], ea: [0, 1, 0.05], sa: [0.2, 0.45, 0.35], me: [0.03, 0.3, 0.67], mx: [0.35, 0.25, 0.4],
};
const GI = { african: 0, asian: 1, caucasian: 2 } as const, AGE_AT = { young: 0, middleage: 1, old: 2 } as const;

/** the two pictures of a person and their mix: by sex, age and group, seeded by the person, so the same id is the same face in every session */
export function pickFace(fb: FaceBake, K: Look, shape?: string): FacePick {
  const id = K.id, sex = K.s.sex as string;
  const ageAt = K.kidish ? 0 : K.old ? 1.55 + 0.45 * hash(id + 'fAge') : Math.max(0, (K.wear - 0.15) / 0.7) * 1.25;
  const gw = GROUP_W[K.grp] ?? GROUP_W.mx, dark = 1 - K.lightK;                // lightK: 1 light skin .. 0.3 the deepest
  const w = fb.sources.map((s) => {
    const sx = K.kidish ? (s.sex === 'female' ? 1 : 0.35) : sex === 'x' ? 0.7 : (sex === 'f') === (s.sex === 'female') ? 1 : 0.03;
    const da = AGE_AT[s.age] - ageAt, ag = Math.exp(-(da * da) / 0.42);
    const g = gw[GI[s.group]] * (s.group === 'african' ? 0.25 + 3.2 * dark * dark : 0.35 + K.lightK) + 0.004;
    return sx * ag * g;
  });
  const draw = (r: number, skip: number): number => {
    let sum = 0; for (let i = 0; i < w.length; i++) if (i !== skip) sum += w[i];
    let acc = r * sum; for (let i = 0; i < w.length; i++) { if (i === skip) continue; acc -= w[i]; if (acc <= 0) return i; }
    return skip < 0 ? 0 : skip;
  };
  const a = draw(hash(id + 'fa'), -1), b = draw(hash(id + 'fb'), a);
  // the second face owns either the top half (eyes, brow) or the lower one (nose, mouth, jaw) more: two people from the same pair still differ
  const flip = hash(id + 'fs') < 0.5, lo = 0.12 + 0.2 * hash(id + 'f1'), hi = 0.5 + 0.3 * hash(id + 'f2');
  return {
    a, b, mirror: hash(id + 'fm') < 0.5, split: 118 + 30 * hash(id + 'fy'), wTop: flip ? hi : lo, wLow: flip ? lo : hi,
    gain: K.kid ? 0.7 : K.teen ? 0.9 : (K.old ? 1.3 : 1.12) + 0.2 * hash(id + 'fg'), hue: K.kid ? 0.6 : K.teen ? 0.8 : 1,
    warp: (shape && fb.warps[shape]) || null,
  };
}

const sm = (t: number): number => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
/**
 * The detail at a spot of a person's head tile (`hx`, `hy` in texels of a 256 px tile, texel centres at +0.5): `out` gets the three multipliers.
 * Two pictures, mixed in the log domain (a geometric mean: no greying), each read bilinearly.
 */
export function sampleFace(fb: FaceBake, p: FacePick, hx: number, hy: number, out: Float32Array | number[]): void {
  let cx = hx, cy = hy;
  if (p.warp) {
    const N = fb.warpN, g = (N - 1) / 256, fx = Math.min(N - 1.001, Math.max(0, hx * g)), fy = Math.min(N - 1.001, Math.max(0, hy * g)), ix = fx | 0, iy = fy | 0, tx = fx - ix, ty = fy - iy;
    const o = (iy * N + ix) * 2, o2 = o + N * 2, W = p.warp;
    cx += ((W[o] * (1 - tx) + W[o + 2] * tx) * (1 - ty) + (W[o2] * (1 - tx) + W[o2 + 2] * tx) * ty) * fb.warpStep;
    cy += ((W[o + 1] * (1 - tx) + W[o + 3] * tx) * (1 - ty) + (W[o2 + 1] * (1 - tx) + W[o2 + 3] * tx) * ty) * fb.warpStep;
  }
  if (p.mirror) cx = 256 - cx;
  const T = fb.tile, f = T / 256, sx = Math.min(T - 1.001, Math.max(0, cx * f - 0.5)), sy = Math.min(T - 1.001, Math.max(0, cy * f - 0.5)), x0 = sx | 0, y0 = sy | 0, tx = sx - x0, ty = sy - y0;
  const q = (y0 * T + x0) * 3, q2 = q + T * 3, w00 = (1 - tx) * (1 - ty), w10 = tx * (1 - ty), w01 = (1 - tx) * ty, w11 = tx * ty;
  const A = fb.data[p.a], B = fb.data[p.b], wb = p.wTop + (p.wLow - p.wTop) * sm((cy - p.split + 14) / 28);
  let m = 0;
  for (let c = 0; c < 3; c++) {
    const va = A[q + c] * w00 + A[q + 3 + c] * w10 + A[q2 + c] * w01 + A[q2 + 3 + c] * w11, vb = B[q + c] * w00 + B[q + 3 + c] * w10 + B[q2 + c] * w01 + B[q2 + 3 + c] * w11;
    out[c] = va + (vb - va) * wb - 128; m += out[c] / 3;
  }
  const k = (Math.LN2 / fb.logK) * p.gain;
  for (let c = 0; c < 3; c++) out[c] = Math.exp((m + (out[c] - m) * p.hue) * k);
}
