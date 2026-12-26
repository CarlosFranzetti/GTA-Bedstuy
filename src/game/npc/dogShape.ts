/**
 * NPCMIND: a dog as a handful of tapered tubes (barrel, neck, skull and muzzle, four jointed legs, ears, tail), in the frame the props use:
 * feet on y = 0, looking along -z. About 730 triangles. Three builds, and a walk made of `PHASES` still poses, so the whole dog is
 * copied into the props mesh like any other thing people carry. Phase 0 stands.
 */
export const PHASES = 8;
type P = readonly [x: number, y: number, z: number, rw: number, rh: number];
type RGB = readonly [number, number, number];
const hex = (h: string, k = 1): RGB => { const n = parseInt(h.slice(1), 16), l = (v: number): number => Math.pow(v / 255, 2.2) * k; return [l(n >> 16), l((n >> 8) & 255), l(n & 255)]; };

const BUILDS = [
  { scale: 1, leg: 1, barrel: 1.12, muzzle: 0.86, flop: true, tail: 0 }, // a medium street mutt
  { scale: 0.62, leg: 0.72, barrel: 1.2, muzzle: 0.68, flop: false, tail: 1 }, // a small terrier
  { scale: 1.03, leg: 1.04, barrel: 1.05, muzzle: 0.98, flop: false, tail: 0 }, // a big lean shepherd
] as const;
/** coat, the paler underside and muzzle, the ears and back */
const COATS: ReadonlyArray<readonly [string, string, string]> = [['#8a6340', '#c9a878', '#5b3d27'], ['#2f2a27', '#6e5138', '#1d1a19'], ['#cbb691', '#e4d7bd', '#a48a62'], ['#8f8a84', '#c9c5bd', '#5f5b57'], ['#5f4330', '#a8835c', '#382619'], ['#b5743c', '#e0c49c', '#8a5228']];
const COLLARS = ['#8d2f2a', '#2f4d6b', '#3c5a3c', '#c08a2c'];

export interface DogShape { pos: Float32Array; nrm: Float32Array; col: Float32Array; n: number }

