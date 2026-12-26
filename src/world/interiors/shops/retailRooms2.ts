/**
 * SHOPLOOK2: the layouts of Hype Tax, Crease Anxiety, Wrong Size Screws and Two Percent Battery (`retailRooms.ts` has the
 * first two). Local frame: door in the south wall (+z), metres. Every name and line of lettering is invented.
 */
import { Rng } from '@/core/Rng';
import type { AtlasDef, Panel } from './atlas';
import type { ShopKit } from './kit';
import { disc, ring } from './extra';
import { art, blot, speckle, reflection } from './retailPaint';
import type { Layout, Plan } from './retailRooms';
import {
  type Foot, bakeLight, carton, cat, cone, hanger, hat, pendant, radio, rail, rod, roomShell, scuffs, shoe, skin, slab, solid, stack, tape, tube,
} from './retailParts';

const sign = (w: number, h: number, text: string, bg: string, fg: string): Panel => ({ kind: 'sign', w, h, text, bg, fg });

/** polished concrete: clouds, a saw cut, and the black spots */
const concrete = (base: string, spots: number, seed: number): Panel => art(320, 320, seed, (g, w, h, r) => {
  g.fillStyle = base; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 46; i++) blot(g, r() * w, r() * h, 20 + r() * 60, r() < 0.5 ? 'rgba(255,255,255,0.11)' : 'rgba(30,30,32,0.12)');
  speckle(g, w, h, r, 1800, 1.6, ['rgba(0,0,0,0.18)', 'rgba(255,255,255,0.14)']);
  g.fillStyle = '#111113';
  for (let i = 0; i < spots; i++) {
    const x = 30 + r() * (w - 60), y = 30 + r() * (h - 60), rad = 5 + r() * 12;
    for (let j = 0; j < 4; j++) { g.beginPath(); g.ellipse(x + (r() - 0.5) * rad, y + (r() - 0.5) * rad, rad * (0.4 + r() * 0.45), rad * (0.3 + r() * 0.35), r() * 3, 0, 7); g.fill(); }
  }
  g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(0, 0, w, 1.5); g.fillRect(0, 0, 1.5, h);
});
const pegboard = art(256, 256, 17, (g, w, h, r) => {
  g.fillStyle = '#b48a55'; g.fillRect(0, 0, w, h);
  speckle(g, w, h, r, 500, 2, ['rgba(60,35,10,0.18)', 'rgba(255,230,190,0.16)']);
  g.fillStyle = '#3a2712';
  for (let x = 8; x < w; x += 16) for (let y = 8; y < h; y += 16) { g.beginPath(); g.arc(x, y, 2.6, 0, 7); g.fill(); }
});

/** a glass pane in a frame that stands proud of the wall: on the east wall, seen from the room */
function mirrorOn(k: ShopKit, x: number, y: number, z: number, w: number, h: number, frame: string): void {
  k.label('mirror', x - 0.012, y, z, w, h, 'w', 1.08);
  for (const s of [-1, 1]) {
    k.box(x - 0.045, y - h / 2 - 0.09, z + s * (w / 2 + 0.05), 0.09, h + 0.18, 0.1, frame);
    k.box(x - 0.045, y + (s * h) / 2 - 0.05, z, 0.09, 0.1, w, frame);
    k.box(x - 0.025, y - h / 2, z + s * (w / 2 - 0.015), 0.025, h, 0.025, '#f4f8fa');
  }
}
/** a post of a queue barrier */
function post(k: ShopKit, x: number, z: number, color: string, h = 0.98): void {
  cone(k, x, z, 0, 0.15, 0.035, 0.14, color, 10); rod(k, [x, 0.035, z], [x, h, z], 0.045, color); k.ball(x, h + 0.02, z, 0.05, color);
}

// ------------------------------------------------------------------ Hype Tax

const DROP = ['#4a5a48', '#1c1c20', '#c4c4bc', '#8a4a32', '#3a5078'];

