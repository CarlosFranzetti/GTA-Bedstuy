/**
 * Crisp garment edges (PEOPLE5): the hem of a jacket, hoodie or puffer and the cuff of a sleeve. Both are built from the DRESSED body itself: the outline of the body at a height is
 * measured per angle (a polar profile cut from its triangles), widened a little and smoothed, and the band is lofted along that outline. So the band always stands outside the body (no
 * chips, no diamonds where a bbox ellipse used to sink into a hip) and has the same language everywhere: a flat underside, a hard wall 5 to 11 mm proud of the body, a soft return.
 */
import { BufferAttribute, type BufferGeometry } from 'three';
import type { MhLod } from './pedMesh';
import { StripMesh } from './pedLegs';

const TAU = Math.PI * 2;

/** the hit distance of the ray (cx, cz) + t (dx, dz) with the segment P to Q, or -1 */
export function rayHit(cx: number, cz: number, dx: number, dz: number, px: number, pz: number, qx: number, qz: number): number {
  const ex = qx - px, ez = qz - pz, den = dx * ez - dz * ex;
  if (Math.abs(den) < 1e-12) return -1;
  const wx = px - cx, wz = pz - cz, t = (wx * ez - wz * ex) / den, u = (wx * dz - wz * dx) / den;
  return t >= 0 && u >= -1e-6 && u <= 1 + 1e-6 ? t : -1;
}

/** one cut through the triangles of a LOD at height y: the segments (x0, z0, x1, z1) of the triangles whose three vertices pass `use` */
export function cutSegments(L: MhLod, pos: ArrayLike<number>, y: number, use: (v: number) => boolean): number[] {
  const out: number[] = [], I = L.index;
  for (let t = 0; t < I.length; t += 3) {
    const a = I[t], b = I[t + 1], c = I[t + 2];
    if (!use(a) || !use(b) || !use(c)) continue;
    const pts: number[] = [], v = [a, b, c];
    for (let e = 0; e < 3; e++) {
      const p = v[e], q = v[(e + 1) % 3], yp = pos[p * 3 + 1], yq = pos[q * 3 + 1];
      if ((yp - y) * (yq - y) > 0 || yp === yq) continue;
      const f = (y - yp) / (yq - yp);
      pts.push(pos[p * 3] + (pos[q * 3] - pos[p * 3]) * f, pos[p * 3 + 2] + (pos[q * 3 + 2] - pos[p * 3 + 2]) * f);
    }
    if (pts.length >= 4) out.push(pts[0], pts[1], pts[2], pts[3]);
  }
  return out;
}

/** centre (bounding box middle) of a set of segments */
export function centreOf(segs: number[]): { cx: number; cz: number } | null {
  if (!segs.length) return null;
  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
  for (let i = 0; i < segs.length; i += 2) { x0 = Math.min(x0, segs[i]); x1 = Math.max(x1, segs[i]); z0 = Math.min(z0, segs[i + 1]); z1 = Math.max(z1, segs[i + 1]); }
  return { cx: (x0 + x1) / 2, cz: (z0 + z1) / 2 };
}

/** the outline of the cuts as radii per angle round (cx, cz); angle a has the direction (cos a, -sin a) in (x, z), so a quarter turn is the front (-z) */
export function polarRadii(segs: number[], cx: number, cz: number, seg: number): number[] {
  const r = new Array<number>(seg).fill(0);
  for (let j = 0; j < seg; j++) {
    const a = (j / seg) * TAU, dx = Math.cos(a), dz = -Math.sin(a);
    for (let i = 0; i < segs.length; i += 4) { const t = rayHit(cx, cz, dx, dz, segs[i], segs[i + 1], segs[i + 2], segs[i + 3]); if (t > r[j]) r[j] = t; }
  }
  return r;
}

/**
 * The radius a ring of `seg` rays must have to stand outside the body between the heights `ys`. PEOPLE8: the old version dilated by a neighbour each way and blurred, which on a wide, shallow
 * hip (2:1) turned the outline into a circle 6 to 8 cm off the body front and back (the "hem box"). Now the outline is sampled on 4 x seg fine rays (cut triangles plus every vertex in the
 * band), the ring takes the fine value on its own rays, and each chord of the ring is raised only as far as needed to clear the fine samples between its two ends (a circumscribed polygon).
 */
