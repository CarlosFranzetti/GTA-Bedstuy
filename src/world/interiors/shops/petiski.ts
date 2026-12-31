/**
 * INSIDE4: Petiski Brasiski inside, a small Brazilian snack bar: blue and white tiles, a counter down the west side with a warm
 * case of pao de queijo and coxinhas, stools with regulars on them, the match on a little television (both teams invented),
 * plants and bunting. It is warm and loud and the people who run it know everybody. Door in the south wall.
 */
import * as THREE from 'three';
import { Rng } from '@/core/Rng';
import { basic } from '../parts';
import { INTERIORS } from '../defs';
import { LANDMARKS7 } from '../../landmarks/landmarks7';
import { DEKALB_TODAY_ON } from '../../landmarks/facadeKit/runs';
import { PETISKI_DOOR_A } from '../../landmarks/facadeKit/dekalbTodayArt';
import type { Room, RoomDeps, Spot } from '../rooms';
import { ShopKit } from './kit';
import { shopShell } from './shell';
import type { AtlasDef, Panel } from './atlas';

export const PETISKI = { w: 5.6, d: 8.6, h: 3.1, origin: { x: 3600, z: 3720 } } as const;
export const PAO = { price: 4, health: 20 }, COXINHA = { price: 5, health: 30 }, SODA = { price: 3, health: 10 };
/** top of a stool's seat, and the rail the feet rest on */
export const STOOL = { seat: 0.64, rail: 0.2 } as const;

const sign = (w: number, h: number, t: string, bg: string, fg: string): Panel => ({ kind: 'sign', w, h, text: t, bg, fg });
/** a run of glazed tiles, blue on white, a flower in each */
const tiles: Panel = { kind: 'art', w: 512, h: 128, paint: (g, w, h) => {
  g.fillStyle = '#f2efe4'; g.fillRect(0, 0, w, h);
  const s = 64;
  for (let x = 0; x < w; x += s) for (let y = 0; y < h; y += s) {
    g.fillStyle = '#2a5d9c';
    for (let i = 0; i < 4; i++) { const a = (i * Math.PI) / 2; g.beginPath(); g.ellipse(x + 32 + Math.cos(a) * 13, y + 32 + Math.sin(a) * 13, 11, 6, a, 0, 7); g.fill(); }
    g.fillStyle = '#e0a92a'; g.beginPath(); g.arc(x + 32, y + 32, 5, 0, 7); g.fill();
    g.fillStyle = '#3f79b8';
    for (const [cx, cy] of [[0, 0], [s, 0], [0, s], [s, s]]) { g.beginPath(); g.arc(x + cx, y + cy, 14, 0, 7); g.fill(); }
    g.strokeStyle = '#c9c4b2'; g.lineWidth = 2; g.strokeRect(x, y, s, s);
  }
} };
/** the match: a green pitch from the stand, little shirts, the score in the corner (both clubs invented) */
const match: Panel = { kind: 'art', w: 384, h: 224, paint: (g, w, h) => {
  for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#2f8a3c' : '#36974a'; g.fillRect((i * w) / 8, 0, w / 8, h); }
  g.strokeStyle = '#eef6ee'; g.lineWidth = 3; g.strokeRect(10, 46, w - 20, h - 56); g.beginPath(); g.moveTo(w / 2, 46); g.lineTo(w / 2, h - 10); g.stroke(); g.beginPath(); g.arc(w / 2, (h + 36) / 2, 30, 0, 7); g.stroke();
  const at = [[60, 90], [96, 150], [140, 80], [150, 180], [220, 110], [250, 170], [300, 95], [320, 150], [200, 70], [110, 200]];
  at.forEach(([x, y], i) => { g.fillStyle = i % 2 ? '#f4d21f' : '#c02a36'; g.fillRect(x - 6, y - 10, 12, 16); g.fillStyle = '#6b4a30'; g.beginPath(); g.arc(x, y - 15, 5, 0, 7); g.fill(); });
  g.fillStyle = '#10161c'; g.fillRect(8, 6, 300, 32); g.fillStyle = '#ffffff'; g.textBaseline = 'middle'; g.textAlign = 'left'; g.font = '22px "Barlow Condensed", "Arial Narrow", sans-serif';
  g.fillText('PADARIA FC  1 - 1  UNIDOS DO STOOP   88\'', 16, 23);
} };