function hype(k: ShopKit, atlas: AtlasDef, rng: Rng): Plan {
  const w = 6, d = 9, h = 3.3, x = w / 2, z = d / 2, feet: Foot[] = [];
  roomShell(k, w, d, h, { wall: '#b9b7b1', dado: '#8e8c87', dadoH: 0.45, rail: '#6d6b66' }, '#77756f');
  skin(k, atlas, 'floor', [-x, 0.004, z], [w, 0, 0], [0, 0, -d], 2, 4);
  k.flat(0, 0, 0, w, d, '#55534f');
  skin(k, atlas, 'slab', [-x + 0.02, 0.5, z - 0.1], [0, 0, -d + 0.2], [0, h - 0.5, 0], 1.7);
  skin(k, atlas, 'slab', [x - 0.02, 0.5, -z + 0.1], [0, 0, d - 0.2], [0, h - 0.5, 0], 1.7);
  skin(k, atlas, 'slab', [-x, 0.5, -z + 0.02], [w, 0, 0], [0, h - 0.5, 0], 1.7);

  // THE EXHIBIT: a sneaker the size of a bench for a plinth, one hoodie on it, a rope round it, one spotlight
  const pz = -0.55;
  const sole: Array<[number, number]> = [[-0.78, 0], [0.66, 0], [0.86, 0.1], [0.84, 0.22], [-0.8, 0.22]];
  slab(k, sole, 0, 0, pz, 0, 0.66, '#8d897e');
  for (let i = 0; i < 11; i++) k.box(-0.7 + i * 0.135, 0, pz, 0.05, 0.07, 0.67, '#4a4740'); // the tread
  slab(k, [[-0.81, 0.3], [-0.73, 0.28], [-0.7, 0.8], [-0.8, 0.82]], 0, 0, pz, 0, 0.3, '#ff5a1f'); // the heel tab
  for (const f of [1, -1]) rod(k, [-0.7, 0.34, pz + f * 0.295], [0.72, 0.29, pz + f * 0.295], 0.035, '#8d897e');
  slab(k, [[-0.78, 0.22], [0.82, 0.22], [0.76, 0.38], [0.3, 0.46], [0.06, 0.66], [-0.5, 0.6], [-0.74, 0.72]], 0, 0, pz, 0, 0.58, '#f1efe8');
  for (let i = 0; i < 4; i++) { const a = 0.5 - i * 0.13, b = 0.45 + i * 0.055; rod(k, [a, b, pz + 0.31], [a - 0.1, b + 0.09, pz + 0.31], 0.03, '#ff5a1f'); }
  k.box(-0.32, 0.6, pz, 0.6, 0.05, 0.42, '#1c1c20');
  rod(k, [-0.3, 0.65, pz], [-0.3, 1.02, pz], 0.04, '#c9ccd0');
  hanger(k, -0.3, 1.7, pz, 0, '#4f6450', 'jacket', '#d9cfb4', 0.2);
  // the hood, the pocket and the two cords, so that it is a hoodie
  for (const f of [1, -1]) {
    slab(k, [[-0.11, 0], [0.11, 0], [0.13, 0.13], [0.07, 0.23], [-0.07, 0.23], [-0.13, 0.13]], -0.3, 1.6, pz + f * 0.02, 0, 0.2, '#465a47');
    slab(k, [[-0.13, 0], [0.13, 0], [0.09, 0.16], [-0.09, 0.16]], -0.3, 1.02, pz + f * 0.108, 0, 0.012, '#3d4e3e');
    for (const s of [-0.035, 0.035]) rod(k, [-0.3 + s, 1.56, pz + f * 0.13], [-0.3 + s * 1.3, 1.3, pz + f * 0.115], 0.014, '#e6dfcb');
  }
  k.box(0.5, 0.42, pz + 0.34, 0.5, 0.2, 0.02, '#17120e'); k.label('card', 0.5, 0.52, pz + 0.354, 0.46, 0.16, 's', 1.05);
  solid(k, feet, 0.02, pz, 1.7, 0.7, 1.7);
  const posts: Array<[number, number]> = [[-0.95, pz - 0.52], [1.0, pz - 0.52], [1.0, pz + 0.52], [-0.95, pz + 0.52]];
  posts.forEach(([px, qz], i) => {
    post(k, px, qz, '#b9934a');
    const [nx, nz] = posts[(i + 1) % 4];
    const mid: [number, number, number] = [(px + nx) / 2, 0.78, (qz + nz) / 2];
    rod(k, [px, 0.94, qz], mid, 0.04, '#8a1c24'); rod(k, mid, [nx, 0.94, nz], 0.04, '#8a1c24');
  });
  k.col.solid(0.02, pz, 1.95, 1.05); feet.push({ x: 0.02, z: pz, w: 1.8, d: 0.8 });
  // the beam it stands in
  k.flat(0, 0.014, pz, 2.3, 1.5, '#8d8a80');
  for (const s of [-1, 1]) rod(k, [s * 0.2, h, pz + 0.9], [s * 0.16, h - 0.22, pz + 0.78], 0.11, '#1c1c20');

  // THE QUEUE nobody is in: two lanes of belt posts from the door to the rope
  for (const [qx, from, to] of [[-0.72, 1.3, 3.1], [0.72, 2.0, 3.1]] as const) {
    for (let qz = from; qz <= to + 0.01; qz += (to - from) / 2) { post(k, qx, qz, '#2a2c30', 0.92); k.col.solid(qx, qz, 0.1, 0.1); }
    rod(k, [qx, 0.88, from], [qx, 0.88, to], 0.04, '#ff5a1f'); k.col.solid(qx, (from + to) / 2, 0.08, to - from);
  }
  rod(k, [-0.72, 0.92, 1.3], [-0.72, 1.3, 1.3], 0.025, '#2a2c30'); k.box(-0.72, 1.15, 1.3, 0.5, 0.2, 0.025, '#111113'); k.label('queue', -0.72, 1.25, 1.315, 0.47, 0.17, 's', 1.05);
  for (let i = 0; i < 3; i++) tape(k, 0, 1.6 + i * 0.6, 0.5, 0, '#ff5a1f');

  // the walls: a few things, far apart, each lit like it cost something
  const wx = -x + 0.3;
  for (const [a, b, kind, cols] of [[-2.3, -0.9, 'jacket', DROP], [-0.3, 1.1, 'trousers', ['#232b3b', '#4a4a40']]] as const) {
    rail(k, rng, wx, a, wx, b, 1.6, cols, [kind], 0.2);
    for (const sz of [a - 0.05, b + 0.05]) rod(k, [-x, 1.6, sz], [wx, 1.6, sz], 0.025, '#1c1c20');
    k.box(-x + 0.05, 2.2, (a + b) / 2, 0.04, 0.03, b - a, '#fff2d0', true);
    solid(k, feet, -x + 0.25, (a + b) / 2, 0.5, b - a + 0.1, 1.65);
  }
  // hats on three short pegs
  for (let i = 0; i < 3; i++) {
    const sz = 1.75 + i * 0.45, y = 1.45 + (i % 2) * 0.3;
    k.box(-x + 0.16, y - 0.03, sz, 0.32, 0.03, 0.32, '#f1efe8');
    hat(k, -x + 0.16, y, sz, ['#243a52', '#a8582a', '#1c1c20'][i], '#111113', i === 1 ? 0.14 : 0.1);
  }
  // three pairs on three lit blocks
  for (let i = 0; i < 3; i++) {
    const sz = -2.45 + i * 0.62, bx = x - 0.33, t = 0.55 + i * 0.22;
    k.box(bx, 0, sz, 0.42, t, 0.44, '#e6e4dd'); k.box(bx - 0.215, t - 0.06, sz, 0.012, 0.03, 0.4, '#fff2d0', true);
    for (const s of [-0.11, 0.11]) shoe(k, bx + s * 0.4, t, sz + s, Math.PI / 2 + 0.15, i === 1 ? '#8a3228' : '#cacac4', '#f4f2ea');
  }
  solid(k, feet, x - 0.33, -1.83, 0.46, 1.75, 1.0);
  rail(k, rng, x - 0.3, -0.45, x - 0.3, 0.9, 1.6, ['#3a5078', '#243a52', '#4a5a48'], ['jacket', 'shirt'], 0.22);
  for (const sz of [-0.5, 0.95]) rod(k, [x, 1.6, sz], [x - 0.3, 1.6, sz], 0.025, '#1c1c20');
  solid(k, feet, x - 0.25, 0.22, 0.5, 1.45, 1.65);

  // BACK: a concrete counter, the sealed boxes behind it, the lettering huge
  const cz = -z + 1.05;
  k.box(0.6, 0, cz, 2.0, 0.98, 0.5, '#8e8c87'); k.box(0.6, 0.98, cz, 2.1, 0.06, 0.6, '#a9a7a0'); k.label('counter', 0.6, 0.56, cz + 0.254, 1.5, 0.25, 's');
  k.box(1.3, 1.04, cz, 0.26, 0.02, 0.18, '#111113'); k.box(1.3, 1.06, cz, 0.22, 0.006, 0.14, '#4ad8ff', true); stack(k, rng, 0.0, 1.04, cz, 0.3, 0.28, 3, DROP);
  solid(k, feet, 0.6, cz, 2.1, 0.6, 1.05);
  for (let col = 0; col < 7; col++) for (let row = 0; row < rng.int(2, 5); row++) {
    const bx = -x + 0.32 + col * 0.37, c = rng.pick(['#ff5a1f', '#111113', '#111113', '#e6e4dd']);
    k.box(bx, row * 0.17, -z + 0.24, 0.35, 0.155, 0.4, c); k.box(bx, row * 0.17 + 0.155, -z + 0.24, 0.36, 0.012, 0.41, c); k.box(bx, row * 0.17 + 0.05, -z + 0.443, 0.14, 0.05, 0.005, '#f4f2ea');
  }
  k.col.solid(-x + 1.45, -z + 0.25, 2.7, 0.45);
  k.label('name', 0, h - 0.5, -z + 0.05, 3.2, 0.47, 's'); k.label('wall', 0, h - 0.98, -z + 0.05, 2.4, 0.38, 's');
  k.label('nophoto', x - 0.035, 2.35, -1.8, 0.9, 0.3, 'w');

  mirrorOn(k, x, 1.15, 2.2, 0.85, 1.95, '#c9ccd0'); k.label('look', x - 0.035, 2.34, 2.2, 0.8, 0.15, 'w');
  k.box(-x + 0.3, 0, z - 0.8, 0.45, 0.4, 0.8, '#e6e4dd'); k.col.solid(-x + 0.3, z - 0.8, 0.45, 0.8); feet.push({ x: -x + 0.3, z: z - 0.8, w: 0.45, d: 0.8 });
  scuffs(k, rng, w, d, 14);
  for (const sz of [-2.6, 1.6]) tube(k, -1.6, h, sz, 1.2);
  const lamps = [
    { x: 0, y: h - 0.3, z: pz + 0.5, r: 1.5, power: 1.5, color: [1, 0.96, 0.88] as [number, number, number] },
    { x: -x + 0.6, y: 2.3, z: -1.6, r: 0.8, power: 0.6 }, { x: -x + 0.6, y: 2.3, z: 0.4, r: 0.8, power: 0.6 }, { x: x - 0.7, y: 2.0, z: -1.8, r: 0.9, power: 0.6 },
    pendant(k, 0.6, -z + 1.2, h, 0.6, '#1c1c20', 1.0, 1.1), pendant(k, 1.6, 2.2, h, 0.45, '#1c1c20', 0.6, 1.3),
    { x: 0, y: 1.8, z: z - 0.4, r: 1.4, power: 0.6, color: [0.7, 0.85, 1] as [number, number, number] },
  ];
  return {
    keeper: { x: 0.9, z: cz - 0.55, heading: Math.PI, arms: 0.4 }, till: [1.1, cz + 0.78], talk: [-0.2, cz + 0.8],
    rails: { top: [-x + 1.05, -1.6], bottom: [-x + 1.05, 0.4], hat: [-x + 1.05, 2.15], shoes: [x - 1.15, -1.7], outfit: [x - 1.1, 0.25] },
    mirror: { x: x - 1.15, z: 2.2, r: 0.55, lens: [x - 0.1, 1.45, 2.2] }, own: [-x + 1.05, z - 0.8],
    customer: { x: -1.45, z: 2.7, heading: 0.6, seated: false, spot: [-1.45, 1.8] },
    light: () => bakeLight(k, { w, d, h, ambient: [0.4, 0.4, 0.42], lamps, feet }),
  };
}

// ------------------------------------------------------------------ Crease Anxiety

const KICKS = ['#cacac4', '#cacac4', '#8a3228', '#2a4a7a', '#1c1c20', '#2d5a3a', '#9a9a94', '#9a8040', '#d2702c', '#6a4666'];
const BOXES = ['#c8503a', '#2b4a6c', '#1c1c20', '#d9b23a', '#35664a', '#c9b58a', '#e6dfcb'];

/** a shoe box with its lid and end label, the label facing `out` (a unit x or z step) */
function shoebox(k: ShopKit, x: number, y: number, z: number, yaw: 0 | 1, c: string): void {
  const [bw, bd] = yaw ? [0.22, 0.36] : [0.36, 0.22];
  k.box(x, y, z, bw, 0.115, bd, c); k.box(x, y + 0.095, z, bw + 0.016, 0.035, bd + 0.016, c);
  if (yaw) { k.box(x, y + 0.03, z + bd / 2 + 0.003, 0.11, 0.05, 0.005, '#f4f2ea'); } else { k.box(x - bw / 2 - 0.003, y + 0.03, z, 0.005, 0.05, 0.11, '#f4f2ea'); }
}

