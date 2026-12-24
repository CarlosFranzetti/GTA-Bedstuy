/**
 * SCHOOLSIDE builders: the south side of Kosciuszko St between Throop and the school, the folded-roof church, and the modern brick
 * corner across Throop. Massing from the open lot data; the look is built from scratch, by eye, with invented names and wording.
 *
 * Local frame as in kit.ts: x along the frontage, z into the site, y = 0 on the sidewalk. Walls are worked as "faces" (a start point,
 * a direction along the wall, an outward normal), so one window routine serves every side of every building.
 * One extra material (`grain`: vertex-coloured, a faint noise) carries stucco, painted courts, frames, bands and metal in ONE draw per site.
 */
import * as THREE from 'three';
import type { Rng } from '@/core/Rng';
import type { BuildCtx } from './buildPark';
import type { Kit, V3 } from './kit';
import { bench, flatRoof, hedge, shrub, signBoard, tree, type Dir2 } from './parts';
import { signMaterial } from './signs';

type Pt = [number, number];

// ----------------------------------------------------------------------------------------------- materials of this file

interface KoscMats { grain: THREE.MeshStandardMaterial; shingle: THREE.MeshStandardMaterial; ribbed: THREE.MeshStandardMaterial }
const cache = new WeakMap<object, KoscMats>();

function noiseTex(n: number, f: (x: number, y: number, r: number) => number): THREE.DataTexture {
  const data = new Uint8Array(n * n * 4);
  let s = 90210;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    const v = Math.max(0, Math.min(255, Math.round(255 * f(x, y, s / 4294967296))));
    const k = (y * n + x) * 4;
    data[k] = data[k + 1] = data[k + 2] = v; data[k + 3] = 255;
  }
  const t = new THREE.DataTexture(data, n, n, THREE.RGBAFormat);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4;
  t.needsUpdate = true;
  return t;
}

/** no canvas: phone tiers cap 2D canvas memory. Three textures of 64 px (16 kB each) and 128 px. */
function mats(lib: object): KoscMats {
  let m = cache.get(lib);
  if (m) return m;
  const grain = new THREE.MeshStandardMaterial({ map: noiseTex(64, (_x, _y, r) => 0.955 + r * 0.045), vertexColors: true, roughness: 0.9, metalness: 0.02 });
  grain.name = 'lm:grain';
  // shingles: eight courses of tabs, each course offset, a dark lower edge and a tab-to-tab tone step
  const tab = (x: number, c: number): number => ((Math.floor((x + (c % 2) * 8 + (c % 3) * 3) / 16) * 73 + c * 151) % 17) / 17;
  const shingle = new THREE.MeshStandardMaterial({ map: noiseTex(128, (x, y, r) => {
    const c = y >> 4, e = y & 15;
    return (0.72 + tab(x, c) * 0.2 + r * 0.08) * (e < 2 ? 0.62 : 1) * (((x + (c % 2) * 8 + (c % 3) * 3) & 15) < 1 ? 0.8 : 1);
  }), vertexColors: true, roughness: 0.95, metalness: 0 });
  shingle.name = 'lm:shingle';
  // split-face block with upright ribs: 8 ribs across, mortar courses every 32 px
  const ribbed = new THREE.MeshStandardMaterial({ map: noiseTex(128, (x, y, r) => {
    const p = (x & 15) / 15;
    return (p < 0.3 ? 0.55 : 0.84 + 0.12 * Math.sin((p - 0.3) / 0.7 * Math.PI)) * (0.88 + r * 0.12) * ((y & 31) < 2 ? 0.8 : 1);
  }), vertexColors: true, roughness: 0.95, metalness: 0 });
  ribbed.name = 'lm:ribbed';
  m = { grain, shingle, ribbed };
  cache.set(lib, m);
  return m;
}

// ----------------------------------------------------------------------------------------------- faces

/** a wall plane: u runs along (ux, uz) from (x0, z0), v is height, `out` the outward normal */
interface Face { x0: number; z0: number; ux: number; uz: number; out: Dir2; len: number }
const north = (x0: number, x1: number, z: number): Face => ({ x0, z0: z, ux: 1, uz: 0, out: [0, -1], len: x1 - x0 });
const south = (x0: number, x1: number, z: number): Face => ({ x0, z0: z, ux: 1, uz: 0, out: [0, 1], len: x1 - x0 });
const west = (z0: number, z1: number, x: number): Face => ({ x0: x, z0, ux: 0, uz: 1, out: [-1, 0], len: z1 - z0 });
const east = (z0: number, z1: number, x: number): Face => ({ x0: x, z0, ux: 0, uz: 1, out: [1, 0], len: z1 - z0 });
const P = (f: Face, u: number, v: number, o: number): V3 => [f.x0 + f.ux * u + f.out[0] * o, v, f.z0 + f.uz * u + f.out[1] * o];

/** a flat rectangle on a face */
function rect(k: Kit, m: THREE.Material, f: Face, u0: number, v0: number, u1: number, v1: number, off: number, color?: number, unit = false): void {
  k.quad(m, P(f, u0, v0, off), P(f, u1, v0, off), P(f, u1, v1, off), P(f, u0, v1, off), { hint: [f.out[0], 0, f.out[1]], color, ...(unit ? { ru: 1, rv: 1 } : {}) });
}
/** a slab standing proud of a face between offsets o0 and o1: front, top, underside and the two ends */
function slab(k: Kit, m: THREE.Material, f: Face, u0: number, v0: number, u1: number, v1: number, o0: number, o1: number, color?: number): void {
  rect(k, m, f, u0, v0, u1, v1, o1, color);
  k.quad(m, P(f, u0, v1, o0), P(f, u1, v1, o0), P(f, u1, v1, o1), P(f, u0, v1, o1), { hint: [0, 1, 0], color });
  k.quad(m, P(f, u0, v0, o0), P(f, u1, v0, o0), P(f, u1, v0, o1), P(f, u0, v0, o1), { hint: [0, -1, 0], color });
  k.quad(m, P(f, u0, v0, o0), P(f, u0, v0, o1), P(f, u0, v1, o1), P(f, u0, v1, o0), { hint: [-f.ux, 0, -f.uz], color });
  k.quad(m, P(f, u1, v0, o0), P(f, u1, v0, o1), P(f, u1, v1, o1), P(f, u1, v1, o0), { hint: [f.ux, 0, f.uz], color });
}

interface Win { /** old houses: openings a few centimetres off line and size, the odd one boarded */ off?: boolean; w: number; h: number; frame?: number; sill?: number | null; head?: number | null; ac?: number; panes?: number }
/** the glass part of the shared window sheet (its painted frame, about 9 percent a side and the sill, is cropped away) */
const pane = (k: Kit, f: Face, u0: number, v0: number, u1: number, v1: number, off: number, variant: number): void => k.quad(k.m('window', variant), P(f, u0, v0, off), P(f, u1, v0, off), P(f, u1, v1, off), P(f, u0, v1, off), { hint: [f.out[0], 0, f.out[1]], uv: [0.1, 0.18, 0.9, 0.9] });
const DARKGLASS = 0x2f383d, BLACK = 0x1d1e21, IRON = 0x1a1b1d, CREAM = 0xcfc5ac;

/** one window: frame, glass, upright mullions, a meeting rail, a sill or a head, an air-conditioner sleeve below (share `ac` of the windows) */
function win(k: Kit, G: KoscMats, f: Face, u: number, v: number, o: Win, variant: number, ac: boolean): void {
  const fr = o.frame ?? BLACK, t = 0.09;
  const u0 = u - o.w / 2, u1 = u + o.w / 2;
  rect(k, G.grain, f, u0 - t, v - t, u1 + t, v + o.h + t, 0.03, fr);
  const n = o.panes ?? 2;
  pane(k, f, u0, v, u1, v + o.h, 0.055, n === 2 ? variant : 1);
  rect(k, G.grain, f, u0, v + o.h * 0.485, u1, v + o.h * 0.565, 0.07, fr); // over the pale meeting rail
  for (let i = 1; i < n; i++) { const m = u0 + (o.w * i) / n; rect(k, G.grain, f, m - 0.035, v, m + 0.035, v + o.h, 0.075, fr); }
  if (o.sill != null) slab(k, G.grain, f, u0 - 0.14, v - 0.2, u1 + 0.14, v - 0.06, 0, 0.12, o.sill);
  if (o.head != null) rect(k, G.grain, f, u0 - 0.16, v + o.h + 0.06, u1 + 0.16, v + o.h + 0.3, 0.06, o.head);
  if (ac) rect(k, G.grain, f, u0, v, u1, v + 0.42, 0.09, 0x2b2d30);
}

/** a grid of windows at the given positions along a face */
function winGrid(k: Kit, G: KoscMats, f: Face, us: readonly number[], y0: number, floors: number, fh: number, o: Win, rng: Rng, skip?: (i: number, fl: number) => boolean): void {
  if (k.far) return;
  for (let fl = 0; fl < floors; fl++) for (let i = 0; i < us.length; i++) {
    const v = rng.int(0, 1), a = rng.next() < (o.ac ?? 0);
    if (skip?.(i, fl)) continue;
    if (!o.off) { win(k, G, f, us[i], y0 + fl * fh, o, v, a); continue; }
    const j = (m: number): number => (rng.next() - 0.5) * 2 * m, u = us[i] + j(0.07), y = y0 + fl * fh + j(0.05), O = { ...o, w: o.w + j(0.08), h: o.h + j(0.07) };
    if (rng.next() < 0.05) patch(k, G, f, u - O.w / 2, y, O.w, O.h, 0x8c7a5c, rng); // boarded
    else win(k, G, f, u, y, O, v, a);
  }
}
const spread = (a: number, b: number, n: number): number[] => Array.from({ length: n }, (_, i) => a + ((i + 0.5) * (b - a)) / n);