export function outerRadii(L: MhLod, pos: ArrayLike<number>, ys: number[], c: { cx: number; cz: number }, seg: number, use: (v: number) => boolean): number[] {
  const N = seg * 4, fine = new Array<number>(N).fill(0);
  for (const y of ys) { const p = polarRadii(cutSegments(L, pos, y, use), c.cx, c.cz, N); for (let j = 0; j < N; j++) fine[j] = Math.max(fine[j], p[j]); }
  const yLo = Math.min(...ys), yHi = Math.max(...ys), verts: Array<[number, number]> = [];      // [angle in turns, radius]
  for (let i = 0; i < pos.length / 3; i++) {
    const y = pos[i * 3 + 1];
    if (y < yLo || y > yHi || !use(i)) continue;
    const dx = pos[i * 3] - c.cx, dz = pos[i * 3 + 2] - c.cz, rv = Math.hypot(dx, dz);
    if (rv < 1e-4) continue;
    verts.push([(((Math.atan2(-dz, dx) / TAU) % 1) + 1) % 1, rv]);
  }
  for (let j = 0; j < N; j++) if (fine[j] <= 0) fine[j] = Math.max(fine[(j + N - 1) % N], fine[(j + 1) % N]);
  // the samples a chord must clear: fine rays and vertices, by turns
  const samples: Array<[number, number]> = fine.map((r, j) => [j / N, r] as [number, number]).concat(verts);
  const r = new Array<number>(seg);
  for (let j = 0; j < seg; j++) r[j] = Math.max(fine[(j * 4) % N], fine[(j * 4 + N - 1) % N] * 0.98, fine[(j * 4 + 1) % N] * 0.98);
  const byEdge: Array<Array<[number, number]>> = Array.from({ length: seg }, () => []);
  for (const [t, rad] of samples) { const e = Math.min(seg - 1, Math.floor(t * seg)); byEdge[e].push([t * seg - e, rad]); }
  for (let pass = 0; pass < 6; pass++) {
    let moved = false;
    for (let e = 0; e < seg; e++) {
      const e1 = (e + 1) % seg;
      const a0 = (e / seg) * TAU, a1 = ((e + 1) / seg) * TAU;
      const px = r[e] * Math.cos(a0), pz = -r[e] * Math.sin(a0), qx = r[e1] * Math.cos(a1), qz = -r[e1] * Math.sin(a1);
      for (const [f, rad] of byEdge[e]) {
        const phi = a0 + f * (a1 - a0), t = rayHit(0, 0, Math.cos(phi), -Math.sin(phi), px, pz, qx, qz);
        if (t > 0 && t < rad - 1e-4) { const k = Math.min(1.12, rad / t); r[e] *= k; r[e1] *= k; moved = true; break; }
      }
    }
    if (!moved) break;
  }
  return r;
}

export interface PolarRow { y: number; cx: number; cz: number; r: number[]; /** vertical part of the normal: 0 wall, -1 faces down, +1 faces up */ up: number }
interface PolarOpts { seg: number; uv: (u: number, row: number) => [number, number]; skin: { j: number[]; w: number[] } }

/** one strip of rows of arbitrary outline: normals are perpendicular to the outline of each row (not an ellipse's), the winding follows them */
export function addPolarStrip(m: StripMesh, rows: PolarRow[], o: PolarOpts): void {
  const base = m.count, seg = o.seg, S = seg + 1;
  rows.forEach((row, i) => {
    const pts: Array<[number, number]> = [];
    for (let j = 0; j < seg; j++) { const a = (j / seg) * TAU; pts.push([row.cx + row.r[j] * Math.cos(a), row.cz - row.r[j] * Math.sin(a)]); }
    for (let j = 0; j <= seg; j++) {
      const jj = j % seg, p = pts[jj], n0 = pts[(jj + seg - 1) % seg], n1 = pts[(jj + 1) % seg];
      let nx = n1[1] - n0[1], nz = -(n1[0] - n0[0]);
      if (nx * (p[0] - row.cx) + nz * (p[1] - row.cz) < 0) { nx = -nx; nz = -nz; }
      const l = Math.hypot(nx, nz) || 1, k = Math.sqrt(Math.max(0, 1 - row.up * row.up));
      m.vertex([p[0], row.y, p[1]], [(nx / l) * k, row.up, (nz / l) * k], o.uv(j / seg, i), o.skin.j, o.skin.w);
    }
  });
  let flip = false;
  if (rows.length > 1) {
    const a = base + Math.floor(seg / 8), b = a + 1, c = a + S, p = (v: number): number[] => [m.pos[v * 3], m.pos[v * 3 + 1], m.pos[v * 3 + 2]];
    const A = p(a), B = p(b), C = p(c), e1 = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], e2 = [C[0] - A[0], C[1] - A[1], C[2] - A[2]];
    const gn = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
    flip = gn[0] * m.nrm[a * 3] + gn[1] * m.nrm[a * 3 + 1] + gn[2] * m.nrm[a * 3 + 2] < 0;
  }
  for (let i = 0; i + 1 < rows.length; i++) for (let j = 0; j < seg; j++) {
    const a = base + i * S + j, b = a + 1, c = a + S, d = c + 1;
    if (flip) m.idx.push(a, c, b, b, c, d); else m.idx.push(a, b, c, b, d, c);
  }
}