function crease(k: ShopKit, atlas: AtlasDef, rng: Rng): Plan {
  const w = 5.2, d = 8, h = 3.1, x = w / 2, z = d / 2, feet: Foot[] = [];
  roomShell(k, w, d, h, { wall: '#39414f', dado: '#232b3b', dadoH: 0.5, rail: '#d8f04a' }, '#8f9095');
  skin(k, atlas, 'floor', [-x, 0.004, z], [w, 0, 0], [0, 0, -d], 1.6, 4);
  k.flat(0, 0, 0, w, d, '#8a6a48');

  // THE WALL: cubbies floor to ceiling, each lit from behind, one shoe in profile in each
  const from = -z + 0.15, to = 2.1, cols = 10, cw = (to - from) / cols, rows = 7, rh = 0.41;
  k.box(-x + 0.03, 0.1, (from + to) / 2, 0.05, rows * rh, to - from, '#17191f');
  for (let r = 0; r <= rows; r++) k.box(-x + 0.2, 0.1 + r * rh - 0.02, (from + to) / 2, 0.36, 0.025, to - from, '#e9e6da');
  for (let c = 0; c <= cols; c++) k.box(-x + 0.17, 0.08, from + c * cw, 0.3, rows * rh + 0.04, 0.022, '#e9e6da');
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const sy = 0.1 + r * rh + 0.005, sz = from + (c + 0.5) * cw;
    // the lit back of the cubby: a lamp, so the bake leaves it bright and the shoe stands against it
    k.face(-x + 0.062, sy + 0.2, sz, cw - 0.05, rh - 0.09, 'e', '#dfeaf2', 1.72 + (r % 2) * 0.1);
    const color = rng.pick(KICKS), high = rng.chance(0.3), sx = -x + 0.25, yaw = Math.PI / 2;
    shoe(k, sx, sy, sz, yaw, color, color === '#cacac4' && rng.chance(0.5) ? '#8a3228' : '#f4f2ea');
    if (high) slab(k, [[-0.13, 0.09], [-0.02, 0.09], [-0.015, 0.2], [-0.135, 0.21]], sx, sy, sz, yaw, 0.096, color);
  }
  solid(k, feet, -x + 0.2, (from + to) / 2, 0.42, to - from, 2.95);

  // EAST: boxes stacked in leaning towers
  const towers: Array<[number, number, number]> = [[x - 0.2, -2.9, 14], [x - 0.2, -2.5, 9], [x - 0.2, -2.1, 17], [x - 0.2, -1.7, 6], [x - 0.2, 0.55, 8], [x - 0.2, 0.95, 4], [x - 0.58, -2.75, 4]];
  for (const [bx, bz, n] of towers) {
    const c = rng.pick(BOXES);
    for (let i = 0; i < n; i++) shoebox(k, bx + rng.range(-0.03, 0.02), i * 0.13, bz + rng.range(-0.02, 0.02), 0, rng.chance(0.7) ? c : rng.pick(BOXES));
  }
  solid(k, feet, x - 0.22, -2.3, 0.44, 1.65, 2.2); solid(k, feet, x - 0.22, 0.75, 0.44, 0.85, 1.1); k.col.solid(x - 0.58, -2.75, 0.4, 0.3);

  // the bench, with the foot measure on the floor by it
  const bz = -0.55, bx = 0.5;
  k.box(bx, 0.36, bz, 0.5, 0.1, 1.3, '#c97b3a'); k.box(bx, 0.34, bz, 0.54, 0.035, 1.34, '#232b3b');
  for (const sx of [-0.18, 0.18]) for (const sz of [-0.55, 0.55]) k.box(bx + sx, 0, bz + sz, 0.05, 0.36, 0.05, '#c9ccd0');
  solid(k, feet, bx, bz, 0.56, 1.36, 0.5);
  // the measure: a steel plate, a heel cup, a ruler and two sliders
  const mx = 1.25, mz = -0.2;
  k.box(mx, 0, mz, 0.19, 0.025, 0.42, '#c9ccd0'); k.box(mx, 0.025, mz + 0.19, 0.15, 0.055, 0.035, '#17120e');
  for (let i = 0; i < 9; i++) k.box(mx - 0.05, 0.026, mz - 0.17 + i * 0.038, i % 2 ? 0.03 : 0.055, 0.004, 0.006, '#17120e');
  k.box(mx, 0.025, mz - 0.12, 0.19, 0.035, 0.03, '#2a4a7a'); k.box(mx + 0.11, 0.025, mz + 0.02, 0.05, 0.035, 0.035, '#2a4a7a');
  // a tried-on pair and its box by the bench
  shoe(k, bx + 0.45, 0, bz - 0.55, 0.7, '#2a4a7a'); shoe(k, bx + 0.52, 0, bz - 0.35, 2.4, '#2a4a7a'); shoebox(k, bx + 0.02, 0.46, bz + 0.4, 1, '#c8503a');

  // THE SHRINE: one shoe that has never bent, on a pillar, under its own lamp, with candles
  const px = x - 0.5, pz = 2.0;
  k.box(px, 0, pz, 0.46, 0.08, 0.46, '#b9934a'); k.box(px, 0.08, pz, 0.34, 0.92, 0.34, '#e9e6da'); k.box(px, 1.0, pz, 0.46, 0.06, 0.46, '#b9934a'); k.box(px, 1.06, pz, 0.38, 0.035, 0.38, '#7d1f1f');
  slab(k, [[-0.2, 0], [0.17, 0], [0.22, 0.025], [0.21, 0.055], [-0.21, 0.055]], px, 1.095, pz, Math.PI / 2 + 0.3, 0.155, '#e9e6da');
  slab(k, [[-0.2, 0.055], [0.205, 0.055], [0.195, 0.1], [0.06, 0.13], [-0.005, 0.195], [-0.07, 0.185], [-0.14, 0.17], [-0.2, 0.215]], px, 1.095, pz, Math.PI / 2 + 0.3, 0.135, '#f4f2ea');
  for (let i = 0; i < 3; i++) rod(k, [px - 0.09, 1.23 + i * 0.022, pz + 0.075 - i * 0.05], [px + 0.04, 1.23 + i * 0.022, pz + 0.035 - i * 0.05], 0.015, '#d8f04a');
  for (const [cx, cz2, ch] of [[-0.18, -0.19, 0.14], [-0.19, 0.18, 0.09], [0.16, -0.19, 0.11], [-0.05, 0.2, 0.06]] as const) { cone(k, px + cx, pz + cz2, 1.06, 0.022, 1.06 + ch, 0.022, '#e8d9a8', 6); k.ball(px + cx, 1.06 + ch + 0.028, pz + cz2, 0.018, '#ffc83a'); }
  for (let i = 0; i < 4; i++) { const a = -Math.PI / 4 + (i * Math.PI) / 2; rod(k, [px + Math.sin(a) * 0.3, 1.06, pz + Math.cos(a) * 0.3], [px + Math.sin(a) * 0.3, 1.45, pz + Math.cos(a) * 0.3], 0.012, '#b9934a'); }
  k.label('shrine', x - 0.035, 1.85, pz, 0.85, 0.3, 'w'); ring(k, x - 0.03, 1.85, pz, 0.46, 0.5, 'w', '#b9934a', 18);
  solid(k, feet, px, pz, 0.5, 0.5, 1.4);

  // BACK: counter, cleaning kit, the name
  const cz = -z + 1.0;
  k.box(0.6, 0, cz, 1.7, 0.98, 0.48, '#232b3b'); k.box(0.6, 0.98, cz, 1.8, 0.05, 0.56, '#d9cfb4'); k.label('counter', 0.6, 0.58, cz + 0.244, 1.35, 0.23, 's');
  for (let i = 0; i < 4; i++) { cone(k, 0.0 + i * 0.12, cz, 1.03, 0.035, 1.19, 0.035, ['#2b6c9e', '#e6dfcb', '#35764a', '#d2702c'][i], 7); k.box(0.0 + i * 0.12, 1.19, cz, 0.03, 0.04, 0.03, '#17120e'); }
  k.box(0.75, 1.03, cz, 0.2, 0.06, 0.08, '#8a6a48'); for (let i = 0; i < 6; i++) k.box(0.67 + i * 0.032, 1.09, cz, 0.02, 0.035, 0.06, '#e6dfcb');
  k.box(1.2, 1.03, cz, 0.28, 0.16, 0.22, '#3a3f44'); k.box(1.2, 1.19, cz - 0.06, 0.22, 0.13, 0.03, '#14181c');
  solid(k, feet, 0.6, cz, 1.8, 0.56, 1.05);
  for (let s = 0; s < 3; s++) { k.box(0.75, 1.3 + s * 0.3, -z + 0.16, 2.2, 0.025, 0.3, '#e9e6da'); for (let i = 0; i < 5; i++) shoebox(k, -0.12 + i * 0.44, 1.325 + s * 0.3, -z + 0.16, 1, rng.pick(BOXES)); }
  k.label('name', 0, h - 0.27, -z + 0.05, 2.9, 0.42, 's'); k.label('wall', 0.75, h - 0.65, -z + 0.05, 1.9, 0.3, 's');
  k.label('never', x - 0.035, 2.45, -0.6, 1.3, 0.26, 'w');

  mirrorOn(k, x, 1.15, -0.55, 0.85, 1.95, '#d8f04a'); k.label('look', x - 0.035, 2.3, -0.55, 0.8, 0.15, 'w');
  // the floor mirror for shoes only, leaning
  k.box(x - 0.14, 0, 1.35, 0.2, 0.05, 0.5, '#c9ccd0');
  scuffs(k, rng, w, d, 16); tape(k, 0, z - 0.6, 1.2, 0, '#2a211a');
  for (const sz of [-1.9, 0.9]) tube(k, -x + 0.95, h, sz, 1.6);
  const lamps = [
    { x: -x + 0.9, y: 2.8, z: -1.9, r: 1.3, power: 0.6, color: [0.9, 0.95, 1] as [number, number, number] }, { x: -x + 0.9, y: 2.8, z: 0.9, r: 1.3, power: 0.6, color: [0.9, 0.95, 1] as [number, number, number] },
    pendant(k, px, pz, h, 0.95, '#b9934a', 1.0, 0.8), pendant(k, 0.6, -z + 1.15, h, 0.5, '#d8f04a', 0.8, 1.1), pendant(k, 0.9, -0.5, h, 0.4, '#232b3b', 0.7, 1.4),
    { x: 0, y: 1.8, z: z - 0.4, r: 1.4, power: 0.65, color: [0.7, 0.85, 1] as [number, number, number] },
  ];
  return {
    keeper: { x: 0.9, z: cz - 0.5, heading: Math.PI, arms: 0.5 }, till: [1.0, cz + 0.76], talk: [-0.1, cz + 0.78],
    rails: { shoes: [-x + 1.0, -0.9] },
    mirror: { x: x - 1.15, z: -0.55, r: 0.5, lens: [x - 0.1, 1.45, -0.55] }, own: [-0.3, 2.45],
    customer: { x: -x + 1.2, z: 1.5, heading: -Math.PI / 2, seated: false, spot: [0.1, 1.35] },
    light: () => bakeLight(k, { w, d, h, ambient: [0.4, 0.4, 0.43], lamps, feet }),
  };
}

