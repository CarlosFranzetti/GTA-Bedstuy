/**
 * INSIDE3: inside Mossbell Christian Fellowship, the low church on Throop under one great folded roof. So inside: tan ribbed block
 * walls, a timber tent folded into eight facets up to where the spire stands, coloured light from narrow windows, five stepped
 * panes behind the pulpit, pews, organ, drums, a food drive by the door. The jokes are about people and folding chairs, never
 * about belief. Door in the south wall (+z); the pulpit is north.
 */
import { Rng } from '@/core/Rng';
import type { Room, RoomDeps, Spot } from '../rooms';
import { ShopKit } from './kit';
import { beam, facing, foldingChair, type Facing } from './extra';
import type { AtlasDef, Panel } from './atlas';

export const CHURCH = { w: 16, d: 20, h: 9, origin: { x: 3600, z: 3560 } } as const;
export const DRIVE = { price: 5 };
export const REST = { hours: 1, health: 30 };
const EAVE = 3.5, FOLD = 5.9, APEX = 8.8, STEP = 0.36;

const sign = (w: number, h: number, t: string, bg: string, fg: string): Panel => ({ kind: 'sign', w, h, text: t, bg, fg });
export const CHURCH_ATLAS: AtlasDef = {
  name: 'mossbell',
  panels: {
    banner: sign(768, 128, 'MOSSBELL CHRISTIAN FELLOWSHIP|come as you are · some of you did', '#4a1f2b', '#f1dfb0'),
    hymns: sign(192, 256, 'HYMNS|14|203|87|and 14 again', '#5a3f28', '#f4ecd8'),
    drive: sign(384, 128, 'WINTER FOOD DRIVE|cans, rice, anything with a date on it', '#f4efdd', '#1f4f36'),
    list: sign(192, 224, 'SIGN UP|Mrs. Obi|Deacon Ray|Mrs. Obi again|"a friend"', '#fbf8ee', '#22242a'),
    donate: sign(192, 96, 'ROOF FUND|8 sides. All leak.', '#5a3f28', '#f4ecd8'),
    notice: sign(384, 160, 'THIS WEEK|Choir: Thursday, on time this once|Fish fry: Friday|Whoever took chair 31: we know', '#e9e2cd', '#2a2016'),
    fellow: sign(256, 64, 'FELLOWSHIP ROOM', '#f4efdd', '#4a1f2b'), out: sign(128, 64, 'EXIT', '#14703c', '#ffffff'),
  },
};

const PASTOR = [
  'Pastor Adaeze: "Sit as long as you like. No one here is timing you. Deacon Ray is, but only by habit."',
  'Pastor Adaeze: "You look like you have had a week. The coffee is in the fellowship room. It is also having a week."',
  'Pastor Adaeze: "We have forty folding chairs and thirty-nine opinions about where they live."',
  'Pastor Adaeze: "Whatever you carried in, you can set it down by the door. The coats go there too."',
];
const CHOIR = [
  'The choir takes "Amazing Grace" from the top. Three voices are early. One very old voice is exactly right.',
  '(Choir, softly: "Amazing grace, how sweet the sound...") Somebody near the back stops fidgeting. It might be you.',
  'The director taps the stand. "Again. And this time all of us in the same key, as a surprise for me."',
  'They hold the last note. The roof holds it too, a little longer than they did.',
];

const GLASS = ['#a8483c', '#cf9a42', '#4a7fa4', '#5a9068', '#7d5a8e'];