export const PETISKI_ATLAS: AtlasDef = {
  name: 'petiski',
  panels: {
    tiles, match,
    name: sign(640, 128, 'PETISKI BRASISKI', '#14703c', '#ffdf2e'),
    menu: { kind: 'art', w: 384, h: 256, paint: (g, w, h) => {
      g.fillStyle = '#14703c'; g.fillRect(0, 0, w, h); g.textBaseline = 'middle'; g.textAlign = 'center'; g.fillStyle = '#ffdf2e'; g.font = '34px "Anton", Impact, sans-serif'; g.fillText('HOJE TEM', w / 2, 28);
      g.font = '27px "Barlow Condensed", "Arial Narrow", sans-serif';
      const rows: Array<[string, string]> = [['Pão de queijo (4)', '$4'], ['Coxinha', '$5'], ['Guaraná Zé', '$3'], ['Feijoada (Saturdays)', '$14'], ['Brigadeiro', '$2'], ['Pudim, if any is left', '$5']];
      rows.forEach(([a, b], i) => { g.fillStyle = '#fbf6e2'; g.textAlign = 'left'; g.fillText(a, 22, 70 + i * 32); g.textAlign = 'right'; g.fillText(b, w - 22, 70 + i * 32); });
    } },
    fiado: sign(384, 96, 'FIADO SÓ AMANHÃ|credit tomorrow. ask tomorrow.', '#fbf6e2', '#7a2a1e'),
    open: sign(256, 80, 'CAFÉ|TODA HORA', '#ffdf2e', '#14703c'), out: sign(128, 64, 'EXIT', '#14703c', '#ffffff'),
    photo: { kind: 'art', w: 192, h: 128, paint: (g, w, h) => {
      g.fillStyle = '#7fb9e0'; g.fillRect(0, 0, w, h); g.fillStyle = '#3f6b4a'; g.beginPath(); g.moveTo(0, 90); g.quadraticCurveTo(50, 10, 96, 90); g.quadraticCurveTo(130, 40, w, 84); g.lineTo(w, h); g.lineTo(0, h); g.fill();
      g.fillStyle = '#2a6f9c'; g.fillRect(0, 92, w, h - 92); g.fillStyle = '#e8d29a'; g.fillRect(0, 108, w, h - 108);
      g.strokeStyle = '#f4ecd8'; g.lineWidth = 8; g.strokeRect(4, 4, w - 8, h - 8);
    } },
    bottles: { kind: 'goods', w: 512, h: 80, what: 'bottle', seed: 51 }, cans: { kind: 'goods', w: 512, h: 80, what: 'can', seed: 52 },
  },
};

const DONA = [
  'Dona Cida: "Sit, sit. You are standing like somebody who is going to pay and leave."',
  'Dona Cida: "The pão de queijo came out four minutes ago. Do not tell me you are not hungry."',
  'Dona Cida: "My cousin makes them in Newark. Hers are round. Mine are good."',
];
const REGULAR = [
  'Nando, on the stool: "If they score now I buy the whole room a coffee. They will not score. I am very safe."',
  'Nando: "I came for one coffee at ten this morning. Ask me what time it is. Do not."',
  'Nando: "The referee is my enemy. I have never met him and he knows what he did."',
];
const BIA = [
  'Bia: "He has been saying this is their year since I was in primary school. Lovely man. No year yet."',
  'Bia: "Get the coxinha while it is hot. Cold coxinha is a lesson about regret."',
  'Bia: "On Saturdays there is feijoada and a queue. On Sundays there is only the memory of it."',
];

const GREEN = '#14703c', YELLOW = '#f2c92e', STEEL = '#b9bfc4';

