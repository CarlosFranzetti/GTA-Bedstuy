/**
 * SHOPLOOK: what makes a STORES3 shop look used. A light bake into the room's vertex colours (warm uneven lamps, soft shadow
 * under furniture, dim corners: no extra draws, no shader), goods that have shapes, and the things a shop collects. Everything
 * here goes into the kit's three merged meshes. All drawn in code; nothing traced or downloaded.
 */
import * as THREE from 'three';
import type { Rng } from '@/core/Rng';
import type { ShopKit } from './kit';
import { uvOf, type AtlasDef } from './atlas';

type P = [number, number, number];
type V2 = [number, number];

// ------------------------------------------------------------------ light

export interface Lamp { x: number; y: number; z: number; /** metres to half strength */ r: number; power: number; color?: [number, number, number] }
export interface Foot { x: number; z: number; w: number; d: number }
export interface LightPlan { w: number; d: number; h: number; ambient: [number, number, number]; lamps: Lamp[]; feet: Foot[] }

const WARM: [number, number, number] = [1, 0.86, 0.62];

/** multiplies every vertex colour by the light that reaches it; call after the room is built, before `finish` */
export function bakeLight(k: ShopKit, plan: LightPlan): void {
  for (const soup of [k.solid, k.art]) {
    const p = soup.pos, c = soup.col;
    for (let t = 0; t * 9 < p.length; t++) {
      if (soup.lamp[t]) continue;
      const i = t * 9;
      const ux = p[i + 3] - p[i], uy = p[i + 4] - p[i + 1], uz = p[i + 5] - p[i + 2];
      const vx = p[i + 6] - p[i], vy = p[i + 7] - p[i + 1], vz = p[i + 8] - p[i + 2];
      let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      const nl = Math.hypot(nx, ny, nz) || 1; nx /= nl; ny /= nl; nz /= nl;
      for (let v = 0; v < 3; v++) {
        const j = i + v * 3, x = p[j], y = p[j + 1], z = p[j + 2];
        let r = plan.ambient[0], g = plan.ambient[1], b = plan.ambient[2];
        for (const l of plan.lamps) {
          const lx = l.x - x, ly = l.y - y, lz = l.z - z, dist = Math.hypot(lx, ly, lz) || 1;
          const face = Math.max(0, (nx * lx + ny * ly + nz * lz) / dist * 0.7 + 0.3);
          const fall = face * l.power / (1 + (dist / l.r) ** 3);
          const col = l.color ?? WARM;
          r += col[0] * fall; g += col[1] * fall; b += col[2] * fall;
        }
        const ao = occlusion(plan, x, y, z, ny);
        c[j] *= Math.min(1.4, r) * ao; c[j + 1] *= Math.min(1.4, g) * ao; c[j + 2] *= Math.min(1.4, b) * ao;
      }
    }
  }
}

/** 1 in the open, less against a wall, under furniture, and where wall meets floor or ceiling */
function occlusion(plan: LightPlan, x: number, y: number, z: number, ny: number): number {
  if (y < 0.06 && ny > 0.5) {
    let o = 1 - 0.34 * Math.max(0, 1 - Math.min(plan.w / 2 - Math.abs(x), plan.d / 2 - Math.abs(z)) / 0.55);
    for (const f of plan.feet) {
      const dx = Math.max(0, Math.abs(x - f.x) - f.w / 2), dz = Math.max(0, Math.abs(z - f.z) - f.d / 2);
      o = Math.min(o, 1 - 0.5 * Math.max(0, 1 - Math.hypot(dx, dz) / 0.38));
    }
    return o;
  }
  let o = 1;
  if (y < 0.55) o *= 0.74 + 0.26 * Math.max(0, y) / 0.55;
  if (y > plan.h - 0.4) o *= 1 - 0.22 * Math.min(1, (y - (plan.h - 0.4)) / 0.4);
  return o;
}

// ------------------------------------------------------------------ surfaces

