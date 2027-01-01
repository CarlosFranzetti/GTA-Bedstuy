/**
 * THROOP2: a big Romanesque church of brick once painted cream, the paint peeling to red brick (the owner's own words, 31 Dec; the
 * name on the board is invented; nothing traced). The walls are the owner's painted brick as a photo tile (PHOTOTEX2,
 * `paintCreamBrick`); where the paint has gone, boxes of `paintPeelBrick` (the same paint with ragged patches) lie just proud of them,
 * at the wall's own UV, so no edge shows. A wide centre gable over a great blind arch with a thin white cross, two square corner towers, two low wings
 * under hipped dark-red roofs, and a torn-postered green plywood site fence along the pavement (the posters are POSTERS' sheets).
 * Local frame as kit.ts: x along the frontage, z into the site, the street faces [0, -1].
 */
import type * as THREE from 'three';
import type { BuildCtx } from './buildPark';
import { archPane, archSurround, band, disc, signBoard } from './parts';
import type { Kit, V3 } from './kit';
import type { Rng } from '@/core/Rng';
import type { MaterialLibrary } from '@/textures/MaterialLibrary';
import { PHOTO_TILES, photoUrl, photoWall } from '@/textures/photoTiles';

/** the church face stands this far behind the fence line */
export const CHURCH_ZF = 2.7;
/** the plywood fence: its local z, and the openings left before the two doorways (metres either side of the middle) */
export const CHURCH_FENCE_Z = 0.12;
export const CHURCH_DOOR_X = 10.6;
const GAP = 1.5;

const OUT: [number, number] = [0, -1];
const TERRA = [0xa5603f, 0xc08259, 0x8d4d34], RED_ROOF = 0x5a2b26, WHITE = 0xe6e3da, WOOD = 0x4a3020, DARK = 0x17181a, FRAME = 0x93302a;
const GREEN = [0x2b533e, 0x305a44, 0x264a37];

/** a flat vertex-coloured quad facing the street, proud of the plane z */
function card(k: Kit, x0: number, y0: number, x1: number, y1: number, z: number, color: number): void {
  k.quad(k.flatM, [x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], { hint: [0, 0, -1], color });
}

/** where `paintPeelBrick` holds its patches: [x0, y0, x1, y1] in its 512 pixels, y up (the `boxes` of scripts/dev/phototex/tiles.json) */
export const PEEL_BOXES: ReadonlyArray<readonly [number, number, number, number]> = [[0, 0, 512, 320], [0, 320, 220, 512], [220, 320, 512, 512]];

/** every patch box of the peel tile, laid from the wall's own origin (x = ox, y = 0), that lies whole inside [x0, x1] x [y0, y1] */
export function peelRects(ox: number, x0: number, x1: number, y0: number, y1: number): Array<[number, number, number, number]> {
  const { w, h } = PHOTO_TILES.paintPeelBrick, out: Array<[number, number, number, number]> = [];
  for (let i = Math.floor((x0 - ox) / w); ox + i * w < x1; i++) for (let j = Math.floor(y0 / h); j * h < y1; j++) {
    for (const [a, b, c, d] of PEEL_BOXES) {
      const r: [number, number, number, number] = [ox + i * w + (a / 512) * w, j * h + (b / 512) * h, ox + i * w + (c / 512) * w, j * h + (d / 512) * h];
      if (r[0] >= x0 && r[2] <= x1 && r[1] >= y0 && r[3] <= y1) out.push(r);
    }
  }
  return out;
}

/** up to `n` of those, picked at random and never one twice on a wall */
function peel(k: Kit, mat: THREE.Material, rng: Rng, used: Set<string>, n: number, ox: number, x0: number, x1: number, y0: number, y1: number, z: number, keep?: (r: [number, number, number, number]) => boolean): void {
  const free = peelRects(ox, x0, x1, y0, y1).filter((r) => !used.has(`${z}:${r[0]}:${r[1]}`) && (!keep || keep(r)));
  for (let i = 0; i < n && free.length; i++) {
    // of two drawn, the bigger: the large patches are what reads from across the street
    const p = Math.floor(rng.next() * free.length), q = Math.floor(rng.next() * free.length);
    const area = (j: number): number => (free[j][2] - free[j][0]) * (free[j][3] - free[j][1]);
    const r = free.splice(area(p) >= area(q) ? p : q, 1)[0], [a, b, c, d] = r;
    used.add(`${z}:${a}:${b}`);
    k.quad(mat, [a, b, z - 0.006], [c, b, z - 0.006], [c, d, z - 0.006], [a, d, z - 0.006], { hint: [0, 0, -1], uv: [(a - ox) / 3, b / 3, (c - ox) / 3, d / 3] });
  }
}

