/**
 * CLUBROOM: the look of AFTERSLOTH, a small Brooklyn basement: brick and concrete, ducts and pipes, a plywood booth with two
 * direct-drive turntables and a mixer, speaker stacks, a mirror ball, a bar, a red bulb by the door. Everything static goes
 * into the shop kit's merged meshes with the light baked into the vertex colours; the few things that move are one small mesh
 * each. The room's point lights are for the people (lit materials); they sit in the room's group, so they are off outside.
 * Invented parties and names only; all drawn here.
 */
import * as THREE from 'three';
import { Rng } from '@/core/Rng';
import type { RoomCamSpec } from '@/core/RoomCamera';
import { INTERIORS } from './defs';
import type { Beat, RoomDeps } from './rooms';
import { ShopKit } from './shops/kit';
import { uvOf, type AtlasDef, type Panel } from './shops/atlas';
import { disc, ring } from './shops/extra';
import { bakeLight, cone, rod, skin, tape, type Foot, type Lamp } from './shops/retailParts';
import { handLetter, signLetter } from './shops/handLetters';

const art = (w: number, h: number, paint: (g: CanvasRenderingContext2D, w: number, h: number) => void): Panel => ({ kind: 'art', w, h, paint });
const seeded = (seed: number): (() => number) => { let s = seed * 977 + 13; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; };

/** speckle and blotches that stay inside the panel, so a repeat shows no seam */
function grime(g: CanvasRenderingContext2D, w: number, h: number, rnd: () => number, n: number, dark = 0.16): void {
  for (let i = 0; i < n; i++) {
    const r = 1 + rnd() * rnd() * 22, x = r + rnd() * (w - 2 * r), y = r + rnd() * (h - 2 * r);
    g.fillStyle = rnd() < 0.7 ? `rgba(12,8,8,${(rnd() * dark).toFixed(3)})` : `rgba(230,220,210,${(rnd() * 0.07).toFixed(3)})`;
    g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
  }
}

const poster = (top: string, mid: string, foot: string, bg: string, fg: string, seed: number): Panel => art(96, 136, (g, w, h) => {
  g.fillStyle = bg; g.fillRect(0, 0, w, h);
  g.fillStyle = fg; g.globalAlpha = 0.55;
  if (seed % 3 === 0) for (let i = 0; i < 6; i++) { g.beginPath(); g.arc(w / 2, h * 0.56, 34 - i * 6, 0, 7); g.lineWidth = 2; g.strokeStyle = fg; g.stroke(); }
  else if (seed % 3 === 1) for (let i = 0; i < 7; i++) g.fillRect(8, h * 0.4 + i * 8, w - 16 - i * 7, 4);
  else { g.beginPath(); g.moveTo(w / 2, h * 0.36); g.lineTo(w - 14, h * 0.76); g.lineTo(14, h * 0.76); g.fill(); }
  g.globalAlpha = 1;
  signLetter(g, top, w / 2, h * 0.16, h * 0.13, fg, bg, 'rgba(0,0,0,0.5)', w - 8);
  handLetter(g, mid, w / 2, h * 0.3, h * 0.07, { color: fg, maxW: w - 10, jitter: 0.03, seed });
  handLetter(g, foot, w / 2, h * 0.9, h * 0.065, { color: fg, maxW: w - 10, jitter: 0.03, seed: seed + 5 });
});

const sticker = (word: string, bg: string, fg: string, seed: number): Panel => art(96, 48, (g, w, h) => {
  g.fillStyle = bg; g.fillRect(0, 0, w, h); g.strokeStyle = fg; g.lineWidth = 3; g.strokeRect(3, 3, w - 6, h - 6);
  handLetter(g, word, w / 2, h / 2, h * 0.42, { color: fg, maxW: w - 14, jitter: 0.06, weight: 0.16, seed });
});

