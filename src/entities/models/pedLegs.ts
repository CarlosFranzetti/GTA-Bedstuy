/**
 * Trouser legs as a cut garment (PEOPLE4). The decimated MakeHuman legs are a handful of irregular rings (thigh swell, knee, calf, ankle), which under
 * a cloth offset read as two balloons fused into one bag. For every person in trousers the legs of the skin are cut away from just below the crotch
 * and replaced by one clean tube per leg: an elliptical section, one straight taper from the seat to the hem (no swell, no pinch, no calf), two
 * columns with daylight between them, and a hem with a real edge (a cuff lip standing proud of the leg, a flat step, a hard-shaded wall).
 * The tube takes its UVs in the thigh and shin tiles of the skin atlas with ONE mapping for every LOD, so the one baked map fits all three.
 * Bare legs (shorts, skirts, dresses) keep the base mesh.
 */
import { frameOf } from './pedFrame';
import type { MhLod, MhShape } from './pedMesh';
import type { PedSpec } from '@/textures/painters/ped';
import type { BodyType } from './pedBodyTypes';
import { SK_TILES } from '@/textures/painters/pedSkinPaint';
import { cutSegments } from './pedCuts';
import { edgeSkin, seatPanel, splitBy, type EdgePt } from './pedSeat';

export type LegDetail = 'hi' | 'mid' | 'far';
export const COVERED_LEGS: ReadonlyArray<PedSpec['bottom']['kind']> = ['jeans', 'trousers', 'cargo', 'sweats', 'leggings'];
export const isCoveredLeg = (k: PedSpec['bottom']['kind']): boolean => COVERED_LEGS.includes(k);

/** what the shoes need to know about the trouser legs they stand under (per shape, spec and LOD) */
export interface LegTube {
  /** axis x of the left leg (negative) and right leg (positive); z of the axis at the hem; hem half extents; height of the hem's lower edge */
  xL: number; xR: number; cz: number; rx: number; rz: number; yHem: number; /** the seat fold (crotch) and the knee: the stations the leg's taper is measured between */ ySeat: number; yKnee: number;
}

const TAU = Math.PI * 2, U_SCALE = 0.9;
const sstep = (a: number, b: number, x: number): number => { const t = Math.min(1, Math.max(0, (x - a) / (b - a || 1e-6))); return t * t * (3 - 2 * t); };
const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
const gauss = (d: number, s: number): number => Math.exp(-(d * d) / (s * s));

/**
 * BODY5 (24 Dec, owner: "the human form"): a trouser leg is not a tube. Each cut is a profile of the leg's width as a share of its width at the seat:
 * mid thigh, knee, calf, hem (`size` = the seat's width against the measured thigh). Depth tapers less than width (CUT_DEPTH), the calf stands back a little.
 */
