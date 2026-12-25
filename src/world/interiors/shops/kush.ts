/**
 * INSIDE1: Handy Kush Tush inside. A licensed shop for grown-ups: the ID desk by the door, locked glass cases, the counter across
 * the back with the stock behind it, a blank front window. Comic in tone, no health claims, no minors. Door in the south wall.
 */
import { Rng } from '@/core/Rng';
import type { Room, RoomDeps, Spot } from '../rooms';
import { ShopKit } from './kit';
import { shopShell } from './shell';
import type { AtlasDef, Panel } from './atlas';

export const KUSH = { w: 7, d: 10, h: 3.3, origin: { x: 3600, z: 3140 } } as const;
export const BAG = { price: 20 };

const sign = (w: number, h: number, t: string, bg: string, fg: string): Panel => ({ kind: 'sign', w, h, text: t, bg, fg });
const menu = (title: string, rows: Array<[string, string]>): Panel => ({ kind: 'art', w: 320, h: 256, paint: (g, w, h) => {
  g.fillStyle = '#0f1712'; g.fillRect(0, 0, w, h);
  g.strokeStyle = '#8dff9a'; g.lineWidth = 3; g.strokeRect(5, 5, w - 10, h - 10);
  g.textBaseline = 'middle'; g.textAlign = 'center'; g.fillStyle = '#8dff9a'; g.font = '38px "Anton", Impact, sans-serif'; g.fillText(title, w / 2, 34);
  g.font = '24px "Barlow Condensed", "Arial Narrow", sans-serif';
  rows.forEach(([a, b], i) => { const y = 82 + i * 40; g.textAlign = 'left'; g.fillStyle = '#efe9d8'; g.fillText(a, 18, y); g.textAlign = 'right'; g.fillStyle = '#d7b4ff'; g.fillText(b, w - 18, y); });
} });

export const KUSH_ATLAS: AtlasDef = {
  name: 'kush',
  panels: {
    name: sign(768, 112, 'HANDY KUSH TUSH', '#14231a', '#8dff9a'), id: sign(256, 112, '21+|ID REQUIRED. YES, YOU.', '#0b0b0b', '#ffd84a'),
    m1: menu('FLOWER-ISH', [['Bodega Cat Nap', '$18'], ['G Train Delay', '$22'], ['Alternate Side', '$20'], ['Landlord Tears', '$25']]),
    m2: menu('CHEWABLES', [['Stoop Gummies', '$20'], ['Halal Cart Caramel', '$16'], ['Jury Duty Mint', '$19'], ['Snack Fund', '$4']]),
    m3: menu('HOUSE RULES', [['Card at the desk', '21+'], ['Sealed bag', 'always'], ['Smoking inside', 'no'], ['Haggling', 'lol']]),
    no: sign(384, 64, 'NO CONSUMPTION ON THE PREMISES', '#f4ecd8', '#7a1f1f'), lic: sign(160, 128, 'LICENSED|COUNTY OF VIBES|No. 000021', '#f7f1e0', '#22301f'),
    s1: sign(128, 56, 'CAT NAP|$18', '#f7f1e0', '#22301f'), s2: sign(128, 56, 'G DELAY|$22', '#f7f1e0', '#22301f'), s3: sign(128, 56, 'STOOP|$20', '#f7f1e0', '#22301f'),
    atm: sign(128, 128, 'CASH|MACHINE|fee: feelings', '#1d3f7a', '#ffffff'), pick: sign(256, 64, 'ORDER · PAY · GO', '#3a1d5e', '#efe0ff'),
    q: sign(256, 64, 'WAIT HERE, PHILOSOPHER', '#14231a', '#efe9d8'), out: sign(128, 64, 'EXIT', '#14703c', '#ffffff'),
    stock: { kind: 'goods', w: 512, h: 80, what: 'bag', seed: 21 }, stock2: { kind: 'goods', w: 512, h: 80, what: 'box', seed: 22 },
    stock3: { kind: 'goods', w: 512, h: 80, what: 'can', seed: 23 },
  },
};