// ------------------------------------------------------------------ Wrong Size Screws

const TINS = ['#c8372a', '#2b6c9e', '#e8c21a', '#35764a', '#e6dfcb', '#6a3f86', '#d2702c'];

/** a paint tin: rim, lid, wire handle, and a band the colour of what is in it */
function tin(k: ShopKit, x: number, y: number, z: number, color: string, r = 0.085): void {
  cone(k, x, z, y, r, y + r * 1.9, r, '#aab0b4', 9); cone(k, x, z, y + r * 0.35, r + 0.003, y + r * 1.4, r + 0.003, color, 9);
  disc0(k, x, y + r * 1.9, z, r * 0.9, '#8a8f94'); disc0(k, x, y + r * 1.9 + 0.002, z, r * 0.55, color);
}
/** a flat disc lying face up */
function disc0(k: ShopKit, x: number, y: number, z: number, r: number, color: string): void {
  for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2, b = ((i + 1) / 9) * Math.PI * 2; k.solid.tri([x, y, z], [x + Math.sin(a) * r, y, z + Math.cos(a) * r], [x + Math.sin(b) * r, y, z + Math.cos(b) * r], color, 1); }
}
/** hand tools hanging flat on the west wall: hammer, saw, spanner, pliers, screwdriver */
function tool(k: ShopKit, kind: number, x: number, y: number, z: number): void {
  const along = Math.PI / 2;
  if (kind === 0) { rod(k, [x, y - 0.2, z], [x, y + 0.11, z], 0.04, '#c99a5a'); rod(k, [x, y - 0.2, z], [x, y - 0.06, z], 0.047, '#c8372a'); k.box(x, y + 0.1, z, 0.06, 0.07, 0.19, '#4a4e52'); slab(k, [[0, 0], [0.06, 0.02], [0.08, -0.03], [0.04, 0.05], [0, 0.06]], x, y + 0.11, z + 0.09, along, 0.04, '#4a4e52'); }
  else if (kind === 1) { slab(k, [[-0.1, -0.3], [-0.02, -0.3], [0.09, 0.1], [-0.1, 0.1]], x, y, z, along, 0.012, '#d9dde0'); slab(k, [[-0.11, 0.09], [0.11, 0.09], [0.1, 0.23], [-0.02, 0.25], [-0.11, 0.19]], x, y, z, along, 0.03, '#c8502a'); k.box(x + 0.018, y + 0.13, z, 0.006, 0.055, 0.09, '#2a1d18'); for (let i = 0; i < 9; i++) k.solid.tri([x + 0.008, y + 0.08 - i * 0.043, z + 0.09 - i * 0.0118], [x + 0.008, y + 0.04 - i * 0.043, z + 0.079 - i * 0.0118], [x + 0.008, y + 0.05 - i * 0.043, z + 0.11 - i * 0.0118], '#9aa0a4', 1); }
  else if (kind === 2) { rod(k, [x, y - 0.17, z], [x, y + 0.13, z], 0.035, '#c9ccd0'); ring(k, x + 0.015, y + 0.17, z, 0.028, 0.062, 'e', '#c9ccd0', 9); ring(k, x + 0.015, y - 0.2, z, 0.02, 0.045, 'e', '#c9ccd0', 9); }
  else if (kind === 3) { for (const s of [-1, 1]) { rod(k, [x, y - 0.19, z + s * 0.07], [x, y + 0.02, z + s * 0.008], 0.035, '#2b6c9e'); rod(k, [x, y + 0.02, z - s * 0.008], [x, y + 0.13, z - s * 0.035], 0.026, '#4a4e52'); } k.ball(x + 0.025, y + 0.025, z, 0.018, '#d9dde0'); }
  else { rod(k, [x, y - 0.16, z], [x, y - 0.01, z], 0.055, '#e8c21a'); rod(k, [x, y - 0.01, z], [x, y + 0.17, z], 0.018, '#c9ccd0'); rod(k, [x, y - 0.11, z], [x, y - 0.07, z], 0.061, '#17120e'); }
}
function ladder(k: ShopKit, x: number, z: number, top: number, lean: number, color: string): void {
  for (const s of [-0.2, 0.2]) rod(k, [x, 0, z + s], [x + lean, top, z + s * 0.85], 0.045, color);
  for (let i = 1; i < top / 0.29; i++) { const u = (i * 0.29) / top; rod(k, [x + lean * u, i * 0.29, z - 0.19], [x + lean * u, i * 0.29, z + 0.19], 0.035, color); }
}
function broom(k: ShopKit, x: number, z: number, lx: number, lz: number, head: string): void {
  rod(k, [x, 0.3, z], [x + lx, 1.5, z + lz], 0.028, '#c99a5a');
  slab(k, [[-0.14, 0], [0.14, 0], [0.09, 0.2], [-0.09, 0.2]], x + lx, 1.45, z + lz, 0.4, 0.06, head);
  k.box(x + lx, 1.62, z + lz, 0.19, 0.04, 0.08, '#8a2f1d');
}

