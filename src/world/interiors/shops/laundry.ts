/**
 * INSIDE3: Loads of Regret Laundry inside. Washers down the west wall with their drums going round, stacked dryers down the east,
 * folding tables down the middle, chairs and a booth by the window, a wrong clock and the board of lost socks. Washing costs
 * money and an hour; clean clothes may lose a single wanted star (the host decides). Door in the south wall (+z).
 */
import * as THREE from 'three';
import { Rng } from '@/core/Rng';
import { basic } from '../parts';
import type { Room, RoomDeps, Spot } from '../rooms';
import { ShopKit } from './kit';
import { shopShell } from './shell';
import { disc, foldingChair, ring } from './extra';
import type { AtlasDef, Panel } from './atlas';

export const LAUNDRY = { w: 8, d: 17, h: 3.2, origin: { x: 3600, z: 3400 } } as const;
export const WASH = { price: 12, hours: 1 };
export const SOAP = { price: 2 };

const sign = (w: number, h: number, t: string, bg: string, fg: string): Panel => ({ kind: 'sign', w, h, text: t, bg, fg });
const clock: Panel = { kind: 'art', w: 128, h: 128, paint: (g, w, h) => {
  g.fillStyle = '#d8d2c2'; g.fillRect(0, 0, w, h);
  g.fillStyle = '#20242a'; g.beginPath(); g.arc(w / 2, h / 2, 62, 0, 7); g.fill();
  g.fillStyle = '#f4f0e4'; g.beginPath(); g.arc(w / 2, h / 2, 55, 0, 7); g.fill();
  g.fillStyle = '#20242a';
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; g.fillRect(w / 2 + Math.sin(a) * 47 - 2, h / 2 - Math.cos(a) * 47 - 2, 5, 5); }
  g.strokeStyle = '#20242a'; g.lineCap = 'round';
  g.lineWidth = 6; g.beginPath(); g.moveTo(w / 2, h / 2); g.lineTo(w / 2 + 30, h / 2 - 3); g.stroke(); // nearly three
  g.lineWidth = 4; g.beginPath(); g.moveTo(w / 2, h / 2); g.lineTo(w / 2 - 38, h / 2 + 22); g.stroke();
} };
const socks: Panel = { kind: 'art', w: 320, h: 224, paint: (g, w, h) => {
  g.fillStyle = '#8a6b45'; g.fillRect(0, 0, w, h);
  g.fillStyle = '#f4efdd'; g.fillRect(14, 8, w - 28, 44);
  g.fillStyle = '#7a1f1f'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '34px "Anton", Impact, sans-serif'; g.fillText('LOST. NOT GRIEVED YET.', w / 2, 31);
  const hues = ['#c8372a', '#2b6c9e', '#e8c21a', '#f4f4f0', '#35764a', '#e0447c', '#222222', '#8a5ab0', '#e67e22'];
  for (let i = 0; i < 9; i++) {
    const x = 30 + (i % 5) * 60 + (i > 4 ? 30 : 0), y = i > 4 ? 142 : 70;
    g.fillStyle = hues[i]; g.fillRect(x, y, 22, 46); g.fillRect(x, y + 34, 38, 20);
    g.fillStyle = 'rgba(255,255,255,0.7)'; g.fillRect(x, y + 6, 22, 5);
    g.fillStyle = '#d22222'; g.beginPath(); g.arc(x + 11, y - 2, 5, 0, 7); g.fill();
  }
} };