/** a body vertex that belongs to the torso, hips or legs (not an arm): what a hem must stand outside of */
export const notArm = (L: MhLod) => (i: number): boolean => { let w = 0; for (let k = 0; k < 4; k++) { const j = L.joints[i * 4 + k]; if (j >= 4 && j <= 7) w += L.weights[i * 4 + k]; } return w < 0.3; };
/** a body vertex of one arm (side -1 = the character's left = bones 4, 5) */
export const armOf = (L: MhLod, side: -1 | 1) => (i: number): boolean => { let w = 0; const a = side < 0 ? 4 : 6; for (let k = 0; k < 4; k++) { const j = L.joints[i * 4 + k]; if (j === a || j === a + 1) w += L.weights[i * 4 + k]; } return w >= 0.5; };

/** how a top ends: a thin rolled edge (shirt, jacket, cardigan), a ribbed band that pulls in (hoodie, track jacket, bomber), a soft rounded baffle (puffer) */
export type HemStyle = 'roll' | 'rib' | 'baffle';

/**
 * The rows of the hem of a top at `hemTop` (PEOPLE8). Every row is the outline of the body at its own height plus a margin `g`, so the hem follows the torso surface and never flares: a flat
 * underside tucked inside the body, then a profile per style, all of it between 4 and 12 mm off the body and gone into it within 6 to 9 cm. `o` is the wall margin of the style.
 */
export function hemRows(L: MhLod, pos: ArrayLike<number>, hemTop: number, o: number, seg: number, hi: boolean, style: HemStyle = 'roll'): { rows: PolarRow[][]; c: { cx: number; cz: number } } | null {
  const use = notArm(L), c = centreOf(cutSegments(L, pos, hemTop + 0.04, use));
  if (!c) return null;
  const at = (d: number, g: number, up: number, w = 0.012): PolarRow => {
    const y = hemTop + d, ys = [y - w, y - w / 2, y, y + w / 2, y + w], r = outerRadii(L, pos, ys, c, seg, use);
    return { y, cx: c.cx, cz: c.cz, r: r.map((v) => Math.max(0.02, v + g + 0.001)), up };      // CLOTHES: +1 mm so the band's polygon always clears the body's own vertices (the body surface is being reshaped by BODY: a 0.4 mm miss was enough to fail the hem test)
  };
  // [height above the hem, margin off the body, vertical part of the normal]
  const prof: Array<[number, number, number]> = style === 'baffle'
    ? (hi ? [[0, -0.002, -0.6], [0.011, o * 0.8, -0.3], [0.03, o, 0], [0.049, o * 0.85, 0.35], [0.066, 0.005, 0.15], [0.09, 0.003, 0]] : [[0, -0.002, -0.6], [0.015, o * 0.9, -0.2], [0.04, o * 0.9, 0.3], [0.08, 0.004, 0]])
    : style === 'rib'
      ? (hi ? [[0, 0.006, 0], [0.02, o, 0], [0.044, o, 0], [0.052, o * 1.25, 0.4], [0.08, 0.003, 0]] : [[0, 0.006, 0], [0.03, o, 0], [0.045, o, 0], [0.054, o * 1.25, 0.4], [0.085, 0.003, 0]])
      : (hi ? [[0, o * 0.7, 0], [0.01, o, 0], [0.022, o * 0.8, 0.02], [0.034, o * 0.5, 0.05], [0.06, 0.003, 0]] : [[0, o * 0.7, 0], [0.012, o, 0], [0.03, o * 0.6, 0], [0.055, 0.003, 0]]);
  const rows = prof.map(([d, g, up]) => at(d, g, up));
  // the flat underside: from the lowest ring in to 1.4 cm inside the body, so nothing shows between the hem and the trousers
  const first = rows[0], under: PolarRow = { ...first, up: -1, r: first.r.map((v) => Math.max(0.02, v - 0.014)) };
  return { rows: [[{ ...first, up: -1 }, under], rows], c };
}

