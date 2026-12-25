/** INSIDE3: shapes the laundromat, the takeout and the church share: flat discs and rings on a wall, a beam, a folding chair. */
import type { ShopKit } from './kit';

type P = [number, number, number];
export type Facing = 'n' | 's' | 'e' | 'w';

/** a point on a circle in an upright plane, counter-clockwise as seen from `f` */
function at(x: number, y: number, z: number, r: number, a: number, f: Facing): P {
  const c = Math.cos(a) * r, s = Math.sin(a) * r;
  return f === 's' ? [x + c, y + s, z] : f === 'n' ? [x - c, y + s, z] : f === 'e' ? [x, y + s, z - c] : [x, y + s, z + c];
}

export function disc(k: ShopKit, x: number, y: number, z: number, r: number, f: Facing, color: string, sides = 10, shade = 1): void {
  for (let i = 0; i < sides; i++) k.solid.tri([x, y, z], at(x, y, z, r, (i / sides) * Math.PI * 2, f), at(x, y, z, r, ((i + 1) / sides) * Math.PI * 2, f), color, shade);
}

export function ring(k: ShopKit, x: number, y: number, z: number, r0: number, r1: number, f: Facing, color: string, sides = 10): void {
  for (let i = 0; i < sides; i++) {
    const a = (i / sides) * Math.PI * 2, b = ((i + 1) / sides) * Math.PI * 2;
    k.solid.quad(at(x, y, z, r0, a, f), at(x, y, z, r1, a, f), at(x, y, z, r1, b, f), at(x, y, z, r0, b, f), color, 0.82 + 0.18 * Math.max(0, Math.sin(a)));
  }
}

/** a square timber from a to b (four long faces) */
export function beam(k: ShopKit, a: P, b: P, t: number, color: string): void {
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], l = Math.hypot(dx, dy, dz) || 1;
  let ux = -dz / l, uz = dx / l; const n = Math.hypot(ux, uz) || 1; ux /= n; uz /= n; // across, level
  const vx = (dy * uz) / l, vy = (dz * ux - dx * uz) / l, vz = (-dy * ux) / l; // down or up from the run
  const h = t / 2;
  const c = (p: P, i: number, j: number): P => [p[0] + ux * h * i + vx * h * j, p[1] + vy * h * j, p[2] + uz * h * i + vz * h * j];
  const side = (i0: number, j0: number, i1: number, j1: number, s: number): void => {
    k.solid.quad(c(a, i0, j0), c(b, i0, j0), c(b, i1, j1), c(a, i1, j1), color, s);
    k.solid.quad(c(a, i1, j1), c(b, i1, j1), c(b, i0, j0), c(a, i0, j0), color, s);
  };
  side(-1, -1, 1, -1, 0.8); side(1, -1, 1, 1, 0.95); side(-1, 1, -1, -1, 0.65);
}

/** a triangle seen from the side its normal is made to point to */
export function facing(k: ShopKit, a: P, b: P, c: P, toward: P, color: string, shade = 1): void {
  const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
  const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
  const d = nx * (toward[0] - a[0]) + ny * (toward[1] - a[1]) + nz * (toward[2] - a[2]);
  if (d >= 0) k.solid.tri(a, b, c, color, shade); else k.solid.tri(a, c, b, color, shade);
}

/** a metal folding chair facing `f` (the way the sitter looks) */
export function foldingChair(k: ShopKit, x: number, z: number, f: Facing, seat = '#77746a'): void {
  const [bx, bz] = f === 'n' ? [0, 1] : f === 's' ? [0, -1] : f === 'e' ? [-1, 0] : [1, 0];
  k.box(x, 0.43, z, 0.4, 0.035, 0.4, seat);
  k.box(x + bx * 0.19, 0.62, z + bz * 0.19, bx ? 0.035 : 0.4, 0.25, bz ? 0.035 : 0.4, seat);
  for (const i of [-1, 1]) for (const j of [-1, 1]) k.box(x + i * 0.17, 0, z + j * 0.17, 0.025, 0.43, 0.025, '#3c3d40');
  for (const i of [-1, 1]) k.box(x + bx * 0.19 + (bz ? i * 0.17 : 0), 0.43, z + bz * 0.19 + (bx ? i * 0.17 : 0), 0.025, 0.22, 0.025, '#3c3d40');
}
