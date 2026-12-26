/**
 * SHOPLOOK: the shops that have their own layout. Each builds its room from the floor up and says where people stand; `retail.ts`
 * keeps the rules (try, pay, leave). Local frame: door in the south wall (+z), metres.
 */
import { Rng } from '@/core/Rng';
import type { StyleSlot } from '@/core/PlayerStyle';
import type { AtlasDef, Panel } from './atlas';
import type { ShopKit } from './kit';
import { disc, ring } from './extra';
import { boards, carpet, checker, haircuts, paper, picture, plaster, reflection } from './retailPaint';
import { MORE } from './retailRooms2';
import {
  type Foot, bakeLight, carton, cat, cone, fan, hanger, hat, pendant, radio, rail, rod, roomShell, scuffs, shoe, skin, slab, solid, stack, tape, tube,
} from './retailParts';

export interface Plan {
  keeper: { x: number; z: number; heading: number; arms: number };
  /** where the player stands to pay and to talk */
  till: [number, number]; talk: [number, number];
  /** where the player stands for each rail */
  rails: Partial<Record<StyleSlot, [number, number]>>;
  mirror?: { x: number; z: number; r: number; lens: [number, number, number] };
  /** where the player stands for each small thing sold off a shelf, by its id */
  things?: Record<string, [number, number]>;
  /** the change-back box */
  own?: [number, number];
  customer?: { x: number; z: number; heading: number; seated: boolean; spot: [number, number] };
  /** called after everything is in the kit */
  light(): void;
}
export interface Layout { panels: Record<string, Panel>; build(k: ShopKit, atlas: AtlasDef, rng: Rng): Plan; w: number; d: number; h: number }

// ------------------------------------------------------------------ Dead Man's Cardigan

const TOPS = ['#5b6b47', '#7a2f28', '#b88a3c', '#3d4f6b', '#8a7a64', '#d8cbaa', '#4a3a4f', '#2f5750', '#a4573a', '#57504a'];
const SUITS = ['#2c2a30', '#3f3a34', '#57422f', '#24344a', '#6d6a63', '#4c2630', '#c9b58a'];
const PANTS = ['#3a4a63', '#54503f', '#6b5238', '#2c2c30', '#8c8068', '#47546b', '#5a2f2a'];
const KNITS = ['#b9a27a', '#8a3b32', '#41604f', '#40567a', '#d5c8a8', '#6a4666', '#a8662f', '#3f3d44'];