export function buildChurch(deps: RoomDeps): Room {
  const { w, d, origin } = CHURCH;
  const k = new ShopKit('mossbell', deps, origin, CHURCH_ATLAS);
  const rng = new Rng('inside3-church');
  k.solid.dim = 0.82;
  k.col.walls(w, d);
  const hx = w / 2, hz = d / 2;

  // ---- floor: boards running toward the pulpit, a red runner down the aisle
  k.flat(0, 0, 0, w, d, '#5a3d26');
  for (let x = -hx + 0.2; x < hx; x += 0.4) {
    let z = -hz;
    while (z < hz - 0.01) { const l = Math.min(hz - z, rng.range(2.2, 4.6)); k.flat(x, 0.004, z + l / 2, 0.385, l - 0.02, rng.pick(['#7a5c42', '#846448', '#70543c']), true, 0.9 + rng.next() * 0.14); z += l; }
  }
  k.flat(0, 0.008, 1.3, 1.7, 14.4, '#6b2a2e'); for (const x of [-0.78, 0.78]) k.flat(x, 0.01, 1.3, 0.06, 14.4, '#c9a14a');

  // ---- walls: tan block with its vertical ribs
  const walls: Array<[Facing, number, number, number]> = [['s', 0, -hz, w], ['n', 0, hz, w], ['e', -hx, 0, d], ['w', hx, 0, d]];
  for (const [f, x, z, len] of walls) {
    const along = f === 's' || f === 'n';
    const ix = f === 'e' ? 1 : f === 'w' ? -1 : 0, iz = f === 's' ? 1 : f === 'n' ? -1 : 0;
    const shade = f === 's' ? 1 : f === 'n' ? 0.85 : f === 'e' ? 0.94 : 0.8;
    k.face(x, EAVE / 2, z, len, EAVE, f, '#bda079', shade);
    for (let u = -len / 2 + 0.16; u < len / 2; u += 0.32) k.face(x + (along ? u : ix * 0.006), EAVE / 2, z + (along ? iz * 0.006 : u), 0.13, EAVE, f, '#cdb189', shade);
    for (let y = 0.4; y < EAVE; y += 0.4) k.face(x + ix * 0.012, y, z + iz * 0.012, len, 0.012, f, '#9c8260', shade);
    k.face(x + ix * 0.018, 0.09, z + iz * 0.018, len, 0.18, f, '#4a3526', shade);
    k.face(x + ix * 0.018, EAVE - 0.08, z + iz * 0.018, len, 0.16, f, '#6b4a30', shade);
  }
  for (const [x, z, gw, gd] of [[0, -hz + 0.05, w, 0.1], [0, hz - 0.05, w, 0.1], [-hx + 0.05, 0, 0.1, d], [hx - 0.05, 0, 0.1, d]]) k.contact(x, z, gw, gd);

  // ---- the roof: eight timber facets folded round the spire's foot, boards level on every fold
  type P = [number, number, number];
  const A: P = [0, APEX, -0.6];
  const c00: P = [-hx, EAVE, -hz], c10: P = [hx, EAVE, -hz], c11: P = [hx, EAVE, hz], c01: P = [-hx, EAVE, hz];
  const mN: P = [0, FOLD, -hz], mS: P = [0, FOLD, hz], mE: P = [hx, EAVE, -0.6], mW: P = [-hx, EAVE, -0.6];
  const below: P = [0, 0, 0];
  const lerp = (a: P, b: P, t: number): P => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  const tones = ['#8f6d50', '#99775a', '#85644a', '#9c7b5c'];
  const facets: Array<[P, P, number]> = [[c00, mN, 1], [mN, c10, 0.9], [c10, mE, 0.82], [mE, c11, 0.86], [c11, mS, 0.96], [mS, c01, 0.88], [c01, mW, 1.04], [mW, c00, 0.98]];
  const STRIPS = 14;
  for (const [a, b, s] of facets) {
    for (let i = 0; i < STRIPS; i++) {
      const p = lerp(a, A, i / STRIPS), q = lerp(b, A, i / STRIPS), r = lerp(b, A, (i + 1) / STRIPS), t = lerp(a, A, (i + 1) / STRIPS);
      const c = tones[(i * 7 + Math.floor(Math.abs(a[0] + a[2]))) % tones.length];
      facing(k, p, q, r, below, c, s); if (i < STRIPS - 1) facing(k, p, r, t, below, c, s);
    }
  }
  // the gables over the two folded walls, in the same block
  for (const [a, b, m] of [[c00, c10, mN], [c01, c11, mS]] as const) facing(k, a, b, m, below, '#c3a67e', m === mN ? 1 : 0.82);
  // beams on the folds and along the eaves
  for (const p of [c00, mN, c10, mE, c11, mS, c01, mW]) beam(k, [p[0] * 0.99, p[1] - 0.08, p[2] * 0.99], [A[0], A[1] - 0.14, A[2]], 0.24, '#5f3f26');
  for (const [a, b] of [[c00, mN], [mN, c10], [c01, mS], [mS, c11], [c10, c11], [c00, c01]] as const) beam(k, [a[0] * 0.98, a[1] - 0.08, a[2] * 0.98], [b[0] * 0.98, b[1] - 0.08, b[2] * 0.98], 0.2, '#6b4a30');
  // the collar under the spire, with a little daylight in it
  k.cyl(0, -0.6, 0.5, APEX - 0.55, APEX - 0.3, '#d8cdb4', 8); k.box(0, APEX - 0.57, -0.6, 0.55, 0.02, 0.55, '#fff2cc', true);

  // ---- narrow coloured windows down both side walls, and the colour they throw on the boards
  for (const side of [-1, 1]) {
    const f: Facing = side < 0 ? 'e' : 'w', x = side * (hx - 0.035);
    for (let i = 0; i < 5; i++) {
      const z = -5.4 + i * 3.0, c = GLASS[(i + (side > 0 ? 2 : 0)) % GLASS.length];
      k.face(x, 1.95, z, 0.66, 2.34, f, '#4a3a2a');
      for (let j = 0; j < 4; j++) k.face(x - side * 0.008, 1.15 + j * 0.54, z, 0.5, 0.5, f, j === 2 ? GLASS[(i + 3) % 5] : c, 1.95);
      k.glass.quad([side * (hx - 0.6), 0.02, z + 0.3], [side * (hx - 2.6), 0.02, z + 1.0], [side * (hx - 2.6), 0.02, z - 0.1], [side * (hx - 0.6), 0.02, z - 0.4], c, 2);
    }
  }
  // behind the pulpit, the stepped five that show in the gable outside
  for (const [i, dx, ht] of [[0, -2.2, 2.0], [1, -1.1, 2.7], [2, 0, 3.4], [3, 1.1, 2.7], [4, 2.2, 2.0]] as const) {
    const z = -hz + 0.05;
    k.face(dx, 1.7 + ht / 2, z, 0.8, ht + 0.16, 's', '#4a3a2a');
    for (let j = 0; j * 0.55 < ht - 0.1; j++) k.face(dx, 1.95 + j * 0.55, z + 0.008, 0.62, 0.5, 's', GLASS[(i + j * 2) % GLASS.length], 1.9);
  }
  k.label('banner', 0, 5.48, -hz + 0.06, 3.3, 0.55, 's');

  // ---- the platform: red carpet, a rail, pulpit, altar table, choir, organ and drums
  const pz = -hz + 2.0;
  k.box(0, 0, pz, w - 1.2, STEP, 4.0, '#6b4a30'); k.flat(0, STEP + 0.004, pz, w - 1.3, 3.9, '#6b2a2e');
  k.box(0, 0, -hz + 4.18, 3.0, STEP / 2, 0.36, '#6b4a30');
  k.block(0, pz + 0.1, w - 1.2, 4.2, STEP);
  // pulpit, a little left of centre, with its microphone
  k.box(-0.9, STEP, -hz + 3.35, 0.9, 1.05, 0.55, '#4c3422'); k.box(-0.9, STEP + 1.05, -hz + 3.38, 1.04, 0.07, 0.66, '#6f5038');
  k.box(-0.9, STEP + 0.3, -hz + 3.64, 0.1, 0.55, 0.02, '#d9b85a'); k.box(-0.9, STEP + 0.62, -hz + 3.645, 0.36, 0.09, 0.012, '#d9b85a');
  k.box(-0.65, STEP + 1.12, -hz + 3.45, 0.02, 0.3, 0.02, '#222222'); k.ball(-0.65, STEP + 1.45, -hz + 3.45, 0.05, '#222222');
  // altar table with a cloth, candles and flowers
  k.box(1.0, STEP, -hz + 2.9, 1.5, 0.8, 0.6, '#efe9da'); k.box(1.0, STEP + 0.3, -hz + 3.21, 0.34, 0.5, 0.012, '#6b2a2e');
  for (const x of [0.45, 1.55]) { k.cyl(x, -hz + 2.9, 0.09, STEP + 0.8, STEP + 0.86, '#c9a14a', 6); k.cyl(x, -hz + 2.9, 0.03, STEP + 0.86, STEP + 1.16, '#f4efdd', 5); k.ball(x, STEP + 1.21, -hz + 2.9, 0.04, '#ffd27a'); }
  k.box(1.0, STEP + 0.8, -hz + 2.9, 0.34, 0.16, 0.24, '#c9a14a');
  // choir risers and chairs, behind
  k.box(0, STEP, -hz + 0.75, 5.4, 0.26, 0.9, '#4c3422');
  for (let i = 0; i < 6; i++) foldingChair(k, -2.3 + i * 0.92 + (i > 2 ? 0.02 : 0), -hz + 1.75, 's', '#8a2f2a');
  // organ on the left: a console with two ranks of keys and pipes above
  const ox = -5.1, oz = -hz + 1.6;
  k.box(ox, STEP, oz, 1.6, 0.85, 0.7, '#4a2f1c'); k.box(ox, STEP + 0.85, oz - 0.2, 1.6, 0.55, 0.3, '#4c3422');
  for (const [y, z] of [[0.86, 0.22], [0.96, 0.06]] as const) { k.box(ox, STEP + y, oz + z, 1.25, 0.04, 0.17, '#f4f0e4', true); for (let x = -0.55; x < 0.56; x += 0.11) k.box(ox + x, STEP + y + 0.04, oz + z - 0.03, 0.045, 0.02, 0.1, '#16161a'); }
  k.box(ox, STEP, oz + 0.75, 0.9, 0.5, 0.34, '#3c281a');
  for (let i = 0; i < 9; i++) { const ht = 2.6 - Math.abs(i - 4) * 0.28; k.cyl(ox - 0.8 + i * 0.2, -hz + 0.3, 0.07, STEP + 0.6, STEP + 0.6 + ht, '#c9b36a', 6); }
  k.box(ox, STEP, -hz + 0.3, 1.9, 0.6, 0.3, '#4a2f1c');
  // drum kit on the right, on a scrap of carpet
  const kx = 4.9, kz = -hz + 1.9;
  k.flat(kx, STEP + 0.008, kz, 2.0, 1.6, '#3a3d42');
  for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2, b = ((i + 1) / 10) * Math.PI * 2, r = 0.34, y = STEP + 0.36;
    k.solid.quad([kx + Math.sin(a) * r, y + Math.cos(a) * r, kz + 0.45], [kx + Math.sin(a) * r, y + Math.cos(a) * r, kz + 0.1], [kx + Math.sin(b) * r, y + Math.cos(b) * r, kz + 0.1], [kx + Math.sin(b) * r, y + Math.cos(b) * r, kz + 0.45], '#2b5d8a', 0.7 + 0.3 * Math.max(0, Math.cos(a)));
    k.solid.tri([kx, y, kz + 0.45], [kx + Math.sin(b) * r, y + Math.cos(b) * r, kz + 0.45], [kx + Math.sin(a) * r, y + Math.cos(a) * r, kz + 0.45], '#e9e4d4', 1); }
  for (const [x, z, y, r] of [[-0.55, 0.1, 0.55, 0.2], [0.55, 0.0, 0.45, 0.24], [-0.15, -0.05, 0.78, 0.16], [0.2, -0.05, 0.78, 0.17]] as const) { k.cyl(kx + x, kz + z, r, STEP + y, STEP + y + 0.2, '#2b5d8a', 8); k.cyl(kx + x, kz + z, r - 0.01, STEP + y + 0.2, STEP + y + 0.21, '#e9e4d4', 8); k.box(kx + x, STEP, kz + z, 0.03, y, 0.03, '#8d9294'); }
  for (const [x, z, y] of [[-0.8, 0.35, 1.05], [0.85, 0.3, 1.2]] as const) { k.box(kx + x, STEP, kz + z, 0.025, y, 0.025, '#8d9294'); k.cyl(kx + x, kz + z, 0.26, STEP + y, STEP + y + 0.02, '#d9b13a', 10); }
  k.cyl(kx, kz - 0.55, 0.16, STEP + 0.45, STEP + 0.55, '#222222', 8);
  // speakers, flower stands, the hymn number board
  for (const s of [-1, 1]) {
    k.box(s * 3.2, STEP, -hz + 3.6, 0.42, 0.85, 0.36, '#1d1e21'); k.box(s * 3.2, STEP + 0.45, -hz + 3.79, 0.28, 0.28, 0.012, '#3a3d42');
    const fx = s * 2.35, fz = -hz + 3.7;
    k.box(fx, STEP, fz, 0.07, 0.8, 0.07, '#c9a14a'); k.cyl(fx, fz, 0.17, STEP + 0.8, STEP + 1.0, '#e9e4d4', 8);
    for (let i = 0; i < 12; i++) k.ball(fx + rng.range(-0.2, 0.2), STEP + 1.08 + rng.range(0, 0.25), fz + rng.range(-0.15, 0.15), rng.range(0.05, 0.1), rng.pick(['#f4f0e4', '#e0447c', '#e8c21a', '#3f6b35', '#527a3c']));
  }
  k.label('hymns', 3.9, 2.0, -hz + 0.06, 0.66, 0.88, 's');

  // ---- pews: two banks of seven, hymn racks on the backs, things left behind
  for (let r = 0; r < 7; r++) {
    const z = -3.8 + r * 1.3;
    for (const side of [-1, 1]) {
      const x = side * 3.9, len = 5.4;
      k.box(x, 0.4, z, len, 0.07, 0.46, '#6f5038');
      k.box(x, 0.47, z + 0.22, len, 0.55, 0.06, '#5e432f');
      k.box(x, 1.02, z + 0.22, len, 0.05, 0.1, '#7a5a40');
      for (const e of [-1, 1]) { k.box(x + e * (len / 2 + 0.03), 0, z + 0.04, 0.07, 0.95, 0.6, '#4c3422'); }
      k.box(x, 0, z + 0.05, 0.08, 0.4, 0.4, '#4c3422');
      k.box(x, 0.66, z + 0.28, len - 0.5, 0.05, 0.08, '#4c3422');
      for (let i = 0; i < 4; i++) if (rng.chance(0.7)) k.box(x - 2 + i * 1.3 + rng.range(-0.2, 0.2), 0.71, z + 0.28, 0.16, 0.22, 0.05, rng.pick(['#6b2a2e', '#1f3a5f', '#6b2a2e']));
      k.col.solid(x, z + 0.05, len + 0.1, 0.62);
      k.contact(x, z + 0.05, len, 0.5);
    }
  }
  // the third pew keeps its hats; a paper fan, a tissue box
  for (const [x, c] of [[2.0, '#5b2a86'], [3.3, '#e9e4d4'], [5.1, '#b3261a']] as const) { k.cyl(x, -1.2, 0.2, 0.47, 0.495, c, 10); k.cyl(x, -1.2, 0.11, 0.495, 0.62, c, 8); k.ball(x + 0.1, 0.6, -1.12, 0.05, '#e8c21a'); }
  k.box(-2.2, 0.47, -2.5, 0.24, 0.1, 0.13, '#8fb4c4'); k.ball(-2.2, 0.6, -2.5, 0.05, '#f4f4f0');
  k.box(-4.6, 0.475, 0.1, 0.26, 0.012, 0.3, '#f1e6c8'); k.box(-4.6, 0.475, 0.3, 0.04, 0.014, 0.14, '#b9915a');

  // ---- by the door: the food drive, the roof fund, coats, stacked chairs, the way to the fellowship room
  k.box(-4.6, 0.76, 7.7, 2.2, 0.05, 0.85, '#efe9da');
  for (const i of [-1, 1]) for (const j of [-1, 1]) k.box(-4.6 + i * 1.0, 0, 7.7 + j * 0.34, 0.05, 0.76, 0.05, '#5a6064');
  k.block(-4.6, 7.7, 2.2, 0.85, 0.8);
  for (let i = 0; i < 16; i++) { const x = -5.5 + (i % 6) * 0.2, lvl = Math.floor(i / 6); k.cyl(x + lvl * 0.1, 7.55, 0.075, 0.81 + lvl * 0.17, 0.81 + lvl * 0.17 + 0.16, rng.pick(['#b8342a', '#2b6c9e', '#d9a72a', '#35764a']), 7); }
  k.box(-4.0, 0.81, 7.85, 0.36, 0.28, 0.3, '#e2d5ae'); k.box(-3.62, 0.81, 7.6, 0.3, 0.22, 0.26, '#a8825a'); k.box(-4.55, 0.815, 7.95, 0.24, 0.012, 0.3, '#fbf8ee');
  k.box(-5.3, 0, 7.0, 0.55, 0.34, 0.4, '#9a7448'); k.box(-4.6, 0, 7.05, 0.5, 0.3, 0.4, '#8a6840');
  k.label('drive', -4.6, 2.05, hz - 0.06, 2.0, 0.66, 'n'); k.label('list', -6.4, 1.55, hz - 0.06, 0.6, 0.7, 'n');
  k.block(1.9, 8.9, 0.4, 0.4, 1.05); k.box(1.9, 0, 8.9, 0.36, 1.0, 0.36, '#4c3422'); k.box(1.9, 1.0, 8.9, 0.2, 0.012, 0.03, '#141414'); k.label('donate', 1.9, 0.68, 8.71, 0.34, 0.17, 'n');
  // coat rack
  for (const x of [3.6, 6.4]) k.box(x, 0, 9.55, 0.06, 1.75, 0.06, '#5a6064');
  k.box(5.0, 1.72, 9.55, 2.86, 0.05, 0.05, '#8d9294');
  for (const [i, c] of ['#2c3440', '#5e432f', '#1d1e21', '#6b2a2e', '#3f6b35', '#39434d'].entries()) { const x = 3.95 + i * 0.42; k.box(x, 0.72, 9.55, 0.34, 0.92, 0.18, c); k.box(x, 1.62, 9.55, 0.14, 0.1, 0.06, c); }
  k.col.solid(5.0, 9.55, 2.9, 0.4);
  // folding chairs stacked, and three that got away
  for (let i = 0; i < 8; i++) { k.box(hx - 0.45 - i * 0.012, 0.1 + i * 0.09, 6.9, 0.46, 0.035, 0.46, i % 3 ? '#77746a' : '#8a2f2a'); k.box(hx - 0.45 - i * 0.012, 0.1 + i * 0.09, 6.66, 0.46, 0.05, 0.035, '#3c3d40'); }
  k.block(hx - 0.48, 6.9, 0.6, 0.65, 0.85);
  foldingChair(k, 5.6, 6.1, 'n'); foldingChair(k, 6.2, 5.5, 'w'); k.col.solid(5.9, 5.8, 1.0, 1.0);
  // the fellowship room's door, the notices beside it
  k.face(hx - 0.045, 1.1, 8.3, 1.1, 2.2, 'w', '#4c3422'); k.face(hx - 0.052, 1.55, 8.3, 0.35, 0.55, 'w', '#c9b36a', 1.6); k.box(hx - 0.09, 1.0, 7.9, 0.06, 0.05, 0.14, '#c9ccd0');
  k.label('fellow', hx - 0.06, 2.45, 8.3, 1.1, 0.28, 'w');
  k.label('notice', -hx + 0.05, 1.7, 7.0, 1.6, 0.66, 'e');
  // the entrance
  const z = hz - 0.04;
  k.face(0, 1.25, z, 2.3, 2.5, 'n', '#4a3626');
  for (const s of [-0.55, 0.55]) { k.face(s, 1.25, z - 0.008, 0.98, 2.3, 'n', '#5e432f'); k.face(s, 1.65, z - 0.016, 0.3, 0.9, 'n', '#d9e4c8', 1.6); }
  for (const s of [-0.12, 0.12]) k.box(s, 1.0, z - 0.06, 0.04, 0.34, 0.05, '#c9b36a');
  k.label('out', 0, 2.75, z - 0.02, 0.6, 0.3, 'n');
  // ---- lamps hung from the beams, two slow fans
  for (const [x, lz] of [[-3.9, -3], [3.9, -3], [-3.9, 3], [3.9, 3]] as const) { k.box(x, 3.7, lz, 0.02, 2.4, 0.02, '#2a241e'); k.cyl(x, lz, 0.26, 3.45, 3.7, '#f0d9a0', 8); k.box(x, 3.43, lz, 0.3, 0.02, 0.3, '#fff0c4', true); }
  for (const fz of [-4.5, 4.5]) { k.box(0, 4.6, fz, 0.04, 2.6, 0.04, '#2a241e'); k.cyl(0, fz, 0.16, 4.45, 4.62, '#c9a14a', 8); for (let i = 0; i < 4; i++) { const a = i * (Math.PI / 2) + 0.5; k.box(Math.sin(a) * 0.55, 4.48, fz + Math.cos(a) * 0.55, 0.55, 0.02, 0.22, '#5e432f'); } }

  // ---- the people: the pastor by the front pew, two of the choir up on the riser, a deacon at the food drive
  k.person(new Rng('mossbell-pastor'), 1.25, -5.2, Math.PI, true, 0);
  k.col.solid(1.25, -5.2, 0.5, 0.5);
  k.person(new Rng('mossbell-alto'), -0.55, -hz + 0.8, Math.PI, false, 0.6, STEP + 0.26);
  k.person(new Rng('mossbell-bass'), 0.5, -hz + 0.8, Math.PI, false, 0.6, STEP + 0.26);
  if (!k.phone) { k.person(new Rng('mossbell-tenor'), 1.55, -hz + 0.8, Math.PI, false, 0.6, STEP + 0.26); k.person(new Rng('mossbell-deacon'), -3.3, 6.9, Math.PI * 0.75, false, 0.7); k.col.solid(-3.3, 6.9, 0.5, 0.5); }

  // ROOMS2: a few early to the pews, hips on the seat, facing the pulpit
  k.sit(new Rng('mossbell-pew-1'), -2.1, -1.2 + 0.03, 0, 0.47);
  k.sit(new Rng('mossbell-pew-2'), 1.75, 1.4 + 0.03, 0, 0.47);
  if (!k.phone) k.sit(new Rng('mossbell-pew-3'), 2.55, 1.4 + 0.03, 0, 0.47, true);

  let p = 0, c = 0, signed = false;
  const spots: Spot[] = [
    { id: 'exit', kind: 'exit', x: 0, z: hz - 0.7, r: 1.3, label: 'Leave' },
    { id: 'rest', kind: 'use', x: -0.85, z: 2.0, r: 1.0, label: 'Sit in a pew and rest', use: (a) => { a.eat(REST.health); a.say('You sit. Nobody asks you for anything for a whole hour. The coloured light moves along the boards.'); a.wait(REST.hours); } },
    { id: 'drive', kind: 'use', x: -4.0, z: 6.4, r: 1.4, label: 'Join the food drive', use: (a) => {
      if (!signed) { signed = true; a.say('You write your name under "a friend". Deacon Ray reads it upside down and says, "Saturday, nine. Nine means nine."'); return; }
      if (!a.spend(DRIVE.price)) { a.say('Deacon Ray: "Your name is on the list. Your name is plenty today."'); return; }
      a.say(`You give $${DRIVE.price} for tins. Deacon Ray: "That is a lot of beans. Somebody is going to be glad and a little surprised."`);
    } },
    { id: 'choir', kind: 'use', x: 0, z: -4.9, r: 1.3, label: 'Listen to the choir', use: (a) => a.say(CHOIR[c++ % CHOIR.length]) },
    { id: 'pastor', kind: 'use', x: 2.2, z: -4.9, r: 0.95, label: 'Talk to the pastor', use: (a) => a.say(PASTOR[p++ % PASTOR.length]) },
  ];

  return {
    id: 'shop:church', group: k.finish(deps.materials), spawn: { x: 0, z: hz - 2.3, heading: 0 }, dancers: 0, spots,
    camera: { minX: -hx, maxX: hx, minZ: -hz, maxZ: hz, ceil: 4.6, dist: 3.4, height: 2.7, look: 1.7, fov: 66, blockers: k.blockers },
    update(t) { k.idle(t); },
  };
}
