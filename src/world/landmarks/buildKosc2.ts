/**
 * HERO builders, second half: the corner brick loft (an old factory with an added top floor) and the pipe shop with its loft, fire escape,
 * steel platform, dock and open garage bay. Invented names and invented tags only. Coordinates as in buildKosc.ts.
 */
import type * as THREE from 'three';
import type { BuildCtx } from './buildPark';
import type { Kit, V3 } from './kit';
import type { Fac, Hole } from './koscKit';
import type { CellId } from './koscArt';
import { deck, east, north, south, west } from './buildKosc';

const STONE = 0xc3beb2, INK = 0x2a2826;

// ------------------------------------------------------------------------------------------------ the corner loft
const OLD = 0xb08c7c, OLD_D = 0x8f6a5a, /* WEAR: browner, sootier brick; a grimier ground floor */ OLD_LOW = 0x9a7c70, TERRA = 0xcf8a62, TERRA_D = 0xa86c4a, GREY = 0x93918a, GREY_D = 0x68665f, SLAB = 0x8e8b82, RAILB = 0x4a443c;
const G1 = 3.45, B4 = 10.2, R4 = 13.25;

/** an arched sash with a stone sill and a course of darker brick over the head */
function sash(f: Fac, brick: THREE.Material, h: Hole, id: CellId, flip: boolean, detail: number): void {
  f.reveal(h, 0.2, brick, OLD_D); f.pic(id, h.a0, h.a1, h.y0, h.y1, -0.17, { flip });
  if (f.k.far) return;
  f.sbox(h.a0 - 0.1, h.a1 + 0.1, h.y0 - 0.14, h.y0, 0, 0.08, STONE);
  if (h.arch && detail > 0) { const N = 6, w = h.a1 - h.a0, y = (t: number): number => h.y1 - h.arch! * (2 * t - 1) ** 2; for (let i = 0; i < N; i++) { const s = i / N, t = (i + 1) / N; f.poly(brick, [[h.a0 + w * s, y(s)], [h.a0 + w * t, y(t)], [h.a0 + w * t, y(t) + 0.24], [h.a0 + w * s, y(s) + 0.24]], 0.012, OLD_D); } }
}
interface Bay { a0: number; a1: number; kind: 'end' | 'slim' | 'mid' }

