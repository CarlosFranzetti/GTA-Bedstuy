/**
 * CLOTHES (25 Dec): cloth folds as light and shade. Three small maps are modelled once, on first use, as a height field of folds laid where a body
 * pulls cloth (armpit, crook of the elbow, waist, fork, back of the knee, stack over the shoe), then lit from above. The people painter looks one value up per
 * texel, so a fold costs a bilinear read; there is no new texture, material or draw call. Everything is drawn from numbers here, nothing is traced.
 *
 * A map runs round the limb across (phi: 0 on the front, +90 degrees outward, 180 behind; it wraps) and up it (v: the landmarks sit at fixed v).
 * Value: about -1 (deep crease) to +1 (lit ridge), 0 on flat cloth.
 */
interface FoldMap { w: number; h: number; d: Float32Array }
export type FoldPart = 'sleeve' | 'torso' | 'leg';

/** v of the landmarks in each map (0 at the bottom): the painter maps the person's own heights onto these */
export const FOLD_V = { elbow: 0.5, knee: 0.46 } as const;
/** two sets of each part, and either side can be mirrored: four different people before one repeats */
export const FOLD_SETS = 2;

const PI = Math.PI;
/** deterministic numbers for the strokes */
function rand(seed: number): () => number { let s = seed >>> 0; return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; }

class Field {
  readonly H: Float32Array;
  constructor(readonly w: number, readonly h: number, /** metres round, metres up */ readonly mw: number, readonly mh: number) { this.H = new Float32Array(w * h); }
  /**
   * one fold: a ridge along a bent line from (p0, v0) to (p1, v1) (phi in radians, v 0..1), `wide` metres across, `high` in units of its width; it swells in the
   * middle and dies out at the ends, and a sharp crease runs along its lower side
   */
  fold(p0: number, v0: number, p1: number, v1: number, bend: number, wide: number, high: number, t0 = 0.12, t1 = 0.4): void {
    const { w, h, mw, mh, H } = this, X = (p: number): number => (p / (2 * PI) + 0.5) * mw, x0 = X(p0), y0 = v0 * mh, x1 = X(p1), y1 = v1 * mh;
    const dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy) || 1e-6, tx = dx / L, ty = dy / L;
    let nx = -ty, ny = tx; if (ny < 0) { nx = -nx; ny = -ny; }      // the normal points up, so the crease is under the ridge
    const m = wide * 3 + Math.abs(bend), px = mw / w, py = mh / h;
    const ix0 = Math.floor((Math.min(x0, x1) - m) / px), ix1 = Math.ceil((Math.max(x0, x1) + m) / px), iy0 = Math.max(0, Math.floor((Math.min(y0, y1) - m) / py)), iy1 = Math.min(h - 1, Math.ceil((Math.max(y0, y1) + m) / py));
    for (let iy = iy0; iy <= iy1; iy++) for (let ix = ix0; ix <= ix1; ix++) {
      const rx = (ix + 0.5) * px - x0, ry = (iy + 0.5) * py - y0, s = (rx * tx + ry * ty) / L; if (s < 0 || s > 1) continue;
      const env = Math.min(1, s / t0) * Math.min(1, (1 - s) / t1), e = env * env * (3 - 2 * env), ww = wide * (0.55 + 0.45 * e);
      const d = (rx * nx + ry * ny - bend * 4 * s * (1 - s)) / ww; if (d > 3 || d < -3) continue;
      const q = iy * w + ((ix % w) + w) % w;
      H[q] += high * wide * e * (Math.exp(-d * d) - 0.55 * Math.exp(-((d + 1.15) * (d + 1.15)) * 5));
    }
  }
  /** light from above and a little from the front, plus the dark of a hollow */
  shade(slope: number, hollow: number): FoldMap {
    const { w, h, H, mw, mh } = this, d = new Float32Array(w * h), px = mw / w, py = mh / h, r = 3;
    const at = (x: number, y: number): number => H[Math.min(h - 1, Math.max(0, y)) * w + ((x % w) + w) % w];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const gy = (at(x, y + 1) - at(x, y - 1)) / (2 * py), gx = (at(x + 1, y) - at(x - 1, y)) / (2 * px);
      const c = at(x, y), avg = (at(x - r, y) + at(x + r, y) + at(x, y - r) + at(x, y + r) + at(x - 2, y - 2) + at(x + 2, y + 2) + at(x + 2, y - 2) + at(x - 2, y + 2)) / 8;
      const v = -gy * slope - gx * slope * 0.45 + (c - avg) * hollow;
      d[y * w + x] = v / (1 + Math.abs(v) * 0.55);
    }
    return { w, h, d };
  }
}

