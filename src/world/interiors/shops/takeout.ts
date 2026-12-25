/**
 * INSIDE3: Ten More Minutes Kitchen, the Chinese takeout on DeKalb. A small waiting room, a full-width counter with a pass window,
 * a lit menu of invented dishes over it, and behind it the woks with their flame, the steel and the order slips. The family who
 * run it are people: Mei takes the orders, her father cooks. The jokes are about waiting, hunger and the customers.
 * Door in the south wall (+z).
 */
import * as THREE from 'three';
import { Rng } from '@/core/Rng';
import { basic } from '../parts';
import type { Room, RoomDeps, Spot } from '../rooms';
import { ShopKit } from './kit';
import { shopShell } from './shell';
import { disc, foldingChair, ring } from './extra';
import type { AtlasDef, Panel } from './atlas';

export const TAKEOUT = { w: 5.4, d: 8.4, h: 3.0, origin: { x: 3600, z: 3480 } } as const;
export const COMBO = { price: 9, health: 40, hours: 1 / 6 };
export const SODA = { price: 2, health: 8 };

const sign = (w: number, h: number, t: string, bg: string, fg: string): Panel => ({ kind: 'sign', w, h, text: t, bg, fg });
/** one lit panel of the menu board: a little picture of each plate, its name and price */
const menu = (title: string, seed: number, rows: Array<[string, string]>): Panel => ({ kind: 'art', w: 320, h: 256, paint: (g, w, h) => {
  g.fillStyle = '#fff4d8'; g.fillRect(0, 0, w, h);
  g.fillStyle = '#a5262a'; g.fillRect(0, 0, w, 48);
  g.textBaseline = 'middle'; g.textAlign = 'center'; g.fillStyle = '#fff4d8'; g.font = '32px "Anton", Impact, sans-serif'; g.fillText(title, w / 2, 26);
  let s = seed;
  const rnd = (): number => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  const food = ['#c9772e', '#7a3f1d', '#3f7f2c', '#e3c02c', '#b8342a', '#f1ead6'];
  rows.forEach(([a, b], i) => {
    const y = 76 + i * 46;
    g.fillStyle = '#3a2a20'; g.beginPath(); g.ellipse(30, y, 24, 18, 0, 0, 7); g.fill();
    for (let n = 0; n < 16; n++) { g.fillStyle = food[Math.floor(rnd() * food.length)]; g.beginPath(); g.arc(30 + (rnd() - 0.5) * 30, y + (rnd() - 0.5) * 18, 4, 0, 7); g.fill(); }
    g.textAlign = 'left'; g.fillStyle = '#2a2016'; g.font = '23px "Barlow Condensed", "Arial Narrow", sans-serif'; g.fillText(a, 62, y);
    g.textAlign = 'right'; g.fillStyle = '#a5262a'; g.fillText(b, w - 10, y);
  });
} });