function cardigan(k: ShopKit, atlas: AtlasDef, rng: Rng): Plan {
  const w = 4.6, d = 10, h = 2.85, x = w / 2, z = d / 2, feet: Foot[] = [];
  roomShell(k, w, d, h, { wall: '#c7b48f', dado: '#5a3f28', dadoH: 0.9, rail: '#8a6a48' }, '#a8977a');
  skin(k, atlas, 'floor', [-x, 0.004, z], [w, 0, 0], [0, 0, -d], 1.55, 4);
  k.flat(0, 0, 0, w, d, '#3a2418');
  // paper above the dado on the back wall and the front half of the east wall
  skin(k, atlas, 'paper', [-x, 0.95, -z + 0.02], [w, 0, 0], [0, h - 0.95, 0], 1.0);
  skin(k, atlas, 'paper', [x - 0.02, 0.95, 1.9], [0, 0, 2.9], [0, h - 0.95, 0], 1.0);
  skin(k, atlas, 'boards', [-x, 0.02, -z + 0.035], [w, 0, 0], [0, 0.9, 0], 0.9);
  // the ceiling's old beams
  for (let bz = -z + 3.7; bz < z - 0.5; bz += 2.1) k.box(0, h - 0.11, bz, w, 0.11, 0.16, '#4a3424');

  // WEST: a wall of jackets and shirts, two shelves above it up to the ceiling
  const wx = -x + 0.29;
  rail(k, rng, wx, -2.7, wx, -0.3, 1.74, TOPS, ['jacket', 'jacket', 'shirt'], 0.082);
  rail(k, rng, wx, -0.18, wx, 2.2, 1.74, TOPS, ['shirt', 'jacket', 'shirt', 'coat'], 0.082);
  for (const sz of [-2.76, -0.24, 2.26]) { k.box(-x + 0.3, 0, sz, 0.56, 1.8, 0.05, '#4a3424'); }
  solid(k, feet, -x + 0.28, -0.25, 0.56, 5.1, 1.8);
  for (const [sy, deep] of [[1.86, 0.42], [2.3, 0.34]]) {
    k.box(-x + deep / 2, sy, -0.25, deep, 0.035, 5.1, '#6b4a30');
    for (let sz = -2.55; sz < 2.1; sz += rng.range(0.36, 0.52)) {
      const what = rng.int(0, 3), cx = -x + deep / 2;
      if (what === 0) stack(k, rng, cx, sy + 0.035, sz, deep - 0.08, 0.3, rng.int(3, sy < 2 ? 6 : 4), KNITS);
      else if (what === 1) { k.box(cx, sy + 0.035, sz, deep - 0.06, 0.24, 0.34, rng.pick(['#8a6a48', '#54503f', '#7a2f28'])); k.box(cx + deep / 2 - 0.02, sy + 0.14, sz, 0.02, 0.05, 0.14, '#d9cfb4'); }
      else if (what === 2) { cone(k, cx, sz, sy + 0.035, 0.16, sy + 0.25, 0.16, rng.pick(['#3f4a5a', '#b9a27a', '#6a3b3b']), 9); cone(k, cx, sz, sy + 0.2, 0.17, sy + 0.26, 0.17, '#e6dfcb', 9); disc(k, cx + 0.172, sy + 0.14, sz, 0.05, 'e', '#e6dfcb', 8); }
      else { hat(k, cx, sy + 0.035, sz, rng.pick(['#57422f', '#2c2a30', '#8a7a64']), '#1d1a17', rng.range(0.09, 0.14)); }
    }
  }

  // MIDDLE: the long rail of suits and coats over a plinth of boots
  rail(k, rng, 0, -1.95, 0, 0.95, 1.52, SUITS, ['coat', 'jacket', 'coat', 'dress'], 0.08);
  for (const sz of [-2.02, 1.02]) { k.box(0, 0, sz, 0.34, 0.04, 0.09, '#3c3d40'); rod(k, [0, 0.04, sz], [0, 1.55, sz], 0.045, '#8a8f94'); }
  k.box(0, 0, -0.5, 0.5, 0.14, 2.9, '#5a3f28');
  for (let sz = -1.75; sz < 0.8; sz += 0.34) { const c = rng.pick(['#3a2418', '#1d1a17', '#6b4128', '#54503f']); for (const sx of [-0.13, 0.13]) { shoe(k, sx, 0.14, sz + rng.range(-0.04, 0.04), rng.range(-0.25, 0.25) + (sx < 0 ? Math.PI : 0), c, '#8a7a64'); } }
  solid(k, feet, 0, -0.5, 0.54, 3.1, 1.55);
  // a sign on a stick
  rod(k, [0, 1.55, 1.02], [0, 2.0, 1.02], 0.02, '#8a8f94'); k.box(0, 1.82, 1.02, 0.62, 0.2, 0.03, '#e8d9a8'); k.label('rail', 0, 1.92, 1.04, 0.58, 0.16, 's');

  // EAST: trousers, a shelf of jeans and hats above, the shoe rack further back
  const ex = x - 0.27;
  rail(k, rng, ex, -0.65, ex, 1.65, 1.5, PANTS, ['trousers'], 0.1);
  for (const sz of [-0.72, 1.72]) k.box(x - 0.27, 0, sz, 0.5, 1.56, 0.05, '#4a3424');
  solid(k, feet, x - 0.26, 0.5, 0.52, 2.5, 1.56);
  for (const sy of [1.68, 2.16]) {
    k.box(x - 0.19, sy, 0.5, 0.38, 0.035, 2.5, '#6b4a30');
    for (let sz = -0.5; sz < 1.6; sz += 0.4) stack(k, rng, x - 0.2, sy + 0.035, sz, 0.3, 0.3, rng.int(2, 6), sy < 2 ? PANTS : KNITS);
  }
  for (const sz of [-3.05, -2.05, -1.05]) k.box(x - 0.19, 0, sz, 0.38, 2.35, 0.04, '#4a3424');
  for (let s = 0; s < 6; s++) {
    const sy = 0.1 + s * 0.4;
    k.box(x - 0.19, sy, -2.05, 0.38, 0.03, 2.0, '#6b4a30');
    for (let sz = -2.82; sz < -1.2; sz += 0.34) {
      if (s === 5) { k.box(x - 0.2, sy + 0.03, sz, 0.28, rng.range(0.1, 0.18), 0.28, rng.pick(['#9a7747', '#54503f', '#3d4f6b'])); continue; }
      const c = rng.pick(['#3a2418', '#1d1a17', '#6b4128', '#8a3b32', '#c9b58a', '#40567a']);
      shoe(k, x - 0.27, sy + 0.03, sz, Math.PI / 2, c, '#8a7a64'); shoe(k, x - 0.13, sy + 0.03, sz + 0.02, Math.PI / 2, c, '#8a7a64');
    }
  }
  solid(k, feet, x - 0.19, -2.05, 0.4, 2.05, 2.35);

  // BACK: the counter, the keeper's wall, sweaters floor to ceiling, a ladder
  const cz = -z + 1.3;
  k.box(1.15, 0, cz, 1.9, 0.98, 0.52, '#4a3424'); k.box(1.15, 0.98, cz, 2.0, 0.05, 0.62, '#8a6a48');
  for (const px of [0.48, 1.15, 1.82]) k.box(px, 0.14, cz + 0.262, 0.54, 0.7, 0.015, '#5a3f28');
  k.label('counter', 1.15, 0.55, cz + 0.28, 1.35, 0.23, 's');
  k.box(1.75, 1.03, cz, 0.3, 0.16, 0.24, '#57422f'); k.box(1.75, 1.19, cz - 0.04, 0.22, 0.1, 0.1, '#b88a3c'); for (let i = 0; i < 6; i++) k.box(1.66 + (i % 3) * 0.09, 1.19, cz + 0.07 + Math.floor(i / 3) * 0.035, 0.05, 0.02, 0.025, '#e6dfcb');
  cone(k, 0.45, cz, 1.03, 0.06, 1.15, 0.07, '#3d5a70', 8); for (let i = 0; i < 5; i++) rod(k, [0.45, 1.1, cz], [0.45 + rng.range(-0.06, 0.06), 1.28, cz + rng.range(-0.06, 0.06)], 0.008, rng.pick(['#d9a72a', '#8a1c1c', '#1d1a17']));
  stack(k, rng, 0.85, 1.03, cz, 0.3, 0.26, 3, KNITS);
  solid(k, feet, 1.15, cz, 2.0, 0.6, 1.05);
  for (const sx of [-2.28, -1.5, -0.72, 0.06]) k.box(sx, 0, -z + 0.2, 0.04, 2.6, 0.38, '#4a3424');
  for (let s = 0; s < 6; s++) {
    const sy = 0.08 + s * 0.42;
    k.box(-1.11, sy, -z + 0.2, 2.34, 0.03, 0.38, '#6b4a30');
    for (let sx = -2.08; sx < 0; sx += 0.385) stack(k, rng, sx, sy + 0.03, -z + 0.2, 0.3, 0.3, rng.int(2, 6), KNITS);
  }
  solid(k, feet, -1.11, -z + 0.2, 2.38, 0.4, 2.6);
  // the ladder against it
  for (const sx of [-0.62, -0.22]) rod(k, [sx, 0, -z + 0.95], [sx, 2.35, -z + 0.42], 0.05, '#b88a3c');
  for (let s = 1; s < 7; s++) rod(k, [-0.62, s * 0.33, -z + 0.95 - s * 0.0743], [-0.22, s * 0.33, -z + 0.95 - s * 0.0743], 0.035, '#8a6a48');
  k.col.solid(-0.42, -z + 0.7, 0.5, 0.55);
  k.box(1.2, 1.55, -z + 0.16, 1.7, 0.03, 0.28, '#6b4a30');
  for (let sx = 0.5; sx < 2.0; sx += 0.3) k.box(sx, 1.58, -z + 0.16, 0.24, rng.range(0.14, 0.26), 0.22, rng.pick(['#9a7747', '#7a2f28', '#54503f', '#c9b58a']));
  radio(k, 0.3, 1.58, -z + 0.18);
  k.label('name', 0, h - 0.33, -z + 0.42, 2.3, 0.33, 's');
  k.label('wall', 1.2, 2.17, -z + 0.06, 1.7, 0.27, 's');
  k.label('pic1', -x + 0.035, 2.0, 3.0, 0.44, 0.44, 'e'); k.label('pic2', -x + 0.035, 1.5, 3.55, 0.34, 0.34, 'e'); k.label('pic3', -x + 0.035, 1.98, 3.95, 0.3, 0.3, 'e');

  // FRONT WEST: the hat tree, an armchair with the shop's cat, a standing lamp
  cone(k, -1.75, 3.0, 0, 0.22, 0.05, 0.19, '#3a2418', 10); rod(k, [-1.75, 0.05, 3.0], [-1.75, 1.85, 3.0], 0.06, '#5a3f28'); k.ball(-1.75, 1.89, 3.0, 0.05, '#5a3f28');
  [[0.24, 0, 1.55], [-0.02, 0.24, 1.32], [0.22, -0.1, 1.08], [0.02, -0.24, 1.55], [0.2, 0.18, 0.82]].forEach(([dx, dz, hy], i) => { rod(k, [-1.75, hy - 0.06, 3.0], [-1.75 + dx, hy, 3.0 + dz], 0.025, '#5a3f28'); hat(k, -1.75 + dx, hy, 3.0 + dz, ['#57422f', '#2c2a30', '#8a3b32', '#b9a27a', '#40567a'][i]); });
  solid(k, feet, -1.75, 3.0, 0.55, 0.55, 1.2);
  const az = 4.3;
  k.box(-1.78, 0.12, az, 0.66, 0.3, 0.7, '#4f6b46'); k.box(-1.72, 0.42, az, 0.54, 0.09, 0.56, '#5d7a52'); k.box(-2.04, 0.42, az, 0.14, 0.62, 0.7, '#4f6b46');
  for (const s of [-1, 1]) k.box(-1.76, 0.42, az + s * 0.33, 0.66, 0.2, 0.11, '#466040');
  for (const sx of [-2.05, -1.5]) for (const s of [-1, 1]) k.box(sx, 0, az + s * 0.28, 0.05, 0.12, 0.05, '#2a211a');
  cat(k, -1.68, 0.51, az, -Math.PI / 2);
  solid(k, feet, -1.78, az, 0.7, 0.8, 1.05);
  rod(k, [-2.1, 0, 3.72], [-2.1, 1.5, 3.72], 0.025, '#2a211a'); cone(k, -2.1, 3.72, 1.45, 0.17, 1.72, 0.1, '#d9a866', 10, 1.9);
  // a dress form in the window
  rod(k, [1.6, 0, 4.55], [1.6, 0.85, 4.55], 0.035, '#3c3d40'); cone(k, 1.6, 4.55, 0, 0.2, 0.04, 0.18, '#3c3d40', 9);
  hanger(k, 1.6, 1.6, 4.55, 0, '#7a2f28', 'coat', '#e8d9a8', 0.22); cone(k, 1.6, 4.55, 1.52, 0.05, 1.62, 0.045, '#c9b58a', 8); hat(k, 1.6, 1.62, 4.55, '#2c2a30', '#8a3b32');
  k.col.solid(1.6, 4.55, 0.45, 0.4);

  // the change-back trunk by the door, records, boxes not yet unpacked
  k.box(-0.95 + 3.0, 0, 3.75, 0.4, 0.42, 0.8, '#54402c'); for (const s of [-0.3, 0.3]) k.box(2.05, 0, 3.75 + s, 0.42, 0.43, 0.04, '#2a211a'); k.box(1.84, 0.26, 3.75, 0.02, 0.08, 0.1, '#b88a3c');
  stack(k, rng, 2.05, 0.43, 3.75, 0.32, 0.6, 2, KNITS);
  solid(k, feet, 2.05, 3.75, 0.45, 0.85, 0.55);
  carton(k, -0.85, -4.0, 0.42, 0.3, 0.36); stack(k, rng, -0.85, 0.3, -4.0, 0.3, 0.26, 2, KNITS);
  carton(k, 0.02, -4.3, 0.36, 0.34, 0.34, false); k.col.solid(-0.85, -4.0, 0.45, 0.4); feet.push({ x: -0.85, z: -4.0, w: 0.45, d: 0.4 }, { x: 0.02, z: -4.3, w: 0.4, d: 0.36 });

  // the mirror, the floor's life
  const mz = 2.75;
  k.face(x - 0.025, 1.15, mz, 0.92, 2.1, 'w', '#5a3424'); k.label('mirror', x - 0.031, 1.15, mz, 0.78, 1.96, 'w', 1.1); k.label('look', x - 0.032, 2.3, mz, 0.8, 0.15, 'w');
  scuffs(k, rng, w, d, 34);
  tape(k, 0.95, 2.75, 0.3, Math.PI / 2); tape(k, -1.0, -3.0, 0.5, 0.2, '#8a8f94');
  tape(k, 0, z - 0.55, 1.2, 0, '#2a211a');

  const lamps = [
    pendant(k, -1.0, -1.6, h, 0.34, '#8a3b32', 0.75), pendant(k, 0.95, 0.5, h, 0.34, '#41604f', 0.8), pendant(k, -1.0, 1.9, h, 0.34, '#b88a3c', 0.8),
    pendant(k, 1.15, -3.55, h, 0.5, '#41604f', 1.05, 1.2), pendant(k, -1.0, -3.6, h, 0.34, '#b88a3c', 0.6),
    { x: -1.95, y: 1.55, z: 3.72, r: 0.9, power: 0.8 },
    { x: 0, y: 1.8, z: z - 0.4, r: 1.3, power: 0.55, color: [0.7, 0.85, 1] as [number, number, number] },
  ];
  return {
    keeper: { x: 1.1, z: cz - 0.6, heading: Math.PI, arms: 0.5 }, till: [1.2, cz + 0.75], talk: [0.05, cz + 0.65],
    rails: { top: [-1.15, 0.4], outfit: [-1.0, -1.3], bottom: [1.15, 1.0], shoes: [1.3, -2.1], hat: [-1.0, 2.9] },
    mirror: { x: 0.35, z: mz - 0.15, r: 0.5, lens: [x - 0.1, 1.45, mz - 0.15] }, own: [1.45, 3.75],
    customer: { x: 1.45, z: -0.35, heading: Math.PI / 2, seated: false, spot: [1.0, -1.05] },
    light: () => bakeLight(k, { w, d, h, ambient: [0.42, 0.37, 0.33], lamps, feet }),
  };
}

