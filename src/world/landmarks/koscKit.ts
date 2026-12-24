/**
 * HERO facade planes: a wall seen from the street with REAL openings (reveals, recessed panes), in viewer coordinates.
 *   a   metres from the viewer's left end of the wall
 *   y   up
 *   off metres in front of the wall (negative = behind it)
 * The far silhouette gets the same calls: openings are skipped and panes become one flat dark quad.
 */
import type * as THREE from 'three';
import type { Kit, V3 } from './kit';
import { TILE } from './kit';
import { cellUv, FAR_CELL, koscMats, type CellId, type KoscMats } from './koscArt';

export interface Hole { a0: number; a1: number; y0: number; y1: number; /** segmental arch rise at the head */ arch?: number }

export class Fac {
  readonly M: KoscMats;
  /** (ox, oz) is the local point at a = 0, (dx, dz) runs to the viewer's right, `out` points at the viewer */
  constructor(readonly k: Kit, readonly ox: number, readonly oz: number, readonly dx: number, readonly dz: number, readonly outX: number, readonly outZ: number) { this.M = koscMats(k.lib); }
  /** the same wall moved `d` metres toward the viewer */
  shift(d: number, along = 0): Fac { return new Fac(this.k, this.ox + this.outX * d + this.dx * along, this.oz + this.outZ * d + this.dz * along, this.dx, this.dz, this.outX, this.outZ); }
  p(a: number, y: number, off = 0): V3 { return [this.ox + this.dx * a + this.outX * off, y, this.oz + this.dz * a + this.outZ * off]; }
  get out(): V3 { return [this.outX, 0, this.outZ]; }
  private uv(a0: number, y0: number, a1: number, y1: number): [number, number, number, number] { return [a0 / TILE, y0 / TILE, a1 / TILE, y1 / TILE]; }

  rect(m: THREE.Material, a0: number, a1: number, y0: number, y1: number, off: number, color?: number): void {
    if (a1 - a0 < 1e-3 || y1 - y0 < 1e-3) return;
    this.k.quad(m, this.p(a0, y0, off), this.p(a1, y0, off), this.p(a1, y1, off), this.p(a0, y1, off), { hint: this.out, color, uv: this.uv(a0, y0, a1, y1) });
  }
  /** plaster (or any vertex-coloured plain stuff) */
  st(a0: number, a1: number, y0: number, y1: number, off: number, color: number): void { this.rect(this.M.stucco, a0, a1, y0, y1, off, color); }
  /** a block standing on the wall: front, ends, top and underside (no back) */
  box(m: THREE.Material, a0: number, a1: number, y0: number, y1: number, off0: number, off1: number, color?: number, faces = 'ltrbf'): void {
    const k = this.k, P = (a: number, y: number, o: number): V3 => this.p(a, y, o), d: V3 = [this.dx, 0, this.dz], nd: V3 = [-this.dx, 0, -this.dz], w = off1 - off0;
    if (faces.includes('f')) this.rect(m, a0, a1, y0, y1, off1, color);
    if (k.far) { if (faces.includes('t') && w > 0.8) k.quad(m, P(a0, y1, off0), P(a1, y1, off0), P(a1, y1, off1), P(a0, y1, off1), { hint: [0, 1, 0], color }); return; }
    if (faces.includes('l')) k.quad(m, P(a0, y0, off0), P(a0, y0, off1), P(a0, y1, off1), P(a0, y1, off0), { hint: nd, color, uv: this.uv(off0, y0, off1, y1) });
    if (faces.includes('r')) k.quad(m, P(a1, y0, off0), P(a1, y0, off1), P(a1, y1, off1), P(a1, y1, off0), { hint: d, color, uv: this.uv(off0, y0, off1, y1) });
    if (faces.includes('t')) k.quad(m, P(a0, y1, off0), P(a1, y1, off0), P(a1, y1, off1), P(a0, y1, off1), { hint: [0, 1, 0], color, uv: this.uv(a0, off0, a1, off1) });
    if (faces.includes('b')) k.quad(m, P(a0, y0, off0), P(a1, y0, off0), P(a1, y0, off1), P(a0, y0, off1), { hint: [0, -1, 0], color, uv: this.uv(a0, off0, a1, off1) });
  }
  sbox(a0: number, a1: number, y0: number, y1: number, off0: number, off1: number, color: number, faces = 'ltrbf'): void { this.box(this.M.stucco, a0, a1, y0, y1, off0, off1, color, faces); }

