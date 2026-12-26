/**
 * KOSC2: fittings for front yards and for carved street faces (front.ts hands these kinds here). Same frame as front.ts: `a` along
 * the wall from the viewer's left, `y` above the pavement, `off` metres in front of the wall. Flat vertex-coloured paint only, so
 * a yard adds no draw call. Parked cars are the game's own lofted car bodies (carBodies.ts) painted flat.
 */
import type * as THREE from 'three';
import { buildPassengerParts, type PassengerStyle } from '@/entities/models/carBodies';
import { VEHICLE_SPECS } from '@/entities/Vehicle';
import { colorOf, type Kit, type V3 } from '../kit';
import type { Fac } from '../koscKit';
import type { Ctx, FitKind, Fitting } from './front';

export const yardKinds: ReadonlySet<FitKind> = new Set<FitKind>(['stair', 'gable', 'shrub', 'car', 'tarp', 'column', 'lancets', 'crest', 'gem', 'shell', 'stripes', 'post', 'hydrant', 'dish', 'paint', 'tube', 'key']);

const mul = (c: number, k: number): number => { const g = (s: number): number => Math.max(0, Math.min(255, Math.round(((c >> s) & 255) * k))); return (g(16) << 16) | (g(8) << 8) | g(0); };
const STYLES: readonly PassengerStyle[] = ['sedan', 'suv', 'hatch', 'crossover', 'sedan'];

/**
 * BUGS26: a satellite dish: a flat round plate tipped up at the sky and turned a little aside, dull face and darker back, with its
 * feed on a stalk. It was a white cone, and read as one. `out` is the way the front looks; 9 triangles (6 when not `fine`).
 */
export function satelliteDish(k: Kit, mat: THREE.Material, c: V3, out: [number, number], r: number, fine: boolean): void {
  const turn = 0.5, tip = 0.6; // radians: aside, and up
  const ox = out[0] * Math.cos(turn) - out[1] * Math.sin(turn), oz = out[1] * Math.cos(turn) + out[0] * Math.sin(turn);
  const n: V3 = [ox * Math.cos(tip), Math.sin(tip), oz * Math.cos(tip)];
  const u: V3 = [-oz, 0, ox], v: V3 = [n[1] * u[2] - n[2] * u[1], n[2] * u[0] - n[0] * u[2], n[0] * u[1] - n[1] * u[0]];
  const sides = fine ? 6 : 5;
  const rim = (i: number): V3 => { const t = (i / sides) * Math.PI * 2, x = Math.cos(t) * r, y = Math.sin(t) * r * 0.9; return [c[0] + u[0] * x + v[0] * y, c[1] + u[1] * x + v[1] * y, c[2] + u[2] * x + v[2] * y]; };
  const back: V3 = [-n[0], -n[1], -n[2]];
  for (let i = 1; i < sides - 1; i++) {
    k.tri(mat, rim(0), rim(i), rim(i + 1), { hint: n, color: 0x8e918c });
    const [a, b, d] = [rim(0), rim(i), rim(i + 1)].map((p): V3 => [p[0] - n[0] * 0.015, p[1] - n[1] * 0.015, p[2] - n[2] * 0.015]);
    k.tri(mat, a, b, d, { hint: back, color: 0x4c4e51 });
  }
  if (!fine) return;
  const low = rim(sides * 0.75 | 0), tipAt: V3 = [c[0] + n[0] * r * 1.1, c[1] + n[1] * r * 1.1, c[2] + n[2] * r * 1.1];
  k.tri(mat, [low[0] + u[0] * 0.025, low[1], low[2] + u[2] * 0.025], [low[0] - u[0] * 0.025, low[1], low[2] - u[2] * 0.025], tipAt, { hint: [v[0], v[1], v[2]], color: 0x202124 });
}

