/** ARCADE2: the pictures of the four later machines: TADPOLE DASH's deck and screen, GET TERRY, and the two laserdisc players. Painted
 *  here; nothing taken from any game or film. */
import { canvas, frog, letters, wear, range, type Ctx } from './art';

const fill = (g: Ctx, w: number, h: number, top: string, bottom: string): void => { const f = g.createLinearGradient(0, 0, 0, h); f.addColorStop(0, top); f.addColorStop(1, bottom); g.fillStyle = f; g.fillRect(0, 0, w, h); };
const say = (g: Ctx, text: string, x: number, y: number, px: number, color: string, max?: number): void => { g.font = `${px}px "Press Start 2P"`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = color; g.fillText(text, x, y, max); };

// ---------------------------------------------------------------- TADPOLE DASH (side and marquee are in art.ts)
export const tadpoleBezel = (): HTMLCanvasElement => canvas(1024, 1600, (g, w, h) => {
  fill(g, w, h, '#06231c', '#0d3a34');
  for (let i = 0; i < 18; i++) { g.fillStyle = i % 2 ? '#2f9a86' : '#4ab04a'; g.beginPath(); g.ellipse(i % 2 ? w * 0.04 : w * 0.96, h * (i / 18) + 40, 56, 26, 0, 0, 7); g.fill(); }
  say(g, 'GET THE TADPOLES HOME', w / 2, h * 0.975, 30, '#b8f04a'); wear(g, w, h, 1);
});
export const tadpolePanel = (): HTMLCanvasElement => canvas(1024, 440, (g, w, h) => {
  fill(g, w, h, '#1c7a5a', '#0a2430');
  say(g, 'A LOS FIESTA GAME', w / 2, h * 0.14, 24, '#fff'); say(g, 'HOP', w * 0.27, h * 0.92, 24, '#fff'); frog(g, w * 0.8, h * 0.55, 10); wear(g, w, h, 1.6);
});
export const tadpoleScreen = (): HTMLCanvasElement => canvas(360, 600, (g, w, h) => {
  fill(g, w, h, '#064e3b', '#164e63'); frog(g, w / 2, h * 0.24, 9);
  say(g, 'TADPOLE', w / 2, h * 0.45, 36, '#bef264'); say(g, 'INSERT COIN', w / 2, h * 0.68, 20, '#fde68a');
});

// ---------------------------------------------------------------- GET TERRY: heads in caps falling into a basket, and bombs
function head(g: Ctx, x: number, y: number, s: number): void {
  const px = (cx: number, cy: number, w: number, h: number, c: string): void => { g.fillStyle = c; g.fillRect(x + cx * s, y + cy * s, w * s, h * s); };
  px(1, 0, 8, 1, '#8b8f9a'); px(0, 1, 10, 2, '#8b8f9a'); px(0, 3, 11, 1, '#61656f'); px(1, 4, 8, 7, '#c08a68'); px(2, 5, 2, 1, '#241a16'); px(6, 5, 2, 1, '#241a16'); px(3, 8, 4, 1, '#3a2a22'); px(2, 11, 6, 1, '#c08a68');
}
function bomb(g: Ctx, x: number, y: number, r: number): void { g.fillStyle = '#454b5e'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.fillStyle = '#c9d2ea'; g.fillRect(x - r * 0.5, y - r * 0.4, r * 0.25, r * 0.25); g.fillStyle = '#ffe66d'; g.fillRect(x + r * 0.2, y - r * 1.4, r * 0.3, r * 0.45); }
function basket(g: Ctx, x: number, y: number, w: number): void { for (let j = 0; j < 4; j++) for (let i = 0; i < 9 - j; i++) { g.fillStyle = (i + j) % 2 ? '#a8641d' : '#f0a93f'; g.fillRect(x - w / 2 + (i + j / 2) * (w / 9), y + j * (w / 11), w / 9 + 1, w / 11 + 1); } }
function fallScene(g: Ctx, w: number, h: number, k: number): void {
  for (let i = 0; i < 40; i++) { g.fillStyle = '#3b4568'; g.fillRect(range(0, w), range(0, h), 4 * k, 4 * k); }
  head(g, w * 0.16, h * 0.28, 9 * k); head(g, w * 0.62, h * 0.4, 7 * k); bomb(g, w * 0.78, h * 0.26, 34 * k); head(g, w * 0.34, h * 0.55, 11 * k); basket(g, w * 0.5, h * 0.76, w * 0.52);
}
export const terrySide = (): HTMLCanvasElement => canvas(768, 1624, (g, w, h) => {
  fill(g, w, h, '#141a30', '#2a1030'); fallScene(g, w, h, 1.3);
  letters(g, 'GET', w / 2, h * 0.07, 180, 'Bungee', [[0, '#fff0a0'], [1, '#ff4b57']], '#14061f', '#8a0a12', w * 0.6);
  letters(g, 'TERRY', w / 2, h * 0.15, 180, 'Bungee', [[0, '#fff0a0'], [1, '#ff4b57']], '#14061f', '#8a0a12', w * 0.86);
  wear(g, w, h, 1.4);
});
export const terryMarquee = (): HTMLCanvasElement => canvas(1024, 416, (g, w, h) => {
  fill(g, w, h, '#2a1030', '#141a30'); head(g, w * 0.04, h * 0.28, 12); bomb(g, w * 0.92, h * 0.55, 44);
  letters(g, 'GET TERRY', w / 2, h / 2, 170, 'Bungee', [[0, '#fff0a0'], [1, '#ff4b57']], '#14061f', '#8a0a12', w * 0.7);
});
export const terryBezel = (): HTMLCanvasElement => canvas(1024, 1600, (g, w, h) => {
  fill(g, w, h, '#0b0c14', '#2a1030'); for (let i = 0; i < 9; i++) head(g, i % 2 ? 8 : w - 82, h * (i / 9) + 40, 7);
  say(g, 'CATCH THE TERRYS NOT THE BOMBS', w / 2, h * 0.975, 26, '#ffd93d', w - 40); wear(g, w, h, 1);
});
export const terryPanel = (): HTMLCanvasElement => canvas(1024, 440, (g, w, h) => {
  fill(g, w, h, '#43356b', '#14061f'); say(g, 'A LOS FIESTA GAME', w / 2, h * 0.14, 24, '#fff'); say(g, 'SLIDE', w * 0.27, h * 0.92, 24, '#fff'); basket(g, w * 0.78, h * 0.4, 220); wear(g, w, h, 1.6);
});
export const terryScreen = (): HTMLCanvasElement => canvas(360, 600, (g, w, h) => {
  fill(g, w, h, '#141a30', '#0b0c14'); head(g, w * 0.34, h * 0.3, 11); basket(g, w / 2, h * 0.58, 190);
  say(g, 'TERRY', w / 2, h * 0.11, 40, '#5ee65e'); say(g, 'CATCH', w / 2, h * 0.2, 40, '#ffd93d'); say(g, 'INSERT COIN', w / 2, h * 0.82, 20, '#f4f6ff');
});

