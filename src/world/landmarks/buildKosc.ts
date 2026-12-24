/**
 * HERO builders for the Kosciuszko block, north side (look.plan): 'apts' the white, sage and grey apartments (a trio set back behind a forecourt
 * and a fourth house standing forward of it) and 'residence', the long tan brick house at the end. The corner loft and the pipe shop are in
 * buildKosc2.ts. Dimensions: lot tiles and footprint heights; proportions by eye. Coordinates: `a` = metres from the viewer's left (west).
 */
import type { BuildCtx } from './buildPark';
import type { Kit } from './kit';
import { Fac, type Hole } from './koscKit';
import type { CellId } from './koscArt';
import { hedge } from './parts';
import { buildCornerLoft, buildPipeShop } from './buildKosc2';

/** the wall facing the street, `z` metres behind the building line */
export const south = (k: Kit, W: number, z: number): Fac => new Fac(k, W, z, -1, 0, 0, -1);
/** the wall facing west at viewer coordinate `u`, from depth z1 (viewer's left) to the street end */
export const west = (k: Kit, W: number, u: number, z1: number): Fac => new Fac(k, W - u, z1, 0, -1, 1, 0);
/** the wall facing east at viewer coordinate `u`, from depth z0 at the street end back */
export const east = (k: Kit, W: number, u: number, z0: number): Fac => new Fac(k, W - u, z0, 0, 1, -1, 0);
/** the back wall, viewer's left is the east end (u1) */
export const north = (k: Kit, W: number, u1: number, z: number): Fac => new Fac(k, W - u1, z, 1, 0, 0, 1);
/** a flat slab seen from above in viewer coordinates */
export function deck(k: Kit, W: number, u0: number, u1: number, z0: number, z1: number, y: number, color: number): void {
  k.floor(new Fac(k, 0, 0, 1, 0, 0, -1).M.stucco, [[W - u1, z0], [W - u0, z0], [W - u0, z1], [W - u1, z1]], y, { color });
}
/** big square sidewalk flags on private ground */
export function flags(k: Kit, W: number, u0: number, u1: number, z0: number, z1: number, color: number, joint: number): void {
  deck(k, W, u0, u1, z0, z1, 0.02, color);
  if (k.far) return;
  for (let u = u0 + 1.5; u < u1 - 0.3; u += 1.5) deck(k, W, u - 0.012, u + 0.012, z0, z1, 0.026, joint);
  for (let z = z0 + 1.5; z < z1 - 0.3; z += 1.5) deck(k, W, u0, u1, z - 0.012, z + 0.012, 0.026, joint);
}

export function* buildKosc(c: BuildCtx): Generator<void> {
  const plan = c.row.look.plan;
  if (plan === 'corner') yield* buildCornerLoft(c);
  else if (plan === 'pipeshop') yield* buildPipeShop(c);
  else if (plan === 'residence') yield* buildResidence(c);
  else yield* buildApts(c);
}

// ------------------------------------------------------------------------------------------------ the apartments
const WHITE = 0xe3e0d5 /* WEAR: weathered off-white, it read as brand new */, SAGE = 0xaac2b0, SAGE_D = 0x8aa593, SAGE_L = 0xb8cdbd, PANEL = 0x8f8f8f, PFRAME = 0xb0b0ac, PIL = 0xbdbdb8, PIL_D = 0xa3a39f, JOINT = 0xc4c5c0, SLAB = 0xb5b0a2, RAIL = 0xd2caa4, INK = 0x24262a;
const F2 = 3.75, F3 = 7.03, TOP = 10.55, COR = 0.8, BAY = 7.38;