/** an upright or flat grid of quads, so the bake has points to shade: corner `o`, edge vectors `u` and `v` (seen with u to the right, v up) */
export function sheet(k: ShopKit, o: P, u: P, v: P, color: string, step = 0.45): void {
  const nu = Math.max(1, Math.ceil(Math.hypot(...u) / step)), nv = Math.max(1, Math.ceil(Math.hypot(...v) / step));
  const at = (i: number, j: number): P => [o[0] + (u[0] * i) / nu + (v[0] * j) / nv, o[1] + (u[1] * i) / nu + (v[1] * j) / nv, o[2] + (u[2] * i) / nu + (v[2] * j) / nv];
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) k.solid.quad(at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1), color, 1);
}

/** the same with a panel of the atlas repeated every `rep` metres, each repeat cut in `cut` by `cut` pieces */
export function skin(k: ShopKit, atlas: AtlasDef, key: string, o: P, u: P, v: P, rep: number, cut = 3, shade = 1): void {
  const lu = Math.hypot(...u), lv = Math.hypot(...v), nu = Math.max(1, Math.round(lu / rep)), nv = Math.max(1, Math.round(lv / rep));
  const [x0, y0, x1, y1] = uvOf(atlas, key);
  const at = (a: number, b: number): P => [o[0] + u[0] * a + v[0] * b, o[1] + u[1] * a + v[1] * b, o[2] + u[2] * a + v[2] * b];
  for (let i = 0; i < nu * cut; i++) for (let j = 0; j < nv * cut; j++) {
    const a0 = i / (nu * cut), a1 = (i + 1) / (nu * cut), b0 = j / (nv * cut), b1 = (j + 1) / (nv * cut);
    const s0 = (i % cut) / cut, s1 = s0 + 1 / cut, t0 = (j % cut) / cut, t1 = t0 + 1 / cut;
    k.art.quad(at(a0, b0), at(a1, b0), at(a1, b1), at(a0, b1), 0xffffff, shade, [x0 + (x1 - x0) * s0, y0 + (y1 - y0) * t0, x0 + (x1 - x0) * s1, y0 + (y1 - y0) * t1]);
  }
}

/** a thing the player walks round, shades the floor under, and (tall) keeps the camera out of */
export function solid(k: ShopKit, feet: Foot[], x: number, z: number, w: number, d: number, top: number): void {
  feet.push({ x, z, w, d }); k.col.solid(x, z, w, d);
  if (top > 1.3) k.blockers.push({ x, z, w, d, top });
}

export interface Walls { wall: string; dado: string; dadoH: number; rail: string }
/** ceiling, walls with a dado and skirting (subdivided), colliders, and the glazed front with the street's daylight; no floor */
export function roomShell(k: ShopKit, w: number, d: number, h: number, c: Walls, ceil: string): void {
  const x = w / 2, z = d / 2;
  k.col.walls(w, d);
  sheet(k, [-x, h, -z], [w, 0, 0], [0, 0, d], ceil, 0.55);
  const sides: Array<[P, P]> = [[[-x, 0, -z], [w, 0, 0]], [[x, 0, z], [-w, 0, 0]], [[-x, 0, z], [0, 0, -d]], [[x, 0, -z], [0, 0, d]]];
  for (const [o, u] of sides) {
    sheet(k, o, u, [0, h, 0], c.wall);
    const l = Math.hypot(...u), inX = -u[2] / l, inZ = u[0] / l; // toward the room
    const off = (by: number, y: number): P => [o[0] + inX * by, y, o[2] + inZ * by];
    sheet(k, off(0.008, 0), u, [0, c.dadoH, 0], c.dado);
    sheet(k, off(0.016, c.dadoH), u, [0, 0.05, 0], c.rail);
    sheet(k, off(0.016, 0), u, [0, 0.12, 0], '#2a211a');
  }
  // the front: glazed door, shop windows, the street's light through them (lamps, so the bake leaves them bright)
  const f = z - 0.03;
  k.face(0, 1.2, f, 1.34, 2.4, 'n', '#241d18');
  for (const s of [-0.3, 0.3]) { k.solid.quad([s + 0.25, 0.42, f - 0.004], [s - 0.25, 0.42, f - 0.004], [s - 0.25, 2.3, f - 0.004], [s + 0.25, 2.3, f - 0.004], '#9db6c2', 1.9); k.face(s, 0.22, f - 0.006, 0.5, 0.36, 'n', '#3a3029'); }
  for (const s of [-0.07, 0.07]) k.box(s, 0.95, f - 0.05, 0.03, 0.34, 0.05, '#c9ccd0', true);
  k.box(0, 2.34, f - 0.03, 0.5, 0.07, 0.05, '#8a8f94');
  const side = x - 0.95;
  if (side < 0.5) return;
  for (const s of [-1, 1]) {
    const cx = s * (0.82 + side / 2);
    k.face(cx, 1.55, f, side, 1.6, 'n', '#241d18');
    k.solid.quad([cx + side / 2 - 0.06, 0.82, f - 0.004], [cx - side / 2 + 0.06, 0.82, f - 0.004], [cx - side / 2 + 0.06, 2.28, f - 0.004], [cx + side / 2 - 0.06, 2.28, f - 0.004], '#93acb8', 1.85);
    // what is across the street, seen dim through the glass, and the mullions
    k.solid.quad([cx + side / 2 - 0.06, 0.82, f - 0.008], [cx - side / 2 + 0.06, 0.82, f - 0.008], [cx - side / 2 + 0.06, 1.42, f - 0.008], [cx + side / 2 - 0.06, 1.42, f - 0.008], '#5d5048', 1.8);
    for (let i = 1; i < 3; i++) k.face(cx - side / 2 + (side * i) / 3, 1.55, f - 0.014, 0.045, 1.5, 'n', '#241d18');
    k.box(cx, 0.72, f - 0.09, side, 0.05, 0.2, '#6b5238');
  }
}

