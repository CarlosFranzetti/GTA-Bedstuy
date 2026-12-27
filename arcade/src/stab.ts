/** ARCADE: the cabinet of STAB, by Berk Doan. The game runs on his own site; the pictures are from the running game. */
import p0 from '../games/stab/play0.jpg'; import p1 from '../games/stab/play1.jpg'; import p2 from '../games/stab/play2.jpg'; import p3 from '../games/stab/play3.jpg'; import sideUrl from '../games/stab/side.jpg';
import { canvas, wear, type Ctx } from './art';

const HOT = '#ff7a2b', INK = '#f3efe6', FONT = 'italic 800 100px "Barlow Condensed"';
const load = (src: string): Promise<HTMLImageElement> => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
/** the slanted, tight lettering of the title screen */
function word(g: Ctx, text: string, x: number, y: number, px: number, color = INK, align: CanvasTextAlign = 'center', space = -0.045): void {
  g.save(); g.font = FONT.replace('100px', `${px}px`); (g as unknown as { letterSpacing: string }).letterSpacing = `${space * px}px`; g.textAlign = align; g.textBaseline = 'middle'; g.fillStyle = color; g.fillText(text, x, y); g.restore();
}
function tag(g: Ctx, text: string, x: number, y: number, px: number): void { g.save(); g.font = FONT.replace('100px', `${px}px`); const w = g.measureText(text).width + px * 1.1; g.translate(x, y); g.transform(1, 0, -0.18, 1, 0, 0); g.fillStyle = HOT; g.fillRect(-w / 2, -px * 0.72, w, px * 1.44); g.restore(); word(g, text, x, y + px * 0.04, px, '#140800', 'center', 0.02); }

export async function stab(): Promise<{ tube: HTMLCanvasElement; tick(t: number): void; side: HTMLCanvasElement; marquee: HTMLCanvasElement; bezel: HTMLCanvasElement; panel: HTMLCanvasElement; url: string }> {
  const [frames, side] = await Promise.all([Promise.all([p0, p1, p2, p3].map(load)), load(sideUrl)]);
  const tube = canvas(768, 432, () => {}), g = tube.getContext('2d')!;
  return {
    tube, url: p1,
    /** the attract screen: four moments of a run, drifting toward you, the name over them */
    tick(t): void {
      const each = 3.2, i = Math.floor(t / each) % 4, k = (t % each) / each;
      const draw = (n: number, q: number): void => { const z = 1.02 + q * 0.12, w = 768 * z, h = 432 * z; g.drawImage(frames[n], (768 - w) / 2, (432 - h) * 0.45, w, h); };
      draw(i, k); if (k > 0.86) { g.globalAlpha = (k - 0.86) / 0.14; draw((i + 1) % 4, 0); g.globalAlpha = 1; }
      word(g, 'STAB', 52, 84, 150, INK, 'left'); g.fillStyle = 'rgba(255,255,255,.2)'; g.fillRect(16, 12, 736, 3); g.fillStyle = HOT; g.fillRect(16, 12, 736 * ((t / 13) % 1), 3);
      if (t % 1.2 < 0.8) tag(g, 'INSERT COIN', 384, 392, 32);
    },
    side: canvas(768, 1624, (c, w, h) => {
      c.drawImage(side, 0, 0, w, h); const f = c.createLinearGradient(0, 0, 0, h * 0.4); f.addColorStop(0, 'rgba(4,6,8,.85)'); f.addColorStop(1, 'rgba(4,6,8,0)'); c.fillStyle = f; c.fillRect(0, 0, w, h * 0.4);
      word(c, 'STAB', w * 0.49, h * 0.06, 230); tag(c, 'DUB CHORDS 106', w / 2, h * 0.128, 40);
      c.fillStyle = HOT; for (let i = 0; i < 6; i++) { c.save(); c.translate(w * (0.17 + i * 0.13), h * 0.945); c.transform(1, 0, -0.5, 1, 0, 0); c.fillRect(0, 0, 52, 40); c.restore(); }
      wear(c, w, h, 0.8);
    }),
    marquee: canvas(2048, 400, (c, w, h) => {
      c.drawImage(frames[0], 0, 60, 960, 188, 0, 0, w, h); c.fillStyle = 'rgba(4,8,14,.42)'; c.fillRect(0, 0, w, h);
      word(c, 'STAB', w / 2, h * 0.53, 400); word(c, 'FLY THE DUB', w * 0.16, h * 0.52, 104, HOT, 'center', 0); word(c, 'DUB CHORDS 106', w * 0.835, h * 0.52, 104, HOT, 'center', -0.01);
    }),
    bezel: canvas(2048, 1050, (c, w, h) => {
      c.fillStyle = '#070b0f'; c.fillRect(0, 0, w, h); c.strokeStyle = '#39c6c0'; c.lineWidth = 6; for (let i = 0; i < 5; i++) { c.globalAlpha = 0.8 - i * 0.15; c.beginPath(); c.moveTo(0, h * 0.1 + i * 34); c.lineTo(w * 0.07, h * 0.3 + i * 34); c.lineTo(w * 0.07, h); c.moveTo(w, h * 0.1 + i * 34); c.lineTo(w * 0.93, h * 0.3 + i * 34); c.lineTo(w * 0.93, h); c.stroke(); } c.globalAlpha = 1;
      word(c, 'FLY THROUGH THE ARCHES TO PLAY THE CHORDS          RIDE THE RAILS TO HOLD ONE', w / 2, h * 0.985, 30, INK, 'center', 0.06);
    }),
    panel: canvas(2048, 440, (c, w, h) => {
      c.fillStyle = '#0b1014'; c.fillRect(0, 0, w, h); for (let i = 0; i < 9; i++) { c.save(); c.translate(w * (i / 8), 0); c.transform(1, 0, -0.5, 1, 0, 0); c.globalAlpha = 0.25 + (i % 3) * 0.3; c.fillStyle = i % 3 === 2 ? '#39c6c0' : HOT; c.fillRect(0, 0, i % 3 ? 26 : 110, h); c.restore(); }
      word(c, 'LANE', w * 0.12, h * 0.9, 56, INK, 'center', 0.05); word(c, 'DELAY   REVERB   FLY', w * 0.36, h * 0.9, 56, INK, 'center', 0.05); word(c, 'LANE', w * 0.62, h * 0.9, 56, INK, 'center', 0.05); word(c, 'DELAY   REVERB   FLY', w * 0.86, h * 0.9, 56, INK, 'center', 0.05); wear(c, w, h, 1.4);
    }),
  };
}