/** a sleeve ends in a ribbed ring (hoodie, track jacket, sweater, bomber, puffer), a flat band (shirt, blazer, jacket) or, short, a plain hem */
export type CuffStyle = 'rib' | 'flat' | 'hem';

/**
 * The cuff of a sleeve (PEOPLE8): a ring as wide as the sleeve (a ribbed cuff 3 mm proud, a flat shirt cuff 2 mm), 3 to 4 cm tall and round in section (more rays, a rounded bead), with a short
 * underside tucked into the arm so the hand comes out of the inside. Rows follow the arm's own outline and axis per row, so the cuff stands on the arm however it is bent. `yEnd` is the painted
 * sleeve end; `height` is the cuff's height; `step` is the margin of the wall off the arm.
 */
export function cuffRows(L: MhLod, pos: ArrayLike<number>, side: -1 | 1, yEnd: number, height: number, step: number, seg: number, style: CuffStyle = 'rib'): PolarRow[][] | null {
  const use = armOf(L, side);
  const at = (y: number, g: number, up: number): PolarRow | null => {
    const c = centreOf(cutSegments(L, pos, y, use));
    if (!c) return null;
    const r = outerRadii(L, pos, [y - 0.01, y, y + 0.01], c, seg, use);
    return { y, cx: c.cx, cz: c.cz, r: r.map((v) => Math.max(0.012, v + g)), up };
  };
  // [height above the cuff's lower edge, margin, vertical part of the normal]
  const prof: Array<[number, number, number]> = style === 'rib'
    ? [[0, step * 0.4, -0.5], [0.006, step, -0.2], [height * 0.5, step * 1.05, 0], [height - 0.006, step, 0.2], [height + 0.004, step * 0.5, 0.5], [height + 0.03, 0.001, 0]]
    : style === 'flat'
      ? [[0, step * 0.8, 0], [height, step * 0.8, 0], [height + 0.004, step * 1.5, 0.6], [height + 0.03, 0.001, 0]]
      : [[0, step * 0.6, 0], [height, step * 0.6, 0.05], [height + 0.03, 0.001, 0]];
  const rows: PolarRow[] = [];
  for (const [d, g, up] of prof) { const row = at(yEnd + d, g, up); if (!row) return null; rows.push(row); }
  const first = rows[0], under: PolarRow = { ...first, up: -1, r: first.r.map((v) => Math.max(0.01, v - 0.012)) };
  return [[{ ...first, up: -1 }, under], rows];
}

/**
 * A sleeve is a straight cut, not a sausage: the clothed part of each arm (from `yTop` down to `yBot`) is rescaled about its own axis so that its radius never grows going down. The radius of
 * each 2 cm band (mean distance of its vertices from the band's centre) is replaced by a running minimum from the top, softened, and every vertex follows its band's ratio.
 */