export interface Cut { size: number; mid: number; knee: number; calf: number; hem: number }
const C = (size: number, mid: number, knee: number, calf: number, hem: number): Cut => ({ size, mid, knee, calf, hem });
export const CUTS: Record<string, Cut> = {
  // by kind: jeans are straight, trousers straight with a little more cloth, cargo are work trousers, sweats relaxed, leggings follow the leg
  jeans: C(1.05, 0.88, 0.75, 0.75, 0.67), trousers: C(1.07, 0.9, 0.77, 0.76, 0.69), cargo: C(1.15, 0.95, 0.86, 0.85, 0.77), sweats: C(1.13, 0.93, 0.81, 0.8, 0.67), leggings: C(0.95, 0.82, 0.64, 0.68, 0.48),
  // the cuts inside a kind (kind:cut): slim, relaxed, wide, work, jogger, flare, crop
  'jeans:slim': C(0.98, 0.85, 0.68, 0.69, 0.55), 'jeans:baggy': C(1.2, 0.98, 0.93, 0.91, 0.87), 'jeans:crop': C(0.99, 0.86, 0.7, 0.72, 0.6), 'jeans:flare': C(1.01, 0.85, 0.69, 0.71, 0.92),
  'trousers:slim': C(0.99, 0.86, 0.69, 0.69, 0.57), 'trousers:straight': C(1.09, 0.91, 0.8, 0.79, 0.73), 'trousers:patch': C(1.12, 0.94, 0.85, 0.83, 0.76), 'trousers:flare': C(1.01, 0.86, 0.71, 0.73, 0.92),
  'sweats:cuffed': C(1.11, 0.93, 0.78, 0.76, 0.52), 'sweats:stripe': C(1.09, 0.91, 0.79, 0.77, 0.63), 'cargo:pocket': C(1.16, 0.96, 0.88, 0.86, 0.78), 'cargo:patch': C(1.14, 0.94, 0.84, 0.82, 0.73),
};
/** the profile of a bottom (a `fit: 'wide'` garment is cut wide whatever its kind) */
export const cutOf = (b: PedSpec['bottom']): Cut => (b.fit === 'wide' ? CUTS['jeans:baggy'] : CUTS[`${b.kind}:${b.cut}`] ?? CUTS[b.kind] ?? CUTS.jeans);
/** how much of the width's taper the depth takes */
const CUT_DEPTH = 0.75;
/** the hem's lower edge above the ground (7 cm: the shoe shows 6 to 8 cm below it from the game camera), the cuff lip's height and how far it stands proud of the leg */
export const HEM_Y = 0.07, CUFF_H = 0.03, CUFF_OUT = 0.008;
/** a cropped leg's cloth ends this far above HEM_Y; below it an ankle tube (sock or skin, painted) runs down to the shoe */
export const CROP_UP = 0.085;
/** How far above (+) or below (-) HEM_Y the leg's cloth ends: cropped by design, or a pair that does not fit (WEAR2). The painter uses the same number. */
export const hemLift = (b: PedSpec['bottom']): number => (b.cut === 'crop' ? CROP_UP : b.off === 'short' ? 0.062 : b.off === 'bunched' ? -0.022 : 0);
/** the thigh never exceeds this share of the hip width (the extra mass of a heavy build goes to the seat and the belly) */
export const THIGH_OF_HIP = 0.55;

/** a growing mesh with explicit normals: separate strips give the hard edges, rows inside one strip are smooth */
export class StripMesh {
  pos: number[] = []; nrm: number[] = []; uv: number[] = []; jnt: number[] = []; wgt: number[] = []; idx: number[] = [];
  vertex(p: [number, number, number], n: [number, number, number], uv: [number, number], j: number[], w: number[]): number {
    const l = Math.hypot(n[0], n[1], n[2]) || 1;
    this.pos.push(p[0], p[1], p[2]); this.nrm.push(n[0] / l, n[1] / l, n[2] / l); this.uv.push(uv[0], uv[1]);
    for (let k = 0; k < 4; k++) { this.jnt.push(j[k] ?? 0); this.wgt.push(w[k] ?? 0); }
    return this.pos.length / 3 - 1;
  }
  get count(): number { return this.pos.length / 3; }
}
export interface Row {
  y: number; rx: number; rz: number; cx: number; cz: number;
  /** vertical part of the normal (0 = a wall, +1 = faces up, -1 = faces down) */
  up: number;
  /** superellipse exponent of the section (2 = ellipse; higher = a rounder rectangle, for the seat and the waist) */
  pw?: number;
}
interface StripOpts { seg: number; mir: number; uv: (u: number, row: number) => [number, number]; skin: (y: number) => { j: number[]; w: number[] } }
/** one strip of elliptical rows. Angle u runs 0..1 from the seam on the inner side of the leg through the front (u = 0.25), the outside, the back, back to the inside. */
export function addStrip(m: StripMesh, rows: Row[], o: StripOpts): void {
  const base = m.count, S = o.seg + 1;
  rows.forEach((r, i) => {
    const sk = o.skin(r.y);
    for (let j = 0; j <= o.seg; j++) {
      const u = j / o.seg, a = u * TAU, c = Math.cos(a), s = Math.sin(a);
      const nx = o.mir * c / Math.max(1e-4, r.rx), nz = -s / Math.max(1e-4, r.rz), nl = Math.hypot(nx, nz) || 1;
      const k = Math.sqrt(Math.max(0, 1 - r.up * r.up));
      const pe = 2 / (r.pw ?? 2), cc = Math.sign(c) * Math.pow(Math.abs(c), pe), ss = Math.sign(s) * Math.pow(Math.abs(s), pe);
      m.vertex([r.cx + o.mir * r.rx * cc, r.y, r.cz - r.rz * ss], [(nx / nl) * k, r.up, (nz / nl) * k], o.uv(u, i), sk.j, sk.w);
    }
  });
  // winding: faces point along the analytic normals (checked on the first quad)
  const quad = (a: number, b: number, c: number, d: number, flip: boolean): void => { if (flip) m.idx.push(a, c, b, b, c, d); else m.idx.push(a, b, c, b, d, c); };
  let flip = false;
  if (rows.length > 1) {
    const p = (v: number): number[] => [m.pos[v * 3], m.pos[v * 3 + 1], m.pos[v * 3 + 2]], j = Math.floor(o.seg / 8) + 0, a = base + j, b = a + 1, c = base + S + j;
    const A = p(a), B = p(b), C = p(c), e1 = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], e2 = [C[0] - A[0], C[1] - A[1], C[2] - A[2]];
    const gn = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
    // front-face normal of (a, b, c) is e1 x e2; compare with the stored vertex normal at a
    flip = gn[0] * m.nrm[a * 3] + gn[1] * m.nrm[a * 3 + 1] + gn[2] * m.nrm[a * 3 + 2] < 0;
  }
  for (let i = 0; i + 1 < rows.length; i++) for (let j = 0; j < o.seg; j++) { const a = base + i * S + j; quad(a, a + 1, a + S, a + S + 1, flip); }
}

