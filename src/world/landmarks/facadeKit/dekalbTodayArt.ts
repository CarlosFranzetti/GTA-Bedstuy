/**
 * DEKALB3 (31 Dec): the painted cells and the small geometry of the new DeKalb fronts (dekalbToday.ts). The cells live on the
 * DEKALB2 canvas below its own (no new material, no new draw); the shutter, its tags, the steps and the balconies are plain
 * geometry, so nothing of theirs glows at night. All wording and marks are our own.
 */
import type { Ctx, Fitting } from './front';

type Rect = [number, number, number, number];
/** where DEKALB2's canvas ends and ours begins, and the height of the whole */
export const TODAY_Y = 1152, TODAY_AH = TODAY_Y + 896;
export const TODAY_CELLS: ReadonlyArray<readonly [string, Rect]> = [
  ['petiski', [0, TODAY_Y, 1024, 192]],
  ['mbanner', [0, TODAY_Y + 192, 96, 704]],
  ['mboard', [104, TODAY_Y + 192, 920, 120]],
  ['hearty', [104, TODAY_Y + 320, 512, 80]],
  ['psidedoor', [104, TODAY_Y + 408, 432, 300]],
  ['plamp', [544, TODAY_Y + 408, 32, 48]],
];

/** Petiski's side door: its middle, in metres from the west end of the shopfront (the front drawn and the door you use) */
export const PETISKI_DOOR_A = 5.05;

/**
 * THE PETISKI LOGO, the one place it is drawn: a square canvas, salmon pink line art on nothing. The owner chose an ACORN
 * (31 Dec): a domed cap with a flat lower edge overhanging the nut, a short stem leaning right, and the nut as one open line
 * whose right side stops short of the cap. One even line weight. Drawn here from those words.
 */
export function petiskiLogo(size = 192): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = size; c.height = size;
  const g = c.getContext('2d')!;
  g.scale(size, size);
  g.strokeStyle = '#f2998a'; g.lineWidth = 0.062; g.lineCap = 'round'; g.lineJoin = 'round';
  g.beginPath(); g.moveTo(0.07, 0.46); g.bezierCurveTo(0.08, 0.09, 0.92, 0.09, 0.93, 0.46); g.closePath(); g.stroke(); // the cap, its flat edge
  g.beginPath(); g.moveTo(0.5, 0.18); g.quadraticCurveTo(0.51, 0.07, 0.65, 0.04); g.stroke(); // the stem, leaning right
  g.beginPath(); g.moveTo(0.2, 0.47); g.bezierCurveTo(0.19, 0.72, 0.38, 0.87, 0.5, 0.96); g.bezierCurveTo(0.65, 0.87, 0.79, 0.76, 0.81, 0.6); g.stroke(); // the nut, open
  return c;
}

const ANTON = '"Anton", Impact, "Arial Narrow", sans-serif';
function fit(g: CanvasRenderingContext2D, text: string, maxW: number, maxPx: number): void {
  let px = maxPx; g.font = `400 ${px}px ${ANTON}`;
  while (px > 8 && g.measureText(text).width > maxW) g.font = `400 ${--px}px ${ANTON}`;
}

