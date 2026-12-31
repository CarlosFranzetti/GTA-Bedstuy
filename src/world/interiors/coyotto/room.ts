/**
 * COYOTTOIN: Coyotto inside, from the owner's words (31 Dec): a long bar that curves at the far end, turntables and a mixer ON the
 * bar (no DJ booth: people spin from either side of it), a few diner booths, a dog or two, three bathrooms at the back, a photobooth,
 * a crooked banner for RA-NYC, a small crooked poster for DISCOGS STREAM, and the neon coyote kept on the wall behind the bar.
 * Everything static is three merged meshes (shop kit); the people, the dogs and the photobooth's camera load on the first visit.
 */
import * as THREE from 'three';
import type { RoomCamSpec } from '@/core/RoomCamera';
import type { Room, RoomDeps, Spot } from '../rooms';
import { ShopKit } from '../shops/kit';
import { uvOf } from '../shops/atlas';
import { bakeLight, cone, rod, sheet, skin, type Foot, type Lamp } from '../shops/retailParts';
import { COYOTTO_ATLAS } from './art';
import {
  BACK_Z, BANNER, BAR, BAR_R, BOOTH, BOOTHS, COYOTTO_ID, DECKS, DISCOGS_STREAM_URL, PHOTOBOOTH, PHOTO_SPOT, POSTER, RA_NYC_URL, ROOM, SPAWN, STOOL, STOOLS,
  WC1_ID, WC_DOORS, WC_ID, barSolids, bendPoints, boothSeat, openApp, singleFree,
} from './config';

type P = [number, number, number];
const W = ROOM.w, D = ROOM.d, H = ROOM.h, HX = W / 2, HZ = D / 2;

/** which single bathroom the player went into, so he comes back out of the same door */
export const lastSingle = { x: WC_DOORS.a as number };

const OCCUPIED: readonly string[] = [
  'Occupied. Somebody in there is humming the long version.',
  'Occupied. A voice says "one minute", in the tone of five.',
  'Locked. There is a line, and you are it.',
];
export const DECK_LINES = {
  none: 'Two turntables and a mixer on the bar. Nobody is on. The needle is waiting.',
  front: 'A regular is spinning from the wrong side of the bar, leaning right over it. It works.',
  back: 'The bartender is mixing with one hand and pouring with the other.',
} as const;

export interface BarPeople { enter(): void; leave(): void; update(t: number, dt: number, player: { x: number; z: number } | null): void; readonly spinning: 'none' | 'front' | 'back' }
export interface BarBooth { readonly busy: boolean; start(api: Parameters<NonNullable<Spot['use']>>[0]): void; update(dt: number): void; close(): void }