function sleeve(set: number): FoldMap {
  const F = new Field(96, 160, 0.33, 0.56), R = rand(71 + set * 37), e = FOLD_V.elbow, j = (k: number): number => (R() - 0.5) * k;
  // pulled from the armpit (inside, high) down and round the front and the back of the upper arm
  for (let i = 0; i < 4; i++) { const v = 0.9 - i * 0.055 + j(0.02); F.fold(-1.5 + j(0.2), v, 0.5 + 0.3 * i + j(0.4), v - 0.07 - 0.035 * i, 0.01, 0.0095, 0.62 - 0.06 * i, 0.1, 0.6); }
  for (let i = 0; i < 3; i++) { const v = 0.88 - i * 0.07 + j(0.02); F.fold(-1.7 + j(0.2), v, -3.6 - 0.3 * i + j(0.4), v - 0.09, -0.01, 0.0105, 0.55, 0.1, 0.6); }
  // the cap of the shoulder: two soft pulls
  F.fold(0.7, 0.97, 1.9, 0.86, 0.01, 0.014, 0.3); F.fold(2.6, 0.96, 1.7, 0.83, 0.01, 0.013, 0.26);
  // the crook of the elbow (front): creases that meet there and fan out round the outside
  for (let i = 0; i < 5; i++) { const k = i - 2; F.fold(-0.5 + j(0.3), e + k * 0.018, 1.9 + j(0.5), e + k * 0.062 + j(0.02), k * 0.004, 0.0085, 0.8 - 0.09 * Math.abs(k), 0.16, 0.55); }
  for (let i = 0; i < 4; i++) { const k = i - 1.5; F.fold(0.1 + j(0.3), e + k * 0.02, -2.0 + j(0.5), e + k * 0.07 + j(0.02), k * 0.004, 0.0085, 0.72, 0.16, 0.55); }
  // slack along the forearm, then the stack that rests on the cuff
  for (let i = 0; i < 4; i++) { const v = e - 0.12 - i * 0.055 + j(0.02), s = i & 1 ? 1 : -1, p = j(2) + (i & 1 ? 1.2 : -1.4); F.fold(p, v, p + s * (1.7 + R()), v - 0.05, 0.006 * s, 0.0085, 0.5, 0.25, 0.4); }
  for (let i = 0; i < 6; i++) { const v = 0.05 + i * 0.026 + j(0.008), p = i * 2.2 + j(1.2); F.fold(p, v, p + 2.6 + R(), v + (i & 1 ? 0.028 : -0.018), 0.004, 0.0068, 0.72 - 0.07 * i, 0.25, 0.35); }
  return F.shade(0.85, 85);
}
function torso(set: number): FoldMap {
  const F = new Field(224, 144, 1.07, 0.62), R = rand(171 + set * 53), j = (k: number): number => (R() - 0.5) * k;
  for (const s of [-1, 1]) {
    // front: from the armpit toward the breastbone and down toward the belly
    for (let i = 0; i < 4; i++) { const v = 0.8 - i * 0.04 + j(0.02); F.fold(s * (1.25 + j(0.1)), v, s * (0.55 - 0.08 * i + j(0.14)), v + 0.05 - 0.085 * i, -0.006 * i, 0.0125, 0.52 - 0.05 * i, 0.12, 0.65); }
    // the long hang from the chest to the hem
    F.fold(s * (0.62 + j(0.16)), 0.62, s * (0.44 + j(0.2)), 0.12, s * 0.012, 0.017, 0.42, 0.4, 0.3);
    F.fold(s * (1.1 + j(0.14)), 0.58, s * (0.92 + j(0.2)), 0.16, s * 0.014, 0.0155, 0.4, 0.4, 0.3);
    // the waist: cloth that sits down on the hip buckles into short folds from the side seam
    for (let i = 0; i < 5; i++) { const v = 0.4 - i * 0.062 + j(0.03); F.fold(s * (1.62 + j(0.16)), v + 0.015, s * (0.75 - 0.05 * (i % 2 ? 4 : 0) + j(0.25)), v - 0.045 + j(0.03), 0.01, 0.0125, 0.58, 0.14, 0.6); }
    // behind: from the armpit to the middle of the back, the shoulder blade, the small of the back
    for (let i = 0; i < 4; i++) { const v = 0.8 - i * 0.055 + j(0.02); F.fold(s * (1.85 + j(0.1)), v, s * (2.75 - 0.07 * i + j(0.15)), v + 0.04 - 0.055 * i, -0.008, 0.0135, 0.5 - 0.04 * i, 0.12, 0.65); }
    for (let i = 0; i < 5; i++) { const v = 0.44 - i * 0.06 + j(0.03); F.fold(s * (1.7 + j(0.2)), v + 0.03, s * (2.85 + (i & 1 ? 0.25 : -0.3) + j(0.2)), v - 0.03, -0.012, 0.0135, 0.56, 0.14, 0.55); }
    F.fold(s * (2.5 + j(0.1)), 0.7, s * (2.75 + j(0.2)), 0.36, s * 0.014, 0.018, 0.36, 0.4, 0.4);
  }
  // across the belly, off centre, and across the small of the back
  F.fold(-0.55 + j(0.3), 0.24, 0.5 + j(0.3), 0.19, -0.014, 0.013, 0.42, 0.35, 0.35); F.fold(0.7 + j(0.3), 0.14, -0.35 + j(0.3), 0.105, -0.012, 0.012, 0.42, 0.35, 0.35);
  F.fold(2.6, 0.34, 3.7, 0.31, -0.013, 0.014, 0.46, 0.35, 0.35); F.fold(3.6, 0.22, 2.7, 0.18, -0.013, 0.013, 0.42, 0.35, 0.35);
  return F.shade(0.95, 70);
}
function leg(set: number): FoldMap {
  const F = new Field(112, 256, 0.44, 0.88), R = rand(271 + set * 41), kn = FOLD_V.knee, j = (k: number): number => (R() - 0.5) * k;
  // whiskers: short folds out of the fork across the lap, and the pull under the seat behind
  for (let i = 0; i < 6; i++) { const v = 0.95 - i * 0.036 + j(0.01); F.fold(-1.35 + j(0.15), v, 0.85 - 0.1 * i + j(0.3), v + 0.04 - 0.032 * i, 0.004, 0.0098, 0.86 - 0.07 * i, 0.12, 0.6); }
  for (let i = 0; i < 4; i++) { const v = 0.94 - i * 0.045 + j(0.015); F.fold(-1.75 + j(0.15), v, -3.1 - 0.25 * i + j(0.3), v + 0.02 - 0.02 * i, -0.006, 0.0115, 0.78 - 0.07 * i, 0.12, 0.6); }
  // a long slack fold down the thigh
  F.fold(0.55 + j(0.4), 0.8, 0.95 + j(0.4), kn + 0.09, 0.012, 0.015, 0.6, 0.35, 0.35); F.fold(-2.5 + j(0.4), 0.78, -2.2 + j(0.4), kn + 0.1, 0.012, 0.0145, 0.55, 0.35, 0.35);
  // behind the knee they meet; over the kneecap two pulls from the sides
  for (let i = 0; i < 6; i++) { const k = i - 2.5, s = i & 1 ? 1 : -1; F.fold(PI + s * 0.35 + j(0.2), kn - 0.005 + k * 0.015, PI + s * (2.05 + j(0.5)), kn + k * 0.04 + j(0.01), 0.003 * k, 0.0085, 0.82 - 0.07 * Math.abs(k), 0.16, 0.55); }
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) F.fold(s * (1.5 + j(0.2)), kn - 0.03 + 0.035 * i, s * (0.25 + j(0.25)), kn + 0.045 - 0.055 * i + (i === 1 ? 0.03 : 0) + j(0.01), 0.004, 0.0085, 0.55, 0.2, 0.55);
  // slack down the shin, then the stack that sits on the shoe
  for (let i = 0; i < 5; i++) { const v = kn - 0.09 - i * 0.045 + j(0.015), s = i & 1 ? 1 : -1, p = j(1.6) + (i & 1 ? -1 : 1.2); F.fold(p, v, p + s * (1.5 + R()), v - 0.035, 0.006 * s, 0.0095, 0.46, 0.25, 0.4); }
  for (let i = 0; i < 9; i++) { const v = 0.02 + i * 0.0175 + j(0.006), p = i * 2.1 + j(1.2); F.fold(p, v, p + 2.8 + R(), v + (i & 1 ? 0.02 : -0.013), 0.004, 0.0078, 0.85 - 0.06 * i, 0.25, 0.35); }
  return F.shade(0.85, 80);
}