// ------------------------------------------------------------------ shapes

/** a flat silhouette given thickness. `pts` in (along, up) metres round the outline; `yaw` turns the along axis from +x toward +z */
export function slab(k: ShopKit, pts: V2[], x: number, y: number, z: number, yaw: number, t: number, color: string, shade = 1): void {
  const c = Math.cos(yaw), s = Math.sin(yaw), v = pts.map(([a, b]) => new THREE.Vector2(a, b));
  const ccw = !THREE.ShapeUtils.isClockWise(v);
  const ring = ccw ? pts : [...pts].reverse(), rv = ccw ? v : [...v].reverse();
  const at = (p: V2, side: number): P => [x + p[0] * c - s * side * t / 2, y + p[1], z + p[0] * s + c * side * t / 2];
  for (const [a, b, d] of THREE.ShapeUtils.triangulateShape(rv, [])) {
    k.solid.tri(at(ring[a], 1), at(ring[b], 1), at(ring[d], 1), color, shade);
    k.solid.tri(at(ring[a], -1), at(ring[d], -1), at(ring[b], -1), color, shade);
  }
  for (let i = 0; i < ring.length; i++) {
    const p = ring[i], q = ring[(i + 1) % ring.length];
    k.solid.quad(at(p, -1), at(q, -1), at(q, 1), at(p, 1), color, shade * 0.86);
  }
}

/** a round thing that widens or narrows: shade, pot, column */
export function cone(k: ShopKit, x: number, z: number, y0: number, r0: number, y1: number, r1: number, color: string, sides = 10, shade = 1, inside = false): void {
  for (let i = 0; i < sides; i++) {
    const a = (i / sides) * Math.PI * 2, b = ((i + 1) / sides) * Math.PI * 2;
    const p = (r: number, y: number, g: number): P => [x + Math.sin(g) * r, y, z + Math.cos(g) * r];
    const lit = shade > 1.5 ? shade : shade * (0.82 + 0.18 * Math.max(0, Math.cos(a)));
    k.solid.quad(p(r0, y0, a), p(r0, y0, b), p(r1, y1, b), p(r1, y1, a), color, lit);
    if (inside) k.solid.quad(p(r0, y0, b), p(r0, y0, a), p(r1, y1, a), p(r1, y1, b), '#fff0c8', 1.8);
  }
}
const lid = (k: ShopKit, x: number, y: number, z: number, r: number, color: string, sides = 10, shade = 1): void => {
  for (let i = 0; i < sides; i++) {
    const a = (i / sides) * Math.PI * 2, b = ((i + 1) / sides) * Math.PI * 2;
    k.solid.tri([x, y, z], [x + Math.sin(a) * r, y, z + Math.cos(a) * r], [x + Math.sin(b) * r, y, z + Math.cos(b) * r], color, shade);
  }
};

