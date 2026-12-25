/**
 * INSIDE1: Bravado Market inside. Checkouts on the left as you come in, produce on the right, three gondolas running back to a
 * wall of drink coolers. Every brand is invented. Door in the south wall.
 */
import { Rng } from '@/core/Rng';
import type { Room, RoomDeps, Spot } from '../rooms';
import { ShopKit } from './kit';
import { shopShell } from './shell';
import type { AtlasDef, Panel } from './atlas';

export const BRAVADO = { w: 14, d: 18, h: 3.5, origin: { x: 3600, z: 3000 } } as const;
export const SNACK = { price: 3, health: 15 }, DRINK = { price: 2, health: 10 };

const sign = (w: number, h: number, t: string, bg: string, fg: string): Panel => ({ kind: 'sign', w, h, text: t, bg, fg });

export const BRAVADO_ATLAS: AtlasDef = {
  name: 'bravado',
  panels: {
    box1: { kind: 'goods', w: 512, h: 80, what: 'box', seed: 1 }, box2: { kind: 'goods', w: 512, h: 80, what: 'box', seed: 2 },
    can1: { kind: 'goods', w: 512, h: 80, what: 'can', seed: 3 }, bag1: { kind: 'goods', w: 512, h: 80, what: 'bag', seed: 4 },
    bot1: { kind: 'goods', w: 512, h: 80, what: 'bottle', seed: 5 }, bot2: { kind: 'goods', w: 512, h: 80, what: 'bottle', seed: 6 },
    bag2: { kind: 'goods', w: 512, h: 80, what: 'bag', seed: 7 }, can2: { kind: 'goods', w: 512, h: 80, what: 'can', seed: 8 },
    name: sign(768, 96, 'BRAVADO MARKET', '#b3121c', '#ffffff'), slogan: sign(256, 96, 'FRESH-ISH.|ALWAYS CONFIDENT.', '#f2e7c6', '#8a1010'),
    a1: sign(256, 80, '1|CHIPS · REGRET', '#1f3f6e', '#ffffff'), a2: sign(256, 80, '2|CEREAL · MORE CEREAL', '#1f3f6e', '#ffffff'),
    a3: sign(256, 80, '3|CANS OF THINGS', '#1f3f6e', '#ffffff'), a4: sign(256, 80, '4|SOAP · CAT STUFF', '#1f3f6e', '#ffffff'),
    cold: sign(512, 64, 'COLD DRINKS · DAIRY · CLOSE THE DOOR', '#10242c', '#9fe8ff'), prod: sign(512, 64, 'PRODUCE · SQUEEZE POLITELY', '#2f6b33', '#f4f1d8'),
    bags: sign(256, 80, 'NO BAGS OVER|THE COUNTER', '#fff1cf', '#a81f1c'), lane: sign(256, 64, 'LANE CLOSED. FOREVER?', '#e2b21c', '#201800'),
    p1: sign(128, 64, '99¢|EACH-ISH', '#ffe14a', '#a81010'), p2: sign(128, 64, '2 FOR $3|OR 1 FOR $2', '#ffe14a', '#a81010'),
    p3: sign(128, 64, '$1.49|A LB', '#ffffff', '#1f5a26'), p4: sign(128, 64, 'WOW|$4.99', '#ff7a2a', '#241000'),
    rice: sign(128, 96, 'PERLA|JASMINE · 10 LB', '#e8dcb8', '#7a1f1f'), cat: sign(256, 64, 'THE CAT IS STAFF', '#f4ecd8', '#3a2414'),
    crate: sign(256, 64, 'BOTTLE RETURN 5¢', '#14532d', '#fde68a'), out: sign(128, 64, 'EXIT', '#14703c', '#ffffff'),
  },
};

const CASHIER = [
  'Cashier: "Bravado Market. We are very sure about our prices."',
  'Cashier: "Bag is ten cents. The confidence is free."',
  'Cashier: "If the avocado is hard, it believes in itself. Same."',
  'Cashier: "Cat does not give refunds either."',
];
const PRODUCE = [
  'Shopper: "Do not get the mangoes on a Monday. I will not explain."',
  'Shopper: "Twenty years I shop here. The sign has always said fresh-ish."',
  'Shopper: "Plantain goes black, it goes sweet. Do not throw it out, I am watching you."',
];

