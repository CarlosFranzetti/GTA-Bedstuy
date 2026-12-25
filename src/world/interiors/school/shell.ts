/** SCHOOL: what both rooms share, 1959: terrazzo, glazed block to shoulder height, plaster above, heavy doors. */
import type { Rng } from '@/core/Rng';
import type { ShopKit } from '../shops/kit';
import type { Facing } from '../shops/extra';

export const OAK = '#8a5a32', OAK_D = '#6b4426', BRASS = '#c9a646';

export function terrazzo(k: ShopKit, rng: Rng, w: number, d: number, chips: number, base = '#a9a496'): void {
  k.flat(0, 0.002, 0, w, d, base);
  for (let i = 0; i < chips; i++) {
    const s = rng.range(0.018, 0.045);
    k.flat(rng.range(-w / 2 + 0.1, w / 2 - 0.1), 0.004, rng.range(-d / 2 + 0.1, d / 2 - 0.1), s, s * rng.range(0.5, 1), rng.pick(['#c6c0b0', '#8a8578', '#937468', '#77877a', '#b8b09c']));
  }
  // brass divider strips
  for (let x = -w / 2 + 2; x < w / 2 - 0.5; x += 2) k.flat(x, 0.006, 0, 0.012, d, '#8f7a44');
  for (let z = -d / 2 + 2; z < d / 2 - 0.5; z += 2) k.flat(0, 0.007, z, w, 0.012, '#8f7a44');
}

/** walls facing in: glazed blocks in stack bond to `tiled` metres, a darker cap, painted plaster above */
export function glazedWalls(k: ShopKit, w: number, d: number, h: number, tiled: number, glaze: string, cap: string, above: string): void {
  const walls: Array<[Facing, number, number, number]> = [['s', 0, -d / 2, w], ['n', 0, d / 2, w], ['e', -w / 2, 0, d], ['w', w / 2, 0, d]];
  for (const [f, x, z, len] of walls) {
    const ix = f === 'e' ? 0.004 : f === 'w' ? -0.004 : 0, iz = f === 's' ? 0.004 : f === 'n' ? -0.004 : 0;
    const shade = f === 's' ? 1 : f === 'n' ? 0.85 : f === 'e' ? 0.94 : 0.8;
    const along = f === 's' || f === 'n';
    k.face(x, h / 2, z, len, h, f, above, shade);
    k.face(x + ix, tiled / 2, z + iz, len, tiled, f, glaze, shade);
    for (let y = 0.2; y < tiled; y += 0.2) k.face(x + ix * 2, y, z + iz * 2, len, 0.012, f, '#ddd7c4', shade);
    for (let u = -len / 2 + 0.4; u < len / 2 - 0.1; u += 0.4) k.face(x + (along ? u : ix * 3), tiled / 2, z + (along ? iz * 3 : u), 0.012, tiled, f, '#ddd7c4', shade);
    k.face(x + ix * 4, tiled, z + iz * 4, len, 0.08, f, cap, shade);
    k.face(x + ix * 4, 0.09, z + iz * 4, len, 0.18, f, '#3a332b', shade);
  }
  for (const [x, z, gw, gd] of [[0, -d / 2 + 0.05, w, 0.1], [0, d / 2 - 0.05, w, 0.1], [-w / 2 + 0.05, 0, 0.1, d], [w / 2 - 0.05, 0, 0.1, d]]) k.contact(x, z, gw, gd);
}

/** a pair of heavy oak doors in a wall at z, seen from `f` ('n' on the south wall, 's' on the north), a wired light in each */
export function heavyDoors(k: ShopKit, x: number, z: number, f: 'n' | 's', lit: string): void {
  const o = f === 'n' ? -1 : 1;
  k.face(x, 1.3, z + o * 0.008, 2.3, 2.6, f, '#3a2a1a');
  for (const s of [-0.52, 0.52]) {
    k.face(x + s, 1.22, z + o * 0.016, 0.98, 2.4, f, OAK);
    k.face(x + s, 1.7, z + o * 0.022, 0.36, 0.7, f, lit, 1.7);
    for (let i = -1; i <= 1; i++) { k.face(x + s, 1.7 + i * 0.18, z + o * 0.026, 0.36, 0.01, f, '#59666c'); k.face(x + s + i * 0.09, 1.7, z + o * 0.026, 0.01, 0.7, f, '#59666c'); }
    k.face(x + s, 0.22, z + o * 0.022, 0.9, 0.3, f, BRASS);
    k.box(x + s, 1.04, z + o * 0.06, 0.74, 0.06, 0.05, BRASS);
  }
}