export function straightenArms(L: MhLod, pos: Float32Array, yTop: number, yBot: number, strength: number): void {
  if (!(yTop > yBot + 0.06)) return;
  const BIN = 0.02, nb = Math.ceil((yTop - yBot) / BIN) + 1, n = pos.length / 3;
  for (const side of [-1, 1] as const) {
    const use = armOf(L, side), cxs = new Float64Array(nb), czs = new Float64Array(nb), r = new Float64Array(nb);
    const bin = (y: number): number => (yTop - y) / BIN;
    let have = 0;
    for (let b = 0; b < nb; b++) {
      // the section of the arm at this height: centre = middle of its bounding box, radius = mean of the half extents
      const sg = cutSegments(L, pos, yTop - b * BIN, use);
      let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
      for (let i = 0; i < sg.length; i += 2) { x0 = Math.min(x0, sg[i]); x1 = Math.max(x1, sg[i]); z0 = Math.min(z0, sg[i + 1]); z1 = Math.max(z1, sg[i + 1]); }
      if (x1 > x0) { cxs[b] = (x0 + x1) / 2; czs[b] = (z0 + z1) / 2; r[b] = (x1 - x0 + z1 - z0) / 4; have++; }
    }
    if (have < 3) continue;
    // empty bands take the value above them, then the running minimum from the top
    const first = r.findIndex((v) => v > 0);
    for (let b = 0; b < nb; b++) if (r[b] <= 0) { const q = b ? b - 1 : first; r[b] = r[q]; cxs[b] = cxs[q]; czs[b] = czs[q]; }
    const e = new Float64Array(nb);
    e[0] = r[0];
    for (let b = 1; b < nb; b++) e[b] = Math.min(r[b], e[b - 1]);
    // the clothed arm tapers a little from the shoulder to the cuff (a straight cut): a line from the top band to 88 % of itself at the cuff, never above the running minimum
    for (let b = 0; b < nb; b++) e[b] = Math.min(e[b], r[0] * (1 - 0.12 * b / (nb - 1)));
    for (let b = 0; b < nb; b++) { const f = Math.min(1, Math.max(0.72, e[b] / Math.max(1e-6, r[b]))); e[b] = f; }
    for (let i = 0; i < n; i++) {
      const y = pos[i * 3 + 1];
      if (y > yTop + 0.02 || y < yBot || !use(i) || pos[i * 3] * side < 0) continue;
      const bf = Math.max(0, Math.min(nb - 1, bin(y))), b0 = Math.floor(bf), b1 = Math.min(nb - 1, b0 + 1), t = bf - b0;
      const fin = y > yTop ? 1 - (y - yTop) / 0.02 : 1, f = 1 + ((e[b0] * (1 - t) + e[b1] * t) - 1) * strength * fin;
      const cx = cxs[b0] * (1 - t) + cxs[b1] * t, cz = czs[b0] * (1 - t) + czs[b1] * t;
      pos[i * 3] = cx + (pos[i * 3] - cx) * f; pos[i * 3 + 2] = cz + (pos[i * 3 + 2] - cz) * f;
    }
  }
}

/**
 * A skirt or a coat's lower half is one loft that used to follow the hips only, so the thigh that swings forward in the stride walked out of its front. Its vertices now share their weights
 * between the hips and the two thigh bones (8 and 10) in proportion to their depth below the waist, split by the side they hang on, so the hem swings with the leading thigh.
 */
export function swingSkirt(g: BufferGeometry, yTop: number, yHem: number): BufferGeometry {
  const P = g.getAttribute('position'), n = P.count, si = new Uint16Array(n * 4), sw = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) {
    const t0 = Math.min(1, Math.max(0, (yTop - P.getY(i)) / Math.max(1e-6, yTop - yHem))), t1 = Math.min(1, t0 * 1.35), t = t1 * t1 * (3 - 2 * t1), share = 0.97 * t;
    const u0 = Math.min(1, Math.max(0, (0.15 - P.getX(i)) / 0.3)), u = 0.15 + 0.7 * u0 * u0 * (3 - 2 * u0);      // BODY7: each side takes a share of the other leg, so the hem steps less in a stride
    si[i * 4] = 1; sw[i * 4] = 1 - share; si[i * 4 + 1] = 8; sw[i * 4 + 1] = share * u; si[i * 4 + 2] = 10; sw[i * 4 + 2] = share * (1 - u);
  }
  g.setAttribute('skinIndex', new BufferAttribute(si, 4)); g.setAttribute('skinWeight', new BufferAttribute(sw, 4));
  return g;
}


// ---------------------------------------------------------------- FIT-TOPS: the neckline as a ring

/** a point on the neckline curve of the dressed body, with the surface normal there */
export interface NeckPoint { p: [number, number, number]; n: [number, number, number]; /** vertex of the body that skins it */ v: number }

/**
 * The neckline as a closed curve ON the dressed body: the zero line of f = y - fn(x, z) cut through the triangles (the same function the skin painter uses for the painted edge, so the ring lies
 * exactly where the paint ends). For each of `seg` rays round the loop's centre the nearest crossing is taken, so the curve is smooth by construction (one point per angle) whatever the
 * triangles look like. Returns null if the body has no such loop.
 */