/** the stepped sage cornice: three ribs, each standing further out, with dark grooves between */
function sageCornice(f: Fac, a0: number, a1: number, y: number, h = COR, ends = 'lr', step = 0): void {
  const r = h / 4;
  f.sbox(a0, a1, y, y + r, 0, 0.07 + step, SAGE, 'fb' + ends);
  f.sbox(a0, a1, y + r, y + 2 * r - 0.03, 0, 0.13 + step, SAGE_L, 'tfb' + ends);
  f.st(a0, a1, y + 2 * r - 0.03, y + 2 * r, 0.09 + step, SAGE_D);
  f.sbox(a0, a1, y + 2 * r, y + 3 * r - 0.03, 0, 0.2 + step, SAGE, 'tfb' + ends);
  f.st(a0, a1, y + 3 * r - 0.03, y + 3 * r, 0.14 + step, SAGE_D);
  f.sbox(a0, a1, y + 3 * r, y + h, -0.2, 0.28 + step, SAGE_L, 'tfb' + ends);
  f.shift(-0.2).st(a0, a1, y, y, 0, SAGE);
}
/** paired pilasters with sunken fields, one storey tall */
function pilaster(f: Fac, a0: number, a1: number, y0: number, y1: number, detail: number): void {
  f.sbox(a0, a1, y0, y1, 0, 0.1, PIL, 'lrf');
  if (f.k.far) return;
  f.sbox(a0 - 0.04, a1 + 0.04, y1 - 0.12, y1, 0, 0.15, PIL, 'lrtbf'); f.sbox(a0 - 0.04, a1 + 0.04, y0, y0 + 0.14, 0, 0.15, PIL, 'lrtf');
  const g = f.shift(0.1), n = a1 - a0 > 0.45 ? 2 : 1, w = (a1 - a0) / n;
  for (let i = 0; i < n; i++) {
    const p = a0 + i * w + 0.05, q = a0 + (i + 1) * w - 0.05;
    if (detail > 0) g.panel(p, q, y0 + 0.24, y1 - 0.22, PIL_D, PIL, 0.045, 0.035); else g.st(p + 0.05, q - 0.05, y0 + 0.24, y1 - 0.22, 0.01, PIL_D);
  }
}
function pane(f: Fac, h: Hole, id: CellId, flip = false): void {
  f.reveal(h, 0.13, f.M.stucco, 0xd2d2cd);
  f.pic(id, h.a0, h.a1, h.y0, h.y1, -0.12, { flip });
  f.sbox(h.a0 - 0.03, h.a1 + 0.03, h.y0 - 0.05, h.y0, 0, 0.04, 0xd8d8d3, 'tbf');
}
/** the pale metal rail of thin bars with three square-in-square ornaments stepping down from the left */
function balconyRail(f: Fac, a0: number, a1: number, y: number, o1: number, detail: number): void {
  const H = 1.12, t = 0.032;
  for (const h of [0.08, H]) { f.bar(a0, y + h, o1, a1, y + h, o1, t * 1.3, RAIL); for (const a of [a0, a1]) f.bar(a, y + h, 0, a, y + h, o1, t * 1.3, RAIL); }
  for (const a of [a0, a1]) f.picket(a, o1, y, y + H, 0.05, RAIL);
  const n = detail > 0 ? 13 : 7, S = 0.25, orn = [0.24, 0.5, 0.76].map((s, i) => [a0 + (a1 - a0) * s, y + 0.83 - i * 0.25] as const);
  for (let i = 1; i < n; i++) {
    const a = a0 + ((a1 - a0) * i) / n, hit = orn.find((q) => Math.abs(q[0] - a) < S / 2 - 0.02);
    if (hit && detail > 0) { f.picket(a, o1, y + 0.08, hit[1] - S / 2, 0.03, RAIL); f.picket(a, o1, hit[1] + S / 2, y + H, 0.03, RAIL); } else f.picket(a, o1, y + 0.08, y + H, 0.03, RAIL);
  }
  const m = detail > 0 ? 6 : 3; for (const a of [a0, a1]) for (let i = 1; i < m; i++) f.picket(a, (o1 * i) / m, y + 0.08, y + H, 0.03, RAIL);
  if (detail > 0) for (const [ca, cy] of orn) {
    const sq = (s: number, w: number): void => { for (const [p, q, r, u] of [[ca - s, cy - s, ca + s, cy - s], [ca - s, cy + s, ca + s, cy + s], [ca - s, cy - s, ca - s, cy + s], [ca + s, cy - s, ca + s, cy + s]]) f.bar(p, q, o1 + 0.005, r, u, o1 + 0.005, w, 0xd8d0ac); };
    sq(S / 2, 0.026); sq(0.052, 0.022);
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) f.bar(ca + dx * 0.052, cy + dy * 0.052, o1 + 0.005, ca + dx * S * 0.5, cy + dy * S * 0.5, o1 + 0.005, 0.02, 0xd8d0ac);
  }
}
function lantern(f: Fac, a: number, y: number): void {
  if (f.k.far) return;
  f.sbox(a - 0.02, a + 0.02, y + 0.18, y + 0.24, 0, 0.14, INK); f.sbox(a - 0.075, a + 0.075, y + 0.14, y + 0.19, 0.04, 0.2, INK);
  f.sbox(a - 0.055, a + 0.055, y - 0.1, y + 0.14, 0.06, 0.17, 0xd9c79a, 'lrf'); f.pic('lamp', a - 0.055, a + 0.055, y - 0.1, y + 0.14, 0.175); f.sbox(a - 0.065, a + 0.065, y - 0.14, y - 0.1, 0.05, 0.18, INK);
}
/** a glazed door in a grey plaster surround with a stepped head, two lanterns and an alarm bell */
function entrance(f: Fac, d0: number, d1: number, detail: number): void {
  const h: Hole = { a0: d0, a1: d1, y0: 0.1, y1: 3.02 };
  f.reveal(h, 0.32, f.M.stucco, PIL); f.pic('entry', d0, d1, 0.1, 3.02, -0.3);
  for (const [p, q] of [[d0 - 0.34, d0], [d1, d1 + 0.34]]) { f.sbox(p, q, 0, 3.02, 0, 0.12, PIL, 'lrf'); if (detail > 0) f.shift(0.12).panel(p + 0.06, q - 0.06, 0.3, 2.85, PIL_D, PIL, 0.04, 0.03); }
  f.sbox(d0 - 0.36, d1 + 0.36, 3.02, 3.2, 0, 0.14, PIL); f.sbox(d0 - 0.42, d1 + 0.42, 3.2, 3.28, 0, 0.22, PFRAME); f.sbox(d0 - 0.48, d1 + 0.48, 3.28, 3.36, 0, 0.3, PIL);
  f.sbox(d0 - 0.1, d1 + 0.1, 0, 0.1, -0.3, 0.25, 0x9d9a90);
  lantern(f, d0 - 0.46, 2.72); lantern(f, d1 + 0.46, 2.72);
  f.pic('bell', d0 - 0.62, d0 - 0.36, 2.0, 2.26, 0.03, { far: false }); f.pic('notice', d0 - 0.6, d0 - 0.4, 1.7, 1.84, 0.02, { far: false });
}

