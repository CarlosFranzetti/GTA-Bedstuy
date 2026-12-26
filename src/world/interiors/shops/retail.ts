/**
 * STORES3: six more shops on DeKalb, one builder. A counter at the back with its keeper, rails and shelves round the walls, a
 * mirror on the east wall. F at a rail tries the next piece on, F at the counter pays, and leaving without paying puts it all back.
 * The mirror is a fixed lens in front of the player, not a reflection. Door in the south wall (+z). Every name is invented.
 */
import type * as THREE from 'three';
import { Rng } from '@/core/Rng';
import { BARE, playerStyle, type StyleSlot } from '@/core/PlayerStyle';
import { stock, type StyleItem } from '@/game/style/catalogue';
import type { Room, RoomDeps, Spot, SpotApi } from '../rooms';
import { ShopKit } from './kit';
import { shopShell, type ShellLook } from './shell';
import type { AtlasDef, Panel } from './atlas';
import { ROOMS, type Plan } from './retailRooms';

export type RetailId = 'hype' | 'cardigan' | 'crease' | 'screws' | 'fade' | 'battery';

const sign = (w: number, h: number, text: string, bg: string, fg: string): Panel => ({ kind: 'sign', w, h, text, bg, fg });

/** a rail, a shelf or a chair: what is offered there. `at` is west wall bays 0..2, 3 the middle, 4 the east wall */
interface Rail { slot: StyleSlot; at: 0 | 1 | 2 | 3 | 4; label: string }
/** a small thing bought outright */
interface Thing { id: string; name: string; price: number; say: string; at: 0 | 1 | 2 | 3 | 4 }

export interface RetailDef {
  id: RetailId;
  /** the prefix of its stock in the catalogue */
  prefix: string;
  w: number; d: number; h: number; origin: { x: number; z: number };
  look: ShellLook;
  name: string; wall: string; counter: string; sub: string; accent: string;
  rails: Rail[];
  things?: Thing[];
  keeper: string;
  lines: string[];
  /** a second person in the shop */
  customer?: string[];
}

const look = (wall: string, dado: string, floorA: string, floorB: string, ceil = '#cfccc0'): ShellLook => ({ wall, dado, floorA, floorB, tile: 0.7, ceil, grid: '#8f8d84', window: '#bfd8e0' });