export function necklineLoop(L: MhLod, pos: ArrayLike<number>, nrm: ArrayLike<number>, fn: (x: number, z: number) => number, seg: number, yLo: number, yHi: number): { pts: NeckPoint[]; c: { cx: number; cz: number } } | null {
  const I = L.index, n = pos.length / 3, f = new Float32Array(n);
  for (let i = 0; i < n; i++) f[i] = pos[i * 3 + 1] - fn(pos[i * 3], pos[i * 3 + 2]);
  type Seg = { a: number[]; b: number[]; na: number[]; nb: number[]; va: number; vb: number };
  const segs: Seg[] = [];
  for (let t = 0; t < I.length; t += 3) {
    const v = [I[t], I[t + 1], I[t + 2]];
    if (v.every((q) => pos[q * 3 + 1] < yLo || pos[q * 3 + 1] > yHi)) continue;
    const hit: Array<{ p: number[]; n: number[]; v: number }> = [];
    for (let e = 0; e < 3; e++) {
      const p = v[e], q = v[(e + 1) % 3];
      if ((f[p] > 0) === (f[q] > 0)) continue;
      // BODY7: the line is steep beside the neck: find its crossing on the edge itself (a straight interpolation of f put the ring up to 16 mm off the painted line)
      let u = 0.5, lo = 0, hi = 1;
      for (let i = 0; i < 12; i++) { u = (lo + hi) / 2; const m = [0, 1, 2].map((k) => pos[p * 3 + k] + (pos[q * 3 + k] - pos[p * 3 + k]) * u); if ((m[1] - fn(m[0], m[2]) > 0) === (f[p] > 0)) lo = u; else hi = u; }
      hit.push({ p: [0, 1, 2].map((k) => pos[p * 3 + k] + (pos[q * 3 + k] - pos[p * 3 + k]) * u), n: [0, 1, 2].map((k) => nrm[p * 3 + k] + (nrm[q * 3 + k] - nrm[p * 3 + k]) * u), v: u < 0.5 ? p : q });
    }
    if (hit.length === 2) segs.push({ a: hit[0].p, b: hit[1].p, na: hit[0].n, nb: hit[1].n, va: hit[0].v, vb: hit[1].v });
  }
  if (segs.length < 8) return null;
  let cx = 0, cz = 0; for (const s of segs) { cx += s.a[0] + s.b[0]; cz += s.a[2] + s.b[2]; }
  cx /= segs.length * 2; cz /= segs.length * 2;
  const pts: NeckPoint[] = [];
  for (let j = 0; j < seg; j++) {
    const a = (j / seg) * TAU, dx = Math.cos(a), dz = -Math.sin(a);
    let best = Infinity, bs: Seg | null = null, bu = 0;
    for (const s of segs) {
      const ex = s.b[0] - s.a[0], ez = s.b[2] - s.a[2], den = dx * ez - dz * ex;
      if (Math.abs(den) < 1e-12) continue;
      const wx = s.a[0] - cx, wz = s.a[2] - cz, tt = (wx * ez - wz * ex) / den, u = (wx * dz - wz * dx) / den;
      if (tt >= 0 && u >= -1e-6 && u <= 1 + 1e-6 && tt < best) { best = tt; bs = s; bu = u; }
    }
    if (!bs) return null;
    const lerp = (a0: number[], b0: number[]): [number, number, number] => [a0[0] + (b0[0] - a0[0]) * bu, a0[1] + (b0[1] - a0[1]) * bu, a0[2] + (b0[2] - a0[2]) * bu];
    const nn = lerp(bs.na, bs.nb), l = Math.hypot(nn[0], nn[1], nn[2]) || 1;
    pts.push({ p: lerp(bs.a, bs.b), n: [nn[0] / l, nn[1] / l, nn[2] / l], v: bu < 0.5 ? bs.va : bs.vb });
  }
  return { pts, c: { cx, cz } };
}

/** collar profile: [distance along the surface from the neckline (+ toward the head), lift off the surface, vertical part of the normal] */
export type CollarStyle = 'rib' | 'roll' | 'shirt' | 'turtle';
export const COLLAR_PROFILES: Record<CollarStyle, Array<[number, number, number]>> = {
  rib: [[-0.017, -0.001, -0.2], [-0.013, 0.0035, -0.3], [-0.006, 0.0050, 0], [0.006, 0.0050, 0], [0.013, 0.0035, 0.3], [0.017, -0.001, 0.2]],
  roll: [[-0.010, -0.001, -0.2], [-0.006, 0.0028, -0.3], [0, 0.0036, 0], [0.006, 0.0028, 0.3], [0.010, -0.001, 0.2]],
  shirt: [[-0.014, -0.001, -0.2], [-0.008, 0.0035, -0.3], [0.004, 0.0075, 0], [0.020, 0.0130, 0.1], [0.030, 0.0100, 0.5], [0.032, 0.0020, 0.4]],
  turtle: [[-0.014, -0.001, -0.2], [-0.010, 0.0040, -0.3], [0.010, 0.0065, 0], [0.032, 0.0070, 0], [0.050, 0.0060, 0.2], [0.056, 0.0020, 0.6]],
};