const GUARD = [
  'Guard: "ID." A long look at the photo. "You had a better week then." He waves you in.',
  'Guard: "I seen it. You are still old enough. Congratulations."',
];
const BUD = [
  'Budtender Juniper: "Sealed bag, receipt, do not open it on the stoop. Mrs. Alvarez is watching the stoop."',
  'Budtender Juniper: "Word is Bravado Market is doing a mango thing. I am not allowed to say more."',
  'Budtender Juniper: "Man came in asking for the strongest one. I gave him a parking ticket. He cried."',
  'Budtender Juniper: "The garage down the block still has my car. Since spring. It is a long noise."',
];

export function buildKush(deps: RoomDeps): Room {
  const { w, d, h, origin } = KUSH;
  const k = new ShopKit('kush', deps, origin, KUSH_ATLAS);
  const rng = new Rng('inside1-kush');
  shopShell(k, rng, w, d, h, { wall: '#d8d5cb', dado: '#c3bfb2', floorA: '#8d8b85', floorB: '#85837d', tile: 1.0, ceil: '#bdbab0', grid: '#9a978e', window: '#c9d6cd' });
  // frosted front: paler panes over the windows, nothing to see in or out
  for (const s of [-1, 1]) k.label('id', s * 2.25, 1.75, d / 2 - 0.05, 1.3, 0.57, 'n');
  k.label('out', 0, 2.8, d / 2 - 0.05, 0.6, 0.3, 'n');

  // pale wood slats down both long walls, one violet strip, the name over the back shelves
  for (let z = -d / 2 + 0.2; z < d / 2 - 0.3; z += 0.28) {
    const c = rng.pick(['#b8986a', '#ad8d60', '#c1a273']);
    k.box(-w / 2 + 0.03, 1.15, z, 0.05, 1.75, 0.13, c); k.box(w / 2 - 0.03, 1.15, z, 0.05, 1.75, 0.13, c);
  }
  k.box(0, 3.14, -d / 2 + 0.05, w, 0.06, 0.05, '#b388ff', true);
  k.box(-w / 2 + 0.06, 3.0, 0, 0.04, 0.05, d, '#b388ff', true); k.box(w / 2 - 0.06, 3.0, 0, 0.04, 0.05, d, '#b388ff', true);

  // back wall: stock on shelves behind the counter, menu screens above
  for (let s = 0; s < 3; s++) {
    k.box(0, 0.75 + s * 0.42, -d / 2 + 0.17, 5.4, 0.035, 0.3, '#7b5f3e');
    for (const [i, x] of [-1.35, 1.35].entries()) k.label(['stock', 'stock2', 'stock3'][(s + i) % 3], x, 0.96 + s * 0.42, -d / 2 + 0.2, 2.65, 0.36, 's', 0.92);
  }
  k.label('m1', -1.75, 2.45, -d / 2 + 0.06, 1.25, 1.0, 's'); k.label('m2', 0, 2.45, -d / 2 + 0.06, 1.25, 1.0, 's'); k.label('m3', 1.75, 2.45, -d / 2 + 0.06, 1.25, 1.0, 's');
  k.label('name', 0, 3.01, -d / 2 + 0.3, 2.3, 0.22, 's');
  k.label('lic', 2.95, 1.9, -d / 2 + 0.05, 0.42, 0.34, 's');
  // the counter: nobody reaches past it
  const cz = -d / 2 + 1.75;
  k.block(0, cz, 5.6, 0.7, 1.05);
  k.box(0, 0, cz, 5.6, 1.0, 0.68, '#3c332a'); for (let x = -2.7; x <= 2.7; x += 0.3) k.box(x, 0.08, cz + 0.36, 0.1, 0.86, 0.02, '#b8986a');
  k.box(0, 1.0, cz, 5.72, 0.06, 0.78, '#d9d3c4');
  k.col.solid(-3.15, cz, 0.7, 0.7); k.col.solid(3.15, cz, 0.7, 0.7);
  for (const x of [-1.4, 1.1]) { k.box(x, 1.06, cz, 0.06, 0.18, 0.06, '#444444'); k.box(x, 1.22, cz + 0.02, 0.34, 0.24, 0.03, '#202428'); k.box(x, 1.245, cz + 0.038, 0.3, 0.19, 0.008, '#9ae6b4', true); }
  k.label('pick', 0, 0.55, cz + 0.385, 1.4, 0.35, 's');
  k.box(2.3, 1.06, cz, 0.3, 0.2, 0.2, '#7b5f3e'); k.box(-2.4, 1.06, cz, 0.22, 0.3, 0.16, '#d8c27a');

  // locked glass cases down both sides, each with its jars and price cards
  for (const side of [-1, 1]) {
    const x = side * (w / 2 - 0.45);
    for (const [i, z] of [-1.6, 0.35].entries()) {
      k.block(x, z, 0.62, 1.7, 1.15);
      k.box(x, 0, z, 0.6, 0.78, 1.7, '#3c332a'); k.box(x, 0.78, z, 0.56, 0.025, 1.66, '#f4f1e6', true);
      for (const dz of [-0.83, 0.83]) for (const dx of [-0.28, 0.28]) k.box(x + dx, 0.8, z + dz, 0.025, 0.36, 0.025, '#c9ccd0');
      k.box(x, 1.155, z, 0.6, 0.012, 0.025, '#c9ccd0');
      for (let j = 0; j < 5; j++) {
        const jz = z - 0.62 + j * 0.31;
        k.cyl(x, jz, 0.085, 0.805, 0.98, rng.pick(['#4c7a3d', '#6d8f45', '#35602f', '#8a9a4a']), 7);
        k.cyl(x, jz, 0.09, 0.98, 1.015, '#d8c27a', 7);
      }
      k.pane(x - side * 0.3, 0.98, z, 1.7, 0.36, side < 0 ? 'e' : 'w');
      k.label(['s1', 's2', 's3', 's1'][i + (side > 0 ? 2 : 0)], x - side * 0.31, 0.62, z, 0.45, 0.2, side < 0 ? 'e' : 'w');
    }
  }
  // the ID desk on the left of the door, a rail that makes a queue of one
  const dx = -w / 2 + 1.25, dz = 3.2;
  k.block(dx, dz, 0.6, 1.2, 1.1);
  k.box(dx, 0, dz, 0.56, 1.05, 1.2, '#14231a'); k.box(dx, 1.05, dz, 0.66, 0.05, 1.3, '#b8986a');
  k.box(dx, 1.1, dz - 0.25, 0.2, 0.05, 0.28, '#222222'); k.box(dx + 0.03, 1.12, dz + 0.3, 0.14, 0.12, 0.14, '#d8c27a');
  k.label('id', dx + 0.29, 0.68, dz, 0.95, 0.42, 'e');
  for (const z of [2.1, 1.35]) { k.cyl(-1.1, z, 0.04, 0, 0.95, '#c9a227'); k.cyl(-1.1, z, 0.14, 0, 0.05, '#c9a227', 8); k.col.solid(-1.1, z, 0.2, 0.2); }
  k.box(-1.1, 0.86, 1.72, 0.05, 0.06, 0.78, '#8a1030');
  k.label('q', -w / 2 + 0.07, 2.05, 2.0, 1.4, 0.35, 'e');
  // bench, cash machine, plants, a dome camera
  const bx = w / 2 - 0.4;
  k.box(bx, 0.42, 3.1, 0.55, 0.08, 1.7, '#b8986a'); k.box(bx + 0.2, 0.5, 3.1, 0.08, 0.45, 1.7, '#b8986a'); for (const z of [2.4, 3.8]) k.box(bx, 0, z, 0.45, 0.42, 0.08, '#333333');
  k.col.solid(bx, 3.1, 0.6, 1.7);
  k.block(w / 2 - 0.35, 1.65, 0.6, 0.55, 1.45, '#2c3440'); k.label('atm', w / 2 - 0.66, 1.1, 1.65, 0.42, 0.42, 'w');
  for (const [x, z, s] of [[-w / 2 + 0.45, 4.45, 1], [w / 2 - 0.45, 4.45, 0.8], [-w / 2 + 0.45, -2.85, 0.9]] as const) {
    k.cyl(x, z, 0.2 * s, 0, 0.4 * s, '#8a5a3a', 8);
    for (let i = 0; i < 14; i++) k.ball(x + rng.range(-0.2, 0.2) * s, 0.55 * s + rng.range(0, 0.65) * s, z + rng.range(-0.2, 0.2) * s, rng.range(0.09, 0.16) * s, rng.pick(['#3f6b35', '#527a3c', '#2f5a2c']));
    k.col.solid(x, z, 0.4 * s, 0.4 * s);
  }
  k.ball(2.4, h - 0.05, -1.5, 0.12, '#15171a'); k.ball(-2.4, h - 0.05, 3.6, 0.12, '#15171a');
  k.label('no', 2.1, 2.25, d / 2 - 0.05, 1.6, 0.27, 'n');
  // light panels
  for (const x of [-1.5, 1.5]) for (const z of [-2.2, 0.6, 3.2]) k.box(x, h - 0.03, z, 0.55, 0.025, 1.0, '#fff4da', true);

  // two staff and one other customer, all grown
  k.person(new Rng('kush-budtender'), -0.4, -d / 2 + 0.95, Math.PI, true, 0.8);
  k.person(new Rng('kush-guard'), -w / 2 + 0.55, dz, Math.PI / 2, false, 0);
  if (!k.phone) { k.person(new Rng('kush-customer'), 1.9, 0.3, Math.PI / 2, false, 0); k.col.solid(1.9, 0.3, 0.5, 0.5); }

  let carded = false, g = 0, b = 0;
  const spots: Spot[] = [
    { id: 'exit', kind: 'exit', x: 0, z: d / 2 - 0.7, r: 1.3, label: 'Leave' },
    { id: 'id', kind: 'use', x: -1.55, z: dz, r: 1.2, label: 'Show your ID', use: (a) => { a.say(GUARD[carded ? 1 : g]); carded = true; } },
    { id: 'counter', kind: 'use', x: 0, z: cz + 1.1, r: 1.6, label: `Buy a sealed bag ($${BAG.price})`, use: (a) => {
      if (!carded) { a.say('Budtender Juniper: "Card first, friend. The desk by the door. I do not make the rules, I laminate them."'); return; }
      if (!a.spend(BAG.price)) { a.say(`Budtender Juniper: "It is $${BAG.price}. I can offer you a free look at the jar."`); return; }
      a.say(`Sealed bag, $${BAG.price}. It goes in your pocket and stays there. ${BUD[b++ % BUD.length]}`);
    } },
    { id: 'menu', kind: 'use', x: 2.0, z: cz + 1.1, r: 1.0, label: 'Read the menu', use: (a) => a.say('Today: Bodega Cat Nap, G Train Delay, Alternate Side. Each card says what it costs and nothing else. The law insists.') },
    { id: 'bench', kind: 'use', x: bx - 0.8, z: 3.1, r: 0.9, label: 'Sit on the bench', use: (a) => a.say('You sit. A man beside nobody explains parking rules to nobody. Restful.') },
  ];

  return {
    id: 'shop:kush', group: k.finish(deps.materials), spawn: { x: 0, z: d / 2 - 2.3, heading: 0 }, dancers: 0, spots,
    camera: { minX: -w / 2, maxX: w / 2, minZ: -d / 2, maxZ: d / 2, ceil: h, dist: 2.7, height: 2.35, look: 1.35, fov: 64, blockers: k.blockers },
    update(t) { k.idle(t); },
  };
}