function screws(k: ShopKit, atlas: AtlasDef, rng: Rng): Plan {
  const w = 5, d = 9, h = 3.2, x = w / 2, z = d / 2, feet: Foot[] = [];
  roomShell(k, w, d, h, { wall: '#bdb493', dado: '#4f5a44', dadoH: 0.9, rail: '#8a2f1d' }, '#9d998a');
  skin(k, atlas, 'floor', [-x, 0.004, z], [w, 0, 0], [0, 0, -d], 1.7, 4);
  k.flat(0, 0, 0, w, d, '#5a564e');

  // WEST: pegboard full of tools over a bench of bins
  skin(k, atlas, 'peg', [-x + 0.022, 1.0, 1.3], [0, 0, -4.0], [0, 1.7, 0], 1.3);
  k.box(-x + 0.035, 2.7, -0.7, 0.04, 0.06, 4.06, '#4a3424'); k.box(-x + 0.035, 0.94, -0.7, 0.04, 0.06, 4.06, '#4a3424');
  for (let c = 0; c < 13; c++) for (let r = 0; r < 3; r++) {
    const tz = -2.55 + c * 0.3, ty = 1.3 + r * 0.52;
    k.box(-x + 0.05, ty + 0.21, tz, 0.05, 0.012, 0.012, '#c9ccd0');
    tool(k, (c + r * 2) % 5, -x + 0.075, ty, tz);
  }
  k.box(-x + 0.22, 0, -0.7, 0.44, 0.78, 4.0, '#6b5238'); k.box(-x + 0.24, 0.78, -0.7, 0.48, 0.05, 4.1, '#c99a5a');
  for (let bz = -2.5; bz < 1.2; bz += 0.4) { const c = rng.pick(TINS); k.box(-x + 0.25, 0.83, bz, 0.34, 0.03, 0.34, c); for (const s of [-0.165, 0.165]) k.box(-x + 0.25, 0.86, bz + s, 0.34, 0.07, 0.015, c); k.box(-x + 0.41, 0.86, bz, 0.015, 0.05, 0.34, c); for (let i = 0; i < 9; i++) k.ball(-x + 0.25 + rng.range(-0.12, 0.12), 0.87, bz + rng.range(-0.12, 0.12), 0.022, '#9aa0a4'); }
  solid(k, feet, -x + 0.24, -0.7, 0.48, 4.1, 0.9);

  // EAST: the little drawers, then paint to the ceiling
  for (let col = 0; col < 13; col++) for (let row = 0; row < 9; row++) {
    const dz = -2.75 + col * 0.19, dy = 0.34 + row * 0.155;
    k.box(x - 0.12, dy, dz, 0.24, 0.14, 0.175, col % 4 === (row % 3) ? '#8a6a48' : '#a9845a');
    k.box(x - 0.245, dy + 0.075, dz, 0.01, 0.035, 0.09, '#f1ead6'); k.box(x - 0.255, dy + 0.035, dz, 0.03, 0.022, 0.035, '#c9ccd0');
  }
  k.box(x - 0.13, 0, -1.61, 0.27, 0.34, 2.5, '#5a3f28'); k.box(x - 0.13, 1.74, -1.61, 0.3, 0.035, 2.52, '#5a3f28');
  for (let s = 0; s < 4; s++) {
    const sy = 1.775 + s * 0.27;
    if (s) k.box(x - 0.13, sy - 0.03, -1.61, 0.26, 0.025, 2.5, '#6b4a30');
    if (s === 3) break;
    for (let tz = -2.73; tz < -0.45; tz += 0.205) tin(k, x - 0.14, sy, tz, TINS[(s * 3 + Math.floor((tz + 3) * 2.4)) % TINS.length]);
  }
  solid(k, feet, x - 0.14, -1.61, 0.28, 2.55, 2.6);
  // big buckets stacked on the floor, the boots' shelf further along
  for (const [tx, tz, n] of [[x - 0.2, -0.08, 3], [x - 0.2, 0.3, 2], [x - 0.55, 0.12, 1]] as const) for (let i = 0; i < n; i++) tin(k, tx, i * 0.32, tz, rng.pick(TINS), 0.165);
  solid(k, feet, x - 0.3, 0.12, 0.6, 0.76, 1.0);
  for (const [sy, c] of [[0.12, '#7a4a2a'], [0.55, '#9a7747'], [0.98, '#2a1d18']] as const) {
    k.box(x - 0.2, sy - 0.03, 1.25, 0.4, 0.03, 1.2, '#6b4a30');
    for (let bz = 0.8; bz < 1.8; bz += 0.28) { shoe(k, x - 0.22, sy, bz, Math.PI / 2, c, '#d9b23a'); slab(k, [[-0.135, 0.1], [-0.02, 0.1], [-0.02, 0.23], [-0.135, 0.24]], x - 0.22, sy, bz, Math.PI / 2, 0.096, c); }
  }
  for (const sz of [0.63, 1.87]) k.box(x - 0.2, 0, sz, 0.4, 1.4, 0.04, '#3c3d40');
  solid(k, feet, x - 0.2, 1.25, 0.42, 1.28, 1.4);

  // MIDDLE: a gondola of boxed things with the vests on one end
  rail(k, rng, -0.1, -0.9, -0.1, 0.5, 1.55, ['#b8a020', '#d2702c'], ['jacket'], 0.12);
  for (const sz of [-0.96, 0.56]) { rod(k, [-0.1, 0, sz], [-0.1, 1.57, sz], 0.045, '#8a8f94'); k.box(-0.1, 0, sz, 0.34, 0.035, 0.08, '#3c3d40'); }
  k.box(-0.1, 0, -0.2, 0.56, 0.12, 1.4, '#3c3d40');
  for (let i = 0; i < 6; i++) for (const s of [-0.14, 0.14]) { if (rng.chance(0.5)) tin(k, -0.1 + s, 0.12, -0.78 + i * 0.23, rng.pick(TINS), 0.075); else carton(k, -0.1 + s, -0.78 + i * 0.23, 0.2, 0.26, 0.19, false); }
  solid(k, feet, -0.1, -0.2, 0.6, 1.55, 1.6);

  // BACK: counter, the key machine, the board of blanks
  const cz = -z + 1.15;
  k.box(0.35, 0, cz, 2.0, 0.98, 0.5, '#8a2f1d'); k.box(0.35, 0.98, cz, 2.1, 0.05, 0.6, '#c99a5a'); k.label('counter', 0.35, 0.56, cz + 0.254, 1.5, 0.25, 's');
  // the machine: a base, two vices, a wheel and a lever
  k.box(0.95, 1.03, cz, 0.56, 0.09, 0.3, '#2f5750'); k.box(0.78, 1.12, cz, 0.08, 0.08, 0.14, '#4a4e52'); k.box(1.1, 1.12, cz, 0.08, 0.08, 0.14, '#4a4e52');
  k.box(0.95, 1.12, cz - 0.11, 0.42, 0.22, 0.07, '#2f5750'); disc(k, 0.95, 1.25, cz - 0.07, 0.085, 's', '#d9dde0', 12); ring(k, 0.95, 1.25, cz - 0.068, 0.085, 0.1, 's', '#9aa0a4', 12); disc(k, 0.95, 1.25, cz - 0.065, 0.018, 's', '#17120e', 8);
  rod(k, [1.2, 1.15, cz], [1.32, 1.3, cz + 0.12], 0.025, '#c9ccd0'); k.ball(1.32, 1.31, cz + 0.12, 0.03, '#c8372a'); rod(k, [0.79, 1.2, cz], [0.79, 1.2, cz + 0.13], 0.014, '#d9a72a');
  // the basket of flashlights
  cone(k, -0.45, cz, 1.03, 0.11, 1.15, 0.14, '#8a6a48', 10);
  for (let i = 0; i < 5; i++) { const lx = -0.51 + i * 0.03, lz = cz + rng.range(-0.05, 0.05); rod(k, [lx, 1.08, lz], [lx + (i - 2) * 0.035, 1.3, lz], 0.038, i % 2 ? '#17120e' : '#c8372a'); rod(k, [lx + (i - 2) * 0.035, 1.3, lz], [lx + (i - 2) * 0.042, 1.34, lz], 0.055, '#c9ccd0'); }
  solid(k, feet, 0.35, cz, 2.1, 0.6, 1.05);
  k.box(1.0, 1.45, -z + 0.04, 1.3, 0.85, 0.04, '#2a211a');
  for (let i = 0; i < 9; i++) for (let j = 0; j < 4; j++) { const kx = 0.45 + i * 0.138, ky = 2.2 - j * 0.2, c = rng.pick(['#d9a72a', '#c9ccd0', '#c9ccd0', '#c8372a']); ring(k, kx, ky, -z + 0.066, 0.013, 0.035, 's', c, 7); k.box(kx, ky - 0.11, -z + 0.064, 0.016, 0.09, 0.006, c); k.box(kx + 0.014, ky - 0.1, -z + 0.064, 0.012, 0.02, 0.006, c); }
  k.label('keys', 1.0, 2.43, -z + 0.06, 1.2, 0.2, 's');
  for (let s = 0; s < 4; s++) { k.box(-1.25, 0.35 + s * 0.45, -z + 0.16, 1.9, 0.03, 0.3, '#6b4a30'); for (let tz = -2.08; tz < -0.4; tz += 0.22) { if (rng.chance(0.55)) tin(k, tz, 0.38 + s * 0.45, -z + 0.16, rng.pick(TINS)); else k.box(tz, 0.38 + s * 0.45, -z + 0.16, 0.19, rng.range(0.12, 0.3), 0.22, rng.pick(['#9a7747', '#c9b58a', '#54503f'])); } }
  for (const sx of [-2.22, -0.3]) k.box(sx, 0, -z + 0.16, 0.04, 2.15, 0.3, '#3c3d40');
  k.col.solid(-1.25, -z + 0.16, 1.95, 0.32);
  k.label('name', 0, h - 0.27, -z + 0.05, 2.9, 0.42, 's'); k.label('wall', -1.25, h - 0.66, -z + 0.05, 1.5, 0.25, 's');
  // the cat, asleep on the key counter's end
  cat(k, -0.05, 1.03, cz, 0.35, '#c57a2c');

  // FRONT: hard hats on their stand, ladders against the wall, brooms in a barrel
  const hz = 2.35;
  rod(k, [-x + 0.3, 0, hz], [-x + 0.3, 1.75, hz], 0.05, '#3c3d40'); k.box(-x + 0.3, 0, hz, 0.4, 0.03, 0.4, '#3c3d40');
  for (const [dy, dz] of [[1.75, 0], [1.3, -0.22], [1.3, 0.22], [0.85, 0]] as const) { k.box(-x + 0.34, dy - 0.02, hz + dz, 0.24, 0.02, 0.24, '#6b5238'); cone(k, -x + 0.34, hz + dz, dy, 0.14, dy + 0.02, 0.14, '#e8c21a', 10); cone(k, -x + 0.34, hz + dz, dy + 0.02, 0.11, dy + 0.11, 0.085, '#e8c21a', 10); cone(k, -x + 0.34, hz + dz, dy + 0.11, 0.085, dy + 0.14, 0.02, '#e8c21a', 10); k.box(-x + 0.34, dy + 0.02, hz + dz, 0.03, 0.125, 0.18, '#d9ae12'); }
  solid(k, feet, -x + 0.3, hz, 0.45, 0.66, 1.9);
  ladder(k, -x + 0.55, 3.15, 2.65, -0.45, '#c9ccd0'); ladder(k, -x + 0.7, 3.7, 2.2, -0.45, '#c99a5a');
  solid(k, feet, -x + 0.35, 3.42, 0.7, 0.95, 2.4);
  cone(k, x - 0.4, 2.55, 0, 0.19, 0.55, 0.22, '#54503f', 12);
  for (const [lx, lz, c] of [[0.2, -0.12, '#c9a227'], [0.08, 0.2, '#7a2f28'], [-0.16, -0.05, '#3d4f6b'], [0.14, 0.05, '#35764a'], [-0.05, -0.18, '#c9a227']] as const) broom(k, x - 0.4, 2.55, lx, lz, c);
  k.col.solid(x - 0.4, 2.55, 0.5, 0.5); feet.push({ x: x - 0.4, z: 2.55, w: 0.45, d: 0.45 });
  k.label('sale', x - 0.035, 2.0, 2.2, 0.8, 0.3, 'w');

  mirrorOn(k, x, 1.15, 3.35, 0.7, 1.8, '#4f5a44');
  scuffs(k, rng, w, d, 34); tape(k, 0, z - 0.6, 1.2, 0, '#2a211a'); tape(k, 0.8, -2.2, 0.5, 0.3);
  for (const sz of [-2.0, 0.5, 2.8]) tube(k, 0.45, h, sz, 1.3);
  const lamps = [
    { x: 0.45, y: h - 0.25, z: -2.0, r: 1.5, power: 0.75, color: [0.92, 0.97, 1] as [number, number, number] }, { x: 0.45, y: h - 0.25, z: 0.5, r: 1.5, power: 0.75, color: [0.92, 0.97, 1] as [number, number, number] },
    { x: 0.45, y: h - 0.25, z: 2.8, r: 1.3, power: 0.5, color: [0.92, 0.97, 1] as [number, number, number] },
    pendant(k, 0.9, -z + 1.3, h, 0.55, '#2f5750', 0.9, 0.9),
    { x: 0, y: 1.8, z: z - 0.4, r: 1.4, power: 0.6, color: [0.7, 0.85, 1] as [number, number, number] },
  ];
  return {
    keeper: { x: 0.25, z: cz - 0.55, heading: Math.PI, arms: 0.7 }, till: [1.0, cz + 0.76], talk: [-0.2, cz + 0.78],
    rails: { hat: [-x + 1.1, 2.3], top: [-1.05, 0.05], bottom: [0.9, -0.9], shoes: [x - 1.0, 1.25] },
    mirror: { x: x - 1.05, z: 3.35, r: 0.5, lens: [x - 0.1, 1.45, 3.35] }, own: [-0.55, 3.0],
    things: { flashlight: [-1.25, cz + 0.75] },
    light: () => bakeLight(k, { w, d, h, ambient: [0.45, 0.43, 0.39], lamps, feet }),
  };
}