/** a straight bar between two points */
export function rod(k: ShopKit, a: P, b: P, t: number, color: string, shade = 1): void {
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], l = Math.hypot(dx, dy, dz) || 1;
  let ux = -dz / l, uz = dx / l, n = Math.hypot(ux, uz);
  if (n < 1e-4) { ux = 1; uz = 0; n = 1; }
  ux /= n; uz /= n;
  const vx = -(dy * uz) / l, vy = (dx * uz - dz * ux) / l, vz = (dy * ux) / l, h = t / 2;
  const at = (p: P, i: number, j: number): P => [p[0] + (ux * i + vx * j) * h, p[1] + vy * j * h, p[2] + (uz * i + vz * j) * h];
  // the four long faces, outward only
  for (const [i0, j0, i1, j1] of [[-1, -1, 1, -1], [1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1]]) k.solid.quad(at(b, i0, j0), at(b, i1, j1), at(a, i1, j1), at(a, i0, j0), color, shade);
}

// ------------------------------------------------------------------ clothes

export type GarmentKind = 'jacket' | 'coat' | 'shirt' | 'dress' | 'trousers';

/** a garment on a hanger, hung from the rail at `y`: `yaw` is the direction its shoulders run */
export function hanger(k: ShopKit, x: number, y: number, z: number, yaw: number, color: string, kind: GarmentKind, trim = '#d9cfb4', t = 0.055): void {
  const c = Math.cos(yaw), s = Math.sin(yaw);
  const pt = (a: number, b: number): P => [x + a * c, y + b, z + a * s];
  rod(k, pt(0, 0.015), pt(0, -0.07), 0.008, '#a9aeb2');
  rod(k, pt(-0.2, -0.13), pt(0, -0.065), 0.014, '#8a6a48'); rod(k, pt(0, -0.065), pt(0.2, -0.13), 0.014, '#8a6a48');
  if (kind === 'trousers') {
    rod(k, pt(-0.17, -0.13), pt(0.17, -0.13), 0.014, '#8a6a48');
    slab(k, [[-0.17, -0.1], [0.17, -0.1], [0.16, -0.62], [0.13, -1.0], [0.03, -1.0], [0.0, -0.42], [-0.03, -0.98], [-0.13, -0.98], [-0.16, -0.62]], x, y, z, yaw, t, color);
    return;
  }
  const len = kind === 'coat' ? 1.08 : kind === 'dress' ? 1.14 : kind === 'jacket' ? 0.74 : 0.68;
  const sleeve = kind === 'dress' ? 0.32 : kind === 'shirt' ? 0.6 : 0.7;
  const flare = kind === 'dress' ? 0.09 : kind === 'coat' ? 0.03 : 0;
  slab(k, [[-0.045, -0.085], [-0.21, -0.13], [-0.25, -0.2], [-0.265, -sleeve], [-0.19, -sleeve - 0.01], [-0.165, -0.3], [-0.17 - flare, -len], [0.17 + flare, -len - 0.01],
    [0.165, -0.3], [0.19, -sleeve - 0.01], [0.265, -sleeve], [0.25, -0.2], [0.21, -0.13], [0.045, -0.085], [0, -0.17]], x, y, z, yaw, t, color);
  // collar and buttons or a cuff, on both faces
  const nx = -s * (t / 2 + 0.003), nz = c * (t / 2 + 0.003);
  if (k.phone) return;
  for (const f of [1, -1]) {
    if (kind !== 'dress') rod(k, [x + nx * f, y - 0.17, z + nz * f], [x + nx * f, y - len + 0.04, z + nz * f], 0.012, trim);
    for (const a of [-1, 1]) rod(k, [x + a * c * 0.19 + nx * f, y - sleeve + 0.02, z + a * s * 0.19 + nz * f], [x + a * c * 0.262 + nx * f, y - sleeve + 0.035, z + a * s * 0.262 + nz * f], 0.03, trim);
  }
}