// ------------------------------------------------------------------ Fade to Broke

/** a barber's chair facing west (toward the mirrors) */
function barberChair(k: ShopKit, x: number, z: number): void {
  cone(k, x, z, 0, 0.31, 0.035, 0.3, '#c9ccd0', 14); cone(k, x, z, 0.035, 0.29, 0.07, 0.1, '#aab0b4', 14);
  cone(k, x, z, 0.07, 0.085, 0.38, 0.075, '#d9dde0', 10); cone(k, x, z, 0.38, 0.14, 0.46, 0.16, '#3c3d40', 10);
  k.box(x - 0.02, 0.46, z, 0.52, 0.12, 0.54, '#7d1f1f'); k.box(x - 0.04, 0.575, z, 0.46, 0.04, 0.48, '#962a28');
  // back, leaning, with a rounded top, and a head rest on two pins
  slab(k, [[0.2, 0.55], [0.32, 0.55], [0.44, 1.12], [0.41, 1.2], [0.34, 1.18]], x, 0, z, 0, 0.5, '#8a2222');
  for (const s of [-0.08, 0.08]) rod(k, [x + 0.38, 1.15, z + s], [x + 0.42, 1.3, z + s], 0.02, '#d9dde0');
  slab(k, [[0.36, 1.27], [0.47, 1.27], [0.5, 1.37], [0.39, 1.39]], x, 0, z, 0, 0.24, '#7d1f1f');
  for (const s of [-0.31, 0.31]) {
    rod(k, [x + 0.22, 0.56, z + s], [x + 0.22, 0.74, z + s], 0.035, '#d9dde0'); rod(k, [x - 0.18, 0.56, z + s], [x - 0.18, 0.74, z + s], 0.035, '#d9dde0');
    k.box(x + 0.02, 0.73, z + s, 0.5, 0.055, 0.09, '#2a1d18');
  }
  // foot rest: two struts and a ribbed plate
  for (const s of [-0.14, 0.14]) { rod(k, [x - 0.24, 0.48, z + s], [x - 0.42, 0.24, z + s], 0.035, '#d9dde0'); }
  k.box(x - 0.47, 0.19, z, 0.17, 0.035, 0.4, '#aab0b4'); for (let i = 0; i < 3; i++) k.box(x - 0.52 + i * 0.05, 0.225, z, 0.018, 0.008, 0.36, '#3c3d40');
  rod(k, [x + 0.05, 0.3, z + 0.1], [x + 0.14, 0.16, z + 0.36], 0.025, '#d9dde0');
}
/** hair clippers lying on the shelf, cord and all */
function clippers(k: ShopKit, x: number, y: number, z: number, yaw: number, color: string): void {
  slab(k, [[-0.09, 0], [0.05, 0], [0.08, 0.012], [0.08, 0.035], [0.02, 0.05], [-0.08, 0.045]], x, y, z, yaw, 0.055, color);
  slab(k, [[0.08, 0.008], [0.115, 0.012], [0.115, 0.024], [0.08, 0.036]], x, y, z, yaw, 0.06, '#d9dde0');
  const c = Math.cos(yaw), s = Math.sin(yaw);
  rod(k, [x - c * 0.09, y + 0.015, z - s * 0.09], [x - c * 0.2 + 0.03, y + 0.008, z - s * 0.2 + 0.03], 0.012, '#17120e');
}
export const bottle = (k: ShopKit, x: number, y: number, z: number, r: number, h: number, color: string, spray = false): void => {
  cone(k, x, z, y, r, y + h * 0.75, r, color, 8); cone(k, x, z, y + h * 0.75, r, y + h * 0.86, r * 0.4, color, 8); cone(k, x, z, y + h * 0.86, r * 0.4, y + h, r * 0.4, '#e6dfcb', 6);
  if (spray) k.box(x + 0.02, y + h, z, 0.07, 0.03, 0.028, '#17120e');
};