/** one of the game's car bodies parked in the yard, nose to the house: paint, glass, dark trim, lamps, four wheels */
export function yardCar(f: Fac, a: number, off: number, style: PassengerStyle, colour: number): void {
  const k = f.k, spec = VEHICLE_SPECS[style as keyof typeof VEHICLE_SPECS] ?? VEHICLE_SPECS.sedan, p = buildPassengerParts(style, spec, 1);
  // car space: +z is the nose, +x its left side. Nose to the wall means +z runs into the wall (off falls).
  const P = (x: number, y: number, z: number): V3 => f.p(a + x, y, off - z);
  const hint = (n: V3): V3 => [f.dx * n[0] - f.outX * n[2], n[1], f.dz * n[0] - f.outZ * n[2]];
  const put = (g: THREE.BufferGeometry | undefined, col: number, at?: THREE.Vector3): void => {
    if (!g) return;
    const q = g.getAttribute('position'), nm = g.getAttribute('normal'), ix = g.index, n = ix ? ix.count : q.count, o = at ?? { x: 0, y: 0, z: 0 };
    for (let i = 0; i + 2 < n; i += 3) {
      const v = [0, 1, 2].map((j) => (ix ? ix.getX(i + j) : i + j));
      const [A, B, C] = v.map((j) => P(q.getX(j) + o.x, q.getY(j) + o.y, q.getZ(j) + o.z));
      k.tri(f.M.stucco, A, B, C, { color: col, hint: hint([nm.getX(v[0]) + nm.getX(v[1]) + nm.getX(v[2]), nm.getY(v[0]) + nm.getY(v[1]) + nm.getY(v[2]), nm.getZ(v[0]) + nm.getZ(v[1]) + nm.getZ(v[2])]) });
    }
  };
  put(p.paint, colour); put(p.glass, 0x1d2830); put(p.trim, 0x222325); put(p.lampHead, 0xd8d6c8); put(p.lampTail, 0x7a1c18);
  if (p.hood) put(p.hood.geo, colour, p.hood.pivot);
  const R = p.wheelR, t = p.wheelW / 2, n = 10;
  for (const w of p.wheels) for (let i = 0; i < n; i++) {
    const t0 = (i / n) * 6.2832, t1 = ((i + 1) / n) * 6.2832, side = Math.sign(w.x) || 1;
    const at = (x: number, th: number, r: number): V3 => P(x, R + Math.sin(th) * r, w.z + Math.cos(th) * r);
    const rim: V3 = hint([0, Math.sin((t0 + t1) / 2), Math.cos((t0 + t1) / 2)]);
    k.quad(f.M.stucco, at(w.x - t, t0, R), at(w.x + t, t0, R), at(w.x + t, t1, R), at(w.x - t, t1, R), { color: 0x151517, hint: rim });
    for (const [r, x, col] of [[R, w.x + t * side, 0x1b1b1d], [R * 0.58, w.x + (t + 0.012) * side, 0x9a9d9f]] as const) k.tri(f.M.stucco, P(x, R, w.z), at(x, t0, r), at(x, t1, r), { color: col, hint: hint([side, 0, 0]) });
  }
  for (const g of [p.paint, p.paint2, p.glass, p.trim, p.lampHead, p.lampTail, p.plate, p.hood?.geo]) g?.dispose();
}

/** a car under a fitted cover: rings along its length, sagging between roof and ends, the wheels showing under the hem */
export function tarpCar(f: Fac, a: number, off: number, colour: number): void {
  const k = f.k;
  // [along the car (nose first), half width, hem, top]
  const R = [[-2.35, 0.55, 0.45, 0.6], [-2.2, 0.84, 0.3, 0.88], [-1.35, 0.93, 0.3, 1.0], [-0.65, 0.92, 0.3, 1.42], [0.55, 0.92, 0.3, 1.47], [1.25, 0.93, 0.3, 1.14], [2.1, 0.88, 0.3, 1.05], [2.32, 0.6, 0.42, 0.75]];
  const ring = (r: number[]): V3[] => [[-r[1], r[2]], [-r[1] * 0.98, r[3] * 0.68], [-r[1] * 0.68, r[3] - 0.04], [0, r[3]], [r[1] * 0.68, r[3] - 0.04], [r[1] * 0.98, r[3] * 0.68], [r[1], r[2]]].map(([x, y]) => f.p(a + x, y, off + r[0]));
  for (let i = 0; i + 1 < R.length; i++) {
    const p = ring(R[i]), q = ring(R[i + 1]);
    for (let j = 0; j < 6; j++) {
      const s = j < 3 ? -1 : 1, up = j === 2 || j === 3 ? 1 : 0.25;
      k.quad(f.M.stucco, p[j], p[j + 1], q[j + 1], q[j], { color: mul(colour, [0.82, 0.93, 1.05, 1, 0.9, 0.8][j] * (i % 2 ? 0.95 : 1)), hint: [f.dx * s * (1 - up * 0.8), up, f.dz * s * (1 - up * 0.8)] });
    }
  }
  for (const [r, sgn] of [[R[0], -1], [R[R.length - 1], 1]] as const) { const p = ring(r); for (let j = 1; j < 6; j++) k.tri(f.M.stucco, p[0], p[j], p[j + 1], { color: mul(colour, 0.78), hint: [f.outX * sgn, 0, f.outZ * sgn] }); }
  for (const x of [-0.82, 0.82]) for (const z of [-1.45, 1.45]) f.sbox(a + x - 0.1, a + x + 0.1, 0.02, 0.36, off + z - 0.3, off + z + 0.3, 0x141416, 'lrf');
}