function trioHouse(f: Fac, i: number, detail: number): void {
  const b = i * BAY, S = f.M.stucco, holes: Hole[] = [], put: Array<[Hole, CellId, boolean]> = [];
  const win = (a0: number, a1: number, y0: number, y1: number, id: CellId, flip = false): void => { const h = { a0: b + a0, a1: b + a1, y0, y1 }; holes.push(h); put.push([h, id, flip]); };
  const V: CellId[][] = [['trioA', 'trioA', 'trioB'], ['trioD', 'trioE', 'trioD'], ['trioB', 'trioC', 'trioC']];
  win(0.7, 2.46, 0.58, 2.42, i === 1 ? 'gridA' : 'gridB'); win(3.3, 5.06, 0.58, 2.42, i === 2 ? 'gridA' : 'gridC', i === 1);
  for (const [n, y] of [[0, 4.82], [1, 8.07]] as const) {
    win(0.45, 1.65, y, y + 1.72, V[(i + n) % 3][0]); win(4.13, 5.28, y, y + 1.72, V[(i + n * 2) % 3][1]); win(5.74, 6.89, y, y + 1.72, V[(i + n + 1) % 3][2], true);
  }
  const door: Hole = { a0: b + 5.8, a1: b + 6.92, y0: 0.1, y1: 3.02 }, bays: Hole[] = [{ a0: b + 2.1, a1: b + 3.62, y0: F2 + 0.1, y1: 6.5 }, { a0: b + 2.1, a1: b + 3.62, y0: F3 + 0.1, y1: 9.75 }];
  f.wall(S, b, b + BAY, 0, TOP, [...holes, door, ...bays], WHITE);
  for (const [h, id, flip] of put) pane(f, h, id, flip);
  entrance(f, door.a0, door.a1, detail);
  // the grey plain strip between a door and the next house, and a grey foot under the windows
  if (!f.k.far) { f.st(b, b + 0.55, 0, 3.4, 0.012, PIL); f.st(b + 7.1, b + BAY, 0, 3.4, 0.012, PIL); f.st(b + 0.55, b + 5.3, 0, 0.3, 0.012, 0xbfc0bb); }
  // sunken panels under and over the windows
  for (const y of [3.92, 7.2]) { f.panel(b + 0.56, b + 1.5, y, y + 0.68, PANEL, PFRAME); f.panel(b + 4.36, b + 6.72, y, y + 0.68, PANEL, PFRAME); }
  f.panel(b + 0.62, b + 3.5, 9.93, 10.43, PANEL, PFRAME); f.panel(b + 4.36, b + 6.72, 9.93, 10.43, PANEL, PFRAME);
  // sage bands at each floor
  for (const y of [3.45, 6.73]) f.sbox(b, b + BAY, y, y + 0.3, 0, 0.07, SAGE, 'tbf');
  if (detail > 0) for (const a of [0.42, 1.69, 2.02, 3.7, 4.08, 5.33, 5.69, 6.94]) for (const [y0, y1] of [[F2, 6.73], [F3, TOP]]) f.st(b + a - 0.007, b + a + 0.007, y0, y1, 0.004, JOINT);
  // the balcony bays: a recess with a glazed door, a stained slab and the rail
  for (const [n, h] of bays.entries()) {
    f.reveal(h, 0.95, S, 0xc9cbc5); f.pic(((i + n) % 2 ? 'balcB' : 'balcA'), h.a0, h.a1, h.y0, h.y1 - 0.05, -0.93);
    f.st(h.a0, h.a1, h.y1 - 0.05, h.y1, -0.92, 0xb7b9b3);
    const p = h.a0 - 0.13, q = h.a1 + 0.17, y = h.y0;
    f.sbox(p, q, y - 0.14, y, 0, 0.98, SLAB, 'tlr'); f.sbox(p + 0.05, q - 0.05, y - 0.27, y - 0.14, 0, 0.9, 0x8f8a7c, 'lrbf');
    f.pic('stain', p, q, y - 0.16, y, 0.98, { color: 0xe6e2d8 });
    balconyRail(f, p + 0.03, q - 0.03, y, 0.95, detail);
    if (detail > 0) { // what people keep out there
      const g = (n + i * 2) % 4;
      if (g === 0) { f.sbox(p + 0.3, p + 0.55, y, y + 0.3, 0.3, 0.55, 0xa4603c); f.sbox(p + 0.24, p + 0.61, y + 0.3, y + 0.62, 0.24, 0.6, 0x4f7440); f.sbox(q - 0.6, q - 0.3, y, y + 0.24, 0.4, 0.66, 0x8d8a82); f.sbox(q - 0.66, q - 0.26, y + 0.24, y + 0.5, 0.36, 0.7, 0x5d8148); }
      if (g === 1) { f.sbox(p + 0.3, p + 0.8, y + 0.4, y + 0.45, 0.2, 0.7, 0x4b4038); f.bar(p + 0.35, y, 0.25, p + 0.75, y + 0.42, 0.65, 0.03, 0x4b4038); f.bar(p + 0.75, y, 0.25, p + 0.35, y + 0.42, 0.65, 0.03, 0x4b4038); f.sbox(q - 0.62, q - 0.2, y + 0.4, y + 0.44, 0.25, 0.65, 0x3f6a4a); f.sbox(q - 0.24, q - 0.2, y + 0.44, y + 0.84, 0.25, 0.65, 0x3f6a4a); }
      if (g === 2) { f.sbox(p + 0.2, q - 0.7, y, y + 0.42, 0.45, 0.8, 0xd8d6cf); f.sbox(p + 0.26, q - 0.78, y + 0.42, y + 0.7, 0.45, 0.76, 0x5b8a4a); }
      // two little cameras and a vent at the head of the bay
      f.sbox(h.a0 - 0.3, h.a0 - 0.2, h.y1 - 0.02, h.y1 + 0.05, 0, 0.16, 0xe9e9e6); f.sbox(h.a0 + 0.12, h.a0 + 0.22, h.y1 - 0.02, h.y1 + 0.05, 0, 0.16, 0xe9e9e6); f.sbox(h.a0 + 0.42, h.a0 + 0.56, h.y1 - 0.03, h.y1 + 0.05, 0, 0.1, INK);
    }
  }
  if (detail > 0) for (const a of [2.6, 2.95]) f.sbox(b + a, b + a + 0.09, 3.2, 3.28, 0, 0.14, 0xe9e9e6);
}