function fade(k: ShopKit, atlas: AtlasDef, rng: Rng): Plan {
  const w = 4.6, d = 8, h = 2.9, x = w / 2, z = d / 2, feet: Foot[] = [];
  roomShell(k, w, d, h, { wall: '#a9bab2', dado: '#1d2a44', dadoH: 1.05, rail: '#c9ccd0' }, '#c4c1b4');
  skin(k, atlas, 'floor', [-x, 0.004, z], [w, 0, 0], [0, 0, -d], 1.6, 4);
  k.flat(0, 0, 0, w, d, '#23211f');
  skin(k, atlas, 'plaster', [-x + 0.02, 1.1, z - 0.1], [0, 0, -d + 0.2], [0, h - 1.1, 0], 1.6);
  skin(k, atlas, 'plaster', [x - 0.02, 1.1, -z + 0.1], [0, 0, d - 0.2], [0, h - 1.1, 0], 1.6);
  skin(k, atlas, 'plaster', [-x, 1.1, -z + 0.02], [w, 0, 0], [0, h - 1.1, 0], 1.6);

  // WEST: two stations. Shelf on drawers the length of the wall, a framed glass each, lamps over it
  const sh = -x + 0.17;
  k.box(sh, 0.62, -0.75, 0.34, 0.24, 4.3, '#5a3f28'); k.box(sh + 0.01, 0.86, -0.75, 0.38, 0.045, 4.4, '#d9cfb4');
  for (let sz = -2.7; sz < 1.4; sz += 0.54) { k.box(-x + 0.345, 0.66, sz, 0.012, 0.16, 0.5, '#6b4a30'); k.box(-x + 0.36, 0.73, sz, 0.02, 0.025, 0.14, '#c9ccd0'); }
  solid(k, feet, sh, -0.75, 0.38, 4.4, 0.92);
  const stations = [-1.75, 0.45];
  stations.forEach((sz, i) => {
    k.face(-x + 0.028, 1.66, sz, 1.14, 1.36, 'e', '#4a3424'); k.label('glass2', -x + 0.034, 1.66, sz, 1.02, 1.24, 'e', 1.12);
    for (const s of [-0.4, 0, 0.4]) { k.box(-x + 0.06, 2.38, sz + s, 0.07, 0.04, 0.06, '#c9ccd0'); k.ball(-x + 0.12, 2.37, sz + s, 0.045, '#fff2c0'); cone(k, -x + 0.12, sz + s, 2.335, 0.04, 2.336, 0.001, '#fff2c0', 6, 2); }
    barberChair(k, -1.12, sz); solid(k, feet, -1.12, sz, 0.66, 0.66, 1.25);
    clippers(k, -x + 0.2, 0.905, sz - 0.28, 0.4 + i, i ? '#2b6c9e' : '#17120e'); clippers(k, -x + 0.17, 0.905, sz - 0.1, -0.2, '#8a1c1c');
    bottle(k, -x + 0.12, 0.905, sz + 0.14, 0.038, 0.23, '#2b6c9e', true); bottle(k, -x + 0.13, 0.905, sz + 0.25, 0.032, 0.17, '#35764a'); bottle(k, -x + 0.12, 0.905, sz + 0.34, 0.03, 0.2, '#d2702c', !!i);
    // the jar of combs in blue water
    cone(k, -x + 0.22, sz + 0.46, 0.905, 0.045, 1.07, 0.045, '#4aa7c9', 8); for (let c = 0; c < 4; c++) rod(k, [-x + 0.22, 0.95, sz + 0.46], [-x + 0.22 + rng.range(-0.03, 0.03), 1.19, sz + 0.46 + rng.range(-0.03, 0.03)], 0.014, '#17120e');
    stack(k, rng, -x + 0.18, 0.905, sz + 0.68, 0.24, 0.2, 3, ['#e6dfcb', '#d9d6cc', '#c9c4b4']);
    // a cape slung on the arm, clippings on the floor
    if (i) slab(k, [[-0.14, 0.77], [0.14, 0.78], [0.17, 0.3], [0.04, 0.24], [-0.16, 0.34]], -1.12, 0, sz + 0.36, 0, 0.04, '#23272e');
    for (let c = 0; c < 46; c++) { const hx = -1.1 + rng.range(-0.6, 0.65), hz = sz + rng.range(-0.6, 0.6), a = rng.range(0, 6.3); k.flat(hx, 0.011 + c * 0.00001, hz, Math.abs(Math.cos(a)) * 0.05 + 0.008, Math.abs(Math.sin(a)) * 0.05 + 0.008, '#17100b'); }
  });
  // the guards on their pegs between the two glasses
  k.box(-x + 0.03, 1.2, -0.65, 0.02, 0.5, 0.5, '#8a6a48');
  for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) k.box(-x + 0.065, 1.27 + j * 0.13, -0.82 + i * 0.115, 0.05, 0.075, 0.065, ['#2b6c9e', '#8a1c1c', '#17120e', '#d9a72a'][(i + j) % 4]);

  // the wash basin at the back of that wall
  k.box(-x + 0.2, 0, -z + 0.55, 0.4, 0.78, 0.6, '#d9d6cc'); k.box(-x + 0.26, 0.78, -z + 0.55, 0.52, 0.12, 0.56, '#eef0ee'); k.box(-x + 0.3, 0.875, -z + 0.55, 0.3, 0.03, 0.36, '#8fa0a6');
  rod(k, [-x + 0.06, 0.9, -z + 0.55], [-x + 0.06, 1.12, -z + 0.55], 0.03, '#d9dde0'); rod(k, [-x + 0.06, 1.12, -z + 0.55], [-x + 0.24, 1.06, -z + 0.55], 0.025, '#d9dde0');
  stack(k, rng, -x + 0.2, 1.5, -z + 0.55, 0.28, 0.4, 4, ['#e6dfcb', '#2b4a6c']); k.box(-x + 0.17, 1.47, -z + 0.55, 0.34, 0.03, 0.62, '#6b4a30');
  solid(k, feet, -x + 0.27, -z + 0.55, 0.55, 0.62, 0.95);

  // BACK: the counter, products to the ceiling, the television high in the corner
  const cz = -z + 0.95;
  k.box(0.55, 0, cz, 1.7, 0.98, 0.46, '#1d2a44'); k.box(0.55, 0.98, cz, 1.82, 0.05, 0.56, '#d9cfb4');
  k.label('counter', 0.55, 0.62, cz + 0.234, 1.3, 0.22, 's'); k.box(0.55, 0.1, cz + 0.235, 1.6, 0.06, 0.012, '#c9ccd0');
  k.box(1.15, 1.03, cz, 0.28, 0.14, 0.22, '#3a3f44'); k.box(1.15, 1.17, cz - 0.06, 0.22, 0.13, 0.03, '#14181c'); k.box(1.15, 1.2, cz - 0.04, 0.18, 0.08, 0.008, '#7fd0c0', true);
  cone(k, 0.05, cz, 1.03, 0.07, 1.14, 0.08, '#c8372a', 8); for (let i = 0; i < 6; i++) k.ball(0.05 + rng.range(-0.04, 0.04), 1.15, cz + rng.range(-0.04, 0.04), 0.022, rng.pick(['#d9a72a', '#35764a', '#c8372a', '#e6dfcb']));
  solid(k, feet, 0.55, cz, 1.82, 0.54, 1.05);
  for (let s = 0; s < 3; s++) {
    const sy = 1.25 + s * 0.38;
    k.box(0.45, sy, -z + 0.14, 2.0, 0.028, 0.26, '#6b4a30');
    for (let sx = -0.45; sx < 1.4; sx += 0.11) {
      if (rng.chance(0.12)) continue;
      const c = rng.pick(['#17120e', '#2b6c9e', '#d9a72a', '#8a1c1c', '#35764a', '#e6dfcb']);
      if (s === 1) { cone(k, sx, -z + 0.14, sy + 0.028, 0.045, sy + 0.1, 0.045, c, 7); cone(k, sx, -z + 0.14, sy + 0.1, 0.047, sy + 0.115, 0.047, '#c9ccd0', 7); } else bottle(k, sx, sy + 0.028, -z + 0.14, 0.034, rng.range(0.17, 0.27), c);
    }
  }
  radio(k, -0.75, 1.62, -z + 0.16); k.box(-0.75, 1.59, -z + 0.14, 0.36, 0.03, 0.26, '#6b4a30');
  k.label('name', 0, h - 0.17, -z + 0.06, 2.3, 0.32, 's'); k.label('wall', 0.45, h - 0.47, -z + 0.06, 1.5, 0.24, 's');
  k.box(x - 0.42, 2.12, -z + 0.2, 0.72, 0.46, 0.09, '#17120e'); k.box(x - 0.42, 2.16, -z + 0.252, 0.64, 0.38, 0.008, '#2f7a3a', true); for (let i = 0; i < 6; i++) k.box(x - 0.66 + i * 0.095, 2.24 + (i % 3) * 0.07, -z + 0.26, 0.022, 0.06, 0.004, i % 2 ? '#eef6ff' : '#c8372a', true); k.box(x - 0.42, 2.19, -z + 0.261, 0.62, 0.008, 0.004, '#eef6ff', true);

  // EAST: the bench of waiting chairs, the charts, a table of old magazines
  for (const sz of [-1.55, -0.75, 0.05, 0.85]) {
    k.box(x - 0.34, 0.4, sz, 0.46, 0.07, 0.56, '#5a2320'); k.box(x - 0.08, 0.55, sz, 0.08, 0.42, 0.54, '#6a2a26');
    for (const s of [-0.26, 0.26]) { rod(k, [x - 0.53, 0, sz + s], [x - 0.53, 0.62, sz + s], 0.03, '#c9ccd0'); rod(k, [x - 0.12, 0, sz + s], [x - 0.12, 0.62, sz + s], 0.03, '#c9ccd0'); rod(k, [x - 0.55, 0.62, sz + s], [x - 0.08, 0.62, sz + s], 0.035, '#2a1d18'); }
  }
  solid(k, feet, x - 0.3, -0.35, 0.56, 3.0, 0.95);
  cat(k, x - 0.34, 0.47, -1.55, Math.PI, '#77746a');
  k.box(x - 0.3, 0.42, 1.55, 0.5, 0.04, 0.5, '#5a3f28'); for (const sx of [-0.2, 0.2]) for (const sz of [-0.2, 0.2]) k.box(x - 0.3 + sx, 0, 1.55 + sz, 0.04, 0.42, 0.04, '#3c3d40');
  for (let i = 0; i < 4; i++) { const a = rng.range(-0.5, 0.5); slab(k, [[-0.13, 0], [0.13, 0], [0.13, 0.008], [-0.13, 0.008]], x - 0.3 + rng.range(-0.05, 0.05), 0.46 + i * 0.009, 1.55, a, 0.2, ['#c8372a', '#e6dfcb', '#2b6c9e', '#d9a72a'][i]); }
  cone(k, x - 0.42, 1.4, 0.46, 0.03, 0.56, 0.035, '#e6dfcb', 8);
  solid(k, feet, x - 0.3, 1.55, 0.52, 0.52, 0.5);
  k.label('cut1', x - 0.035, 1.72, -1.35, 0.52, 0.75, 'w'); k.label('cut2', x - 0.035, 1.78, -0.6, 0.52, 0.75, 'w'); k.label('cut3', x - 0.035, 1.7, 0.15, 0.52, 0.75, 'w');
  // the clock, and a shelf of trophies over the chairs
  ring(k, x - 0.04, 2.2, 1.0, 0.17, 0.21, 'w', '#17120e', 16); disc(k, x - 0.038, 2.2, 1.0, 0.17, 'w', '#eef0ee', 16); rod(k, [x - 0.05, 2.2, 1.0], [x - 0.05, 2.32, 1.0], 0.014, '#17120e'); rod(k, [x - 0.05, 2.2, 1.0], [x - 0.05, 2.19, 0.91], 0.014, '#17120e');
  k.box(x - 0.11, 2.36, -0.6, 0.22, 0.03, 1.6, '#6b4a30');
  for (let i = 0; i < 6; i++) { const sz = -1.25 + i * 0.26, t = rng.range(0.14, 0.26); k.box(x - 0.11, 2.39, sz, 0.08, 0.05, 0.08, '#3a2418'); cone(k, x - 0.11, sz, 2.44, 0.012, 2.39 + t * 0.7, 0.014, '#d9a72a', 6); cone(k, x - 0.11, sz, 2.39 + t * 0.7, 0.02, 2.39 + t, 0.05, '#d9a72a', 7); }

  // the full-length glass by the door, the pole, a fan, a broom, the floor's life
  const mz = 2.55;
  k.face(x - 0.025, 1.12, mz, 0.84, 2.04, 'w', '#4a3424'); k.label('mirror', x - 0.031, 1.12, mz, 0.72, 1.9, 'w', 1.1); k.label('look', x - 0.032, 2.28, mz, 0.8, 0.15, 'w');
  const px = 1.55, pz = z - 0.3;
  cone(k, px, pz, 0, 0.14, 0.9, 0.05, '#3c3d40', 8); for (let i = 0; i < 12; i++) cone(k, px, pz, 0.9 + i * 0.055, 0.08, 0.955 + i * 0.055, 0.08, ['#c8372a', '#eef0ee', '#2b6c9e', '#eef0ee'][i % 4], 10, 1.6); k.ball(px, 1.63, pz, 0.09, '#d9dde0');
  k.col.solid(px, pz, 0.3, 0.3); feet.push({ x: px, z: pz, w: 0.28, d: 0.28 });
  fan(k, -1.85, 2.35, -0.9); k.col.solid(-1.85, 2.35, 0.45, 0.45); feet.push({ x: -1.85, z: 2.35, w: 0.3, d: 0.3 });
  rod(k, [-x + 0.1, 1.45, 3.35], [-x + 0.45, 0.06, 3.5], 0.035, '#b88a3c'); k.box(-x + 0.47, 0, 3.5, 0.14, 0.09, 0.4, '#8a6a48'); k.box(-x + 0.66, 0, 3.55, 0.28, 0.035, 0.3, '#2b6c9e');
  k.box(-x + 0.22, 0, 2.95, 0.34, 0.5, 0.34, '#3a3f44'); k.box(-x + 0.22, 0.5, 2.95, 0.36, 0.03, 0.36, '#23272e'); k.col.solid(-x + 0.22, 2.95, 0.36, 0.36); feet.push({ x: -x + 0.22, z: 2.95, w: 0.36, d: 0.36 });
  scuffs(k, rng, w, d, 24);
  tape(k, 0, z - 0.6, 1.2, 0, '#2a211a'); tape(k, 0.45, -2.3, 0.4, -0.15); tape(k, -0.6, 1.6, 0.32, 1.2, '#8a8f94');
  // two battens over the chairs, a shade over the till
  tube(k, -0.75, h, -1.75, 1.1); tube(k, -0.75, h, 0.45, 1.1);
  const lamps = [
    { x: -0.8, y: h - 0.2, z: -1.75, r: 1.3, power: 0.75, color: [0.9, 0.95, 1] as [number, number, number] }, { x: -0.8, y: h - 0.2, z: 0.45, r: 1.3, power: 0.75, color: [0.9, 0.95, 1] as [number, number, number] },
    { x: -x + 0.35, y: 2.3, z: -1.75, r: 0.6, power: 0.7 }, { x: -x + 0.35, y: 2.3, z: 0.45, r: 0.6, power: 0.7 },
    pendant(k, 0.55, -z + 1.15, h, 0.52, '#8a2222', 1.0, 1.1), pendant(k, 1.2, 0.9, h, 0.36, '#d9a72a', 0.7, 1.3),
    { x: 0, y: 1.8, z: z - 0.4, r: 1.4, power: 0.65, color: [0.7, 0.85, 1] as [number, number, number] },
  ];
  return {
    keeper: { x: -1.3, z: -0.85, heading: -0.35, arms: 0.9 }, till: [0.6, cz + 0.72], talk: [-0.45, -0.75],
    rails: { hair: [-0.4, -1.75], beard: [-0.4, 0.45] },
    mirror: { x: 0.65, z: mz, r: 0.6, lens: [x - 0.1, 1.45, mz] },
    customer: { x: x - 0.36, z: 0.05, heading: -Math.PI / 2, seated: true, spot: [1.0, 0.05] },
    light: () => bakeLight(k, { w, d, h, ambient: [0.45, 0.45, 0.45], lamps, feet }),
  };
}