export const CLUB_ATLAS: AtlasDef = {
  name: 'clubroom',
  panels: {
    brick: art(256, 256, (g, w, h) => {
      const rnd = seeded(3);
      g.fillStyle = '#8d8078'; g.fillRect(0, 0, w, h);
      for (let r = 0; r < 16; r++) for (let c = -1; c < 4; c++) {
        const x = c * 64 + (r % 2) * 32, y = r * 16;
        const col = ['#8e4636', '#7b3a2f', '#9a5440', '#6e342c', '#854032', '#5e3029'][Math.floor(rnd() * 6)];
        // the brick cut by the right edge comes back on the left
        for (const sx of [x, x + 256]) { g.fillStyle = col; g.fillRect(sx + 1.5, y + 1.5, 61, 13); g.fillStyle = 'rgba(255,230,210,0.12)'; g.fillRect(sx + 1.5, y + 1.5, 61, 2); g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(sx + 1.5, y + 12.5, 61, 2); }
      }
      grime(g, w, h, rnd, 260, 0.22);
    }),
    concrete: art(256, 256, (g, w, h) => {
      const rnd = seeded(9);
      g.fillStyle = '#6f6c72'; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 2600; i++) { g.fillStyle = rnd() < 0.5 ? `rgba(20,16,20,${(rnd() * 0.22).toFixed(3)})` : `rgba(222,214,206,${(rnd() * 0.1).toFixed(3)})`; g.fillRect(rnd() * (w - 2), rnd() * (h - 2), 1 + rnd() * 1.6, 1 + rnd() * 1.6); }
      grime(g, w, h, rnd, 60, 0.05);
      g.strokeStyle = 'rgba(20,16,18,0.45)'; g.lineWidth = 1;
      for (let k = 0; k < 3; k++) { let x = 30 + rnd() * 190, y = 30 + rnd() * 100; g.beginPath(); g.moveTo(x, y); for (let i = 0; i < 9; i++) { x += rnd() * 16 - 7; y += rnd() * 13; g.lineTo(x, y); } g.stroke(); }
    }),
    sign: art(512, 128, (g, w, h) => {
      g.fillStyle = '#140d18'; g.fillRect(0, 0, w, h);
      const tube = (draw: () => void, color: string): void => {
        g.lineCap = 'round'; g.lineJoin = 'round';
        g.strokeStyle = color; g.globalAlpha = 0.28; g.lineWidth = 14; g.beginPath(); draw(); g.stroke();
        g.globalAlpha = 1; g.lineWidth = 5; g.beginPath(); draw(); g.stroke();
        g.strokeStyle = '#fff6fb'; g.lineWidth = 1.6; g.beginPath(); draw(); g.stroke();
      };
      // our own sloth, hanging from a branch by both arms
      tube(() => { g.moveTo(10, 20); g.lineTo(122, 16); }, '#3df2a0');
      tube(() => { g.moveTo(34, 20); g.quadraticCurveTo(30, 60, 50, 74); g.moveTo(98, 18); g.quadraticCurveTo(100, 56, 82, 74); g.moveTo(50, 72); g.quadraticCurveTo(36, 114, 70, 112); g.quadraticCurveTo(100, 112, 86, 76); }, '#ffb347');
      tube(() => { g.ellipse(66, 62, 22, 19, 0, 0, 7); g.moveTo(53, 58); g.lineTo(61, 62); g.moveTo(79, 58); g.lineTo(71, 62); g.moveTo(62, 72); g.quadraticCurveTo(66, 75, 70, 72); }, '#ffb347');
      g.shadowColor = '#ff2d95'; g.shadowBlur = 18;
      signLetter(g, 'AFTERSLOTH', 320, 56, 60, '#ff5cb0', '#ffe3f2', '#6a0f3c', 350);
      g.shadowBlur = 0;
      handLetter(g, 'SLOW IS A TEMPO', 320, 108, 17, { color: '#59e6ff', maxW: 330, jitter: 0.02, seed: 4 });
    }),
    ply: art(256, 128, (g, w, h) => {
      const rnd = seeded(17);
      g.fillStyle = '#a27a4c'; g.fillRect(0, 0, w, h);
      for (let y = 3; y < h; y += 5) { g.strokeStyle = `rgba(80,48,22,${0.18 + rnd() * 0.3})`; g.lineWidth = 1 + rnd(); g.beginPath(); g.moveTo(0, y); for (let x = 32; x <= w; x += 32) g.lineTo(x, y + (x < w ? rnd() * 4 - 2 : 0)); g.stroke(); }
      grime(g, w, h, rnd, 130, 0.25);
      g.strokeStyle = 'rgba(240,222,190,0.55)'; g.lineWidth = 1.4; for (let i = 0; i < 26; i++) { const x = 8 + rnd() * 220, y = 74 + rnd() * 48; g.beginPath(); g.moveTo(x, y); g.lineTo(x + rnd() * 26 - 6, y + rnd() * 7 - 3); g.stroke(); }
    }),
    perf: art(128, 128, (g, w, h) => {
      g.fillStyle = '#8b8f96'; g.fillRect(0, 0, w, h);
      for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { g.fillStyle = '#17121c'; g.beginPath(); g.arc(8 + x * 16, 8 + y * 16, 4.6, 0, 7); g.fill(); }
    }),
    grille: art(128, 128, (g, w, h) => {
      g.fillStyle = '#141316'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#343238'; for (let y = 2; y < h; y += 6) for (let x = 2; x < w; x += 6) g.fillRect(x + ((y / 6) % 2) * 3, y, 2, 2);
    }),
    p1: poster('NAP RAVE', 'BRING A PILLOW', 'BASEMENT', '#e9e0c4', '#2a2440', 3),
    p2: poster('SLOW DUB', 'EVERY MONDAY', '$5 OR A SNACK', '#d8457f', '#fff2e6', 4),
    p3: poster('LAST TRAIN', 'TILL IT COMES', 'NO LIST', '#1f4f9e', '#f4efdd', 5),
    p4: poster('THE DAMP', 'ALL NIGHT', 'WEAR SOCKS', '#e8b13a', '#231a12', 6),
    p5: poster('PIPE ROOM', 'LIVE MACHINES', 'SAT LATE', '#173f36', '#9dffc4', 7),
    drinks: art(192, 144, (g, w, h) => {
      g.fillStyle = '#1c2420'; g.fillRect(0, 0, w, h); g.strokeStyle = '#8a6a42'; g.lineWidth = 7; g.strokeRect(3.5, 3.5, w - 7, h - 7);
      for (const [i, l] of ['DRINKS $6', 'WATER  FREE', 'BEER  COLD-ISH', 'GIN AND HOPE', 'CASH ONLY'].entries()) handLetter(g, l, w / 2, 26 + i * 24, i ? 13 : 18, { color: i ? '#d9d2bc' : '#ffd23f', maxW: w - 28, jitter: 0.05, seed: 30 + i });
    }),
    exit: art(96, 40, (g, w, h) => { g.fillStyle = '#14703c'; g.fillRect(0, 0, w, h); handLetter(g, 'EXIT', w / 2, h / 2, 24, { color: '#ffffff', weight: 0.16, maxW: w - 16 }); }),
    screen: art(96, 48, (g, w, h) => {
      g.fillStyle = '#071218'; g.fillRect(0, 0, w, h);
      const rnd = seeded(5);
      for (let x = 4; x < w - 4; x += 3) { const a = 3 + rnd() * 14 * (0.5 + 0.5 * Math.sin(x / 9)); g.fillStyle = x < w * 0.45 ? '#2f7f9e' : '#6ff0ff'; g.fillRect(x, 26 - a, 2, a * 2); }
      g.fillStyle = '#ff5a4a'; g.fillRect(w * 0.45, 4, 2, h - 8);
    }),
    s1: sticker('STAY DAMP', '#f4efdd', '#7a1f4a', 41),
    s2: sticker('NAP RAVE', '#111111', '#8dff9a', 42),
    s3: sticker('SLOW DOWN', '#ffd23f', '#1d1a17', 43),
    s4: sticker('BASS IS HOME', '#2b6c9e', '#ffffff', 44),
    s5: sticker('NO PHOTOS', '#e0447c', '#fff6ea', 45),
  },
};

const uvOfClub = (key: string): [number, number, number, number] => uvOf(CLUB_ATLAS, key);

// ------------------------------------------------------------------ small pieces

type P = [number, number, number];
const TAU = Math.PI * 2;
/** the middle of each turntable, either side of the mixer; the platter top is the height Los's hands were fitted to */
export const DECK_X = 0.56, DECK_Z = -5.55, DECK_TOP_Y = 1.357, TABLE_Y = 1.295;
const BALL: P = [0, 3.35, -1.2];

/** a turntable without its record (the record is a mesh of its own, it turns); `s` is the side of the booth, -1 or 1 */
function deck(k: ShopKit, x: number, s: number): void {
  const z = DECK_Z, y = TABLE_Y;
  for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) k.cyl(x + dx * 0.2, z + dz * 0.155, 0.025, y, y + 0.014, '#17171a', 8);
  k.box(x, y + 0.01, z, 0.47, 0.032, 0.38, '#b9bdc4'); k.box(x, y + 0.042, z, 0.455, 0.004, 0.365, '#d5d8de');
  k.cyl(x - s * 0.025, z, 0.172, y + 0.046, y + 0.058, '#8f939a', 24);
  for (let i = 0; i < 36; i++) { const a = (i / 36) * TAU; k.box(x - s * 0.025 + Math.sin(a) * 0.168, y + 0.058, z + Math.cos(a) * 0.168, 0.008, 0.001, 0.008, '#f4f6fa', true); }
  // the arm: its seat on the outer back corner, the head resting on the record
  const px = x + s * 0.185, pz = z + 0.115;
  k.cyl(px, pz, 0.036, y + 0.046, y + 0.07, '#55595f', 10); k.cyl(px, pz, 0.012, y + 0.07, y + 0.104, '#e4e6e8', 6);
  rod(k, [px, y + 0.1, pz], [px - s * 0.01, y + 0.096, pz - 0.11], 0.009, '#eef0f4'); rod(k, [px - s * 0.01, y + 0.096, pz - 0.11], [px - s * 0.07, y + 0.08, pz - 0.175], 0.009, '#eef0f4');
  k.box(px - s * 0.075, y + 0.068, pz - 0.182, 0.024, 0.016, 0.034, '#1b1b1f');
  rod(k, [px, y + 0.1, pz], [px + s * 0.012, y + 0.1, pz + 0.045], 0.02, '#6b7075');
  // pitch fader by the near outer edge, start button, the little strobe lamp
  k.box(x + s * 0.212, y + 0.046, z - 0.055, 0.012, 0.002, 0.13, '#17171a'); k.box(x + s * 0.212, y + 0.048, z - 0.07, 0.03, 0.014, 0.016, '#f4f6fa');
  k.box(x + s * 0.19, y + 0.046, z - 0.155, 0.05, 0.008, 0.035, '#3a3d44'); k.box(x + s * 0.19, y + 0.054, z - 0.155, 0.01, 0.001, 0.01, '#8dff9a', true);
  k.cyl(x - s * 0.2, z - 0.15, 0.016, y + 0.046, y + 0.07, '#e9e9e9', 8); k.box(x - s * 0.2, y + 0.07, z - 0.15, 0.014, 0.008, 0.014, '#ff3b30', true);
}