export const TAKEOUT_ATLAS: AtlasDef = {
  name: 'takeout',
  panels: {
    name: sign(768, 96, 'TEN MORE MINUTES KITCHEN', '#a5262a', '#fff4d8'),
    m1: menu('NOODLES', 11, [['1. Stoop Lo Mein', '$9'], ['2. Rent Week Rice', '$7'], ['3. G Train Chow Fun', '$10'], ['4. Just Noodles', '$6']]),
    m2: menu('PLATES', 23, [['5. Sesame Second Date', '$11'], ['6. Broccoli, Sincerely', '$9'], ['7. Landlord Sweet & Sour', '$10'], ['8. Dumplings (8)', '$7']]),
    m3: menu('COMBOS', 37, [['9. The Long Shift', '$9'], ['10. Four Wings, No Talk', '$8'], ['11. Soup For Feelings', '$4'], ['12. Ask Your Mother', 'MP']]),
    cash: sign(256, 96, 'CASH ONLY UNDER $10|yes, we mean you', '#fbf8ee', '#1c1c1c'), wait: sign(384, 96, 'IT WILL BE TEN MINUTES|it is always ten minutes', '#fff2b0', '#22242a'),
    num: sign(128, 96, 'NOW|46', '#101418', '#ff5a3a'), soy: sign(128, 48, 'SOY · DUCK · HOT', '#f4efdd', '#7a1f1f'),
    cal: sign(160, 224, 'DECEMBER|PROSPECT AVE|HARDWARE|25', '#f7f3e6', '#1f3a5f'), out: sign(128, 64, 'EXIT', '#14703c', '#ffffff'),
    draw: { kind: 'art', w: 160, h: 128, paint: (g, w, h) => {
      g.fillStyle = '#fbf8ee'; g.fillRect(0, 0, w, h); g.strokeStyle = '#2b6c9e'; g.lineWidth = 5; g.strokeRect(30, 46, 60, 46);
      g.strokeStyle = '#c8372a'; g.beginPath(); g.moveTo(26, 46); g.lineTo(60, 18); g.lineTo(94, 46); g.stroke(); g.fillStyle = '#e8c21a'; g.beginPath(); g.arc(126, 30, 16, 0, 7); g.fill();
      g.fillStyle = '#22242a'; g.font = '22px "Barlow Condensed", sans-serif'; g.textAlign = 'center'; g.fillText('BABA WORKS HERE', w / 2, 114);
    } },
    drinks: { kind: 'goods', w: 512, h: 80, what: 'can', seed: 41 }, bottles: { kind: 'goods', w: 512, h: 80, what: 'bottle', seed: 42 }, tins: { kind: 'goods', w: 512, h: 80, what: 'can', seed: 43 },
  },
};

const ORDER = [
  'Mei: "Ten minutes." Her father says something from the wok. "He says eight. He is showing off."',
  'Mei: "Extra duck sauce is in the bag. You did not ask. You had the face."',
  'Mei: "Number forty-six." You are the only person here. She waits for you to look at your ticket anyway.',
  'Mei: "My father made it the way he likes it. If you wanted it your way, you should have said before he liked it."',
];
const OVERHEAR = [
  'A man on the phone: "I am outside. I am pulling up." He has not moved from the chair.',
  'A woman on the phone: "No, the good place. Where the girl does her homework at the counter. Yes. She is in college now."',
  'Somebody on speaker: "Get me whatever." Then six minutes of instructions about whatever.',
];
const MEI = [
  'Mei: "Twenty-two years on this block. My mother did the books, I do the books, the books are the same books."',
  'Mei: "The supermarket opened a hot food counter. My father walked over, tasted it, and walked back very happy."',
  'Mei: "We close at eleven. We say eleven. If you knock at five past with the right face, we will see."',
];