/** a round-headed doorway with two old plank doors */
function doorway(k: Kit, cx: number, z: number, detail: number): void {
  const stone = k.m('limestone'), brick = k.m('brickRed', 0);
  const w = 2.3, h = 3.9, r = w / 2, ys = h - r;
  card(k, cx - r, 0.2, cx + r, ys, z - 0.05, WOOD);
  for (let i = 0; i < 8; i++) {
    const a0 = Math.PI * (i / 8), a1 = Math.PI * ((i + 1) / 8);
    k.tri(k.flatM, [cx, ys, z - 0.05], [cx - Math.cos(a0) * r, ys + Math.sin(a0) * r, z - 0.05], [cx - Math.cos(a1) * r, ys + Math.sin(a1) * r, z - 0.05], { hint: [0, 0, -1], color: i % 2 ? 0x3c261a : 0x46301f });
  }
  if (detail > 0) {
    for (let x = cx - r + 0.23; x < cx + r; x += 0.23) card(k, x - 0.012, 0.22, x + 0.012, ys - 0.02, z - 0.06, 0x2a1a10);
    card(k, cx - 0.025, 0.2, cx + 0.025, h - 0.1, z - 0.07, 0x20140c);
    card(k, cx - r, ys - 0.06, cx + r, ys + 0.06, z - 0.075, 0x2a1a10);
    for (const s of [-1, 1]) { card(k, cx + s * 0.14 - 0.03, 1.15, cx + s * 0.14 + 0.03, 1.45, z - 0.085, 0x8a7a4a); for (const y of [0.7, 2.2]) card(k, cx + s * (r - 0.7), y, cx + s * r, y + 0.07, z - 0.08, DARK); }
  }
  archSurround(k, brick, cx, z, 0, w, h, OUT, true, 0.42, 0.14);
  archSurround(k, stone, cx, z, 0, w + 0.84, h + 0.42, OUT, true, 0.14, 0.18);
  k.box(stone, cx - r - 0.2, 0, z - 0.75, cx + r + 0.2, 0.18, z);
}

/** a tall narrow window in a red frame */
function redWindow(k: Kit, cx: number, z: number, y0: number, w: number, h: number): void {
  card(k, cx - w / 2 - 0.09, y0 - 0.09, cx + w / 2 + 0.09, y0 + h + 0.09, z - 0.04, FRAME);
  k.quad(k.m('window', 0), [cx - w / 2, y0, z - 0.06], [cx + w / 2, y0, z - 0.06], [cx + w / 2, y0 + h, z - 0.06], [cx - w / 2, y0 + h, z - 0.06], { hint: [0, 0, -1], ru: 1, rv: 1 });
  card(k, cx - 0.025, y0, cx + 0.025, y0 + h, z - 0.07, FRAME);
  for (const t of [0.34, 0.67]) card(k, cx - w / 2, y0 + h * t - 0.025, cx + w / 2, y0 + h * t + 0.025, z - 0.072, FRAME);
}

/** two round-arched windows side by side under one stone sill */
function pair(k: Kit, cx: number, z: number, y0: number, w: number, h: number): void {
  const stone = k.m('limestone'), brick = k.m('brickRed', 0);
  for (const s of [-1, 1]) {
    const x = cx + s * (w / 2 + 0.22);
    archPane(k, k.m('window', 0), x, z, y0, w, h, OUT, true, 0.06);
    archSurround(k, brick, x, z, y0, w, h, OUT, true, 0.18, 0.1);
    card(k, x - 0.025, y0, x + 0.025, y0 + h - 0.1, z - 0.08, FRAME);
  }
  k.box(stone, cx - w - 0.5, y0 - 0.2, z - 0.2, cx + w + 0.5, y0, z);
}