/** a rail full of hangers from (x0, z0) to (x1, z1) at height y; `across` is the yaw of the shoulders */
export function rail(k: ShopKit, rng: Rng, x0: number, z0: number, x1: number, z1: number, y: number, colors: readonly string[], kinds: readonly GarmentKind[], pitch = 0.085): void {
  const len = Math.hypot(x1 - x0, z1 - z0), n = Math.floor((len - 0.12) / (k.phone ? pitch * 2.2 : pitch)), across = Math.atan2(z1 - z0, x1 - x0) + Math.PI / 2;
  rod(k, [x0, y, z0], [x1, y, z1], 0.028, '#b9bec2');
  for (let i = 0; i <= n; i++) {
    const u = (0.06 + i * ((len - 0.12) / Math.max(1, n))) / len;
    const kind = kinds[Math.floor(rng.next() * kinds.length)];
    const col = new THREE.Color(colors[Math.floor(rng.next() * colors.length)]).multiplyScalar(0.8 + rng.next() * 0.3).getStyle();
    hanger(k, x0 + (x1 - x0) * u + rng.range(-0.012, 0.012), y, z0 + (z1 - z0) * u, across + rng.range(-0.13, 0.13), col, kind, rng.chance(0.3) ? '#e6dfcb' : '#3a332b', rng.range(0.035, 0.065));
  }
}

/** a pile of folded things, each a little out of line */
export function stack(k: ShopKit, rng: Rng, x: number, y: number, z: number, w: number, d: number, n: number, colors: readonly string[]): void {
  let at = y;
  if (k.phone) n = Math.ceil(n / 2);
  for (let i = 0; i < n; i++) {
    const h = rng.range(0.035, 0.055) * (k.phone ? 1.8 : 1), c = colors[Math.floor(rng.next() * colors.length)];
    const dx = rng.range(-0.02, 0.02), dz = rng.range(-0.02, 0.02), ww = w * rng.range(0.86, 1), dd = d * rng.range(0.86, 1);
    k.box(x + dx, at, z + dz, ww, h - 0.008, dd, c);
    k.box(x + dx, at + h - 0.008, z + dz, ww - 0.025, 0.008, dd - 0.025, c);
    at += h;
  }
}

/** one shoe seen from the side: sole, upper with a collar, laces */
export function shoe(k: ShopKit, x: number, y: number, z: number, yaw: number, upper: string, sole = '#e9e6da'): void {
  slab(k, [[-0.135, 0], [0.11, 0], [0.145, 0.018], [0.14, 0.036], [-0.14, 0.036]], x, y, z, yaw, 0.105, sole);
  slab(k, [[-0.135, 0.036], [0.135, 0.036], [0.128, 0.064], [0.04, 0.084], [-0.005, 0.128], [-0.05, 0.12], [-0.092, 0.11], [-0.132, 0.14]], x, y, z, yaw, 0.092, upper);
  const c = Math.cos(yaw), s = Math.sin(yaw);
  for (let i = 0; i < (k.phone ? 0 : 3); i++) {
    const a = 0.075 - i * 0.035, b = 0.079 + i * 0.016;
    rod(k, [x + a * c + s * 0.047, y + b, z + a * s - c * 0.047], [x + a * c - s * 0.047, y + b, z + a * s + c * 0.047], 0.012, sole);
  }
}

/** a hat: brim, crown and band */
export function hat(k: ShopKit, x: number, y: number, z: number, color: string, band = '#1d1a17', tall = 0.11): void {
  cone(k, x, z, y, 0.15, y + 0.012, 0.145, color, 10); lid(k, x, y + 0.012, z, 0.145, color);
  cone(k, x, z, y + 0.012, 0.09, y + 0.042, 0.088, band, 10);
  cone(k, x, z, y + 0.042, 0.088, y + tall, 0.07, color, 10); lid(k, x, y + tall, z, 0.07, color);
}

// ------------------------------------------------------------------ what a shop collects