/** rain streaks and soot: thin darker strips hanging from a line, uneven in length (paint on the wall, no texture) */
function streaks(k: Kit, G: KoscMats, f: Face, u0: number, u1: number, top: number, len: number, n: number, color: number, rng: Rng): void {
  if (k.far) return;
  for (let i = 0; i < n; i++) { const u = u0 + rng.next() * (u1 - u0), w = 0.04 + rng.next() * 0.16, l = len * (0.35 + rng.next() * 0.65); k.tri(G.grain, P(f, u, top, 0.024), P(f, u + w, top, 0.024), P(f, u + w * 0.4, top - l, 0.024), { hint: [f.out[0], 0, f.out[1]], color }); }
}
/** a repair: a rectangle of render or mismatched paint a little off square */
function patch(k: Kit, G: KoscMats, f: Face, u: number, v: number, w: number, h: number, color: number, rng: Rng): void {
  if (k.far) return;
  const j = (): number => (rng.next() - 0.5) * 0.22;
  k.quad(G.grain, P(f, u + j(), v + j(), 0.02), P(f, u + w + j(), v + j(), 0.02), P(f, u + w + j(), v + h + j(), 0.02), P(f, u + j(), v + h + j(), 0.02), { hint: [f.out[0], 0, f.out[1]], color });
}
/** clapboard siding: level laps with a shadow line under each */
function siding(k: Kit, G: KoscMats, f: Face, v0: number, v1: number, color: number): void {
  if (k.far) return;
  for (let v = v0; v < v1 - 0.05; v += 0.24) k.quad(G.grain, P(f, 0, v, 0.055), P(f, f.len, v, 0.055), P(f, f.len, Math.min(v1, v + 0.24), 0.012), P(f, 0, Math.min(v1, v + 0.24), 0.012), { hint: [f.out[0], 0.2, f.out[1]], color });
  for (let v = v0; v < v1; v += 0.24) rect(k, G.grain, f, 0, v - 0.012, f.len, v + 0.012, 0.057, new THREE.Color(color).multiplyScalar(0.6).getHex());
}

/** a horizontal course proud of the wall */
const course = (k: Kit, G: KoscMats, f: Face, v0: number, v1: number, o: number, color: number, u0 = 0, u1 = f.len): void => { if (!k.far) slab(k, G.grain, f, u0, v0, u1, v1, 0, o, color); };

function door(k: Kit, G: KoscMats, f: Face, u: number, w: number, h: number, color: number, leaves = 2, glass = false): void {
  if (k.far) return;
  rect(k, G.grain, f, u - w / 2 - 0.12, 0, u + w / 2 + 0.12, h + 0.12, 0.04, BLACK);
  for (let i = 0; i < leaves; i++) {
    const a = u - w / 2 + (w * i) / leaves + 0.03, b = u - w / 2 + (w * (i + 1)) / leaves - 0.03;
    if (glass) rect(k, G.grain, f, a + 0.07, 0.25, b - 0.07, h - 0.08, 0.07, DARKGLASS);
    else rect(k, G.grain, f, a, 0.04, b, h, 0.06, color);
    rect(k, G.grain, f, b - 0.16, 0.95, b - 0.11, 1.35, 0.1, 0xb9bcbe);
  }
}

/** tall black pickets between two rails, square posts, colliders on the closed runs; `gaps` are [from, to] along the run */
function pickets(k: Kit, x0: number, z0: number, x1: number, z1: number, detail: number, o: { h?: number; gaps?: Pt[]; step?: number; collide?: boolean } = {}): void {
  const L = Math.hypot(x1 - x0, z1 - z0), ux = (x1 - x0) / L, uz = (z1 - z0) / L, h = o.h ?? 2.3;
  const segs: Pt[] = [];
  let s = 0;
  for (const g of o.gaps ?? []) { if (g[0] > s) segs.push([s, g[0]]); s = g[1]; }
  if (s < L) segs.push([s, L]);
  if (o.collide !== false) for (const [a, b] of segs) k.solidSeg(x0 + ux * a, z0 + uz * a, x0 + ux * b, z0 + uz * b);
  if (k.far) return;
  const step = (o.step ?? 0.15) * (detail === 0 ? 2.2 : detail === 1 ? 1.25 : 1);
  for (const [a, b] of segs) {
    const at = (t: number, y: number): V3 => [x0 + ux * t, y, z0 + uz * t];
    k.bar(k.flatM, at(a, 0.22), at(b, 0.22), 0.045, { color: IRON });
    k.bar(k.flatM, at(a, h - 0.2), at(b, h - 0.2), 0.045, { color: IRON });
    const np = Math.max(1, Math.round((b - a) / 2.4));
    for (let i = 0; i <= np; i++) { const q = at(a + ((b - a) * i) / np, 0); k.box(k.flatM, q[0] - 0.035, 0, q[2] - 0.035, q[0] + 0.035, h + 0.06, q[2] + 0.035, { color: IRON }); }
    const n = Math.floor((b - a) / step);
    for (let i = 1; i < n; i++) {
      const q = at(a + ((b - a) * i) / n, 0), r = 0.016;
      const c: Pt[] = [[q[0] + ux * r, q[2] + uz * r], [q[0] - ux * r * 0.5 - uz * r, q[2] - uz * r * 0.5 + ux * r], [q[0] - ux * r * 0.5 + uz * r, q[2] - uz * r * 0.5 - ux * r]];
      for (let j = 0; j < 3; j++) {
        const A = c[j], B = c[(j + 1) % 3];
        k.quad(k.flatM, [A[0], 0.05, A[1]], [B[0], 0.05, B[1]], [B[0], h, B[1]], [A[0], h, A[1]], { hint: [(A[0] + B[0]) / 2 - q[0], 0, (A[1] + B[1]) / 2 - q[2]], color: IRON });
      }
    }
  }
}

/** iron fire escape: platforms with rails at each y, a stair flight between them, a drop ladder */
function fireEscape(k: Kit, f: Face, u0: number, u1: number, ys: readonly number[]): void {
  if (k.far) return;
  const m = k.flatM, c = { color: 0x232427 }, d = 1.05;
  ys.forEach((y, i) => {
    slab(k, m, f, u0, y - 0.07, u1, y, 0.02, d, 0x232427);
    for (const r of [0.5, 0.98]) {
      k.bar(m, P(f, u0, y + r, d), P(f, u1, y + r, d), 0.04, c);
      k.bar(m, P(f, u0, y + r, 0), P(f, u0, y + r, d), 0.04, c); k.bar(m, P(f, u1, y + r, 0), P(f, u1, y + r, d), 0.04, c);
    }
    for (let u = u0; u <= u1 + 0.01; u += (u1 - u0) / 8) k.bar(m, P(f, u, y, d), P(f, u, y + 0.98, d), 0.03, c);
    k.bar(m, P(f, u0 + 0.1, y - 0.06, d - 0.05), P(f, u0 + 0.1, y - 1.0, 0.02), 0.05, c); k.bar(m, P(f, u1 - 0.1, y - 0.06, d - 0.05), P(f, u1 - 0.1, y - 1.0, 0.02), 0.05, c);
    if (i > 0) {
      const l = ys[i - 1], a = i % 2 ? u0 + 0.5 : u1 - 0.5, b = i % 2 ? u1 - 0.5 : u0 + 0.5;
      for (const o of [0.3, 0.8]) k.bar(m, P(f, a, l, o), P(f, b, y, o), 0.06, c);
      for (let s = 1; s < 9; s++) { const t = s / 9; k.bar(m, P(f, a + (b - a) * t, l + (y - l) * t, 0.3), P(f, a + (b - a) * t, l + (y - l) * t, 0.8), 0.05, c); }
    }
  });
  for (const o of [0, 0.4]) k.bar(m, P(f, u0 + 0.6 + o, ys[0] - 2.6, d + 0.05), P(f, u0 + 0.6 + o, ys[0] + 0.9, d + 0.05), 0.035, c);
}

/** boxes of plant on a flat roof: pale fan units and a bulkhead */
function roofUnit(k: Kit, G: KoscMats, x: number, z: number, y: number, w = 2.4, d = 1.4, h = 1.2, color = 0xb9b4a3): void {
  k.box(G.grain, x, y + 0.15, z, x + w, y + 0.15 + h, z + d, { color });
  if (!k.far) for (const s of [0.27, 0.73]) k.cyl(k.flatM, x + w * s, z + d / 2, Math.min(w, d) * 0.3, y + 0.15 + h, y + 0.22 + h, 8, { color: 0x3a3c3e });
}

/** a building box: walls in the brick sheet with a tint, tar roof, parapet with a coping, collider */
function block(k: Kit, G: KoscMats, x0: number, z0: number, x1: number, z1: number, H: number, tint: number, coping: number, parapet = 0.7, roofColor?: number, wall?: THREE.Material): void {
  const b = wall ?? k.m('brickRed', 0), top = roofColor === undefined ? k.m('tarRoof', 1) : null;
  k.box(b, x0, 0, z0, x1, H, z1, { noTop: true, color: tint });
  if (top) flatRoof(k, top, b, x0, z0, x1, z1, H, 0.02);
  else k.floor(G.grain, [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], H + 0.05, { color: roofColor });
  if (parapet > 0) for (const f of [north(x0, x1, z0), south(x0, x1, z1), west(z0, z1, x0), east(z0, z1, x1)]) {
    k.quad(b, P(f, 0, H, 0), P(f, f.len, H, 0), P(f, f.len, H + parapet, 0), P(f, 0, H + parapet, 0), { hint: [f.out[0], 0, f.out[1]], color: tint });
    if (k.far) continue;
    k.quad(b, P(f, 0, H, -0.3), P(f, f.len, H, -0.3), P(f, f.len, H + parapet, -0.3), P(f, 0, H + parapet, -0.3), { hint: [-f.out[0], 0, -f.out[1]], color: tint });
    slab(k, G.grain, f, -0.05, H + parapet, f.len + 0.05, H + parapet + 0.14, -0.36, 0.07, coping);
  }
  k.solidRect(x0, z0, x1, z1);
}

// ----------------------------------------------------------------------------------------------- the school and its yard

const COURT = 0x5f94b8, COURT_DEEP = 0x44749c, LOOP = 0x9cc3d6, LOOP_EDGE = 0x4a7ba3, PAINT_RED = 0xa8564a, LINE = 0xe8ebe6, YARD = 0xc4c1b7, BASE_RED = 0x833a34;