/** three storeys of factory brick: a flush base, piers standing out between the bays, corbelled heads */
function factoryWall(f: Fac, brick: THREE.Material, bays: readonly Bay[], door: number, blank: readonly number[], detail: number): void {
  const L = bays[bays.length - 1].a1, P = 0.2, up = f.shift(-P), IDS: CellId[] = ['hungA', 'hungB', 'hungC', 'hungD'];
  const low: Hole[] = [], put: Array<[Fac, Hole, CellId, boolean]> = [], hi: Hole[] = [], ac: Array<[number, number, number]> = [], blind: number[][] = [];
  bays.forEach((b, i) => {
    const m = (b.a0 + b.a1) / 2;
    if (b.kind === 'slim') for (const y of [4.95, 8.1]) { const h = { a0: m - 0.31, a1: m + 0.31, y0: y, y1: y + 1.12 }; hi.push(h); put.push([up, h, 'slim', false]); blind.push([m - 0.62, m + 0.62, y - 0.72]); }
    else { const w = b.kind === 'end' ? 0.74 : 0.62; for (const [n, y] of [[0, 4.3], [1, 7.45]]) { const h = { a0: m - w, a1: m + w, y0: y, y1: y + 2.1, arch: 0.17 }; hi.push(h); put.push([up, h, IDS[(i * 3 + n * 5 + (i >> 1)) % 4], (i + n) % 2 === 1]); if (b.kind === 'end' || i % 3 !== 2) ac.push([m - w, m + w, y - 0.62]); } }
    if (blank.includes(i)) return;
    if (i === door) { const h = { a0: m - 0.55, a1: m + 0.55, y0: 0.05, y1: 2.6, arch: 0.14 }; low.push(h); put.push([f, h, 'loftDoor', false]); }
    else { const w = b.kind === 'end' ? 0.82 : 0.7, h = { a0: m - w, a1: m + w, y0: 0.42, y1: 2.62, arch: 0.17 }; low.push(h); put.push([f, h, i % 2 ? 'scrollA' : 'scrollB', false]); }
  });
  f.wall(brick, 0, L, 0, G1, low, OLD_LOW); up.wall(brick, 0, L, G1, B4, hi, OLD);
  if (!f.k.far) up.box(brick, 0, L, G1 - 0.02, G1, 0, P, OLD_D, 't');
  for (const [g, h, id, fl] of put) sash(g, brick, h, id, fl, detail);
  for (const [p, q, y] of ac) { up.pic('louvre', p, q, y, y + 0.42, 0.03, { far: false }); }
  if (!f.k.far) for (const [p, q, y] of blind) up.sbox(p, q, y, y + 0.14, 0, 0.07, STONE);
  // piers, and the brick stepping out over the bays to meet them
  for (const a of [0, ...bays.map((b) => b.a1)]) up.box(brick, Math.max(0, a - 0.26), Math.min(L, a + 0.26), G1, 9.8, 0, P, OLD, 'lrf');
  if (!f.k.far) for (const [y0, y1, o] of [[9.62, 9.72, 0.05], [9.72, 9.82, 0.1]]) up.box(brick, 0, L, y0, y1, 0, o, OLD_D, 'bf');
  up.box(brick, 0, L, 9.82, B4, 0, P + 0.04, OLD, 'tbf');
  // pale mortar smears where old openings were filled
  if (detail > 0) bays.forEach((b, i) => { if (b.kind === 'mid' && i % 2) return; const m = (b.a0 + b.a1) / 2; for (let j = 0; j < 5; j++) { const s = ((i * 7 + j * 13) % 10) / 10, y = 3.75 + ((j * 1.37 + i * 0.6) % 5.6); up.rect(brick, m - 1.05 + s * 0.5, m - 0.72 + s * 0.5, y, y + 0.09, 0.006, 0xd8c8bb); up.rect(brick, m + 0.78 - s * 0.2, m + 1.12 - s * 0.2, y + 0.3, y + 0.38, 0.006, 0xd2bfb0); } });
}
/** the flaring grey cornice over a terracotta block: `f` faces the viewer, ends slope too */
function flare(f: Fac, a0: number, a1: number, y: number, back: number): void {
  const k = f.k, M = f.M.stucco, o = 0.55, h = 0.62, P = (a: number, yy: number, q: number): V3 => f.p(a, yy, q), D: V3 = [f.dx, -0.6, f.dz], E: V3 = [-f.dx, -0.6, -f.dz];
  k.quad(M, P(a0, y, 0.04), P(a1, y, 0.04), P(a1 + o, y + h, o), P(a0 - o, y + h, o), { hint: [f.outX, -0.4, f.outZ], color: 0x7d7b75 });
  k.quad(M, P(a0, y, 0.04), P(a0, y, -back), P(a0 - o, y + h, -back - o), P(a0 - o, y + h, o), { hint: E, color: 0x76746e });
  k.quad(M, P(a1, y, 0.04), P(a1, y, -back), P(a1 + o, y + h, -back - o), P(a1 + o, y + h, o), { hint: D, color: 0x76746e });
  k.quad(M, P(a0 - o, y + h, o), P(a1 + o, y + h, o), P(a1 + o, y + h, -back - o), P(a0 - o, y + h, -back - o), { hint: [0, 1, 0], color: 0x6b6963 });
  f.sbox(a0 - o, a1 + o, y + h, y + h + 0.07, o - 0.05, o + 0.02, 0x92908a);
}
/** terracotta fibre-cement panels with grey rectangles let in */
function terracotta(f: Fac, a0: number, a1: number, greys: ReadonlyArray<readonly [number, number, number, number]>): void {
  f.st(a0, a1, B4, 14.0, 0, TERRA);
  if (f.k.far) { for (const [p, q, y0, y1] of greys) f.st(p, q, y0, y1, 0.03, GREY); return; }
  for (let a = a0 + 1.02; a < a1 - 0.3; a += 1.02) f.st(a - 0.01, a + 0.01, B4, 14.0, 0.006, TERRA_D);
  for (const y of [12.55, 13.3]) f.st(a0, a1, y - 0.01, y + 0.01, 0.006, TERRA_D);
  for (const [p, q, y0, y1] of greys) { f.st(p, q, y0, y1, 0.014, GREY); }
  f.sbox(a0 - 0.02, a1 + 0.02, 13.42, 13.52, 0, 0.09, GREY_D);
}
/** a concrete balcony with a rail of thin horizontal bars */
function slabBalcony(f: Fac, a0: number, a1: number, detail: number, clutter: number): void {
  const o = 1.55; f.sbox(a0, a1, B4 - 0.08, B4 + 0.24, 0, o, SLAB); f.pic('stain', a0, a1, B4 - 0.08, B4 + 0.24, o + 0.005, { color: 0xc9c6bd, far: false });
  const y = B4 + 0.24, n = detail > 0 ? 7 : 4, r = o - 0.06;
  for (let i = 1; i <= n; i++) { const h = y + (1.05 * i) / n, t = i === n ? 0.05 : 0.03; f.bar(a0 + 0.05, h, r, a1 - 0.05, h, r, t, RAILB); for (const a of [a0 + 0.05, a1 - 0.05]) f.bar(a, h, 0, a, h, r, t, RAILB); }
  const m = Math.max(1, Math.round((a1 - a0) / 1.4)); for (let i = 0; i <= m; i++) f.picket(a0 + 0.05 + ((a1 - a0 - 0.1) * i) / m, r, y, y + 1.05, 0.05, RAILB);
  if (detail > 0 && clutter) { f.sbox(a0 + 0.4, a0 + 0.9, y, y + 0.75, 0.5, 1.0, 0x33353a); f.sbox(a1 - 1.3, a1 - 0.8, y, y + 0.4, 0.6, 1.1, 0x8b5a3c); f.sbox(a1 - 1.36, a1 - 0.74, y + 0.4, y + 0.85, 0.54, 1.16, 0x587444); if (a1 - a0 > 4) { f.sbox(a0 + 1.6, a0 + 2.6, y + 0.62, y + 0.68, 0.4, 1.1, 0x6b4c34); f.sbox(a0 + 2.9, a0 + 3.4, y, y + 0.44, 0.5, 1.0, 0x2f5f97); } }
}