  /** one cell of the painted sheet */
  pic(id: CellId, a0: number, a1: number, y0: number, y1: number, off: number, o: { flip?: boolean; color?: number; clip?: [number, number, number, number]; far?: boolean } = {}): void {
    const k = this.k;
    if (k.far) { if (o.far === false) return; this.rect(this.M.stucco, a0, a1, y0, y1, Math.max(off, 0.06), FAR_CELL[id] ?? 0x3c444c); return; }
    let [u0, v0, u1, v1] = cellUv(id);
    if (o.clip) { const [c0, d0, c1, d1] = o.clip, U = u1 - u0, V = v1 - v0; [u0, v0, u1, v1] = [u0 + U * c0, v0 + V * d0, u0 + U * c1, v0 + V * d1]; }
    if (o.flip) [u0, u1] = [u1, u0];
    k.quad(this.M.atlas, this.p(a0, y0, off), this.p(a1, y0, off), this.p(a1, y1, off), this.p(a0, y1, off), { hint: this.out, uv: [u0, v0, u1, v1], color: o.color });
  }

  /** a wall with rectangular (or segmental-arched) openings, coursing continuous across the pieces */
  wall(m: THREE.Material, a0: number, a1: number, y0: number, y1: number, holes: readonly Hole[], color?: number, off = 0): void {
    if (this.k.far || !holes.length) { this.rect(m, a0, a1, y0, y1, off, color); return; }
    const ys = [...new Set([y0, y1, ...holes.flatMap((h) => [h.y0, h.y1])].filter((y) => y >= y0 && y <= y1))].sort((p, q) => p - q);
    for (let j = 0; j + 1 < ys.length; j++) {
      const lo = ys[j], hi = ys[j + 1], mid = (lo + hi) / 2;
      if (hi - lo < 1e-4) continue;
      let a = a0;
      for (const h of holes.filter((q) => q.y0 < mid && q.y1 > mid).sort((p, q) => p.a0 - q.a0)) { this.rect(m, a, Math.max(a, h.a0), lo, hi, off, color); a = Math.max(a, h.a1); }
      this.rect(m, a, a1, lo, hi, off, color);
    }
    for (const h of holes) if (h.arch) { // the brick above a segmental arch, inside the hole's top corners
      const N = 6, w = h.a1 - h.a0, r = h.arch, arc = (t: number): number => h.y1 - r * (2 * t - 1) ** 2;
      for (let i = 0; i < N; i++) {
        const s = i / N, t = (i + 1) / N, p = h.a0 + w * s, q = h.a0 + w * t, uv = (a: number, y: number): [number, number] => [a / TILE, y / TILE];
        const A: [number, number] = [p, arc(s)], B: [number, number] = [q, arc(t)];
        this.k.tri(m, this.p(p, h.y1, off), this.p(...A, off), this.p(...B, off), { hint: this.out, color, uv: [uv(p, h.y1), uv(...A), uv(...B)] });
        this.k.tri(m, this.p(p, h.y1, off), this.p(...B, off), this.p(q, h.y1, off), { hint: this.out, color, uv: [uv(p, h.y1), uv(...B), uv(q, h.y1)] });
      }
    }
  }
  /** the four sides of an opening going back `d` metres */
  reveal(h: Hole, d: number, m: THREE.Material, color?: number, floor = true): void {
    if (this.k.far) return;
    const k = this.k, P = (a: number, y: number, o: number): V3 => this.p(a, y, o), R: V3 = [this.dx, 0, this.dz], L: V3 = [-this.dx, 0, -this.dz], top = h.y1 - (h.arch ?? 0);
    k.quad(m, P(h.a0, h.y0, 0), P(h.a0, h.y0, -d), P(h.a0, top, -d), P(h.a0, top, 0), { hint: R, color });
    k.quad(m, P(h.a1, h.y0, 0), P(h.a1, h.y0, -d), P(h.a1, top, -d), P(h.a1, top, 0), { hint: L, color });
    k.quad(m, P(h.a0, h.y1, 0), P(h.a1, h.y1, 0), P(h.a1, h.y1, -d), P(h.a0, h.y1, -d), { hint: [0, -1, 0], color });
    if (floor) k.quad(m, P(h.a0, h.y0, 0), P(h.a1, h.y0, 0), P(h.a1, h.y0, -d), P(h.a0, h.y0, -d), { hint: [0, 1, 0], color });
  }
  /** a convex polygon on the wall plane (sloping parapets), coursing kept */
  poly(m: THREE.Material, pts: ReadonlyArray<readonly [number, number]>, off: number, color?: number): void {
    const uv = (q: readonly [number, number]): [number, number] => [q[0] / TILE, q[1] / TILE];
    for (let i = 1; i + 1 < pts.length; i++) this.k.tri(m, this.p(pts[0][0], pts[0][1], off), this.p(pts[i][0], pts[i][1], off), this.p(pts[i + 1][0], pts[i + 1][1], off), { hint: this.out, color, uv: [uv(pts[0]), uv(pts[i]), uv(pts[i + 1])] });
  }
  /** a strip of the sheet between two points of the wall plane, seen from both sides (razor wire) */
  strip(id: CellId, a0: number, y0: number, a1: number, y1: number, h: number, off: number, lean = 0, u = 1): void {
    if (this.k.far) return;
    const [u0, v0, u1, v1] = cellUv(id), P = [this.p(a0, y0, off - lean), this.p(a1, y1, off - lean), this.p(a1, y1 + h, off + lean), this.p(a0, y0 + h, off + lean)] as const;
    for (const s of [1, -1]) this.k.quad(this.M.atlas, P[0], P[1], P[2], P[3], { hint: [this.outX * s, 0.01, this.outZ * s], uv: [u0, v0, u0 + (u1 - u0) * u, v1] });
  }
  /** a bar between two facade points (square section) */
  bar(a0: number, y0: number, o0: number, a1: number, y1: number, o1: number, t: number, color: number): void { if (!this.k.far) this.k.bar(this.M.stucco, this.p(a0, y0, o0), this.p(a1, y1, o1), t, { color }); }
  /** an upright three-sided picket: 6 triangles instead of a bar's 8 */
  picket(a: number, o: number, y0: number, y1: number, t: number, color: number): void {
    if (this.k.far) return;
    const m = this.M.stucco, q: Array<[number, number]> = [[a - t / 2, o], [a, o + t / 2], [a + t / 2, o], [a, o - t / 2]];
    for (const [i, j] of [[0, 1], [1, 2], [2, 0]] as const) { const A = q[i], B = q[j], mid: V3 = [this.dx * ((A[0] + B[0]) / 2 - a) + this.outX * ((A[1] + B[1]) / 2 - o - 0.01), 0, this.dz * ((A[0] + B[0]) / 2 - a) + this.outZ * ((A[1] + B[1]) / 2 - o - 0.01)]; this.k.quad(m, this.p(A[0], y0, A[1]), this.p(B[0], y0, B[1]), this.p(B[0], y1, B[1]), this.p(A[0], y1, A[1]), { hint: mid, color }); }
  }
  /** a raised picture-frame round a sunken field: the plaster panels of the trio */
  panel(a0: number, a1: number, y0: number, y1: number, field: number, frame: number, t = 0.075, proud = 0.05): void {
    if (this.k.far) { this.st(a0, a1, y0, y1, 0.03, field); return; }
    this.st(a0 + t, a1 - t, y0 + t, y1 - t, 0.008, field);
    for (const [p, q, r, s, f] of [[a0, a1, y1 - t, y1, 'lrtbf'], [a0, a1, y0, y0 + t, 'lrtbf'], [a0, a0 + t, y0 + t, y1 - t, 'lrf'], [a1 - t, a1, y0 + t, y1 - t, 'lrf']] as const) this.sbox(p, q, r, s, 0, proud, frame, f);
  }
}