// ---------------------------------------------------------------- the laserdisc players
function disc(g: Ctx, x: number, y: number, r: number): void {
  const c = g.createConicGradient(0.6, x, y); ['#cfd6e0', '#ff9ad0', '#cfd6e0', '#7df0ff', '#e8f0c0', '#cfd6e0', '#b89aff', '#cfd6e0'].forEach((k, i, a) => c.addColorStop(i / (a.length - 1), k));
  g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.fillStyle = '#2a1a3a'; g.beginPath(); g.arc(x, y, r * 0.3, 0, 7); g.fill(); g.fillStyle = '#0b0710'; g.beginPath(); g.arc(x, y, r * 0.09, 0, 7); g.fill();
}
export type DiscNo = 'ONE' | 'TWO' | 'THREE' | 'FOUR';
const DISC_COLOURS: Record<DiscNo, [string, string]> = { ONE: ['#101a4a', '#38c0c8'], TWO: ['#3a0c1c', '#e8a72c'], THREE: ['#0c2e16', '#6ad05a'], FOUR: ['#24103e', '#b07cff'] };
export function laserArt(no: DiscNo): { side: HTMLCanvasElement; marquee: HTMLCanvasElement; bezel: HTMLCanvasElement; panel: HTMLCanvasElement; screen: HTMLCanvasElement } {
  const [deep, hot] = DISC_COLOURS[no];
  const face: Array<[number, string]> = [[0, '#ffffff'], [1, hot]];
  return {
    side: canvas(768, 1624, (g, w, h) => {
      fill(g, w, h, deep, '#07050c'); disc(g, w * 0.5, h * 0.42, w * 0.42);
      letters(g, 'LASERDISC', w / 2, h * 0.1, 140, 'Bungee', face, '#07050c', deep, w * 0.88); letters(g, no, w / 2, h * 0.17, 150, 'Bungee', face, '#07050c', deep, w * 0.6);
      g.fillStyle = hot; for (let i = 0; i < 5; i++) g.fillRect(0, h * (0.7 + i * 0.035), w, 16 - i * 2); wear(g, w, h, 1.4);
    }),
    marquee: canvas(1024, 416, (g, w, h) => { fill(g, w, h, deep, '#07050c'); disc(g, w * 0.1, h / 2, 130); disc(g, w * 0.9, h / 2, 130); letters(g, 'LASERDISC', w / 2, h * 0.38, 130, 'Bungee', face, '#07050c', deep, w * 0.6); letters(g, no, w / 2, h * 0.73, 100, 'Bungee', face, '#07050c', deep, w * 0.4); }),
    bezel: canvas(1024, 800, (g, w, h) => { fill(g, w, h, '#07050c', deep); say(g, 'A FILM OF A GAME. NOTHING TO PRESS.', w / 2, h * 0.96, 24, hot, w - 40); wear(g, w, h, 1); }),
    panel: canvas(1024, 440, (g, w, h) => { fill(g, w, h, deep, '#07050c'); say(g, 'SIT BACK', w * 0.3, h * 0.5, 34, '#fff'); disc(g, w * 0.74, h * 0.5, 120); wear(g, w, h, 1.6); }),
    screen: canvas(480, 360, (g, w, h) => { fill(g, w, h, deep, '#07050c'); disc(g, w / 2, h * 0.42, 100); say(g, `LASERDISC ${no}`, w / 2, h * 0.79, 22, '#fff', w - 30); say(g, 'PRESS TO WATCH', w / 2, h * 0.9, 18, hot); }),
  };
}