export const LAUNDRY_ATLAS: AtlasDef = {
  name: 'laundry',
  panels: {
    name: sign(768, 112, 'LOADS OF REGRET LAUNDRY', '#1f6f8b', '#eafcff'), sit: sign(384, 112, 'DO NOT SIT ON TABLES|THE TABLES REMEMBER', '#f4efdd', '#7a1f1f'),
    dye: sign(384, 112, 'NO DYEING IN MACHINES|WE SAW THE PINK ONE', '#fff2b0', '#22242a'), ooo: sign(192, 128, 'OUT OF|ORDER|since Easter', '#f7f3e6', '#1c1c1c'),
    prices: sign(384, 160, 'WASH & DRY $12|BIG LOAD: SAME, BRAVER|SOAP $2  ·  HOPE FREE', '#0f4156', '#eafcff'),
    change: sign(192, 128, 'CHANGE|quarters|no lint', '#8a1f1f', '#ffffff'), soap: sign(192, 160, 'SUDS-O-MAT|$2 A BOX|smells like|"mountain"', '#2c5b2e', '#f4f4d8'),
    drop: sign(256, 64, 'DROP-OFF. NO MIRACLES.', '#f4efdd', '#1f4f66'), out: sign(128, 64, 'EXIT', '#14703c', '#ffffff'),
    panel: sign(128, 40, 'HOT  WARM  COLD', '#1b1f24', '#9fe0ff'), dial: sign(128, 40, '00:24  SPIN', '#101a10', '#8dff9a'),
    tv: { kind: 'art', w: 224, h: 128, paint: (g, w, h) => {
      g.fillStyle = '#2b6c9e'; g.fillRect(0, 0, w, h); g.fillStyle = '#e8c9a0'; g.fillRect(60, 30, 44, 60); g.fillStyle = '#3a2a1c'; g.fillRect(58, 22, 48, 16); g.fillStyle = '#222a44'; g.fillRect(40, 80, 90, 48);
      g.fillStyle = '#b3121c'; g.fillRect(0, 100, w, 28); g.fillStyle = '#ffffff'; g.font = '18px "Barlow Condensed", sans-serif'; g.textBaseline = 'middle'; g.textAlign = 'left'; g.fillText('AREA MAN FINDS SOCK, WEEPS', 8, 114);
    } },
    clock, socks,
    boxes: { kind: 'goods', w: 512, h: 80, what: 'box', seed: 31 }, jugs: { kind: 'goods', w: 512, h: 80, what: 'bottle', seed: 32 },
  },
};

const ATTEND = [
  'Attendant Bev: "Machine four eats quarters. I have asked it to stop."',
  'Attendant Bev: "You leave it in the dryer over twenty minutes, it goes on the table. You leave it on the table, it goes in the lore."',
  'Attendant Bev: "A man washed a whole suit here. Wearing it. I gave him a towel and no questions."',
  'Attendant Bev: "Somebody keeps folding other people\'s things. Beautifully. I am not calling anyone."',
];
const SOCKS = [
  'Nine single socks, pinned. One has a note: "You know what you did."',
  'A toddler-size sock has been up here longer than the price list. Somebody put a ribbon on it.',
  'One sock is new. The board has started to feel hopeful about it.',
];
const SLEEPER = [
  'He does not wake. His dryer finished an hour ago. He knows. That is why.',
  '"Five more minutes," he says, to a dryer.',
];

const CLOTHES = ['#8f3a32', '#3d5f7c', '#b89a45', '#d8d3c4', '#4a6a50', '#a85a70', '#584468', '#a8683a', '#39434d', '#54575c', '#8a7a64'];