/** a hipped roof in one flat dark red */
function redHip(k: Kit, x0: number, z0: number, x1: number, z1: number, y0: number, y1: number): void {
  const over = 0.35, a: V3 = [x0 - over, y0, z0 - over], b: V3 = [x1 + over, y0, z0 - over], c: V3 = [x1 + over, y0, z1 + over], d: V3 = [x0 - over, y0, z1 + over];
  const cx = (x0 + x1) / 2, inset = Math.min((x1 - x0) / 2, (z1 - z0) / 2);
  const r0: V3 = [cx, y1, z0 + inset], r1: V3 = [cx, y1, Math.max(z0 + inset, z1 - inset)];
  const m = k.flatM;
  k.tri(m, a, b, r0, { hint: [0, 1, -1], color: RED_ROOF });
  k.tri(m, c, d, r1, { hint: [0, 1, 1], color: RED_ROOF });
  k.quad(m, b, c, r1, r0, { hint: [1, 1, 0], color: RED_ROOF });
  k.quad(m, d, a, r0, r1, { hint: [-1, 1, 0], color: RED_ROOF });
  card(k, x0 - over, y0 - 0.14, x1 + over, y0, z0 - over, 0x3d1d1a);
}

/** a winter tree: a trunk and three forks of bare limbs */
export function bareTree(k: Kit, rng: Rng, x: number, z: number, h: number, detail: number): void {
  if (k.far) return;
  const bark = { color: 0x3a322c };
  k.cyl(k.flatM, x, z, 0.14, 0, h * 0.45, 6, bark);
  const grow = (p: V3, dx: number, dy: number, dz: number, len: number, t: number, depth: number): void => {
    const q: V3 = [p[0] + dx * len, p[1] + dy * len, p[2] + dz * len];
    k.bar(k.flatM, p, q, t, bark);
    if (depth <= 0) return;
    for (const s of [-1, 1]) grow(q, dx * 0.7 + s * (0.35 + rng.next() * 0.35), dy * 0.75 + 0.25 * rng.next(), dz * 0.6 + (rng.next() - 0.5) * 0.5, len * 0.72, t * 0.6, depth - 1);
  };
  const base: V3 = [x, h * 0.43, z], d = detail > 1 ? 3 : detail > 0 ? 2 : 1;
  grow(base, -0.45, 0.8, 0.05, h * 0.24, 0.11, d);
  grow(base, 0.4, 0.85, -0.05, h * 0.26, 0.11, d);
  grow(base, 0.02, 1, 0.1, h * 0.28, 0.1, d);
  k.solidCircle(x, z, 0.16);
}

/** the dark green plywood site fence along the pavement, patched, tagged and pasted; open before the two doorways */
function plywood(k: Kit, rng: Rng, W: number, detail: number): void {
  const z = CHURCH_FENCE_Z, H = 2.35, mid = W / 2;
  const gaps: Array<[number, number]> = [-1, 1].map((s) => [mid + s * CHURCH_DOOR_X - GAP, mid + s * CHURCH_DOOR_X + GAP] as [number, number]);
  const runs: Array<[number, number]> = [[0.1, gaps[0][0]], [gaps[0][1], gaps[1][0]], [gaps[1][1], W - 0.1]];
  for (const [a, b] of runs) {
    const n = Math.max(1, Math.round((b - a) / 1.22)), w = (b - a) / n;
    for (let i = 0; i < n; i++) {
      const x = a + i * w, h = H + (rng.next() - 0.5) * 0.07;
      card(k, x + 0.008, 0.03, x + w - 0.008, h, z, GREEN[Math.floor(rng.next() * 3)]);
      // torn paper where a bill was pulled down
      if (detail > 0) for (let s = 0; s < 3; s++) if (rng.next() < 0.55) {
        const px = x + 0.1 + rng.next() * (w - 0.55), py = 0.6 + rng.next() * 1.2, pw = 0.14 + rng.next() * 0.3, ph = 0.08 + rng.next() * 0.34;
        const tone = [0xd9d3c2, 0xc9b98f, 0xb8b4aa, 0xc7685a, 0x8fa3b8][Math.floor(rng.next() * 5)];
        k.quad(k.flatM, [px, py, z - 0.008], [px + pw, py + rng.next() * 0.07, z - 0.008], [px + pw - rng.next() * 0.1, py + ph, z - 0.008], [px + rng.next() * 0.08, py + ph * (0.6 + rng.next() * 0.4), z - 0.008], { hint: [0, 0, -1], color: tone });
      }
      // a tag: a few quick strokes
      if (detail > 0 && rng.next() < 0.3) {
        let p: V3 = [x + 0.12, 0.45 + rng.next() * 0.5, z - 0.016];
        const c = { color: [0xd8d8d2, 0x111214, 0x9fb4c8][Math.floor(rng.next() * 3)] };
        for (let s = 0; s < 6; s++) { const q: V3 = [Math.min(x + w - 0.1, p[0] + 0.06 + rng.next() * 0.14), 0.4 + rng.next() * 0.65, z - 0.016]; k.bar(k.flatM, p, q, 0.022, c); p = q; }
      }
    }
    card(k, a, H - 0.02, b, H + 0.07, z - 0.004, 0x1e3a2b);
    k.quad(k.flatM, [a, 0.03, z + 0.05], [b, 0.03, z + 0.05], [b, H, z + 0.05], [a, H, z + 0.05], { hint: [0, 0, 1], color: GREEN[2] });
    k.solidSeg(a, z, b, z);
  }
}