export function paintToday(g: CanvasRenderingContext2D): void {
  const cell = new Map(TODAY_CELLS);
  g.textAlign = 'center'; g.textBaseline = 'middle';
  { // Petiski Brasiski's black fascia: the outline logo at its left, the name in white capitals
    const [x, y, w, h] = cell.get('petiski')!;
    g.fillStyle = '#101012'; g.fillRect(x, y, w, h);
    g.drawImage(petiskiLogo(h - 12), x + 14, y + 6);
    g.fillStyle = '#f6f4ee'; fit(g, 'PETISKI BRASISKI', w - h - 40, 124); g.fillText('PETISKI BRASISKI', x + h + (w - h) / 2, y + h / 2 + 6);
  }
  { // the tall narrow banner up the market's front, read bottom to top
    const [x, y, w, h] = cell.get('mbanner')!;
    g.fillStyle = '#1f4a2c'; g.fillRect(x, y, w, h);
    g.save(); g.translate(x + w / 2, y + h / 2); g.rotate(-Math.PI / 2);
    g.fillStyle = '#f2f0e6'; fit(g, 'DEKALE  *  KALE YEAH', h - 60, 58); g.fillText('DEKALE  *  KALE YEAH', 0, 3);
    g.restore();
  }
  { // the white letters of the black shopfront band
    const [x, y, w, h] = cell.get('mboard')!;
    g.fillStyle = '#0f1012'; g.fillRect(x, y, w, h);
    g.fillStyle = '#f4f2ea'; fit(g, 'FRUIT   VEG   KOMBUCHA   REGRET', w - 40, 58); g.fillText('FRUIT   VEG   KOMBUCHA   REGRET', x + w / 2, y + h / 2 + 3);
  }
  { // the side door's hand-painted board, and the warm glass of its lamp (both on the night-lit canvas)
    const [x, y, w, h] = cell.get('psidedoor')!;
    g.fillStyle = '#f1e8cf'; g.fillRect(x, y, w, h); g.strokeStyle = '#14703c'; g.lineWidth = 10; g.strokeRect(x + 12, y + 12, w - 24, h - 24);
    const brush = '"Sign Brush", "Brush Script MT", cursive';
    ([['PETISKI:', '#14703c', 74, 66], ['use side door.', '#1d1b1a', 66, 150], ['Yes, this one.', '#a8321f', 62, 232]] as const).forEach(([text, colour, max, dy]) => {
      let px: number = max; g.font = `400 ${px}px ${brush}`;
      while (px > 8 && g.measureText(text).width > w - 52) g.font = `400 ${--px}px ${brush}`;
      g.fillStyle = colour; g.fillText(text, x + w / 2, y + dy);
    });
    const [lx, ly, lw, lh] = cell.get('plamp')!;
    g.fillStyle = '#ffd98c'; g.fillRect(lx, ly, lw, lh);
  }
  { // the grey house's small awning
    const [x, y, w, h] = cell.get('hearty')!;
    g.fillStyle = '#ecebe4'; g.fillRect(x, y, w, h);
    g.fillStyle = '#2b2c2f'; fit(g, 'THE BARELY HEARTY GRILL', w - 30, 50); g.fillText('THE BARELY HEARTY GRILL', x + w / 2, y + h / 2 + 3);
  }
}

/** a white tag of no words: round loops joined in one running hand, a stroke under it, another for every `n` */
function tag(c: Ctx, a: number, y: number, w: number, h: number, n: number, off: number): void {
  const { f, detail } = c, loops = 2 + (n % 3), m = loops * (detail > 1 ? 14 : 8), r = w / (loops * 2.3);
  const at = (j: number): [number, number] => {
    const u = j / m, t = u * loops * 6.283;
    return [a - w / 2 + r + u * (w - 2 * r) - r * Math.sin(t), y + h * 0.56 - h * (0.3 + 0.14 * Math.sin(u * 7 + n)) * Math.cos(t) + h * 0.12 * (u - 0.5) * ((n % 2) * 2 - 1)];
  };
  for (let j = 0; j < m; j++) { const p = at(j), q = at(j + 1); f.bar(p[0], p[1], off, q[0], q[1], off, 0.03, 0xe9e8e2); }
  f.bar(a - w * 0.46, y + h * 0.02, off, a + w * 0.34, y + h * 0.1, off, 0.022, 0xe9e8e2);
  f.bar(a + w * 0.34, y + h * 0.1, off, a + w * 0.48, y + h * 0.34, off, 0.022, 0xe9e8e2);
}