// ------------------------------------------------------------------ Two Percent Battery

const CASES = ['#c8372a', '#2b6c9e', '#e8c21a', '#35764a', '#e6dfcb', '#6a3f86', '#d2702c', '#1f8f8a', '#d96a9a', '#17120e'];

/** a phone lying face up (or in a case on a peg) */
function phoneOn(k: ShopKit, x: number, y: number, z: number, screen: string, lit: boolean): void {
  k.box(x, y, z, 0.085, 0.014, 0.165, '#111316'); k.box(x, y + 0.014, z, 0.072, 0.003, 0.14, screen, lit);
}
/** a cable that has given up: a run of short bits that wander from a to b */
function cable(k: ShopKit, rng: Rng, a: [number, number, number], b: [number, number, number], color: string, loose = 0.09, n = 9): void {
  let p = a;
  for (let i = 1; i <= n; i++) {
    const u = i / n, j = i === n ? 0 : loose;
    const q: [number, number, number] = [a[0] + (b[0] - a[0]) * u + rng.range(-j, j), Math.max(0.012, a[1] + (b[1] - a[1]) * u + rng.range(-j, j)), a[2] + (b[2] - a[2]) * u + rng.range(-j, j)];
    rod(k, p, q, 0.012, color); p = q;
  }
}