/** the vertex arrays of a LOD after the legs were replaced: nothing but what is still referenced */
function compact(pos: Float32Array, nrm: Float32Array, uv: Float32Array, jnt: Uint16Array, wgt: Float32Array, idx: Uint32Array, delta?: Float32Array): MhLod {
  const n = pos.length / 3, map = new Int32Array(n).fill(-1);
  let m = 0;
  for (let i = 0; i < idx.length; i++) if (map[idx[i]] < 0) map[idx[i]] = m++;
  const P = new Float32Array(m * 3), N = new Float32Array(m * 3), U = new Float32Array(m * 2), J = new Uint16Array(m * 4), W = new Float32Array(m * 4), I = new Uint32Array(idx.length), D = delta ? new Float32Array(m * 3) : undefined;
  for (let i = 0; i < n; i++) {
    const o = map[i]; if (o < 0) continue;
    if (D && i * 3 < delta!.length) D.set(delta!.subarray(i * 3, i * 3 + 3), o * 3);
    P.set(pos.subarray(i * 3, i * 3 + 3), o * 3); N.set(nrm.subarray(i * 3, i * 3 + 3), o * 3); U.set(uv.subarray(i * 2, i * 2 + 2), o * 2); J.set(jnt.subarray(i * 4, i * 4 + 4), o * 4); W.set(wgt.subarray(i * 4, i * 4 + 4), o * 4);
  }
  for (let i = 0; i < idx.length; i++) I[i] = map[idx[i]];
  return { position: P, normal: N, uv: U, joints: J, weights: W, index: I, ...(D ? { faceDelta: D } : {}) };
}

const legWeight = (L: MhLod, i: number): number => { let t = 0; for (let k = 0; k < 4; k++) if (L.joints[i * 4 + k] >= 8) t += L.weights[i * 4 + k]; return t; };
const wsumAt = (L: MhLod, i: number, set: readonly number[]): number => { let t = 0; for (let k = 0; k < 4; k++) if (set.includes(L.joints[i * 4 + k])) t += L.weights[i * 4 + k]; return t; };

/** the u / v of a chart: thigh above the knee, shin below; the same mapping on every LOD (u is the angle, v the height inside a FIXED range) */
function tileUv(rect: { x: number; y: number; w: number; h: number }, u: number, ft: number): [number, number] {
  // u runs 0..1 round the leg; the tile keeps its last tenth free for the triangles of the thigh stub that straddle the seam
  const px = rect.x + 0.5 + Math.min(1, Math.max(0, u * U_SCALE)) * (rect.w - 1), py = rect.y + 0.5 + (1 - Math.min(1, Math.max(0, ft))) * (rect.h - 1);
  return [px / 512, 1 - py / 512];
}

