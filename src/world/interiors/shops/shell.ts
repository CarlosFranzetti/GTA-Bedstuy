/** INSIDE1: the walls, floor, ceiling and street front every shop room starts from. Local frame: door in the south wall (+z). */
import type { Rng } from '@/core/Rng';
import type { ShopKit } from './kit';

export interface ShellLook { wall: string; dado: string; floorA: string; floorB: string; tile: number; ceil: string; grid: string; window: string }

export function shopShell(k: ShopKit, rng: Rng, w: number, d: number, h: number, c: ShellLook): void {
  k.col.walls(w, d);
  // floor tiles, no two quite alike; the walked line from the door is paler and there are a few stains
  const nx = Math.round(w / c.tile), nz = Math.round(d / c.tile), tw = w / nx, td = d / nz;
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
    const x = -w / 2 + (i + 0.5) * tw, z = -d / 2 + (j + 0.5) * td;
    const worn = Math.abs(x) < 1.1 && z > -1 ? 1.08 : 1;
    k.flat(x, 0.004, z, tw - 0.012, td - 0.012, (i + j) % 2 ? c.floorA : c.floorB, true, (0.92 + rng.next() * 0.12) * worn * (rng.chance(0.03) ? 0.78 : 1));
  }
  k.flat(0, 0, 0, w, d, '#3a332b');
  k.flat(0, h, 0, w, d, c.ceil, false);
  for (let x = -w / 2 + 1.2; x < w / 2; x += 1.2) k.flat(x, h - 0.004, 0, 0.025, d, c.grid, false);
  for (let z = -d / 2 + 1.2; z < d / 2; z += 1.2) k.flat(0, h - 0.005, z, w, 0.025, c.grid, false);
  for (let i = 0; i < 3; i++) k.flat(rng.range(-w / 2 + 0.7, w / 2 - 0.7), h - 0.006, rng.range(-d / 2 + 0.7, d / 2 - 0.7), rng.range(0.4, 0.9), rng.range(0.3, 0.8), '#a89671', false);
  // walls: darker dado, scuffed skirting
  const walls: Array<['n' | 's' | 'e' | 'w', number, number, number]> = [['s', 0, -d / 2, w], ['n', 0, d / 2, w], ['e', -w / 2, 0, d], ['w', w / 2, 0, d]];
  for (const [f, x, z, len] of walls) {
    const inx = f === 'e' ? 0.006 : f === 'w' ? -0.006 : 0, inz = f === 's' ? 0.006 : f === 'n' ? -0.006 : 0;
    const shade = f === 's' ? 1 : f === 'n' ? 0.86 : f === 'e' ? 0.93 : 0.8;
    k.face(x, h / 2, z, len, h, f, c.wall, shade);
    k.face(x + inx, 0.55, z + inz, len, 1.1, f, c.dado, shade);
    k.face(x + inx * 2, 0.07, z + inz * 2, len, 0.14, f, '#2a241e', shade);
  }
  // grime where floor meets wall
  for (const [x, z, gw, gd] of [[0, -d / 2 + 0.05, w, 0.1], [0, d / 2 - 0.05, w, 0.1], [-w / 2 + 0.05, 0, 0.1, d], [w / 2 - 0.05, 0, 0.1, d]]) k.contact(x, z, gw, gd);
  // the front: a glazed door in the middle with daylight behind it, a shop window either side
  const z = d / 2 - 0.02;
  k.face(0, 1.3, z, 1.9, 2.6, 'n', '#2b2f33');
  for (const s of [-0.42, 0.42]) { k.face(s, 1.25, z - 0.006, 0.76, 2.35, 'n', c.window, 1); k.face(s, 0.3, z - 0.012, 0.76, 0.45, 'n', '#3b4045'); }
  k.box(-0.1, 1.05, z - 0.05, 0.04, 0.35, 0.05, '#c9ccd0'); k.box(0.1, 1.05, z - 0.05, 0.04, 0.35, 0.05, '#c9ccd0');
  const side = w / 2 - 1.25;
  for (const s of [-1, 1]) {
    const x = s * (1.1 + side / 2);
    k.face(x, 1.7, z, side, 1.8, 'n', '#2b2f33');
    k.face(x, 1.7, z - 0.006, side - 0.12, 1.68, 'n', c.window, 0.94);
    for (let i = 1; i < 3; i++) k.face(x - side / 2 + (side * i) / 3, 1.7, z - 0.012, 0.05, 1.68, 'n', '#2b2f33');
  }
}