export const RETAIL: Record<RetailId, RetailDef> = {
  hype: {
    id: 'hype', prefix: 'st-', w: 6, d: 9, h: 3.3, origin: { x: 3720, z: 3400 }, name: 'HYPE TAX', wall: 'DROPS DAILY. YOU MISSED THEM.', counter: 'PRICES INCLUDE THE WAIT', sub: '#141414', accent: '#ff5a1f',
    look: look('#d9d6cf', '#3a3a3e', '#6f6c66', '#64615c', '#d2cfc6'),
    rails: [{ slot: 'outfit', at: 4, label: 'Try on a whole set' }, { slot: 'top', at: 0, label: 'Try on a top' }, { slot: 'bottom', at: 1, label: 'Try on trousers' }, { slot: 'shoes', at: 2, label: 'Try on the high-tops' }, { slot: 'hat', at: 3, label: 'Try on a hat' }],
    keeper: 'Zee', lines: ['Zee: "Limited. There are only as many as we have."', 'Zee: "No returns. Returning is very last season."', 'Zee: "A man queued two days for that hoodie. It was not on sale yet. It still is not."'],
    customer: ['"I am not buying. I am seeing who else is."', '"If I wear it once it is an investment. If I wear it twice it is laundry."'],
  },
  cardigan: {
    id: 'cardigan', prefix: 'th-', w: 4.6, d: 10, h: 2.85, origin: { x: 3720, z: 3480 }, name: "DEAD MAN'S CARDIGAN", wall: 'PRE-LOVED. SOME STILL GRIEVING.', counter: 'NO HAGGLING. SOME SIGHING.', sub: '#4a3424', accent: '#e8d9a8',
    look: look('#c2b497', '#6a5238', '#8a6a48', '#7c5e40', '#c9bfa6'),
    rails: [{ slot: 'outfit', at: 4, label: 'Try on a suit' }, { slot: 'top', at: 0, label: 'Try on a jacket or shirt' }, { slot: 'bottom', at: 1, label: 'Try on trousers' }, { slot: 'shoes', at: 2, label: 'Try on the shoes' }, { slot: 'hat', at: 3, label: 'Try on a hat' }],
    keeper: 'Mrs. Ogundipe', lines: ['Mrs. Ogundipe: "Everything here had one careful owner. Careful is a strong word."', 'Mrs. Ogundipe: "Check the pockets. What you find is yours, unless it is a ferry ticket, I collect those."', 'Mrs. Ogundipe: "That trench has solved nothing. Do not expect it to."'],
    customer: ['"I donated this sweater in spring. Now it is eleven dollars. Good for it."'],
  },
  crease: {
    id: 'crease', prefix: 'sn-', w: 5.2, d: 8, h: 3.1, origin: { x: 3720, z: 3560 }, name: 'CREASE ANXIETY', wall: 'DO NOT BEND YOUR FOOT', counter: 'WALK AT YOUR OWN RISK', sub: '#1f2a3a', accent: '#d8f04a',
    look: look('#dfe2e4', '#232b3b', '#b9b4a8', '#aaa59a', '#dcdcd8'),
    rails: [{ slot: 'shoes', at: 0, label: 'Try on sneakers' }],
    keeper: 'Dre', lines: ['Dre: "Those are deadstock. The stock is fine. The feeling is dead."', 'Dre: "You can wear them outside. I have seen it done. I looked away."', 'Dre: "We clean soles for free and judge them for free."'],
    customer: ['"I have nineteen pairs and two feet. I am doing the math."'],
  },
  screws: {
    id: 'screws', prefix: 'hw-', w: 5, d: 9, h: 3.2, origin: { x: 3720, z: 3640 }, name: 'WRONG SIZE SCREWS', wall: 'BACK AGAIN? SURE.', counter: 'KEYS CUT. SOME FIT.', sub: '#8a2f1d', accent: '#ffe27a',
    look: look('#c9c4ae', '#4f5a44', '#8f8b80', '#86827a'),
    rails: [{ slot: 'hat', at: 0, label: 'Try on the hard hat' }, { slot: 'top', at: 1, label: 'Try on the hi-vis vest' }, { slot: 'bottom', at: 2, label: 'Try on work trousers' }, { slot: 'shoes', at: 4, label: 'Try on steel-toe boots' }],
    things: [{ id: 'flashlight', name: 'a flashlight', price: 9, say: 'You own a flashlight. Batteries are sold separately, on another day, in another shop.', at: 3 }],
    keeper: 'Sal', lines: ['Sal: "Bring me the old one. No, the other old one."', 'Sal: "That is not a screw. That is a feeling about a screw."', 'Sal: "Your landlord was in. He bought one washer and left upset."'],
  },
  fade: {
    id: 'fade', prefix: '', w: 4.6, d: 8, h: 2.9, origin: { x: 3720, z: 3720 }, name: 'FADE TO BROKE', wall: 'A CUT ABOVE YOUR BUDGET', counter: 'PAY WHEN YOU LOOK', sub: '#1d2a44', accent: '#f2f2f2',
    look: look('#b7c3cc', '#1d2a44', '#d6d2c4', '#3a3a3e'),
    rails: [{ slot: 'hair', at: 0, label: 'Sit for a haircut' }, { slot: 'beard', at: 1, label: 'Sit for a shave or beard' }],
    keeper: 'Curtis', lines: ['Curtis: "Hold still. I have opinions and clippers."', 'Curtis: "Who did this to you last time? Do not say. I know. I know."', 'Curtis: "I can fix it. I cannot fix why you did it."'],
    customer: ['"Twenty minutes, he said. That was before the news came on."', '"The Knicks. Do not start me."'],
  },
  battery: {
    id: 'battery', prefix: 'no-', w: 4.8, d: 7.5, h: 3.0, origin: { x: 3720, z: 3800 }, name: 'TWO PERCENT BATTERY', wall: 'SCREENS. PORTS. PRAYERS.', counter: 'WE FIX IT OR WE KNOW A GUY', sub: '#10141a', accent: '#4ad8ff',
    look: look('#cfd6da', '#27323c', '#9aa0a4', '#8c9296'),
    rails: [],
    things: [
      { id: 'phone-charger', name: 'a charger', price: 14, say: 'A charger. It works if you hold it at the angle the man shows you.', at: 0 },
      { id: 'phone-case', name: 'a phone case', price: 12, say: 'A clear case. It will be yellow by spring.', at: 1 },
      { id: 'phone-earbuds', name: 'earbuds', price: 19, say: 'Earbuds. One of them is slightly louder, at no extra charge.', at: 4 },
    ],
    keeper: 'Farid', lines: ['Farid: "Your screen is cracked. Your heart I cannot do."', 'Farid: "Have you tried turning your life off and on?"', 'Farid: "I have nine hundred chargers and yours is the other one."'],
    customer: ['"It was at two percent when I came in. I am at two percent."'],
  },
};