function battery(k: ShopKit, atlas: AtlasDef, rng: Rng): Plan {
  const w = 4.8, d = 7.5, h = 3.0, x = w / 2, z = d / 2, feet: Foot[] = [];
  roomShell(k, w, d, h, { wall: '#c3ccd2', dado: '#27323c', dadoH: 0.9, rail: '#4ad8ff' }, '#9aa2a6');
  skin(k, atlas, 'floor', [-x, 0.004, z], [w, 0, 0], [0, 0, -d], 1.5, 4);
  k.flat(0, 0, 0, w, d, '#6f767c');

  // WEST: cases on pegs, floor to ceiling, every one with its camera holes
  k.box(-x + 0.035, 0.92, -0.45, 0.04, 1.75, 4.1, '#2c3742');
  for (let col = 0; col < 27; col++) for (let row = 0; row < 8; row++) {
    const cz2 = -2.4 + col * 0.15, cy = 0.98 + row * 0.21;
    k.box(-x + 0.085, cy + 0.175, cz2, 0.05, 0.008, 0.008, '#c9ccd0');
    if (rng.chance(0.08)) continue;
    const c = CASES[(col / 3 | 0) * 3 % CASES.length === 0 ? rng.int(0, CASES.length - 1) : ((col / 3 | 0) + row * 3) % CASES.length];
    k.box(-x + 0.1, cy, cz2, 0.022, 0.172, 0.096, c);
    k.box(-x + 0.114, cy + 0.11, cz2 + 0.018, 0.006, 0.045, 0.042, '#111316');
  }
  k.box(-x + 0.2, 0, -0.45, 0.4, 0.88, 4.1, '#d9dde0'); k.box(-x + 0.21, 0.88, -0.45, 0.42, 0.03, 4.15, '#27323c');
  for (let bz = -2.25; bz < 1.5; bz += 0.55) { k.box(-x + 0.405, 0.14, bz, 0.012, 0.6, 0.5, '#c3ccd2'); k.box(-x + 0.42, 0.5, bz + 0.18, 0.02, 0.1, 0.025, '#4a4e52'); }
  solid(k, feet, -x + 0.22, -0.45, 0.44, 4.15, 2.6);
  k.label('cases', -x + 0.065, 2.8, -0.45, 1.6, 0.24, 'e');

  // BACK: the glass counter with its phones lit inside
  const cz = -z + 1.3, L = -0.55, R = 1.55;
  const mid = (L + R) / 2, len = R - L;
  k.box(mid, 0, cz, len, 0.5, 0.52, '#27323c'); k.label('counter', mid, 0.27, cz + 0.264, 1.45, 0.24, 's');
  k.box(mid, 0.5, cz, len - 0.02, 0.02, 0.5, '#e8f6fb', true); k.box(mid, 0.73, cz - 0.03, len - 0.04, 0.012, 0.42, '#e8f6fb', true);
  for (let px = L + 0.14; px < R - 0.08; px += 0.17) { phoneOn(k, px, 0.52, cz + 0.08, rng.pick(['#1b2b3c', '#3a1b30', '#10141a', '#20443c']), false); phoneOn(k, px, 0.742, cz + 0.05, rng.pick(['#4ad8ff', '#d96a9a', '#e8c21a', '#10141a']), rng.chance(0.6)); k.box(px, 0.76, cz + 0.165, 0.07, 0.035, 0.008, '#f4f2ea'); }
  for (const px of [L + 0.015, mid, R - 0.015]) k.box(px, 0.5, cz + 0.245, 0.03, 0.47, 0.03, '#c9ccd0');
  k.box(mid, 0.96, cz + 0.245, len, 0.03, 0.035, '#c9ccd0'); k.box(mid, 0.96, cz - 0.245, len, 0.03, 0.035, '#c9ccd0');
  k.glass.quad([L, 0.52, cz + 0.262], [R, 0.52, cz + 0.262], [R, 0.975, cz + 0.262], [L, 0.975, cz + 0.262], '#bfe0ea', 2);
  k.glass.quad([L, 0.98, cz + 0.26], [R, 0.98, cz + 0.26], [R, 0.98, cz - 0.26], [L, 0.98, cz - 0.26], '#e6f6ff', 2);
  solid(k, feet, mid, cz, len + 0.04, 0.54, 1.05);

  // the repair bench: mat, jointed lamp, microscope, a phone opened up
  const bx = -1.45;
  k.box(bx, 0.82, cz, 1.0, 0.05, 0.6, '#c99a5a'); for (const sx of [-0.46, 0.46]) for (const sz of [-0.26, 0.26]) k.box(bx + sx, 0, cz + sz, 0.05, 0.82, 0.05, '#3c3d40');
  k.box(bx, 0.87, cz + 0.05, 0.62, 0.008, 0.38, '#2d6a5a');
  // microscope
  const mx = bx + 0.2;
  k.box(mx, 0.878, cz - 0.02, 0.17, 0.035, 0.22, '#e6e4dd'); rod(k, [mx, 0.91, cz - 0.11], [mx, 1.2, cz - 0.09], 0.04, '#4a4e52'); k.box(mx, 1.16, cz - 0.05, 0.08, 0.07, 0.11, '#4a4e52');
  rod(k, [mx, 1.08, cz + 0.01], [mx, 1.24, cz + 0.01], 0.07, '#e6e4dd'); rod(k, [mx, 1.04, cz + 0.01], [mx, 1.08, cz + 0.01], 0.038, '#111316');
  for (const s of [-0.026, 0.026]) rod(k, [mx + s, 1.23, cz + 0.01], [mx + s, 1.33, cz + 0.07], 0.033, '#111316');
  // the lamp on its two arms
  const lx = bx - 0.34;
  cone(k, lx, cz - 0.14, 0.87, 0.08, 0.9, 0.07, '#111316', 10); rod(k, [lx, 0.9, cz - 0.14], [lx - 0.1, 1.28, cz - 0.16], 0.025, '#e8c21a'); rod(k, [lx - 0.1, 1.28, cz - 0.16], [lx + 0.2, 1.46, cz], 0.025, '#e8c21a');
  cone(k, lx + 0.23, cz + 0.02, 1.33, 0.11, 1.47, 0.04, '#e8c21a', 12, 1, true); k.ball(lx + 0.23, 1.36, cz + 0.02, 0.035, '#fff8d8');
  phoneOn(k, bx - 0.14, 0.88, cz + 0.09, '#2a3a2a', false); k.box(bx - 0.14, 0.897, cz + 0.11, 0.05, 0.004, 0.06, '#d9a72a');
  phoneOn(k, bx - 0.28, 0.88, cz + 0.13, '#10141a', false);
  for (let i = 0; i < 4; i++) rod(k, [bx + 0.0 + i * 0.035, 0.885, cz + 0.2], [bx + 0.03 + i * 0.035, 0.885, cz + 0.08], 0.014, ['#c8372a', '#2b6c9e', '#e8c21a', '#111316'][i]);
  solid(k, feet, bx, cz, 1.02, 0.62, 1.2);
  // cables: off the bench, down to a heap
  for (let i = 0; i < 5; i++) cable(k, rng, [bx - 0.45 + i * 0.2, 0.87, cz - 0.24], [bx - 0.3 + rng.range(-0.3, 0.6), 0.02, cz + 0.2 + rng.range(0, 0.22)], ['#111316', '#e6dfcb', '#111316', '#c8372a', '#2b6c9e'][i]);
  for (let i = 0; i < 6; i++) cable(k, rng, [bx - 0.2 + rng.range(-0.2, 0.2), 0.02, cz + 0.45], [bx - 0.2 + rng.range(-0.3, 0.4), 0.03, cz + 0.42 + rng.range(-0.08, 0.12)], rng.pick(['#111316', '#e6dfcb', '#4a4e52']), 0.11, 7);
  // parts drawers and boxes on the back wall
  for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) { const dx = -2.1 + i * 0.23, dy = 1.45 + j * 0.15; k.box(dx, dy, -z + 0.11, 0.21, 0.13, 0.2, '#8fa4b0'); k.box(dx, dy + 0.05, -z + 0.215, 0.1, 0.035, 0.008, '#f4f2ea'); }
  for (let s = 0; s < 3; s++) { k.box(0.7, 1.35 + s * 0.3, -z + 0.14, 2.1, 0.025, 0.26, '#e6e4dd'); for (let px = -0.25; px < 1.7; px += 0.14) { const c = rng.pick(CASES); k.box(px, 1.375 + s * 0.3, -z + 0.14, 0.11, rng.range(0.14, 0.24), 0.12, '#f4f2ea'); k.box(px, 1.4 + s * 0.3, -z + 0.203, 0.08, 0.09, 0.006, c); } }
  k.label('name', 0, h - 0.25, -z + 0.05, 2.8, 0.41, 's'); k.label('wall', 0.55, h - 0.66, -z + 0.05, 1.9, 0.3, 's');

  // EAST: the sad charging station, one phone at two percent
  const sx = x - 0.2, sz = -0.4;
  k.box(sx, 0.9, sz, 0.4, 0.035, 1.0, '#e6e4dd'); for (const s of [-0.42, 0.42]) rod(k, [x, 0.55, sz + s], [sx - 0.1, 0.9, sz + s], 0.03, '#3c3d40');
  k.box(x - 0.04, 0.935, sz, 0.06, 0.08, 0.7, '#d9dde0'); for (let i = 0; i < 6; i++) k.box(x - 0.075, 0.96, sz - 0.28 + i * 0.11, 0.008, 0.025, 0.035, '#111316');
  k.box(sx - 0.02, 0.935, sz + 0.05, 0.02, 0.17, 0.095, '#111316'); k.box(sx - 0.033, 0.95, sz + 0.05, 0.004, 0.14, 0.078, '#2a0d0d', true); k.box(sx - 0.036, 1.0, sz + 0.075, 0.003, 0.035, 0.012, '#ff3a2a', true);
  for (let i = 0; i < 5; i++) cable(k, rng, [x - 0.07, 0.97, sz - 0.28 + i * 0.13], [sx - 0.26 - rng.range(0, 0.06), rng.range(0.25, 0.75), sz - 0.4 + i * 0.2], i % 2 ? '#111316' : '#e6dfcb', 0.05, 7);
  k.label('charge', x - 0.035, 1.45, sz, 0.85, 0.42, 'w'); k.label('two', x - 0.035, 1.93, sz, 0.34, 0.34, 'w');
  solid(k, feet, x - 0.24, sz, 0.48, 1.05, 1.1);
  // a stool nobody enjoys beside it
  cone(k, x - 0.35, 0.6, 0, 0.16, 0.02, 0.15, '#3c3d40', 9); rod(k, [x - 0.35, 0.02, 0.6], [x - 0.35, 0.5, 0.6], 0.04, '#3c3d40'); cone(k, x - 0.35, 0.6, 0.5, 0.18, 0.56, 0.17, '#27323c', 10); disc0(k, x - 0.35, 0.56, 0.6, 0.17, '#27323c');
  k.col.solid(x - 0.35, 0.6, 0.36, 0.36); feet.push({ x: x - 0.35, z: 0.6, w: 0.3, d: 0.3 });
  // the spinner of earbuds and the bin of chargers
  const px = x - 0.45, pz = 1.85;
  cone(k, px, pz, 0, 0.2, 0.03, 0.19, '#3c3d40', 10); rod(k, [px, 0.03, pz], [px, 1.7, pz], 0.035, '#c9ccd0');
  for (let t = 0; t < 4; t++) for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2 + t * 0.5, ex = px + Math.sin(a) * 0.14, ez = pz + Math.cos(a) * 0.14, ey = 0.75 + t * 0.24; rod(k, [px, ey + 0.13, pz], [ex, ey + 0.13, ez], 0.008, '#8a8f94'); k.box(ex, ey, ez, 0.075, 0.13, 0.035, '#f4f2ea'); k.ball(ex + Math.sin(a) * 0.022, ey + 0.065, ez + Math.cos(a) * 0.022, 0.022, CASES[(i + t) % CASES.length]); }
  k.col.solid(px, pz, 0.36, 0.36); feet.push({ x: px, z: pz, w: 0.34, d: 0.34 });
  k.box(-x + 0.28, 0, 2.35, 0.46, 0.55, 0.6, '#2b6c9e'); k.box(-x + 0.28, 0.55, 2.35, 0.4, 0.008, 0.54, '#111316');
  for (let i = 0; i < 7; i++) cable(k, rng, [-x + 0.2 + rng.range(-0.05, 0.2), 0.57, 2.2 + rng.range(0, 0.3)], [-x + 0.28 + rng.range(-0.15, 0.15), 0.6, 2.35 + rng.range(-0.2, 0.2)], rng.pick(['#111316', '#e6dfcb', '#c8372a']), 0.07, 6);
  k.label('bin', -x + 0.52, 0.32, 2.35, 0.55, 0.2, 'e');
  solid(k, feet, -x + 0.28, 2.35, 0.46, 0.6, 0.65);
  k.label('crack', x - 0.035, 1.7, 2.7, 0.55, 0.75, 'w');

  scuffs(k, rng, w, d, 18); tape(k, 0, z - 0.6, 1.2, 0, '#2a211a'); tape(k, -0.6, 0.9, 0.5, 1.1, '#8a8f94');
  for (const tz of [-1.4, 1.2]) tube(k, 0, h, tz, 1.5);
  const lamps = [
    { x: 0, y: h - 0.2, z: -1.4, r: 1.5, power: 0.8, color: [0.85, 0.95, 1] as [number, number, number] }, { x: 0, y: h - 0.2, z: 1.2, r: 1.5, power: 0.75, color: [0.85, 0.95, 1] as [number, number, number] },
    { x: bx, y: 1.45, z: cz + 0.15, r: 0.6, power: 1.3 }, { x: 0.5, y: 1.3, z: cz + 0.5, r: 0.5, power: 0.45, color: [0.6, 0.9, 1] as [number, number, number] },
    { x: 0, y: 1.8, z: z - 0.4, r: 1.4, power: 0.6, color: [0.7, 0.85, 1] as [number, number, number] },
  ];
  return {
    keeper: { x: 0.6, z: cz - 0.55, heading: Math.PI, arms: 0.8 }, till: [1.2, cz + 0.75], talk: [0.0, cz + 0.75], rails: {},
    things: { 'phone-charger': [-x + 1.1, 2.35], 'phone-case': [-x + 1.1, -0.45], 'phone-earbuds': [x - 1.15, 1.85] },
    customer: { x: 1.25, z: -0.45, heading: Math.PI / 2, seated: false, spot: [0.5, -0.45] },
    light: () => bakeLight(k, { w, d, h, ambient: [0.45, 0.47, 0.5], lamps, feet }),
  };
}