export function buildBravado(deps: RoomDeps): Room {
  const { w, d, h, origin } = BRAVADO;
  const k = new ShopKit('bravado', deps, origin, BRAVADO_ATLAS);
  const rng = new Rng('inside1-bravado');
  shopShell(k, rng, w, d, h, { wall: '#d9d2bd', dado: '#b7ad94', floorA: '#b9b09a', floorB: '#a39a86', tile: 0.6, ceil: '#cfcabd', grid: '#8f8a7e', window: '#bfd3da' });

  // red band round the walls, the name over the coolers, the way out over the door
  for (const [x, z, f, len] of [[0, -d / 2 + 0.02, 's', w], [-w / 2 + 0.02, 0, 'e', d], [w / 2 - 0.02, 0, 'w', d]] as const) k.face(x, 3.12, z, len, 0.2, f, '#a5262a');
  k.label('name', 0, 3.02, -d / 2 + 0.05, 4.4, 0.55, 's');
  k.label('slogan', -4.2, 2.98, -d / 2 + 0.05, 1.7, 0.64, 's'); k.label('cold', 3.9, 2.98, -d / 2 + 0.05, 2.9, 0.36, 's');
  k.label('out', 0, 2.85, d / 2 - 0.05, 0.7, 0.35, 'n');

  // coolers along the back wall
  k.block(0, -d / 2 + 0.3, w - 0.4, 0.6, 2.55);
  k.box(0, 0, -d / 2 + 0.3, w - 0.4, 0.3, 0.6, '#3a4248'); k.box(0, 2.4, -d / 2 + 0.3, w - 0.4, 0.2, 0.6, '#3a4248');
  k.face(0, 1.35, -d / 2 + 0.03, w - 0.4, 2.1, 's', '#d7eef2');
  const doors = 10, cw = (w - 0.4) / doors;
  const drinks = ['bot1', 'bot2', 'can1', 'can2'];
  for (let i = 0; i < doors; i++) {
    const x = -(w - 0.4) / 2 + (i + 0.5) * cw;
    for (let s = 0; s < 4; s++) {
      k.box(x, 0.36 + s * 0.51, -d / 2 + 0.28, cw - 0.04, 0.03, 0.46, '#e8eef0', true);
      k.label(drinks[(i + s) % 4], x, 0.57 + s * 0.51, -d / 2 + 0.48, cw - 0.1, 0.38, 's');
    }
    k.box(x - cw / 2, 0.3, -d / 2 + 0.6, 0.06, 2.1, 0.06, '#59646b'); k.box(x + cw / 2 - 0.14, 1.1, -d / 2 + 0.66, 0.03, 0.5, 0.03, '#c9ccd0');
    k.pane(x, 1.35, -d / 2 + 0.62, cw - 0.06, 2.1, 's');
  }

  // three gondolas, two faces each, four shelves a face, an end stack at the front
  const goods = ['box1', 'box2', 'can1', 'bag1', 'can2', 'bag2', 'bot1', 'box1'];
  const GX = [-3.5, -0.35, 2.8], z0 = -6.2, z1 = 1.4, len = z1 - z0;
  GX.forEach((x, g) => {
    k.block(x, (z0 + z1) / 2, 0.9, len, 1.75);
    k.box(x, 0, (z0 + z1) / 2, 0.86, 0.16, len, '#4a4742'); k.box(x, 0.16, (z0 + z1) / 2, 0.1, 1.55, len, '#9a958a');
    k.box(x, 0.16, z0 + 0.03, 0.86, 1.55, 0.06, '#9a958a'); k.box(x, 0.16, z1 - 0.03, 0.86, 1.55, 0.06, '#9a958a');
    for (let s = 0; s < 4; s++) {
      const y = 0.16 + s * 0.4;
      k.box(x, y, (z0 + z1) / 2, 0.82, 0.03, len, '#c9c4b6');
      for (const side of [-1, 1]) {
        const f = side < 0 ? 'w' : 'e'; // the side it is seen from
        for (let p = 0; p < 4; p++) {
          const seg = len / 4, cz = z0 + (p + 0.5) * seg;
          k.label(goods[(g * 3 + s + p + (side > 0 ? 2 : 0)) % goods.length], x + side * 0.3, y + 0.19, cz, seg - 0.05, 0.31, f, 0.9);
        }
        // a few things pulled forward, a few gaps: nobody has faced this shelf since morning
        for (let n = 0; n < 4; n++) {
          const cz = rng.range(z0 + 0.3, z1 - 0.3), bh = rng.range(0.12, 0.3);
          k.box(x + side * 0.38, y + 0.03, cz, 0.1, bh, rng.range(0.1, 0.24), rng.pick(['#b8342a', '#2b6c9e', '#d9a72a', '#35764a', '#d2702c', '#e6dfcb']));
        }
        k.box(x + side * 0.415, y - 0.02, (z0 + z1) / 2, 0.012, 0.05, len, '#e2b21c');
      }
    }
    // end stack and its price
    for (let r = 0; r < 3; r++) for (let c = 0; c < 3 - r; c++) k.box(x - 0.24 + c * 0.24 + r * 0.12, 0.16 + r * 0.24, z1 + 0.18, 0.22, 0.23, 0.22, ['#b8342a', '#2b6c9e', '#d9a72a'][g]);
    k.box(x, 0, z1 + 0.18, 0.86, 0.16, 0.36, '#6b4a2a'); k.col.solid(x, z1 + 0.18, 0.86, 0.36);
    k.label(['p1', 'p2', 'p4'][g], x, 1.18, z1 + 0.012, 0.6, 0.3, 's');
  });
  // hanging aisle numbers
  [-5.25, -1.93, 1.23, 4.3].forEach((x, i) => {
    for (const f of ['s', 'n'] as const) k.label(`a${i + 1}`, x, 2.9, -1.2 + (f === 's' ? 0.012 : -0.012), 1.2, 0.38, f);
    k.box(x - 0.45, 3.09, -1.2, 0.012, h - 3.09, 0.012, '#555555'); k.box(x + 0.45, 3.09, -1.2, 0.012, h - 3.09, 0.012, '#555555');
  });
  // shelving on the west wall
  k.block(-w / 2 + 0.22, -2.6, 0.44, 8.4, 1.9);
  k.face(-w / 2 + 0.02, 1.0, -2.6, 8.4, 1.9, 'e', '#8d887d');
  for (let s = 0; s < 4; s++) {
    k.box(-w / 2 + 0.24, 0.12 + s * 0.45, -2.6, 0.44, 0.04, 8.4, '#c9c4b6');
    for (let p = 0; p < 4; p++) k.label(goods[(s + p * 3) % goods.length], -w / 2 + 0.42, 0.34 + s * 0.45, -6.8 + (p + 0.5) * 2.1, 2.05, 0.36, 'e', 0.88);
  }
  // produce down the east wall: tilted crates heaped with fruit and greens
  const PX = w / 2 - 0.75;
  k.block(PX + 0.05, 1.0, 1.3, 8.0, 0.95);
  const fruit = ['#c8372a', '#e8861c', '#e3c02c', '#6d9e2e', '#7d2650', '#2f6b2a', '#d9b13a', '#a8c13f'];
  for (let i = 0; i < 8; i++) {
    const z = -2.5 + i * 1.0;
    k.box(PX + 0.1, 0, z, 1.1, 0.62, 0.94, '#7c5a36');
    for (let j = 0; j < 4; j++) {
      const x = PX - 0.32 + j * 0.27, y = 0.68 + j * 0.08;
      k.box(x, 0.6, z, 0.28, y - 0.62, 0.9, '#5b4126');
      for (let n = 0; n < 4; n++) k.ball(x + rng.range(-0.03, 0.03), y + 0.05 + rng.range(-0.01, 0.02), z - 0.33 + n * 0.22 + rng.range(-0.02, 0.02), rng.range(0.085, 0.11), fruit[i]);
    }
    k.label(['p3', 'p1', 'p2', 'p3'][i % 4], PX - 0.47, 0.42, z, 0.44, 0.22, 'w');
  }
  k.label('prod', w / 2 - 0.05, 2.35, 1.0, 4.2, 0.52, 'w');
  // a plantain box on the floor, sacks of rice, bottle returns, the fan up high
  for (let i = 0; i < 10; i++) k.box(w / 2 - 0.6 + rng.range(-0.3, 0.3), 0.3 + rng.range(0, 0.08), 5.55 + rng.range(-0.25, 0.25), 0.34, 0.07, 0.09, i % 3 ? '#a9b23a' : '#c9a52c');
  k.block(w / 2 - 0.6, 5.55, 0.9, 0.8, 0.3, '#8a6a42');
  for (let r = 0; r < 4; r++) { k.box(w / 2 - 0.55, r * 0.22, 7.6 + (r % 2) * 0.06, 0.8 - r * 0.04, 0.21, 1.1, '#e2d5ae'); k.label('rice', w / 2 - 0.98 + r * 0.02, r * 0.22 + 0.11, 7.5, 0.3, 0.2, 'w'); }
  k.col.solid(w / 2 - 0.55, 7.6, 0.85, 1.15);
  for (let i = 0; i < 3; i++) k.box(-w / 2 + 0.5, i * 0.3, 7.9, 0.5, 0.28, 0.5, ['#2b5d8a', '#8a2f1d', '#2b5d8a'][i]);
  k.col.solid(-w / 2 + 0.5, 7.9, 0.55, 0.55);
  k.label('crate', -w / 2 + 0.03, 1.35, 7.6, 1.2, 0.3, 'e');
  k.box(-w / 2 + 0.18, 2.35, 3.0, 0.2, 0.5, 0.5, '#d8d4c8'); k.cyl(-w / 2 + 0.3, 3.0, 0.06, 2.55, 2.66, '#444444');
  // two checkouts on the left; only one is open
  for (const [i, x] of [[0, -4.9], [1, -2.7]] as const) {
    k.block(x, 5.0, 0.75, 2.2, 0.95);
    k.box(x, 0, 5.0, 0.72, 0.9, 2.2, '#8a2f2a'); k.box(x, 0.9, 5.0, 0.8, 0.05, 2.28, '#c9ccd0'); k.box(x, 0.951, 5.35, 0.55, 0.01, 1.3, '#26282c');
    k.box(x - 0.1, 0.95, 4.2, 0.32, 0.26, 0.3, '#2c2f34'); k.box(x - 0.1, 1.21, 4.24, 0.34, 0.2, 0.04, '#7fd6a8', true);
    k.box(x - 0.33, 0.95, 4.0, 0.04, 1.35, 0.04, '#777777');
    k.box(x - 0.33, 2.3, 4.0, 0.3, 0.26, 0.3, i ? '#8a8a80' : '#ffe9a0', true);
  }
  k.label('lane', -2.7, 1.25, 6.13, 0.8, 0.2, 's');
  k.label('bags', -4.9, 0.55, 6.12, 0.72, 0.23, 's');
  // on the counter: gum, the store cat asleep on a cereal box, its sign
  for (let i = 0; i < 4; i++) k.box(-4.72, 0.95, 5.0 + i * 0.2, 0.2, 0.1, 0.16, ['#e0447c', '#2b6c9e', '#d9a72a', '#35764a'][i]);
  k.box(-5.0, 0.95, 5.85, 0.34, 0.26, 0.24, '#d9a72a'); k.ball(-5.0, 1.32, 5.82, 0.14, '#c9772e'); k.ball(-4.92, 1.32, 5.94, 0.12, '#c9772e'); k.ball(-4.86, 1.42, 6.02, 0.08, '#d98a3a');
  k.label('cat', -4.51, 0.6, 5.3, 0.9, 0.22, 'e');
  // carts and baskets by the door
  for (let i = 0; i < 3; i++) {
    const x = 2.6 + i * 0.3, z = 8.1;
    k.box(x, 0.55, z, 0.55, 0.05, 0.8, '#8d9499'); for (const dx of [-0.26, 0.26]) k.box(x + dx, 0.55, z, 0.03, 0.4, 0.8, '#8d9499');
    for (const dz of [-0.38, 0.38]) { k.box(x, 0.55, z + dz, 0.55, 0.4, 0.03, '#8d9499'); k.box(x, 0, z + dz * 0.8, 0.04, 0.55, 0.04, '#55595d'); }
    k.box(x, 1.0, z + 0.44, 0.55, 0.05, 0.05, '#b3121c');
  }
  k.col.solid(2.9, 8.1, 1.2, 0.85);
  for (let i = 0; i < 5; i++) k.box(1.55, i * 0.09, 8.5, 0.5, 0.08, 0.36, '#b3261a');
  // half-finished restocking and a mop job nobody came back to
  for (const [x, z] of [[1.95, -2.6], [2.1, -3.15]] as const) { k.box(x, 0, z, 0.42, 0.34, 0.4, '#9a7448'); k.box(x, 0.34, z, 0.44, 0.02, 0.1, '#c9a877', true); k.col.solid(x, z, 0.42, 0.4); }
  k.box(1.98, 0.36, -2.62, 0.36, 0.26, 0.34, '#8a6840');
  k.flat(-2.0, 0.012, 1.9, 0.9, 0.7, '#8b887c');
  for (const s of [-1, 1]) k.box(-1.7, 0, 1.9 + s * 0.11, 0.34, 0.62, 0.04, '#e8c21a');
  k.box(-1.7, 0.62, 1.9, 0.34, 0.04, 0.26, '#e8c21a'); k.col.solid(-1.7, 1.9, 0.36, 0.3);
  // tube lights over the aisles
  for (const x of [-5.25, -1.93, 1.23, 4.3]) for (const z of [-5.5, -1.8, 1.9, 5.6]) { k.box(x, h - 0.09, z, 0.34, 0.08, 1.7, '#d9d6cc'); k.box(x, h - 0.11, z, 0.2, 0.03, 1.6, '#fffcee', true); }

  // the people: the cashier at the open lane, two or three shoppers
  k.person(new Rng('bravado-cashier'), -5.65, 4.55, Math.PI / 2, true, 1);
  k.col.solid(-5.65, 4.55, 0.55, 0.55);
  const shop = (seed: string, x: number, z: number, heading: number, pose: number): void => { k.person(new Rng(seed), x, z, heading, false, pose); k.col.solid(x, z, 0.5, 0.5); };
  shop('bravado-shopper-1', -2.75, -3.6, -Math.PI / 2, 0.5);
  shop('bravado-shopper-2', 4.6, 0.2, Math.PI / 2, 0.7);
  if (!k.phone) shop('bravado-shopper-3', 0.6, -6.9, 0, 0);

  let c = 0, p = 0;
  const spots: Spot[] = [
    { id: 'exit', kind: 'exit', x: 0, z: d / 2 - 0.7, r: 1.3, label: 'Leave' },
    { id: 'snack', kind: 'use', x: -3.9, z: 5.0, r: 1.3, label: `Buy a snack ($${SNACK.price})`, use: (a) => {
      if (!a.spend(SNACK.price)) { a.say(`Cashier: "That is $${SNACK.price}. You have vibes."`); return; }
      a.eat(SNACK.health); a.say(`A bag of Krunk for $${SNACK.price}. ${CASHIER[c++ % CASHIER.length]}`);
    } },
    { id: 'drink', kind: 'use', x: -1.9, z: -7.4, r: 1.8, label: `Grab a cold drink ($${DRINK.price})`, use: (a) => {
      if (!a.spend(DRINK.price)) { a.say(`A Fizzlo is $${DRINK.price}. The door stays shut.`); return; }
      a.eat(DRINK.health); a.say(`You drink a Fizzlo ($${DRINK.price}) standing at the cooler, like a regular.`);
    } },
    // the produce regular has a different opinion every time
    { id: 'produce', kind: 'use', x: 4.4, z: 1.6, r: 1.3, label: 'Ask about the produce', use: (a) => a.say(PRODUCE[p++ % PRODUCE.length]) },
  ];

  return {
    id: 'shop:bravado', group: k.finish(deps.materials), spawn: { x: 0, z: d / 2 - 2.3, heading: 0 }, dancers: 0, spots,
    camera: { minX: -w / 2, maxX: w / 2, minZ: -d / 2, maxZ: d / 2, ceil: h, dist: 2.9, height: 2.45, look: 1.35, fov: 62, blockers: k.blockers },
    update(t) { k.idle(t); },
  };
}