function hoop(k: Kit, G: KoscMats, x: number, z: number, dx: number, dz: number): void {
  k.solidCircle(x, z, 0.16);
  if (k.far) return;
  const m = k.flatM, pole = { color: 0x9fb4be };
  k.cyl(m, x, z, 0.075, 0, 3.1, 7, pole);
  k.bar(m, [x, 3.05, z], [x + dx * 1.25, 3.35, z + dz * 1.25], 0.1, pole);
  k.bar(m, [x, 2.5, z], [x + dx * 1.25, 3.05, z + dz * 1.25], 0.06, pole);
  const f: Face = { x0: x + dx * 1.3 - Math.abs(dz) * 0.9, z0: z + dz * 1.3 - Math.abs(dx) * 0.9, ux: Math.abs(dz), uz: Math.abs(dx), out: [dx, dz], len: 1.8 };
  slab(k, G.grain, f, 0, 2.85, 1.8, 3.95, 0, 0.05, 0xe6e8e4);
  rect(k, G.grain, { ...f, out: [-dx, -dz] }, 0, 2.85, 1.8, 3.95, 0.01, 0xd5d8d4);
  for (const [a, b, c, d] of [[0.6, 3.05, 1.2, 3.1], [0.6, 3.45, 1.2, 3.5], [0.6, 3.05, 0.65, 3.5], [1.15, 3.05, 1.2, 3.5]] as const) rect(k, G.grain, f, a, b, c, d, 0.065, 0xa8342c);
  const cx = x + dx * 1.65, cz = z + dz * 1.65, r = 0.23;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2, b = ((i + 1) / 8) * Math.PI * 2;
    k.bar(m, [cx + Math.cos(a) * r, 3.05, cz + Math.sin(a) * r], [cx + Math.cos(b) * r, 3.05, cz + Math.sin(b) * r], 0.03, { color: 0xc6552c });
    k.bar(m, [cx + Math.cos(a) * r, 3.04, cz + Math.sin(a) * r], [cx + Math.cos(b) * r * 0.55, 2.62, cz + Math.sin(b) * r * 0.55], 0.015, { color: 0xdedede });
  }
}

/** a dark steel picnic table with two fixed benches, long side along x */
function picnic(k: Kit, x: number, z: number): void {
  k.solidRect(x - 0.95, z - 0.75, x + 0.95, z + 0.75);
  if (k.far) return;
  const m = k.flatM, c = { color: 0x2f3634 };
  k.box(m, x - 0.95, 0.7, z - 0.36, x + 0.95, 0.76, z + 0.36, { ...c, bottom: true });
  for (const s of [-1, 1]) k.box(m, x - 0.95, 0.42, z + s * 0.68 - 0.14, x + 0.95, 0.47, z + s * 0.68 + 0.14, { ...c, bottom: true });
  for (const s of [-0.65, 0.65]) { k.box(m, x + s - 0.05, 0, z - 0.06, x + s + 0.05, 0.7, z + 0.06, c); k.box(m, x + s - 0.04, 0.32, z - 0.7, x + s + 0.04, 0.4, z + 0.7, c); }
}

function strip(k: Kit, m: THREE.Material, pts: readonly Pt[], a: number, b: number, y: number, color: number): void {
  const n = pts.length;
  const off = (i: number, d: number): V3 => {
    const p = pts[(i - 1 + n) % n], q = pts[i % n], r = pts[(i + 1) % n];
    let tx = r[0] - p[0], tz = r[1] - p[1]; const l = Math.hypot(tx, tz) || 1; tx /= l; tz /= l;
    return [q[0] - tz * d, y, q[1] + tx * d];
  };
  for (let i = 0; i < n; i++) k.quad(m, off(i, a), off(i + 1, a), off(i + 1, b), off(i, b), { hint: [0, 1, 0], color });
}
/** a closed ring with rounded corners, `seg` steps a corner */
function rounded(c: readonly Pt[], r: number, seg: number): Pt[] {
  const out: Pt[] = [];
  const n = c.length;
  for (let i = 0; i < n; i++) {
    const p = c[(i - 1 + n) % n], q = c[i], s = c[(i + 1) % n];
    const la = Math.hypot(p[0] - q[0], p[1] - q[1]), lb = Math.hypot(s[0] - q[0], s[1] - q[1]);
    const A: Pt = [q[0] + ((p[0] - q[0]) / la) * r, q[1] + ((p[1] - q[1]) / la) * r], B: Pt = [q[0] + ((s[0] - q[0]) / lb) * r, q[1] + ((s[1] - q[1]) / lb) * r];
    for (let j = 0; j <= seg; j++) { const t = j / seg, u = 1 - t; out.push([u * u * A[0] + 2 * u * t * q[0] + t * t * B[0], u * u * A[1] + 2 * u * t * q[1] + t * t * B[1]]); }
  }
  return out;
}

/**
 * The school: brown-red brick with cream courses over a red-painted base, a four-storey block on the street, a link behind it and a
 * lower wing that reaches further into the yard on the avenue side. The yard (local x 0 to 45) runs through the block behind tall black
 * pickets, with an open gate on each street: plane trees, benches and picnic tables along the fence, a blue court, a running loop, a
 * planted island, a red painted field with two small courts and a chequered patch.
 */
