/**
 * LANES: one atlas for the DeKalb Avenue paint (src/world/roadnet/lanePaint.ts). Columns across u: red bus lane, green bike
 * lane, plain white, plain yellow, and a column of four cells (bike mark, ONLY, BUS, top to bottom) on dark patches. v runs
 * along the road (tile = LANE_TILE_M metres). Wear is alpha: where the paint has gone the asphalt below shows through.
 * Letters are drawn from our own stroke table, no font.
 */
import type { Rng } from '@/core/Rng';
import type { Painter } from '../canvas';

export const LANE_TILE_M = 6.6;
export const LANE_U = {
  red: [0.004, 0.296], green: [0.324, 0.476], white: [0.51, 0.55], yellow: [0.59, 0.63], cells: [0.664, 0.996],
} as const;
/** v ranges of the cells (v = 1 is the top row of the canvas) */
export const LANE_CELL = { bike: [0.752, 0.998], only: [0.502, 0.748], bus: [0.252, 0.498], arrow: [0.002, 0.248] } as const;
/** DEKALB3 (31 Dec, the owner's photos): a worn terracotta bus lane, a blue-green bike lane, arrows. `VITE_DEKALB3=0` = before. */
const TODAY = import.meta.env.VITE_DEKALB3 !== '0';

/** Stroke letters in a unit box: x 0..1 across, y 0..1 from top to bottom. Polylines. */
export const STROKES: Readonly<Record<string, ReadonlyArray<ReadonlyArray<readonly [number, number]>>>> = {
  B: [[[0, 0], [0, 1], [0.75, 1], [1, 0.86], [1, 0.64], [0.75, 0.5], [0, 0.5]], [[0, 0], [0.72, 0], [0.95, 0.12], [0.95, 0.38], [0.72, 0.5]]],
  U: [[[0, 0], [0, 0.85], [0.2, 1], [0.8, 1], [1, 0.85], [1, 0]]],
  S: [[[1, 0.1], [0.8, 0], [0.2, 0], [0, 0.14], [0, 0.36], [0.2, 0.5], [0.8, 0.5], [1, 0.64], [1, 0.86], [0.8, 1], [0.2, 1], [0, 0.9]]],
  O: [[[0.2, 0], [0.8, 0], [1, 0.15], [1, 0.85], [0.8, 1], [0.2, 1], [0, 0.85], [0, 0.15], [0.2, 0]]],
  N: [[[0, 1], [0, 0], [1, 1], [1, 0]]],
  L: [[[0, 0], [0, 1], [1, 1]]],
  Y: [[[0, 0], [0.5, 0.48], [1, 0]], [[0.5, 0.48], [0.5, 1]]],
  K: [[[0, 0], [0, 1]], [[1, 0], [0, 0.55], [1, 1]]],
  7: [[[0, 0], [1, 0], [0.3, 1]]],
  A: [[[0, 1], [0.5, 0], [1, 1]], [[0.22, 0.62], [0.78, 0.62]]],
  E: [[[1, 0], [0, 0], [0, 1], [1, 1]], [[0, 0.5], [0.72, 0.5]]],
  V: [[[0, 0], [0.5, 1], [1, 0]]],
};

type Ctx = CanvasRenderingContext2D;

function blob(c: Ctx, x: number, y: number, r: number, rng: Rng): void {
  c.beginPath();
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2, k = r * rng.range(0.55, 1.25);
    const px = x + Math.cos(a) * k, py = y + Math.sin(a) * k;
    if (i === 0) c.moveTo(px, py); else c.lineTo(px, py);
  }
  c.closePath();
  c.fill();
}

/** lifts paint: lowers the alpha of what is already there (destination-out), so the road shows through */
function lift(c: Ctx, alpha: number, draw: () => void): void {
  c.save();
  c.globalCompositeOperation = 'destination-out';
  c.globalAlpha = alpha;
  c.fillStyle = '#000';
  c.strokeStyle = '#000';
  draw();
  c.restore();
}

