/**
 * Hats and scarves for the realistic people (RP-LOOKS): smooth shells laid round each person's own measured head, in place of the low-poly hats
 * of the old bodies. A shell is a closed ring of columns from the rim to the crown; its radius is the skull (hair is pressed in to it first, see
 * rocketBuild `press`) or whatever of the head stands further out, plus the cloth. The rim folds inward, so no daylight shows between cloth and skin.
 */
import * as THREE from 'three';
import { SWATCH, uvIn, type Piece, type V3 } from './pedPiecesKit';

export type RocketHat = 'beanie' | 'fitted' | 'snapback' | 'kufi' | 'kippah' | 'durag' | 'headscarf' | 'hijab' | 'bucket' | 'flatCap' | 'fedora';
export interface HeadFit {
  /** centre and half sizes of the skull */ c: V3; R: V3; eyeY: number; chinY: number;
  /** points of the head and neck as it will be worn (hair pressed in) */ points: ArrayLike<number>;
}
interface Style {
  /** height of the rim over the eyes: front, side, back (metres) */ rim: [number, number, number];
  cloth: number; /** added to the height of the crown */ tall: number; /** 1 a skull, 2 and more boxier */ square: number;
  /** a turned-up cuff: height, thickness */ cuff?: [number, number];
  /** brim: length, half angle (radians, PI all round), drop at the end, drop at its sides */ brim?: [number, number, number, number];
  /** stuffed out at the back */ back?: number; /** pushed forward over the brim */ front?: number;
}
const STYLE: Record<Exclude<RocketHat, 'hijab'>, Style> = {
  beanie: { rim: [0.046, 0.016, -0.004], cloth: 0.006, tall: 0.016, square: 1, cuff: [0.045, 0.005] },
  fitted: { rim: [0.05, 0.024, 0.014], cloth: 0.006, tall: 0.012, square: 1.25, brim: [0.07, 0.95, 0.014, 0.022] },
  snapback: { rim: [0.05, 0.024, 0.014], cloth: 0.007, tall: 0.018, square: 1.4, brim: [0.072, 1.0, 0.006, 0.006] },
  kufi: { rim: [0.056, 0.036, 0.022], cloth: 0.005, tall: -0.004, square: 2.2 },
  kippah: { rim: [0, 0, 0], cloth: 0.004, tall: 0, square: 1 },
  durag: { rim: [0.056, 0.022, -0.045], cloth: 0.0035, tall: 0, square: 1 },
  headscarf: { rim: [0.056, 0.02, -0.05], cloth: 0.007, tall: 0.01, square: 1, back: 0.034 },
  bucket: { rim: [0.046, 0.03, 0.02], cloth: 0.008, tall: 0.008, square: 1.9, brim: [0.05, Math.PI, 0.034, 0] },
  flatCap: { rim: [0.05, 0.026, 0.016], cloth: 0.009, tall: 0.004, square: 1.6, brim: [0.042, 0.95, 0.012, 0.016], front: 0.02 },
  fedora: { rim: [0.05, 0.034, 0.026], cloth: 0.007, tall: 0.03, square: 2.2, brim: [0.052, Math.PI, 0.002, -0.012] },
};
export const ROCKET_HATS: ReadonlySet<string> = new Set([...Object.keys(STYLE), 'hijab']);

const ease = (t: number): number => { const x = Math.min(1, Math.max(0, t)); return x * x * (3 - 2 * x); };

/** furthest reach of the head from its upright axis, by direction and height, never less than its neighbours suggest */
function reach(f: HeadFit): (th: number, y: number) => number {
  const A = 24, H = 26, y0 = f.chinY - 0.1, y1 = f.c[1] + f.R[1] + 0.03, m = new Float32Array(A * H), P = f.points;
  for (let i = 0; i < P.length; i += 3) {
    const k = Math.floor(((P[i + 1] - y0) / (y1 - y0)) * H); if (k < 0 || k >= H) continue;
    const x = P[i] - f.c[0], z = P[i + 2] - f.c[2], a = ((Math.round((Math.atan2(x, -z) / (2 * Math.PI)) * A) % A) + A) % A, r = Math.hypot(x, z);
    if (r > m[k * A + a]) m[k * A + a] = r;
  }
  const at = (a: number, k: number): number => m[Math.min(H - 1, Math.max(0, k)) * A + (((a % A) + A) % A)], s = new Float32Array(A * H);
  for (let k = 0; k < H; k++) for (let a = 0; a < A; a++) s[k * A + a] = Math.max(at(a, k), 0.5 * (at(a - 1, k) + at(a + 1, k)), 0.5 * (at(a, k - 1) + at(a, k + 1)));
  return (th, y) => {
    const u = (((th / (2 * Math.PI)) * A) % A + A) % A, v = Math.min(H - 1, Math.max(0, ((y - y0) / (y1 - y0)) * H - 0.5)), a = Math.floor(u), k = Math.floor(v), fu = u - a, fv = v - k;
    const g = (x: number, q: number): number => s[Math.min(H - 1, q) * A + (x % A)];
    return (g(a, k) * (1 - fu) + g(a + 1, k) * fu) * (1 - fv) + (g(a, k + 1) * (1 - fu) + g(a + 1, k + 1) * fu) * fv;
  };
}