export function* buildYardSchool(c: BuildCtx): Generator<void> {
  const { k, row, rng, detail } = c;
  const G = mats(k.lib), W = row.site.w, D = row.site.d;
  const BR = 0x6e5145, X0 = 45, X1 = W - 1, fh = 4.0;
  const nz0 = 2.6, nz1 = 19.6, sz0 = 44.5, sz1 = 60.4, sx = 34, lx0 = 78, lx1 = 95, HN = 16.6, HS = 12.8;
  const box = (x0: number, z0: number, x1: number, z1: number, y: number, color: number): void => k.floor(G.grain, [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], y, { color });
  // ground: the whole lot in worn concrete, then paint
  box(0, 0, W, D, 0.015, YARD);
  // buildings
  block(k, G, X0, nz0, X1, nz1, HN, BR, CREAM);
  block(k, G, sx, sz0, X1, sz1, HS, BR, CREAM);
  block(k, G, lx0, nz1, lx1, sz0, HN - 0.6, BR, CREAM);
  k.box(k.m('brickRed', 0), 60, HN, 8, 67, HN + 3, 14, { color: BR });
  yield;
  if (!k.far) {
    const faces: Array<[Face, number, number]> = [[north(X0, X1, nz0), HN, 1], [west(nz0, nz1, X0), HN, 0], [south(X0, lx0, nz1), HN, 1], [north(sx, lx0, sz0), HS, 1], [west(sz0, sz1, sx), HS, 1], [south(sx, X1, sz1), HS, 1], [west(nz1, sz0, lx0), HN - 0.6, 1]];
    for (const [f, H] of faces) {
      // the painted base, a thin course above it, one at each upper floor line and the deep cream band under the parapet
      rect(k, G.grain, f, 0, 0, f.len, 2.5, 0.035, BASE_RED);
      course(k, G, f, fh - 0.1, fh + 0.22, 0.09, CREAM);
      course(k, G, f, H - 1.0, H - 0.25, 0.14, CREAM);
      course(k, G, f, H - 0.12, H + 0.06, 0.2, 0xb9ae95);
    }
    for (const [f, H] of faces.slice(0, 6)) { streaks(k, G, f, 0.5, f.len - 0.5, H - 1.0, 1.4, Math.round(f.len / 5), 0x4d3a33, rng); streaks(k, G, f, 0.5, f.len - 0.5, 2.5, 1.6, Math.round(f.len / 6), 0x6b2f2a, rng); }
    const W1: Win = { w: 2.5, h: 1.95, frame: 0x3c4043, sill: CREAM, panes: 3, ac: 0.12 };
    const nU = spread(1.5, X1 - X0 - 1.5, 17), dN = 8;
    winGrid(k, G, faces[0][0], nU, 1.2, 4, fh, W1, rng, (i, f) => f === 0 && Math.abs(i - dN) < 1);
    winGrid(k, G, south(X0, lx0, nz1), spread(1, lx0 - X0 - 1, 7), 1.2, 4, fh, W1, rng);
    yield;
    // the blank gable toward the yard: only two high windows and a pair of red doors, as seen from the street
    winGrid(k, G, faces[1][0], [13.6], 1.2 + fh, 3, fh, W1, rng);
    door(k, G, faces[1][0], 6.2, 2.2, 2.3, 0xa03a31);
    door(k, G, faces[1][0], 10.4, 2.2, 2.3, 0xa03a31);
    slab(k, G.grain, faces[1][0], 4.6, 2.75, 12.0, 2.95, 0, 1.3, 0x7f2c27);
    winGrid(k, G, faces[3][0], spread(1, lx0 - sx - 1, 10), 1.2, 3, fh, W1, rng, (i, f) => f === 0 && (i === 2 || i === 6));
    door(k, G, faces[3][0], 1 + 4.2 * 2.5, 2, 2.3, 0xa03a31); door(k, G, faces[3][0], 1 + 4.2 * 6.5, 2, 2.3, 0xa03a31);
    winGrid(k, G, faces[4][0], spread(1, sz1 - sz0 - 1, 4), 1.2 + fh, 2, fh, W1, rng);
    winGrid(k, G, faces[5][0], spread(1.5, X1 - sx - 1.5, 20), 1.2, 3, fh, W1, rng, (i, f) => f === 0 && Math.abs(i - 9.5) < 1);
    winGrid(k, G, faces[6][0], spread(1, sz0 - nz1 - 1, 5), 1.2, 4, fh, W1, rng);
    // street doors under a flat canopy, the name in the band above; the same on the avenue
    for (const [f, u] of [[faces[0][0], nU[dN]], [faces[5][0], 44]] as Array<[Face, number]>) {
      door(k, G, f, u, 3.4, 2.5, 0x8e312b, 4);
      slab(k, G.grain, f, u - 3, 2.9, u + 3, 3.15, 0, 1.7, CREAM);
      const p = P(f, u, 3.25, 0.12);
      signBoard(k, row.name.toUpperCase(), p[0], 3.2, p[2], f.out, 6.4, '#6b2a25', '#efe6cf', 0.1);
    }
  } else yield;
  roofUnit(k, G, 70, 9, HN); roofUnit(k, G, 104, 6, HN, 3, 2); roofUnit(k, G, 52, 50, HS, 3.4, 2, 1.4);
  // ---- the yard
  const y1 = 0.026, y2 = 0.034, y3 = 0.042;
  const loop = rounded([[4.2, 7], [41, 7], [29.6, 58.5], [4.2, 58.5]], 6, k.far || detail === 0 ? 3 : 7);
  k.floor(G.grain, loop, y1, { color: 0x8fb0bf });
  // red field on the avenue side of the loop, with two pale games courts
  k.floor(G.grain, [[17, 56.5], [28.4, 56.5], [33.4, 33], [24.5, 26.5], [19.5, 38]], y2, { color: PAINT_RED });
  box(20.2, 48.4, 28.2, 54.6, y3, 0xc9c7bd); box(21.2, 40.2, 29, 46.4, y3, 0xc9c7bd);
  // the blue ball court along the street
  box(7.4, 10.4, 36.4, 24.4, y2, COURT);
  box(7.4, 13.6, 13.2, 21.2, y3, COURT_DEEP); box(30.6, 13.6, 36.4, 21.2, y3, COURT_DEEP);
  // a deep blue wedge of games between court, field and island
  k.floor(G.grain, [[18.6, 25.6], [24, 25.6], [18.8, 37], [15.4, 45], [12.6, 45], [16.6, 35]], y2, { color: COURT_DEEP });
  for (let i = 0; i < 6; i++) { const t = i / 6; box(20.6 - t * 5.8, 27 + t * 16, 21.7 - t * 5.8, 28.2 + t * 16, y3, i % 2 ? 0xe2c65a : LINE); }
  // chequers beside the tower
  for (let i = 0; i < 6; i++) for (let j = 0; j < 5; j++) box(5.8 + i * 1.5, 47.5 + j * 1.5, 7.3 + i * 1.5, 49 + j * 1.5, y2, (i + j) % 2 ? 0x55728c : 0xc4cfd4);
  strip(k, G.grain, loop, -1.7, 1.7, y3 + 0.006, LOOP);
  if (!k.far) {
    strip(k, G.grain, loop, -1.75, -1.55, y3 + 0.014, LOOP_EDGE); strip(k, G.grain, loop, 1.55, 1.75, y3 + 0.014, LOOP_EDGE); strip(k, G.grain, loop, -0.05, 0.05, y3 + 0.014, LINE);
    const line = (x0: number, z0: number, x1: number, z1: number, w = 0.07): void => { const y = y3 + 0.01; if (Math.abs(x1 - x0) > Math.abs(z1 - z0)) box(x0, z0 - w, x1, z0 + w, y, LINE); else box(x0 - w, z0, x0 + w, z1, y, LINE); };
    const frame = (x0: number, z0: number, x1: number, z1: number): void => { line(x0, z0, x1, z0); line(x0, z1, x1, z1); line(x0, z0, x0, z1); line(x1, z0, x1, z1); };
    frame(7.9, 10.9, 35.9, 23.9); line(21.9, 10.9, 21.9, 23.9); frame(7.9, 14, 13, 20.8); frame(30.8, 14, 35.9, 20.8);
    frame(20.6, 48.8, 27.8, 54.2); line(24.2, 48.8, 24.2, 54.2); frame(21.6, 40.6, 28.6, 46); line(25.1, 40.6, 25.1, 46);
    for (const [cx, r0] of [[21.9, 1.8], [13, 1.8], [30.8, 1.8]] as const) strip(k, G.grain, Array.from({ length: 20 }, (_, i): Pt => [cx + Math.cos((i / 20) * 6.2832) * r0, 17.4 + Math.sin((i / 20) * 6.2832) * r0]), -0.07, 0.07, y3 + 0.01, LINE);
    // cracks and a patch of newer concrete, worn paint at the hoops
    for (const [cx, cz, a, n] of [[3, 24, 0.5, 9], [40, 28, 2.2, 8], [35, 9, 0.2, 7], [30, 56, 3.3, 6]] as const) for (let i = 0, x = cx as number, z = cz as number, t = a as number; i < n; i++) { const x1 = x + Math.cos(t) * 0.8, z1 = z + Math.sin(t) * 0.8; k.quad(G.grain, [x, y3 + 0.012, z], [x1, y3 + 0.012, z1], [x1 + 0.05, y3 + 0.012, z1 + 0.05], [x + 0.05, y3 + 0.012, z + 0.05], { hint: [0, 1, 0], color: 0x74726b }); x = x1; z = z1; t += (rng.next() - 0.5) * 1.3; }
    box(38, 25, 41.4, 27.6, y1, 0xa9a69b); box(9.4, 16.2, 11.2, 18.6, y3 + 0.004, 0x5a83a2); box(32.6, 16.4, 34.2, 18.4, y3 + 0.004, 0x5a83a2);
    // the painted words, read from the street
    k.quad(signMaterial(k.lib, 'ONE MORE LAP', '#a8564a', '#f0ece0'), [32.2, y3 + 0.01, 31.6], [24.4, y3 + 0.01, 31.6], [24.4, y3 + 0.01, 33.6], [32.2, y3 + 0.01, 33.6], { hint: [0, 1, 0], uv: [0, 0, 1, 1] });
  }
  hoop(k, G, 7.0, 17.4, 1, 0); hoop(k, G, 36.8, 17.4, -1, 0);
  yield;
  // the planted island: bare earth, grass, shrubs and four young trees, benches round it
  const isl = rounded([[6.6, 27.4], [14, 27.4], [15.6, 32], [12.6, 43.6], [6.6, 43.6]], 2.4, 4);
  k.floor(G.grain, isl, 0.05, { color: 0x8a7a5e });
  k.floor(k.grassM, isl.map(([x, z]): Pt => [10.4 + (x - 10.4) * 0.82, 35.5 + (z - 35.5) * 0.86]), 0.09, { color: 0x6c7344 });
  if (!k.far) {
    strip(k, G.grain, isl, -0.1, 0.1, 0.13, 0x9b988e);
    for (const [x, z, h] of [[9, 30, 0.75], [11.8, 33.6, 0.62], [8.8, 37.4, 0.8], [10.6, 41.4, 0.58]] as const) tree(k, x, z, rng, h, true, detail < 2);
    for (let i = 0; i < (detail ? 9 : 4); i++) shrub(k, 7.8 + rng.next() * 5, 28.8 + rng.next() * 13, rng, 0.6 + rng.next() * 0.4);
    for (const z of [30, 34.6, 39]) bench(k, 5.8, z, [-1, 0]);
    for (const x of [8.6, 12]) bench(k, x, 26.6, [0, -1]);
    bench(k, 16.6, 30.4, [1, 0]);
  }
  // the play corner between the wings: rubber ground, a deck with a slide, a climbing frame
  box(48, 22, 75, 42, y1, 0x6f8f73); box(50, 24, 62, 40, y2, 0xb98a4e);
  if (!k.far) {
    const m = k.flatM;
    k.solidRect(53, 28, 57, 32);
    for (const [x, z] of [[53, 28], [57, 28], [53, 32], [57, 32]]) k.box(m, x - 0.06, 0, z - 0.06, x + 0.06, 3.3, z + 0.06, { color: 0x2f5f8f });
    k.box(m, 53, 1.4, 28, 57, 1.5, 32, { color: 0x8a8d8f, bottom: true });
    k.cone(m, 55, 30, 3, 3.2, 4.4, 4, { color: 0xb0453a });
    k.quad(m, [57, 1.5, 29.4], [60.4, 0.3, 29.4], [60.4, 0.3, 30.6], [57, 1.5, 30.6], { hint: [0, 1, 0], color: 0xd5a53c }); k.quad(m, [57, 1.5, 29.4], [60.4, 0.3, 29.4], [60.4, 0.25, 30.6], [57, 1.45, 30.6], { hint: [0, -1, 0], color: 0xb98d30 });
    for (let i = 0; i <= 5; i++) { k.bar(m, [66 + i * 0.8, 0, 28], [66 + i * 0.8, 2.3, 30], 0.05, { color: 0x3a7f9a }); k.bar(m, [66 + i * 0.8, 2.3, 30], [66 + i * 0.8, 0, 32], 0.05, { color: 0x3a7f9a }); }
    for (let i = 1; i <= 4; i++) for (const s of [-1, 1]) k.bar(m, [66, 0.5 * i, 30 + s * (2 - i * 0.44)], [70, 0.5 * i, 30 + s * (2 - i * 0.44)], 0.045, { color: 0xc9693a });
  }
  yield;
  // along the street: plane trees behind the pickets, picnic tables, benches, bins
  if (!k.far) {
    tree(k, 11, 2.0, rng, 1.0, true, detail === 0); tree(k, 27.4, 2.2, rng, 1.25, true, detail === 0); tree(k, 42.8, 5.4, rng, 0.62, true, true);
    tree(k, 37, 40.6, rng, 0.7, true, true); tree(k, 2.2, 44, rng, 0.8, true, true); tree(k, 31.4, 60.8, rng, 0.8, true, true); tree(k, 7, 61, rng, 0.9, true, true);
    for (const x of [22.6, 31.6, 35.2]) picnic(k, x, 3.0);
    for (const x of [6, 16.8]) bench(k, x, 1.7, [0, 1]);
    for (const x of [48, 56, 74, 90, 108]) shrub(k, x, 1.3, rng, 0.8);
    // a green wheeled bin by the ramp, blue bins by the wall
    k.box(k.flatM, 0.6, 0.1, 1.0, 2.2, 1.45, 2.2, { color: 0x1f3830 }); k.box(k.flatM, 0.5, 1.45, 0.9, 2.3, 1.6, 2.3, { color: 0x182c26 }); k.solidRect(0.5, 0.9, 2.3, 2.3);
    for (const z of [21.6, 22.7]) k.box(k.flatM, 45.6, 0, z, 46.4, 1.1, z + 0.8, { color: 0x2b5a94 });
    k.cyl(k.flatM, 43.6, 12.4, 0.09, 0, 6.4, 7, { color: 0xc99a2e }); k.solidCircle(43.6, 12.4, 0.12);
    for (const [x, z] of [[0.7, 3.2], [0.6, 4.6], [0.8, 6.2]] as const) shrub(k, x, z, rng, 0.95, 2.2);
    // the gate leaves stand open, folded back into the yard
    pickets(k, 39, 0.3, 39.3, 2.2, detail, { h: 2.2, collide: false }); pickets(k, 43, 0.3, 42.7, 2.2, detail, { h: 2.2, collide: false });
    k.box(G.grain, 0, 0, 0.12, 39, 0.16, 0.48, { color: 0x9a978d }); k.box(G.grain, 43, 0, 0.12, 45, 0.16, 0.48, { color: 0x9a978d });
  }
  pickets(k, 0, 0.3, X0, 0.3, detail, { gaps: [[39, 43]] });
  k.solidSeg(X0, 0.3, X0, nz0); k.solidSeg(X1, nz1, X1, sz0); k.solidSeg(sx, D - 0.3, sx, sz1);
  pickets(k, 0, D - 0.3, sx, D - 0.3, detail, { gaps: [[13, 17]], step: 0.24 });
  pickets(k, 0.2, 0.3, 0.2, D - 0.3, detail, { step: 0.34 });
  yield;
}