function wearColumn(c: Ctx, x0: number, x1: number, h: number, rng: Rng, chips: number, tracks: readonly number[]): void {
  const w = x1 - x0;
  c.save();
  c.beginPath();
  c.rect(x0, 0, w, h);
  c.clip();
  // wheel tracks: a dark film and thinner paint
  for (const t of tracks) {
    c.fillStyle = 'rgba(25,22,22,0.13)';
    for (const [k, grow] of [[1, 1], [2, 1.7], [3, 0.5]] as const) { void k; c.fillRect(x0 + w * (t - 0.055 * grow), 0, w * 0.11 * grow, h); }
    lift(c, 0.12, () => c.fillRect(x0 + w * (t - 0.04), 0, w * 0.08, h));
  }
  // chips, a few big ragged holes, cracks
  for (let i = 0; i < chips; i++) lift(c, rng.range(0.25, 0.8), () => blob(c, x0 + rng.range(0, w), rng.range(0, h), rng.range(2, 9), rng));
  for (let i = 0; i < Math.ceil(chips / 40); i++) lift(c, rng.range(0.45, 0.85), () => blob(c, x0 + rng.range(0, w), rng.range(0, h), rng.range(16, 34), rng));
  c.lineWidth = 2;
  for (let i = 0; i < 5; i++) {
    let x = x0 + rng.range(0, w), y = rng.range(0, h);
    lift(c, 0.75, () => {
      c.beginPath();
      c.moveTo(x, y);
      for (let k = 0; k < 9; k++) { x += rng.range(-14, 14); y += rng.range(5, 22); c.lineTo(x, y); }
      c.stroke();
    });
  }
  c.restore();
}

export function drawStrokes(c: Ctx, word: string, x: number, y: number, lw: number, lh: number, gap: number, width: number): void {
  c.lineWidth = width;
  c.lineJoin = 'bevel';
  c.lineCap = 'butt';
  [...word].forEach((ch, i) => {
    const ox = x + i * (lw + gap);
    for (const line of STROKES[ch] ?? []) {
      c.beginPath();
      line.forEach(([px, py], k) => { if (k === 0) c.moveTo(ox + px * lw, y + py * lh); else c.lineTo(ox + px * lw, y + py * lh); });
      c.stroke();
    }
  });
}