export function buildPetiski(deps: RoomDeps): Room {
  const { w, d, h, origin } = PETISKI;
  const k = new ShopKit('petiski', deps, origin, PETISKI_ATLAS);
  const rng = new Rng('inside4-petiski');
  shopShell(k, rng, w, d, h, { wall: '#f0c65a', dado: '#e8e2cf', floorA: '#a5573a', floorB: '#c98a5a', tile: 0.4, ceil: '#e8dcb8', grid: '#bda878', window: '#d6e4e0' });
  const hx = w / 2, hz = d / 2;
  k.solid.dim = 0.9;
  // glazed tiles round three walls, a green rail over them
  for (let z = -hz + 0.9; z < hz - 0.5; z += 1.8) { k.label('tiles', hx - 0.02, 0.9, z, 1.8, 0.9, 'w'); k.label('tiles', -hx + 0.02, 1.55, z, 1.8, 0.45, 'e'); }
  for (let x = -hx + 0.9; x < hx; x += 1.8) k.label('tiles', Math.min(x, hx - 0.9), 0.9, -hz + 0.02, 1.8, 0.9, 's');
  k.box(hx - 0.03, 1.36, 0, 0.05, 0.07, d - 0.1, GREEN); k.box(0, 1.36, -hz + 0.03, w, 0.07, 0.05, GREEN);

  // ---- the counter down the west side, tiled front, wooden top
  const cx = -0.85, z0 = -3.2, z1 = 1.5, len = z1 - z0, cm = (z0 + z1) / 2;
  k.block(cx, cm, 0.62, len, 1.05);
  k.box(cx, 0, cm, 0.6, 0.98, len, GREEN); k.box(cx + 0.02, 0.98, cm, 0.74, 0.06, len + 0.06, '#8a5a34');
  for (let z = z0 + 0.6; z < z1; z += 1.17) k.label('tiles', cx + 0.305, 0.55, z, 1.15, 0.5, 'e');
  k.box(cx + 0.3, 0.86, cm, 0.02, 0.07, len, YELLOW);
  k.col.solid((-hx + cx) / 2, z1 - 0.05, cx + hx, 0.12); // nobody walks in behind the counter
  // the warm case: two shelves of pao de queijo and coxinhas under glass and a lamp
  const kz = 0.2;
  k.box(cx, 1.04, kz, 0.56, 0.05, 1.3, STEEL); for (const s of [-0.65, 0.65]) { for (const x of [-0.27, 0.27]) k.box(cx + x, 1.04, kz + s, 0.03, 0.56, 0.03, STEEL); k.pane(cx, 1.32, kz + s, 0.54, 0.52, s > 0 ? 's' : 'n'); }
  k.box(cx, 1.6, kz, 0.6, 0.06, 1.36, '#a5262a'); k.box(cx, 1.575, kz, 0.34, 0.02, 1.2, '#ffcf6a', true);
  k.box(cx, 1.3, kz, 0.5, 0.015, 1.26, STEEL);
  for (let i = 0; i < 7; i++) for (let j = 0; j < 2; j++) k.ball(cx - 0.08 + j * 0.2 + rng.range(-0.02, 0.02), 1.14 + rng.range(0, 0.02), kz - 0.54 + i * 0.18, 0.072, rng.pick(['#eecb6a', '#e6b84e', '#f3d884']));
  for (let i = 0; i < 6; i++) for (let j = 0; j < 2; j++) { const x = cx - 0.08 + j * 0.2, z = kz - 0.5 + i * 0.2; k.cyl(x, z, 0.062, 1.315, 1.37, '#c67a2a', 7); k.ball(x, 1.38, z, 0.058, '#d28a32'); k.ball(x, 1.44, z, 0.028, '#b56a22'); }
  k.pane(cx + 0.29, 1.32, kz, 1.3, 0.52, 'e');
  // the coffee machine, little cups, a jar of brigadeiros, napkins, the till
  k.box(cx - 0.05, 1.04, -2.6, 0.46, 0.44, 0.62, '#a5262a'); k.box(cx - 0.05, 1.48, -2.6, 0.5, 0.05, 0.66, STEEL); k.box(cx + 0.2, 1.16, -2.6, 0.06, 0.08, 0.4, STEEL);
  for (let i = 0; i < 5; i++) k.cyl(cx + 0.2, -2.05 + i * 0.13, 0.032, 1.04, 1.1, '#f7f3e6', 7);
  k.cyl(cx + 0.05, -1.3, 0.13, 1.04, 1.26, '#cfe2e8', 9); for (let i = 0; i < 12; i++) k.ball(cx + 0.05 + rng.range(-0.07, 0.07), 1.09 + rng.range(0, 0.14), -1.3 + rng.range(-0.07, 0.07), 0.038, '#4a2618'); k.cyl(cx + 0.05, -1.3, 0.14, 1.26, 1.29, YELLOW, 9);
  for (const z of [-0.75, 1.15]) { k.box(cx + 0.22, 1.04, z, 0.1, 0.13, 0.13, STEEL); k.cyl(cx + 0.22, z + 0.16, 0.028, 1.04, 1.2, '#a5262a', 6); k.cyl(cx + 0.22, z + 0.24, 0.028, 1.04, 1.2, '#e8b32c', 6); }
  k.box(cx - 0.1, 1.04, -0.9, 0.3, 0.14, 0.28, '#2c2f34'); k.box(cx - 0.02, 1.18, -0.9, 0.04, 0.14, 0.26, '#7fd6a8', true);
  // behind the counter: shelves of bottles, the menu, the name, the sign about credit
  for (const y of [1.15, 1.55]) { k.box(-hx + 0.16, y, -1.9, 0.3, 0.035, 2.2, '#8a5a34'); for (const z of [-2.45, -1.35]) k.label(y > 1.3 ? 'cans' : 'bottles', -hx + 0.3, y + 0.17, z, 1.05, 0.28, 'e', 0.95); }
  k.label('menu', -hx + 0.04, 2.45, 0.2, 1.5, 1.0, 'e', 1.3);
  k.label('name', -hx + 0.04, 2.7, -1.9, 2.0, 0.4, 'e', 1.3);
  k.label('fiado', -hx + 0.04, 2.3, 1.75, 1.0, 0.25, 'e');
  k.box(-hx + 0.3, 0, -3.75, 0.56, 1.5, 0.66, '#e9e6da'); k.face(-hx + 0.585, 0.95, -3.75, 0.56, 0.9, 'e', '#dff0f4', 1.9); k.box(-hx + 0.6, 0.9, -3.53, 0.03, 0.4, 0.04, STEEL); k.col.solid(-hx + 0.3, -3.75, 0.6, 0.7);

  // ---- four stools at the counter, a rail for the feet
  const sx = cx + 0.74;
  const STOOLS = [-2.45, -1.55, -0.55, 0.65];
  for (const z of STOOLS) {
    k.contact(sx, z, 0.34, 0.34);
    k.cyl(sx, z, 0.035, 0, STOOL.seat - 0.06, STEEL, 6); k.cyl(sx, z, 0.17, 0, 0.03, '#5a6064', 9);
    k.cyl(sx, z, 0.19, STOOL.seat - 0.06, STOOL.seat, '#a5262a', 10);
    k.col.solid(sx, z, 0.36, 0.36);
  }
  k.box(cx + 0.36, STOOL.rail - 0.04, cm, 0.05, 0.04, len - 0.2, STEEL);
  // on the counter in front of the stools
  for (const z of STOOLS.slice(0, 3)) { k.cyl(cx + 0.24, z + 0.12, 0.09, 1.04, 1.05, '#f7f3e6', 9); k.ball(cx + 0.24, 1.08, z + 0.1, 0.035, '#eecb6a'); k.cyl(cx + 0.22, z - 0.14, 0.032, 1.04, 1.11, '#f7f3e6', 7); }

  // ---- the little television, high in the far corner, turned to the room
  const tx = 1.45, ty = 2.3;
  k.box(tx, ty - 0.45, -hz + 0.14, 1.3, 0.84, 0.16, '#16181c'); k.box(tx, ty + 0.39, -hz + 0.06, 0.1, 0.3, 0.1, '#2a2c30');
  k.label('match', tx, ty - 0.03, -hz + 0.23, 1.2, 0.72, 's', 1.9);
  k.label('open', -0.3, 2.3, -hz + 0.03, 0.9, 0.28, 's'); k.label('photo', hx - 0.04, 1.95, -1.6, 0.9, 0.6, 'w'); k.label('photo', hx - 0.04, 1.9, 1.3, 0.66, 0.44, 'w');
  k.label('out', 0, 2.8, hz - 0.05, 0.6, 0.3, 'n');

  // ---- a standing shelf and two chairs' worth of table on the east side, sacks of flour, plants
  k.box(hx - 0.16, 1.05, -0.2, 0.3, 0.05, 2.0, '#8a5a34'); for (const z of [-1.0, 0.6]) k.box(hx - 0.08, 0.7, z, 0.1, 0.36, 0.06, '#5a3a22'); k.col.solid(hx - 0.16, -0.2, 0.34, 2.0);
  for (const z of [-0.8, 0.3]) { k.cyl(hx - 0.2, z, 0.04, 1.1, 1.2, '#f7f3e6', 7); k.box(hx - 0.2, 1.1, z + 0.2, 0.16, 0.01, 0.16, '#f7f3e6'); }
  const plant = (x: number, z: number, pot: string, tall: number): void => {
    k.cyl(x, z, 0.2, 0, 0.4, pot, 8); k.col.solid(x, z, 0.4, 0.4);
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * 6.283 + rng.next(), r = 0.16 + rng.next() * 0.2, y = 0.4 + tall * (0.45 + rng.next() * 0.55), px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r;
      const side: [number, number, number] = [x + Math.cos(a + 0.5) * r * 0.6, y - 0.05, z + Math.sin(a + 0.5) * r * 0.6];
      const other: [number, number, number] = [x + Math.cos(a - 0.5) * r * 0.6, y - 0.05, z + Math.sin(a - 0.5) * r * 0.6];
      const root: [number, number, number] = [x, 0.4, z], tip: [number, number, number] = [px, y - 0.18, pz], c = i % 2 ? '#3f7a34' : '#569441';
      for (const [p, q, u] of [[root, side, tip], [root, tip, other]] as const) { k.solid.tri(p, q, u, c, 1); k.solid.tri(p, u, q, c, 0.75); }
    }
  };
  plant(hx - 0.35, -3.85, '#c2603f', 1.5); plant(hx - 0.35, 1.45, '#14703c', 1.1); plant(hx - 0.3, 3.85, '#c2603f', 0.9); plant(-hx + 0.3, 2.2, '#e8b32c', 1.0);
  for (let i = 0; i < 3; i++) { k.box(1.0 + (i % 2) * 0.04, i * 0.2, -3.95, 0.7, 0.19, 0.45, '#e8e0c8'); k.box(1.0 + (i % 2) * 0.04, i * 0.2 + 0.07, -3.72, 0.4, 0.05, 0.005, '#2a5d9c', true); }
  k.col.solid(1.0, -3.95, 0.75, 0.5);
  // bunting across the room, green, yellow, blue
  for (const z of [-2.2, 0.2, 2.6]) {
    for (let i = 0; i < 16; i++) {
      const x = -hx + 0.1 + (i * (w - 0.2)) / 16, sag = Math.sin((i / 15) * Math.PI) * 0.18, y = h - 0.14 - sag, c = [GREEN, YELLOW, GREEN, '#2a5d9c'][i % 4];
      k.solid.tri([x + 0.03, y, z], [x + 0.29, y, z], [x + 0.16, y - 0.2, z], c, 1); k.solid.tri([x + 0.29, y, z], [x + 0.03, y, z], [x + 0.16, y - 0.2, z], c, 0.9);
    }
  }
  // hanging lamps over the counter and a pair over the room
  for (const [x, z] of [[cx, -2.2], [cx, -0.6], [cx, 1.0], [1.3, -2.4], [1.3, 1.8]] as const) { k.box(x, 2.45, z, 0.012, h - 2.45, 0.012, '#2a2a28'); k.cyl(x, z, 0.17, 2.3, 2.46, YELLOW, 9); k.box(x, 2.28, z, 0.2, 0.02, 0.2, '#fff6d0', true); }
  k.flat(0, 0.012, hz - 0.7, 1.5, 0.7, GREEN);

  // ---- the people: Dona Cida behind the counter, Nando and Bia on their stools
  k.person(new Rng('petiski-cida'), -1.9, -0.9, Math.PI / 2, true, 0.8);
  k.sit(new Rng('petiski-nando'), sx + 0.02, STOOLS[1], -Math.PI / 2, STOOL.seat, false, true, STOOL.rail);
  if (!k.phone) k.sit(new Rng('petiski-bia'), sx + 0.02, STOOLS[2], -Math.PI / 2, STOOL.seat, false, false, STOOL.rail);

  let a0 = 0, a1 = 0, a2 = 0;
  const buy = (id: string, z: number, label: string, f: { price: number; health: number }, got: string, short: string): Spot => ({
    id, kind: 'use', x: 0.55, z, r: 0.62, label: `${label} ($${f.price})`, use: (a) => {
      if (!a.spend(f.price)) { a.say(short); return; }
      a.eat(f.health); a.say(got);
    },
  });
  const spots: Spot[] = [
    { id: 'exit', kind: 'exit', x: 0, z: hz - 0.65, r: 1.1, label: 'Leave' },
    { id: 'cida', kind: 'use', x: 0.2, z: 2.1, r: 0.75, label: 'Talk to Dona Cida', use: (a) => a.say(DONA[a0++ % DONA.length]) },
    buy('pao', 1.15, 'Pão de queijo', PAO, 'Four of them, too hot to hold. You hold them anyway. Dona Cida approves.', `Dona Cida: "It is $${PAO.price}. Take one. No. Take one, and do not look at me."`),
    buy('coxinha', 0.15, 'Coxinha', COXINHA, 'A coxinha the size of your fist. The whole bar watches the first bite, to be sure you do it properly.', `Dona Cida: "$${COXINHA.price}. It will still be here. Well. Probably not that one."`),
    buy('guarana', -2.0, 'Guaraná Zé', SODA, 'Cold Guaraná Zé, poured into a glass because you are not an animal.', `A bottle is $${SODA.price}. The fridge hums at you with sympathy.`),
    { id: 'nando', kind: 'use', x: 0.55, z: -1.45, r: 0.62, label: 'Ask about the match', use: (a) => a.say(REGULAR[a1++ % REGULAR.length]) },
    { id: 'bia', kind: 'use', x: 0.55, z: -0.6, r: 0.55, label: 'Chat with Bia', use: (a) => a.say(BIA[a2++ % BIA.length]) },
  ];

  const group = k.finish(deps.materials);
  // the ball on the television: one small quad that never stays anywhere
  const ball = new THREE.Mesh(new THREE.PlaneGeometry(0.035, 0.035), basic({ color: '#ffffff' }));
  ball.name = 'tvball'; ball.position.set(tx, ty, -hz + 0.236); group.add(ball);

  return {
    // phone tier has no Bia on her stool, so nothing to say to her
    id: 'shop:petiski', group, spawn: { x: 0.6, z: hz - 1.8, heading: 0 }, dancers: 0, spots: k.phone ? spots.filter((q) => q.id !== 'bia') : spots,
    camera: { minX: -hx, maxX: hx, minZ: -hz, maxZ: hz, ceil: h, dist: 2.4, height: 2.3, look: 1.3, fov: 68, blockers: k.blockers },
    update(t) {
      k.idle(t);
      ball.position.set(tx + Math.sin(t * 0.9) * 0.42 + Math.sin(t * 2.3) * 0.08, ty - 0.08 + Math.sin(t * 1.7) * 0.2, -hz + 0.236);
    },
  };
}

/**
 * DEKALB3 (31 Dec), then PETISKIDOOR (the owner: "Add a side door"): on the real map's new front the shop's shutter is always
 * down, so the way in and out is the steel door beside it (drawn in dekalbToday.ts). Called after `installShops`.
 */
export function shutPetiskiStreetDoor(): void {
  const def = INTERIORS['shop:petiski'], row = LANDMARKS7.find((r) => r.id === 'petiski-brasiski');
  if (!def || !row || !DEKALB_TODAY_ON) return;
  const s = row.site, u = PETISKI_DOOR_A; // the front's metres run from its west end; a north-side site is anchored at its east end
  def.door = { x: s.ax + s.fx * (s.w - u), z: s.az + s.fz * (s.w - u), outX: -s.nx || 0, outZ: -s.nz || 0, radius: 2.0 };
}
