/**
 * WAXSHOP: letters drawn by hand in code, for The Wax Museum's board and its marker-pen cards. Each glyph is a few strokes on a
 * grid 4 wide and 6 tall, drawn here; no font file and nothing traced. Capitals, digits and a little punctuation.
 */
const O = '10 30 41 45 36 16 05 01 10';
const C = '41 30 10 01 05 16 36 45';
const P = '06 00 30 41 42 33 03';
const S = '41 30 10 01 02 13 33 44 45 36 16 05';
const DOT = '2,5.7 2,6';
/** strokes separated by '|', points by spaces; a point is "xy" or "x,y" */
const G: Record<string, string> = {
  A: '06 02 20 42 46|04 44', B: '00 06 36 45 44 33 03|00 30 41 42 33', C, D: '00 06 26 44 42 20 00', E: '40 00 06 46|03 33',
  F: '40 00 06|03 33', G: `${C}|45 43 23`, H: '00 06|40 46|03 43', I: '20 26|10 30|16 36', J: '40 45 36 16 05', K: '00 06|40 03 46',
  L: '00 06 46', M: '06 00 23 40 46', N: '06 00 46 40', O, P, Q: `${O}|24 46`, R: `${P}|23 46`, S, T: '00 40|20 26', U: '00 05 16 36 45 40',
  V: '00 26 40', W: '00 16 22 36 40', X: '00 46|40 06', Y: '00 23 40|23 26', Z: '00 40 06 46',
  0: O, 1: '11 20 26|16 36', 2: '01 10 30 41 42 06 46', 3: '00 40 22 33 44 45 36 16 05', 4: '36 30 04 44', 5: '40 00 03 33 44 45 36 06',
  6: '30 10 02 05 16 36 45 44 33 03', 7: '00 40 16', 8: '13 02 01 10 30 41 42 33 13 04 05 16 36 45 44 33', 9: '43 13 02 01 10 30 41 44 36 16',
  '.': DOT, '!': `20 24|${DOT}`, '?': `01 10 30 41 42 23 24|${DOT}`, "'": '20 2,1.5', ',': '2,5.5 1.3,6.8', '-': '13 33', '/': '06 40',
  $: `${S}|2,-0.6 2,6.6`, '&': '46 11 10 20 31 04 05 16 26 44', '+': '2,1.4 2,5|0.2,3.2 3.8,3.2', ':': '2,2 2,2.3|2,5 2,5.3',
};
const NARROW = new Set(["I", '.', '!', "'", ',', ':', ' ']);
const advance = (ch: string): number => (ch === ' ' ? 3 : NARROW.has(ch) ? 3.6 : 5.6);
const point = (s: string): [number, number] => (s.includes(',') ? (s.split(',').map(Number) as [number, number]) : [Number(s[0]), Number(s[1])]);

export interface Hand {
  /** stroke width as a part of the letter height */
  weight?: number;
  /** how far a point may wander, as a part of the letter height: 0 for sign paint, about 0.04 for a marker pen */
  jitter?: number;
  seed?: number;
  color?: string;
  maxW?: number;
}

/** does every character of `text` have a drawing (a space always does) */
export function canLetter(text: string): boolean { return [...text.toUpperCase()].every((c) => c === ' ' || c in G); }

/** width in pixels of `text` at letter height `h` */
export function letterWidth(text: string, h: number): number {
  const t = [...text.toUpperCase()];
  return t.length ? ((t.reduce((a, c) => a + advance(c), 0) - 1.6) * h) / 6 : 0;
}

/** draw `text` centred on (cx, cy) with capitals `h` high, squeezed to `maxW` */
export function handLetter(g: CanvasRenderingContext2D, text: string, cx: number, cy: number, h: number, o: Hand = {}): void {
  const t = [...text.toUpperCase()], full = letterWidth(text, h), squeeze = o.maxW && full > o.maxW ? o.maxW / full : 1;
  let s = (o.seed ?? 7) * 977 + 13;
  const rnd = (): number => { s = (s * 16807) % 2147483647; return s / 2147483647 - 0.5; };
  const j = (o.jitter ?? 0) * h * 2, u = (h / 6) * squeeze, v = h / 6;
  g.save();
  g.strokeStyle = o.color ?? '#111111'; g.lineWidth = Math.max(1, h * (o.weight ?? 0.13)); g.lineCap = 'round'; g.lineJoin = 'round';
  let x = cx - (full * squeeze) / 2;
  for (const ch of t) {
    const narrow = NARROW.has(ch);
    for (const stroke of (G[ch] ?? '').split('|').filter(Boolean)) {
      g.beginPath();
      stroke.split(' ').forEach((p, i) => {
        const [px, py] = point(p);
        const X = x + (narrow ? px - 1 : px) * u + rnd() * j, Y = cy - h / 2 + py * v + rnd() * j;
        if (i) g.lineTo(X, Y); else g.moveTo(X, Y);
      });
      g.stroke();
    }
    x += advance(ch) * u;
  }
  g.restore();
}

/** sign-painter's letters: a dropped shadow, a fat face and a thin bright line down the middle of each stroke */
export function signLetter(g: CanvasRenderingContext2D, text: string, cx: number, cy: number, h: number, face: string, line: string, shadow: string, maxW?: number): void {
  handLetter(g, text, cx + h * 0.09, cy + h * 0.09, h, { color: shadow, weight: 0.2, maxW });
  handLetter(g, text, cx, cy, h, { color: face, weight: 0.2, maxW });
  handLetter(g, text, cx, cy, h, { color: line, weight: 0.045, maxW });
}