// ----------------------------------------------------------------------------------------------- the podium and the tower

const STUCCO = 0xe0dccf, STUCCO_LOW = 0xb9b4a9, JOINT = 0xb3aea1;

/**
 * Two tall storeys of off-white stucco with ribbon windows high up (a sports hall), a ramp down its yard side, and a fourteen-storey
 * tower behind: dark red brick wings, a white middle bay with a brown line at every floor, one blank stair wing standing forward.
 */
export function* buildPodiumTower(c: BuildCtx): Generator<void> {
  const { k, row, rng, detail } = c;
  const G = mats(k.lib), W = row.site.w, D = row.site.d;
  const PX = W - 5.2, pz0 = 3.2, pz1 = 30.4, PH = 8.3;
  const fh = 2.86, NF = 14, TH = 1.0 + NF * fh, brick = k.m('brickRed', 0), BR = 0x6f4136;
  k.floor(G.grain, [[0, 0], [W, 0], [W, D], [0, D]], 0.015, { color: 0xb4b0a6 });
  k.box(G.grain, 0, 0, pz0, PX, PH, pz1, { noTop: true, color: STUCCO });
  k.floor(k.m('tarRoof', 1), [[0, pz0], [PX, pz0], [PX, pz1], [0, pz1]], PH - 0.5);
  k.solidRect(0, pz0, PX, pz1);
  if (!k.far) {
    const N = north(0, PX, pz0), E = east(pz0, pz1, PX);
    for (const f of [N, E]) {
      rect(k, G.grain, f, 0, 0, f.len, 1.65, 0.02, STUCCO_LOW);
      for (const y of [2.9, 4.15, 6.35, 7.35]) rect(k, G.grain, f, 0, y, f.len, y + 0.045, 0.02, JOINT);
      slab(k, G.grain, f, -0.05, PH - 0.02, f.len + 0.05, PH + 0.12, -0.3, 0.09, 0x8d877b);
    }
    // inner side of the parapet
    for (const f of [south(0, PX, pz0 + 0.3), west(pz0, pz1, PX - 0.3)]) rect(k, G.grain, f, 0, PH - 0.5, f.len, PH, 0, STUCCO);
    const ribbon = (f: Face, u0: number, u1: number, n: number): void => {
      rect(k, G.grain, f, u0 - 0.1, 4.55, u1 + 0.1, 6.0, 0.03, BLACK);
      for (let i = 0; i < n; i++) { const a = u0 + ((u1 - u0) * i) / n + 0.05, b = u0 + ((u1 - u0) * (i + 1)) / n - 0.05; rect(k, G.grain, f, a, 4.98, b, 5.9, 0.055, (i * 7 + n) % 4 === 0 ? 0x55626a : DARKGLASS); rect(k, G.grain, f, a, 4.63, b, 4.92, 0.055, DARKGLASS); }
    };
    for (let i = 0; i < 5; i++) { const s = PX / 5; ribbon(N, i * s + 0.7, (i + 1) * s - 0.35, 5); }
    streaks(k, G, N, 0.4, PX - 0.4, PH - 0.05, 1.5, 22, 0xb9b4a6, rng); streaks(k, G, N, 0.8, PX - 0.8, 4.5, 1.1, 12, 0xc0bbad, rng); streaks(k, G, E, 0.4, 26, PH - 0.05, 1.7, 16, 0xb5b0a2, rng); streaks(k, G, E, 0.4, 26, 1.65, 1.2, 10, 0x8f8a7f, rng);
    ribbon(E, 1.0, 6.2, 5); ribbon(E, 7.6, 12, 4); ribbon(E, 13.4, 17.8, 4);
    // street doors: a black steel one near the ramp corner, four glazed leaves under a tan panel further along
    door(k, G, N, PX - 3.6, 1.2, 2.35, 0x17181a, 1);
    rect(k, G.grain, N, 14.2, 2.75, 19.4, 4.4, 0.03, 0xa88f6d);
    door(k, G, N, 16.8, 4.4, 2.6, BLACK, 4, true);
    for (const u of [PX - 5.4, 13.4, 20.2, 6]) slab(k, G.grain, N, u - 0.1, 2.5, u + 0.1, 3.0, 0, 0.14, 0x6d675c);
    rect(k, G.grain, N, PX - 1.9, 0.9, PX - 1.4, 1.3, 0.04, 0x33302c); rect(k, G.grain, N, PX - 5.9, 1.0, PX - 5.5, 1.25, 0.05, 0xa58a3c);
    signBoard(k, String(row.look.hall ?? 'SPORTS HALL'), PX - 8.2, 3.05, pz0, [0, -1], 4.6, '#e9e5d8', '#23456b', 0.05);
    // a louvred door and an iron side gate at the head of the ramp
    rect(k, G.grain, E, 0.5, 0.1, 1.9, 3.9, 0.04, 0x26282b);
    for (let y = 0.4; y < 3.8; y += 0.24) rect(k, G.grain, E, 0.6, y, 1.8, y + 0.07, 0.06, 0x4a4e52);
    pickets(k, PX + 0.05, pz0 + 0.2, PX + 1.2, pz0 + 0.2, detail, { h: 2.4 });
    // the paved apron joints
    for (let x = 1.5; x < W; x += 3.1) k.floor(G.grain, [[x, 0], [x + 0.03, 0], [x + 0.03, pz0], [x, pz0]], 0.022, { color: 0x807c73 });
  }
  yield;
  for (const [x, z] of [[8, 9], [13, 16], [5, 18]] as const) roofUnit(k, G, x, z, PH - 0.5, 2.6, 1.5, 1.4);
  if (!k.far) for (let i = 0; i < 6; i++) k.cyl(G.grain, 16 + rng.next() * 13, 7 + rng.next() * 16, 0.3, PH - 0.5, PH + 0.1, 7, { color: 0x8f8d86 });
  // the ramp: darker concrete, ribs across it, a low wall with a yellow post on the yard side, the garage mouth under the tower
  const tz0 = 31.2, tz1 = 49.6;
  k.floor(G.grain, [[PX, pz0 + 1], [W - 0.4, pz0 + 1], [W - 0.4, tz0], [PX, tz0]], 0.024, { color: 0x8f8b81 });
  k.box(G.grain, W - 0.35, 0, 1.2, W - 0.05, 1.0, tz0, { color: 0xa29c8f });
  k.solidRect(W - 0.35, 1.2, W - 0.05, tz0);
  if (!k.far) {
    for (let z = pz0 + 2; z < tz0; z += 0.9) k.floor(G.grain, [[PX, z], [W - 0.4, z], [W - 0.4, z + 0.06], [PX, z + 0.06]], 0.03, { color: 0x6f6b63 });
    // the dark lower band grows toward the garage, so the drive reads as falling
    k.quad(G.grain, [PX + 0.03, 0, pz0 + 6], [PX + 0.03, 0, pz1], [PX + 0.03, 1.5, pz1], [PX + 0.03, 0.1, pz0 + 6], { hint: [1, 0, 0], color: 0x7d776c });
    k.box(G.grain, W - 0.75, 0, 0.5, W - 0.15, 1.25, 1.2, { color: 0xc09532 }); k.box(G.grain, W - 0.7, 1.25, 0.55, W - 0.2, 1.75, 1.15, { color: 0xb3ab99 });
  }
  yield;
  // the tower
  const parts: Array<[number, number, number, number, number, number]> = [
    // x0, z0, x1, z1, height, tint (0 = white stucco)
    [0, 26.8, 8.4, tz1, TH + 1.6, BR], [8.4, tz0 - 1.2, 27, tz1 + 0.8, TH, 0], [27, tz0, W, tz1, TH + 0.8, BR],
  ];
  for (const [x0, z0, x1, z1, H, tint] of parts) {
    if (tint) block(k, G, x0, z0, x1, z1, H, tint, 0x5a4238, 0.6);
    else {
      k.box(G.grain, x0, 0, z0, x1, H, z1, { noTop: true, color: 0xe6e3da });
      k.floor(k.m('tarRoof', 1), [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], H - 0.1);
      k.solidRect(x0, z0, x1, z1);
    }
  }
  if (!k.far) {
    const Wn: Win = { w: 1.5, h: 1.6, frame: 0x26282b, ac: 1, panes: 2 };
    const wn = north(8.4, 27, tz0 - 1.2), ws = south(8.4, 27, tz1 + 0.8), en = north(27, W, tz0), es = south(27, W, tz1), ee = east(tz0, tz1, W), sn = north(0, 8.4, 26.8), se = east(26.8, tz0 - 1.2, 8.4), sw = west(26.8, tz1, 0), ss = south(0, 8.4, tz1);
    const y0 = 1.0 + 0.75;
    winGrid(k, G, wn, spread(0.6, 18, 5), y0, NF, fh, Wn, rng, (_, f) => f < 2);
    winGrid(k, G, ws, spread(0.6, 18, 5), y0, NF, fh, Wn, rng, (i, f) => f === 0 && i === 2);
    yield;
    const wb: Win = { ...Wn, sill: 0xb7ab98 };
    winGrid(k, G, en, spread(0.4, W - 27 - 0.4, 3), y0, NF, fh, wb, rng, (_, f) => f === 0);
    winGrid(k, G, es, spread(0.4, W - 27 - 0.4, 3), y0, NF, fh, wb, rng);
    yield;
    winGrid(k, G, ss, spread(0.6, 7.8, 2), y0, NF, fh, wb, rng);
    winGrid(k, G, se, [1.6], y0 + 0.2, NF, fh, { w: 0.55, h: 0.9, panes: 1, frame: 0x26282b }, rng, (_, f) => f < 3);
    winGrid(k, G, ee, [9.2], y0, NF, fh, { ...wb, ac: 0 }, rng);
    winGrid(k, G, sw, [11.4], y0, NF, fh, { ...wb, ac: 0 }, rng);
    // floor lines on the white bay (they return round its edges), a brown cap, white lower storeys on the brick wings
    for (let f = 2; f <= NF; f++) { course(k, G, wn, 0.55 + f * fh, 0.7 + f * fh, 0.09, 0x9a8b78); course(k, G, ws, 0.55 + f * fh, 0.7 + f * fh, 0.09, 0x9a8b78); }
    course(k, G, wn, TH - 0.3, TH + 0.7, 0.16, 0x5f463b); course(k, G, ws, TH - 0.3, TH + 0.7, 0.16, 0x5f463b);
    for (const f of [en, es, ee, ss]) { rect(k, G.grain, f, 0, 0, f.len, 1 + 3 * fh - 0.1, 0.02, 0xd8d4c8); for (let y = 0.6; y < 3.6; y += 0.42) rect(k, G.grain, f, 0, y, f.len, y + 0.04, 0.026, JOINT); course(k, G, f, 1 + 3 * fh - 0.15, 1 + 3 * fh + 0.05, 0.1, 0xb3ab99); }
    rect(k, G.grain, sn, 0, PH, 8.4, PH + 3.4, 0.02, 0xd8d4c8);
    // garage mouth at the foot of the ramp
    rect(k, G.grain, en, 5.4, 0, W - 27 - 0.5, 2.6, 0.05, 0x111214);
    for (let y = 0.3; y < 2.6; y += 0.28) rect(k, G.grain, en, 5.5, y, W - 27 - 0.6, y + 0.05, 0.07, 0x2e3134);
    slab(k, G.grain, en, 5, 2.6, W - 27, 2.9, 0, 0.3, 0x8d877b);
    // the avenue side: glazed doors under a canopy, the name, planting and a low rail
    door(k, G, ws, 9.3, 3.4, 2.5, BLACK, 4, true);
    slab(k, G.grain, ws, 5.6, 2.9, 13, 3.2, 0, 2.6, 0x5f463b);
    signBoard(k, row.name.toUpperCase(), 17.7, 3.25, tz1 + 3.2, [0, 1], 5.2, '#4a2c26', '#efe6cf', 0.24);
    k.cyl(k.flatM, 14.2, tz1 + 3.1, 0.08, 0, 2.9, 6, { color: 0x3b3d40 }); k.cyl(k.flatM, 21.2, tz1 + 3.1, 0.08, 0, 2.9, 6, { color: 0x3b3d40 });
    k.floor(k.grassM, [[1, tz1 + 2], [13, tz1 + 2], [13, D - 0.8], [1, D - 0.8]], 0.05); k.floor(k.grassM, [[22.4, tz1 + 2], [W - 1, tz1 + 2], [W - 1, D - 0.8], [22.4, D - 0.8]], 0.05);
    hedge(k, 1.2, D - 1.2, 13, D - 1.2, rng, 0.8); hedge(k, 22.4, D - 1.2, W - 1.2, D - 1.2, rng, 0.8);
    for (const [x, z] of [[6, 57], [29, 56.4]] as const) tree(k, x, z, rng, 0.7, true, true);
    bench(k, 15, 56, [1, 0]); bench(k, 20.6, 56, [-1, 0]);
  }
  k.box(brick, 11, TH, 36, 19, TH + 3.2, 43, { color: BR });
  yield;
}