class Shell {
  p: number[] = []; c: number[] = []; ix: number[] = [];
  row(points: V3[], shade: number): number { const s = this.p.length / 3; for (const q of points) { this.p.push(...q); this.c.push(shade, shade, shade); } return s; }
  /** joins rows of `n` points; `closed` joins the last column to the first */
  skin(rows: number[], n: number, closed: boolean, flip = false): void {
    for (let r = 0; r + 1 < rows.length; r++) for (let i = 0; i < (closed ? n : n - 1); i++) {
      const a = rows[r] + i, b = rows[r] + ((i + 1) % n), c = rows[r + 1] + i, d = rows[r + 1] + ((i + 1) % n);
      if (flip) this.ix.push(a, b, c, b, d, c); else this.ix.push(a, c, b, b, c, d);
    }
  }
  piece(): Piece {
    const g = new THREE.BufferGeometry(), n = this.p.length / 3, uv = new Float32Array(n * 2), si = new Uint8Array(n * 4), sw = new Float32Array(n * 4), [u, v] = uvIn(SWATCH.hat, 0.5, 0.5);
    for (let i = 0; i < n; i++) { uv[i * 2] = u; uv[i * 2 + 1] = v; si[i * 4] = 3; sw[i * 4] = 1; }
    g.setAttribute('position', new THREE.BufferAttribute(Float32Array.from(this.p), 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.BufferAttribute(Float32Array.from(this.c), 3));
    g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4));
    // triangles that have shrunk to nothing (the crown's middle) would leave the normals to chance
    const P = this.p, keep: number[] = [];
    for (let i = 0; i < this.ix.length; i += 3) { const [a, b, c] = [this.ix[i], this.ix[i + 1], this.ix[i + 2]], d = (q: number, r: number): number => Math.hypot(P[q * 3] - P[r * 3], P[q * 3 + 1] - P[r * 3 + 1], P[q * 3 + 2] - P[r * 3 + 2]); if (d(a, b) > 1e-5 && d(b, c) > 1e-5 && d(a, c) > 1e-5) keep.push(a, b, c); }
    g.setIndex(keep); g.computeVertexNormals();
    const N = g.getAttribute('normal'); for (let i = 0; i < n; i++) if (Math.hypot(N.getX(i), N.getY(i), N.getZ(i)) < 0.5) N.setXYZ(i, 0, 1, 0);
    return { geo: g } as Piece;
  }
}

function hijab(f: HeadFit, hi: boolean): Piece {
  const s = new Shell(), n = hi ? 25 : 15, far = reach(f), rows: number[] = [], top = f.c[1] + f.R[1] + 0.006, foot = f.chinY - 0.085, m = hi ? 15 : 8;
  // half width of the opening for the face, by height: closed over the hairline, widest at the cheekbones, closed again under the chin
  const open = (y: number): number => { const a = f.eyeY + 0.062, b = f.chinY - 0.006; if (y >= a || y <= b) return 0; const t = (y - b) / (a - b); return 0.92 * Math.pow(Math.sin(Math.PI * Math.pow(t, 0.8)), 0.55); };
  const at = (th: number, y: number, add: number): V3 => {
    const q = Math.min(1, Math.max(-1, (y - f.c[1]) / (f.R[1] + 0.006))), e = y > f.c[1] ? Math.sqrt(Math.max(0, 1 - q * q)) : 1 - 0.35 * ease((f.c[1] - y) / 0.17), sx = Math.sin(th), cz = Math.cos(th);
    const skull = 1 / Math.hypot(sx / f.R[0], cz / f.R[2]), below = ease((f.chinY + 0.02 - y) / 0.05), fold = 0.0035 * below * Math.sin(th * 5 + y * 90) + 0.0015 * Math.sin(y * 210 + 2 * cz);
    const r = Math.max(skull * e, y < top - 0.02 ? far(th, y) : 0) + 0.006 + fold + add; return [f.c[0] + sx * r, y, f.c[2] - cz * r];
  };
  for (const inner of [true, false]) {
    for (let k = 0; k <= m; k++) {
      const t = k / m, y = foot + (top - foot) * (1 - Math.pow(1 - t, 1.25)), o = open(y);
      if (inner) continue;
      const pts: V3[] = []; for (let i = 0; i < n; i++) { const u = i / (n - 1), th = o + u * (2 * Math.PI - 2 * o), edge = Math.min(u, 1 - u) * (n - 1); pts.push(at(th, y, k === 0 ? -0.012 : edge < 0.5 && o > 0 ? -0.006 : edge < 1.5 && o > 0 ? 0.002 : 0)); }
      rows.push(s.row(pts, k === 0 ? 0.6 : 1));
    }
  }
  s.skin(rows, n, false);
  return s.piece();
}