export function* buildPeelingChurch(c: BuildCtx): Generator<void> {
  const { k, row, rng, detail } = c;
  const W = row.site.w, D = row.site.d, mid = W / 2, zf = CHURCH_ZF;
  // the photo tiles are files of hosted and native builds (the only ones with the real map); without them, plain painted brick
  const tiled = !k.far && photoUrl('paintCreamBrick', 'c') !== null;
  const paint = tiled ? photoWall(k.lib as MaterialLibrary, 'paintCreamBrick') : k.m('brickPainted', 0), brick = k.m('brickRed', 0), stone = k.m('limestone'), roof = k.m('tarRoof', 0);
  const half = 8, TW = 5.2, EAVE = 12.6, APEX = 19.4, TH = 16.6, WH = 8.2;
  const x0 = mid - half, x1 = mid + half, zEnd = D - 1;
  k.floor(k.m('concrete'), [[0, 0], [W, 0], [W, D], [0, D]], 0.02, { uvScale: 1 / 4 });
  yield;
  // the nave: the wide gable is its front
  k.box(paint, x0, 0, zf, x1, EAVE, zEnd, { noTop: true });
  k.gable(roof, paint, x0, zf, x1, zEnd, EAVE, APEX, 'z', 0.25);
  k.solidRect(x0, zf, x1, zEnd);
  // the rake of the gable in stone over red brick, a small stone cross-block at the top
  for (const s of [-1, 1]) {
    k.bar(stone, [mid + s * half, EAVE + 0.1, zf - 0.22], [mid, APEX + 0.15, zf - 0.22], 0.26);
    k.bar(brick, [mid + s * (half - 0.35), EAVE - 0.1, zf - 0.1], [mid, APEX - 0.3, zf - 0.1], 0.24);
  }
  k.box(stone, mid - 0.35, APEX, zf - 0.4, mid + 0.35, APEX + 0.7, zf + 0.1);
  // patterned brick in the peak (a field of small diamonds), and the small arched louvre under it
  for (let j = 0; j < 4; j++) for (let i = -4; i <= 4; i++) {
    const x = mid + i * 0.62 + (j % 2) * 0.31, y = 16.35 + j * 0.42, r = 0.19;
    if (Math.abs(x - mid) + r > half * (APEX - y - 0.5) / (APEX - EAVE)) continue;
    k.quad(k.flatM, [x - r, y, zf - 0.03], [x, y - r, zf - 0.03], [x + r, y, zf - 0.03], [x, y + r, zf - 0.03], { hint: [0, 0, -1], color: TERRA[(i + j + 8) % 3] });
  }
  archSurround(k, brick, mid, zf, 14.1, 1.3, 1.9, OUT, true, 0.3, 0.1);
  card(k, mid - 0.65, 14.1, mid + 0.65, 15.35, zf - 0.035, DARK);
  disc(k, k.flatM, mid, 15.35, zf, 0.65, OUT, 12, 0.03, { color: DARK });
  for (let y = 14.25; y < 15.45; y += 0.2) card(k, mid - 0.62, y, mid + 0.62, y + 0.07, zf - 0.05, 0x6d6a62);
  // the great blind round arch: two rings of brick, painted brick inside, a thin white cross
  const R = 4.6, spring = 9.0;
  for (const [r0, t, proud, m] of [[R, 0.55, 0.16, brick], [R + 0.55, 0.22, 0.22, stone]] as const) {
    const n = 16;
    for (let i = 0; i < n; i++) {
      const a0 = Math.PI * (i / n), a1 = Math.PI * ((i + 1) / n);
      const P = (a: number, r: number): V3 => [mid - Math.cos(a) * r, spring + Math.sin(a) * r, zf - proud];
      k.quad(m, P(a0, r0), P(a1, r0), P(a1, r0 + t), P(a0, r0 + t), { hint: [0, 0, -1], ru: 0.3, rv: 0.2 });
    }
    for (const s of [-1, 1]) k.quad(m, [mid + s * r0, 8.55, zf - proud], [mid + s * (r0 + t), 8.55, zf - proud], [mid + s * (r0 + t), spring, zf - proud], [mid + s * r0, spring, zf - proud], { hint: [0, 0, -1], ru: 0.2, rv: 0.2 });
  }
  card(k, mid - 0.06, 9.3, mid + 0.06, 13.1, zf - 0.08, WHITE);
  card(k, mid - 0.95, 11.85, mid + 0.95, 11.97, zf - 0.085, WHITE);
  yield;
  // the terracotta band, the five red windows, the white name board
  card(k, x0, 7.55, x1, 8.5, zf - 0.05, 0x9c5a3c);
  for (let x = x0 + 0.3, i = 0; x < x1 - 0.25; x += 0.5, i++) {
    disc(k, k.flatM, x, 8.02, zf, 0.2, OUT, detail > 1 ? 8 : 4, 0.07, { color: TERRA[1 + (i % 2)] });
    if (detail > 1) disc(k, k.flatM, x, 8.02, zf, 0.07, OUT, 4, 0.085, { color: TERRA[2] });
  }
  band(k, stone, x0, zf, x1, zf, 8.45, 0.16, 0.16, OUT);
  band(k, stone, x0, zf, x1, zf, 7.43, 0.14, 0.12, OUT);
  for (let i = -2; i <= 2; i++) redWindow(k, mid + i * 1.25, zf, 4.55, 0.72, 2.7);
  k.box(stone, mid - 3.4, 4.3, zf - 0.22, mid + 3.4, 4.45, zf);
  signBoard(k, row.name.toUpperCase(), mid, 2.8, zf, OUT, 5.6, '#e8e5da', '#2a2622', 0.09);
  // the low middle of the ground floor: two small arched windows either side of the board, a stone water table
  for (const s of [-1, 1]) for (const dx of [3.9, 5.2]) { archPane(k, k.m('window', 0), mid + s * dx, zf, 1.5, 0.7, 1.7, OUT, true, 0.06); archSurround(k, brick, mid + s * dx, zf, 1.5, 0.7, 1.7, OUT, true, 0.2, 0.1); }
  band(k, stone, x0, zf, x1, zf, 0.75, 0.18, 0.14, OUT);
  yield;
  // the square corner towers with stepped stone caps, a doorway in each foot
  for (const s of [-1, 1]) {
    const tx = mid + s * (half + TW / 2), t0 = tx - TW / 2, t1 = tx + TW / 2, tz = zf - 0.35;
    k.box(paint, t0, 0, tz, t1, TH, tz + TW, { noTop: true });
    k.solidRect(t0, tz, t1, tz + TW);
    for (const [y, h, proud] of [[TH - 0.35, 0.35, 0.28], [12.4, 0.2, 0.14], [7.43, 0.14, 0.1]] as const) k.box(stone, t0 - proud, y, tz - proud, t1 + proud, y + h, tz + TW + proud);
    for (const [i, inset] of [0.25, 0.9, 1.6].entries()) k.box(stone, t0 + inset, TH + i * 0.42, tz + inset, t1 - inset, TH + (i + 1) * 0.42, tz + TW - inset);
    k.box(stone, tx - 0.18, TH + 1.26, tz + TW / 2 - 0.18, tx + 0.18, TH + 1.85, tz + TW / 2 + 0.18);
    doorway(k, mid + s * CHURCH_DOOR_X, tz, detail);
    pair(k, tx, tz, 5.0, 0.7, 1.9);
    pair(k, tx, tz, 9.0, 0.6, 2.4);
    for (const dx of [-1.1, 0, 1.1]) { card(k, tx + dx - 0.28, 13.4, tx + dx + 0.28, 14.9, tz - 0.04, DARK); archSurround(k, brick, tx + dx, tz, 13.4, 0.56, 1.8, OUT, true, 0.18, 0.09); disc(k, k.flatM, tx + dx, 14.9, tz, 0.28, OUT, 8, 0.045, { color: DARK }); }
    // the lower wing beyond the tower
    const w0 = s < 0 ? 0.3 : t1, w1 = s < 0 ? t0 : W - 0.3, wz = zf + 0.25, wd = Math.min(zEnd, wz + 19);
    k.box(paint, w0, 0, wz, w1, WH, wd, { noTop: true });
    redHip(k, w0, wz, w1, wd, WH, WH + 3.4);
    k.solidRect(w0, wz, w1, wd);
    band(k, stone, w0, wz, w1, wz, WH - 0.35, 0.3, 0.2, OUT);
    band(k, stone, w0, wz, w1, wz, 0.75, 0.18, 0.14, OUT);
    for (const t of [0.29, 0.73]) { pair(k, w0 + (w1 - w0) * t, wz, 1.6, 0.8, 2.1); pair(k, w0 + (w1 - w0) * t, wz, 4.8, 0.7, 2.0); }
  }
  // side walls: tall arched windows down the flanks of the wings
  for (const [x, out] of [[0.3, [-1, 0]], [W - 0.3, [1, 0]]] as const) for (let z = zf + 3; z < zf + 17; z += 3.4) {
    archPane(k, k.m('window', 0), z, x, 2.6, 1.1, 3.6, out as [number, number], false, 0.05);
    archSurround(k, brick, z, x, 2.6, 1.1, 3.6, out as [number, number], false, 0.2, 0.09);
  }
  yield;
  // the paint has gone in patches: low down, under the eaves and on the towers first; round the openings it mostly holds
  if (tiled) {
    const worn = photoWall(k.lib as MaterialLibrary, 'paintPeelBrick'), used = new Set<string>();
    const P = (n: number, ox: number, a: number, b: number, lo: number, hi: number, z: number, keep?: Parameters<typeof peel>[11]): void => peel(k, worn, rng, used, n, ox, a, b, lo, hi, z, keep);
    P(5, x0, x0, x0 + 3.8, 0, 7.4, zf); P(5, x0, x1 - 3.8, x1, 0, 7.4, zf);
    P(3, x0, x0, x1, 0, 2.5, zf);
    P(3, x0, x0, mid - 4.4, 7.4, EAVE, zf); P(3, x0, mid + 4.4, x1, 7.4, EAVE, zf);
    P(2, x0, mid - 3.9, mid - 0.3, 8.6, EAVE, zf); P(2, x0, mid + 0.3, mid + 3.9, 8.6, EAVE, zf);
    // the gable above (its UV starts at the site's own corner), inside the rake, clear of the louvre
    P(3, 0, x0, x1, EAVE, 16.2, zf, ([a, b, c, d]) => b >= EAVE && Math.max(Math.abs(a - mid), Math.abs(c - mid)) < (half * (APEX - d)) / (APEX - EAVE) - 0.3 && (c < mid - 1 || a > mid + 1));
    for (const s of [-1, 1]) {
      const tx = mid + s * (half + TW / 2), t0 = tx - TW / 2, t1 = tx + TW / 2, tz = zf - 0.35;
      P(8, t0, t0, t1, 0, TH - 0.4, tz);
      const w0 = s < 0 ? 0.3 : t1, w1 = s < 0 ? t0 : W - 0.3, wz = zf + 0.25;
      P(9, w0, w0, w1, 0, WH - 0.4, wz);
    }
  }
  yield;
  // the fence on the pavement line, the bare trees behind it
  plywood(k, rng, W, detail);
  bareTree(k, rng, mid - 6.2, 1.25, 7.4, detail);
  bareTree(k, rng, mid + 4.4, 1.3, 6.4, detail);
  bareTree(k, rng, W - 4.6, 1.3, 7.8, detail);
  yield;
}