// ----------------------------------------------------------------------------------------------- the Throop corner row and the flats

/** a dark three-storey corner house with its long side and a fire escape on the side street, three low houses behind it on the avenue, and a four-storey walk-up up the street */
export function* buildThroopCorner(c: BuildCtx): Generator<void> {
  const { k, row, rng, detail } = c;
  const G = mats(k.lib), W = row.site.w, D = row.site.d;
  const SILL = 0xb9ad98, C1 = 0x6b2f29, C4 = 0x55382f, CORN = 0x3b2a25;
  k.floor(G.grain, [[0, 0], [W, 0], [W, D], [0, D]], 0.015, { color: 0xa39f95 });
  k.floor(k.grassM, [[11.6, 7], [22, 7], [22, D - 0.4], [11.6, D - 0.4]], 0.04);
  block(k, G, 0, 0, 15.2, 6.1, 10.5, C1, CORN, 0.55, 0xb7bcbd);
  const lows: Array<[number, number, number, number, number]> = [[6.1, 11.7, 8.6, 0xb9ad95, 0xa9adac], [11.7, 17.3, 8.3, 0x7f8d86, 0x8f9190], [17.3, 22.9, 8.5, 0x744136, 0xc3c6c4]];
  // cream-painted render, grey-green clapboard, bare brick: the row is not one material
  lows.forEach(([z0, z1, H, t, rc], i) => block(k, G, 0, z0, 10.7, z1, H, t, CORN, 0.45, rc, i < 2 ? G.grain : undefined));
  const fx0 = 22.9, fx1 = 32.3, fd = 19.8, FH = 13.6;
  block(k, G, fx0, 0.1, fx1, fd, FH, C4, 0x8a7a64, 0.5, 0xc7a27c);
  yield;
  if (!k.far) {
    const sash: Win = { w: 1.0, h: 1.85, frame: 0x2b2826, sill: SILL, head: SILL, panes: 1, ac: 0.18, off: true };
    // the long wall on the side street
    const L = north(0, 15.2, 0);
    winGrid(k, G, L, [1.5, 5.1, 7.5, 9.9, 13.5], 1.35, 3, 3.3, sash, rng, (i, f) => f === 0 && i === 3);
    door(k, G, L, 9.9, 1.1, 2.3, 0x5b2621, 1);
    fireEscape(k, L, 4.2, 8.4, [4.35, 7.65]);
    for (const y of [3.7, 7.0]) course(k, G, L, y, y + 0.12, 0.05, 0x7d4036);
    course(k, G, L, 9.95, 10.5, 0.28, CORN); course(k, G, west(0, 6.1, 0), 9.95, 10.5, 0.28, CORN);
    for (let u = 0.3; u < 15; u += 0.7) slab(k, G.grain, L, u, 9.62, u + 0.2, 9.95, 0, 0.2, CORN);
    const YG = east(0, 6.1, 15.2); rect(k, G.grain, YG, 0, 5.2, 6.1, 10.5, 0.015, 0xa39a88); streaks(k, G, YG, 0.2, 5.8, 10.5, 4, 8, 0x7e7666, rng);
    patch(k, G, L, 11.2, 0.9, 1.0, 1.5, 0x7a4a40, rng); patch(k, G, L, 2.4, 3.95, 1.5, 0.7, 0x5c3a33, rng); streaks(k, G, L, 0.5, 14.8, 9.6, 1.6, 10, 0x40211d, rng);
    // the avenue fronts
    winGrid(k, G, west(0, 6.1, 0), [1.6, 4.5], 1.35 + 3.3, 2, 3.3, sash, rng);
    winGrid(k, G, west(0, 6.1, 0), [1.6], 1.0, 1, 3.3, { ...sash, w: 1.8, panes: 2 }, rng); door(k, G, west(0, 6.1, 0), 4.6, 1.2, 2.3, 0x3a3f45, 1);
    lows.forEach(([z0, z1, H], i) => {
      const f = west(z0, z1, 0);
      if (i === 1) siding(k, G, f, 0.5, H - 0.9, 0x7f8d86);
      if (i === 0) { streaks(k, G, f, 0.2, 5.4, H - 0.9, 2.6, 9, 0x8f866f, rng); patch(k, G, f, 2.4, 3.1, 1.3, 0.8, 0xa79b80, rng); rect(k, G.grain, f, 0, 0, f.len, 0.7, 0.02, 0x7d7564); }
      winGrid(k, G, f, [1.3, 4.3], 5.1, 1, 3, { ...sash, w: [1.0, 0.92, 1.08][i], h: [1.85, 1.6, 1.8][i], sill: i === 1 ? 0xd6d3c8 : SILL, head: i === 1 ? 0xd6d3c8 : SILL }, rng);
      winGrid(k, G, f, [1.5], 1.3, 1, 3, { ...sash, w: 1.6, panes: 2 }, rng); door(k, G, f, 4.3, 1.05, 2.25, [0x5a2420, 0x31473d, 0x40362f][i], 1);
      course(k, G, f, H - 0.5, H, 0.35, [CORN, 0x51493f, 0x2f3a37][i]);
      for (let u = 0.35; u < z1 - z0 - 0.2; u += 0.8) slab(k, G.grain, f, u, H - 0.85, u + 0.18, H - 0.5, 0, 0.26, CORN);
    });
    yield;
    // the walk-up: dark brick, four openings a floor, a plain stone cornice line, stoop and two lanterns
    const F = north(fx0, fx1, 0.1), us = [1.25, 3.55, 5.85, 8.15];
    winGrid(k, G, F, us, 1.6, 4, 3.15, { ...sash, h: 1.75 }, rng, (i, f) => f === 0 && i === 1);
    door(k, G, F, 3.55, 1.3, 2.5, 0x2a2a2c, 1); slab(k, G.grain, F, 2.5, 0, 4.6, 0.16, 0, 1.1, 0x9c988e); slab(k, G.grain, F, 2.6, 2.75, 4.5, 2.95, 0, 0.5, SILL);
    course(k, G, F, 0, 1.0, 0.06, 0x8b8172); course(k, G, F, FH - 0.55, FH - 0.2, 0.2, 0x8a7a64); course(k, G, F, 4.15, 4.3, 0.07, 0x8a7a64);
    winGrid(k, G, east(0.1, fd, fx1), [5, 9.8, 14.6], 1.6, 4, 3.15, sash, rng, (_, f) => f < 2); winGrid(k, G, west(0.1, fd, fx0), [4, 9.8, 15.6], 1.6, 4, 3.15, sash, rng);
    winGrid(k, G, south(fx0, fx1, fd), us, 1.6, 4, 3.15, sash, rng); winGrid(k, G, south(0, 15.2, 6.1), [12.9], 1.35, 3, 3.3, sash, rng); winGrid(k, G, east(0, 6.1, 15.2), [3], 4.65, 2, 3.3, sash, rng);
    winGrid(k, G, east(11.7, 22.9, 10.7), [1.6, 4.2, 7.2, 9.6], 1.3, 2, 3.7, sash, rng);
    streaks(k, G, F, 0.3, 9.1, FH - 0.55, 1.8, 7, 0x3c2822, rng); rect(k, G.grain, west(0.1, fd, fx0), 0, 0, fd - 0.1, 4.2, 0.015, 0x9b9282); patch(k, G, west(0.1, fd, fx0), 8, 5, 2.2, 1.6, 0x7d6a5b, rng);
    // the yard between them: a board fence with a gate, a tree over it
    k.box(G.grain, 15.2, 0, 0.35, fx0, 2.0, 0.45, { color: 0x5d5347 });
    for (let x = 15.4; x < fx0; x += 0.3) rect(k, G.grain, north(0, fx0, 0.35), x, 0, x + 0.03, 2.0, 0.01, 0x3f382f);
    tree(k, 18.8, 5.0, rng, 1.05, false, detail === 0); tree(k, 15.6, 14.6, rng, 0.8, false, true); tree(k, 20.4, 20.4, rng, 0.7, false, true);
    roofUnit(k, G, 26, 9, FH, 1.4, 1.0, 1.0, 0x8c8378); k.box(G.grain, 29, FH, 13, 31.4, FH + 2.4, 16, { color: 0x6c5347 });
  }
  k.solidRect(15.2, 0.3, fx0, 0.5);
  k.solidSeg(10.7, D - 0.1, W, D - 0.1); k.solidSeg(W, 0.1, W, D - 0.1);
  yield;
}