export function* buildCornerLoft(c: BuildCtx): Generator<void> {
  const { k, row, detail } = c, W = row.site.w, brick = k.m('brickRed', 0), z0 = 1.2, z1 = row.site.d - 1.5, D = z1 - z0;
  const f = south(k, W, z0), e = 3.3, s = 2.55, m = (W - 2 * e - 2 * s) / 6;
  const front: Bay[] = [{ a0: 0, a1: e, kind: 'end' }, { a0: e, a1: e + s, kind: 'slim' }, ...Array.from({ length: 6 }, (_, i): Bay => ({ a0: e + s + i * m, a1: e + s + (i + 1) * m, kind: 'mid' })), { a0: W - e - s, a1: W - e, kind: 'slim' }, { a0: W - e, a1: W, kind: 'end' }];
  factoryWall(f, brick, front, 2, [0, 1], detail);
  yield;
  // the avenue side, and the side over the pipe shop's roof
  const w = west(k, W, 0, z1), n = 9, wb: Bay[] = Array.from({ length: n }, (_, i) => ({ a0: (D * i) / n, a1: (D * (i + 1)) / n, kind: i === n - 2 ? 'slim' : 'mid' }));
  factoryWall(w, brick, wb, 4, [n - 2], detail);
  yield;
  const ea = east(k, W, W, z0), eh: Hole[] = []; for (const [i, a] of [1.7, 4.6, 7.6].entries()) for (const y of [4.3, 7.45]) if (i < 2 || y > 7) eh.push(i === 1 ? { a0: a - 0.3, a1: a + 0.3, y0: y + 0.5, y1: y + 1.6 } : { a0: a - 0.66, a1: a + 0.66, y0: y, y1: y + 2.1, arch: 0.17 });
  ea.wall(brick, 0, D, 0, B4, eh, OLD); for (const [i, h] of eh.entries()) sash(ea, brick, h, h.arch ? (i % 2 ? 'hungA' : 'hungB') : 'slim', false, detail);
  const nb = north(k, W, W, z1); nb.rect(brick, 0, W, 0, B4, 0, OLD); for (const y of [1, 4.3, 7.45]) for (let i = 0; i < 8; i++) { const a = (W * (i + 0.5)) / 8; nb.pic(i % 2 ? 'hungA' : 'hungB', a - 0.62, a + 0.62, y, y + 2.0, 0.03); }
  yield;
  // ---- the added floor: a grey middle set back, terracotta blocks at both ends
  const L0 = 5.7, L1 = W - 5.7, g = f.shift(-0.55), panes: Array<[Hole, CellId, boolean]> = [], cell = (L1 - L0) / 6;
  for (let i = 0; i < 6; i++) {
    const a = L0 + i * cell, slide = i === 0 || i === 2 || i === 3 || i === 5;
    if (slide) panes.push([{ a0: a + 0.35, a1: a + cell - 0.35, y0: B4 + 0.25, y1: 12.55 }, 'slider', i % 2 === 1]); else { panes.push([{ a0: a + 0.2, a1: a + cell / 2 - 0.1, y0: B4 + 0.25, y1: 12.6 }, 'glazA', false]); panes.push([{ a0: a + cell / 2 + 0.1, a1: a + cell - 0.2, y0: B4 + 0.25, y1: 12.6 }, 'glazB', true]); }
  }
  g.wall(f.M.stucco, L0, L1, B4, R4, panes.map((p) => p[0]), GREY); for (const [h, id, fl] of panes) { g.reveal(h, 0.1, f.M.stucco, GREY_D); g.pic(id, h.a0, h.a1, h.y0, h.y1, -0.08, { flip: fl }); }
  if (!k.far) for (let a = L0 + cell / 2; a < L1; a += cell / 2) g.st(a - 0.012, a + 0.012, 12.6, R4, 0.006, GREY_D);
  g.sbox(L0, L1, R4 - 0.08, R4 + 0.06, -0.3, 0.06, GREY_D); f.sbox(L0, L1, B4 - 0.02, B4 + 0.02, -0.6, 0.02, GREY_D, 't');
  slabBalcony(g, L0 + 0.1, L0 + cell - 0.1, detail, 0); slabBalcony(g, L0 + 2 * cell - 0.05, L0 + 4 * cell + 0.05, detail, 1); slabBalcony(g, L1 - cell + 0.1, L1 - 0.1, detail, 1);
  if (detail > 0) for (const a of [L0 + cell, L0 + 2 * cell + 0.1, L0 + 3 * cell, L1 - cell]) { g.sbox(a - 0.06, a + 0.06, 12.62, 12.9, 0.02, 0.16, 0x2b2b2d); }
  for (const [y, t] of [[0.35, 0.03], [0.65, 0.03], [0.95, 0.05]]) f.bar(L0, R4 + y, -1.0, L1, R4 + y, -1.0, t, 0x6d7072); for (let i = 0; i <= 8; i++) f.picket(L0 + ((L1 - L0) * i) / 8, -1.0, R4, R4 + 0.95, 0.05, 0x6d7072);
  yield;
  const E = 0.55, blockD = 7.5;
  for (const side of [0, 1]) {
    const a0 = side ? W - 5.7 : E, a1 = side ? W - E : 5.7, q = f.shift(-0.06);
    terracotta(q, a0, a1, side ? [[a0 + 0.75, a0 + 3.0, B4, 12.4], [a0 + 3.0, a1 - 0.15, B4 + 0.35, 12.95]] : [[a0 + 0.35, a0 + 2.1, B4 + 0.25, 12.55], [a0 + 2.95, a0 + 4.6, B4 + 0.25, 12.95]]);
    if (side) for (const [p, r, y0, y1, id] of [[a0 + 2.35, a0 + 3.05, 11.05, 12.55, 'glazA'], [a0 + 3.5, a0 + 4.6, 11.0, 12.75, 'glazB']] as Array<[number, number, number, number, CellId]>) { q.pic(id, p, r, y0, y1, 0.03); q.sbox(p - 0.04, p, y0, y1, 0.0, 0.06, 0x3a3833); q.sbox(r, r + 0.04, y0, y1, 0, 0.06, 0x3a3833); }
    if (side) q.pic('louvre', a0 + 3.5, a0 + 4.6, 10.5, 10.9, 0.03, { far: false });
    // the blocks turn the corner: an outer face over the side wall, an inner face over the grey middle
    const inner = side ? west(k, W, a0, z0 + blockD) : east(k, W, a1, z0 + 0.06), outer = side ? east(k, W, a1, z0 + 0.06) : west(k, W, a0, z0 + blockD);
    inner.st(0, blockD, B4, 14.0, 0, TERRA); terracotta(outer, 0, blockD, [[side ? 3.2 : 1.0, side ? 6.4 : 4.1, B4 + 0.25, 12.5]]);
    outer.pic('glazB', side ? 1.2 : 5.0, side ? 2.4 : 6.2, 11.0, 12.7, 0.03);
    const bk = north(k, W, a1, z0 + blockD); bk.st(0, a1 - a0, B4, 14.0, 0, TERRA);
    flare(q, a0, a1, 14.0, blockD - 0.06);
    // the old corner pier runs on past the roof line
    const p0 = side ? W - E : 0, p1 = side ? W : E; f.box(brick, p0, p1, B4, 10.95, -E, 0.02, OLD); f.box(brick, p0 - 0.05, p1 + 0.05, 10.95, 11.05, -E - 0.05, 0.08, OLD_D);
  }
  // the grey top floor round the sides and back
  const gs: Array<[Fac, number]> = [[west(k, W, 0.6, z1 - 0.6), D - blockD - 0.6], [east(k, W, W - 0.6, z0 + blockD), D - blockD - 0.6], [north(k, W, W - 0.6, z1 - 0.6), W - 1.2]];
  for (const [q, len] of gs) { q.st(0, len, B4, R4, 0, GREY); for (let i = 0; i < Math.floor(len / 3.2); i++) q.pic(i % 2 ? 'glazA' : 'slider', 0.7 + i * 3.2, 0.7 + i * 3.2 + (i % 2 ? 1.1 : 2.0), B4 + 0.3, 12.55, 0.03); }
  deck(k, W, 0, W, z0, z1, B4 + 0.01, 0x8a8780); deck(k, W, 0.6, W - 0.6, z0 + 0.55, z1 - 0.6, R4, 0xa7a59e);
  const bh = south(k, W, 13); bh.sbox(11, 16, R4, 15.6, -5, 0, GREY, 'lrtf'); bh.sbox(19, 20.6, R4, 14.3, -1.6, 0, 0xa3a8aa, 'lrtf');
  k.solidRect(0, z0, W, z1);
  yield;
  // ---- the areaway: a kerb and a brown metal railing, open at the door
  const y = south(k, W, 0.15), A0 = e - 0.1, A1 = W - 2.4, door = e + s + m / 2;
  deck(k, W, 0, W, 0, z0, 0.02, 0xaaa598); y.sbox(A0, A1, 0, 0.12, -0.1, 0.06, 0x9b978b); deck(k, W, 0, W, z1, row.site.d, 0.02, 0x8f8c82);
  for (const [p, q] of [[A0, door - 0.75], [door + 0.75, A1]]) {
    for (const h of [0.22, 1.05]) y.bar(p, h, 0, q, h, 0, 0.045, RAILB);
    const cnt = Math.max(2, Math.round((q - p) / (detail > 0 ? 0.17 : 0.36))); for (let i = 0; i <= cnt; i++) y.picket(p + ((q - p) * i) / cnt, 0, 0.1, 1.05, i % 10 === 0 ? 0.05 : 0.026, RAILB);
    k.solidSeg(W - p, 0.15, W - q, 0.15);
  }
  y.bar(A1, 1.05, 0, A1, 1.05, -1.0, 0.045, RAILB); y.bar(A0, 1.05, 0, A0, 1.05, -1.0, 0.045, RAILB); k.solidSeg(W - A1, 0.15, W - A1, z0); k.solidSeg(W - A0, 0.15, W - A0, z0);
  yield;
}