export function rocketHat(kind: RocketHat, f: HeadFit, detail: 'hi' | 'mid'): Piece {
  const hi = detail === 'hi'; if (kind === 'hijab') return hijab(f, hi);
  const o = STYLE[kind], s = new Shell(), n = hi ? 24 : 14, up = hi ? 7 : 4, far = reach(f), cap = kind === 'kippah';
  const Ry = f.R[1] + o.cloth + o.tall;
  const rimY = (th: number): number => { const c = Math.cos(th), a = c > 0 ? o.rim[1] + (o.rim[0] - o.rim[1]) * ease(c) : o.rim[1] + (o.rim[2] - o.rim[1]) * ease(-c * 1.35); return f.eyeY + a; };
  const lo = (th: number): number => (cap ? 0.86 : Math.asin(Math.max(-0.95, Math.min(0.95, (rimY(th) - f.c[1]) / Ry))));
  const at = (th: number, phi: number, add: number): V3 => {
    const sx = Math.sin(th), cz = Math.cos(th), y = f.c[1] + Ry * Math.sin(phi) + (cap ? 0.001 : 0), skull = 1 / Math.hypot(sx / f.R[0], cz / f.R[2]);
    // a squarer crown keeps its width further up
    const w = Math.pow(Math.max(0, Math.cos(phi)), 1 / o.square), h = Math.max(0, Math.sin(phi)), want = far(th, y);
    let r = Math.max((skull + o.cloth) * w, phi < 1.15 ? want + o.cloth * 0.7 : 0) + add * w;
    if (o.back) r += o.back * Math.max(0, -cz) * ease(h * 1.6) * w; if (o.front) r += o.front * Math.max(0, cz) * ease(1 - h) * w;
    const lift = cap ? 0.004 : kind === 'fedora' ? -0.016 * Math.exp(-((sx * r) / 0.022) * ((sx * r) / 0.022)) * ease((h - 0.75) * 5) : 0;
    return [f.c[0] + sx * r, y + lift, f.c[2] - cz * r + (cap ? 0.012 : 0)];
  };
  const ring = (phiOf: (th: number) => number, add: number, shade: number): number => { const pts: V3[] = []; for (let i = 0; i < n; i++) { const th = (i / n) * 2 * Math.PI; pts.push(at(th, phiOf(th), add)); } return s.row(pts, shade); };
  const rows: number[] = [ring(lo, -o.cloth - 0.004, 0.45), ring(lo, 0, 0.8)];
  if (o.cuff) {
    const [h, thick] = o.cuff, mid = (k: number) => (th: number): number => lo(th) + (h / Ry) * k;
    rows.push(ring(mid(0.1), thick, 1), ring(mid(0.9), thick, 1), ring(mid(1), thick * 0.4, 0.78), ring(mid(1.02), 0.0005, 0.7));
    for (let k = 1; k <= up; k++) rows.push(ring((th) => { const a = mid(1.02)(th); return a + (Math.PI / 2 - a) * (k / up); }, 0, 1));
  } else for (let k = 1; k <= up; k++) rows.push(ring((th) => { const a = lo(th); return a + (Math.PI / 2 - a) * (k / up); }, 0, 1));
  s.skin(rows, n, true);
  if (o.brim) {
    const [long, half, drop, side] = o.brim, all = half > 3, m = all ? n : hi ? 13 : 7;
    const line = (t: number, under: boolean): V3[] => { const pts: V3[] = []; for (let i = 0; i < m; i++) {
      const th = all ? (i / m) * 2 * Math.PI : -half + (2 * half * i) / (m - 1), e = all ? 1 : Math.sqrt(Math.max(0, 1 - Math.pow(th / half, 4))), b = at(th, lo(th) + 0.02, -0.001), sx = Math.sin(th), cz = Math.cos(th), L = long * e * t;
      // a peak runs forward more than outward
      const dx = all ? sx : sx * 0.35, dz = all ? cz : 0.94; pts.push([b[0] + dx * L, b[1] - drop * t * (all ? 1 : e) - side * Math.pow(Math.abs(Math.sin(th)), 2) * (all ? t : 0.3 + 0.7 * t) - (under ? 0.0028 : 0), b[2] - dz * L]); } return pts; };
    const steps = hi ? [0, 0.5, 1] : [0, 1], a = steps.map((t) => s.row(line(t, false), 0.98)), b = steps.map((t) => s.row(line(t, true), 0.6));
    s.skin(a, m, all, true); s.skin(b, m, all); s.skin([a[a.length - 1], b[b.length - 1]], m, all, true);
  }
  return s.piece();
}