/** a hanging lamp with a shade; returns the lamp the bake should use */
export function pendant(k: ShopKit, x: number, z: number, ceil: number, drop: number, color: string, power = 0.9, r = 1.5): Lamp {
  const y = ceil - drop;
  rod(k, [x, ceil, z], [x, y + 0.17, z], 0.012, '#1d1a17');
  cone(k, x, z, y, 0.2, y + 0.17, 0.06, color, 12, 1, true); lid(k, x, y + 0.17, z, 0.06, color);
  k.ball(x, y + 0.04, z, 0.055, '#fff2c0');
  cone(k, x, z, y + 0.012, 0.11, y + 0.015, 0.001, '#fff4d0', 12, 2);
  return { x, y: y - 0.05, z, r, power };
}

/** a fluorescent batten on the ceiling */
export function tube(k: ShopKit, x: number, ceil: number, z: number, len: number, alongX = false): void {
  k.box(x, ceil - 0.07, z, alongX ? len + 0.1 : 0.2, 0.065, alongX ? 0.2 : len + 0.1, '#c9c6bc');
  k.box(x, ceil - 0.1, z, alongX ? len : 0.09, 0.028, alongX ? 0.09 : len, '#eef6ff', true);
}

export function cat(k: ShopKit, x: number, y: number, z: number, yaw: number, fur = '#c57a2c'): void {
  slab(k, [[-0.21, 0], [0.16, 0], [0.19, 0.05], [0.14, 0.13], [0.03, 0.17], [-0.1, 0.16], [-0.19, 0.1]], x, y, z, yaw, 0.2, fur);
  const c = Math.cos(yaw), s = Math.sin(yaw), at = (a: number, b: number, o: number): P => [x + a * c - s * o, y + b, z + a * s + c * o];
  slab(k, [[-0.075, 0], [0.075, 0], [0.085, 0.07], [0.07, 0.17], [0.03, 0.12], [-0.03, 0.12], [-0.07, 0.17], [-0.085, 0.07]], ...at(0.17, 0.03, 0.05), yaw, 0.13, fur);
  for (const e of [-0.028, 0.028]) rod(k, at(0.17 + e - 0.015, 0.105, 0.122), at(0.17 + e + 0.015, 0.105, 0.122), 0.008, '#3a2414');
  rod(k, at(-0.19, 0.03, 0.02), at(-0.06, 0.02, 0.125), 0.05, fur); rod(k, at(-0.06, 0.02, 0.125), at(0.07, 0.02, 0.13), 0.042, '#a35f1f');
  for (let i = 0; i < 3; i++) rod(k, at(-0.11 + i * 0.07, 0.172, -0.101), at(-0.11 + i * 0.07, 0.172, 0.101), 0.018, '#a35f1f');
}

/** a standing fan */
export function fan(k: ShopKit, x: number, z: number, yaw: number): void {
  cone(k, x, z, 0, 0.21, 0.04, 0.19, '#2f3236', 10); lid(k, x, 0.04, z, 0.19, '#2f3236');
  rod(k, [x, 0.04, z], [x, 1.08, z], 0.035, '#9aa0a4');
  const c = Math.cos(yaw), s = Math.sin(yaw), y = 1.25, r = 0.22;
  k.box(x, 1.18, z, 0.12, 0.14, 0.12, '#2f3236');
  const at = (a: number, rad: number, o = 0): P => [x + Math.cos(a) * rad * c - s * o, y + Math.sin(a) * rad, z + Math.cos(a) * rad * s + c * o];
  for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2, b = ((i + 1) / 14) * Math.PI * 2; rod(k, at(a, r, 0.1), at(b, r, 0.1), 0.012, '#6f767c'); if (i % 4 === 0) rod(k, at(0, 0, 0.12), at(a, r, 0.1), 0.006, '#6f767c'); }
  for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI * 2 + 0.4; const p = at(a, 0.03, 0.08), q = at(a - 0.5, 0.2, 0.08), t = at(a + 0.6, 0.2, 0.08); k.solid.tri(p, q, t, '#4a7f8c', 1); k.solid.tri(p, t, q, '#4a7f8c', 1); }
}