/** the kinds of dekalbToday.ts, told apart by `colour2` (FitKind 'd3') */
export function todayFitting(c: Ctx, t: Fitting): void {
  const { f, detail } = c, k = f.k, a = t.a, y = t.y ?? 0, w = t.w ?? 1, h = t.h ?? 1, a0 = a - w / 2, a1 = a + w / 2;
  if (k.far) return;
  switch (t.colour2) {
    case 'shutter': { // a black roll-down shutter, always down: the box above, its guides, slats and white tags
      f.sbox(a0 - 0.1, a1 + 0.1, y + h, y + h + 0.2, 0, 0.16, 0x1a1b1e, 'ltrbf');
      f.st(a0, a1, y, y + h, 0.03, 0x222327);
      for (const p of [a0, a1]) f.sbox(p - 0.05, p + 0.05, y, y + h, 0, 0.07, 0x34363a, 'lrf');
      if (detail > 0) for (let q = y + 0.12; q < y + h - 0.02; q += detail > 1 ? 0.13 : 0.26) f.st(a0 + 0.04, a1 - 0.04, q, q + 0.022, 0.036, 0x3d3f44);
      tag(c, a - w * 0.2, y + h * 0.48, w * 0.5, h * 0.36, 3, 0.046);
      tag(c, a + w * 0.23, y + h * 0.3, w * 0.42, h * 0.3, 7, 0.05);
      tag(c, a - w * 0.14, y + h * 0.1, w * 0.36, h * 0.26, 11, 0.054);
      tag(c, a + w * 0.2, y + h * 0.7, w * 0.32, h * 0.22, 2, 0.058);
      return;
    }
    case 'steps': { // two stone steps to the sill and an iron handrail beside them
      f.sbox(a0, a1, 0, 0.17, 0, 0.66, 0x8d8a83, 'ltrf'); f.sbox(a0, a1, 0.17, 0.34, 0, 0.34, 0x9a978f, 'ltrf');
      for (const p of [a0 + 0.04, a1 - 0.04]) {
        f.bar(p, 0.17, 0.62, p, 1.02, 0.62, 0.045, 0x16171a); f.bar(p, 0.34, 0.1, p, 1.22, 0.1, 0.045, 0x16171a); f.bar(p, 1.02, 0.66, p, 1.24, 0.06, 0.05, 0x16171a);
      }
      const s0 = f.p(a0, 0, 0), s1 = f.p(a1, 0, 0.66);
      k.solidRect(Math.min(s0[0], s1[0]), Math.min(s0[2], s1[2]), Math.max(s0[0], s1[0]), Math.max(s0[2], s1[2]));
      return;
    }
    case 'lintel': { // a carved stone lintel: a shelf on two little brackets, a raised middle stone
      f.sbox(a0, a1, y, y + 0.24, 0, 0.09, 0xcdbfa2, detail > 0 ? 'ltrbf' : 'f');
      if (detail === 0) return;
      f.sbox(a0 - 0.07, a1 + 0.07, y + 0.24, y + 0.32, 0, 0.16, 0xd8ccb0);
      f.sbox(a - 0.13, a + 0.13, y - 0.04, y + 0.37, 0, 0.17, 0xbfae8e);
      for (const p of [a0 + 0.08, a1 - 0.08]) f.sbox(p - 0.05, p + 0.05, y - 0.14, y, 0, 0.1, 0xbfae8e);
      return;
    }
    case 'balcony': { // a glass balcony on steel: a thin slab, posts, a top rail and pale glints for the glass
      const D = 0.95, steel = 0x2a2c30;
      f.sbox(a0, a1, y - 0.16, y, 0, D, steel, 'ltrbf');
      if (detail === 0) return;
      f.bar(a0, y + 1.06, D, a1, y + 1.06, D, 0.05, 0xc9d1d4);
      for (const p of [a0, a1]) f.bar(p, y + 1.06, 0, p, y + 1.06, D, 0.045, 0xc9d1d4);
      const n = detail > 1 ? Math.max(2, Math.round(w / 0.7)) : 2;
      for (let i = 0; i <= n; i++) f.bar(a0 + (w * i) / n, y, D, a0 + (w * i) / n, y + 1.06, D, 0.035, 0x8f999e);
      if (detail > 1) { for (let i = 0; i < n; i++) { const p = a0 + (w * i) / n; f.bar(p + 0.12, y + 0.2, D + 0.005, p + 0.42, y + 0.9, D + 0.005, 0.02, 0xa9bac4); } for (const p of [a0 + 0.3, a1 - 0.3]) f.bar(p, y - 0.75, 0.02, p, y - 0.16, D * 0.7, 0.06, steel); }
      return;
    }
    default: return;
  }
}