/** what turns: a record, or a slipmat of no brand with a seven-inch on it */
function record(seven: boolean): THREE.BufferGeometry {
  const pos: number[] = [], col: number[] = [], c = new THREE.Color();
  const band = (r0: number, r1: number, y: number, color: (a: number) => string, n = 36): void => {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU, b = ((i + 1) / n) * TAU;
      const p = (r: number, g: number): P => [Math.sin(g) * r, y, Math.cos(g) * r];
      c.set(color(i / n));
      const q = [p(r0, a), p(r1, a), p(r1, b), p(r0, a), p(r1, b), p(r0, b)];
      for (const v of q) { pos.push(...v); col.push(c.r, c.g, c.b); }
    }
  };
  /** grooves with the two wedges of light a record catches, which is how it is seen to turn */
  const groove = (base: string, lit: string) => (u: number): string => (Math.abs(((u * 2) % 1) - 0.5) < 0.09 ? lit : base);
  if (seven) {
    band(0.02, 0.157, 0, (u) => (Math.floor(u * 12) % 2 ? '#e2702f' : '#27505c'));
    band(0.13, 0.142, 0.0002, () => '#efe3c2');
    band(0.045, 0.092, 0.002, groove('#141318', '#4a4852')); band(0.066, 0.069, 0.0022, () => '#34323a');
    band(0.006, 0.045, 0.003, (u) => (u < 0.18 ? '#20242c' : '#f2c53d'));
  } else {
    band(0.05, 0.157, 0, groove('#121116', '#46444f'));
    for (const r of [0.072, 0.096, 0.12, 0.142]) band(r, r + 0.0025, 0.0003, groove('#2c2a32', '#6a6774'));
    band(0.006, 0.05, 0.001, (u) => (u < 0.14 ? '#f4efdd' : u < 0.5 ? '#e0447c' : '#c8336a'));
  }
  band(0, 0.006, 0.004, () => '#e9e9e9', 8);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return g;
}

function mixer(k: ShopKit): void {
  const y = TABLE_Y, z = DECK_Z;
  k.box(0, y, z, 0.36, 0.07, 0.4, '#25262c'); k.box(0, y + 0.07, z, 0.336, 0.004, 0.376, '#4a4e57');
  for (const x of [-0.175, 0.175]) k.box(x, y, z, 0.012, 0.076, 0.41, '#9a9ea6');
  // three rows of knobs toward the floor side, two channel faders and the cross fader toward the DJ
  for (let c = 0; c < 4; c++) for (let r = 0; r < 3; r++) { const kx = c < 2 ? -0.135 + c * 0.055 : 0.08 + (c - 2) * 0.055, kz = z + 0.15 - r * 0.055; k.cyl(kx, kz, 0.017, y + 0.074, y + 0.102, r === 2 ? '#e63946' : '#d7dade', 8); k.box(kx, y + 0.102, kz - 0.008, 0.003, 0.001, 0.014, '#111114'); }
  for (const x of [-0.085, 0.085]) { k.box(x, y + 0.074, z - 0.06, 0.008, 0.002, 0.12, '#0b0b0d'); k.box(x, y + 0.075, z - 0.04 - x * 0.25, 0.04, 0.022, 0.02, '#f4f6fa'); }
  k.box(0, y + 0.074, z - 0.16, 0.14, 0.002, 0.01, '#0b0b0d'); k.box(-0.02, y + 0.075, z - 0.16, 0.022, 0.02, 0.036, '#f4f6fa');
}

function speakerStack(k: ShopKit, x: number): void {
  const z = -6.4, face = z + 0.351;
  const cab = (y: number, w: number, h: number, d: number): void => { k.box(x, y, z + (d - 0.7) / 2, w, h, d, '#1c1b20'); for (const s of [-1, 1]) { k.box(x + s * (w / 2 - 0.025), y + 0.015, face - 0.001, 0.035, h - 0.03, 0.012, '#4a4850'); } };
  cab(0.35, 0.9, 0.82, 0.7); cab(1.18, 0.82, 0.68, 0.7); cab(1.87, 0.66, 0.36, 0.7);
  const cone_ = (y: number, r: number): void => { disc(k, x, y, face + 0.008, r, 's', '#5a5860', 18); disc(k, x, y, face + 0.012, r * 0.88, 's', '#0d0d10', 18); ring(k, x, y, face + 0.016, r * 0.3, r * 0.7, 's', '#2a2930', 18); disc(k, x, y, face + 0.02, r * 0.3, 's', '#77757e', 12); };
  cone_(0.76, 0.33); cone_(1.52, 0.27);
  k.box(x, 1.95, face - 0.004, 0.46, 0.2, 0.012, '#08080a'); for (let i = -2; i <= 2; i++) k.box(x + i * 0.085, 1.95, face + 0.004, 0.012, 0.2, 0.006, '#55535c');
  k.box(x + 0.26, 2.19, face + 0.002, 0.018, 0.018, 0.004, '#3dff8a', true);
}

/** a bottle: body, shoulder, neck, label, cap */
function bottle(k: ShopKit, rng: Rng, x: number, y: number, z: number): void {
  const col = rng.pick(['#2f8f5a', '#b06a22', '#7a1f30', '#d7e2e6', '#3a6ea8', '#8a5a2c', '#2d4a33']);
  const h = rng.range(0.19, 0.27), r = rng.range(0.032, 0.046);
  cone(k, x, z, y, r, y + h * 0.62, r, col, 8, 1.15); cone(k, x, z, y + h * 0.62, r, y + h * 0.75, r * 0.34, col, 8, 1.3); cone(k, x, z, y + h * 0.75, r * 0.34, y + h, r * 0.3, col, 8, 1.1);
  cone(k, x, z, y + h * 0.18, r + 0.002, y + h * 0.46, r + 0.002, rng.pick(['#efe6cc', '#e9e9e9', '#1d1a17', '#d9a441', '#c8473a']), 8, 1.1);
  k.cyl(x, z, r * 0.36, y + h, y + h + 0.022, '#c9a14a', 6);
}

function couch(k: ShopKit, rng: Rng, x: number, z: number): void {
  const col = z > 1 ? '#6b2f3c' : '#4a2b5c', cush = z > 1 ? '#83394a' : '#5d3672';
  k.box(x, 0.06, z, 0.86, 0.24, 2.0, col); k.box(x - 0.33, 0.3, z, 0.2, 0.62, 2.0, col);
  for (const s of [-0.93, 0.93]) k.box(x + 0.02, 0.3, z + s, 0.82, 0.3, 0.14, col);
  for (const s of [-0.43, 0.43]) { k.box(x + 0.1, 0.3, z + s, 0.66, 0.15, 0.82, cush); k.box(x - 0.18, 0.45, z + s, 0.16, 0.38, 0.8, cush); }
  for (const s of [-0.9, 0.9]) k.cyl(x + 0.34, z + s, 0.03, 0, 0.06, '#1b1b1f', 6);
  k.box(x - 0.02, 0.45, z + rng.range(-0.6, 0.6), 0.28, 0.1, 0.34, '#c9a227');
}