/** NAPE: a point of the collar: place, normal, extra upward tilt, and the point of the skin right under it: three body vertices and their shares */
export interface CollarPoint { p: [number, number, number]; n: [number, number, number]; up: number; on: [number, number, number]; share: [number, number, number] }

/**
 * The rows of the collar: the profile swept along the neckline loop; `scale` stretches it to a smaller or larger head.
 * BODY7: the traced line steps from facet to facet, so it and its normals are smoothed round the loop first, and every row is then laid ON the body: a ray down the normal finds the
 * surface, and the lifts are smoothed upward only, so the band never sinks into the cloth and never shows a torn edge at the nape.
 */
export function collarRows(pts: NeckPoint[], style: CollarStyle, scale: number, c: { cx: number; cz: number }, L: MhLod, pos: ArrayLike<number>): CollarPoint[][] {
  const prof = COLLAR_PROFILES[style], m = pts.length, at = (j: number): number => (j + m) % m;
  type V3 = [number, number, number];
  const unit = (a: number[]): V3 => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  const blur = (a: V3[]): V3[] => a.map((q, j) => [0, 1, 2].map((k) => q[k] * 0.5 + (a[at(j - 1)][k] + a[at(j + 1)][k]) * 0.25) as V3);
  let P = pts.map((q) => q.p), N = pts.map((q) => q.n);
  const passes = Math.max(2, Math.round(m / 7));
  for (let i = 0; i < passes; i++) P = blur(P);
  for (let i = 0; i < passes + 2; i++) N = blur(N).map(unit);
  // toward the head along the surface: square to the line and to the normal, on the side that goes up and in
  const D = P.map((q, j) => {
    const a = P[at(j - 1)], b = P[at(j + 1)], T = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], n = N[j];
    const d = unit([n[1] * T[2] - n[2] * T[1], n[2] * T[0] - n[0] * T[2], n[0] * T[1] - n[1] * T[0]]), r = Math.hypot(c.cx - q[0], c.cz - q[2]) || 1;
    return (d[1] + 0.6 * (d[0] * (c.cx - q[0]) + d[2] * (c.cz - q[2])) / r < 0 ? [-d[0], -d[1], -d[2]] : d) as V3;
  });
  // the triangles near the ring
  let y0 = Infinity, y1 = -Infinity, R = 0; for (const q of P) { y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]); R = Math.max(R, Math.hypot(q[0] - c.cx, q[2] - c.cz)); }
  const near: number[] = [];
  for (let t = 0; t < L.index.length; t += 3) {
    const v = [L.index[t], L.index[t + 1], L.index[t + 2]];
    if (v.every((q) => pos[q * 3 + 1] < y0 - 0.06) || v.every((q) => pos[q * 3 + 1] > y1 + 0.09) || v.every((q) => Math.hypot(pos[q * 3] - c.cx, pos[q * 3 + 2] - c.cz) > R + 0.08)) continue;
    near.push(...v);
  }
  const REACH = 0.045;
  const lift = (b: V3, n: V3): { h: number; on: V3; share: V3 } | null => {
    const o = [b[0] + n[0] * REACH, b[1] + n[1] * REACH, b[2] + n[2] * REACH]; let best = Infinity, bt = 0, bu = 0, bw = 0;
    for (let t = 0; t < near.length; t += 3) {
      const A = near[t] * 3, B = near[t + 1] * 3, C = near[t + 2] * 3;
      const e1x = pos[B] - pos[A], e1y = pos[B + 1] - pos[A + 1], e1z = pos[B + 2] - pos[A + 2], e2x = pos[C] - pos[A], e2y = pos[C + 1] - pos[A + 1], e2z = pos[C + 2] - pos[A + 2];
      const px = -n[1] * e2z + n[2] * e2y, py = -n[2] * e2x + n[0] * e2z, pz = -n[0] * e2y + n[1] * e2x, det = e1x * px + e1y * py + e1z * pz;
      if (det < 1e-12) continue;      // the outer face only
      const sx = o[0] - pos[A], sy = o[1] - pos[A + 1], sz = o[2] - pos[A + 2], u = (sx * px + sy * py + sz * pz) / det;
      if (u < -1e-4 || u > 1.0001) continue;
      const qx = sy * e1z - sz * e1y, qy = sz * e1x - sx * e1z, qz = sx * e1y - sy * e1x, w = -(n[0] * qx + n[1] * qy + n[2] * qz) / det;
      if (w < -1e-4 || u + w > 1.0001) continue;
      const d = (e2x * qx + e2y * qy + e2z * qz) / det;
      if (d >= 0 && d < best) { best = d; bt = t; bu = u; bw = w; }
    }
    if (best >= 2 * REACH) return null;
    const u = Math.max(0, bu), w = Math.max(0, bw), sum = Math.max(1, u + w);
    return { h: REACH - best, on: [near[bt], near[bt + 1], near[bt + 2]], share: [Math.max(0, 1 - (u + w) / sum), u / sum, w / sum] };
  };
  return prof.map(([s, o, up]) => {
    const base = P.map((q, j) => [0, 1, 2].map((k) => q[k] + D[j][k] * s * scale) as V3);
    const hit = base.map((b, j) => lift(b, N[j]));
    let h = hit.map((q) => q?.h ?? 0);
    for (let i = 0; i < 3; i++) { const g = h; h = g.map((x, j) => Math.max(x, x * 0.4 + (g[at(j - 1)] + g[at(j + 1)]) * 0.3)); }
    return base.map((b, j) => ({ p: [0, 1, 2].map((k) => b[k] + N[j][k] * (h[j] + o * scale)) as V3, n: N[j], up, on: hit[j]?.on ?? [pts[j].v, pts[j].v, pts[j].v], share: hit[j]?.share ?? [1, 0, 0] }));
  });
}