/** one tumbled load, seen through the glass: nine odd pieces round the middle, in a unit-less disc of radius 0.2 */
function load(rng: Rng): THREE.BufferGeometry {
  const pos: number[] = [], col: number[] = [];
  const c = new THREE.Color();
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2 + rng.range(-0.2, 0.2), r = i % 3 ? rng.range(0.09, 0.13) : rng.range(0.0, 0.07);
    const x = Math.cos(a) * r, y = Math.sin(a) * r, s = rng.range(0.06, 0.095), t = rng.range(0, 7), z = i * 0.0008;
    const p = [0, 1, 2, 3].map((j) => [x + Math.cos(t + j * 1.6) * s * (j % 2 ? 0.55 : 1), y + Math.sin(t + j * 1.6) * s * (j % 2 ? 0.55 : 1), z]);
    c.set(CLOTHES[(i * 4 + Math.floor(rng.next() * 3)) % CLOTHES.length]).multiplyScalar(0.9);
    for (const j of [0, 1, 2, 0, 2, 3]) { pos.push(p[j][0], p[j][1], p[j][2]); col.push(c.r, c.g, c.b); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return g;
}

export function buildLaundry(deps: RoomDeps): Room {
  const { w, d, h, origin } = LAUNDRY;
  const k = new ShopKit('laundry', deps, origin, LAUNDRY_ATLAS);
  const rng = new Rng('inside3-laundry');
  k.solid.dim = 0.76; // old tubes, two of them out
  shopShell(k, rng, w, d, h, { wall: '#cdd8d4', dado: '#7fa3a8', floorA: '#b9b5a8', floorB: '#96a2a0', tile: 0.6, ceil: '#c9c7bc', grid: '#8f8d84', window: '#bfd8e0' });
  // painted block courses on the three blank walls
  for (let y = 1.4; y < h - 0.3; y += 0.4) {
    k.face(0, y, -d / 2 + 0.012, w, 0.014, 's', '#a9b6b2'); k.face(-w / 2 + 0.012, y, 0, d, 0.014, 'e', '#a9b6b2'); k.face(w / 2 - 0.012, y, 0, d, 0.014, 'w', '#a3b0ac');
  }
  // rust where the machines have wept, a damp patch, grime along the machine feet
  for (let i = 0; i < 16; i++) k.contact((i % 2 ? 1 : -1) * rng.range(2.3, 3.1), rng.range(-7, 2.2), rng.range(0.04, 0.3), rng.range(0.04, 0.22));
  k.face(-w / 2 + 0.02, 2.62, 5.4, 1.1, 0.5, 'e', '#a89a78'); k.face(-w / 2 + 0.022, 2.4, 5.55, 0.4, 0.3, 'e', '#9b8c68');
  k.label('name', 0, 2.82, -d / 2 + 0.05, 4.2, 0.6, 's');
  k.label('out', 0, 2.85, d / 2 - 0.05, 0.6, 0.3, 'n');

  // where the turning loads are: position, the way the glass faces, turning speed (0 stands still)
  const drums: Array<{ x: number; y: number; z: number; yaw: number; speed: number; s: number }> = [];

  // washers down the west wall: two sizes, chrome doors, a control strip
  const wx = -w / 2 + 0.42;
  let z = -6.9, n = 0;
  while (z < 3.3) {
    const big = n % 4 === 3, ww = big ? 0.98 : 0.74, wh = big ? 1.28 : 1.08, cz = z + ww / 2;
    k.box(wx, 0.12, cz, 0.76, wh - 0.12, ww - 0.03, big ? '#b9c0c4' : '#d8dcdc');
    k.box(wx, 0, cz, 0.7, 0.12, ww - 0.08, '#4a5054');
    k.box(wx - 0.02, wh, cz, 0.74, 0.14, ww - 0.03, '#8f989e');
    const face = wx + 0.381, cy = wh * 0.52, r = big ? 0.32 : 0.25;
    disc(k, face + 0.002, cy, cz, r + 0.02, 'e', '#1b2228', 12);
    ring(k, face + 0.022, cy, cz, r - 0.015, r + 0.065, 'e', '#c4cbd0', 12);
    k.label(n % 2 ? 'dial' : 'panel', face + 0.012, wh - 0.11, cz, ww - 0.2, 0.12, 'e');
    k.box(face + 0.02, cy - 0.02, cz + r + 0.03, 0.04, 0.14, 0.035, '#5a6268');
    if (n === 5) k.label('ooo', face + 0.03, cy, cz, 0.34, 0.24, 'e');
    else if (n !== 8) drums.push({ x: face + 0.006, y: cy, z: cz, yaw: Math.PI / 2, speed: n % 3 === 2 ? 0 : 3.4 + rng.next() * 3, s: r / 0.22 });
    else { k.box(face + 0.12, 0.36, cz + 0.05, 0.03, 0.5, 0.4, '#9aa3a8'); } // one door left open
    k.contact(wx, cz, 0.76, ww);
    if (n % 3 === 1) k.box(wx - 0.05, wh + 0.14, cz, 0.22, 0.26, 0.15, rng.pick(['#2b6c9e', '#d2702c', '#e6dfcb']));
    z += ww + 0.04; n++;
  }
  k.col.solid(wx, -1.8, 0.8, 10.4);
  // the top of the wall: a shelf of soap boxes and jugs nobody claims
  k.box(-w / 2 + 0.14, 2.05, -1.8, 0.28, 0.035, 10, '#8a7a62');
  for (let i = 0; i < 5; i++) k.label(i % 2 ? 'jugs' : 'boxes', -w / 2 + 0.2, 2.24, -5.8 + i * 2.0, 1.7, 0.3, 'e', 0.9);

  // dryers stacked two high down the east wall, warm behind the glass
  const dx = w / 2 - 0.45;
  for (let i = 0; i < 10; i++) {
    const cz = -6.9 + 0.43 + i * 0.9;
    for (const [j, y] of [[0, 0.14], [1, 1.16]] as const) {
      k.box(dx, y, cz, 0.84, 1.0, 0.86, (i + j) % 7 === 4 ? '#a9aeb0' : '#c3c8c9');
      const face = dx - 0.421, cy = y + 0.46, on = (i * 3 + j) % 5 !== 0;
      disc(k, face - 0.002, cy, cz, 0.3, 'w', on ? '#b5641c' : '#22282c', 12, on ? 1.95 : 1);
      ring(k, face - 0.022, cy, cz, 0.285, 0.36, 'w', '#aeb6bb', 12);
      k.label('dial', face - 0.008, y + 0.92, cz, 0.3, 0.09, 'w');
      if (on) drums.push({ x: face - 0.006, y: cy, z: cz, yaw: -Math.PI / 2, speed: (i + j) % 2 ? 1.7 : -1.5, s: 1.2 });
    }
    k.box(dx - 0.43, 1.135, cz, 0.02, 0.03, 0.84, '#5a6268');
  }
  k.box(dx, 0, -2.4, 0.8, 0.14, 9.0, '#4a5054');
  k.box(dx, 2.16, -2.4, 0.88, 0.3, 9.02, '#8f989e');
  k.block(dx, -2.4, 0.9, 9.0, 2.45);

  // back wall: the sock board, the wrong clock, the utility sink, mop and bucket
  k.label('socks', -2.0, 1.75, -d / 2 + 0.04, 1.5, 1.05, 's');
  k.label('clock', 0.25, 2.05, -d / 2 + 0.04, 0.6, 0.6, 's');
  k.label('dye', 2.3, 1.85, -d / 2 + 0.04, 1.3, 0.38, 's');
  k.box(2.4, 0.5, -d / 2 + 0.34, 0.8, 0.36, 0.56, '#d6d8d2'); for (const x of [2.06, 2.74]) k.box(x, 0, -d / 2 + 0.34, 0.06, 0.5, 0.5, '#6b7075');
  k.box(2.4, 0.86, -d / 2 + 0.1, 0.06, 0.28, 0.06, '#aab0b4'); k.box(2.4, 1.12, -d / 2 + 0.2, 0.05, 0.05, 0.24, '#aab0b4');
  k.col.solid(2.4, -d / 2 + 0.34, 0.85, 0.6);
  k.box(3.35, 0, -d / 2 + 0.45, 0.34, 0.3, 0.34, '#e8c21a'); k.box(3.35, 0.3, -d / 2 + 0.3, 0.035, 1.25, 0.035, '#9a7448'); k.ball(3.35, 0.34, -d / 2 + 0.34, 0.14, '#8d8a80');
  k.col.solid(3.35, -d / 2 + 0.4, 0.4, 0.5);

  // two folding tables down the middle, with other people's lives in stacks
  for (const [tz, len] of [[-4.6, 2.6], [-0.9, 2.6]] as const) {
    k.box(0.1, 0.86, tz, 1.05, 0.05, len, '#d9cfb4');
    k.box(0.1, 0.83, tz, 1.07, 0.03, len + 0.02, '#8a8f94');
    for (const i of [-1, 1]) for (const j of [-1, 1]) k.box(0.1 + i * 0.45, 0, tz + j * (len / 2 - 0.1), 0.05, 0.84, 0.05, '#5a6064');
    k.box(0.1, 0.3, tz, 0.9, 0.03, len - 0.3, '#8a8f94');
    k.block(0.1, tz, 1.1, len, 0.92);
    for (let s = 0; s < 6; s++) {
      const px = 0.1 + rng.range(-0.3, 0.3), pz = tz - len / 2 + 0.28 + s * ((len - 0.5) / 5), layers = 1 + Math.floor(rng.next() * 4);
      for (let l = 0; l < layers; l++) k.box(px + rng.range(-0.015, 0.015), 0.91 + l * 0.055, pz, 0.34, 0.052, 0.3, rng.pick(CLOTHES));
    }
    // a heap not yet faced
    for (let i = 0; i < 7; i++) k.ball(0.1 + rng.range(-0.2, 0.25), 0.99 + rng.range(0, 0.1), tz + rng.range(-0.25, 0.25), rng.range(0.08, 0.15), rng.pick(CLOTHES));
    k.box(0.1 + 0.15, 0.33, tz - 0.4, 0.5, 0.26, 0.4, '#2b4f9e'); k.box(0.1 - 0.2, 0.33, tz + 0.5, 0.45, 0.3, 0.45, '#2b4f9e');
  }
  k.label('sit', -0.53 + 0.1, 0.62, -0.9, 0.9, 0.26, 'w');

  // rolling wire carts, one with a shirt over the hanging bar
  const cart = (x: number, cz: number, full: boolean): void => {
    for (const s of [-1, 1]) for (const t of [-1, 1]) { k.box(x + s * 0.27, 0.1, cz + t * 0.34, 0.025, 1.45 * (t < 0 ? 1 : 0.6), 0.025, '#aab0b4'); k.cyl(x + s * 0.27, cz + t * 0.34, 0.05, 0, 0.1, '#222222', 5); }
    for (const y of [0.4, 0.66, 0.92]) { for (const s of [-1, 1]) k.box(x + s * 0.27, y, cz, 0.018, 0.018, 0.7, '#aab0b4'); for (const t of [-1, 1]) k.box(x, y, cz + t * 0.34, 0.56, 0.018, 0.018, '#aab0b4'); }
    k.box(x, 0.4, cz, 0.54, 0.02, 0.68, '#8f969b');
    k.box(x, 1.53, cz - 0.34, 0.56, 0.025, 0.025, '#aab0b4');
    if (full) for (let i = 0; i < 9; i++) k.ball(x + rng.range(-0.15, 0.15), 0.55 + rng.range(0, 0.35), cz + rng.range(-0.2, 0.2), rng.range(0.11, 0.17), rng.pick(CLOTHES));
    k.box(x + 0.1, 1.05, cz - 0.34, 0.26, 0.5, 0.03, '#f1ede0');
    k.col.solid(x, cz, 0.62, 0.76);
  };
  cart(1.75, -5.7, true); cart(-1.55, 1.8, false); cart(1.7, 2.95, true);
  // lint, a dropped sock and a puddle's sign
  for (let i = 0; i < 14; i++) k.flat(rng.range(-2.6, 2.6), 0.011, rng.range(-7, 5), rng.range(0.05, 0.14), rng.range(0.04, 0.1), '#d6d3c8', true, 0.9);
  k.flat(-1.7, 0.013, -2.9, 0.09, 0.3, '#c8372a'); k.flat(-1.63, 0.014, -2.75, 0.18, 0.09, '#c8372a');
  k.box(-1.75, 0, -4.2, 0.3, 0.55, 0.05, '#e8c21a'); k.box(-1.75, 0.55, -4.2, 0.3, 0.04, 0.24, '#e8c21a'); k.col.solid(-1.75, -4.2, 0.34, 0.28);

  // the front: chairs under the west window, the attendant's booth at the east, machines that take money
  for (let i = 0; i < 4; i++) { const cz = 4.6 + i * 0.62; foldingChair(k, -w / 2 + 0.55, cz, 'e', i % 2 ? '#d2702c' : '#2b6c9e'); }
  k.col.solid(-w / 2 + 0.55, 5.5, 0.55, 2.5);
  k.box(-w / 2 + 0.55, 0.46, 6.45, 0.2, 0.22, 0.28, '#1f8f8a'); // somebody's bag keeping a seat
  // gumball machine and a plant that has seen things
  k.cyl(-w / 2 + 0.5, 7.65, 0.16, 0, 0.06, '#8a1f1f', 8); k.cyl(-w / 2 + 0.5, 7.65, 0.04, 0.06, 0.75, '#8a1f1f', 6); k.box(-w / 2 + 0.5, 0.75, 7.65, 0.24, 0.16, 0.24, '#b3121c');
  k.cyl(-w / 2 + 0.5, 7.65, 0.14, 0.91, 1.17, '#bfd3da', 8); for (let i = 0; i < 12; i++) k.ball(-w / 2 + 0.5 + rng.range(-0.1, 0.1), 0.94 + rng.range(0, 0.15), 7.65 + rng.range(-0.1, 0.1), 0.035, rng.pick(CLOTHES)); k.cyl(-w / 2 + 0.5, 7.65, 0.15, 1.17, 1.22, '#8a1f1f', 8);
  k.col.solid(-w / 2 + 0.5, 7.65, 0.35, 0.35);
  // change machine and soap vending on the east wall near the front
  k.block(w / 2 - 0.28, 3.25, 0.5, 0.7, 1.75, '#7d8489'); k.label('change', w / 2 - 0.54, 1.38, 3.25, 0.56, 0.38, 'w'); k.box(w / 2 - 0.55, 0.95, 3.25, 0.02, 0.06, 0.26, '#1b1f24');
  k.block(w / 2 - 0.28, 4.2, 0.5, 0.82, 1.85, '#2c5b2e'); k.label('soap', w / 2 - 0.54, 1.35, 4.2, 0.66, 0.55, 'w'); k.box(w / 2 - 0.55, 0.55, 4.2, 0.02, 0.2, 0.5, '#14181c');
  // the booth: a counter with a window, drop-off bags behind it
  k.block(2.55, 5.9, 2.0, 0.55, 1.08);
  k.box(2.55, 0, 5.9, 2.0, 1.04, 0.52, '#2f7a8c'); k.box(2.55, 1.04, 5.9, 2.08, 0.05, 0.62, '#d9cfb4');
  for (const x of [1.56, 2.55, 3.54]) k.box(x, 1.09, 5.9, 0.04, 1.0, 0.04, '#8a8f94'); k.box(2.55, 2.09, 5.9, 2.0, 0.05, 0.06, '#8a8f94');
  k.pane(2.05, 1.6, 5.9, 0.95, 0.95, 'n'); k.label('drop', 2.55, 0.62, 5.62, 1.4, 0.35, 'n');
  k.label('prices', w / 2 - 0.05, 2.15, 5.9, 1.5, 0.62, 'w');
  k.box(3.1, 1.09, 5.9, 0.3, 0.2, 0.22, '#3a3f44'); k.box(1.9, 1.09, 5.95, 0.14, 0.2, 0.14, '#e6dfcb');
  for (let i = 0; i < 6; i++) k.ball(3.35 + rng.range(-0.3, 0.2), 0.22 + (i % 2) * 0.3, 6.6 + i * 0.24, 0.24, i % 3 ? '#2b4f9e' : '#e9e6da');
  k.col.solid(3.45, 7.2, 0.7, 1.7);
  k.col.solid(1.5, 6.45, 0.1, 0.55);
  // the television, high in the corner
  k.box(-w / 2 + 0.16, 2.2, 4.0, 0.14, 0.62, 1.04, '#111214'); k.label('tv', -w / 2 + 0.24, 2.51, 4.0, 0.96, 0.54, 'e', 1.7);
  k.box(-w / 2 + 0.06, 2.4, 4.0, 0.08, 0.1, 0.1, '#555555');
  // tubes
  for (const x of [-1.6, 1.6]) for (const tz of [-6, -2.4, 1.2, 4.8]) { k.box(x, h - 0.09, tz, 0.34, 0.08, 1.7, '#d9d6cc'); k.box(x, h - 0.11, tz, 0.2, 0.03, 1.6, '#f4fbff', true); }

  // ROOMS2: the light falls off: pale pools under the tubes, shade between them and along the walls, warm spill off the dryers
  const lit = (x0: number, x1: number, z0: number, z1: number, y: number, c: string): void => k.glass.quad([x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], c, 2);
  for (const x of [-1.6, 1.6]) for (const tz of [-6, -2.4, 1.2, 4.8]) { lit(x - 0.75, x + 0.75, tz - 1.15, tz + 1.15, 0.015, '#f4fbff'); lit(x - 0.4, x + 0.4, tz - 0.8, tz + 0.8, 0.016, '#f4fbff'); }
  for (const tz of [-4.2, -0.6, 3.0, 6.6]) { k.contact(0, tz, w - 0.5, 0.7); }
  lit(w / 2 - 1.75, w / 2 - 0.9, -6.9, 2.1, 0.018, '#ff8a2a'); lit(w / 2 - 1.3, w / 2 - 0.9, -6.9, 2.1, 0.019, '#ff8a2a');
  for (const [x, f] of [[-w / 2 + 0.03, 'e'], [w / 2 - 0.03, 'w']] as const) for (const tz of [-4.2, -0.6, 3.0]) k.pane(x, h - 0.35, tz, 1.0, 0.7, f, '#20262a');

  // the people: Bev behind the counter, a woman folding, and the man asleep by the window (sitting up, chin down)
  k.person(new Rng('laundry-bev'), 2.55, 6.65, 0, true, 0.8);
  k.person(new Rng('laundry-folder'), 1.05, -0.8, -Math.PI / 2, false, 1);
  k.col.solid(1.05, -0.8, 0.45, 0.45);
  // ROOMS2: asleep on a chair he dragged out, waiting on a dryer that finished an hour ago
  foldingChair(k, -2.12, 5.7, 'e', '#35764a'); k.col.solid(-2.1, 5.7, 0.45, 0.45);
  if (!k.phone) k.sit(new Rng('laundry-sleeper'), -2.1, 5.7, Math.PI / 2, 0.465, true);

  let a_ = 0, s = 0, sl = 0, washes = 0;
  const spots: Spot[] = [
    { id: 'exit', kind: 'exit', x: 0, z: d / 2 - 0.7, r: 1.3, label: 'Leave' },
    { id: 'wash', kind: 'use', x: -2.55, z: -0.4, r: 1.5, label: `Wash your clothes ($${WASH.price}, an hour)`, use: (a) => {
      if (!a.spend(WASH.price)) { a.say(`Wash and dry is $${WASH.price}. You smell it over and decide it can wait.`); return; }
      const clean = a.launder();
      a.say(clean
        ? 'An hour in a paper robe of your own dignity. You walk out smelling of "mountain". Whoever was looking for you was not looking for that.'
        : washes++ % 2 ? 'An hour. Everything is warm, and you are one sock short.' : 'An hour. Clean clothes, still warm. You feel briefly like a person with a plan.');
      a.wait(WASH.hours);
    } },
    { id: 'soap', kind: 'use', x: 2.75, z: 4.2, r: 0.9, label: `Buy a box of soap ($${SOAP.price})`, use: (a) => a.say(a.spend(SOAP.price) ? 'The box drops, turns sideways and stays in the machine. You shake it. Bev watches you shake it.' : `Soap is $${SOAP.price}. Water is nearly free.`) },
    { id: 'attendant', kind: 'use', x: 2.45, z: 5.0, r: 1.1, label: 'Talk to the attendant', use: (a) => a.say(ATTEND[a_++ % ATTEND.length]) },
    { id: 'socks', kind: 'use', x: -2.0, z: -7.4, r: 1.2, label: 'Read the lost sock board', use: (a) => a.say(SOCKS[s++ % SOCKS.length]) },
    { id: 'clock', kind: 'use', x: 0.35, z: -7.4, r: 1.0, label: 'Check the clock', use: (a) => a.say('The clock says twenty to three. It said twenty to three yesterday. Somebody has set their whole life by it.') },
    { id: 'sleeper', kind: 'use', x: -1.35, z: 5.7, r: 0.8, label: 'Wake the man by the window', use: (a) => a.say(SLEEPER[sl++ % SLEEPER.length]) },
  ];

  const group = k.finish(deps.materials);
  const loads = new THREE.InstancedMesh(load(new Rng('inside3-load')), basic({ vertexColors: true }), drums.length);
  loads.name = 'drums'; loads.frustumCulled = false;
  const o = new THREE.Object3D(); o.rotation.order = 'YXZ';
  const spin = (t: number): void => {
    drums.forEach((dr, i) => {
      // a washer rests now and then and turns back the other way
      const turn = dr.speed && Math.abs(dr.speed) > 3 ? Math.sin(t * 0.28 + i) * dr.speed * 3.2 : dr.speed * t;
      o.position.set(dr.x, dr.y, dr.z); o.rotation.set(0, dr.yaw, turn + i * 1.3); o.scale.setScalar(dr.s); o.updateMatrix();
      loads.setMatrixAt(i, o.matrix);
    });
    loads.instanceMatrix.needsUpdate = true;
  };
  spin(0); group.add(loads);

  return {
    id: 'shop:laundry', group, spawn: { x: 0, z: d / 2 - 2.3, heading: 0 }, dancers: 0, spots,
    camera: { minX: -w / 2, maxX: w / 2, minZ: -d / 2, maxZ: d / 2, ceil: h, dist: 2.8, height: 2.4, look: 1.25, fov: 66, blockers: k.blockers },
    update(t) { k.idle(t); spin(t); },
  };
}