export const lanePaintPainter: Painter = (ctx, w, h, rng) => {
  const X = (u: number): number => u * w;
  ctx.clearRect(0, 0, w, h);
  const col = (range: readonly [number, number], fill: string): void => { ctx.fillStyle = fill; ctx.fillRect(X(range[0]) - 4, 0, X(range[1]) - X(range[0]) + 8, h); };
  const speck = (range: readonly [number, number], colors: readonly string[], n: number): void => {
    for (let i = 0; i < n; i++) {
      ctx.fillStyle = colors[rng.int(0, colors.length - 1)];
      ctx.fillRect(X(range[0]) + rng.range(0, X(range[1]) - X(range[0])), rng.range(0, h), rng.range(1.5, 3.5), rng.range(1.5, 3.5));
    }
  };
  // red (the mean of the owner's bus-lane tile), green sRGB 86,142,108, white and yellow thermoplastic
  col(LANE_U.red, TODAY ? 'rgb(158,76,58)' : 'rgb(150,70,58)');
  speck(LANE_U.red, TODAY ? ['rgb(176,90,68)', 'rgb(132,62,50)', 'rgb(164,94,76)', 'rgb(108,66,58)'] : ['rgb(172,86,68)', 'rgb(122,58,50)', 'rgb(160,92,78)', 'rgb(96,62,58)'], 2600);
  col(LANE_U.green, TODAY ? 'rgb(56,140,116)' : 'rgb(86,142,108)');
  speck(LANE_U.green, TODAY ? ['rgb(74,158,132)', 'rgb(46,118,100)', 'rgb(80,124,110)'] : ['rgb(104,160,124)', 'rgb(70,118,90)', 'rgb(92,120,104)'], 900);
  col(LANE_U.white, 'rgb(222,220,212)');
  speck(LANE_U.white, ['rgb(190,188,182)', 'rgb(236,234,228)'], 160);
  col(LANE_U.yellow, 'rgb(214,166,40)');
  speck(LANE_U.yellow, ['rgb(180,138,44)', 'rgb(232,188,66)'], 160);
  wearColumn(ctx, X(LANE_U.red[0]) - 4, X(LANE_U.red[1]) + 4, h, rng, 120, [0.24, 0.76]);
  wearColumn(ctx, X(LANE_U.green[0]) - 4, X(LANE_U.green[1]) + 4, h, rng, 90, [0.5]);
  wearColumn(ctx, X(LANE_U.white[0]) - 4, X(LANE_U.white[1]) + 4, h, rng, 45, []);
  wearColumn(ctx, X(LANE_U.yellow[0]) - 4, X(LANE_U.yellow[1]) + 4, h, rng, 40, []);

  // cells: canvas row = h * (1 - v)
  const x0 = X(LANE_U.cells[0]), cw = X(LANE_U.cells[1]) - x0;
  const top = (r: readonly [number, number]): number => h * (1 - r[1]);
  const ch = h * (LANE_CELL.bus[1] - LANE_CELL.bus[0]);
  ctx.strokeStyle = 'rgb(226,224,216)';
  for (const [word, range] of [['BUS', LANE_CELL.bus], ['ONLY', LANE_CELL.only]] as const) {
    const y = top(range);
    ctx.fillStyle = 'rgba(30,30,33,0.82)';
    ctx.fillRect(x0 + 2, y + 2, cw - 4, ch - 4);
    const n = word.length, gap = cw * 0.1, lw = (cw * 0.86 - gap * (n - 1)) / n, stroke = Math.min(lw * 0.3, cw * 0.06);
    drawStrokes(ctx, word, x0 + cw * 0.07, y + ch * 0.09, lw, ch * 0.82, gap, stroke);
  }
  // bike mark: two wheels, a frame and a rider's head, seen from the riding direction (top = ahead); no dark patch
  const by = top(LANE_CELL.bike);
  ctx.lineWidth = cw * 0.045;
  const wheel = (cx: number, cy: number): void => { ctx.beginPath(); ctx.arc(x0 + cw * cx, by + ch * cy, cw * 0.17, 0, Math.PI * 2); ctx.stroke(); };
  wheel(0.27, 0.68);
  wheel(0.73, 0.68);
  ctx.beginPath();
  ctx.moveTo(x0 + cw * 0.27, by + ch * 0.68);
  ctx.lineTo(x0 + cw * 0.43, by + ch * 0.45);
  ctx.lineTo(x0 + cw * 0.64, by + ch * 0.45);
  ctx.lineTo(x0 + cw * 0.5, by + ch * 0.68);
  ctx.lineTo(x0 + cw * 0.27, by + ch * 0.68);
  ctx.moveTo(x0 + cw * 0.73, by + ch * 0.68);
  ctx.lineTo(x0 + cw * 0.6, by + ch * 0.34);
  ctx.lineTo(x0 + cw * 0.7, by + ch * 0.34);
  ctx.moveTo(x0 + cw * 0.43, by + ch * 0.45);
  ctx.lineTo(x0 + cw * 0.39, by + ch * 0.36);
  ctx.stroke();
  wearColumn(ctx, x0, x0 + cw, h, rng, 36, []); // lighter: the words must stay readable (the street shader chips them too)
  if (TODAY) { // a straight-ahead arrow (top = ahead), drawn after the wear so the older paint keeps its own pattern
    const ay = top(LANE_CELL.arrow);
    ctx.fillStyle = 'rgb(226,224,216)';
    ctx.beginPath();
    ([[0.5, 0.04], [0.72, 0.4], [0.57, 0.4], [0.57, 0.96], [0.43, 0.96], [0.43, 0.4], [0.28, 0.4]] as const).forEach(([u, v], k) => { if (k === 0) ctx.moveTo(x0 + cw * u, ay + ch * v); else ctx.lineTo(x0 + cw * u, ay + ch * v); });
    ctx.closePath();
    ctx.fill();
  }
};