// ------------------------------------------------------------------------------------------------ the pipe shop and its loft
const OXIDE = 0xc4624a, OXIDE_L = 0xcb6b51, RAW = 0xa56a58, RAW_D = 0x865142, STEEL = 0x3a312c, YEL = 0xd9b23a, CEM = 0xb9ad96;

/** open risers between two sloping strings, with a handrail */
function flight(f: Fac, a0: number, y0: number, a1: number, y1: number, o0: number, o1: number, n: number, detail: number): void {
  for (const o of [o0, o1]) { f.bar(a0, y0 - 0.06, o, a1, y1 - 0.06, o, 0.1, STEEL); f.bar(a0, y0 + 0.92, o, a1, y1 + 0.92, o, 0.04, STEEL); }
  for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, a = a0 + (a1 - a0) * t, y = y0 + (y1 - y0) * t; f.sbox(a - 0.13, a + 0.13, y - 0.02, y + 0.02, o0, o1, STEEL, 'tbf'); if (detail > 0 || i % 2 === 0) f.picket(a, o1, y, y + 0.92, 0.02, STEEL); }
}
/** an iron landing: slatted deck, brackets, railing on the front and (optionally) the ends */
function landing(f: Fac, a0: number, a1: number, y: number, o: number, detail: number, open: { l?: boolean; r?: boolean; gap?: [number, number] } = {}): void {
  const n = detail > 0 ? Math.max(4, Math.round(o / 0.16)) : 3;
  for (let i = 0; i < n; i++) { const p = 0.03 + (o * i) / n; f.sbox(a0, a1, y - 0.03, y, p, p + (o / n) * 0.72, STEEL, 'tbf'); }
  f.sbox(a0, a1, y - 0.2, y + 0.02, o - 0.06, o, STEEL); f.sbox(a0, a0 + 0.06, y - 0.16, y, 0, o, STEEL, 'lrb'); f.sbox(a1 - 0.06, a1, y - 0.16, y, 0, o, STEEL, 'lrb');
  const m = Math.max(2, Math.round((a1 - a0) / 1.9)); for (let i = 0; i <= m; i++) { const a = a0 + 0.06 + ((a1 - a0 - 0.12) * i) / m; f.bar(a, y - 0.1, o - 0.1, a, y - 0.1 - Math.min(0.8, o * 0.7), 0.02, 0.05, STEEL); }
  const g = open.gap, runs: Array<[number, number]> = g ? [[a0, g[0]], [g[1], a1]] : [[a0, a1]];
  for (const [p, q] of runs) { if (q - p < 0.1) continue; f.bar(p, y + 1.0, o - 0.03, q, y + 1.0, o - 0.03, 0.045, STEEL); const c = Math.max(1, Math.round((q - p) / (detail > 0 ? 0.19 : 0.4))); for (let i = 0; i <= c; i++) f.picket(p + ((q - p) * i) / c, o - 0.03, y, y + 1.0, i % 6 === 0 ? 0.045 : 0.026, STEEL); }
  for (const [a, off] of [[a0 + 0.03, open.l], [a1 - 0.03, open.r]] as Array<[number, boolean | undefined]>) if (!off) { f.bar(a, y + 1.0, 0, a, y + 1.0, o, 0.045, STEEL); const c = Math.round(o / 0.25); for (let i = 1; i < c; i++) f.picket(a, (o * i) / c, y, y + 1.0, 0.026, STEEL); }
}
function cone(k: Kit, f: Fac, a: number, o: number): void {
  if (k.far) return; const [x, , z] = f.p(a, 0, o), M = f.M.stucco;
  f.sbox(a - 0.19, a + 0.19, 0.02, 0.06, o - 0.19, o + 0.19, 0xb8431c); k.cone(M, x, z, 0.15, 0.06, 0.34, 6, { color: 0xe0581f, r1: 0.1 }); k.cone(M, x, z, 0.1, 0.34, 0.46, 6, { color: 0xe9e6df, r1: 0.075 }); k.cone(M, x, z, 0.075, 0.46, 0.7, 6, { color: 0xe0581f, r1: 0.025 });
}