export function yardFitting(c: Ctx, t: Fitting, i: number): void {
  const { f, detail } = c, k = f.k, a = t.a, y = t.y ?? 0, w = t.w ?? 1, h = t.h ?? 1, a0 = a - w / 2, a1 = a + w / 2, col = colorOf(t.colour ?? '#4a4c4e'), c2 = colorOf(t.colour2 ?? '#e8e4d8'), S = f.M.stucco, off = t.off ?? 0;
  if (k.far || (detail === 0 && !['stair', 'stripes', 'gable'].includes(t.kind))) return;
  const fine = detail > 1;
  const solid = (p0: number, p1: number, o0: number, o1: number): void => { const p = f.p(p0, 0, o0), q = f.p(p1, 0, o1); k.solidRect(Math.min(p[0], q[0]), Math.min(p[2], q[2]), Math.max(p[0], q[0]), Math.max(p[2], q[2])); };
  const tri = (p: [number, number], q: [number, number], r: [number, number], o: number, colour: number): void => k.tri(S, f.p(p[0], p[1], o), f.p(q[0], q[1], o), f.p(r[0], r[1], o), { hint: f.out, color: colour });
  switch (t.kind) {
    case 'paint': f.st(a0, a1, y, y + h, off || 0.02, col); return;
    case 'key': f.sbox(a - 0.1, a + 0.1, y, y + h * 0.36, 0, 0.14, col); return;
    case 'stair': { // a straight steel stair from the first-floor door down to the yard
      const run = off, top = y, n = fine ? Math.round(top / 0.2) : 6, land = 0.65, tread = (run - land) / n;
      f.sbox(a0, a1, top - 0.12, top, 0, land, col);
      for (let j = 0; j < n; j++) { const yy = top * (1 - (j + 1) / (n + 1)), o = land + j * tread; f.sbox(a0 + 0.08, a1 - 0.08, yy - 0.05, yy, o, o + tread + 0.03, mul(col, 1.15), fine ? 'ltrbf' : 'tf'); }
      for (const x of [a0 + 0.05, a1 - 0.05]) {
        f.bar(x, top - 0.08, land, x, 0.05, run, 0.09, col);
        if (detail > 0) { f.bar(x, top + 0.95, land, x, 1.0, run, 0.05, col); f.bar(x, top, land, x, top + 0.95, land, 0.05, col); f.bar(x, 0, run, x, 1.0, run, 0.06, col); f.bar(x, top + 0.95, 0, x, top + 0.95, land, 0.05, col); }
        if (fine) for (let j = 1; j < 6; j++) { const q = j / 6, o = land + (run - land) * q, yy = top * (1 - q); f.bar(x, yy, o, x, yy + 0.95, o, 0.025, col); }
      }
      solid(a0, a1, 0, run); return;
    }
    case 'gable': { // a small gabled hood over a door: two slopes and a face
      const d = off || 0.55;
      for (const [p, q, s] of [[a0, a, -1], [a, a1, 1]] as const) {
        const yp = s < 0 ? y : y + h, yq = s < 0 ? y + h : y;
        k.quad(S, f.p(p, yp, 0), f.p(q, yq, 0), f.p(q, yq, d), f.p(p, yp, d), { hint: [f.dx * s, 1, f.dz * s], color: mul(col, s < 0 ? 0.92 : 1) });
        k.quad(S, f.p(p, yp - 0.07, 0), f.p(q, yq - 0.07, 0), f.p(q, yq - 0.07, d), f.p(p, yp - 0.07, d), { hint: [0, -1, 0], color: mul(col, 0.6) });
        f.bar(p, yp - 0.02, d, q, yq - 0.02, d, 0.07, mul(col, 0.85));
      }
      tri([a0, y], [a1, y], [a, y + h], d - 0.04, c2); return;
    }
    case 'shrub': { const p = f.p(a, 0, off || 0.8); k.cone(S, p[0], p[2], w / 2, 0, t.h ?? 1, fine ? 8 : 5, { color: col, r1: w * 0.17 }); if (fine) k.cone(S, p[0] + 0.18, p[2] + 0.12, w * 0.36, (t.h ?? 1) * 0.3, (t.h ?? 1) * 1.08, 6, { color: mul(col, 1.18), r1: 0 }); return; }
    case 'car': yardCar(f, a, off || 2.7, STYLES[Math.abs(Math.round(w * 7 + i)) % STYLES.length], col); solid(a - 0.95, a + 0.95, (off || 2.7) - 2.3, (off || 2.7) + 2.3); return;
    case 'tarp': tarpCar(f, a, off || 2.7, col); solid(a - 0.95, a + 0.95, (off || 2.7) - 2.3, (off || 2.7) + 2.3); return;
    case 'column': { // a thin twisted column with a base and a cap
      const r = t.w ?? 0.09, p = f.p(a, 0, 0.1), m = S;
      if (!fine) { f.box(m, a - r * 0.8, a + r * 0.8, y, y + h, 0, 0.09, col, 'lrf'); return; }
      k.cyl(m, p[0], p[2], r, y, y + h, 6, { noTop: true, color: col });
      for (let q = y + 0.15; q < y + h - 0.45; q += 0.42) f.bar(a - r - 0.01, q, 0.1 + r, a + r + 0.01, q + 0.3, 0.1 + r, 0.055, col);
      for (const q of [y, y + h - 0.2]) f.box(m, a - r - 0.07, a + r + 0.07, q, q + 0.2, 0, 0.2 + r, col);
      return;
    }
    case 'lancets': { // a band of small pointed arches on little corbels
      const m = S, pitch = fine ? 0.62 : 1.2, n = Math.max(1, Math.round(w / pitch)), q = w / n;
      f.box(m, a0, a1, y + h, y + h + 0.16, 0, 0.18, col, 'tbf'); f.box(m, a0, a1, y - 0.14, y, 0, 0.1, col, 'tbf');
      for (let j = 0; j < n; j++) {
        const l = a0 + j * q, mid = l + q / 2, sp = y + h * 0.42;
        f.st(l + 0.07, l + q - 0.07, y, sp, 0.012, mul(col, 0.55));
        tri([l + 0.07, sp], [l + q - 0.07, sp], [mid, y + h - 0.05], 0.012, mul(col, 0.55));
        for (const s of [-1, 1]) { const x = mid + s * (q / 2 - 0.05), xm = mid + s * q * 0.26; f.bar(x, sp, 0.07, xm, y + h * 0.82, 0.07, 0.085, col); f.bar(xm, y + h * 0.82, 0.07, mid, y + h - 0.01, 0.07, 0.085, col); }
        f.bar(l, y, 0.07, l, sp, 0.07, 0.09, col);
      }
      f.bar(a1, y, 0.07, a1, y + h * 0.42, 0.07, 0.09, col); return;
    }
    case 'crest': { // an arched stone head standing on the parapet, a fan cut into it and a finial
      const r = w / 2, n = fine ? 7 : 4, m = S;
      f.box(m, a - r, a + r, y, y + 0.18, -0.25, 0.1, col);
      for (let j = 0; j < n; j++) {
        const p = Math.PI * (j / n), q = Math.PI * ((j + 1) / n), P = (th: number): [number, number] => [a + Math.cos(th) * r, y + 0.18 + Math.sin(th) * h];
        tri([a, y + 0.18], P(p), P(q), 0.06, j % 2 && fine ? mul(col, 0.82) : col);
        k.tri(S, f.p(a, y + 0.18, -0.2), f.p(...P(p), -0.2), f.p(...P(q), -0.2), { hint: [-f.outX, 0, -f.outZ], color: col });
        k.quad(S, f.p(...P(p), -0.2), f.p(...P(q), -0.2), f.p(...P(q), 0.06), f.p(...P(p), 0.06), { hint: [0, 1, 0], color: mul(col, 1.08) });
      }
      f.box(m, a - 0.07, a + 0.07, y + 0.18 + h, y + 0.18 + h + 0.28, -0.14, 0.04, col); return;
    }
    case 'gem': { // a small stone diamond set in the brick
      tri([a - w / 2, y], [a, y - h / 2], [a + w / 2, y], 0.025, col); tri([a - w / 2, y], [a + w / 2, y], [a, y + h / 2], 0.025, mul(col, 1.08));
      return;
    }
    case 'shell': { // a carved shell in the head of a round arch
      const n = fine ? 8 : 4, r = w / 2;
      for (let j = 0; j < n; j++) { const p = Math.PI * (j / n), q = Math.PI * ((j + 1) / n); tri([a, y], [a + Math.cos(p) * r, y + Math.sin(p) * r], [a + Math.cos(q) * r, y + Math.sin(q) * r], 0.05, j % 2 ? mul(col, 0.74) : col); }
      if (fine) f.sbox(a - 0.08, a + 0.08, y - 0.04, y + 0.1, 0, 0.09, mul(col, 1.1));
      return;
    }
    case 'stripes': { // a sloped canvas awning in two colours with a hanging edge
      const n = Math.max(2, Math.round(w / 0.45));
      for (let j = 0; j < n; j++) {
        const p = a0 + (w * j) / n, q = a0 + (w * (j + 1)) / n, cc = j % 2 ? c2 : col;
        for (const s of [1, -1]) k.quad(S, f.p(p, y, 1.05), f.p(q, y, 1.05), f.p(q, y + h, 0.04), f.p(p, y + h, 0.04), { hint: [f.outX * s, s, f.outZ * s], color: s > 0 ? cc : mul(cc, 0.55) });
        f.st(p, q, y - 0.22, y, 1.05, cc);
      }
      return;
    }
    case 'post': { // a lamp or signal pole painted in three bands
      const p = f.p(a, 0, off || 2.4), H = t.h ?? 5.2;
      k.cyl(S, p[0], p[2], 0.11, 0, H, fine ? 8 : 5, { color: 0x5b5f62 });
      [0x9c2420, 0x17181a, 0x2c6b38].forEach((cc, j) => k.cyl(S, p[0], p[2], 0.118, 1.9 - j * 0.34, 2.24 - j * 0.34, fine ? 8 : 5, { color: cc, noTop: true }));
      k.solidCircle(p[0], p[2], 0.16); return;
    }
    case 'hydrant': {
      const o = off || 1.6, p = f.p(a, 0, o);
      k.cyl(S, p[0], p[2], 0.17, 0, 0.72, 8, { color: 0xb63a2b }); k.cone(S, p[0], p[2], 0.17, 0.72, 0.86, 8, { color: 0xb63a2b }); k.solidCircle(p[0], p[2], 0.2);
      for (const d of [-0.55, 0.55]) { const q = f.p(a + d, 0, o); k.cyl(S, q[0], q[2], 0.07, 0, 0.95, 6, { color: 0xe0b62a }); k.solidCircle(q[0], q[2], 0.08); }
      return;
    }
    case 'dish': { // a satellite dish on a mast, on the roof edge
      const p = f.p(a, 0, -0.4);
      f.bar(a, y, -0.4, a, y + 0.7, -0.4, 0.05, 0x2e2f31); satelliteDish(k, S, [p[0], y + 0.75, p[2]], [f.outX, f.outZ], 0.42, fine); return;
    }
    case 'tube': { const p = f.p(a, 0, 0.12); k.cyl(S, p[0], p[2], 0.07, y, y + h, 6, { color: 0x0c0c0d }); return; }
    default: return;
  }
}
