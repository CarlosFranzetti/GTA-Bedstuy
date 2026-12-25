/** INSIDE2: what the lobby and the stair share: worn tile, painted plaster with a dark dado, and a bicycle. */
import type { Rng } from '@/core/Rng';
import type { ShopKit } from '../shops/kit';

export function tileFloor(k: ShopKit, rng: Rng, w: number, d: number, tile: number, z0 = -d / 2, z1 = d / 2, y = 0): void {
  const nx = Math.round(w / tile), nz = Math.round((z1 - z0) / tile), tw = w / nx, td = (z1 - z0) / nz;
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
    const x = -w / 2 + (i + 0.5) * tw, z = z0 + (j + 0.5) * td;
    const worn = Math.abs(x) < 0.6 ? 1.07 : 1;
    k.flat(x, y + 0.004, z, tw - 0.012, td - 0.012, (i + j) % 2 ? '#9a978d' : '#b3afa2', true, (0.9 + rng.next() * 0.14) * worn * (rng.chance(0.04) ? 0.75 : 1));
  }
  k.flat(0, y, (z0 + z1) / 2, w, z1 - z0, '#4a453c');
}

/** walls facing in; a camera outside sees through them */
export function paintedWalls(k: ShopKit, w: number, d: number, h: number): void {
  const walls: Array<['n' | 's' | 'e' | 'w', number, number, number]> = [['s', 0, -d / 2, w], ['n', 0, d / 2, w], ['e', -w / 2, 0, d], ['w', w / 2, 0, d]];
  for (const [f, x, z, len] of walls) {
    const ix = f === 'e' ? 0.004 : f === 'w' ? -0.004 : 0, iz = f === 's' ? 0.004 : f === 'n' ? -0.004 : 0;
    const shade = f === 's' ? 1 : f === 'n' ? 0.84 : f === 'e' ? 0.93 : 0.8;
    k.face(x, h / 2, z, len, h, f, '#c9c3ac', shade);
    k.face(x + ix, 0.6, z + iz, len, 1.2, f, '#6f8a74', shade);
    k.face(x + ix * 2, 1.22, z + iz * 2, len, 0.05, f, '#4d6354', shade);
    k.face(x + ix * 2, 0.07, z + iz * 2, len, 0.14, f, '#332e27', shade);
    k.face(x + ix * 3, 0.82, z + iz * 3, len * 0.8, 0.025, f, '#57695a', shade); // the scuff line at bag height
  }
  k.flat(0, h, 0, w, d, '#d6d0bd', false);
  for (const [x, z, gw, gd] of [[0, -d / 2 + 0.05, w, 0.1], [0, d / 2 - 0.05, w, 0.1], [-w / 2 + 0.05, 0, 0.1, d], [w / 2 - 0.05, 0, 0.1, d]]) k.contact(x, z, gw, gd);
}

/** a bicycle seen from the side, its length along z */
export function bike(k: ShopKit, x: number, z: number, paint: string, y = 0): void {
  for (const wz of [z - 0.45, z + 0.45]) {
    let py = y + 0.62, pz = wz;
    for (let i = 1; i <= 10; i++) { const a = (i / 10) * Math.PI * 2, ny = y + 0.33 + Math.cos(a) * 0.29, nz = wz + Math.sin(a) * 0.29; rod(k, x, py, pz, ny, nz, 0.035, '#232325'); py = ny; pz = nz; }
    rod(k, x, y + 0.04, wz, y + 0.62, wz, 0.008, '#8d9294'); rod(k, x, y + 0.33, wz - 0.29, y + 0.33, wz + 0.29, 0.008, '#8d9294');
  }
  rod(k, x, y + 0.33, z - 0.45, y + 0.72, z - 0.16, 0.035, paint); rod(k, x, y + 0.33, z - 0.45, y + 0.3, z + 0.05, 0.035, paint);
  rod(k, x, y + 0.3, z + 0.05, y + 0.78, z - 0.2, 0.035, paint); rod(k, x, y + 0.72, z - 0.16, y + 0.74, z + 0.34, 0.035, paint);
  rod(k, x, y + 0.3, z + 0.05, y + 0.74, z + 0.34, 0.035, paint); rod(k, x, y + 0.33, z + 0.45, y + 0.9, z + 0.3, 0.03, paint);
  k.box(x, y + 0.78, z - 0.2, 0.08, 0.04, 0.2, '#1c1c1e'); k.box(x, y + 0.9, z + 0.3, 0.36, 0.035, 0.04, '#2c2c2e');
}

/** a thin bar in the y-z plane (both faces), t thick */
export function rod(k: ShopKit, x: number, y0: number, z0: number, y1: number, z1: number, t: number, color: string): void {
  const dy = y1 - y0, dz = z1 - z0, l = Math.hypot(dy, dz) || 1, oy = (-dz / l) * (t / 2), oz = (dy / l) * (t / 2);
  k.solid.quad([x, y0 + oy, z0 + oz], [x, y1 + oy, z1 + oz], [x, y1 - oy, z1 - oz], [x, y0 - oy, z0 - oz], color, 0.9);
  k.solid.quad([x, y0 - oy, z0 - oz], [x, y1 - oy, z1 - oz], [x, y1 + oy, z1 + oz], [x, y0 + oy, z0 + oz], color, 0.9);
}