/** BODY8: the first row (px) of the pelvis tile that the seat panel may use: below the rows of the body above height y (the tile maps height to rows, one line for every level: read off the close level) */
function seatRow(s: MhShape, y: number): number {
  const H = s.lods.hi, R = SK_TILES.pelvis; let n = 0, sy = 0, sr = 0, syy = 0, syr = 0;
  for (let i = 0; i < H.position.length / 3; i++) {
    const px = H.uv[i * 2] * 512, py = (1 - H.uv[i * 2 + 1]) * 512; if (px < R.x || px > R.x + R.w || py < R.y || py > R.y + R.h) continue;
    const h = H.position[i * 3 + 1], r = py - R.y; n++; sy += h; sr += r; syy += h * h; syr += h * r;
  }
  const den = n * syy - sy * sy; if (n < 4 || Math.abs(den) < 1e-9) return 40;
  const k = (n * syr - sy * sr) / den; return Math.min(72, Math.max(3, (sr - k * sy) / n + k * y + 8));
}

/**
 * Replace the legs of a dressed LOD by cut trousers. `pos` / `nrm` are the dressed (body type applied) positions and normals of `L`; the result has its own arrays.
 * The seat is the crotch: nothing below it is wider than the tube there.
 */
export function legTubes(s: MhShape, spec: PedSpec, L: MhLod, pos: Float32Array, nrm: Float32Array, bt: BodyType, legK: number, detail: LegDetail, yHem: number, delta?: Float32Array): { lod: MhLod; tube: LegTube } {
  const R = s.rig, lm = s.landmarks, K = lm.crownY / 1.78, cut = cutOf(spec.bottom);
  const hipX = Math.abs(R.hipL[0]) * legK, kneeY = R.kneeL[1], anY = lm.ankleY, hipY = R.hipL[1], n = pos.length / 3;
  // the seat fold: the lowest point between the legs of the base mesh (where the thighs part)
  let crotchY = Infinity;
  for (let i = 0; i < n; i++) { const y = L.position[i * 3 + 1]; if (y > kneeY + 0.12 * K && y < hipY && Math.abs(L.position[i * 3]) < 0.016 && legWeight(L, i) > 0.4) crotchY = Math.min(crotchY, y); }
  if (!isFinite(crotchY)) crotchY = hipY - 0.17 * K;
  const ySeat = crotchY, lift = hemLift(spec.bottom), crop = Math.max(0, lift), yh = HEM_Y + lift;
  // measured thigh of the base shape near the seat (its own rings), the hip width of the dressed body
  const rs = [...s.legRings.thigh, ...s.legRings.shin].filter((r) => r).sort((p, q) => p[0] - q[0]);
  const ringAt = (y: number): number[] => { let i = 1; while (i < rs.length - 1 && rs[i][0] < y) i++; const A = rs[i - 1], B = rs[i], t = Math.min(1, Math.max(0, (y - A[0]) / Math.max(1e-6, B[0] - A[0]))); return [0, 1, 2, 3, 4].map((k) => (A[k] ?? 0) * (1 - t) + (B[k] ?? 0) * t); };
  const th = ringAt(ySeat - 0.08 * K), an = ringAt(anY + 0.06);
  // the hip half width of the shape (its own pelvis rings) with the body type's hips: the heavier builds carry that mass in the seat, not in the thigh
  const hipHalf = Math.max(...s.hipRings.map((r) => r[1])) * Math.max(1, bt.hips) * 1.12;
  const cx = hipX, gapMin = 0.0175;
  let rxS = ((th[1] + th[3] * 0.9) / 2) * cut.size * (1 + (bt.legs - 1) * 0.7);
  // the legs part at the crotch and are 3.5 cm apart by the knee
  rxS = Math.min(rxS, cx - 0.006, (cx - gapMin) / cut.knee, (cx - gapMin) / cut.mid + 0.008, THIGH_OF_HIP * hipHalf);
  const rzS = Math.max(rxS * 1.06, Math.min(th[3] * 0.95 * cut.size, rxS * 1.22));
  const czS = th[2], czA = an[2];
  // the profile: straight segments between the stations (the rows of the tubes sit on or near them, the same on every level of detail)
  const yMid = lerp(ySeat, kneeY, 0.5), yCalf = lerp(kneeY, yh, 0.27);
  const sts: Array<[number, number]> = [[ySeat, 1], [yMid, cut.mid], [kneeY, cut.knee], [yCalf, cut.calf], [yh, cut.hem]];
  const radius = (y: number): number => { if (y >= ySeat) return 1; for (let i = 1; i < sts.length; i++) if (y >= sts[i][0]) return lerp(sts[i][1], sts[i - 1][1], (y - sts[i][0]) / (sts[i - 1][0] - sts[i][0])); return cut.hem; };
  const depth = (y: number): number => 1 - (1 - radius(y)) * CUT_DEPTH;
  // WEAR2: too long a leg stacks on the shoe: the rows low on the shin stand out in a fold (no extra rows)
  const fold = (y: number): number => (spec.bottom.off === 'bunched' && y < yCalf - 0.01 && y > yh + 0.02 ? 0.012 : 0);
  const czAt = (y: number): number => lerp(czS, czA, Math.min(1, Math.max(0, (ySeat - y) / (ySeat - anY)))) + 0.009 * K * gauss(y - yCalf, 0.075 * K);
  // BODY8: everything of the skin below the top edge of the seat panel goes (cut clean along that height), the arms and, for the far level, the feet stay
  const footCut = anY + 0.035, ySt = ySeat - 0.02, yPanel = Math.max(yHem + 0.03, ySeat + 0.11 * K), notArm = (i: number): boolean => wsumAt(L, i, [4, 5, 6, 7]) < 0.3;
  const isFoot = (i: number): boolean => pos[i * 3 + 1] < footCut;
  const hgt = new Float32Array(n); for (let i = 0; i < n; i++) hgt[i] = pos[i * 3 + 1] - yPanel;
  const body: MhLod = { ...L, position: pos, normal: nrm };
  const cutBody = splitBy(body, hgt, (a, b, c) => notArm(a) && notArm(b) && notArm(c) && !(isFoot(a) && isFoot(b) && isFoot(c)), delta);
  const B = cutBody.L, nB = B.position.length / 3, rest: number[] = [];
  for (let t = 0; t < cutBody.side.length; t++) if (cutBody.side[t] >= 0) rest.push(B.index[t * 3], B.index[t * 3 + 1], B.index[t * 3 + 2]);
  const chartTop = hipY + 0.08;
  // BODY4: the trousers follow the person's hips (pedFrame): the outer side of each tube moves, the inner edge and the leg joints stay
  const hipD = (frameOf(spec).hip - 1) * (cx + rxS);
  // rows of the tubes
  const seg = detail === 'hi' ? 12 : detail === 'mid' ? 8 : 5, cuffTop = yh + CUFF_H;
  const thighY = detail === 'hi' ? [ySt, lerp(ySt, yMid, 0.5), yMid, kneeY + 0.055, kneeY] : detail === 'mid' ? [ySt, yMid, kneeY] : [ySt, kneeY];
  const shinY = detail === 'hi' ? [kneeY, yCalf, lerp(yCalf, cuffTop, 0.5), cuffTop] : detail === 'mid' ? [kneeY, yCalf, cuffTop] : [kneeY, yh];
  const out = new StripMesh();
  // BODY5: from the knee up the leg follows the person's own thigh front and back (measured on the body before it is cut), fading to the cut at the knee: seat, thigh, knee read as one line
  const thighAt = (y: number, side: number): { zF: number; zB: number } | null => {
    let zF = Infinity, zB = -Infinity;
    for (let i = 0; i < n; i++) { if (Math.abs(pos[i * 3 + 1] - y) > 0.03 || pos[i * 3] * side <= 0 || legWeight(L, i) < 0.5) continue; zF = Math.min(zF, pos[i * 3 + 2]); zB = Math.max(zB, pos[i * 3 + 2]); }
    return zB > zF ? { zF, zB } : null;
  };
  const thighSt = [ySeat - 0.03, yMid] as const, thighZ = { '-1': thighSt.map((y) => thighAt(y, -1)), '1': thighSt.map((y) => thighAt(y, 1)) };
  const rowOf = (side: -1 | 1, y: number, grow = 0): Row => {
    const k = radius(y);
    grow += fold(y);
    // narrower hips narrow the whole leg's outer side (so it still tapers); wider ones fill the seat only
    const d = hipD * (hipD < 0 ? 1 : sstep(kneeY + 0.06, ySt, y)) / 2;
    // PEOPLE8, BODY8: over the last hand's breadth the inner edge grows toward the middle and all but meets the other leg at the seat, so the fork is a narrow arch, not a flat bar
    const inn = Math.max(0, cx - rxS * k - grow - 0.003) * 0.62 * sstep(ySeat - 0.17, ySt, y);
    const r: Row = { y, rx: rxS * k + grow + d + inn / 2, rz: rzS * depth(y) + grow, cx: side * (cx + d - inn / 2), cz: czAt(y), up: 0 };
    if (y > kneeY) {
      const [a, b] = thighZ[side < 0 ? '-1' : '1'];
      const m = y < thighSt[1] ? b : a && b ? { zF: lerp(b.zF, a.zF, sstep(thighSt[1], thighSt[0], y)), zB: lerp(b.zB, a.zB, sstep(thighSt[1], thighSt[0], y)) } : b;
      if (m) {
        const w = y >= thighSt[1] ? lerp(0.35, 0.6, sstep(thighSt[1], ySt, y)) : 0.35 * sstep(kneeY, thighSt[1], y);
        const f = r.cz - r.rz, bk = r.cz + r.rz, nb = Math.max(bk, lerp(bk, m.zB + 0.006 + grow, w)), nf = Math.min(f, lerp(f, m.zF - 0.004 - grow, w * 0.6));
        r.rz = (nb - nf) / 2; r.cz = (nb + nf) / 2;
      }
    }
    return r;
  };
  const edge: [EdgePt[], EdgePt[]] = [[], []];
  for (const side of [-1, 1] as const) {
    const ax = side * cx, mir = side < 0 ? 1 : -1, b0 = side < 0 ? 8 : 10, b1 = b0 + 1;
    const skin = (y: number): { j: number[]; w: number[] } => {
      const w1 = sstep(kneeY + 0.05, kneeY - 0.05, y);
      return { j: [b0, b1, 1, 0], w: [1 - w1, w1, 0, 0] };
    };
    const row = (y: number, grow = 0, up = 0): Row => ({ ...rowOf(side, y, grow), up });
    // slope of the wall: a narrowing leg leans its normal down a little, a flaring one up
    const wall = (ys: number[], grow = 0): Row[] => ys.map((y) => ({ ...row(y, grow), up: Math.max(-0.3, Math.min(0.3, rxS * (radius(y + 0.02) - radius(y - 0.02)) / 0.04)) }));
    const e0 = out.count;
    addStrip(out, wall(thighY), { seg, mir, skin, uv: (u, i) => tileUv(SK_TILES.thigh, u, (thighY[i] - kneeY) / (chartTop - kneeY)) });
    for (let j = 0; j <= seg; j++) { const v = e0 + j, q = out; edge[side < 0 ? 0 : 1].push({ p: [q.pos[v * 3], q.pos[v * 3 + 1], q.pos[v * 3 + 2]], n: [q.nrm[v * 3], q.nrm[v * 3 + 1], q.nrm[v * 3 + 2]], uv: [q.uv[v * 2], q.uv[v * 2 + 1]] }); }
    const shinFt = (y: number): number => (y - HEM_Y) / (kneeY - HEM_Y);
    addStrip(out, wall(shinY), { seg, mir, skin, uv: (u, i) => tileUv(SK_TILES.shin, u, shinFt(shinY[i])) });
    if (crop > 0) {
      const ra = Math.max(0.022, an[1] * 0.92), rza = Math.max(0.026, an[3] * 0.92), arow = (y: number): Row => ({ y, rx: ra, rz: rza, cx: side * cx, cz: czA, up: 0 });
      addStrip(out, [arow(yh - 0.004), arow(HEM_Y)], { seg, mir, skin, uv: (u, i) => tileUv(SK_TILES.shin, u, shinFt(i ? HEM_Y : yh - 0.004)) });
    }
    // the hem: a flat step out to the cuff lip, the lip's wall, and its underside, each its own strip so the edges are hard
    if (detail === 'far') continue;
    const flat = (g0: number, g1: number, up: number): Row[] => [{ ...row(cuffTop, g0), up }, { ...row(cuffTop, g1), up }];
    addStrip(out, flat(0, CUFF_OUT, 1), { seg, mir, skin, uv: (u) => tileUv(SK_TILES.shin, u, shinFt(cuffTop)) });
    addStrip(out, [{ ...row(cuffTop, CUFF_OUT), up: 0 }, { ...row(yh, CUFF_OUT), up: 0 }], { seg, mir, skin, uv: (u, i) => tileUv(SK_TILES.shin, u, i ? shinFt(yh) : shinFt(cuffTop)) });
    addStrip(out, [{ ...row(yh, CUFF_OUT), up: -1 }, { ...row(yh, -0.004), up: -1 }], { seg, mir, skin, uv: (u) => tileUv(SK_TILES.shin, u, shinFt(yh)) });
  }
  // the seat: one panel from the legs up to the hem of the top, welded to the tops of the two legs
  const ja = Math.max(1, Math.round(seg / 6)), outerOf = (e: EdgePt[]): EdgePt[] => e.slice(ja, seg - ja + 1), innerOf = (e: EdgePt[]): EdgePt[] => [...e.slice(seg - ja), ...e.slice(1, ja + 1)];
  const trunk = (i: number): boolean => notArm(i), row0 = seatRow(s, yPanel);
  const panel = seatPanel({
    edge: edgeSkin(B, cutBody.side, yPanel),
    outer: [outerOf(edge[0]), outerOf(edge[1])], inner: [innerOf(edge[0]), innerOf(edge[1])], yTop: yPanel, cut: (y) => cutSegments(body, pos, Math.min(y, yPanel - 1e-4), trunk),
    rows: detail === 'hi' ? [0, 0.17, 0.4, 0.7, 1] : detail === 'mid' ? [0, 0.45, 1] : [0, 1],
    // the back takes six tenths of the width of the tile (it is what the player sees); the rows start below what the body above still uses
    uv: (u, v) => { const a = Math.abs(u - 0.5) * 2, w = a > 0.5 ? 0.6 + (a - 0.5) * 0.8 : a * 1.2, R = SK_TILES.pelvis; return [(R.x + 0.75 + (0.5 + Math.sign(u - 0.5) * w * 0.5) * (R.w - 1.5)) / 512, 1 - (R.y + row0 + (1 - v) * (R.h - 1 - row0)) / 512]; },
  });
  const nP = out.count; out.pos.push(...panel.pos); out.nrm.push(...panel.nrm); out.uv.push(...panel.uv); out.jnt.push(...panel.jnt); out.wgt.push(...panel.wgt); for (const i of panel.idx) out.idx.push(i + nP);
  // assemble: kept old vertices (with the join adjustment) + the tubes
  const m = out.count, total = nB + m;
  const pos2 = new Float32Array(total * 3), nrm2 = new Float32Array(total * 3), uv2 = new Float32Array(total * 2), j2 = new Uint16Array(total * 4), w2 = new Float32Array(total * 4);
  pos2.set(B.position); nrm2.set(B.normal); uv2.set(B.uv); j2.set(B.joints); w2.set(B.weights);
  pos2.set(out.pos, nB * 3); nrm2.set(out.nrm, nB * 3); uv2.set(out.uv, nB * 2); j2.set(out.jnt, nB * 4); w2.set(out.wgt, nB * 4);
  const idx = new Uint32Array(rest.length + out.idx.length);
  idx.set(rest); for (let i = 0; i < out.idx.length; i++) idx[rest.length + i] = out.idx[i] + nB;
  const lod = compact(pos2, nrm2, uv2, j2, w2, idx, cutBody.delta);
  // the shoes stand on this: the depth is held at the old value whatever the cut, so a narrow or wide hem does not move the foot
  return { lod, tube: { xL: -cx, xR: cx, cz: czAt(yh + 0.05), rx: rxS * radius(yh), rz: rzS * 0.85, yHem: yh, ySeat, yKnee: kneeY } };
}