// ------------------------------------------------------------------

/** a soft cracked phone screen, as an advertisement */
const cracked = art(176, 240, 23, (g, w, h, r) => {
  g.fillStyle = '#27323c'; g.fillRect(0, 0, w, h);
  g.fillStyle = '#10141a'; g.fillRect(40, 16, 96, 170); g.fillStyle = '#3d6a80'; g.fillRect(46, 30, 84, 140);
  g.strokeStyle = '#e8f6fb'; g.lineWidth = 1.5;
  for (let i = 0; i < 11; i++) { const a = (i / 11) * 6.3; g.beginPath(); g.moveTo(72, 74); g.lineTo(72 + Math.cos(a) * (20 + r() * 50), 74 + Math.sin(a) * (20 + r() * 60)); g.stroke(); }
  g.fillStyle = '#4ad8ff'; g.font = '26px "Anton", Impact, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('WE SEEN WORSE', w / 2, 214, w - 10);
});

export const MORE: Record<string, Layout> = {
  hype: { w: 6, d: 9, h: 3.3, build: hype, panels: {
    floor: concrete('#8b8984', 4, 31), slab: concrete('#b4b2ab', 1, 37), card: sign(192, 64, 'HOODIE, 2026|DO NOT TOUCH', '#f4f2ea', '#111113'), queue: sign(192, 72, 'LINE STARTS|HERE', '#111113', '#ff5a1f'), nophoto: sign(288, 96, 'PHOTOS $5', '#111113', '#f4f2ea'),
    mirror: reflection('#c4c2bc', '#8e8c87', '#77756f', [[0.08, 0.32, 0.34, 0.56, '#4a5a48'], [0.6, 0.34, 0.92, 0.55, '#3a4a63'], [0.1, 0.15, 0.55, 0.2, '#ff5a1f'], [0.36, 0.52, 0.66, 0.72, '#e6e4dd']]),
  } },
  crease: { w: 5.2, d: 8, h: 3.1, build: crease, panels: {
    floor: art(320, 320, 41, (g, w, h, r) => {
      for (let i = 0; i < 8; i++) { g.fillStyle = ['#b98a55', '#c39760', '#ac7f4c'][Math.floor(r() * 3)]; g.fillRect(i * 40, 0, 40, h); g.fillStyle = 'rgba(40,20,5,0.4)'; g.fillRect(i * 40, 0, 1.5, h); g.fillRect(i * 40, r() * h, 40, 1.5); }
      speckle(g, w, h, r, 900, 2, ['rgba(60,35,10,0.2)', 'rgba(255,235,200,0.16)']);
    }),
    shrine: sign(384, 136, 'IT HAS NEVER|BENT', '#232b3b', '#d8f04a'), never: sign(512, 104, 'NEVER WORN. NEVER WILL BE.', '#f1ead6', '#23242a'),
    mirror: reflection('#39414f', '#232b3b', '#a8814f', [[0.04, 0.16, 0.66, 0.68, '#8d99a8'], [0.1, 0.2, 0.22, 0.25, '#8a3228'], [0.34, 0.27, 0.48, 0.31, '#2a4a7a'], [0.14, 0.37, 0.28, 0.42, '#1c1c20'], [0.44, 0.45, 0.58, 0.5, '#d2702c'], [0.18, 0.55, 0.3, 0.59, '#2d5a3a'], [0.62, 0.55, 0.96, 0.82, '#c97b3a'], [0.72, 0.1, 0.9, 0.16, '#d8f04a']]),
  } },
  screws: { w: 5, d: 9, h: 3.2, build: screws, panels: {
    floor: concrete('#837f75', 0, 43), peg: pegboard, keys: sign(384, 64, 'KEY BLANKS. GUESS.', '#ffe27a', '#2a1a10'), sale: sign(256, 96, 'NO RETURNS|ON ROPE', '#8a2f1d', '#ffe27a'),
    mirror: reflection('#bdb493', '#4f5a44', '#77736a', [[0.02, 0.24, 0.98, 0.6, '#a8804e'], [0.1, 0.3, 0.2, 0.42, '#4a4e52'], [0.34, 0.34, 0.42, 0.5, '#c8502a'], [0.6, 0.29, 0.68, 0.44, '#4a4e52'], [0.02, 0.62, 0.98, 0.76, '#6b5238']]),
  } },
  battery: { w: 4.8, d: 7.5, h: 3.0, build: battery, panels: {
    floor: concrete('#98a0a5', 0, 47), cases: sign(448, 64, 'CASES. ALL SIZES BUT YOURS.', '#10141a', '#4ad8ff'), charge: sign(288, 144, 'FREE CHARGING|(SLOW)', '#f4f2ea', '#27323c'), two: sign(96, 96, '2%', '#10141a', '#ff3a2a'), bin: sign(224, 80, 'CHARGERS $14', '#ffe27a', '#14161a'), crack: cracked,
  } },
};