function atlasOf(r: RetailDef): AtlasDef {
  return {
    name: `retail-${r.id}`,
    panels: {
      name: sign(768, 112, r.name, r.sub, r.accent), wall: sign(512, 80, r.wall, '#f1ead6', '#23242a'), counter: sign(384, 64, r.counter, r.accent, '#14161a'),
      look: sign(256, 48, 'LOOK. THEN PAY.', r.sub, r.accent), out: sign(128, 64, 'EXIT', '#14703c', '#ffffff'),
      // a shop with its own layout paints its own pictures; the others have shelves of packets
      ...(ROOMS[r.id]?.panels ?? { boxes: { kind: 'goods', w: 512, h: 80, what: 'box', seed: r.id.length * 7 }, packs: { kind: 'goods', w: 512, h: 80, what: r.id === 'screws' ? 'can' : 'pouch', seed: r.id.length * 11 } }),
    },
  };
}

/** where the five bays are: the thing's centre and where the player stands for it */
function bay(r: RetailDef, at: number): { x: number; z: number; px: number; pz: number; face: 'e' | 'w' | 's' } {
  const { w, d } = r, z = [-d / 2 + 2.0, -d / 2 + 4.1, d / 2 - 2.4][at % 3];
  if (at === 3) return { x: -0.35, z: 0.3, px: -0.35, pz: 1.45, face: 's' };
  if (at === 4) return { x: w / 2 - 0.4, z: -d / 2 + 2.6, px: w / 2 - 1.45, pz: -d / 2 + 2.6, face: 'w' };
  return { x: -w / 2 + 0.4, z, px: -w / 2 + 1.45, pz: z, face: 'e' };
}