/** the fourth storey, set back behind a terrace; returns nothing, the roof deck is laid by the caller */
function attic(f: Fac, b: number, w: number, detail: number, y0 = TOP, y1 = 13.35): void {
  const S = f.M.stucco, h1: Hole = { a0: b + 0.8, a1: b + 2.0, y0: y0 + 0.75, y1: y0 + 2.2 }, h2: Hole = { a0: b + 3.1, a1: b + 5.9, y0: y0 + 0.05, y1: y0 + 2.2 };
  f.wall(S, b, b + w, y0, y1, [h1, h2], WHITE);
  pane(f, h1, 'trioD'); f.reveal(h2, 0.13, S, 0xd2d2cd); f.pic('slider', h2.a0, h2.a1, h2.y0, h2.y1, -0.12);
  f.panel(b + 0.5, b + w - 0.5, y1 - 0.5, y1 - 0.08, PANEL, PFRAME, 0.06);
  sageCornice(f, b, b + w, y1, 0.7);
  void detail;
}
function bulkhead(k: Kit, W: number, u0: number, u1: number, z0: number, z1: number, y0: number, y1: number): void {
  const f = south(k, W, z0);
  f.st(u0, u1, y0, y1, 0, WHITE); west(k, W, u0, z1).st(0, z1 - z0, y0, y1, 0, 0xd6d6d1); east(k, W, u1, z0).st(0, z1 - z0, y0, y1, 0, 0xd6d6d1); north(k, W, u1, z1).st(0, u1 - u0, y0, y1, 0, 0xcfcfca);
  // a shallow dark hipped cap
  const M = f.M.stucco, o = 0.18, X = (u: number): number => W - u, um = (u0 + u1) / 2, zm = (z0 + z1) / 2, e = 0.5;
  f.sbox(u0 - o, u1 + o, y1 - 0.12, y1, -(z1 - z0) - o, o, 0x77756f, 'lrbf');
  const q = (p: [number, number], r: [number, number], s: [number, number], t: [number, number], hint: [number, number, number]): void => k.quad(M, [X(p[0]), y1, p[1]], [X(r[0]), y1, r[1]], [X(s[0]), y1 + 0.35, s[1]], [X(t[0]), y1 + 0.35, t[1]], { hint, color: 0x5f5a55 });
  const A: [number, number] = [u0 - o, z0 - o], B: [number, number] = [u1 + o, z0 - o], C: [number, number] = [u1 + o, z1 + o], D: [number, number] = [u0 - o, z1 + o], a: [number, number] = [um - e, zm - e], b: [number, number] = [um + e, zm - e], c: [number, number] = [um + e, zm + e], d: [number, number] = [um - e, zm + e];
  q(A, B, b, a, [0, 1, -0.4]); q(B, C, c, b, [-0.4, 1, 0]); q(C, D, d, c, [0, 1, 0.4]); q(D, A, a, d, [0.4, 1, 0]);
  deck(k, W, um - e, um + e, zm - e, zm + e, y1 + 0.35, 0x8d8983);
}
/** plain back windows, flush panes (nobody stands in those yards) */
function backWindows(f: Fac, w: number, n: number, ys: readonly number[], id: CellId, ww = 1.2, hh = 1.6): void {
  for (const y of ys) for (let i = 0; i < n; i++) { const a = (w * (i + 0.5)) / n; f.pic(id, a - ww / 2, a + ww / 2, y, y + hh, 0.03, { flip: i % 2 === 1 }); }
}