function barCounter(k: ShopKit, rng: Rng, W: number): void {
  // CLUB2: out from the wall far enough for somebody to work behind it
  const x = W / 2 - 1.2, z = 1.4;
  k.box(x, 0, z, 0.7, 1.02, 6, '#2a1b16');
  for (let i = 0; i < 30; i++) k.box(x - 0.36, 0.1, z - 2.9 + i * 0.2, 0.02, 0.86, 0.185, rng.pick(['#6d4a2d', '#5c3d26', '#7a5434']));
  k.box(x - 0.04, 1.02, z, 0.9, 0.055, 6.12, '#a5713f'); k.box(x - 0.47, 1.028, z, 0.03, 0.04, 6.12, '#d9b25a');
  rod(k, [x - 0.48, 0.2, z - 2.9], [x - 0.48, 0.2, z + 2.9], 0.045, '#b8933f'); for (const s of [-2.6, 0, 2.6]) rod(k, [x - 0.36, 0.2, z + s], [x - 0.48, 0.2, z + s], 0.03, '#8a6c2c');
  // on the counter: taps, glasses, a tip jar
  k.box(x - 0.05, 1.075, 3.2, 0.14, 0.05, 0.5, '#8d9294'); for (let i = 0; i < 3; i++) { k.cyl(x - 0.05, 3.04 + i * 0.16, 0.022, 1.12, 1.34, '#c9ccd0', 6); k.box(x - 0.05, 1.34, 3.04 + i * 0.16, 0.035, 0.09, 0.035, ['#e63946', '#f4efdd', '#2ec4b6'][i]); }
  for (let i = 0; i < 7; i++) k.cyl(x - 0.15 + rng.range(-0.05, 0.1), -1.2 + i * 0.62, 0.033, 1.075, 1.17, rng.pick(['#9fc4cc', '#c9e0e4', '#d9a441']), 8);
  k.cyl(x - 0.2, 0.4, 0.06, 1.075, 1.23, '#8fb6bf', 10); k.cyl(x - 0.2, 0.4, 0.05, 1.08, 1.13, '#6f8f4a', 10);
  // the back wall: a dark mirror, two shelves of bottles with a warm strip under each
  const bx = W / 2 - 0.13;
  k.box(W / 2 - 0.02, 1.2, 1.4, 0.02, 1.35, 5.6, '#2c2e45');
  for (let i = 0; i < 5; i++) k.box(W / 2 - 0.032, 1.22, -0.9 + i * 1.15, 0.006, 1.3, 0.04, '#6a6f9a', true);
  for (const y of [1.36, 1.9]) {
    k.box(bx - 0.02, y, 1.4, 0.24, 0.035, 5.7, '#3b261a'); k.box(bx - 0.13, y - 0.012, 1.4, 0.012, 0.012, 5.6, '#ffc46a', true);
    for (let v = -1.3; v < 4.15; v += rng.range(0.14, 0.2)) bottle(k, rng, bx - 0.04, y + 0.035, v);
  }
  for (const s of [3.45, 4.1]) { k.cyl(x - 0.72, s, 0.17, 0.72, 0.79, '#7a2f2f', 12); k.cyl(x - 0.72, s, 0.035, 0.03, 0.72, '#8d9294', 8); k.cyl(x - 0.72, s, 0.17, 0, 0.03, '#3a3d42', 12); k.col.solid(x - 0.72, s, 0.3, 0.3); }
}

// ------------------------------------------------------------------ light and what moves

/** a soft round spot, made without a canvas */
function softDisc(): THREE.DataTexture {
  const n = 32, data = new Uint8Array(n * n * 4);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const d = Math.hypot(x + 0.5 - n / 2, y + 0.5 - n / 2) / (n / 2), v = Math.round(255 * Math.max(0, 1 - d) ** 1.6);
    data.set([v, v, v, 255], (y * n + x) * 4);
  }
  const t = new THREE.DataTexture(data, n, n); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearFilter; t.needsUpdate = true;
  return t;
}

const glow = (map: THREE.Texture | null, opacity: number): THREE.MeshBasicMaterial =>
  new THREE.MeshBasicMaterial({ map, vertexColors: true, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, side: THREE.DoubleSide });