/** the goods of one rail, in the colours of what is sold there */
function dressBay(k: ShopKit, r: RetailDef, at: number, slot: StyleSlot | 'thing', items: readonly StyleItem[]): void {
  const b = bay(r, at), along = b.face !== 's';
  const len = at === 3 ? 1.3 : 1.6;
  const put = (u: number, y: number, deep: number, wide: number, h: number, c: string, out = 0): void => {
    if (along) k.box(b.x + (b.face === 'e' ? out : -out), y, b.z + u, deep, h, wide, c);
    else k.box(b.x + u, y, b.z + out, wide, h, deep, c);
  };
  const tint = (i: number): string => items[i % Math.max(1, items.length)]?.tint ?? ['#e6dfcb', '#2b6c9e', '#c8372a', '#35764a'][i % 4];
  if (slot === 'top' || slot === 'outfit' || slot === 'bottom') {
    // a rail on two posts with things on hangers
    for (const s of [-1, 1]) put(s * len / 2, 0, 0.05, 0.05, 1.68, '#8a8f94');
    put(0, 1.66, 0.04, len, 0.03, '#aab0b4');
    for (let i = 0; i < 9; i++) {
      const u = -len / 2 + 0.14 + i * (len - 0.28) / 8, c = tint(i);
      if (slot === 'bottom') { put(u, 0.7, 0.34, 0.07, 0.9, c); put(u, 1.58, 0.36, 0.08, 0.05, '#2a241e'); continue; }
      put(u, 0.95, 0.46, 0.08, 0.6, c); put(u, 1.55, 0.3, 0.075, 0.08, c);
      if (slot === 'outfit') put(u, 0.35, 0.3, 0.07, 0.6, '#2a2c32');
    }
  } else if (slot === 'shoes') {
    for (const s of [-1, 1]) put(s * len / 2, 0, 0.3, 0.04, 1.74, '#3c3d40'); // uprights
    for (let s = 0; s < 4; s++) {
      const y = 0.45 + s * 0.42;
      put(0, y, 0.34, len, 0.03, '#d9cfb4');
      for (let i = 0; i < 4; i++) { const u = -len / 2 + 0.22 + i * (len - 0.44) / 3, c = tint(s * 4 + i); put(u, y + 0.03, 0.26, 0.13, 0.05, '#e9e6da'); put(u, y + 0.08, 0.2, 0.12, 0.08, c, -0.02); put(u, y + 0.16, 0.09, 0.11, 0.05, c, -0.07); }
    }
  } else if (slot === 'hat') {
    for (const s of [-1, 1]) put(s * len / 2, 0, 0.26, 0.04, 1.59, '#3c3d40');
    for (let s = 0; s < 3; s++) {
      const y = 0.8 + s * 0.38;
      put(0, y, 0.3, len, 0.03, '#6b5238');
      for (let i = 0; i < 4; i++) { const u = -len / 2 + 0.22 + i * (len - 0.44) / 3, c = tint(s + i); put(u, y + 0.03, 0.22, 0.24, 0.03, c); put(u, y + 0.06, 0.17, 0.17, 0.1, c); }
    }
  } else if (slot === 'thing') {
    put(0, 0, 0.42, len, 0.9, '#3a3f44'); put(0, 0.9, 0.46, len, 0.04, '#d9cfb4');
    for (let i = 0; i < 8; i++) { const u = -len / 2 + 0.13 + i * (len - 0.26) / 7; put(u, 0.94, 0.14, 0.11, r.id === 'battery' ? 0.02 : 0.16, ['#14161a', '#c8372a', '#2b6c9e', '#e8c21a'][i % 4]); }
    k.label('boxes', b.x + (b.face === 'e' ? -0.2 : b.face === 'w' ? 0.2 : 0), 1.5, b.z + (b.face === 's' ? -0.1 : 0), 1.5, 0.28, b.face, 0.95);
  } else {
    // the barber's chair, the glass and the shelf under it
    const cx = b.x + (b.face === 'e' ? 0.55 : -0.55);
    k.cyl(cx, b.z, 0.26, 0, 0.06, '#aab0b4', 8); k.cyl(cx, b.z, 0.07, 0.06, 0.42, '#aab0b4'); k.box(cx, 0.42, b.z, 0.55, 0.12, 0.55, '#8a1c1c'); k.box(cx - 0.3, 0.5, b.z, 0.1, 0.65, 0.5, '#8a1c1c');
    for (const s of [-1, 1]) k.box(cx, 0.66, b.z + s * 0.3, 0.5, 0.05, 0.07, '#3c3d40');
    k.face(-r.w / 2 + 0.02, 1.55, b.z, 1.1, 1.1, 'e', '#e2eef4'); k.box(-r.w / 2 + 0.16, 0.86, b.z, 0.3, 0.04, 1.2, '#d9cfb4');
    for (let i = 0; i < 5; i++) k.cyl(-r.w / 2 + 0.16, b.z - 0.4 + i * 0.2, 0.035, 0.9, 1.04 + (i % 2) * 0.06, ['#2b6c9e', '#e6dfcb', '#35764a'][i % 3], 5);
    k.col.solid(cx, b.z, 0.6, 0.6);
    return;
  }
  k.contact(b.x, b.z, along ? 0.5 : len, along ? len : 0.5);
  k.col.solid(b.x, b.z, along ? 0.55 : len + 0.1, along ? len + 0.1 : 0.55);
}

const money = (n: number): string => `$${n}`;

/** the counter: pays for what is on trial; the label says what it would cost */
function till(r: RetailDef, spot: Spot): (a: SpotApi) => void {
  return (a) => {
    const res = a.style.buy();
    if (res === 'nothing') { a.say(r.rails.length ? `${r.keeper}: "Try something on first. I do not sell ideas."` : `${r.keeper}: "Pick something off the shelf. It is all cash and hope."`); return; }
    if (res === 'poor') { a.say(`${r.keeper}: "That comes to ${money(a.style.bill().total)}." You are short. It goes nowhere until you are not.`); return; }
    spot.label = 'Pay at the counter';
    a.say(res.total ? `Paid ${money(res.total)}: ${res.items.map((i) => i.name).join(', ')}. ${r.id === 'fade' ? 'He spins the chair so you can admire his work.' : 'You walk out in it.'}` : 'Already yours. You put it back on.');
  };
}