/** a transistor radio on a shelf, its speaker facing +z */
export function radio(k: ShopKit, x: number, y: number, z: number): void {
  k.box(x, y, z, 0.3, 0.17, 0.11, '#7a2e22');
  for (let i = 0; i < 4; i++) k.box(x - 0.05, y + 0.03 + i * 0.03, z + 0.058, 0.15, 0.012, 0.006, '#20160f');
  k.box(x + 0.09, y + 0.06, z + 0.058, 0.05, 0.05, 0.008, '#d9cfb4');
  rod(k, [x + 0.11, y + 0.17, z], [x - 0.08, y + 0.45, z], 0.007, '#c9ccd0');
}

/** a cardboard box, its flaps up */
export function carton(k: ShopKit, x: number, z: number, w: number, h: number, d: number, open = true): void {
  k.box(x, 0, z, w, h, d, '#9a7747');
  k.box(x, h * 0.55, z, w + 0.006, 0.05, d + 0.006, '#c9b58a');
  if (!open) return;
  k.box(x, h, z, w - 0.03, 0.006, d - 0.03, '#4a3722');
  for (const s of [-1, 1]) { const x0 = x + s * w / 2; const a: P = [x0, h, z - d / 2], b: P = [x0, h, z + d / 2], c: P = [x0 + s * 0.12, h + 0.07, z + d / 2], e: P = [x0 + s * 0.12, h + 0.07, z - d / 2]; k.solid.quad(a, b, c, e, '#a8854f', 1); k.solid.quad(e, c, b, a, '#a8854f', 1); }
}

/** dark scuffs and dirt on the floor, and a strip or two of tape */
export function scuffs(k: ShopKit, rng: Rng, w: number, d: number, n: number): void {
  for (let i = 0; i < n; i++) {
    const x = rng.range(-w / 2 + 0.3, w / 2 - 0.3), z = rng.range(-d / 2 + 0.3, d / 2 - 0.3), a = rng.range(0, Math.PI), l = rng.range(0.06, 0.3), t = rng.range(0.008, 0.025);
    const c = Math.cos(a) * l / 2, s = Math.sin(a) * l / 2, y = 0.011 + i * 0.00002;
    k.glass.quad([x - c - s * t, y, z - s + c * t], [x + c - s * t, y, z + s + c * t], [x + c + s * t, y, z + s - c * t], [x - c + s * t, y, z - s - c * t], '#000000', 1);
  }
}
export function tape(k: ShopKit, x: number, z: number, len: number, yaw: number, color = '#c9a227'): void {
  const c = Math.cos(yaw) * len / 2, s = Math.sin(yaw) * len / 2, t = 0.028, y = 0.014;
  const px = -Math.sin(yaw) * t, pz = Math.cos(yaw) * t;
  k.solid.quad([x - c + px, y, z - s + pz], [x + c + px, y, z + s + pz], [x + c - px, y, z + s - pz], [x - c - px, y, z - s - pz], color, 1);
}

/** how high the foot of the glass stands: wall shows under a mirror, and none under a door */
export const MIRROR_FOOT = 0.45;
/** how far the frame stands off the wall: wallpaper, plaster and slabs lie at 0.02, and at the same depth they ate the frame */
export const MIRROR_PROUD = 0.035;
/**
 * BUGS26: a mirror on an east wall, seen from the room. It read as a glazed door while it ran from the floor to head height, so it
 * hangs clear of the floor: a frame all round with a pale inner lip and a narrow shelf under it. Flat
 * faces only (the painted glass, `panel`, carries the look). `w` is the glass; `x` the wall.
 */
export function mirrorOn(k: ShopKit, x: number, z: number, w: number, frame: string): void {
  const h = 1.6, y = MIRROR_FOOT + h / 2, f = 0.11;
  k.face(x - MIRROR_PROUD, y, z, w + f * 2, h + f * 2, 'w', frame);
  k.face(x - MIRROR_PROUD - 0.01, y, z, w + 0.05, h + 0.05, 'w', '#e9eef0', 1.05);
  k.label('mirror', x - MIRROR_PROUD - 0.02, y, z, w, h, 'w', 1.12);
  k.face(x - MIRROR_PROUD - 0.03, MIRROR_FOOT - f - 0.02, z, w + f * 2 + 0.1, 0.05, 'w', '#d9c07a', 0.9); // the shelf under it
}