/** the shared back yard of the three houses: pavers by the doors, a lawn, a board fence, beds along it, a table, a grill and a wash line */
function backYard(k: Kit, W: number, u0: number, z0: number, z1: number, rng: BuildCtx['rng'], detail: number): void {
  const WOOD = 0xa98a66, WOOD_D = 0x86694c, zp = z0 + 4.2;
  deck(k, W, u0, W, z0, zp, 0.02, 0xa9a294); deck(k, W, u0, W, zp, z1, 0.025, 0x66753f);
  if (k.far) return;
  flags(k, W, u0 + 0.05, W - 0.05, z0 + 0.05, zp, 0xada697, 0x857f72); deck(k, W, W - 9.6, W - 8.4, zp, z1 - 1.4, 0.035, 0xb5ad9c);
  // the fence seen from inside, board by board on the back run; plain outside
  const back = south(k, W, z1 - 0.12), l = east(k, W, u0 + 0.12, z0), r = west(k, W, W - 0.12, z1), L = z1 - z0, outN = north(k, W, W, z1 - 0.06);
  for (const [f, a0, a1] of [[back, u0, W], [l, 0, L], [r, 0, L]] as Array<[Fac, number, number]>) {
    f.sbox(a0, a1, 0.05, 1.85, -0.03, 0, WOOD, 'ftlr'); f.sbox(a0, a1, 1.85, 1.92, -0.06, 0.04, WOOD_D, 'tfb');
    if (detail > 0) for (let a = a0 + 0.3; a < a1; a += 0.3) f.st(a - 0.012, a + 0.012, 0.05, 1.85, 0.005, WOOD_D);
  }
  outN.st(0, W - u0, 0.05, 1.85, 0, WOOD_D);
  // back doors with a step and a lamp each, straight onto the pavers
  const b = north(k, W, W, z0);
  for (let i = 0; i < 3; i++) { const a = i * BAY + 4.35; b.pic('balcA', a, a + 1.15, 0.12, 2.45, 0.04); b.sbox(a - 0.15, a + 1.3, 0, 0.12, 0, 0.7, 0x9d9a90, 'tflr'); lantern(b, a + 0.57, 2.75); }
  // beds, a round of shrubs, a table with chairs, a grill, a wash line
  hedge(k, W - (u0 + 1), z1 - 0.75, 0.9, z1 - 0.75, rng, 0.85);
  const t = south(k, W, zp - 1.4), M = t.M.stucco;
  t.sbox(u0 + 3, u0 + 4.7, 0.7, 0.76, -0.45, 0.45, 0x8a5f3c); for (const a of [3.1, 4.55]) t.sbox(u0 + a, u0 + a + 0.08, 0, 0.7, -0.35, 0.35, 0x5d4028);
  for (const [a, o] of [[3.2, 0.95], [4.0, 0.95], [3.2, -0.95], [4.0, -0.95]]) { t.sbox(u0 + a, u0 + a + 0.45, 0.42, 0.47, o - 0.22, o + 0.22, 0x3f6a4a); t.sbox(u0 + a, u0 + a + 0.45, 0.47, 0.9, o > 0 ? 0.18 + o : o - 0.22, o > 0 ? 0.22 + o : o - 0.18, 0x3f6a4a); t.sbox(u0 + a + 0.18, u0 + a + 0.26, 0, 0.42, o - 0.05, o + 0.05, 0x2c2f31); }
  k.cone(M, W - (u0 + 15.6), zp - 0.9, 0.12, 0.05, 0.75, 6, { color: 0x2c2f31, r1: 0.05 }); k.cone(M, W - (u0 + 15.6), zp - 0.9, 0.14, 0.75, 1.0, 8, { color: 0x9c2f22, r1: 0.32 }); k.cone(M, W - (u0 + 15.6), zp - 0.9, 0.32, 1.0, 1.22, 8, { color: 0x9c2f22, r1: 0.08 });
  const w = south(k, W, zp + 2.4); for (const a of [u0 + 1.2, u0 + 8.2]) w.picket(a, 0, 0, 2.2, 0.08, 0x8d9294); w.bar(u0 + 1.2, 2.12, 0, u0 + 8.2, 2.12, 0, 0.02, 0xe2e2dc);
  for (const [a, wd, h, c] of [[1.9, 0.7, 0.75, 0xd8d4c8], [2.9, 1.3, 1.1, 0x7f97b0], [4.6, 0.6, 0.7, 0xb8574a], [5.6, 1.4, 1.0, 0xe4dcc2]]) for (const s of [0.01, -0.01]) (s > 0 ? w : new Fac(k, u0 * 0 + W - (u0 + a + wd), zp + 2.4, 1, 0, 0, 1)).st(s > 0 ? u0 + a : 0, s > 0 ? u0 + a + wd : wd, 2.1 - h, 2.1, 0.01, c);
  k.solidSeg(0.12, z0, 0.12, z1 - 0.12); k.solidSeg(W - u0 - 0.12, z0, W - u0 - 0.12, z1 - 0.12); k.solidSeg(0.12, z1 - 0.12, W - u0 - 0.12, z1 - 0.12);
  k.solidRect(W - (u0 + 4.75), zp - 1.9, W - (u0 + 2.95), zp - 0.9);
}