export function* buildPipeShop(c: BuildCtx): Generator<void> {
  const { k, row, detail } = c, W = row.site.w, A = Number(row.look.split ?? 14.76), z0 = 1.0, z1 = row.site.d - 0.5, D = z1 - z0;
  const brick = k.m('brickRed', 0), paint = k.m('brickPainted', 0), f = south(k, W, z0), S = f.M.stucco;
  // ---- the warehouse: a painted wall under a parapet that climbs from the gate to the loft
  const bay: Hole = { a0: 5.0, a1: 8.5, y0: 0, y1: 3.5 }, win: Hole = { a0: 2.25, a1: 3.55, y0: 1.0, y1: 2.85 }, door: Hole = { a0: 3.85, a1: 4.7, y0: 0.05, y1: 2.4 }, LOW = 3.9;
  f.wall(paint, 0, A, 0, LOW, [bay, win, door], OXIDE);
  f.poly(paint, [[1.7, LOW], [8.2, LOW], [8.2, 6.95]], 0, OXIDE_L); f.poly(brick, [[8.2, LOW], [A, LOW], [A, 7.35], [8.2, 6.95]], 0, RAW); f.rect(paint, 0, 1.7, LOW, 4.0, 0, OXIDE);
  if (!k.far) { // where the paint stops, old patches and a parapet of bare brick
    f.poly(paint, [[8.2, LOW], [10.4, LOW], [9.9, 5.6], [8.2, 5.9]], 0.006, OXIDE_L); f.rect(brick, 10.9, 11.9, LOW, 5.2, 0.006, 0xb9604a); f.rect(brick, 12.6, 14.1, LOW, 6.4, 0.006, RAW_D); f.rect(paint, 12.4, 14.7, 0, 2.6, 0.006, OXIDE_L); f.poly(brick, [[8.2, 6.6], [A, 7.0], [A, 7.35], [8.2, 6.95]], 0.01, RAW_D);
  }
  // copings: concrete on the slope, brick on the top
  const cope = (p: number, yp: number, q: number, yq: number, col: number): void => { const P = (a: number, y: number, o: number): V3 => f.p(a, y, o); k.quad(S, P(p, yp, 0.07), P(q, yq, 0.07), P(q, yq + 0.16, 0.07), P(p, yp + 0.16, 0.07), { hint: f.out, color: col }); k.quad(S, P(p, yp + 0.16, 0.07), P(q, yq + 0.16, 0.07), P(q, yq + 0.16, -0.35), P(p, yp + 0.16, -0.35), { hint: [0, 1, 0], color: col }); };
  cope(0, 3.95, 1.7, 3.95, 0x9d8f80); cope(1.6, LOW, 8.2, 6.95, 0xa9a195); cope(8.2, 6.95, A, 7.35, RAW_D);
  const wy = (a: number): number => (a < 1.7 ? 4.05 : a < 8.2 ? LOW + ((a - 1.7) / 6.5) * 3.05 + 0.12 : 6.95 + ((a - 8.2) / (A - 8.2)) * 0.4 + 0.12);
  for (const [p, q] of [[1.7, 4.95], [4.95, 8.2], [8.2, 11.4], [11.4, 14.5]]) { f.strip('wire', p, wy(p), q, wy(q), 0.62, -0.1, 0.1); f.strip('wire', p, wy(p) + 0.1, q, wy(q) + 0.1, 0.5, -0.1, -0.26); }
  for (const a of [1.8, 4.9, 8.2, 11.4, 14.4]) f.picket(a, -0.1, wy(a) - 0.1, wy(a) + 0.85, 0.05, 0x5a4a3c);
  f.sbox(9.6, 9.72, 7.0, 8.0, -0.1, 0, 0xc9ccca); f.sbox(9.52, 9.8, 7.95, 8.3, -0.18, 0.1, 0xdadcda); // a small aerial
  yield;
  // the gate, the yellow-framed window, the little red door
  f.pic('gate', 0.08, 1.62, 0, 2.9, 0.04); f.reveal(win, 0.14, brick, RAW_D); f.pic('shopWin', win.a0, win.a1, win.y0, win.y1, -0.1); f.sbox(1.95, 4.95, 3.15, 3.4, 0, 0.05, 0xb0a68f); f.sbox(win.a0 - 0.1, win.a1 + 0.1, win.y0 - 0.12, win.y0, 0, 0.1, YEL); f.sbox(win.a0 - 0.12, win.a1 + 0.12, win.y1, win.y1 + 0.1, 0, 0.06, YEL);
  f.reveal(door, 0.18, brick, RAW_D); f.pic('redDoor', door.a0, door.a1, door.y0, door.y1, -0.16); f.pic('notice', 4.75, 4.95, 1.6, 1.74, 0.02, { far: false }); f.sbox(4.2, 4.42, 2.65, 2.85, 0, 0.12, 0xdad6c8);
  // the open bay: a real room 5 m deep, with pipes, a hose and a bench
  const rz = 5.2, bx = f.shift(-rz), l = west(k, W, bay.a1, z0 + rz), r = east(k, W, bay.a0, z0);
  l.st(0, rz, 0, 3.5, 0, 0x4a2f27); r.st(0, rz, 0, 3.5, 0, 0x55362c); bx.pic('interior', bay.a0, bay.a1, 0, 3.5, 0); deck(k, W, bay.a0, bay.a1, 0, z0 + rz, 0.025, 0x77716a);
  k.floor(S, [[W - bay.a1, z0], [W - bay.a0, z0], [W - bay.a0, z0 + rz], [W - bay.a1, z0 + rz]], 3.5, { color: 0x2c2420, down: true });
  f.sbox(4.8, 8.7, 3.5, 3.78, 0, 0.12, 0x9b968a); f.sbox(4.86, 5.0, 0, 3.5, -0.1, 0.05, YEL); f.sbox(8.5, 8.62, 0, 3.5, -0.1, 0.05, 0xcfcabb);
  if (!k.far) {
    for (let i = 0; i < 7; i++) f.bar(7.55 + i * 0.12, 0.03, -3.2 - (i % 3) * 0.12, 7.75 + i * 0.1, 2.5 + (i % 3) * 0.3, -5.0, 0.07 + (i % 2) * 0.03, [0x7c7f80, 0x8a5a34, 0x5b5f62][i % 3]);
    for (const [cy, rr] of [[1.75, 0.3], [1.7, 0.36]]) for (let i = 0; i < 10; i++) { const p = (i / 10) * 6.283, q = ((i + 1) / 10) * 6.283; r.bar(1.0 + Math.cos(p) * rr, cy + Math.sin(p) * rr * 1.3, 0.09, 1.0 + Math.cos(q) * rr, cy + Math.sin(q) * rr * 1.3, 0.09, 0.05, 0x3f8f55); } // a green hose on the wall
    r.sbox(1.9, 4.2, 0.85, 0.93, 0, 0.6, 0x6d5136); for (const a of [2.0, 4.1]) r.sbox(a, a + 0.08, 0, 0.85, 0.5, 0.58, 0x4a3a2a); r.sbox(2.4, 2.9, 0.93, 1.2, 0.1, 0.45, 0x8d2f22); r.sbox(3.3, 3.8, 0.93, 1.1, 0.1, 0.5, 0x5c6164);
    f.sbox(6.9, 7.2, 0.03, 0.36, -1.5, -1.2, 0xdedbd2); f.sbox(6.1, 7.0, 0.03, 0.6, -4.9, -4.3, 0x7d5c3a); f.sbox(6.2, 7.3, 3.36, 3.42, -2.9, -2.75, 0xf6ecc8);
  }
  yield;
  // the shop's sign over older paint, a line of invented scrawl, the hopper, cones and a crate
  f.pic('shopSign', 8.95, 13.45, 0.32, 2.69, 0.03); f.pic('tagC', 9.7, 11.5, 2.55, 3.75, 0.025, { far: false }); f.sbox(12.7, 14.1, 2.85, 3.55, 0, 0.5, 0x4a4c4d); f.sbox(13.0, 13.3, 3.55, 3.95, 0.1, 0.4, 0x5d6062); f.bar(8.8, 0.5, 0.06, 14.7, 0.85, 0.06, 0.07, 0xb5301f);
  cone(k, f, 4.75, 0.75); cone(k, f, 8.85, 0.7); cone(k, f, 4.3, 0.55); f.sbox(11.0, 11.5, 0.02, 0.32, 0.1, 0.45, 0xb3291f);
  // ---- the catwalk over the bay and the stair to the loft's platform
  const PY = 5.1, PO = 1.85;
  landing(f, 5.3, 11.9, 3.86, 0.85, detail, { r: true }); flight(f, 11.9, 3.86, 14.1, PY, 0.12, 0.8, 6, detail); f.bar(11.75, 0, 0.78, 11.75, 3.75, 0.78, 0.09, STEEL); f.sbox(11.68, 11.82, 0, 1.35, 0.71, 0.85, YEL); k.solidCircle(W - 11.75, z0 - 0.78, 0.09);
  // the roof: a white-grey slope and flat, skylights
  const M = (u: number, y: number, z: number): V3 => [W - u, y, z];
  k.quad(S, M(0, 3.9, z0), M(1.7, 3.9, z0), M(1.7, 3.9, z1), M(0, 3.9, z1), { hint: [0, 1, 0], color: 0xb4b7ba }); k.quad(S, M(1.7, 3.9, z0), M(8.2, 6.85, z0), M(8.2, 6.85, z1), M(1.7, 3.9, z1), { hint: [0.3, 1, 0], color: 0xc2c6ca }); k.quad(S, M(8.2, 6.85, z0), M(A, 6.95, z0), M(A, 6.95, z1), M(8.2, 6.85, z1), { hint: [0, 1, 0], color: 0xb9bdc1 });
  if (!k.far) for (let i = 0; i < 4; i++) { const g = south(k, W, 7 + i * 5.6); g.sbox(9.4, 11.6, 6.9, 7.35, -1.4, 0, 0x8e979c, 'lrtf');  }
  const nb = north(k, W, W, z1); nb.rect(brick, W - A, W, 0, 3.9, 0, RAW); nb.poly(brick, [[W - A, 3.9], [W - 1.7, 3.9], [W - 8.2, 6.95], [W - A, 7.0]], 0, RAW);
  yield;
  // ---- the loft: three tall storeys of old red brick
  const TOPY = 13.1, o1: Hole = { a0: A + 0.55, a1: A + 1.6, y0: 8.35, y1: 10.45 }, o2: Hole = { a0: A + 2.35, a1: A + 3.35, y0: 7.98, y1: 10.2 }, o3: Hole = { a0: A + 4.3, a1: A + 5.4, y0: 8.35, y1: 10.45 }, o4: Hole = { a0: A + 5.95, a1: A + 6.95, y0: 8.35, y1: 10.45 };
  const m1: Hole = { a0: A + 3.95, a1: A + 4.95, y0: PY, y1: 7.2 }, m2: Hole = { a0: A + 5.85, a1: A + 6.95, y0: PY, y1: 7.35 }, dock: Hole = { a0: A + 2.2, a1: A + 5.1, y0: 1.1, y1: 4.0 };
  f.wall(paint, A, W, 0, 5.0, [dock], OXIDE); f.wall(brick, A, W, 5.0, TOPY, [o1, o2, o3, o4, m1, m2], RAW);
  for (const [h, id] of [[o1, 'block'], [o2, 'ironDoor'], [o3, 'blockMesh'], [o4, 'blockMesh'], [m1, 'ironDoor'], [m2, 'block']] as Array<[Hole, CellId]>) { f.reveal(h, 0.12, brick, RAW_D); f.pic(id, h.a0, h.a1, h.y0, h.y1, -0.1, { flip: id === 'blockMesh' }); f.sbox(h.a0 - 0.14, h.a1 + 0.14, h.y1, h.y1 + 0.22, 0, 0.03, CEM); if (h.y0 > 8.2) f.sbox(h.a0 - 0.08, h.a1 + 0.08, h.y0 - 0.12, h.y0, 0, 0.07, 0x6d675c); }
  if (!k.far) { // worn places, blind recesses between the floors, the dentilled head
    f.rect(brick, A + 0.3, W - 0.2, 10.75, 11.35, 0.006, 0xb68777); f.rect(brick, A + 0.2, A + 1.3, 2.6, 4.7, 0.006, RAW_D); f.rect(brick, A + 5.4, W - 0.1, 6.9, 7.9, 0.005, 0x9f5240);
    for (const [p, q] of [[A + 0.35, A + 2.35], [A + 2.65, A + 4.75], [A + 5.05, W - 0.35]]) for (const [a0, a1, y0, y1] of [[p, q, 12.1, 12.18], [p, q, 11.5, 11.58], [p, p + 0.08, 11.58, 12.1], [q - 0.08, q, 11.58, 12.1]]) f.box(brick, a0, a1, y0, y1, 0, 0.05, RAW_D);
    f.box(brick, A, W, 12.32, 12.44, 0, 0.06, RAW_D); const nd = detail > 0 ? 33 : 17; for (let i = 0; i < nd; i++) { const a = A + 0.05 + ((W - A - 0.1) * i) / nd; f.box(brick, a, a + 0.11, 12.44, 12.6, 0, 0.12, RAW, 'lrbf'); }
  }
  f.box(brick, A, W, 12.6, 12.86, 0, 0.15, RAW, 'lrbf'); f.sbox(A - 0.03, W + 0.03, 12.86, TOPY, -0.3, 0.22, 0x463a35);
  f.pic('tagA', A + 0.12, A + 2.3, 6.55, 7.6, 0.02, { far: false }); f.pic('tagB', A + 3.6, A + 6.6, 7.0, 8.32, 0.022, { far: false }); f.pic('tagD', A + 0.1, A + 3.5, 5.15, 6.5, 0.018, { far: false }); f.pic('tagE', A + 1.66, A + 2.3, 9.1, 9.7, 0.02, { far: false }); f.pic('tagE', A + 3.45, A + 4.2, 9.3, 10.0, 0.02, { far: false });
  yield;
  // the dock: roller shutter drawn up, rust-red doors standing half open, a white block with yellow edges
  f.reveal(dock, 0.35, S, 0x6b3a2c); f.pic('dockDoor', dock.a0, dock.a1, dock.y0, dock.y1, -0.33); f.pic('shutter', dock.a0, dock.a1, 3.35, 4.0, -0.06, { far: false }); f.sbox(dock.a0 - 0.1, dock.a1 + 0.1, 4.0, 4.42, 0, 0.42, 0x747a74);
  for (const [p, q] of [[dock.a0 - 0.12, dock.a0], [dock.a1, dock.a1 + 0.12]]) f.sbox(p, q, 1.1, 4.0, 0, 0.1, 0xa9b0aa);
  const da = dock.a0 - 0.35, db = dock.a1 + 0.3; f.sbox(da, db, 0, 0.98, 0, 1.2, 0xd6d3c8); f.sbox(da - 0.04, db + 0.04, 0.98, 1.1, 0, 1.26, YEL, 'lrbf'); k.floor(S, [[W - db - 0.04, z0 - 1.26], [W - da + 0.04, z0 - 1.26], [W - da + 0.04, z0], [W - db - 0.04, z0]], 1.1, { color: 0xa9845c });
  k.solidRect(W - db, z0 - 1.2, W - da, z0);
  for (const a of [da + 0.05, (da + db) / 2, db - 0.05]) f.sbox(a - 0.05, a + 0.05, 0, 1.0, 1.2, 1.3, YEL);
  f.bar(da - 1.05, 0.02, 0.9, da - 1.05, 0.95, 0.9, 0.07, YEL); f.bar(da - 1.05, 0.95, 0.9, da - 0.1, 1.45, 0.9, 0.07, YEL); f.bar(da - 0.8, 0.75, 0.9, da - 0.1, 1.12, 0.9, 0.05, YEL);
  f.pic('board', A + 5.55, A + 6.85, 1.5, 3.66, 0.05); f.pic('notice', A + 5.5, A + 5.95, 0.95, 1.25, 0.03, { far: false }); f.pic('notice', A + 6.3, A + 6.75, 0.7, 1.0, 0.03, { far: false }); f.sbox(A + 5.2, A + 5.45, 4.6, 4.85, 0, 0.12, 0xb3281e);
  // ---- the platform on its steel posts, with the faded board on the rail
  landing(f, A - 0.65, W - 0.02, PY, PO, detail, { l: true }); f.sbox(A - 0.65, W - 0.02, PY - 0.3, PY - 0.02, PO - 0.08, PO + 0.02, 0x4a3a30); f.pic('faded', A + 1.1, A + 4.0, PY + 0.12, PY + 0.98, PO + 0.02);
  for (const a of [A + 1.0, W - 0.25]) { f.sbox(a - 0.09, a + 0.09, 0, PY - 0.2, PO - 0.22, PO - 0.04, 0x4b3c33); f.sbox(a - 0.1, a + 0.1, 0, 1.4, PO - 0.23, PO - 0.03, a < W - 1 ? 0xe2cf7c : 0x6b3a2c); k.solidCircle(W - a, z0 - PO + 0.13, 0.12); }
  f.sbox(A + 1.0, W - 0.25, 3.72, 3.94, PO - 0.18, PO - 0.08, 0x5a4a40);
  // ---- the fire escape: a landing at the top door and a long flight down to the platform
  landing(f, A + 1.7, A + 3.6, 7.95, 1.0, detail, { r: true }); flight(f, A + 3.6, 7.95, A + 6.7, PY, 0.2, 0.88, 13, detail);
  yield;
  const lw = west(k, W, A, z1), le = east(k, W, W, z0), nl = north(k, W, W, z1);
  lw.st(0, D, 3.9, TOPY - 0.2, 0, CEM); if (!k.far) { lw.st(D - 7, D - 2.5, 7.6, 9.4, 0.01, 0xa59a86); lw.st(6, 11, 9, 12, 0.01, 0xc4b9a4); }
  le.rect(brick, 0, D, 0, TOPY - 0.2, 0, RAW_D); nl.rect(brick, 0, W - A, 0, TOPY - 0.2, 0, RAW); for (const y of [4.6, 8.3]) for (const a of [1.2, 3.6, 6.0]) nl.pic('blockMesh', a - 0.55, a + 0.55, y, y + 2.0, 0.03);
  deck(k, W, A, W, z0, z1, 12.7, 0xd3d6d9); if (!k.far) { const g = south(k, W, 9); g.sbox(A + 3.5, A + 5.6, 12.7, 14.2, -3, 0, 0xc6c9cc, 'lrtf'); }
  for (const [q, len] of [[lw, D], [le, D]] as Array<[Fac, number]>) q.sbox(0, len, 12.7, 12.95, -0.2, 0.03, 0xc3c7ca);
  // ---- ground and walls to walk into: the bay stays open, nothing solid under the platform but its posts and the dock
  deck(k, W, 0, W, 0, z0, 0.021, 0xada795); deck(k, W, 5.0, 8.5, -0.02, z0, 0.024, 0x9b9587);
  k.solidRect(W - bay.a0, z0, W, z1); k.solidRect(W - A, z0, W - bay.a1, z1); k.solidRect(W - bay.a1, z0 + rz, W - bay.a0, z1); k.solidRect(0, z0, W - A, z1);
  yield;
}