// ----------------------------------------------------------------------------------------------- the church under the folded roof

/** one roof facet in shingles: u along the horizontal of the facet, v up the slope, so the courses run level on every fold */
function facet(k: Kit, m: THREE.Material, a: V3, b: V3, d: V3, color: number): void {
  const n = new THREE.Vector3().crossVectors(new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), new THREE.Vector3(d[0] - a[0], d[1] - a[1], d[2] - a[2])).normalize();
  if (n.y < 0) n.negate();
  const h = new THREE.Vector3(n.z, 0, -n.x); if (h.lengthSq() < 1e-6) h.set(1, 0, 0); h.normalize();
  const s = new THREE.Vector3().crossVectors(n, h); if (s.y < 0) s.negate();
  const uv = (p: V3): [number, number] => [(p[0] * h.x + p[2] * h.z) / 3.2, (p[0] * s.x + p[1] * s.y + p[2] * s.z) / 2.4];
  k.tri(m, a, b, d, { hint: [n.x, n.y, n.z], color, uv: [uv(a), uv(b), uv(d)] });
}

/**
 * A low church whose roof is the building: a tall tent of brown shingles folded into eight facets round one thin pale spire, running
 * down to wide eaves, with a long lower ridge toward the avenue; ribbed tan block walls; a raised lawn behind a brown block retaining
 * wall with clipped conifers. The frontage is Throop (local x runs north from Lafayette).
 */
export function* buildFoldedChurch(c: BuildCtx): Generator<void> {
  const { k, row, rng, detail } = c;
  const G = mats(k.lib), W = row.site.w, D = row.site.d;
  const RF = [0xb58a62, 0xa57c57, 0xbf946a, 0x9a7350], TAN = 0xc2a884, EAVE = 3.5;
  k.floor(G.grain, [[0, 0], [W, 0], [W, D], [0, D]], 0.015, { color: 0xaba79c });
  // tent: a square body, its corners low at the eaves, the middles of three sides lifted into folds
  const x0 = 12.5, x1 = W - 2.4, z0 = 5.4, z1 = D - 2, ax = (x0 + x1) / 2 - 1, az = (z0 + z1) / 2, AY = 13, ov = 1.1;
  const xs0 = 2.6, ws0 = 7.6, ws1 = D - 5; // the south wing
  const wall = (a: Pt, b: Pt, ya: number, yb: number, out: Dir2): void => {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    k.tri(G.ribbed, [a[0], 0, a[1]], [b[0], 0, b[1]], [b[0], yb, b[1]], { hint: [out[0], 0, out[1]], color: TAN, uv: [[0, 0], [L / 1.6, 0], [L / 1.6, yb / 1.6]] });
    k.tri(G.ribbed, [a[0], 0, a[1]], [b[0], yb, b[1]], [a[0], ya, a[1]], { hint: [out[0], 0, out[1]], color: TAN, uv: [[0, 0], [L / 1.6, yb / 1.6], [0, ya / 1.6]] });
  };
  const mx = (x0 + x1) / 2, mz = (z0 + z1) / 2, FOLD = 5.9;
  wall([x0, z0], [mx, z0], EAVE, FOLD - 0.3, [0, -1]); wall([mx, z0], [x1, z0], FOLD - 0.3, EAVE, [0, -1]);
  wall([x0, z1], [mx, z1], EAVE, FOLD - 0.3, [0, 1]); wall([mx, z1], [x1, z1], FOLD - 0.3, EAVE, [0, 1]);
  wall([x1, z0], [x1, z1], EAVE, EAVE, [1, 0]); wall([x0, z0], [x0, z1], EAVE, EAVE, [-1, 0]);
  wall([xs0, ws0], [x0, ws0], EAVE - 0.4, EAVE - 0.4, [0, -1]); wall([xs0, ws1], [x0, ws1], EAVE - 0.4, EAVE - 0.4, [0, 1]);
  const wm = (ws0 + ws1) / 2;
  wall([xs0, ws0], [xs0, wm], EAVE - 0.4, 7.6, [-1, 0]); wall([xs0, wm], [xs0, ws1], 7.6, EAVE - 0.4, [-1, 0]);
  k.solidRect(x0, z0, x1, z1); k.solidRect(xs0, ws0, x0, ws1);
  yield;
  const A: V3 = [ax, AY, az], e = EAVE - 0.35;
  const c00: V3 = [x0 - ov, e, z0 - ov], c10: V3 = [x1 + ov, e, z0 - ov], c11: V3 = [x1 + ov, e, z1 + ov], c01: V3 = [x0 - ov, e, z1 + ov];
  const mW: V3 = [mx, FOLD, z0 - ov - 0.7], mE: V3 = [mx, FOLD, z1 + ov + 0.7], mN: V3 = [x1 + ov, e, mz], S = G.shingle;
  facet(k, S, A, c00, mW, RF[0]); facet(k, S, A, mW, c10, RF[1]); facet(k, S, A, c10, mN, RF[2]); facet(k, S, A, mN, c11, RF[2]);
  facet(k, S, A, c11, mE, RF[1]); facet(k, S, A, mE, c01, RF[0]);
  // south face of the tent and the long wing that grows out of it
  const rx1 = ax - 1.5, RY = 8.1, r0: V3 = [xs0 - 1.3, RY, wm], r1: V3 = [rx1, RY + 0.5, wm], ey = EAVE - 0.7;
  facet(k, S, A, c01, c00, RF[3]);
  const g0: V3 = [xs0 - 1.3, ey, ws0 - ov], g1: V3 = [x0 + 3, ey, ws0 - ov], h0: V3 = [xs0 - 1.3, ey, ws1 + ov], h1: V3 = [x0 + 3, ey, ws1 + ov];
  facet(k, S, g0, g1, r1, RF[1]); facet(k, S, g0, r1, r0, RF[1]); facet(k, S, h0, h1, r1, RF[2]); facet(k, S, h0, r1, r0, RF[2]);
  // the spire: a thin pale needle on a collar
  k.cone(G.grain, ax, az, 0.95, AY - 1.2, AY + 0.5, 8, { color: 0xb9b4a6, r1: 0.36 });
  k.cone(G.grain, ax, az, 0.36, AY + 0.4, AY + 7.2, 6, { color: 0xd9d6cc });
  if (!k.far) {
    // undersides and white gutters along every eave
    const gutter = (a: V3, b: V3): void => { k.bar(G.grain, a, b, 0.2, { color: 0xdedace }); };
    for (const [a, b] of [[c00, mW], [mW, c10], [c10, c11], [c11, mE], [mE, c01], [g0, g1], [h0, h1], [g0, r0], [r0, h0]] as Array<[V3, V3]>) gutter(a, b);
    const soffit = (a: V3, b: V3, p: V3, q: V3): void => k.quad(G.grain, a, b, p, q, { hint: [0, -1, 0], color: 0x6d6353 });
    soffit(c00, mW, [mx, FOLD - 0.3, z0], [x0, EAVE - 0.05, z0]); soffit(mW, c10, [x1, EAVE - 0.05, z0], [mx, FOLD - 0.3, z0]);
    soffit(c10, c11, [x1, EAVE - 0.05, z1], [x1, EAVE - 0.05, z0]); soffit(g0, g1, [x0 + 3, EAVE - 0.4, ws0], [xs0, EAVE - 0.4, ws0]);
    soffit(g0, r0, [xs0, 7.6, wm], [xs0, EAVE - 0.4, ws0]); soffit(r0, h0, [xs0, EAVE - 0.4, ws1], [xs0, 7.6, wm]);
    // tall slit windows in the ribbed walls, coloured glass in the avenue gable, doors toward the corner plaza
    const TW = north(xs0, x0, ws0), GS = west(ws0, ws1, xs0), V: Win = { w: 0.6, h: 1.9, panes: 1, frame: 0x4a4036 };
    winGrid(k, G, north(x0, x1, z0), [4.4, 10.9, 17], 1.0, 1, 3, V, rng);
    winGrid(k, G, TW, [7.4], 1.0, 1, 3, V, rng); winGrid(k, G, east(z0, z1, x1), spread(1, z1 - z0 - 1, 5), 1.0, 1, 3, V, rng);
    door(k, G, TW, 3.6, 2.6, 2.4, 0x5d3f2b, 2);
    const gm = (ws1 - ws0) / 2;
    for (const [u, h] of [[gm - 2.2, 3.4], [gm - 1.1, 4.4], [gm, 5.2], [gm + 1.1, 4.4], [gm + 2.2, 3.4]]) win(k, G, GS, u, 0.9, { w: 0.8, h, panes: 1, frame: 0x4a4036 }, 0, false);
    signBoard(k, row.name.toUpperCase(), 7.2, 0.72, 3.0, [0, -1], 3.4, '#4a3527', '#efe4c6', 0.16);
    k.box(G.grain, 5.3, 0, 3.0, 9.1, 1.72, 3.35, { color: 0x7a604a }); k.solidRect(5.3, 3.0, 9.1, 3.35);
    yield;
    // the retaining wall in brown split block, the raised lawn, clipped conifers against the wall, shrubs at the plaza
    const lx0 = 10.4;
    k.box(G.grain, lx0, 0, 0.3, W - 0.2, 0.62, 0.75, { color: 0x7c624c }); k.box(G.grain, lx0, 0, 0.3, lx0 + 0.45, 0.62, 4.4, { color: 0x7c624c });
    const RW = north(lx0, W - 0.2, 0.3);
    for (let c0 = 0; c0 < 3; c0++) { rect(k, G.grain, RW, 0, c0 * 0.207, RW.len, c0 * 0.207 + 0.02, 0.012, 0x4b3a2c); for (let u = (c0 % 2) * 0.35 + 0.35; u < RW.len; u += 0.7) rect(k, G.grain, RW, u, c0 * 0.207, u + 0.02, c0 * 0.207 + 0.207, 0.012, 0x4b3a2c); }
    k.box(G.grain, lx0 - 0.04, 0.62, 0.24, W - 0.2, 0.72, 0.8, { color: 0x8d7660 });
    k.floor(k.grassM, [[lx0 + 0.4, 0.75], [W - 0.2, 0.75], [W - 0.2, z0], [lx0 + 0.4, z0]], 0.6);
    k.floor(k.grassM, [[x1, z0], [W - 0.2, z0], [W - 0.2, D - 0.4], [x1, D - 0.4]], 0.06);
    for (let i = 0, n = detail ? 12 : 6; i < n; i++) shrub(k, lx0 + 2 + (i * (W - lx0 - 4)) / (n - 1), z0 - 1.0, rng, 0.85 + rng.next() * 0.25, 1.9);
    for (const [x, z] of [[8.6, 1.2], [6.9, 1.4], [1.4, 9.4], [1.3, 12], [1.3, 21], [1.3, 24.5]] as const) shrub(k, x, z, rng, 1.0, 0.75);
    tree(k, 1.6, 16.6, rng, 0.6, true, true); tree(k, W - 1.2, 11, rng, 0.75, false, true); tree(k, W - 1.2, 20, rng, 0.9, false, true);
  }
  k.solidRect(10.4, 0.3, W - 0.2, z0);
  k.solidSeg(W - 0.1, z0, W - 0.1, D);
  yield;
}