/** `quads` rectangles whose corners and colours are rewritten as they move */
class Quads {
  readonly mesh: THREE.Mesh;
  private readonly p: Float32Array; private readonly c: Float32Array;
  constructor(quads: number, mat: THREE.Material, name: string) {
    this.p = new Float32Array(quads * 12); this.c = new Float32Array(quads * 12);
    const g = new THREE.BufferGeometry(), uv = new Float32Array(quads * 8), ix: number[] = [];
    for (let i = 0; i < quads; i++) { uv.set([0, 0, 1, 0, 1, 1, 0, 1], i * 8); const b = i * 4; ix.push(b, b + 1, b + 2, b, b + 2, b + 3); }
    g.setAttribute('position', new THREE.BufferAttribute(this.p, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('color', new THREE.BufferAttribute(this.c, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(ix);
    this.mesh = new THREE.Mesh(g, mat); this.mesh.name = name; this.mesh.frustumCulled = false;
  }
  /** corners round the quad from `o - u - v`; one colour, or `far` for the second pair of corners */
  set(i: number, o: P, u: P, v: P, color: THREE.Color, far: THREE.Color = color): void {
    const at = (j: number, a: number, b: number, col: THREE.Color): void => {
      const k = i * 12 + j * 3;
      for (let n = 0; n < 3; n++) this.p[k + n] = o[n] + u[n] * a + v[n] * b;
      this.c[k] = col.r; this.c[k + 1] = col.g; this.c[k + 2] = col.b;
    };
    at(0, -1, -1, color); at(1, 1, -1, color); at(2, 1, 1, far); at(3, -1, 1, far);
  }
  done(): void { this.mesh.geometry.getAttribute('position').needsUpdate = true; this.mesh.geometry.getAttribute('color').needsUpdate = true; }
}

const HUES = ['#ff2d95', '#00d4ff', '#9b5de5', '#ffb020'];
const CANS: P[] = [[-4.4, 3.72, -4.1], [-1.9, 3.72, -4.1], [1.9, 3.72, -4.1], [4.4, 3.72, -4.1]];

export interface ClubDress { group: THREE.Group; kit: ShopKit; camera: RoomCamSpec; update(t: number, beat: Beat): void }

export function dressClub(deps: RoomDeps): ClubDress {
  const def = INTERIORS.club; const { w: W, d: D, h: H } = def;
  const hx = W / 2, hz = D / 2;
  const k = new ShopKit('club', deps, def.origin, CLUB_ATLAS);
  const rng = new Rng('clubroom');
  k.solid.dim = 1; k.art.dim = 1;
  k.col.walls(W, D);
  const feet: Foot[] = [];
  const solid = (x: number, z: number, sx: number, sz: number, top: number): void => { feet.push({ x, z, w: sx, d: sz }); k.col.solid(x, z, sx, sz); if (top > 1.3) k.blockers.push({ x, z, w: sx, d: sz, top }); };

  // ---- the shell: brick all round, a painted concrete floor, a black ceiling with its joists
  skin(k, CLUB_ATLAS, 'concrete', [-hx, 0, hz], [W, 0, 0], [0, 0, -D], 3, 4);
  for (const [o, u] of [[[-hx, 0, -hz], [W, 0, 0]], [[hx, 0, hz], [-W, 0, 0]], [[-hx, 0, hz], [0, 0, -D]], [[hx, 0, -hz], [0, 0, D]]] as Array<[P, P]>) {
    skin(k, CLUB_ATLAS, 'brick', o, u, [0, H, 0], 1.45, 2);
    const l = Math.hypot(...u), inX = -u[2] / l, inZ = u[0] / l;
    const along = (y: number, t: number, out: number, color: string): void => k.box(o[0] + u[0] / 2 + inX * out, y, o[2] + u[2] / 2 + inZ * out, Math.abs(u[0]) || t, 0.14, Math.abs(u[2]) || t, color);
    along(0, 0.06, 0.03, '#2c2a30');
  }
  k.flat(0, H, 0, W, D, '#24222a', false);
  for (let z = -hz + 1; z < hz; z += 1.75) k.box(0, H - 0.2, z, W, 0.2, 0.16, '#3a2a20');
  // ducts and pipes under the joists
  const duct = (x: number, z: number, sx: number, sz: number): void => {
    k.box(x, H - 0.55, z, sx, 0.34, sz, '#8b8f96');
    const long = Math.max(sx, sz), n = Math.floor(long / 1.2);
    for (let i = 0; i <= n; i++) { const a = -long / 2 + 0.1 + (i * (long - 0.2)) / n; k.box(x + (sx > sz ? a : 0), H - 0.57, z + (sx > sz ? 0 : a), sx > sz ? 0.06 : sx + 0.04, 0.38, sx > sz ? sz + 0.04 : 0.06, '#6a6e76'); }
  };
  duct(0, 2.4, W - 0.2, 0.5); duct(-6.2, -1.2, 0.46, 6.6);
  for (const [z, t, col] of [[0.5, 0.09, '#8e2f26'], [4.6, 0.12, '#55585e'], [4.85, 0.07, '#b06a3a'], [-3.0, 0.07, '#55585e']] as const) { rod(k, [-hx, H - 0.3, z], [hx, H - 0.3, z], t, col); for (let x = -7; x <= 7; x += 3.5) k.box(x, H - 0.36, z, 0.05, t + 0.06, t + 0.03, '#2a2c30'); }
  for (const x of [-hx + 0.09, -hx + 0.24]) rod(k, [x, 0.14, -4.4], [x, H - 0.3, -4.4], 0.08, '#5a5d63');
  k.cyl(-hx + 0.16, -4.4, 0.09, 1.2, 1.32, '#8e2f26', 8);

  // ---- the riser: plywood face, a scuffed black top, small lamps along its edge
  k.box(0, 0, -5.7, 6.96, 0.33, 2.36, '#2a1f19'); k.flat(0, 0.35, -5.7, 7, 2.4, '#3a3138');
  skin(k, CLUB_ATLAS, 'ply', [-3.5, 0, -4.495], [7, 0, 0], [0, 0.35, 0], 1.4, 2);
  k.box(0, 0.335, -4.5, 7, 0.022, 0.03, '#b9bdc4', true);
  for (let x = -3.2; x <= 3.21; x += 0.8) { k.box(x, 0.12, -4.485, 0.07, 0.05, 0.012, '#ffb46a', true); }
  tape(k, -1.2, -4.75, 0.9, Math.PI / 2, '#d9d4c4'); tape(k, 2.1, -4.7, 0.6, Math.PI / 2);

  // ---- the booth (same body and place as before: 3.2 by 0.8, its top at 1.3)
  const bz = -5.5, front = bz + 0.4;
  k.box(0, 0.35, bz, 3.16, 0.9, 0.76, '#1b171c'); k.box(0, 1.25, bz, 3.24, 0.045, 0.84, '#201c24');
  skin(k, CLUB_ATLAS, 'ply', [-1.6, 0.35, front + 0.001], [0.9, 0, 0], [0, 0.9, 0], 0.9, 2);
  skin(k, CLUB_ATLAS, 'ply', [0.7, 0.35, front + 0.001], [0.9, 0, 0], [0, 0.9, 0], 0.9, 2);
  skin(k, CLUB_ATLAS, 'perf', [-0.7, 0.35, front + 0.002], [1.4, 0, 0], [0, 0.9, 0], 0.45, 1);
  for (const [o, u] of [[[-1.6, 0.35, bz - 0.4], [0, 0, 0.8]], [[1.6, 0.35, front], [0, 0, -0.8]]] as Array<[P, P]>) skin(k, CLUB_ATLAS, 'ply', o, u, [0, 0.9, 0], 0.8, 1);
  for (const x of [-1.6, -0.7, 0.7, 1.6]) k.box(x, 0.35, front + 0.006, 0.035, 0.91, 0.016, '#b9bdc4');
  k.box(0, 1.245, front + 0.012, 3.24, 0.03, 0.016, '#c9ccd0'); k.box(0, 1.215, front + 0.014, 3.1, 0.014, 0.012, '#ff5cb0', true);
  const stick = (key: string, x: number, y: number, sw: number, tilt: number): void => {
    const c = Math.cos(tilt) * sw / 2, s = Math.sin(tilt) * sw / 2, c2 = -Math.sin(tilt) * sw / 4, s2 = Math.cos(tilt) * sw / 4, z = front + 0.014 + Math.abs(tilt) * 0.004;
    k.art.quad([x - c - c2, y - s - s2, z], [x + c - c2, y + s - s2, z], [x + c + c2, y + s + s2, z], [x - c + c2, y - s + s2, z], 0xffffff, 1.15, uvOfClub(key));
  };
  stick('s2', -1.32, 1.02, 0.36, 0.12); stick('s1', -0.95, 0.66, 0.34, -0.18); stick('s3', -1.22, 0.53, 0.28, 0.06); stick('s5', 0.98, 1.0, 0.33, -0.09); stick('s4', 1.3, 0.62, 0.42, 0.15);
  k.label('p1', 0.99, 0.65, front + 0.012, 0.3, 0.42, 's');

  // ---- on the booth
  deck(k, -DECK_X, -1); deck(k, DECK_X, 1); mixer(k);
  // an effects box with four pads and its screen
  k.box(-1.07, TABLE_Y, -5.56, 0.34, 0.055, 0.3, '#3a3f4a'); k.box(-1.07, TABLE_Y + 0.055, -5.56, 0.32, 0.004, 0.28, '#1d1f26');
  k.art.quad([-0.96, 1.36, -5.45], [-1.18, 1.36, -5.45], [-1.18, 1.36, -5.56], [-0.96, 1.36, -5.56], 0xffffff, 2, uvOfClub('screen'));
  for (let i = 0; i < 4; i++) k.box(-1.175 + i * 0.07, TABLE_Y + 0.058, -5.66, 0.045, 0.012, 0.045, HUES[i], true);
  for (let i = 0; i < 3; i++) k.cyl(-1.15 + i * 0.08, -5.605, 0.014, TABLE_Y + 0.058, TABLE_Y + 0.085, '#d7dade', 8);
  // the monitor, its face to the DJ
  { const x = -1.44, z = -5.38; k.box(x, TABLE_Y, z, 0.23, 0.36, 0.2, '#26242a'); disc(k, x, TABLE_Y + 0.13, z - 0.104, 0.086, 'n', '#0d0d10', 16); disc(k, x, TABLE_Y + 0.13, z - 0.109, 0.06, 'n', '#d9b43f', 16); disc(k, x, TABLE_Y + 0.13, z - 0.114, 0.022, 'n', '#17171a', 10); disc(k, x, TABLE_Y + 0.28, z - 0.104, 0.032, 'n', '#8d9294', 10); k.box(x + 0.08, TABLE_Y + 0.022, z - 0.103, 0.012, 0.012, 0.004, '#3dff8a', true); }
  // headphones, a drink, a can, a towel
  { const x = 1.0, z = -5.73, y = TABLE_Y;
    const arc: P[] = []; for (let i = 0; i <= 8; i++) { const a = (i / 8) * Math.PI; arc.push([x - Math.cos(a) * 0.075, y + 0.016 + Math.sin(a) * 0.008, z + Math.sin(a) * 0.09]); }
    for (let i = 0; i < 8; i++) rod(k, arc[i], arc[i + 1], 0.016, '#2c2d33');
    for (const s of [-0.075, 0.075]) { k.cyl(x + s, z - 0.004, 0.038, y, y + 0.028, '#1b1b1f', 12); k.cyl(x + s, z - 0.004, 0.022, y + 0.028, y + 0.036, '#8d9294', 12); } }
  k.cyl(1.27, -5.6, 0.037, TABLE_Y, TABLE_Y + 0.11, '#c9e0e4', 10); k.cyl(1.27, -5.6, 0.032, TABLE_Y + 0.11, TABLE_Y + 0.112, '#d9a441', 10); rod(k, [1.27, TABLE_Y + 0.07, -5.6], [1.3, TABLE_Y + 0.17, -5.62], 0.008, '#e63946');
  k.cyl(1.4, -5.73, 0.033, TABLE_Y, TABLE_Y + 0.12, '#2ec4b6', 10); k.cyl(1.4, -5.73, 0.027, TABLE_Y + 0.12, TABLE_Y + 0.126, '#d7dade', 10);
  for (let i = 0; i < 3; i++) k.box(-1.2 + i * 0.008, TABLE_Y + i * 0.014, -5.79, 0.3 - i * 0.01, 0.014, 0.16, i % 2 ? '#d9d4c4' : '#e9e6da'); k.box(-1.2, TABLE_Y + 0.043, -5.79, 0.05, 0.001, 0.15, '#2b6c9e');
  // the clip lamp: clamp, two joints, a tin shade and its bulb over the right deck
  k.box(1.5, TABLE_Y - 0.02, -5.34, 0.07, 0.07, 0.06, '#17171a');
  rod(k, [1.5, TABLE_Y + 0.03, -5.34], [1.46, 1.63, -5.3], 0.012, '#55585e'); rod(k, [1.46, 1.63, -5.3], [1.15, 1.71, -5.42], 0.012, '#55585e');
  cone(k, 1.12, -5.44, 1.65, 0.058, 1.73, 0.024, '#3a3d42', 10); k.ball(1.12, 1.655, -5.44, 0.022, '#fff0c0'); k.box(1.12, 1.649, -5.44, 0.06, 0.002, 0.06, '#ffe2a0', true);
  // cables: from the gear over the back edge and down to the floor, two along the riser to the stacks
  for (const [x, col] of [[-0.62, '#0d0d10'], [-0.05, '#b3261a'], [0.08, '#0d0d10'], [0.62, '#0d0d10'], [1.45, '#e9e2cd']] as const) {
    rod(k, [x, TABLE_Y + 0.02, -5.37], [x + 0.05, TABLE_Y + 0.012, -5.93], 0.012, col); rod(k, [x + 0.05, TABLE_Y + 0.012, -5.93], [x + 0.09, 0.85, -5.94], 0.012, col);
    rod(k, [x + 0.09, 0.85, -5.94], [x * 0.9, 0.36, -5.99], 0.012, col);
  }
  for (const s of [-1, 1]) { rod(k, [s * 0.4, 0.362, -5.99], [s * 1.7, 0.362, -6.75], 0.025, '#0d0d10'); rod(k, [s * 1.7, 0.362, -6.75], [s * 3.1, 0.362, -6.72], 0.025, '#0d0d10'); }
  // behind him: the record bag open with his crate
  { const x = 0.95, z = -6.68; k.box(x, 0.35, z, 0.46, 0.3, 0.34, '#2f4a3a'); k.box(x, 0.65, z - 0.19, 0.46, 0.2, 0.03, '#3b5c48'); k.box(x, 0.45, z + 0.175, 0.24, 0.16, 0.012, '#233a2d'); for (let i = 0; i < 9; i++) k.box(x, 0.55, z - 0.13 + i * 0.032, 0.32, 0.17 + rng.next() * 0.08, 0.012, rng.pick(['#d8d0bc', '#8a3f34', '#33506a', '#b08a3c', '#e6dfcb', '#1d1e24'])); rod(k, [x - 0.23, 0.62, z], [x - 0.33, 0.37, z + 0.1], 0.03, '#17171a'); }
  { const x = -0.95, z = -6.68; k.box(x, 0.35, z, 0.42, 0.27, 0.36, '#2b4f9e'); k.box(x, 0.52, z + 0.182, 0.18, 0.04, 0.004, '#0d0d10'); for (let i = 0; i < 10; i++) k.box(x, 0.45, z - 0.15 + i * 0.033, 0.34, 0.22 + rng.next() * 0.07, 0.012, rng.pick(['#d8d0bc', '#4a6247', '#6a4a6e', '#a8572e', '#2a2c30'])); }
  solid(0, bz, 3.2, 0.8, 1.3);

  // ---- speakers either side
  for (const x of [-3.4, 3.4]) { speakerStack(k, x); solid(x, -6.4, 0.9, 0.7, 2.25); }

  // ---- the sign over the DJ, posters on the brick
  k.box(0, 2.52, -hz + 0.03, 3.9, 1.04, 0.05, '#2a2230');
  k.art.quad([-1.88, 2.55, -hz + 0.062], [1.88, 2.55, -hz + 0.062], [1.88, 3.53, -hz + 0.062], [-1.88, 3.53, -hz + 0.062], 0xffffff, 2, uvOfClub('sign'));
  const paper = (key: string, x: number, y: number, z: number, f: 'n' | 's' | 'e' | 'w'): void => k.label(key, x, y, z, 0.62, 0.88, f, 1.05);
  paper('p3', -5.4, 1.9, -hz + 0.02, 's'); paper('p1', -4.7, 2.05, -hz + 0.022, 's'); paper('p5', 5.0, 1.95, -hz + 0.02, 's'); paper('p4', 5.8, 1.7, -hz + 0.021, 's');
  for (const [i, x] of [-6.2, -5.5, -4.8, -4.15, 3.2, 3.9].entries()) paper(`p${(i % 5) + 1}`, x, 1.7 + (i % 2) * 0.16, hz - 0.02 - i * 0.001, 'n');
  for (const [i, z] of [-4.2, -3.5, 4.4, 5.1].entries()) paper(`p${((i + 2) % 5) + 1}`, -hx + 0.02 + i * 0.001, 1.85 - (i % 2) * 0.14, z, 'e');

  // ---- the door, its red bulb, what hangs about it
  k.box(0, 0, hz - 0.04, 1.36, 2.36, 0.06, '#1b1b1f'); k.box(0, 0, hz - 0.085, 1.12, 2.22, 0.03, '#5a6068');
  for (const y of [0.28, 1.86]) k.box(0, y, hz - 0.105, 0.98, 0.05, 0.012, '#454a51');
  k.box(-0.4, 1.02, hz - 0.13, 0.05, 0.3, 0.05, '#c9ccd0');
  k.label('s2', 0.22, 1.55, hz - 0.102, 0.34, 0.17, 'n'); k.label('s4', -0.08, 1.3, hz - 0.104, 0.3, 0.15, 'n'); k.label('s5', 0.3, 1.02, hz - 0.102, 0.28, 0.14, 'n');
  k.label('exit', 0, 2.62, hz - 0.03, 0.56, 0.23, 'n', 2);
  k.box(-1.0, 2.35, hz - 0.07, 0.12, 0.05, 0.1, '#2a2c30'); k.ball(-1.0, 2.27, hz - 0.13, 0.085, '#ff2a1a'); k.box(-1.0, 2.25, hz - 0.13, 0.07, 0.07, 0.07, '#ff4a36', true);
  k.box(1.1, 0.35, hz - 0.12, 0.17, 0.5, 0.17, '#b3261a'); k.box(1.1, 0.85, hz - 0.12, 0.06, 0.09, 0.06, '#1b1b1f');
  k.box(1.9, 1.3, hz - 0.08, 0.42, 0.56, 0.12, '#6a6e76'); rod(k, [1.9, 1.86, hz - 0.06], [1.9, H - 0.3, hz - 0.06], 0.045, '#55585e');

  // ---- the bar, its board, couches and a low table
  barCounter(k, rng, W); solid(hx - 0.85, 1.4, 1.7, 6, 1.1);
  k.label('drinks', hx - 0.03, 2.05, -2.55, 1.15, 0.86, 'w', 1.1);
  for (const z of [-0.5, 2.3]) { couch(k, rng, -hx + 0.8, z); solid(-hx + 0.8, z, 0.9, 2.0, 0.9); }
  k.cyl(-hx + 1.0, 0.9, 0.28, 0.4, 0.45, '#5c3d26', 12); k.cyl(-hx + 1.0, 0.9, 0.04, 0, 0.4, '#3a3d42', 8); k.cyl(-hx + 0.95, 0.85, 0.035, 0.45, 0.56, '#c9e0e4', 8); k.cyl(-hx + 1.1, 1.0, 0.033, 0.45, 0.57, '#d9a441', 8);
  // an amp case and a crate in the far corners
  k.box(-6.2, 0, -6.45, 1.1, 0.62, 0.62, '#1c1b20'); for (const x of [-6.75, -5.65]) k.box(x, 0, -6.13, 0.05, 0.62, 0.02, '#b9bdc4'); k.box(-6.2, 0.6, -6.45, 1.14, 0.04, 0.66, '#b9bdc4'); solid(-6.2, -6.45, 1.14, 0.66, 0.65);
  for (const y of [0, 0.3]) k.box(6.4, y, -6.55, 0.5, 0.28, 0.45, y ? '#9b3b2a' : '#4c5a3a'); solid(6.4, -6.55, 0.52, 0.47, 0.6);
  // the floor: taped out, cups and confetti where people stand
  for (const s of [-1, 1]) { tape(k, s * 4.6, -0.8, 6, 0, '#d9d4c4'); tape(k, 0, -0.8 + s * 3.05, 9.2, Math.PI / 2, '#d9d4c4'); }
  for (let i = 0; i < 130; i++) k.flat(rng.range(-6, 6), 0.006 + i * 0.00001, rng.range(-3.6, 4.5), rng.range(0.02, 0.06), rng.range(0.015, 0.05), rng.pick(['#e9e2cd', '#b35a7c', '#4f8a96', '#a08a4a', '#77727c']));

  // ---- the truss with its four cans, the ball's hanger
  for (const dz of [-0.09, 0.09]) rod(k, [-5.2, 3.9, -4.1 + dz], [5.2, 3.9, -4.1 + dz], 0.045, '#9a9ea6');
  for (let x = -5; x <= 5; x += 0.5) rod(k, [x, 3.9, -4.19], [x + 0.25, 3.9, -4.01], 0.02, '#9a9ea6');
  for (const x of [-5.1, 5.1]) rod(k, [x, 3.9, -4.1], [x, H, -4.1], 0.04, '#55585e');
  CANS.forEach(([x, y, z], i) => { cone(k, x, z, y - 0.06, 0.13, y + 0.14, 0.09, '#17171a', 10); rod(k, [x, y + 0.14, z], [x, 3.9, z], 0.025, '#2a2c30'); for (let s = 0; s < 8; s++) { const a = (s / 8) * TAU, b = ((s + 1) / 8) * TAU; k.solid.tri([x, y - 0.062, z], [x + Math.sin(b) * 0.11, y - 0.062, z + Math.cos(b) * 0.11], [x + Math.sin(a) * 0.11, y - 0.062, z + Math.cos(a) * 0.11], HUES[i], 2); } });
  rod(k, [BALL[0], H, BALL[2]], [BALL[0], BALL[1] + 0.25, BALL[2]], 0.014, '#8d9294');

  // ---- light, baked
  const pink: [number, number, number] = [1, 0.18, 0.6], cyan: [number, number, number] = [0.15, 0.7, 1], red: [number, number, number] = [1, 0.14, 0.08], violet: [number, number, number] = [0.6, 0.3, 1];
  const lamps: Lamp[] = [
    { x: 1.1, y: 1.62, z: -5.45, r: 0.7, power: 1.25 }, { x: 0, y: 2.6, z: -4.2, r: 1.5, power: 0.55 },
    { x: -2.6, y: 0.9, z: -6.55, r: 1.6, power: 1.2, color: pink }, { x: 2.6, y: 0.9, z: -6.55, r: 1.6, power: 1.1, color: cyan }, { x: 0, y: 3.0, z: -6.4, r: 1.2, power: 0.8, color: pink },
    { x: -5.6, y: 3.4, z: -5.6, r: 1.9, power: 0.7, color: violet }, { x: 5.6, y: 3.4, z: -5.6, r: 1.9, power: 0.7, color: cyan },
    { x: -1.0, y: 2.3, z: 6.6, r: 1.5, power: 1.2, color: red }, { x: hx - 0.5, y: 1.75, z: 0.2, r: 1.1, power: 0.9 }, { x: hx - 0.5, y: 1.75, z: 2.8, r: 1.1, power: 0.9 },
    { x: -hx + 1.2, y: 2.6, z: 0.9, r: 1.8, power: 0.75, color: violet }, { x: 0, y: 3.9, z: -0.5, r: 3, power: 0.4, color: violet }, { x: 3.5, y: 3.6, z: 4.5, r: 2.2, power: 0.55, color: pink }, { x: -4.5, y: 3.6, z: 4.8, r: 2.2, power: 0.5, color: cyan },
  ];
  bakeLight(k, { w: W, d: D, h: H, ambient: [0.27, 0.25, 0.34], lamps, feet });
  const group = k.finish(deps.materials);
  // its own materials, so that a power cut can dim this room and no other
  const solidMat = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false });
  const solidMesh = group.getObjectByName('solid') as THREE.Mesh; solidMesh.material = solidMat;
  const artMat = (group.getObjectByName('art') as THREE.Mesh).material as THREE.MeshBasicMaterial;

  // ---- what moves
  const moving = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, side: THREE.DoubleSide });
  const discs = [-1, 1].map((s) => { const m = new THREE.Mesh(record(s > 0), moving); m.name = `record${s}`; m.position.set(s * DECK_X - s * 0.025, DECK_TOP_Y - 0.003, DECK_Z); group.add(m); return m; });
  // the meters on the mixer: two columns of seven
  const meters = new Quads(14, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, side: THREE.DoubleSide }), 'meters');
  group.add(meters.mesh);
  // the mirror ball
  const ballGeo = new THREE.IcosahedronGeometry(0.27, 2);
  { const n = ballGeo.getAttribute('position').count, col = new Float32Array(n * 3), c = new THREE.Color(); for (let i = 0; i < n; i += 3) { c.set(rng.pick(['#6a7088', '#aab4cc', '#f4f6ff', '#8a92aa', '#d8c4e8', '#4a5066'])); for (let j = 0; j < 3; j++) col.set([c.r, c.g, c.b], (i + j) * 3); } ballGeo.setAttribute('color', new THREE.BufferAttribute(col, 3)); }
  const ball = new THREE.Mesh(ballGeo, moving); ball.name = 'ball'; ball.position.set(...BALL); group.add(ball);
  const soft = softDisc();
  const DOTS = k.phone ? 40 : 90;
  const dots = new Quads(DOTS, glow(soft, 0.6), 'dots'), aim = Array.from({ length: DOTS }, (_, i) => ({ a: rng.next() * TAU, p: -0.75 + rng.next() * 1.05, hue: i % 5 }));
  const pools = new Quads(4, glow(soft, 1), 'pools'), beams = new Quads(8, glow(null, 0.1), 'beams');
  // a little haze where the lamps are
  const haze = new Quads(5, glow(soft, 0.22), 'haze');
  ([[[-2.6, 1.3, -6.7], 1.8, 1.4, HUES[0]], [[2.6, 1.3, -6.72], 1.8, 1.4, HUES[1]], [[-1.0, 2.27, 6.82], 0.55, 0.55, '#ff3020'], [[0, 3.04, -6.88], 2.4, 0.9, '#a0305f'], [[1.12, 1.65, -5.4], 0.14, 0.14, '#8a6a34']] as Array<[P, number, number, string]>)
    .forEach(([o, a, b, c], i) => haze.set(i, o, [a, 0, 0], [0, b, 0], new THREE.Color(c)));
  haze.done();
  group.add(dots.mesh, pools.mesh, beams.mesh, haze.mesh);
  // the people's light: a warm one by the clip lamp for the face and hands, colour over the floor
  const key = new THREE.PointLight(0xffd2a0, 0, 6, 2); key.position.set(0.55, 2.35, -4.75);
  const washA = new THREE.PointLight(0xff2d95, 0, 11, 2); const washB = k.phone ? null : new THREE.PointLight(0x00d4ff, 0, 11, 2);
  group.add(key, washA); if (washB) group.add(washB);

  const col = new THREE.Color(), dim = new THREE.Color();
  let last = -1;
  const update = (t: number, beat: Beat): void => {
    const on = !beat.dark, lvl = on ? Math.max(0.15, beat.level) : 0;
    const dt = last < 0 ? 0 : Math.max(0, Math.min(0.1, t - last)); last = t;
    const pulse = Math.pow(1 - beat.phase, 3), at = beat.index + beat.phase;
    solidMat.color.setScalar(on ? 1 : 0.16);
    if (artMat.name.startsWith('shop-atlas:clubroom')) artMat.color.setScalar(on ? 1 : 0.16);
    moving.color.setScalar(on ? 1 : 0.2);
    for (const m of discs) if (on) m.rotation.y -= dt * 3.49; // 33 and a third
    ball.rotation.y += on ? dt * 0.35 : 0;
    // meters
    for (let c = 0; c < 2; c++) {
      const h = lvl * (0.35 + 0.65 * Math.pow(1 - ((at * (c ? 2 : 1)) % 1), 1.5)) + 0.08 * Math.sin(t * 17 + c * 3);
      for (let j = 0; j < 7; j++) {
        col.set(j > 5 ? '#ff4030' : j > 3 ? '#ffd030' : '#40ff80'); if (!on || j / 7 > h) col.multiplyScalar(0.16);
        meters.set(c * 7 + j, [-0.014 + c * 0.028, TABLE_Y + 0.077, DECK_Z + 0.015 + j * 0.022], [0.009, 0, 0], [0, 0, 0.008], col);
      }
    }
    meters.done();
    // the ball's spots, carried round the walls and the floor
    for (let i = 0; i < DOTS; i++) {
      const d = aim[i], a = d.a + (on ? t * 0.35 : 0), cp = Math.cos(d.p);
      const dir: P = [Math.sin(a) * cp, Math.sin(d.p), Math.cos(a) * cp];
      let reach = 1e9, axis = 0;
      ([[hx - 0.03, -hx + 0.03], [H - 0.02, 0.015], [hz - 0.03, -hz + 0.03]] as const).forEach(([hi, lo], n) => { if (Math.abs(dir[n]) < 1e-4) return; const s = ((dir[n] > 0 ? hi : lo) - BALL[n]) / dir[n]; if (s < reach) { reach = s; axis = n; } });
      const o: P = [BALL[0] + dir[0] * reach, BALL[1] + dir[1] * reach, BALL[2] + dir[2] * reach];
      const r = 0.035 + reach * 0.006;
      col.set(d.hue < 1 ? '#ffffff' : HUES[d.hue - 1]).multiplyScalar(on ? 0.45 + 0.3 * pulse : 0);
      dots.set(i, o, axis === 0 ? [0, 0, r] : [r, 0, 0], axis === 1 ? [0, 0, r] : [0, r, 0], col);
    }
    dots.done();
    // four cans, sweeping slowly; each beam ends in its pool on the floor
    CANS.forEach(([x, y, z], i) => {
      const tx = x * 0.55 + Math.sin(t * 0.23 + i * 1.7) * 2.6, tz = -1.0 + Math.sin(t * 0.17 + i * 2.6) * 2.2 + Math.sin(at * Math.PI / 4) * 0.3;
      col.set(HUES[(i + (Math.floor(beat.index / 16) % 4)) % 4]).multiplyScalar(on ? 0.45 + 0.4 * pulse * lvl : 0);
      const r = 1.25 + 0.15 * pulse;
      pools.set(i, [tx, 0.02 + i * 0.001, tz], [r, 0, 0], [0, 0, r], col);
      // two crossed blades of light from the lens to the floor, gone before they land
      dim.copy(col).multiplyScalar(0.12);
      const mid: P = [(x + tx) / 2, y / 2, (z + tz) / 2], v: P = [(tx - x) / 2, -y / 2, (tz - z) / 2];
      for (let b = 0; b < 2; b++) {
        const side: P = b ? [0, 0, 1] : [1, 0, 0];
        beams.set(i * 2 + b, mid, [0, 0, 0], v, col, dim);
        const p = beams.mesh.geometry.getAttribute('position') as THREE.BufferAttribute;
        for (let j = 0; j < 4; j++) { const wide = j < 2 ? 0.09 : 0.75, s = j === 0 || j === 3 ? -1 : 1, q = i * 8 + b * 4 + j; p.setXYZ(q, p.getX(q) + side[0] * wide * s, p.getY(q), p.getZ(q) + side[2] * wide * s); }
      }
    });
    pools.done(); beams.done();
    haze.mesh.visible = on; pools.mesh.visible = on; beams.mesh.visible = on; dots.mesh.visible = on;
    // the people's light
    key.intensity = on ? 8 : 0.25;
    washA.position.set(Math.sin(t * 0.41) * 3.5, 3.0, -0.6 + Math.sin(t * 0.29) * 2);
    washA.color.set(HUES[Math.floor(beat.index / 8) % 4]); washA.intensity = on ? 9 + 9 * pulse * lvl : 0;
    if (washB) { washB.position.set(-Math.sin(t * 0.33) * 4, 3.0, 0.4 - Math.sin(t * 0.37) * 2); washB.color.set(HUES[(Math.floor(beat.index / 8) + 1) % 4]); washB.intensity = on ? 10 : 0; }
  };
  update(0, { phase: 0.3, bpm: 124, level: 0.5, index: 0 });

  const camera: RoomCamSpec = { minX: -hx, maxX: hx, minZ: -hz, maxZ: hz, ceil: 3.7, dist: 3.1, height: 2.5, look: 1.25, fov: 66, blockers: k.blockers };
  return { group, kit: k, camera, update };
}