/** the first six rooms' plan (STORES3), for a shop that has no layout of its own yet */
function boxRoom(k: ShopKit, r: RetailDef): Plan {
  const { w, d, h } = r, rng = new Rng(`stores3-${r.id}`);
  k.solid.dim = 0.86;
  shopShell(k, rng, w, d, h, r.look);
  k.label('name', 0, h - 0.42, -d / 2 + 0.05, 3.6, 0.52, 's');
  k.label('wall', 0, h - 0.92, -d / 2 + 0.05, 2.9, 0.42, 's');
  k.label('out', 0, 2.85, d / 2 - 0.05, 0.6, 0.3, 'n');

  // the counter at the back, the till on it and stock behind
  const cz = -d / 2 + 1.25;
  k.box(0.7, 0, cz, 2.4, 1.0, 0.55, r.sub); k.box(0.7, 1.0, cz, 2.5, 0.05, 0.66, '#d9cfb4');
  k.label('counter', 0.7, 0.6, cz + 0.285, 1.9, 0.32, 's');
  k.box(1.55, 1.05, cz, 0.34, 0.2, 0.26, '#3a3f44'); k.box(1.55, 1.25, cz - 0.08, 0.26, 0.16, 0.04, '#14181c');
  k.block(0.7, cz, 2.5, 0.66, 1.05);
  for (let s = 0; s < 3; s++) { k.box(-1.6, 0.7 + s * 0.45, -d / 2 + 0.16, 1.7, 0.03, 0.28, '#6b5238'); k.label(s % 2 ? 'packs' : 'boxes', -1.6, 0.86 + s * 0.45, -d / 2 + 0.2, 1.6, 0.28, 's', 0.95); }
  k.col.solid(-1.6, -d / 2 + 0.16, 1.8, 0.34);

  // the mirror on the east wall: a tall pale pane in a frame (a lens stands in for the reflection)
  const mz = d / 2 - 2.6, mx = w / 2 - 0.02;
  k.face(mx, 1.2, mz, 1.1, 2.1, 'w', '#5b3a24'); k.face(mx - 0.006, 1.2, mz, 0.96, 1.96, 'w', '#cfe2ea', 1.02); k.face(mx - 0.012, 1.45, mz - 0.22, 0.06, 1.2, 'w', '#f4fbff', 1.02);
  k.label('look', mx - 0.02, 2.42, mz, 0.9, 0.17, 'w');

  for (const rail of r.rails) dressBay(k, r, rail.at, rail.slot, stock(r.prefix, rail.slot));
  for (const t of r.things ?? []) dressBay(k, r, t.at, 'thing', []);
  // tubes and a mat at the door
  for (const x of [-w / 4, w / 4]) for (let z = -d / 2 + 1.6; z < d / 2 - 0.8; z += 2.6) { k.box(x, h - 0.09, z, 0.3, 0.07, 1.3, '#d9d6cc'); k.box(x, h - 0.11, z, 0.18, 0.03, 1.2, '#f4fbff', true); }
  k.flat(0, 0.012, d / 2 - 0.6, 1.5, 0.7, '#3a332b');

  const rails: Plan['rails'] = {};
  for (const rail of r.rails) { const b = bay(r, rail.at); rails[rail.slot] = [b.px, b.pz]; }
  const sx = w / 2 - 2.3, clothes = r.rails.some((x) => x.slot !== 'hair' && x.slot !== 'beard');
  if (clothes) { k.box(-w / 2 + 0.3, 0, d / 2 - 0.9, 0.35, 0.45, 0.9, '#6b5238'); k.col.solid(-w / 2 + 0.3, d / 2 - 0.9, 0.4, 0.9); }
  return {
    keeper: { x: 0.6, z: cz - 0.62, heading: Math.PI, arms: 0.6 }, till: [0.9, cz + 0.95], talk: [-0.7, cz + 0.95], rails,
    mirror: r.rails.length ? { x: sx, z: mz, r: 0.8, lens: [w / 2 - 0.25, 1.45, mz] } : undefined,
    own: clothes ? [-w / 2 + 1.3, d / 2 - 0.9] : undefined,
    customer: r.customer ? { x: w / 2 - 0.9, z: d / 2 - 1.1, heading: -Math.PI / 2, seated: false, spot: [w / 2 - 1.65, d / 2 - 1.1] } : undefined,
    light: () => undefined,
  };
}

