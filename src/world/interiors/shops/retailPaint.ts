/** SHOPLOOK: the pictures each shop paints into its own atlas: floors, posters, the mirrors' dim view. Drawn here, nothing sampled. */
import type { Panel } from './atlas';

type G = CanvasRenderingContext2D;
/** a panel painted by `paint`; the random numbers are the same every time it is drawn */
export const art = (w: number, h: number, seed: number, paint: (g: G, w: number, h: number, r: () => number) => void): Panel => ({
  kind: 'art', w, h, paint: (g, pw, ph) => { let s = seed * 977 + 13; paint(g, pw, ph, () => { s = (s * 16807) % 2147483647; return s / 2147483647; }); },
});
export function speckle(g: G, w: number, h: number, r: () => number, n: number, size: number, colors: string[]): void {
  for (let i = 0; i < n; i++) { g.fillStyle = colors[Math.floor(r() * colors.length)]; g.fillRect(r() * w, r() * h, size * (0.5 + r()), size * (0.5 + r())); }
}
export function blot(g: G, x: number, y: number, rad: number, color: string): void {
  const grad = g.createRadialGradient(x, y, 0, x, y, rad);
  grad.addColorStop(0, color); grad.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = grad; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
}

/** a worn red carpet with a faded medallion, one repeat */
export const carpet = art(320, 320, 3, (g, w, h, r) => {
  g.fillStyle = '#6e2f28'; g.fillRect(0, 0, w, h);
  g.strokeStyle = '#8a6a44'; g.lineWidth = 4;
  for (const k of [0.46, 0.34]) { g.beginPath(); g.moveTo(w / 2, h * (0.5 - k)); g.lineTo(w * (0.5 + k), h / 2); g.lineTo(w / 2, h * (0.5 + k)); g.lineTo(w * (0.5 - k), h / 2); g.closePath(); g.stroke(); }
  g.fillStyle = '#3c2a3a'; g.beginPath(); g.arc(w / 2, h / 2, w * 0.11, 0, 7); g.fill();
  g.fillStyle = '#b08d57'; for (const [x, y] of [[0, 0], [w, 0], [0, h], [w, h], [w / 2, h / 2]]) { g.beginPath(); g.arc(x, y, 14, 0, 7); g.fill(); }
  speckle(g, w, h, r, 5200, 2.2, ['rgba(0,0,0,0.22)', 'rgba(240,210,170,0.12)', 'rgba(60,20,20,0.25)']);
  for (let i = 0; i < 4; i++) blot(g, 40 + r() * (w - 80), 40 + r() * (h - 80), 28 + r() * 36, 'rgba(30,18,12,0.3)');
});
/** black and cream checker, scuffed, with hair on it */
export const checker = art(320, 320, 5, (g, w, h, r) => {
  const n = 4, s = w / n;
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    g.fillStyle = (i + j) % 2 ? '#23211f' : '#cfc7b4'; g.fillRect(i * s, j * s, s, s);
    g.fillStyle = `rgba(${r() < 0.5 ? '0,0,0' : '255,250,235'},${0.03 + r() * 0.07})`; g.fillRect(i * s, j * s, s, s);
  }
  g.fillStyle = 'rgba(0,0,0,0.4)'; for (let i = 0; i <= n; i++) { g.fillRect(i * s - 1, 0, 2, h); g.fillRect(0, i * s - 1, w, 2); }
  speckle(g, w, h, r, 2600, 2, ['rgba(70,55,35,0.25)', 'rgba(0,0,0,0.18)', 'rgba(255,255,255,0.1)']);
  g.strokeStyle = 'rgba(28,18,10,0.55)'; g.lineWidth = 1.2;
  for (let i = 0; i < 90; i++) { const x = r() * w, y = r() * h; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + r() * 12 - 6, y + r() * 12 - 6, x + r() * 18 - 9, y + r() * 18 - 9); g.stroke(); }
  for (let i = 0; i < 3; i++) blot(g, r() * w, r() * h, 30 + r() * 40, 'rgba(60,44,24,0.28)');
});
/** dark vertical boards */
export const boards = art(256, 256, 7, (g, w, h, r) => {
  for (let i = 0; i < 8; i++) {
    g.fillStyle = ['#5a4029', '#634730', '#513824', '#6a4c32'][Math.floor(r() * 4)]; g.fillRect(i * 32, 0, 32, h);
    g.fillStyle = 'rgba(0,0,0,0.45)'; g.fillRect(i * 32, 0, 2, h);
    g.strokeStyle = 'rgba(30,16,6,0.35)';
    for (let j = 0; j < 9; j++) { const x = i * 32 + 4 + r() * 24; g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + r() * 8 - 4, h * 0.3, x + r() * 8 - 4, h * 0.6, x, h); g.stroke(); }
  }
});
/** old striped paper, peeling in places */
export const paper = art(256, 256, 9, (g, w, h, r) => {
  g.fillStyle = '#b7a57e'; g.fillRect(0, 0, w, h);
  for (let x = 0; x < w; x += 32) { g.fillStyle = 'rgba(96,112,82,0.34)'; g.fillRect(x, 0, 12, h); g.fillStyle = 'rgba(110,70,40,0.28)'; g.fillRect(x + 20, 0, 2, h); }
  speckle(g, w, h, r, 900, 2, ['rgba(60,40,20,0.2)', 'rgba(255,240,200,0.18)']);
  for (let i = 0; i < 5; i++) blot(g, r() * w, r() * h, 20 + r() * 40, 'rgba(90,60,30,0.25)');
});
/** pale plaster painted a tired green-blue, patched */
export const plaster = art(256, 256, 11, (g, w, h, r) => {
  g.fillStyle = '#a9bab2'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 40; i++) blot(g, r() * w, r() * h, 10 + r() * 50, r() < 0.5 ? 'rgba(255,255,255,0.1)' : 'rgba(40,60,55,0.1)');
  speckle(g, w, h, r, 700, 1.6, ['rgba(0,0,0,0.14)', 'rgba(255,255,255,0.14)']);
});
/**
 * what a mirror shows: the room behind whoever looks, in one-point perspective (BUGS26: a flat picture of a wall read as a glass
 * door): ceiling with its tube lights, both side walls running away, the far wall small with its things, the floor's lines, and a
 * rail of clothes on one side. Painted small and drawn large so nothing in it is sharp; a silver tint and two sheens go over it.
 * `things` are [x0, y0, x1, y1, colour] on the far wall as parts of a full pane (floor line at 0.73).
 */