export const ROOMS: Partial<Record<string, Layout>> = {
  cardigan: { w: 4.6, d: 10, h: 2.85, build: cardigan, panels: { floor: carpet, paper, boards, mirror: reflection('#c7b48f', '#5a3f28', '#5e2a24', [[0.02, 0.2, 0.98, 0.26, '#6b4a30'], [0.05, 0.13, 0.5, 0.2, '#8a3b32'], [0.55, 0.12, 0.92, 0.2, '#41604f'], [0.04, 0.36, 0.3, 0.6, '#5b6b47'], [0.3, 0.37, 0.52, 0.58, '#7a2f28'], [0.52, 0.36, 0.74, 0.61, '#b88a3c'], [0.74, 0.37, 0.97, 0.57, '#3d4f6b']]), rail: { kind: 'sign', w: 256, h: 64, text: 'SUITS, ONE OWNER', bg: '#e8d9a8', fg: '#4a3424' }, pic1: picture(1), pic2: picture(2), pic3: picture(3) } },
  fade: { w: 4.6, d: 8, h: 2.9, build: fade, panels: { floor: checker, plaster, mirror: reflection('#a9bab2', '#1d2a44', '#8d877a', [[0.05, 0.16, 0.45, 0.45, '#4a3424'], [0.55, 0.16, 0.95, 0.45, '#4a3424'], [0.09, 0.19, 0.41, 0.42, '#c3d2cc'], [0.59, 0.19, 0.91, 0.42, '#c3d2cc'], [0, 0.56, 1, 0.6, '#d9cfb4'], [0.14, 0.52, 0.42, 0.82, '#7d1f1f'], [0.62, 0.52, 0.9, 0.82, '#7d1f1f']]), glass2: reflection('#a9bab2', '#1d2a44', '#8d877a', [[0.08, 0.22, 0.3, 0.4, '#d9b23a'], [0.4, 0.2, 0.62, 0.38, '#8fb0bd'], [0.7, 0.23, 0.92, 0.41, '#c96a4a'], [0.02, 0.55, 0.98, 0.68, '#6a2a26'], [0.05, 0.68, 0.95, 0.72, '#2a1d18']]), cut1: haircuts(21, 'THE CLASSICS', '#d9b23a'), cut2: haircuts(34, 'THE FADES', '#8fb0bd'), cut3: haircuts(55, 'NO REFUNDS', '#c96a4a') } },
  ...MORE,
};