export function buildRetail(deps: RoomDeps, id: RetailId): Room {
  const r = RETAIL[id], { w, d, h } = r, atlas = atlasOf(r);
  const k = new ShopKit(`retail-${id}`, deps, r.origin, atlas);
  const layout = ROOMS[id];
  if (layout) { k.solid.dim = 1; k.art.dim = 1; }
  const plan = layout ? layout.build(k, atlas, new Rng(`shoplook-${id}`)) : boxRoom(k, r);
  if (layout) k.label('out', 0, h - 0.24, d / 2 - 0.05, 0.5, 0.25, 'n');

  const keep = plan.keeper;
  k.person(new Rng(`${id}-keeper`), keep.x, keep.z, keep.heading, true, keep.arms);
  const customer = k.phone || !r.customer ? undefined : plan.customer;
  if (customer?.seated) k.sit(new Rng(`${id}-customer`), customer.x, customer.z, customer.heading);
  else if (customer) { k.person(new Rng(`${id}-customer`), customer.x, customer.z, customer.heading); k.col.solid(customer.x, customer.z, 0.45, 0.45); }

  let line = 0, other = 0;
  const tillSpot: Spot = { id: 'till', kind: 'use', x: plan.till[0], z: plan.till[1], r: 0.85, label: 'Pay at the counter' };
  tillSpot.use = till(r, tillSpot);
  const spots: Spot[] = [
    { id: 'exit', kind: 'exit', x: 0, z: d / 2 - 0.7, r: layout ? 0.9 : 1.2, label: 'Leave' },
    ...(r.rails.length ? [tillSpot] : []), // the phone shop is paid at the shelf
    { id: 'keeper', kind: 'use', x: plan.talk[0], z: plan.talk[1], r: 0.75, label: `Talk to ${r.keeper}`, use: (a) => a.say(r.lines[line++ % r.lines.length]) },
  ];
  for (const rail of r.rails) {
    const [x, z] = plan.rails[rail.slot]!, list = stock(r.prefix, rail.slot);
    spots.push({ id: `rail-${rail.slot}`, kind: 'use', x, z, r: 0.85, label: rail.label, use: (a) => {
      const item = a.style.cycle(list), total = a.style.bill().total;
      tillSpot.label = total ? `Pay at the counter (${money(total)})` : 'Pay at the counter';
      a.say(item ? `On you: ${item.name}, ${a.style.owns(item.id) ? 'already yours' : money(item.price)}. F for the next.` : 'Back on the rail. F to start again.');
    } });
  }
  for (const t of r.things ?? []) {
    const b = bay(r, t.at), [tx, tz] = plan.things?.[t.id] ?? [b.px, b.pz];
    spots.push({ id: t.id, kind: 'use', x: tx, z: tz, r: 0.85, label: `Buy ${t.name} (${money(t.price)})`, use: (a) => {
      if (!a.spend(t.price)) { a.say(`${t.name[0].toUpperCase()}${t.name.slice(1)} costs ${money(t.price)}. You are short.`); return; }
      a.give(t.id); a.say(t.say);
    } });
  }
  const m = plan.mirror;
  if (m && r.rails.length) {
    spots.push({ id: 'mirror', kind: 'use', x: m.x, z: m.z, r: m.r, label: 'Look in the mirror', use: (a) => {
      a.mirror({ x: m.x, z: m.z, heading: Math.PI / 2 }, { x: m.lens[0], y: m.lens[1], z: m.lens[2], ly: 1.0 });
      if (playerStyle.mirror) a.say(playerStyle.worn.hat === BARE ? 'No hat, no hiding. Walk away when you have seen enough.' : 'You look. You look back. Walk away when you have seen enough.');
    } });
  }
  if (plan.own) spots.push({ id: 'own', kind: 'use', x: plan.own[0], z: plan.own[1], r: 0.65, label: 'Change back into your own clothes', use: (a) => { a.style.ownClothes(); tillSpot.label = 'Pay at the counter'; a.say('Your own clothes. Nothing you bought is lost.'); } });
  if (customer) spots.push({ id: 'customer', kind: 'use', x: customer.spot[0], z: customer.spot[1], r: 0.6, label: 'Listen to the other customer', use: (a) => a.say(r.customer![other++ % r.customer!.length]) });

  plan.light();
  const group = k.finish(deps.materials);
  // SHOPLOOK2: these rooms are closed boxes, but the elevated line (44k triangles) was drawn through their walls: off while inside
  let outside: { visible: boolean } | undefined, was = true;
  return {
    enter() { let top: THREE.Object3D = group; while (top.parent) top = top.parent; outside = top.getObjectByName('el:real'); if (outside) { was = outside.visible; outside.visible = false; } },
    leave() { if (outside) outside.visible = was; outside = undefined; },
    id: `shop:${id}`, group, spawn: { x: 0, z: d / 2 - (layout ? 1.75 : 2.0), heading: 0 }, dancers: 0, spots,
    camera: { minX: -w / 2, maxX: w / 2, minZ: -d / 2, maxZ: d / 2, ceil: h, dist: layout ? 2.5 : 2.8, height: layout ? 2.2 : 2.35, look: 1.2, fov: 66, blockers: k.blockers },
    update(t) { k.idle(t); },
  };
}