const maps = new Map<string, FoldMap>();
/** the fold map of a part (built on first use, about 2 to 5 ms each) */
export function foldMap(part: FoldPart, set: number): FoldMap {
  const k = part + set; let m = maps.get(k);
  if (!m) { m = part === 'sleeve' ? sleeve(set) : part === 'torso' ? torso(set) : leg(set); maps.set(k, m); }
  return m;
}
/** bilinear read; phi in radians (wraps), v 0..1 up */
export function foldAt(m: FoldMap, phi: number, v: number): number {
  const { w, h, d } = m, x = (phi / (2 * PI) + 0.5) * w - 0.5, y = (v < 0 ? 0 : v > 1 ? 1 : v) * h - 0.5;
  const xf = Math.floor(x), yf = Math.floor(y), fx = x - xf, fy = y - yf;
  const x0 = ((xf % w) + w) % w, x1 = x0 + 1 === w ? 0 : x0 + 1, y0 = (yf < 0 ? 0 : yf) * w, y1 = (yf + 1 >= h ? h - 1 : yf + 1) * w;
  const a = d[y0 + x0] + (d[y0 + x1] - d[y0 + x0]) * fx, b = d[y1 + x0] + (d[y1 + x1] - d[y1 + x0]) * fx;
  return a + (b - a) * fy;
}
/** 1 = on; the sheet and the timing test turn it off to compare */
export const foldDebug = { on: true };