export function* buildApts(c: BuildCtx): Generator<void> {
  const { k, row, rng, detail } = c, W = row.site.w;
  const zF = 0.9, zT = Number(row.look.setback ?? 5.2), dT = 14, dF = 8.6, U = BAY; // the forward house takes viewer 0..7.38, the trio the rest
  // ---- the trio
  const f = south(k, W, zT).shift(0, U), T = 3 * BAY;
  for (let i = 0; i < 3; i++) { trioHouse(f, i, detail); yield; }
  for (let i = 0; i <= 3; i++) {
    const a0 = i === 0 ? 0 : i * BAY - 0.31, a1 = i === 0 ? 0.36 : i === 3 ? T : i * BAY + 0.31;
    pilaster(f, a0, a1, F2, 6.73, detail); pilaster(f, a0, a1, F3, TOP, detail);
    for (const y of [3.45, 6.73]) f.sbox(a0 - 0.05, a1 + 0.05, y - 0.02, y + 0.32, 0, 0.17, SAGE, 'lrtbf');
  }
  sageCornice(f, 0, T, TOP); for (let i = 1; i < 3; i++) sageCornice(f, i * BAY - 0.36, i * BAY + 0.36, TOP, COR, 'lr', 0.09); sageCornice(f, T - 0.36, T, TOP, COR, 'lr', 0.09); sageCornice(f, 0, 0.4, TOP, COR, 'lr', 0.09);
  yield;
  // the terrace, its party walls, the set-back storey and the roofs
  const zA = zT + 3.1, zR = zT + dT;
  deck(k, W, U, W, zT, zA, TOP + 0.02, 0x8b8f88);
  south(k, W, zT + 0.2).shift(0, U); const inner = new Fac(k, W - U - T, zT + 0.2, 1, 0, 0, 1); inner.st(0, T, TOP, TOP + COR, 0, 0xcfd0cb);
  const at = south(k, W, zA).shift(0, U);
  for (let i = 0; i < 3; i++) {
    attic(at, i * BAY, BAY, detail);
    const a = i * BAY;
    if (i > 0 && !k.far) { f.sbox(a - 0.1, a + 0.1, TOP, TOP + 1.05, -3.1, -0.2, WHITE); }
    if (detail > 0) { for (const d of [1.2, 6.1]) f.picket(a + d, -0.15, TOP + 0.7, TOP + 1.9, 0.07, 0x44484c); f.sbox(a + 2.4, a + 3.4, TOP, TOP + 0.45, -1.6, -0.8, [0x7c5a40, 0x4d6b57, 0x8a8a86][i]); f.sbox(a + 0.7, a + 1.1, TOP, TOP + 0.4, -0.9, -0.5, 0x9a5c3c); f.sbox(a + 0.6, a + 1.2, TOP + 0.4, TOP + 0.95, -1.0, -0.4, 0x557a45); }
    bulkhead(k, W, U + a + 0.9, U + a + 4.5, zA + 2.6, zA + 6.6, 14.0, 16.5);
    if (detail > 0) { const g = south(k, W, zA + 1.2).shift(0, U + a); g.sbox(5.3, 6.3, 14.0, 14.75, -0.9, 0, 0xa9aeb0); g.sbox(5.4, 6.2, 14.0, 14.6, -3.4, -2.6, 0x9da2a4); for (const [p, z] of [[5.0, -5], [6.6, -6], [2.2, 0.2]]) g.sbox(p, p + 0.14, 14.0, 14.7, z - 0.14, z, 0x8b8f92); }
  }
  deck(k, W, U, W, zA, zR, 14.0, 0xb3b3ae);
  yield;
  // sides and back
  const sw = west(k, W, U, zR), se = east(k, W, W, zT), nb = north(k, W, W, zR);
  sw.st(0, dT - 3.1, 0, 14.0, 0, 0xc3c4bf); sw.st(dT - 3.1, dT, 0, TOP, 0, 0xc3c4bf); se.st(0, 3.1, 0, TOP, 0, 0xc3c4bf); se.st(3.1, dT, 0, 14.0, 0, 0xc3c4bf);
  nb.st(0, T, 0, 14.0, 0, 0xc9cac5); backWindows(nb, T, 9, [1, 4.4, 7.7, 11], 'trioC'); for (const y of [3.45, 6.73, 10.2, 13.6]) nb.sbox(0, T, y, y + 0.3, 0, 0.05, SAGE, 'tbf');
  k.solidRect(0, zT, W - U, zR);
  // ---- the forward house
  const h = south(k, W, zF), S = f.M.stucco, holes: Array<[Hole, CellId, boolean]> = [];
  for (const [n, y] of [[0, 4.82], [1, 8.07]] as const) for (const s of [0, 1]) holes.push([{ a0: s ? 4.0 : 0.92, a1: s ? 6.5 : 3.42, y0: y, y1: y + 1.72 }, (n + s) % 2 ? 'wideB' : 'wideA', s === 1]);
  holes.push([{ a0: 0.92, a1: 3.42, y0: 0.7, y1: 2.45 }, 'gridA', false]);
  const d66: Hole = { a0: 4.9, a1: 6.02, y0: 0.1, y1: 3.02 };
  h.wall(S, 0, BAY, 0, TOP, [...holes.map((q) => q[0]), d66], WHITE);
  for (const [q, id, fl] of holes) pane(h, q, id, fl);
  entrance(h, d66.a0, d66.a1, detail);
  for (const y of [3.92, 7.2]) for (const [p, q] of [[1.05, 3.28], [4.13, 6.36]]) h.panel(p, q, y, y + 0.7, PANEL, PFRAME);
  for (const [p, q] of [[1.05, 3.28], [4.13, 6.36]]) h.panel(p, q, 9.93, 10.43, PANEL, PFRAME);
  if (detail > 0) for (const y of [5.4, 5.95, 8.6, 9.2]) for (const [p, q] of [[0.6, 0.92], [3.42, 4.0], [6.5, 6.78]]) h.st(p, q, y - 0.007, y + 0.007, 0.004, JOINT);
  // sage bands, corner pilasters and the cornice; the bands turn the corner onto the blank side wall over the trio's forecourt
  const side = east(k, W, U, zF);
  side.st(0, dF, 0, TOP, 0, 0xb4b6b2); west(k, W, 0, zF + dF).st(0, dF, 0, TOP, 0, 0xb4b6b2);
  for (const y of [3.45, 6.73]) { h.sbox(0, BAY, y, y + 0.3, 0, 0.07, SAGE); side.sbox(-0.07, dF, y, y + 0.3, 0, 0.07, SAGE); }
  for (const [p, q] of [[0, 0.56], [BAY - 0.56, BAY]]) { pilaster(h, p, q, F2, 6.73, detail); pilaster(h, p, q, F3, TOP, detail); for (const y of [3.45, 6.73]) h.sbox(p - 0.02, q + 0.02, y - 0.02, y + 0.32, 0, 0.17, SAGE); }
  sageCornice(h, 0, BAY, TOP); sageCornice(h, 0, 0.6, TOP, COR, 'lr', 0.09); sageCornice(h, BAY - 0.6, BAY, TOP, COR, 'lr', 0.09); sageCornice(side, -0.2, dF, TOP, COR);
  yield;
  deck(k, W, 0, U, zF, zF + dF, TOP + 0.1, 0x6f8574);
  const zU = zF + 2.9, up = south(k, W, zU), us = east(k, W, U - 0.4, zU);
  attic(up, 0.3, BAY - 0.7, detail, TOP, 13.0); us.st(0, dF - 2.9, TOP, 13.0, 0, 0xc6c8c3); us.sbox(0, dF - 2.9, 11.9, 12.15, 0, 0.05, SAGE); us.panel(0.4, 2.6, 12.3, 12.85, PANEL, PFRAME); sageCornice(us, 0, dF - 2.9, 13.0, 0.7);
  west(k, W, 0.3, zF + dF).st(0, dF - 2.9, TOP, 13.7, 0, 0xb4b6b2); deck(k, W, 0.3, U - 0.4, zU, zF + dF, 13.68, 0x9a9d98);
  const nf = north(k, W, U, zF + dF); nf.st(0, U, 0, 13.7, 0, 0xc0c2bd); backWindows(nf, U, 2, [1, 4.4, 7.7, 11], 'wideB', 2.2, 1.6);
  k.solidRect(W - U, zF, W, zF + dF);
  // ---- ground: the forecourt in big flags, the yards behind
  flags(k, W, U, W, 0, zT, 0xb7b2a6, 0x958f83); deck(k, W, 0, U, 0, zF, 0.02, 0xaaa599);
  backYard(k, W, U, zR, row.site.d, rng, detail); deck(k, W, 0, U, zF + dF, row.site.d, 0.02, 0x9a4a3a);
  if (!k.far) {
    // bins by the far door, a planter at the forward house, a standpipe
    const g = south(k, W, zT).shift(0, U);
    for (const [i, col] of [0x2b3a55, 0x23262a, 0x23262a].entries()) { const o = 0.55 + i * 0.68; f.sbox(T - 0.62, T - 0.08, 0.05, 0.95, o, o + 0.56, col); f.sbox(T - 0.66, T - 0.05, 0.95, 1.02, o - 0.03, o + 0.6, col); }
    k.solidRect(0.05, zT - 2.5, 0.68, zT - 0.5);
    g.sbox(5.2, 5.34, 0.3, 0.62, 0, 0.12, 0x9ba0a2); g.sbox(BAY + 5.2, BAY + 5.34, 0.3, 0.62, 0, 0.12, 0x9ba0a2);
    if (detail > 0) for (let a = 0.7; a < 3.7; a += 0.16) h.picket(a, 0.72, 0.02, 1.0, 0.02, INK);
    h.bar(0.6, 1.0, 0.72, 3.7, 1.0, 0.72, 0.045, INK); h.bar(0.6, 0.15, 0.72, 3.7, 0.15, 0.72, 0.03, INK);
    k.solidSeg(W - 0.6, zF - 0.72, W - 3.7, zF - 0.72);
  }
  yield;
}