/** sweeps `rows` (from collarRows) into one closed ring strip; each vertex moves exactly as the point of skin under it.
 * NAPE: it used to take the weights of ONE body vertex near the line, the same for every row: some columns then followed the head and their neighbours the chest, the ring tore and sank into the neck in every pose but the bind pose */
export function addCollarStrip(m: StripMesh, rows: ReturnType<typeof collarRows>, L: MhLod, uv: (u: number, row: number) => [number, number]): void {
  const base = m.count, seg = rows[0].length, S = seg + 1;
  rows.forEach((row, i) => {
    for (let j = 0; j <= seg; j++) {
      const q = row[j % seg], k = Math.sqrt(Math.max(0, 1 - q.up * q.up)), nn: [number, number, number] = [q.n[0] * k, q.n[1] * k + q.up, q.n[2] * k];
      const by = new Map<number, number>();
      for (let c = 0; c < 3; c++) for (let b = 0; b < 4; b++) { const w = L.weights[q.on[c] * 4 + b] * q.share[c]; if (w > 0) by.set(L.joints[q.on[c] * 4 + b], (by.get(L.joints[q.on[c] * 4 + b]) ?? 0) + w); }
      const four = [...by.entries()].sort((a, b) => b[1] - a[1]).slice(0, 4), sum = four.reduce((a, b) => a + b[1], 0) || 1;
      const jn = [0, 1, 2, 3].map((b) => four[b]?.[0] ?? 0), wt = [0, 1, 2, 3].map((b) => (four[b]?.[1] ?? 0) / sum);
      m.vertex(q.p, nn, uv(j / seg, i), jn, wt);
    }
  });
  let flip = false;
  if (rows.length > 1) {
    const a = base + Math.floor(seg / 8), b = a + 1, c = a + S, p = (v: number): number[] => [m.pos[v * 3], m.pos[v * 3 + 1], m.pos[v * 3 + 2]];
    const A = p(a), B = p(b), C = p(c), e1 = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], e2 = [C[0] - A[0], C[1] - A[1], C[2] - A[2]];
    const gn = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
    flip = gn[0] * m.nrm[a * 3] + gn[1] * m.nrm[a * 3 + 1] + gn[2] * m.nrm[a * 3 + 2] < 0;
  }
  for (let i = 0; i + 1 < rows.length; i++) for (let j = 0; j < seg; j++) {
    const a = base + i * S + j, b = a + 1, c = a + S, d = c + 1;
    if (flip) m.idx.push(a, c, b, b, c, d); else m.idx.push(a, b, c, b, d, c);
  }
}
