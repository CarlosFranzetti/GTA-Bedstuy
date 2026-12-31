/**
 * The hand of the people at Pretzel Pipe Shop, shared by their two buildings (the shop's sign in koscArt.ts and the plumbing supply's
 * banner in facadeKit/coyotto2Art.ts): red letters with a yellow edge, each a little off the line, and a pipe twisted into a pretzel.
 * Our own drawing.
 */
const mulberry = (a: number) => (): number => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

export function handLetters(g: CanvasRenderingContext2D, cx: number, y: number, word: string, px: number, maxW: number): void {
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  const step = Math.min(maxW / word.length, px * 0.62);
  for (const pass of [0, 1, 2]) for (let i = 0; i < word.length; i++) {
    const k = mulberry(i * 77 + word.length * 13);
    g.save(); g.translate(cx + (i - (word.length - 1) / 2) * step, y + (k() - 0.5) * px * 0.07); g.rotate((k() - 0.5) * 0.09);
    g.font = `700 ${px}px "Barlow Condensed", "Arial Narrow", Arial, sans-serif`; g.scale(1.12, 1);
    if (pass === 0) { g.strokeStyle = '#f2c62e'; g.lineWidth = px * 0.2; g.strokeText(word[i], 0, 0); }
    if (pass === 1) { g.strokeStyle = '#8c1f14'; g.lineWidth = px * 0.05; g.strokeText(word[i], 0, 0); }
    if (pass === 2) { g.fillStyle = '#d23a22'; g.fillText(word[i], 0, 0); }
    g.restore();
  }
}

/** a length of red pipe tied in a pretzel, a collar on each end; about 170 by 140 at `s` 1, centred on (cx, cy) */
export function pipePretzel(g: CanvasRenderingContext2D, cx: number, cy: number, s: number): void {
  g.save(); g.translate(cx, cy); g.scale(s, s); g.lineCap = 'butt'; g.lineJoin = 'round';
  const knot = (): void => {
    g.beginPath(); g.moveTo(-34, 66);
    g.bezierCurveTo(10, 30, 92, 2, 78, -42);
    g.bezierCurveTo(64, -80, 6, -66, 0, -18);
    g.bezierCurveTo(-6, -66, -64, -80, -78, -42);
    g.bezierCurveTo(-92, 2, -10, 30, 34, 66);
  };
  knot(); g.strokeStyle = '#f2c62e'; g.lineWidth = 34; g.stroke();
  knot(); g.strokeStyle = '#8c1f14'; g.lineWidth = 27; g.stroke();
  knot(); g.strokeStyle = '#d23a22'; g.lineWidth = 19; g.stroke();
  knot(); g.strokeStyle = 'rgba(255,214,190,0.8)'; g.lineWidth = 4; g.stroke();
  for (const [x, y, a] of [[-34, 66, -0.72], [34, 66, 0.72]] as const) {
    g.save(); g.translate(x, y); g.rotate(a);
    g.fillStyle = '#8c1f14'; g.fillRect(-12, -23, 24, 46); g.fillStyle = '#c9b98c'; g.fillRect(-7, -23, 14, 46);
    g.restore();
  }
  g.restore();
}