export function reflection(wall: string, low: string, floor: string, things: ReadonlyArray<[number, number, number, number, string]>): Panel {
  return art(192, 384, 13, (g, w, h) => {
    const soft = document.createElement('canvas'); soft.width = 64; soft.height = 128;
    const s = soft.getContext('2d') ?? g, sw = s === g ? w : 64, sh = s === g ? h : 128;
    const poly = (c: string, pts: Array<[number, number]>): void => { s.fillStyle = c; s.beginPath(); pts.forEach(([x, y], i) => (i ? s.lineTo(x * sw, y * sh) : s.moveTo(x * sw, y * sh))); s.closePath(); s.fill(); };
    const box = (x0: number, y0: number, x1: number, y1: number, c: string): void => poly(c, [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]);
    // the far wall is most of the pane, so the room is wide and short and not a corridor: x 0.14 to 0.86, y 0.17 to 0.68
    const L = 0.14, R = 0.86, T = 0.17, B = 0.68;
    box(0, 0, 1, 1, wall);
    poly('#e6e2d6', [[0, 0], [1, 0], [R, T], [L, T]]); // ceiling
    poly(floor, [[0, 1], [1, 1], [R, B], [L, B]]);
    for (const x of [-0.5, 0, 0.5, 1, 1.5]) poly('rgba(0,0,0,0.3)', [[x, 1], [x + 0.025, 1], [0.505, B], [0.5, B]]); // boards to the vanishing point
    for (const y of [0.69, 0.77, 0.89]) box(L - (y - B) * 0.6, y, R + (y - B) * 0.6, y + 0.006, 'rgba(0,0,0,0.25)');
    for (const x of [0.32, 0.64]) poly('#ffffff', [[x - 0.12 + (x - 0.32) * 0.5, 0.02], [x - 0.02 + (x - 0.32) * 0.5, 0.02], [x + 0.04, T - 0.04], [x, T - 0.04]]);
    poly('rgba(0,0,0,0.22)', [[0, 0], [L, T], [L, B], [0, 1]]); // side walls
    poly('rgba(0,0,0,0.1)', [[1, 0], [R, T], [R, B], [1, 1]]);
    poly(low, [[0, 0.72], [L, 0.55], [L, B], [0, 1]]); poly(low, [[1, 0.72], [R, 0.55], [R, B], [1, 1]]);
    box(L, 0.55, R, B, low);
    for (const [x0, y0, x1, y1, c] of things) {
      const X = (x: number): number => L + x * (R - L), Y = (y: number): number => T + (Math.min(y, 0.73) / 0.73) * (B - T);
      box(X(x0), Y(y0), X(x1), Y(y1), c);
    }
    // a rail of clothes running away on the left, hung from their shoulders
    const hang = things.map((t) => t[4]);
    poly('#2a2c30', [[0, 0.385], [L, 0.425], [L, 0.433], [0, 0.4]]);
    for (let i = 0; i < 6; i++) {
      const u = i / 6, x = u * L, wide = 0.05 - u * 0.022, top = 0.4 + u * 0.032, bot = 0.76 - u * 0.16;
      poly(hang[i % Math.max(1, hang.length)] ?? low, [[x, top + 0.02], [x + wide / 2, top], [x + wide, top + 0.02], [x + wide, bot], [x, bot + 0.01]]);
    }
    if (s !== g) { g.imageSmoothingEnabled = true; g.drawImage(soft, 0, 0, w, h); }
    g.fillStyle = 'rgba(170,200,210,0.16)'; g.fillRect(0, 0, w, h); // the silvering
    for (const [x, wide, a] of [[0.5, 0.16, 0.22], [0.74, 0.05, 0.3]]) { g.fillStyle = `rgba(255,255,255,${a})`; g.beginPath(); g.moveTo(w * x, 0); g.lineTo(w * (x + wide), 0); g.lineTo(w * (x + wide - 0.45), h * 0.55); g.lineTo(w * (x - 0.45), h * 0.55); g.closePath(); g.fill(); }
    g.strokeStyle = 'rgba(245,252,255,0.8)'; g.lineWidth = 5; g.strokeRect(3, 3, w - 6, h - 6);
  });
}
/** a barbershop chart: four heads, four cuts */
export function haircuts(seed: number, title: string, bg: string): Panel {
  return art(128, 184, seed, (g, w, h, r) => {
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    g.fillStyle = '#1d1a17'; g.font = '20px "Anton", Impact, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(title, w / 2, 16, w - 8);
    for (let i = 0; i < 4; i++) {
      const x = 34 + (i % 2) * 60, y = 62 + Math.floor(i / 2) * 76, skin = ['#8d5a3a', '#6b4128', '#a9754e', '#553320'][Math.floor(r() * 4)];
      g.fillStyle = '#efe6d0'; g.fillRect(x - 27, y - 30, 54, 66);
      g.fillStyle = skin; g.fillRect(x - 7, y + 14, 14, 16); g.beginPath(); g.ellipse(x, y + 2, 16, 20, 0, 0, 7); g.fill();
      g.fillStyle = '#17120e'; g.beginPath(); g.ellipse(x, y - 9 - (i % 3) * 3, 17, 11 + (i % 3) * 4, 0, Math.PI, 0); g.fill();
      if (i % 2) g.fillRect(x - 12, y + 10, 24, 8);
      g.fillRect(x - 8, y - 1, 4, 3); g.fillRect(x + 4, y - 1, 4, 3);
    }
  });
}
/** a small framed painting from somebody's aunt */
export function picture(seed: number): Panel {
  return art(96, 96, seed, (g, w, h, r) => {
    g.fillStyle = '#b9934a'; g.fillRect(0, 0, w, h);
    g.fillStyle = ['#8fb0bd', '#d9b98a', '#7f8a70'][seed % 3]; g.fillRect(9, 9, w - 18, h - 18);
    g.fillStyle = ['#4f6b46', '#7a4a33', '#3d5a70'][seed % 3]; g.beginPath(); g.moveTo(9, 62); g.quadraticCurveTo(34, 34 + r() * 16, 56, 60); g.quadraticCurveTo(72, 46, 87, 58); g.lineTo(87, 87); g.lineTo(9, 87); g.closePath(); g.fill();
    g.fillStyle = '#f3e2b0'; g.beginPath(); g.arc(24 + r() * 50, 26, 8, 0, 7); g.fill();
  });
}