export function dogShape(seed: number, phase: number): DogShape {
  const b = BUILDS[seed % 3], c = COATS[(seed >> 1) % COATS.length], coat = hex(c[0]), pale = hex(c[1]), dark = hex(c[2]);
  const pos: number[] = [], nrm: number[] = [], col: number[] = [];
  const tri = (v: ReadonlyArray<readonly number[]>, n: ReadonlyArray<readonly number[]>, k: ReadonlyArray<RGB>): void => { for (let i = 0; i < 3; i++) { pos.push(v[i][0] * b.scale, v[i][1] * b.scale, v[i][2] * b.scale); nrm.push(n[i][0], n[i][1], n[i][2]); col.push(k[i][0], k[i][1], k[i][2]); } };
  /** a tube along points in the y-z plane (x carried along): `paint(ring, up)` colours a corner, `up` running from -1 (belly) to 1 (back) */
  const tube = (pts: readonly P[], sides: number, paint: (ring: number, up: number) => RGB): void => {
    const V: number[][][] = [], N: number[][][] = [], K: RGB[][] = [];
    let py = 0, pz = 0;
    pts.forEach((p, i) => {
      const q0 = pts[Math.max(0, i - 1)], q1 = pts[Math.min(pts.length - 1, i + 1)], ty = q1[1] - q0[1], tz = q1[2] - q0[2], l = Math.hypot(ty, tz) || 1;
      let ny = -tz / l, nz = ty / l; if (i === 0 ? ny < 0 : ny * py + nz * pz < 0) { ny = -ny; nz = -nz; } // a ring never flips against the one before it
      py = ny; pz = nz;
      const v: number[][] = [], n: number[][] = [], k: RGB[] = [];
      for (let s = 0; s < sides; s++) {
        const a = (s / sides) * Math.PI * 2, cx = Math.cos(a), sy = Math.sin(a), ax = cx / Math.max(p[3], 1e-3), ay = sy / Math.max(p[4], 1e-3), al = Math.hypot(ax, ay) || 1;
        v.push([p[0] + cx * p[3], p[1] + sy * p[4] * ny, p[2] + sy * p[4] * nz]); n.push([ax / al, (ay / al) * ny, (ay / al) * nz]); k.push(paint(i, sy));
      }
      V.push(v); N.push(n); K.push(k);
    });
    // which way round the corners run depends on the direction of the tube, so each tube checks its own first face
    const at = (i: number, s: number): [number[], number[], RGB] => [V[i][s % sides], N[i][s % sides], K[i][s % sides]];
    for (let i = 0; i + 1 < pts.length; i++) for (let s = 0; s < sides; s++) {
      const A = at(i, s), B = at(i, s + 1), C = at(i + 1, s + 1), D = at(i + 1, s);
      for (const T of [[A, B, C], [A, C, D]]) {
        const [p, q, r] = T.map((t) => t[0]), u = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], w = [r[0] - p[0], r[1] - p[1], r[2] - p[2]];
        const f = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], m = T[0][1], o = T[1][1], e = T[2][1];
        const out = f[0] * (m[0] + o[0] + e[0]) + f[1] * (m[1] + o[1] + e[1]) + f[2] * (m[2] + o[2] + e[2]) >= 0, O = out ? T : [T[0], T[2], T[1]];
        tri(O.map((t) => t[0]), O.map((t) => t[1]), O.map((t) => t[2]));
      }
    }
  };
  const drop = (1 - b.leg) * 0.34, Y = (y: number): number => y - drop, w = b.barrel, g = b.muzzle;
  const fur = (_: number, up: number): RGB => (up < -0.55 ? pale : up > 0.75 ? dark : coat);
  // barrel: rump, tucked waist, deep chest
  tube([[0, Y(0.5), 0.345, 0.012, 0.012], [0, Y(0.5), 0.32, 0.066 * w, 0.075], [0, Y(0.49), 0.23, 0.092 * w, 0.105], [0, Y(0.49), 0.08, 0.082 * w, 0.092], [0, Y(0.47), -0.07, 0.1 * w, 0.125], [0, Y(0.465), -0.19, 0.106 * w, 0.142], [0, Y(0.49), -0.28, 0.08 * w, 0.112], [0, Y(0.51), -0.32, 0.02, 0.03]], 9, fur);
  tube([[0, Y(0.52), -0.2, 0.078, 0.1], [0, Y(0.62), -0.29, 0.064, 0.078], [0, Y(0.71), -0.355, 0.056, 0.062]], 8, fur);
  tube([[0, Y(0.63), -0.305, 0.072, 0.084], [0, Y(0.655), -0.323, 0.07, 0.081]], 8, () => hex(COLLARS[seed % 4]));
  // skull, brow, muzzle, nose
  const m = (z: number): number => -0.475 + (z + 0.475) * g;
  tube([[0, Y(0.735), -0.315, 0.012, 0.012], [0, Y(0.74), -0.34, 0.056, 0.056], [0, Y(0.745), -0.405, 0.066, 0.064], [0, Y(0.732), -0.455, 0.056, 0.054], [0, Y(0.712), m(-0.5), 0.038, 0.038], [0, Y(0.703), m(-0.58), 0.032, 0.031], [0, Y(0.702), m(-0.612), 0.022, 0.022], [0, Y(0.702), m(-0.618), 0.002, 0.002]], 8, (i, up) => (i >= 4 ? (up > 0.7 ? coat : pale) : fur(i, up)));
  const black = hex('#141212');
  tube([[0, Y(0.716), m(-0.6), 0.004, 0.004], [0, Y(0.716), m(-0.608), 0.016, 0.012], [0, Y(0.714), m(-0.628), 0.012, 0.009], [0, Y(0.713), m(-0.632), 0.001, 0.001]], 5, () => black);
  for (const x of [-1, 1]) {
    tube([[x * 0.046, Y(0.752), -0.448, 0.002, 0.002], [x * 0.047, Y(0.75), -0.459, 0.009, 0.009], [x * 0.043, Y(0.748), -0.468, 0.002, 0.002]], 5, () => black);
    if (b.flop) tube([[x * 0.05, Y(0.79), -0.375, 0.016, 0.008], [x * 0.072, Y(0.775), -0.38, 0.012, 0.03], [x * 0.08, Y(0.72), -0.39, 0.009, 0.032], [x * 0.076, Y(0.672), -0.397, 0.004, 0.012]], 5, () => dark);
    else tube([[x * 0.042, Y(0.775), -0.37, 0.026, 0.016], [x * 0.047, Y(0.825), -0.368, 0.016, 0.01], [x * 0.05, Y(0.868), -0.372, 0.002, 0.002]], 5, () => dark);
  }
  // legs: a trot, so opposite corners move together; the foot that swings forward is lifted
  const ph = phase === 0 ? null : ((phase - 1) / (PHASES - 1)) * Math.PI * 2;
  const leg = (x: number, hind: boolean): void => {
    const a = ph === null ? (hind ? 0 : 0) : Math.sin(ph + ((x > 0) === hind ? 0 : Math.PI)), lift = ph === null ? 0 : Math.max(0, Math.cos(ph + ((x > 0) === hind ? 0 : Math.PI))) * 0.05;
    const top = Y(hind ? 0.47 : 0.44), z0 = hind ? 0.235 : -0.2;
    const j: P[] = hind
      ? [[x * 0.05, top, z0, 0.035, 0.05], [x * 0.062, top - 0.09, z0 - 0.02, 0.04, 0.062], [x * 0.064, top - 0.2 * b.leg, z0 - 0.045, 0.028, 0.036], [x * 0.062, top - 0.315 * b.leg, z0 + 0.05, 0.017, 0.02], [x * 0.062, 0.05, z0 + 0.02, 0.016, 0.018], [x * 0.062, 0.022, z0 - 0.005, 0.023, 0.022], [x * 0.062, 0.018, z0 - 0.045, 0.014, 0.012]]
      : [[x * 0.055, top, z0, 0.03, 0.045], [x * 0.066, top - 0.1, z0 + 0.012, 0.032, 0.042], [x * 0.066, top - 0.2 * b.leg, z0 + 0.012, 0.022, 0.026], [x * 0.064, 0.09, z0, 0.016, 0.018], [x * 0.064, 0.04, z0 - 0.006, 0.017, 0.018], [x * 0.064, 0.022, z0 - 0.02, 0.023, 0.021], [x * 0.064, 0.018, z0 - 0.055, 0.014, 0.012]];
    tube(j.map(([px, py, pz, rw, rh], i): P => { const d = (top - py) / (top || 1); return [px, py + lift * d * d, pz - a * 0.115 * b.leg * d, rw, rh]; }), 6, (i) => (i >= 4 ? pale : coat));
  };
  leg(1, false); leg(-1, false); leg(1, true); leg(-1, true);
  if (b.tail === 1) tube([[0, Y(0.54), 0.3, 0.022, 0.022], [0, Y(0.62), 0.345, 0.018, 0.018], [0, Y(0.69), 0.335, 0.004, 0.004]], 5, () => coat);
  else tube([[0, Y(0.53), 0.31, 0.026, 0.026], [0, Y(0.51), 0.4, 0.024, 0.026], [0, Y(0.49), 0.48, 0.02, 0.024], [0, Y(0.53), 0.56, 0.004, 0.006]], 5, (_, up) => (up < 0 ? pale : dark));
  return { pos: new Float32Array(pos), nrm: new Float32Array(nrm), col: new Float32Array(col), n: pos.length / 3 };
}
/** where the lead is clipped on, in the dog's own frame */
export function collarOf(seed: number): { y: number; z: number } { const b = BUILDS[seed % 3]; return { y: (0.7 - (1 - b.leg) * 0.34) * b.scale, z: -0.29 * b.scale }; }