export function buildTakeout(deps: RoomDeps): Room {
  const { w, d, h, origin } = TAKEOUT;
  const k = new ShopKit('takeout', deps, origin, TAKEOUT_ATLAS);
  const rng = new Rng('inside3-takeout');
  shopShell(k, rng, w, d, h, { wall: '#e6e1d2', dado: '#b8bfb6', floorA: '#8a4a36', floorB: '#c9bfa6', tile: 0.45, ceil: '#c9c5b8', grid: '#8f8b80', window: '#c6d6dc' });
  const hx = w / 2, hz = d / 2;
  k.solid.dim = 0.78;
  // a walked path worn into the checks, sauce that got away
  for (let i = 0; i < 14; i++) k.contact(rng.range(-hx + 0.6, hx - 0.6), rng.range(0.2, 3.4), rng.range(0.02, 0.18), rng.range(0.02, 0.14));
  // white tile with a red line round the walls
  for (const [f, x, z, len] of [['s', 0, -hz + 0.02, w], ['e', -hx + 0.02, 0, d], ['w', hx - 0.02, 0, d]] as const) {
    k.face(x, 1.9, z, len, 0.09, f, '#a5262a');
    for (let y = 1.15; y < 1.85; y += 0.16) k.face(x, y, z, len, 0.01, f, '#aaa596');
  }

  // ---- the counter across the room, a thick clear screen above it and the pass window in the middle
  const cz = -0.6;
  k.box(0, 0, cz, w, 1.05, 0.5, '#a5262a'); k.box(0, 1.05, cz + 0.02, w, 0.06, 0.66, '#b9bfc4');
  for (let x = -hx + 0.2; x < hx; x += 0.4) k.box(x, 0.12, cz + 0.26, 0.06, 0.8, 0.02, '#c9a14a');
  k.col.solid(0, cz, w, 0.56);
  k.blockers.push({ x: 0, z: cz, w, d: 0.56, top: h }); // the screen and the menu: the lens stays on the customers' side
  for (const x of [-hx + 0.04, -0.62, 0.62, hx - 0.04]) k.box(x, 1.11, cz, 0.06, 0.96, 0.06, '#b9bfc4');
  for (const s of [-1, 1]) { const px = s * (0.62 + (hx - 0.66) / 2); k.pane(px, 1.59, cz, hx - 0.68, 0.94, 's'); k.box(px, 2.05, cz, hx - 0.66, 0.04, 0.05, '#b9bfc4'); }
  k.box(0, 1.72, cz, 1.24, 0.04, 0.05, '#b9bfc4'); k.pane(0, 1.89, cz, 1.2, 0.3, 's');
  // the lit menu on the bulkhead, the name over it
  k.box(0, 2.07, cz, w, h - 2.07, 0.14, '#7a2a1e');
  for (const [i, key] of [[0, 'm1'], [1, 'm2'], [2, 'm3']] as const) k.label(key, -1.66 + i * 1.66, 2.45, cz + 0.075, 1.5, 0.7, 's', 1);
  k.label('name', 0, 2.91, cz + 0.076, 2.5, 0.17, 's');
  k.label('wait', -1.6, 0.6, cz + 0.262, 1.3, 0.32, 's'); k.label('cash', 1.6, 0.62, cz + 0.262, 0.9, 0.34, 's');
  // on the counter: the waving cat, cookies, sauce packets, the bell, a child's homework
  const ty = 1.11;
  k.box(-1.95, ty, cz + 0.08, 0.16, 0.2, 0.13, '#e9b93a'); k.ball(-1.95, ty + 0.28, cz + 0.08, 0.1, '#e9b93a'); for (const s of [-0.06, 0.06]) k.box(-1.95 + s, ty + 0.34, cz + 0.08, 0.045, 0.08, 0.03, '#e9b93a'); k.box(-1.86, ty + 0.12, cz + 0.1, 0.05, 0.22, 0.05, '#e9b93a');
  k.cyl(-1.45, cz + 0.08, 0.13, ty, ty + 0.2, '#bfd3da', 8); for (let i = 0; i < 9; i++) k.ball(-1.45 + rng.range(-0.07, 0.07), ty + 0.05 + rng.range(0, 0.12), cz + 0.08 + rng.range(-0.07, 0.07), 0.04, '#d9a44a');
  for (let i = 0; i < 3; i++) k.box(1.35 + i * 0.2, ty, cz + 0.1, 0.17, 0.09, 0.2, ['#2a2016', '#d2702c', '#b3261a'][i]); k.label('soy', 1.55, ty + 0.045, cz + 0.203, 0.5, 0.08, 's');
  k.cyl(0.42, cz + 0.14, 0.06, ty, ty + 0.05, '#c9ccd0', 8); k.ball(0.42, ty + 0.07, cz + 0.14, 0.02, '#8a8f94');
  k.box(2.2, ty, cz + 0.1, 0.3, 0.015, 0.22, '#fbf8ee'); k.box(2.25, ty + 0.018, cz + 0.12, 0.2, 0.012, 0.015, '#e8c21a');
  k.box(-0.3, ty, cz + 0.12, 0.34, 0.22, 0.24, '#f4f1e6'); k.box(-0.3, ty + 0.22, cz + 0.12, 0.36, 0.02, 0.26, '#d8d2bc'); // a bag waiting for somebody

  // ---- the kitchen: woks on their range with the hood over, fryer, rice cooker, shelves, slips
  const bz = -hz + 0.42;
  k.box(-0.75, 0, bz, 2.5, 0.86, 0.8, '#aeb4b8'); k.box(-0.75, 0.86, bz, 2.56, 0.05, 0.84, '#5a6064');
  k.col.solid(-0.75, bz, 2.6, 0.85);
  for (const x of [-1.45, -0.35]) { ring(k, x, 0.66, bz + 0.405, 0.04, 0.09, 's', '#3a3f44', 8); disc(k, x, 0.66, bz + 0.406, 0.04, 's', '#ff7a2a', 8, 1.9); k.cyl(x, bz, 0.3, 0.91, 0.95, '#22252a', 10); k.cyl(x, bz, 0.38, 1.04, 1.13, '#33373c', 10); k.cyl(x, bz, 0.33, 1.13, 1.14, '#1b1e22', 10); for (let i = 0; i < 9; i++) k.ball(x + rng.range(-0.2, 0.2), 1.16, bz + rng.range(-0.18, 0.18), 0.045, rng.pick(['#3f7f2c', '#c9772e', '#b8342a', '#e3c02c'])); }
  k.box(-0.35, 1.1, bz + 0.45, 0.06, 0.04, 0.36, '#8a5a34');
  k.box(-0.75, 2.15, bz - 0.05, 2.8, 0.4, 0.75, '#8f969b'); k.box(-0.75, 2.55, bz - 0.2, 0.7, 0.45, 0.45, '#8f969b');
  k.face(-0.75, 1.55, -hz + 0.03, 2.7, 1.2, 's', '#c9ced2');
  for (let i = 0; i < 5; i++) { k.box(-1.7 + i * 0.45, 1.72, -hz + 0.07, 0.02, 0.3, 0.02, '#5a6064'); k.ball(-1.7 + i * 0.45, 1.65, -hz + 0.09, 0.06, '#8d9294'); }
  k.box(0.95, 0, bz, 0.7, 0.9, 0.75, '#aeb4b8'); k.box(0.95, 0.9, bz, 0.56, 0.06, 0.6, '#c9a12a'); for (const x of [0.82, 1.08]) k.box(x, 0.96, bz + 0.34, 0.03, 0.03, 0.3, '#22252a'); k.col.solid(0.95, bz, 0.75, 0.8);
  k.box(2.0, 0, bz, 1.2, 0.86, 0.75, '#8f969b'); k.cyl(1.75, bz, 0.22, 0.86, 1.18, '#e9e6da', 10); k.cyl(1.75, bz, 0.23, 1.18, 1.23, '#b9bfc4', 10); k.ball(1.75, 1.27, bz, 0.04, '#22252a'); k.col.solid(2.0, bz, 1.25, 0.8);
  for (let i = 0; i < 3; i++) k.box(2.25, 0.86 + i * 0.09, bz, 0.34, 0.085, 0.3, '#d9dde0');
  for (const y of [1.55, 1.98]) { k.box(1.85, y, -hz + 0.2, 1.6, 0.035, 0.34, '#b9bfc4'); k.label(y > 1.8 ? 'tins' : 'bottles', 1.85, y + 0.17, -hz + 0.34, 1.5, 0.28, 's', 0.9); }
  // order slips on their rail
  k.box(0.6, 1.97, cz - 0.2, 1.6, 0.025, 0.025, '#8d9294');
  for (let i = 0; i < 7; i++) k.box(-0.08 + i * 0.23, 1.76 + (i % 3) * 0.015, cz - 0.2, 0.13, 0.21, 0.006, i % 4 === 2 ? '#ffe27a' : '#f7f3e6', true);
  // a prep table along the west wall with greens, onions, a stack of pails
  k.box(-hx + 0.35, 0, -2.0, 0.66, 0.86, 1.4, '#aeb4b8'); k.col.solid(-hx + 0.35, -2.0, 0.7, 1.45);
  k.box(-hx + 0.35, 0.86, -1.8, 0.5, 0.03, 0.7, '#d9b77a'); for (let i = 0; i < 9; i++) k.ball(-hx + 0.3 + rng.range(-0.12, 0.2), 0.93, -1.8 + rng.range(-0.3, 0.3), rng.range(0.05, 0.08), rng.pick(['#3f7f2c', '#5f9a3a', '#efe9d8']));
  for (let i = 0; i < 4; i++) k.box(-hx + 0.3, 0.86 + i * 0.07, -2.5, 0.24, 0.065, 0.24, '#f7f3e6');
  k.box(hx - 0.3, 0, -1.6, 0.5, 0.55, 0.7, '#e2d5ae'); k.box(hx - 0.3, 0.55, -1.6, 0.46, 0.4, 0.6, '#e2d5ae'); k.col.solid(hx - 0.3, -1.6, 0.55, 0.75); // rice sacks

  // ---- the waiting side: drinks fridge, two chairs and a small table, calendar, drawing, a plant, the number
  const fx = hx - 0.35, fz = 0.55;
  k.block(fx, fz, 0.62, 0.95, 2.0);
  k.box(fx + 0.06, 0, fz, 0.5, 2.0, 0.95, '#2c3440'); k.face(fx - 0.2, 1.02, fz, 0.86, 1.62, 'w', '#dff0f4', 1.9);
  for (let s = 0; s < 4; s++) { k.box(fx - 0.22, 0.28 + s * 0.39, fz, 0.08, 0.02, 0.86, '#b9bfc4'); k.label(s % 2 ? 'bottles' : 'drinks', fx - 0.24, 0.45 + s * 0.39, fz, 0.82, 0.28, 'w', 1); }
  k.pane(fx - 0.29, 1.02, fz, 0.86, 1.64, 'w'); k.box(fx - 0.3, 1.0, fz + 0.38, 0.03, 0.5, 0.04, '#c9ccd0');
  foldingChair(k, -hx + 0.4, 0.55, 'e', '#a5262a'); foldingChair(k, -hx + 0.4, 1.75, 'e', '#a5262a');
  k.col.solid(-hx + 0.4, 0.55, 0.45, 0.45); k.col.solid(-hx + 0.4, 1.75, 0.45, 0.45);
  k.box(-hx + 0.38, 0.62, 1.15, 0.42, 0.04, 0.42, '#d9d3c4'); k.box(-hx + 0.38, 0, 1.15, 0.06, 0.62, 0.06, '#5a6064');
  k.box(-hx + 0.36, 0.66, 1.12, 0.22, 0.02, 0.3, '#e6dfcb'); k.box(-hx + 0.44, 0.66, 1.22, 0.07, 0.13, 0.07, '#b3261a');
  k.label('cal', -hx + 0.04, 1.55, 2.45, 0.42, 0.58, 'e'); k.label('draw', -hx + 0.04, 1.5, 0.5, 0.45, 0.36, 'e'); k.label('num', -hx + 0.04, 2.3, 1.15, 0.5, 0.38, 'e', 1.6);
  k.label('wait', hx - 0.04, 1.7, 2.3, 1.2, 0.3, 'w');
  k.cyl(hx - 0.4, 3.65, 0.2, 0, 0.42, '#3f5a6b', 8); for (let i = 0; i < 6; i++) { const x = hx - 0.4 + rng.range(-0.1, 0.1), z = 3.65 + rng.range(-0.1, 0.1), top = 0.9 + rng.range(0, 0.6); k.box(x, 0.4, z, 0.025, top - 0.4, 0.025, '#6d8f45'); k.ball(x, top, z, 0.09, '#4c7a3d'); k.ball(x + 0.07, top - 0.2, z, 0.06, '#527a3c'); }
  k.col.solid(hx - 0.4, 3.65, 0.42, 0.42);
  k.flat(0, 0.012, 3.55, 1.5, 0.7, '#2f3a30'); // the mat
  k.label('out', 0, 2.8, hz - 0.05, 0.6, 0.3, 'n');
  // tube lights, one each side of the counter
  for (const z of [-2.4, 1.6]) for (const x of [-1.3, 1.3]) { k.box(x, h - 0.09, z, 0.3, 0.08, 1.4, '#d9d6cc'); k.box(x, h - 0.11, z, 0.18, 0.03, 1.3, '#f4fbff', true); }

  // ---- the people: Mei at the window, her father at the woks, one person waiting
  k.person(new Rng('takeout-mei'), 0.05, -1.25, Math.PI, true, 0.7);
  k.person(new Rng('takeout-cook'), -0.9, -2.9, 0, true, 1);
  if (!k.phone) k.sit(new Rng('takeout-waiting'), -hx + 0.42, 0.55, Math.PI / 2, 0.45); // on the chair by the table, waiting

  let o = 0, v = 0, m = 0;
  const spots: Spot[] = [
    { id: 'exit', kind: 'exit', x: 0, z: hz - 0.65, r: 1.1, label: 'Leave' },
    { id: 'order', kind: 'use', x: 0, z: cz + 0.95, r: 0.85, label: `Order The Long Shift ($${COMBO.price})`, use: (a) => {
      if (!a.spend(COMBO.price)) { a.say(`Mei: "It is $${COMBO.price}. Sit, though. Sitting is free."`); return; }
      a.eat(COMBO.health); a.say(ORDER[o++ % ORDER.length]); a.wait(COMBO.hours);
    } },
    { id: 'talk', kind: 'use', x: -1.55, z: cz + 0.95, r: 0.85, label: 'Chat with Mei', use: (a) => a.say(MEI[m++ % MEI.length]) },
    { id: 'drink', kind: 'use', x: fx - 0.8, z: fz, r: 0.8, label: `Take a drink ($${SODA.price})`, use: (a) => {
      if (!a.spend(SODA.price)) { a.say(`A can is $${SODA.price}. The door swings shut on your hopes.`); return; }
      a.eat(SODA.health); a.say('A can of Fizzlo from the fridge. Mei rings it up without looking away from her phone.');
    } },
    { id: 'sit', kind: 'use', x: -1.55, z: 1.2, r: 0.8, label: 'Sit and listen', use: (a) => a.say(OVERHEAR[v++ % OVERHEAR.length]) },
  ];

  const group = k.finish(deps.materials);
  // the flame under the woks: one small mesh, two tongues a burner, licking
  const flame = new THREE.BufferGeometry();
  const pos: number[] = [], col: number[] = [];
  const low = new THREE.Color('#ff5a14'), tip = new THREE.Color('#ffd25a');
  for (const x of [-1.45, -0.35]) for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2, px = x + Math.cos(a) * 0.3, pz = bz + Math.sin(a) * 0.3, t = 0.11 + (i % 3) * 0.035;
    for (const s of [1, -1]) { pos.push(px - 0.06 * s, 0, pz, px + 0.06 * s, 0, pz, px, t, pz); col.push(low.r, low.g, low.b, low.r, low.g, low.b, tip.r, tip.g, tip.b); }
  }
  flame.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  flame.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  const fire = new THREE.Mesh(flame, basic({ vertexColors: true }));
  fire.name = 'flame'; fire.position.y = 0.93; group.add(fire);

  return {
    id: 'shop:takeout', group, spawn: { x: 0, z: 1.9, heading: 0 }, dancers: 0, spots,
    camera: { minX: -hx, maxX: hx, minZ: -hz, maxZ: hz, ceil: h, dist: 2.3, height: 2.25, look: 1.35, fov: 70, blockers: k.blockers },
    update(t) {
      k.idle(t);
      // a toss of the pan every few seconds lifts the flame
      fire.scale.y = 0.8 + Math.abs(Math.sin(t * 11)) * 0.3 + Math.max(0, Math.sin(t * 1.3)) ** 6 * 2.2;
    },
  };
}