export function buildCoyottoRoom(deps: RoomDeps): Room {
  const k = new ShopKit('coyotto', deps, ROOM.origin, COYOTTO_ATLAS);
  const feet: Foot[] = [], lamps: Lamp[] = [];
  /** a quad seen from the side `toward` is on */
  const Q = (soup: ShopKit['solid'], a: P, b: P, c: P, d: P, toward: P, color: string | number, shade = 1, uv?: [number, number, number, number]): void => {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2];
    const n = (uy * vz - uz * vy) * (toward[0] - a[0]) + (uz * vx - ux * vz) * (toward[1] - a[1]) + (ux * vy - uy * vx) * (toward[2] - a[2]);
    if (n >= 0) soup.quad(a, b, c, d, color, shade, uv); else soup.quad(b, a, d, c, color, shade, uv);
  };
  const solid = (x: number, z: number, w: number, d: number, top: number): void => { feet.push({ x, z, w, d }); k.col.solid(x, z, w, d); if (top > 1.3) k.blockers.push({ x, z, w, d, top }); };

  // ---- the shell: worn checker floor, dark oxblood walls over a wood dado, a black ceiling
  k.col.walls(W, D);
  skin(k, COYOTTO_ATLAS, 'floor', [-HX, 0, HZ], [W, 0, 0], [0, 0, -D], 1.3, 2);
  sheet(k, [-HX, H, -HZ], [W, 0, 0], [0, 0, D], '#16110f', 0.8);
  for (const [o, u] of [[[-HX, 0, -HZ], [W, 0, 0]], [[HX, 0, HZ], [-W, 0, 0]], [[-HX, 0, HZ], [0, 0, -D]], [[HX, 0, -HZ], [0, 0, D]]] as Array<[P, P]>) {
    sheet(k, [o[0], 1.05, o[2]], u, [0, H - 1.05, 0], '#5a2420', 0.6);
    skin(k, COYOTTO_ATLAS, 'wood', o, u, [0, 1.05, 0], 1.05, 2, 0.8);
  }
  // the street door in the south wall, and the small window beside it with the night in it
  k.box(0, 0, HZ - 0.03, 1.1, 2.1, 0.05, '#17151a'); k.box(0.36, 1.0, HZ - 0.08, 0.05, 0.22, 0.04, '#b59a5a');
  k.box(1.85, 1.3, HZ - 0.03, 0.9, 0.9, 0.04, '#241a14'); k.label('neon', 1.85, 1.75, HZ - 0.06, 0.78, 0.6, 'n', 1.7);

  // ---- the bar: straight down the east side, then round to the wall
  const len = BAR.z0 - BAR.z1, mid = (BAR.z0 + BAR.z1) / 2, x0 = BAR.x0, x1 = BAR.x0 + BAR.depth, top = BAR.top;
  k.box(x0 + BAR.depth / 2, 0, mid, BAR.depth, top - 0.07, len, '#3a2416');
  skin(k, COYOTTO_ATLAS, 'wood', [x0 - 0.004, 0.1, BAR.z1], [0, 0, len], [0, top - 0.2, 0], 0.95, 2, 1);
  k.box(x0 + BAR.depth / 2 - 0.05, top - 0.07, mid, BAR.depth + 0.22, 0.07, len, '#6a4226');
  k.box(x0 + BAR.depth / 2, 0, BAR.z0 + 0.04, BAR.depth, top - 0.07, 0.08, '#2c1a10'); // the end by the door
  rod(k, [x0 - 0.13, STOOL.rail - 0.06, BAR.z0], [x0 - 0.13, STOOL.rail - 0.06, BAR.z1], 0.045, '#b08a3e');
  {
    const outer = bendPoints(10), inner = bendPoints(10, BAR.depth), lip = bendPoints(10, -0.16), rail = bendPoints(10, -0.13), c: P = [BAR.cx, 0.5, BAR.z1];
    for (let i = 0; i < 10; i++) {
      const a = outer[i], b = outer[i + 1], e = inner[i], f = inner[i + 1], l0 = lip[i], l1 = lip[i + 1], away: P = [a.x - (c[0] - a.x), 0.5, a.z - (c[2] - a.z)];
      Q(k.solid, [a.x, 0, a.z], [b.x, 0, b.z], [b.x, top - 0.07, b.z], [a.x, top - 0.07, a.z], away, i % 2 ? '#4a2c18' : '#54321b', 0.92);
      Q(k.solid, [e.x, 0, e.z], [f.x, 0, f.z], [f.x, top - 0.07, f.z], [e.x, top - 0.07, e.z], c, '#2c1a10', 0.8);
      Q(k.solid, [l0.x, top, l0.z], [l1.x, top, l1.z], [f.x, top, f.z], [e.x, top, e.z], [a.x, 9, a.z], '#6a4226', 1);
      Q(k.solid, [l0.x, top - 0.07, l0.z], [l1.x, top - 0.07, l1.z], [l1.x, top, l1.z], [l0.x, top, l0.z], away, '#5a3820', 0.85);
      rod(k, [rail[i].x, STOOL.rail - 0.06, rail[i].z], [rail[i + 1].x, STOOL.rail - 0.06, rail[i + 1].z], 0.045, '#b08a3e');
    }
  }
  for (const [x, z, w, d] of barSolids()) solid(x, z, w, d, top);
  // the back bar on the east wall: a low counter, two shelves of bottles against a mirror, the neon above
  k.box(HX - 0.19, 0, 0.9, 0.38, 0.9, 6.4, '#2c1a10'); k.box(HX - 0.19, 0.9, 0.9, 0.42, 0.04, 6.4, '#5a3820');
  for (const [y, zs] of [[1.02, [-1.6, 0.1, 1.8, 3.5]], [1.5, [-1.6, 0.1, 1.8, 3.5]]] as Array<[number, number[]]>) {
    for (const z of zs) k.label('bottles', HX - 0.03, y + 0.2, z, 1.66, 0.42, 'w', 1.5);
    k.box(HX - 0.12, y - 0.04, 0.95, 0.24, 0.035, 6.9, '#3a2416');
  }
  k.col.solid(HX - 0.19, 0.9, 0.4, 6.4);
  k.label('neon', HX - 0.025, 2.42, 0.9, 1.56, 1.17, 'w', 2);
  k.label('menu', HX - 0.03, 2.3, 3.6, 0.62, 0.86, 'w', 1.2);
  lamps.push({ x: HX - 0.5, y: 2.4, z: 0.9, r: 2.3, power: 0.75, color: [1, 0.55, 0.25] }, { x: HX - 0.6, y: 2.5, z: 0.2, r: 1.2, power: 0.3, color: [0.4, 0.75, 1] });
  // taps, a till, glasses, a bowl of something on the counter
  for (const z of [2.9, 3.02, 3.14]) { rod(k, [x1 - 0.12, top, z], [x1 - 0.12, top + 0.3, z], 0.03, '#c9ccd0'); k.box(x1 - 0.2, top + 0.26, z, 0.14, 0.03, 0.03, '#1d1a17'); }
  k.box(x1 - 0.14, top, 0.2, 0.26, 0.2, 0.3, '#2a2c30'); k.box(x1 - 0.2, top + 0.2, 0.2, 0.12, 0.12, 0.26, '#3c4046');
  for (const [z, c] of [[4.1, '#d9c27a'], [3.5, '#b9d0d6'], [1.7, '#c98a4a'], [0.95, '#d9c27a'], [-0.6, '#b9d0d6'], [-1.5, '#c98a4a']] as Array<[number, string]>) k.cyl(x0 + 0.16, z, 0.034, top, top + 0.12, c, 7);
  k.cyl(x0 + 0.3, 2.45, 0.09, top, top + 0.05, '#7a5a34', 8);

  // ---- the decks, on the bar by the bend: turntable, mixer, turntable, with nothing in front of them or behind
  for (const s of [-1, 1]) {
    const z = DECKS.z + s * DECKS.gap;
    k.box(DECKS.x, top, z, 0.44, 0.07, 0.36, '#1b1b1e'); k.box(DECKS.x + 0.16, top + 0.07, z + 0.12, 0.05, 0.02, 0.05, '#c9ccd0');
    rod(k, [DECKS.x + 0.17, top + 0.1, z - 0.13], [DECKS.x + 0.04, top + 0.095, z + 0.04], 0.014, '#c9ccd0');
    k.box(DECKS.x - 0.18, top + 0.07, z + 0.14, 0.03, 0.012, 0.03, '#ff3b30', true);
  }
  k.box(DECKS.x, top, DECKS.z, 0.34, 0.085, 0.27, '#26262b');
  for (let i = 0; i < 4; i++) k.cyl(DECKS.x - 0.1 + (i % 2) * 0.2, DECKS.z - 0.07 + Math.floor(i / 2) * 0.11, 0.016, top + 0.085, top + 0.11, ['#e0332b', '#19d3ea', '#f4e2a0', '#2fae4e'][i], 6);
  k.box(DECKS.x, top + 0.085, DECKS.z + 0.1, 0.12, 0.012, 0.02, '#c9ccd0');
  // a crate of records on the floor on each side, and a pair of headphones left on the bar
  k.box(x0 - 0.3, 0, DECKS.z - 0.95, 0.34, 0.3, 0.42, '#6a4a2c'); for (let i = 0; i < 9; i++) k.box(x0 - 0.3, 0.3, DECKS.z - 1.12 + i * 0.042, 0.31, 0.06, 0.012, ['#c2302a', '#f4e2a0', '#1d1a17', '#2456b0', '#d9d2c0'][i % 5]);
  solid(x0 - 0.3, DECKS.z - 0.95, 0.34, 0.42, 0.36);
  k.box(DECKS.x + 0.02, top, DECKS.z + 1.0, 0.16, 0.05, 0.14, '#17151a');
  lamps.push({ x: DECKS.x, y: 2.0, z: DECKS.z, r: 1.3, power: 0.7, color: [1, 0.8, 0.55] });
  cone(k, DECKS.x, DECKS.z, 2.05, 0.2, 2.22, 0.05, '#2a2420', 10, 1, true); rod(k, [DECKS.x, H, DECKS.z], [DECKS.x, 2.22, DECKS.z], 0.012, '#1d1a17');
  k.box(DECKS.x, 2.06, DECKS.z, 0.07, 0.05, 0.07, '#ffe6b0', true);

  // ---- stools
  for (const z of STOOLS) {
    k.cyl(STOOL.x, z, 0.18, STOOL.seat - 0.06, STOOL.seat, '#6e2420', 10); k.cyl(STOOL.x, z, 0.03, 0.03, STOOL.seat - 0.06, '#8d9294', 6);
    k.cyl(STOOL.x, z, 0.17, 0, 0.03, '#55585e', 10); k.cyl(STOOL.x, z, 0.14, STOOL.rail - 0.02, STOOL.rail, '#8d9294', 8);
    k.contact(STOOL.x, z, 0.3, 0.3); k.col.solid(STOOL.x, z, 0.26, 0.26); feet.push({ x: STOOL.x, z, w: 0.34, d: 0.34 });
  }

  // ---- diner booths on the west wall: two vinyl benches with tall backs, a table, a napkin holder, a little lamp
  BOOTHS.forEach((z, i) => {
    const bx = -HX + BOOTH.depth / 2, off = BOOTH.table / 2 + BOOTH.gap + BOOTH.bench / 2;
    for (const s of [-1, 1]) {
      k.box(bx, 0, z + s * off, BOOTH.depth - 0.1, BOOTH.seat, BOOTH.bench, '#6e2420'); k.box(bx, 0, z + s * off, BOOTH.depth - 0.06, 0.12, BOOTH.bench + 0.02, '#2a211a');
      k.box(bx, BOOTH.seat, z + s * (off + BOOTH.bench / 2 - 0.05), BOOTH.depth - 0.1, 0.72, 0.1, '#7a2a24'); k.box(bx, BOOTH.seat + 0.72, z + s * (off + BOOTH.bench / 2 - 0.05), BOOTH.depth - 0.06, 0.04, 0.13, '#b08a3e');
    }
    k.box(bx - 0.05, 0.7, z, BOOTH.depth - 0.25, 0.045, BOOTH.table, '#c9bfa8'); k.box(bx - 0.05, 0.69, z, BOOTH.depth - 0.22, 0.012, BOOTH.table + 0.03, '#8d9294'); k.cyl(bx, z, 0.05, 0, 0.7, '#55585e', 6);
    k.box(-HX + 0.2, 0.745, z - 0.12, 0.09, 0.1, 0.13, '#c9ccd0'); k.box(-HX + 0.2, 0.775, z - 0.12, 0.092, 0.07, 0.1, '#f2efe6', true);
    k.cyl(-HX + 0.22, z + 0.14, 0.03, 0.745, 0.83, i % 2 ? '#c2302a' : '#e3b23a', 6);
    k.box(-HX + 0.5, 0.745, z + 0.05, 0.05, 0.06, 0.05, '#ffcf80', true);
    lamps.push({ x: -HX + 0.55, y: 0.95, z, r: 0.7, power: 0.5, color: [1, 0.75, 0.45] });
    solid(bx, z, BOOTH.depth, BOOTH.table + 2 * (BOOTH.gap + BOOTH.bench), 1.18);
    // a hanging shade over each table
    cone(k, bx - 0.1, z, 1.75, 0.22, 1.93, 0.06, '#7a2a24', 10, 1, true); rod(k, [bx - 0.1, H, z], [bx - 0.1, 1.93, z], 0.012, '#1d1a17');
    k.box(bx - 0.1, 1.77, z, 0.07, 0.05, 0.07, '#ffe6b0', true);
    lamps.push({ x: bx - 0.1, y: 1.7, z, r: 1.1, power: 0.55 });
  });

  // ---- crooked paper on the west wall: the RA-NYC banner, the DISCOGS STREAM poster, stickers
  const crooked = (key: string, z: number, y: number, w: number, h: number, tilt: number, proud: number, shade = 1.25): void => {
    const at = (u: number, v: number): P => { const c = Math.cos(tilt), s = Math.sin(tilt), a = (u * w) / 2, b = (v * h) / 2; return [-HX + proud, y + a * s + b * c, z - (a * c - b * s)]; };
    k.art.quad(at(-1, -1), at(1, -1), at(1, 1), at(-1, 1), 0xffffff, shade, uvOf(COYOTTO_ATLAS, key));
  };
  crooked('banner', BANNER.z, BANNER.y, BANNER.w, BANNER.h, BANNER.tilt, 0.03, 1.35);
  for (const s of [-1, 1]) rod(k, [-HX + 0.03, BANNER.y + BANNER.h / 2 - s * 0.08, BANNER.z - s * (BANNER.w / 2 - 0.05)], [-HX + 0.01, BANNER.y + 0.75, BANNER.z - s * (BANNER.w / 2 + 0.12)], 0.012, '#c9c2a8');
  crooked('poster', POSTER.z, POSTER.y, POSTER.w, POSTER.h, POSTER.tilt, 0.026, 1.3);
  crooked('stick', 2.95, 1.55, 0.5, 0.5, 0.3, 0.02); crooked('stick', -5.25, 1.2, 0.44, 0.44, -0.5, 0.02); crooked('strip', 5.5, 1.6, 0.13, 0.46, -0.2, 0.02);
  lamps.push({ x: -HX + 0.7, y: 2.3, z: BANNER.z, r: 1.3, power: 0.55 }, { x: -HX + 0.6, y: 2.0, z: POSTER.z, r: 0.8, power: 0.4, color: [0.6, 0.85, 1] });

  // ---- the photobooth by the back: a box with a curtain, a lit sign of its own, a stool inside, the lens in its north wall
  {
    const b = PHOTOBOOTH, bx0 = b.x - b.w / 2, bx1 = b.x + b.w / 2, z0 = b.z - b.d / 2, z1 = b.z + b.d / 2, shell = '#2f3f52';
    k.box(b.x, 0, z0 + 0.03, b.w, b.h, 0.06, shell); k.box(b.x, 0, z1 - 0.03, b.w, b.h, 0.06, shell);
    k.box(b.x, b.h, b.z, b.w + 0.06, 0.08, b.d + 0.06, '#24303f');
    k.box(bx1 - 0.03, 0, z0 + 0.3, 0.06, b.h, 0.6, shell); k.box(bx1 - 0.03, 1.9, b.z + 0.3, 0.06, b.h - 1.9, b.d - 0.6, shell);
    // inside: the camera panel, the stool, a pale wall to sit against
    k.face(b.x, 1.1, z0 + 0.062, b.w - 0.1, 1.9, 's', '#d8d2c4', 1.1); k.box(b.x + 0.1, 1.38, z0 + 0.09, 0.22, 0.16, 0.05, '#14161a'); k.box(b.x + 0.1, 1.6, z0 + 0.085, 0.3, 0.07, 0.03, '#fff4d8', true);
    k.face(b.x, 1.1, z1 - 0.062, b.w - 0.1, 1.9, 'n', '#b9c2c9', 1.1);
    k.cyl(b.x + 0.1, b.z + 0.3, 0.17, 0, 0.46, '#55585e', 8);
    // the curtain: folds, short of the floor
    for (let i = 0; i < 7; i++) k.box(bx1 - 0.02 + (i % 2) * 0.03, 0.42, z0 + 0.66 + i * 0.125, 0.035, 1.5, 0.13, i % 2 ? '#7a1f24' : '#5e161c');
    rod(k, [bx1, 1.93, z0 + 0.58], [bx1, 1.93, z1 - 0.04], 0.025, '#c9ccd0');
    k.label('photo', bx1 + 0.012, b.h + 0.24, b.z, 1.2, 0.45, 'e', 2); k.box(bx1 - 0.03, b.h + 0.08, b.z, 0.07, 0.34, 1.26, '#1d1a17');
    k.label('strip', bx1 + 0.004, 1.35, z0 + 0.3, 0.14, 0.5, 'e', 1.3); k.box(bx1 + 0.01, 0.95, z0 + 0.3, 0.02, 0.1, 0.07, '#c9ccd0');
    lamps.push({ x: bx1 + 0.5, y: b.h + 0.2, z: b.z, r: 1.2, power: 0.6, color: [1, 0.9, 0.6] }, { x: b.x, y: 1.7, z: b.z, r: 0.6, power: 0.7 });
    solid(b.x, z0 + 0.03, b.w, 0.08, b.h); solid(b.x, z1 - 0.03, b.w, 0.08, b.h); solid(bx1 - 0.03, z0 + 0.3, 0.08, 0.6, b.h);
    k.blockers.push({ x: b.x, z: b.z, w: b.w, d: b.d, top: b.h });
  }

  // ---- the three doors at the back, with what they are
  for (const [x, w, key] of [[WC_DOORS.a, 0.8, 'one'], [WC_DOORS.b, 0.8, 'one'], [WC_DOORS.big, 1.0, 'many']] as Array<[number, number, string]>) {
    k.box(x, 0, BACK_Z + 0.03, w + 0.14, 2.12, 0.05, '#2a211a'); k.box(x, 0, BACK_Z + 0.05, w, 2.04, 0.04, key === 'many' ? '#3f5a52' : '#52443a');
    k.box(x + w / 2 - 0.1, 1.0, BACK_Z + 0.09, 0.04, 0.14, 0.04, '#b59a5a'); k.label(key, x, 1.72, BACK_Z + 0.075, 0.5, 0.19, 's', 1.5);
  }
  lamps.push({ x: 0, y: 2.5, z: BACK_Z + 0.8, r: 1.8, power: 0.5, color: [1, 0.6, 0.7] });

  // ---- string lights: two sagging runs the length of the room, and one across the bend
  const run = (a: P, b: P, n: number, seed: number): void => {
    let prev: P | null = null;
    for (let i = 0; i <= n; i++) {
      const t = i / n, p: P = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - Math.abs(Math.sin(t * Math.PI * 4)) * 0.16, a[2] + (b[2] - a[2]) * t];
      if (prev) rod(k, prev, p, 0.008, '#14100c');
      const hue = ['#ffd08a', '#ff8a6a', '#ffe6b0', '#ffb05a'][(i + seed) % 4];
      k.box(p[0], p[1] - 0.05, p[2], 0.04, 0.05, 0.04, hue, true);
      if (i % 6 === 3) lamps.push({ x: p[0], y: p[1] - 0.1, z: p[2], r: 1.3, power: 0.36 });
      prev = p;
    }
  };
  run([-1.2, H - 0.12, HZ - 0.2], [-1.0, H - 0.12, -HZ + 0.2], 30, 0); run([0.8, H - 0.1, HZ - 0.2], [0.6, H - 0.1, -3.2], 22, 1); run([0.6, H - 0.1, -3.2], [HX - 0.1, H - 0.14, -5.6], 7, 2);

  bakeLight(k, { w: W, d: D, h: H, ambient: [0.27, 0.215, 0.195], lamps, feet });
  const group = k.finish(deps.materials);
  group.name = 'coyotto-in';
  const artMat = (group.getObjectByName('art') as THREE.Mesh | undefined)?.material as THREE.MeshBasicMaterial | undefined;
  if (artMat?.name.startsWith('shop-atlas:')) artMat.alphaTest = 0.5;

  // ---- what moves: two platters (one draw), the mixer's meters, the mirror ball over the bend
  const platterGeo = new THREE.CylinderGeometry(0.15, 0.15, 0.014, 20);
  { const pc = platterGeo.getAttribute('position'), col = new Float32Array(pc.count * 3), c = new THREE.Color();
    for (let i = 0; i < pc.count; i++) { const r = Math.hypot(pc.getX(i), pc.getZ(i)), a = Math.atan2(pc.getZ(i), pc.getX(i)); c.set(r < 0.01 ? '#c2302a' : Math.abs(a) < 0.5 ? '#3a3a40' : '#101012'); col.set([c.r, c.g, c.b], i * 3); }
    platterGeo.setAttribute('color', new THREE.BufferAttribute(col, 3)); }
  const platters = new THREE.InstancedMesh(platterGeo, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false }), 2);
  platters.name = 'platters'; platters.frustumCulled = false; group.add(platters);
  const M = new THREE.Matrix4(), turn = [0, 0];
  const setPlatters = (): void => { for (let i = 0; i < 2; i++) { M.makeRotationY(turn[i]).setPosition(DECKS.x - 0.03, BAR.top + 0.078, DECKS.z + (i ? 1 : -1) * DECKS.gap); platters.setMatrixAt(i, M); } platters.instanceMatrix.needsUpdate = true; };
  setPlatters();
  const meters = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.004, 0.09).translate(0, 0, -0.045), new THREE.MeshBasicMaterial({ color: '#3cff6a', fog: false }));
  meters.name = 'meters'; meters.position.set(DECKS.x + 0.1, BAR.top + 0.09, DECKS.z + 0.02); group.add(meters);
  const ball = new THREE.Mesh(new THREE.IcosahedronGeometry(0.16, 1), new THREE.MeshBasicMaterial({ vertexColors: true, fog: false }));
  { const g = ball.geometry, n = g.getAttribute('position').count, col = new Float32Array(n * 3); for (let i = 0; i < n; i += 3) { const v = 0.35 + ((i * 7919) % 13) / 20; for (let j = 0; j < 3; j++) col.set([v, v * 0.95, v * 1.05], (i + j) * 3); } g.setAttribute('color', new THREE.BufferAttribute(col, 3)); }
  ball.name = 'mirror-ball'; ball.position.set(BAR.cx - BAR_R * 0.55, H - 0.42, BAR.z1 - 0.5); group.add(ball);
  // the people's light: three lamps, as the club floor has, so nobody's shader is made again on the way in
  const warm = new THREE.PointLight(0xffc890, 9, 9, 2); warm.position.set(0.2, 2.5, 2.0);
  const neon = new THREE.PointLight(0xff9a50, 7, 8, 2); neon.position.set(HX - 0.6, 2.3, 0.6);
  group.add(warm, neon);
  if (!k.phone) { const back = new THREE.PointLight(0xffb0c0, 7, 9, 2); back.position.set(-0.4, 2.5, -5.0); group.add(back); }

  // ---- spots
  const hour = (): number => deps.getHour?.() ?? 21;
  const single = (door: 0 | 1, x: number): Spot => ({ id: `wc-${door ? 'b' : 'a'}`, kind: 'mark', x, z: BACK_Z + 0.75, r: 0.6, label: 'Try the bathroom door', say: OCCUPIED[door] });
  const singles = [single(0, WC_DOORS.a), single(1, WC_DOORS.b)];
  let photo: BarBooth | null = null, folk: BarPeople | null = null, dogs: BarPeople | null = null, asked = false, here = false, last = -1, tick = 0, knock = 0;
  const spots: Spot[] = [
    { id: 'exit', kind: 'exit', x: 0, z: HZ - 0.6, r: 1.0, label: 'Leave' },
    { id: 'bar', kind: 'bar', x: BAR.x0 - 0.5, z: 1.5, r: 0.75, label: 'Order a drink ($6)' },
    { id: 'decks', kind: 'use', x: BAR.x0 - 0.85, z: DECKS.z, r: 0.6, label: 'Look at the decks', use: (api) => api.say(DECK_LINES[folk?.spinning ?? 'none']) },
    { id: 'booth', kind: 'couch', x: -HX + BOOTH.depth + 0.3, z: BOOTHS[1] - 0.5, r: 0.6, label: 'Sit in the booth', say: 'You slide into the booth. The vinyl sighs. Somebody left you half a napkin of tots.', seat: { ...boothSeat(1, true, false), y: BOOTH.seat } },
    { id: 'ra-nyc', kind: 'use', x: -HX + 0.95, z: BANNER.z, r: 1.0, label: 'RA-NYC: open the app (new tab)', use: (api) => api.say(openApp(RA_NYC_URL) ? 'RA-NYC, every party in New York tonight, opens in a new tab.' : 'A crooked banner: RA-NYC. Every party in New York, tonight. (To open it: F, a click or a tap.)') },
    { id: 'discogs-stream', kind: 'use', x: -HX + BOOTH.depth + 0.3, z: POSTER.z, r: 0.6, label: 'DISCOGS STREAM: open the app (new tab)', use: (api) => api.say(openApp(DISCOGS_STREAM_URL) ? 'Discogs Stream opens in a new tab: the whole crate, in your pocket.' : 'A small crooked poster: DISCOGS STREAM. (To open it: F, a click or a tap.)') },
    { id: 'photobooth', kind: 'use', x: PHOTO_SPOT.x, z: PHOTO_SPOT.z, r: 0.7, label: 'Photobooth: four poses', use: (api) => { if (photo) photo.start(api); else api.say('The booth hums and thinks about it. Try again in a second.'); } },
    ...singles,
    { id: 'wc-big', kind: 'go', x: WC_DOORS.big, z: BACK_Z + 0.75, r: 0.65, label: 'The big bathroom', to: WC_ID, at: { x: 0.9, z: 1.25, heading: 0 } },
  ];
  const playerAt = (): { x: number; z: number } | null => { for (const b of deps.world.bodies()) if (b.kind === 'player') return { x: b.pos.x - ROOM.origin.x, z: b.pos.z - ROOM.origin.z }; return null; };
  const load = (): void => {
    here = true; folk?.enter(); dogs?.enter();
    if (asked || typeof document === 'undefined') return;
    asked = true;
    void import('@/game/npc/coyottoInFolk').then((m) => { folk = new m.BarFolk(deps, group, spots, k.phone); if (here) folk.enter(); }).catch((e) => console.warn('coyotto: nobody came', e));
    void import('@/game/npc/lalila').then((m) => { dogs = new m.BarDogs(deps, group, spots); if (here) dogs.enter(); }).catch((e) => console.warn('coyotto: no dogs', e));
    void import('./photobooth').then((m) => { photo = new m.Photobooth(group); }).catch((e) => console.warn('coyotto: the photobooth is out of film', e));
  };
  // for checks and pictures: who is in, and the booth
  group.userData.coyotto = { get folk() { return folk; }, get dogs() { return dogs; }, get photo() { return photo; } };
  const camera: RoomCamSpec = { minX: -HX, maxX: HX, minZ: -HZ, maxZ: HZ, ceil: H - 0.2, dist: 2.3, height: 1.95, look: 1.15, fov: 66, blockers: k.blockers };

  return {
    id: COYOTTO_ID, group, dancers: 0, spawn: { ...SPAWN }, spots, camera,
    busy: () => !!photo?.busy,
    enter: load,
    leave: () => { here = false; folk?.leave(); dogs?.leave(); photo?.close(); },
    update(t, beat) {
      const dt = last < 0 ? 0 : Math.min(0.1, t - last); last = t;
      const p = playerAt(), spin = folk?.spinning ?? 'none';
      // records turn only when somebody is on; the meters follow the beat the game hears
      if (spin !== 'none') { turn[0] -= dt * 3.49; turn[1] -= dt * 3.49 * 1.04; setPlatters(); }
      const lvl = spin === 'none' || beat.dark ? 0.02 : 0.25 + 0.75 * beat.level * (1 - beat.phase) ** 1.5;
      meters.scale.z = Math.max(0.02, lvl); (meters.material as THREE.MeshBasicMaterial).color.set(lvl > 0.82 ? '#ff5a3c' : '#3cff6a');
      ball.rotation.y = t * 0.5;
      k.idle(t);
      folk?.update(t, dt, p); dogs?.update(t, dt, p); photo?.update(dt);
      // the single bathrooms: mostly taken; free now and then, and then you can go in
      if (tick++ % 30 === 0) {
        singles.forEach((s, i) => {
          const free = singleFree(i as 0 | 1, hour());
          s.kind = free ? 'go' : 'mark'; s.label = free ? 'The bathroom (free)' : 'Try the bathroom door';
          if (free) { s.to = WC1_ID; s.at = { x: 0, z: 0.55, heading: 0 }; } else { s.to = undefined; s.say = OCCUPIED[(knock + i) % OCCUPIED.length]; }
        });
        knock++;
        if (p) { const near = singles.find((s) => Math.hypot(p.x - s.x, p.z - s.z) < 0.9); if (near) lastSingle.x = near.x; }
      }
    },
  };
}
