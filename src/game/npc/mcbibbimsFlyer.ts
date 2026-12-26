/**
 * MCBIBBIMS: the Afterloft flyer and the painted sign over the door, both drawn here in code (a canvas, the game's own Anton and Barlow Condensed).
 * No address, no names of players, no logo of anybody's. Only ever loaded with `mcbibbims.ts`.
 */
type Ctx = CanvasRenderingContext2D;
const INK = '#171226', PAPER = '#f2e8d0', SUN = '#f0913a', ROSE = '#c9486a';

/** brush-like lettering: a shadow pass off to one side, then the colour, centred on x, squeezed to `max` */
function word(c: Ctx, text: string, x: number, y: number, px: number, color: string, max: number, shadow = INK, font = 'Anton, Impact, sans-serif'): void {
  c.font = `${px}px ${font}`; c.textAlign = 'center'; c.textBaseline = 'alphabetic';
  c.fillStyle = shadow; c.fillText(text, x + px * 0.045, y + px * 0.055, max);
  c.fillStyle = color; c.fillText(text, x, y, max);
}

/** The flyer: the end of a night over the rooftops. `w` by `h`, about 5 to 7. */
export function paintFlyer(c: Ctx, w: number, h: number): void {
  c.fillStyle = PAPER; c.fillRect(0, 0, w, h);
  const m = w * 0.045, iw = w - 2 * m, horizon = h * 0.7;
  const sky = c.createLinearGradient(0, m, 0, horizon);
  sky.addColorStop(0, INK); sky.addColorStop(0.45, '#3b2a5e'); sky.addColorStop(0.75, ROSE); sky.addColorStop(1, '#f6b45a');
  c.fillStyle = sky; c.fillRect(m, m, iw, horizon - m);
  c.fillStyle = PAPER; for (let i = 0; i < 46; i++) { const x = m + ((i * 97) % 101) / 101 * iw, y = m + ((i * 53) % 71) / 71 * h * 0.24; c.fillRect(x, y, i % 9 ? 1.5 : 3, i % 9 ? 1.5 : 3); }
  // the sun, half up, cut by three bars of cloud
  c.fillStyle = '#ffd98a'; c.beginPath(); c.arc(w / 2, horizon - h * 0.015, w * 0.23, Math.PI, 0); c.fill();
  c.fillStyle = ROSE; for (let i = 0; i < 3; i++) c.fillRect(w / 2 - w * 0.27, horizon - h * (0.035 + i * 0.035), w * 0.54, h * 0.007 + (2 - i));
  // rooftops, a water tank, three lit windows
  c.fillStyle = INK;
  const roofs = [0.09, 0.05, 0.12, 0.04, 0.035, 0.03, 0.06, 0.11, 0.07];
  roofs.forEach((r, i) => c.fillRect(m + (i * iw) / roofs.length, horizon - h * r, iw / roofs.length + 1, h * r));
  const tx = m + iw * 0.8, ty = horizon - h * 0.2;
  c.fillRect(tx, ty, iw * 0.11, h * 0.065); c.beginPath(); c.moveTo(tx - 3, ty); c.lineTo(tx + iw * 0.055, ty - h * 0.028); c.lineTo(tx + iw * 0.11 + 3, ty); c.fill();
  c.fillRect(tx + 3, ty, 3, h * 0.13); c.fillRect(tx + iw * 0.11 - 6, ty, 3, h * 0.13);
  c.fillStyle = '#ffd98a'; for (const [x, y] of [[0.06, 0.05], [0.26, 0.08], [0.88, 0.055]]) c.fillRect(m + iw * x, horizon - h * y, w * 0.022, h * 0.022);
  word(c, 'AFTERLOFT', w / 2, h * 0.215, w * 0.215, PAPER, iw * 0.92);
  word(c, 'AN AFTER HOURS', w / 2, h * 0.285, w * 0.074, '#f6c27a', iw * 0.9, INK, '"Barlow Condensed", "Arial Narrow", sans-serif');
  c.fillStyle = INK; c.fillRect(m, horizon, iw, h - horizon - m);
  word(c, '4 AM TO 10 AM', w / 2, h * 0.815, w * 0.155, SUN, iw * 0.9, '#000000');
  word(c, 'DOORS AT FOUR. COME AWAKE.', w / 2, h * 0.895, w * 0.072, PAPER, iw * 0.88, '#000000', '"Barlow Condensed", "Arial Narrow", sans-serif');
}

/** The painted board over the door, 1.5 m by 0.6 m at 128 px a metre; alight from four to ten. */
export const SIGN_W = 192, SIGN_H = 77;
export function paintSign(c: Ctx, lit: boolean): void {
  c.fillStyle = lit ? '#2a1838' : INK; c.fillRect(0, 0, SIGN_W, SIGN_H);
  c.strokeStyle = lit ? SUN : '#8a6a3c'; c.lineWidth = 4; c.strokeRect(4, 4, SIGN_W - 8, SIGN_H - 8);
  word(c, 'AFTERLOFT', SIGN_W / 2, 45, 40, lit ? '#ffdca0' : '#b9aa8c', SIGN_W - 24, '#000000');
  word(c, '4 AM TO 10 AM', SIGN_W / 2, 65, 17, lit ? '#ff9ab0' : '#8d7f70', SIGN_W - 30, '#000000', '"Barlow Condensed", "Arial Narrow", sans-serif');
}

/** Put the flyer on the screen for a few seconds (nothing without a page). Returns a remover. */
export function showFlyer(seconds = 6): () => void {
  if (typeof document === 'undefined') return () => undefined;
  document.querySelector('.mcbibbims-flyer')?.remove();
  const box = document.createElement('div');
  box.className = 'mcbibbims-flyer';
  box.style.cssText = 'position:fixed;right:4vw;top:50%;transform:translateY(-50%) rotate(3deg);height:min(62vh,520px);aspect-ratio:5/7;z-index:40;pointer-events:none;box-shadow:0 10px 36px rgba(0,0,0,.55);transition:opacity .6s';
  const cv = document.createElement('canvas');
  cv.width = 500; cv.height = 700; cv.style.cssText = 'width:100%;height:100%;display:block';
  box.appendChild(cv); document.body.appendChild(box);
  const paint = (): void => { const c = cv.getContext('2d'); if (c) paintFlyer(c, cv.width, cv.height); };
  paint(); void document.fonts?.ready.then(paint);
  const fade = setTimeout(() => { box.style.opacity = '0'; }, seconds * 1000), gone = setTimeout(() => box.remove(), seconds * 1000 + 700);
  return () => { clearTimeout(fade); clearTimeout(gone); box.remove(); };
}