// ----------------------------------------------------------------------------------------------- the modern brick corner

/** dark red brick, four storeys and a grey set-back, big black windows in an uneven rhythm, orange panels beside a stack of balconies at the south corner, dark shopfronts. Frontage: Throop, local x runs south. */
export function* buildModernCorner(c: BuildCtx): Generator<void> {
  const { k, row, rng, detail } = c;
  const G = mats(k.lib), W = row.site.w, D = row.site.d;
  const BR = 0x7b3a2e, ORG = 0xc06a35, GREY = 0x6d6c69, GF = 3.8, fh = 3.05, H = GF + 3 * fh + 0.3;
  k.floor(G.grain, [[0, 0], [W, 0], [W, D], [0, D]], 0.015, { color: 0xa9a59b });
  block(k, G, 0, 0.4, W - 0.4, D - 0.4, H, BR, ORG, 0.75);
  k.box(G.grain, 5, H, 1.9, W - 2.2, H + 2.9, D - 2.5, { noTop: true, color: GREY });
  k.floor(k.m('tarRoof', 1), [[5, 1.9], [W - 2.2, 1.9], [W - 2.2, D - 2.5], [5, D - 2.5]], H + 2.9);
  k.box(G.grain, W - 16, H + 2.9, 9, W - 9, H + 5.4, 15, { color: 0x7d7c78 });
  yield;
  if (!k.far) {
    const T = north(0.4, W - 0.4, 0.4), K = east(0.4, D - 0.4, W - 0.4), R = south(0.4, W - 0.4, D - 0.4), L = T.len;
    const big: Win = { w: 2.1, h: 1.9, panes: 2, frame: BLACK }, slim: Win = { w: 0.95, h: 1.9, panes: 1, frame: BLACK };
    for (const f of [T, K]) { course(k, G, f, H + 0.35, H + 0.75, 0.1, ORG); course(k, G, f, GF - 0.35, GF - 0.1, 0.12, 0x2d2e30); }
    // avenue front: bays of a wide and a slim window, a slot of orange beside every third pair
    for (let fl = 0; fl < 3; fl++) for (let b = 0, u = 2.6; u < L - 8; b++, u += 5.0) {
      const y = GF + 0.65 + fl * fh, s = (fl + b) % 2 ? 1 : -1;
      win(k, G, T, u + s * 0.5, y, big, rng.int(0, 1), false); win(k, G, T, u + 0.4 - s * 2.0, y, slim, rng.int(0, 1), false);
      if ((b + fl) % 3 === 0) rect(k, G.grain, T, u + s * 1.75 - 0.35, y - 0.1, u + s * 1.75 + 0.25, y + 2.0, 0.04, ORG);
    }
    yield;
    // the balcony stack at the corner, on both streets
    const balcony = (f: Face, a: number, b: number, y: number): void => {
      rect(k, G.grain, f, a, y, b, y + fh - 0.35, 0.03, 0x2b2320);
      pane(k, f, a + 0.15, y + 0.12, (a + b) / 2 + 0.3, y + 2.35, 0.055, 1); rect(k, G.grain, f, (a * 3 + b) / 4 + 0.2, y + 0.12, (a * 3 + b) / 4 + 0.27, y + 2.35, 0.07, BLACK); rect(k, G.grain, f, a + 0.15, y + 1.2, (a + b) / 2 + 0.3, y + 1.38, 0.07, BLACK);
      rect(k, G.grain, f, (a + b) / 2 + 0.45, y, b, y + fh - 0.35, 0.06, ORG);
      slab(k, G.grain, f, a, y - 0.18, b, y, 0, 1.1, 0x54524e);
      const c2 = { color: 0x26272a };
      for (const r of [0.55, 1.05]) { k.bar(k.flatM, P(f, a, y + r, 1.05), P(f, b, y + r, 1.05), 0.045, c2); for (const e of [a, b]) k.bar(k.flatM, P(f, e, y + r, 0), P(f, e, y + r, 1.05), 0.045, c2); }
      for (let u = a; u <= b + 0.01; u += (b - a) / (detail > 1 ? 16 : 10)) k.bar(k.flatM, P(f, u, y, 1.05), P(f, u, y + 1.05, 1.05), 0.022, c2);
    };
    for (let fl = 0; fl < 3; fl++) {
      balcony(T, L - 5.2, L - 1.4, GF + 0.12 + fl * fh); balcony(K, 13.4, 17.0, GF + 0.12 + fl * fh);
      const y = GF + 0.65 + fl * fh;
      win(k, G, K, 2.6, y, big, 0, false); win(k, G, K, 6.2 + (fl % 2) * 0.7, y, slim, 1, false); win(k, G, K, 9.8, y, big, 1, false); win(k, G, K, 20.4, y, big, 0, false);
      for (const u of spread(1, L - 1, 6)) win(k, G, R, u, y, big, rng.int(0, 1), false);
    }
    yield;
    // ground floor: dark metal and glass between brick piers, a recessed residents' door near the south corner
    for (const [f, n] of [[T, 6], [K, 4]] as Array<[Face, number]>) for (let i = 0; i < n; i++) {
      const s = f.len / n, a = i * s + 0.55, b = (i + 1) * s - 0.55;
      rect(k, G.grain, f, a, 0, b, GF - 0.4, 0.05, 0x222325);
      const doorAt = i === 1 || i === n - 1;
      if (i % 3 === 2) rect(k, k.m('storefrontGlass', 0), f, a + 0.12, 0.45, doorAt ? b - 1.3 : b - 0.12, GF - 0.95, 0.075, undefined, true);
      else for (let j = 0, e = (doorAt ? b - 1.3 : b - 0.12) - a - 0.12; j < 3; j++) rect(k, G.grain, f, a + 0.12 + (e * j) / 3 + 0.03, 0.45, a + 0.12 + (e * (j + 1)) / 3 - 0.03, GF - 0.95, 0.075, j === 1 ? 0x46535a : DARKGLASS);
      if (doorAt) rect(k, G.grain, f, b - 1.1, 0.12, b - 0.2, 2.4, 0.08, 0x46535a);
    }
    // set-back storey: tall glazing and a roof rail
    const S5 = north(5, W - 2.2, 1.9), E5 = east(1.9, D - 2.5, W - 2.2);
    winGrid(k, G, S5, spread(1, S5.len - 1, 6), H + 0.4, 1, 3, { w: 2.0, h: 2.1, panes: 2 }, rng); winGrid(k, G, E5, spread(0.5, E5.len - 0.5, 4), H + 0.4, 1, 3, { w: 1.8, h: 2.1, panes: 2 }, rng);
    for (const r of [0.55, 1.05]) { k.bar(k.flatM, [5, H + 2.9 + r, 2.1], [W - 2.4, H + 2.9 + r, 2.1], 0.04, { color: 0x3c3e41 }); k.bar(k.flatM, [W - 2.4, H + 2.9 + r, 2.1], [W - 2.4, H + 2.9 + r, D - 2.6], 0.04, { color: 0x3c3e41 }); }
    for (let x = 5; x < W - 2.3; x += 2.4) k.bar(k.flatM, [x, H + 2.9, 2.1], [x, H + 3.95, 2.1], 0.04, { color: 0x3c3e41 });
    const p = P(T, L - 8.8, 0, 0);
    signBoard(k, row.name.toUpperCase(), p[0], GF - 0.36, p[2], [0, -1], 3.6, '#26272a', '#e8dfc8', 0.16);
  }
  yield;
}