// ------------------------------------------------------------------------------------------------ the tan residence
export function* buildResidence(c: BuildCtx): Generator<void> {
  const { k, row, rng, detail } = c, W = row.site.w;
  const brick = k.m('brickRed', 0), TAN = 0xe0bd8c, TAN_D = 0xc79a68, CREAM = 0xe9dfc4, CREAM_D = 0xc9bc9b, DEPTH = 14.5, H = 13.1, PAR = 14.1;
  const secs = [{ a0: 0, a1: 17.6, z: 2.6, n: 5 }, { a0: 17.6, a1: W, z: 1.5, n: 9 }];
  const zB = 2.6 + DEPTH;
  const parapet = (f: Fac, a0: number, a1: number, y: number, h: number): void => {
    f.sbox(a0, a1, y, y + h, 0, 0.05, CREAM, 'bflr');
    if (!k.far) for (const t of [0.2, 0.42, 0.64]) f.sbox(a0, a1, y + h * t, y + h * t + 0.07, 0.05, 0.11, CREAM_D, 'tbf');
    f.sbox(a0, a1, y + h, y + h + 0.14, -0.3, 0.16, 0x6f6a60);
  };
  for (const [si, s] of secs.entries()) {
    const f = south(k, W, s.z), pitch = (s.a1 - s.a0) / s.n, holes: Array<[Hole, CellId, boolean]> = [], IDS: CellId[] = ['resA', 'resB', 'resC'];
    const door = si === 1 ? 1 : -1;
    for (let i = 0; i < s.n; i++) {
      // windows gather two by two, as on the street
      const m = s.a0 + (i + 0.5) * pitch + (i % 2 ? -0.22 : 0.22);
      if (i !== door) holes.push([{ a0: m - 0.8, a1: m + 0.8, y0: 0.95, y1: 2.6 }, IDS[(i * 2 + si) % 3], i % 2 === 0]);
      for (let n = 0; n < 3; n++) holes.push([{ a0: m - 0.78, a1: m + 0.78, y0: 4.75 + n * 3.1, y1: 6.4 + n * 3.1 }, IDS[(i * 5 + n * 3 + i * n) % 3], (i + n) % 2 === 0]);
    }
    const dm = s.a0 + (door + 0.5) * pitch, dh: Hole = { a0: dm - 1.6, a1: dm + 1.6, y0: 0.05, y1: 2.75 }, low = holes.map((h) => h[0]).filter((h) => h.y0 < 3), up = holes.map((h) => h[0]).filter((h) => h.y0 > 3);
    f.wall(f.M.stucco, s.a0, s.a1, 0, 3.15, door >= 0 ? [...low, dh] : low, TAN_D);
    f.wall(brick, s.a0, s.a1, 3.85, H, up, TAN);
    f.sbox(s.a0, s.a1, 3.15, 3.85, 0, 0.06, CREAM); if (!k.far) for (const y of [3.36, 3.6]) f.st(s.a0, s.a1, y, y + 0.03, 0.065, CREAM_D);
    if (!k.far) for (const y of [0.85, 1.7, 2.55]) for (let i = 0; i <= s.n; i++) { const a = s.a0 + i * pitch; f.st(Math.max(s.a0, a - 0.7), Math.min(s.a1, a + 0.7), y, y + 0.03, 0.006, 0x8d6140); }
    for (const [h, id, fl] of holes) {
      f.reveal(h, 0.12, f.M.stucco, 0x9a7148); f.pic(id, h.a0, h.a1, h.y0, h.y1, -0.1, { flip: fl });
      f.sbox(h.a0 - 0.08, h.a1 + 0.08, h.y0 - 0.12, h.y0, 0, 0.07, CREAM, 'tlrbf'); if (h.y0 > 3) { f.st(h.a0 - 0.08, h.a1 + 0.08, h.y1, h.y1 + 0.2, 0.02, CREAM); f.pic('louvre', h.a0 + 0.35, h.a1 - 0.35, h.y0 - 0.5, h.y0 - 0.17, 0.03, { far: false }); }
    }
    if (door >= 0) {
      f.reveal(dh, 0.6, f.M.stucco, TAN_D); f.pic('resDoor', dh.a0, dh.a1, dh.y0, dh.y1, -0.55); f.sbox(dh.a0 - 0.3, dh.a1 + 0.3, 2.85, 3.1, 0, 1.2, 0x4a3c30); f.sbox(dh.a0 - 0.32, dh.a1 + 0.32, 3.1, 3.16, 0, 1.24, CREAM);
      lantern(f, dh.a0 - 0.5, 2.2); lantern(f, dh.a1 + 0.5, 2.2);
    }
    parapet(f, s.a0, s.a1, H, PAR - H);
    deck(k, W, s.a0, s.a1, s.z, zB, H + 0.25, 0x9a968b);
    k.solidRect(W - s.a1, s.z, W - s.a0, zB);
    yield;
  }
  // the return where the longer wing steps forward, the end walls and the back
  const mid = west(k, W, 17.6, 2.6), wl = west(k, W, 0, zB), er = east(k, W, W, 1.5), nb = north(k, W, W, zB);
  mid.rect(brick, 0, 1.1, 0, H, 0, TAN); parapet(mid, 0, 1.1, H, PAR - H);
  wl.rect(brick, 0, DEPTH, 0, H, 0, TAN); wl.sbox(0, DEPTH, 3.15, 3.85, 0, 0.05, CREAM); parapet(wl, 0, DEPTH, H, PAR - H);
  er.rect(brick, 0, DEPTH + 1.1, 0, H, 0, TAN); parapet(er, 0, DEPTH + 1.1, H, PAR - H);
  nb.rect(brick, 0, W, 0, H, 0, TAN); backWindows(nb, W, 14, [1.1, 4.75, 7.85, 10.95], 'resA', 1.5, 1.6); parapet(nb, 0, W, H, PAR - H);
  // the stair tower behind the west end, and a second bulkhead
  for (const [u0, u1, z0, z1, y] of [[0.6, 6.4, 7.4, 12.4, 16.9], [30, 34.5, 8, 12, 16.0]]) {
    const t = south(k, W, z0), l = west(k, W, u0, z1), r = east(k, W, u1, z0), b = north(k, W, u1, z1);
    for (const [f, w] of [[t.shift(0, u0), u1 - u0], [l, z1 - z0], [r, z1 - z0], [b, u1 - u0]] as Array<[Fac, number]>) { f.rect(brick, 0, w, H, y - 1, 0, TAN); parapet(f, 0, w, y - 1, 1); }
    deck(k, W, u0, u1, z0, z1, y - 0.05, 0x8d897e);
  }
  yield;
  // front garden: a dark picket fence, a clipped hedge behind it, the entrance path
  const g = south(k, W, 0.25), d0 = 17.6 + 1.5 * ((W - 17.6) / 9) - 2, d1 = d0 + 4;
  deck(k, W, 0, W, 0, 2.6, 0.02, 0x7d7a5e); deck(k, W, d0, d1, 0, 1.6, 0.03, 0xb7b2a6); deck(k, W, 0, W, zB, row.site.d, 0.02, 0x8f8c82);
  if (!k.far) for (const [p, q] of [[0.1, d0], [d1, W - 0.1]]) {
    for (const y of [0.18, 1.25]) g.bar(p, y, 0, q, y, 0, 0.05, INK);
    const n = Math.round((q - p) / (detail > 0 ? 0.17 : 0.34)); for (let i = 0; i <= n; i++) g.picket(p + ((q - p) * i) / n, 0, 0.04, i % 14 === 0 ? 1.5 : 1.38, i % 14 === 0 ? 0.06 : 0.03, INK);
    k.solidSeg(W - p, 0.25, W - q, 0.25);
    if (detail > 0) hedge(k, W - q + 0.5, 0.85, W - p - 0.5, 0.85, rng, 1.05);
  }
  yield;
}
