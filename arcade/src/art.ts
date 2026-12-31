/** ARCADE: every picture in the room, painted at load: the cabinets' art from the games' own sprites, and the dirt. */
import * as THREE from 'three';
import { drawEnemy1, drawEnemy2, drawPlayer, drawBoss } from '../games/phonyix/sprites';

export type Ctx = CanvasRenderingContext2D;
type Sprite = { get(name: string, frame?: number): HTMLCanvasElement };
export const sprites = (): Sprite => (window as unknown as { Sprites: Sprite }).Sprites;

let seed = 7;
export const rnd = (): number => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
export const range = (a: number, b: number): number => a + rnd() * (b - a);

export function canvas(w: number, h: number, draw: (g: Ctx, w: number, h: number) => void): HTMLCanvasElement {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d')!, w, h);
  return c;
}
export function texture(c: HTMLCanvasElement, pixel = false): THREE.CanvasTexture {
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (pixel) t.magFilter = THREE.NearestFilter;
  return t;
}
const fade = (g: Ctx, w: number, h: number, stops: Array<[number, string]>): void => {
  const f = g.createLinearGradient(0, 0, 0, h); for (const [k, c] of stops) f.addColorStop(k, c); g.fillStyle = f; g.fillRect(0, 0, w, h);
};
/** a game sprite, blown up with hard pixels, centred */
function stamp(g: Ctx, name: string, x: number, y: number, scale: number, frame = 0, turn = 0): void {
  const s = sprites().get(name, frame); if (!s) return;
  g.save(); g.imageSmoothingEnabled = false; g.translate(x, y); g.rotate(turn);
  g.drawImage(s, -s.width * scale / 2, -s.height * scale / 2, s.width * scale, s.height * scale); g.restore();
}
/** raised letters: a stack of dark copies, a thick rim, the face, a shine across the top half */
export function letters(g: Ctx, text: string, x: number, y: number, px: number, font: string, face: Array<[number, string]>, rim: string, deep: string, max: number, depth = 0.09): void {
  g.save(); g.font = `${px}px ${font}`;
  const w = g.measureText(text).width; if (w > max) { px *= max / w; g.font = `${px}px ${font}`; }
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  g.fillStyle = deep; g.strokeStyle = deep; g.lineWidth = px * 0.16;
  for (let i = Math.round(px * depth); i > 0; i -= 2) { g.strokeText(text, x + i, y + i); g.fillText(text, x + i, y + i); }
  g.strokeStyle = rim; g.lineWidth = px * 0.13; g.strokeText(text, x, y);
  const f = g.createLinearGradient(0, y - px * 0.45, 0, y + px * 0.45); for (const [k, c] of face) f.addColorStop(k, c);
  g.fillStyle = f; g.fillText(text, x, y);
  g.restore();
}
/** what twenty years of elbows do to a cabinet */
export function wear(g: Ctx, w: number, h: number, hard = 1): void {
  g.save();
  for (let i = 0; i < 90 * hard; i++) {
    g.globalAlpha = range(0.05, 0.3); g.strokeStyle = rnd() < 0.7 ? '#0a0808' : '#c9bfae'; g.lineWidth = range(0.6, 2.2);
    const x = rnd() * w, y = rnd() * h, a = range(-0.5, 0.5) + (rnd() < 0.3 ? 1.5 : 0), l = range(10, 90);
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
  }
  for (let i = 0; i < 26 * hard; i++) { g.globalAlpha = range(0.5, 0.9); g.fillStyle = '#4a3a2a'; const edge = rnd() < 0.5; g.fillRect(edge ? (rnd() < 0.5 ? 0 : w - 8) : rnd() * w, edge ? rnd() * h : h - range(4, 22), range(4, 26), range(4, 20)); }
  g.globalAlpha = 1;
  const f = g.createLinearGradient(0, 0, 0, h); f.addColorStop(0, 'rgba(20,14,6,0.12)'); f.addColorStop(0.65, 'rgba(20,14,6,0.05)'); f.addColorStop(1, 'rgba(14,9,4,0.72)');
  g.fillStyle = f; g.fillRect(0, 0, w, h);
  g.restore();
}
const stars = (g: Ctx, w: number, h: number, n: number): void => { for (let i = 0; i < n; i++) { g.globalAlpha = range(0.3, 1); g.fillStyle = rnd() < 0.2 ? '#9fe8ff' : '#fff'; const s = range(1.5, 5); g.fillRect(rnd() * w, rnd() * h, s, s); } g.globalAlpha = 1; };

// ---------------------------------------------------------------- PHONYIX: a bird the size of a building, over a striped sun

const PH_FACE: Array<[number, string]> = [[0, '#fffbd0'], [0.45, '#ffd23c'], [0.5, '#ff7a1c'], [1, '#d8145a']];
function phSky(g: Ctx, w: number, h: number, sunY: number, r: number): void {
  fade(g, w, h, [[0, '#080520'], [0.45, '#2a0a52'], [0.75, '#7a1560'], [1, '#1a0620']]); stars(g, w, h * 0.8, 90);
  const f = g.createLinearGradient(0, sunY - r, 0, sunY + r); f.addColorStop(0, '#ffe45a'); f.addColorStop(0.5, '#ff7a2c'); f.addColorStop(1, '#e0186a');
  g.fillStyle = f; g.save(); g.beginPath();
  for (let i = 0; i < 9; i++) { const y0 = sunY - r + (i * 2 * r) / 9, gap = i > 3 ? (i - 3) * r * 0.022 : 0; g.rect(w / 2 - r, y0 + gap, 2 * r, (2 * r) / 9 - gap); }
  g.clip(); g.beginPath(); g.arc(w / 2, sunY, r, 0, 7); g.fill(); g.restore();
}
export const phonyixSide = (): HTMLCanvasElement => canvas(768, 1624, (g, w, h) => {
  phSky(g, w, h, h * 0.4, w * 0.46);
  g.save(); g.shadowColor = '#ff5cf0'; g.shadowBlur = 40; drawEnemy2(g, w / 2, h * 0.38, 58, 12, true); g.restore();
  for (const [x, y, s, v] of [[0.2, 0.62, 15, 1], [0.8, 0.6, 17, 1], [0.5, 0.67, 13, 0], [0.16, 0.16, 11, 0], [0.84, 0.13, 12, 1]] as const) drawEnemy2(g, w * x, h * y, s, 20 + x * 90, false, v);
  for (const x of [0.34, 0.5, 0.66]) { g.fillStyle = '#7dffea'; g.shadowColor = '#7dffea'; g.shadowBlur = 24; g.fillRect(w * x - 6, h * 0.7, 12, h * 0.09); g.shadowBlur = 0; }
  drawPlayer(g, w / 2, h * 0.86, 24, 3, false, false);
  g.save(); g.translate(w * 0.5, h * 0.055); letters(g, 'PHONYIX', 0, 0, 170, 'Bungee', PH_FACE, '#12052a', '#5a0c4a', w * 0.6); g.restore();
  wear(g, w, h);
});
export const phonyixMarquee = (): HTMLCanvasElement => canvas(1024, 416, (g, w, h) => {
  phSky(g, w, h, h * 1.02, h * 0.5); g.fillStyle = 'rgba(12,4,32,0.45)'; g.fillRect(0, h * 0.2, w, h * 0.6);
  drawEnemy2(g, w * 0.13, h * 0.5, 17, 12, true); drawEnemy2(g, w * 0.87, h * 0.5, 17, 40, true);
  letters(g, 'PHONYIX', w / 2, h * 0.5, 250, 'Bungee', PH_FACE, '#12052a', '#5a0c4a', w * 0.74);
});
export const phonyixBezel = (): HTMLCanvasElement => canvas(1024, 1100, (g, w, h) => {
  fade(g, w, h, [[0, '#0b0620'], [1, '#22093c']]); stars(g, w, h, 70);
  for (let i = 0; i < 5; i++) { drawEnemy2(g, w * 0.09, h * (0.14 + i * 0.17), 9, i * 23, false, i % 2); drawEnemy1(g, w * 0.91, h * (0.14 + i * 0.17), 7, i * 11); }
  g.fillStyle = '#ffd23c'; g.font = '17px "Press Start 2P"'; g.textAlign = 'center';
  g.save(); g.translate(w * 0.185, h * 0.5); g.rotate(-Math.PI / 2); g.fillText('SHOOT THE BIRDS. ALL OF THEM.', 0, 0); g.restore();
  g.save(); g.translate(w * 0.815, h * 0.5); g.rotate(Math.PI / 2); g.fillText('THE BIG ONE IS A SHIP. SORRY.', 0, 0); g.restore();
});
export const phonyixPanel = (): HTMLCanvasElement => canvas(1024, 440, (g, w, h) => {
  fade(g, w, h, [[0, '#2a0a52'], [1, '#d8145a']]); g.strokeStyle = '#ffd23c'; g.lineWidth = 7;
  for (let i = 0; i < 5; i++) { g.globalAlpha = 0.7 - i * 0.12; g.beginPath(); g.moveTo(0, h * 0.9 - i * 20); g.lineTo(w * 0.42, h * 0.9 - i * 20); g.lineTo(w * 0.58, h * 0.2 + i * 14); g.lineTo(w, h * 0.2 + i * 14); g.stroke(); } g.globalAlpha = 1;
  g.fillStyle = '#fff'; g.font = '22px "Press Start 2P"'; g.textAlign = 'center'; g.fillText('A LOS FIESTA GAME', w * 0.5, h * 0.12); g.fillText('MOVE', w * 0.27, h * 0.93); g.fillText('FIRE', w * 0.72, h * 0.93); wear(g, w, h, 1.4);
});

// ---------------------------------------------------------------- aasssMASTER: painted from its own boss, ship and logo

function aaSky(g: Ctx, w: number, h: number): void { fade(g, w, h, [[0, '#1a0830'], [0.4, '#4a1466'], [0.7, '#b0306e'], [0.86, '#ff8a5a'], [1, '#2a0c2c']]); stars(g, w, h * 0.6, 80); }
export const aassSide = (): HTMLCanvasElement => canvas(768, 1624, (g, w, h) => {
  aaSky(g, w, h);
  stamp(g, 'title_planet', w * 0.76, h * 0.17, 5);
  g.save(); g.shadowColor = '#ff9ac0'; g.shadowBlur = 60; stamp(g, 'boss_butt', w * 0.58, h * 0.43, 7.2, 1); g.restore();
  // the beam goes the way the ship points, across the whole panel
  g.save(); g.translate(w * 0.26, h * 0.68); g.rotate(-0.72); g.shadowColor = '#7df0ff'; g.shadowBlur = 40; g.fillStyle = '#d8fbff'; g.fillRect(40, -14, w * 0.6, 28); g.fillStyle = '#58c8ff'; g.fillRect(40, -24, w * 0.6, 9); g.fillRect(40, 15, w * 0.6, 9); g.restore();
  stamp(g, 'player', w * 0.24, h * 0.7, 8, 0, -0.72);
  for (const [n, x, y, s] of [['butt_small', 0.8, 0.62, 5], ['alien_squid', 0.16, 0.36, 5], ['alien_eye', 0.84, 0.76, 5], ['butt_charger', 0.52, 0.83, 5], ['butt_spitter', 0.14, 0.88, 5]] as const) stamp(g, n, w * x, h * y, s);
  stamp(g, 'logo', w * 0.5, h * 0.06, 2.1);
  wear(g, w, h);
});
export const aassMarquee = (): HTMLCanvasElement => canvas(2048, 400, (g, w, h) => {
  aaSky(g, w, h); stamp(g, 'boss_butt', w * 0.115, h * 0.52, 3.9, 1); stamp(g, 'boss_god', w * 0.885, h * 0.5, 3.2);
  g.fillStyle = 'rgba(125,240,255,0.55)'; g.fillRect(0, h * 0.9, w, 6); g.fillRect(0, h * 0.07, w, 6);
  stamp(g, 'logo', w / 2, h * 0.52, 6.2);
});
export const aassBezel = (): HTMLCanvasElement => canvas(2048, 1050, (g, w, h) => {
  fade(g, w, h, [[0, '#14061f'], [1, '#2c0c34']]); stars(g, w, h, 60);
  for (let i = 0; i < 4; i++) { stamp(g, 'butt_small', w * 0.035, h * (0.2 + i * 0.2), 3.4); stamp(g, 'alien_eye', w * 0.965, h * (0.2 + i * 0.2), 3.4); }
  g.fillStyle = '#ffd23c'; g.font = '20px "Press Start 2P"'; g.textAlign = 'center'; g.fillText('HOLD FIRE FOR THE BEAM     C THROWS THE FORCE     DO NOT LOOK DIRECTLY AT IT', w / 2, h * 0.99);
});
export const aassPanel = (): HTMLCanvasElement => canvas(2048, 440, (g, w, h) => {
  fade(g, w, h, [[0, '#4a1466'], [1, '#ff6a5a']]); g.strokeStyle = '#7df0ff'; g.lineWidth = 9;
  for (let i = 0; i < 4; i++) { g.globalAlpha = 0.65 - i * 0.14; g.strokeRect(24 + i * 22, 24 + i * 22, w - 48 - i * 44, h - 48 - i * 44); } g.globalAlpha = 1;
  g.fillStyle = '#fff'; g.font = '22px "Press Start 2P"'; g.textAlign = 'center';
  g.fillText('A LOS FIESTA GAME', w * 0.5, h * 0.2); for (const x of [0, 0.5]) { g.fillText('FLY', w * (x + 0.12), h * 0.93); g.fillText('FIRE  BEAM  FORCE', w * (x + 0.33), h * 0.93); } wear(g, w, h, 2);
});

// ---------------------------------------------------------------- the dead ones

const FROG = ['..gg....gg..', '.gwwg..gwwg.', '.gbwggggbwg.', 'gggggggggggg', 'gggggggggggg', '.gddddddddg.', '..gggggggg..', 'gg.gggggg.gg', 'g...g..g...g'];
export function frog(g: Ctx, x: number, y: number, s: number): void {
  const c: Record<string, string> = { g: '#6fe06a', w: '#fff', b: '#102010', d: '#2f8a3a' };
  FROG.forEach((row, j) => [...row].forEach((k, i) => { if (c[k]) { g.fillStyle = c[k]; g.fillRect(x + (i - 6) * s, y + (j - 4.5) * s, s + 0.5, s + 0.5); } }));
}
const TD_FACE: Array<[number, string]> = [[0, '#f4ffb0'], [0.5, '#b8f04a'], [1, '#3fae3a']];
export const tadpoleSide = (): HTMLCanvasElement => canvas(768, 1624, (g, w, h) => {
  fade(g, w, h, [[0, '#0d3a34'], [0.5, '#1c7a5a'], [1, '#0a2430']]);
  for (let i = 0; i < 9; i++) { g.fillStyle = i % 2 ? '#2f9a86' : '#1b6a70'; g.beginPath(); g.ellipse(range(0, w), h * (0.55 + i * 0.05), range(90, 200), 26, 0, 0, 7); g.fill(); }
  frog(g, w * 0.5, h * 0.4, 44); frog(g, w * 0.2, h * 0.78, 14); frog(g, w * 0.8, h * 0.7, 18);
  letters(g, 'TADPOLE', w / 2, h * 0.07, 150, '"Lilita One"', TD_FACE, '#06231c', '#0c4a2c', w * 0.58); letters(g, 'DASH', w / 2, h * 0.125, 150, '"Lilita One"', TD_FACE, '#06231c', '#0c4a2c', w * 0.4);
  wear(g, w, h, 1.6);
});
export const tadpoleMarquee = (): HTMLCanvasElement => canvas(1024, 416, (g, w, h) => {
  fade(g, w, h, [[0, '#0d3a34'], [1, '#1c7a5a']]); letters(g, 'TADPOLE DASH', w / 2, h / 2, 190, '"Lilita One"', TD_FACE, '#06231c', '#0c4a2c', w * 0.72); frog(g, w * 0.08, h * 0.5, 11); frog(g, w * 0.92, h * 0.5, 11);
});
export const oldSide = (tint: string): HTMLCanvasElement => canvas(384, 812, (g, w, h) => {
  fade(g, w, h, [[0, tint], [1, '#17120f']]); for (let i = 0; i < 4; i++) { g.fillStyle = ['#d8a23c', '#c4532c', '#7a2a3a', '#2c2436'][i]; g.beginPath(); g.moveTo(0, h * (0.5 + i * 0.07)); g.lineTo(w, h * (0.2 + i * 0.07)); g.lineTo(w, h * (0.27 + i * 0.07)); g.lineTo(0, h * (0.57 + i * 0.07)); g.fill(); } wear(g, w, h, 2.4);
});
/** a note on lined paper, taped over a dead screen */
export const note = (lines: string[], paper = '#efe6c8'): HTMLCanvasElement => canvas(512, 400, (g, w, h) => {
  g.fillStyle = paper; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(60,110,170,0.35)'; g.lineWidth = 2; for (let y = 60; y < h; y += 36) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
  g.fillStyle = '#1b1a22'; g.textAlign = 'center'; g.textBaseline = 'middle'; const each = (h - 70) / lines.length;
  lines.forEach((l, i) => { let px = Math.min(78, each * 0.86); g.font = `${px}px "Permanent Marker"`; const m = g.measureText(l).width; if (m > w - 50) { px *= (w - 50) / m; g.font = `${px}px "Permanent Marker"`; } g.save(); g.translate(w / 2, 40 + each * (i + 0.5)); g.rotate(range(-0.03, 0.03)); g.fillText(l, 0, 0); g.restore(); });
  g.fillStyle = 'rgba(222,205,150,0.75)'; g.fillRect(w * 0.36, 0, w * 0.28, 30); g.fillStyle = 'rgba(110,70,20,0.25)'; g.beginPath(); g.arc(w * 0.8, h * 0.8, 46, 0, 7); g.lineWidth = 9; g.strokeStyle = 'rgba(110,70,20,0.3)'; g.stroke();
});
export const kick = (body: string): HTMLCanvasElement => canvas(512, 640, (g, w, h) => {
  g.fillStyle = body; g.fillRect(0, 0, w, h);
  g.fillStyle = '#23211f'; g.fillRect(w * 0.27, h * 0.04, w * 0.46, h * 0.55); g.strokeStyle = '#6d665c'; g.lineWidth = 6; g.strokeRect(w * 0.27, h * 0.04, w * 0.46, h * 0.55);
  for (const x of [0.385, 0.615]) { g.fillStyle = '#0c0b0b'; g.fillRect(w * (x - 0.07), h * 0.1, w * 0.14, h * 0.2); g.fillStyle = '#ff3a1c'; g.shadowColor = '#ff3a1c'; g.shadowBlur = 24; g.fillRect(w * (x - 0.045), h * 0.12, w * 0.09, h * 0.1); g.shadowBlur = 0; g.fillStyle = '#ffd8a0'; g.font = '15px "Press Start 2P"'; g.textAlign = 'center'; g.fillText('25', w * x, h * 0.185); g.fillStyle = '#8d867a'; g.fillRect(w * (x - 0.01), h * 0.24, w * 0.02, h * 0.045); }
  g.fillStyle = '#0a0909'; g.fillRect(w * 0.36, h * 0.42, w * 0.28, h * 0.11);
  g.fillStyle = 'rgba(190,180,160,0.14)'; for (let i = 0; i < 14; i++) { g.save(); g.translate(range(40, w - 40), range(h * 0.76, h * 0.96)); g.rotate(range(-0.7, 0.7)); g.fillRect(-34, -11, 68, 22); g.restore(); } // shoe marks
  wear(g, w, h, 2);
});

// ---------------------------------------------------------------- the room

/** the carpet every arcade had, twenty years too late */
export const carpet = (): HTMLCanvasElement => canvas(2048, 1536, (g, w, h) => {
  g.fillStyle = '#1b1526'; g.fillRect(0, 0, w, h);
  const ink = ['#e0447c', '#38c0c8', '#e8a72c', '#7a4ae0', '#5ac25a'];
  for (let i = 0; i < 620; i++) {
    g.save(); g.translate(rnd() * w, rnd() * h); g.rotate(rnd() * 7); g.globalAlpha = range(0.35, 0.75); g.strokeStyle = g.fillStyle = ink[Math.floor(rnd() * 5)]; g.lineWidth = range(3, 6); g.beginPath();
    const k = Math.floor(rnd() * 5);
    if (k === 0) { for (let x = 0; x < 60; x += 4) g.lineTo(x - 30, Math.sin(x * 0.25) * 9); g.stroke(); }
    else if (k === 1) { g.arc(0, 0, range(7, 15), 0, range(3, 6)); g.stroke(); }
    else if (k === 2) { g.moveTo(-14, 10); g.lineTo(0, -14); g.lineTo(14, 10); g.closePath(); g.stroke(); }
    else if (k === 3) { g.moveTo(-20, 0); g.lineTo(-7, -9); g.lineTo(5, 9); g.lineTo(20, 0); g.stroke(); }
    else for (let q = 0; q < 5; q++) g.fillRect(range(-18, 18), range(-18, 18), 5, 5);
    g.restore();
  }
  // walked bare from the door to the good machines
  g.save(); g.globalAlpha = 0.09; g.strokeStyle = '#6b6258'; g.lineCap = 'round'; for (let i = 0; i < 12; i++) { g.lineWidth = 300 - i * 22; g.beginPath(); g.moveTo(w * 0.8, h); g.quadraticCurveTo(w * 0.62, h * 0.55, w * 0.46, h * 0.3); g.stroke(); } g.restore();
  for (let i = 0; i < 46; i++) { const x = rnd() * w, y = rnd() * h, r = range(18, 150), f = g.createRadialGradient(x, y, r * 0.2, x, y, r); f.addColorStop(0, 'rgba(10,7,5,0.62)'); f.addColorStop(0.8, 'rgba(16,10,6,0.45)'); f.addColorStop(1, 'rgba(16,10,6,0)'); g.fillStyle = f; g.fillRect(x - r, y - r, r * 2, r * 2); }
  for (let i = 0; i < 230; i++) { g.fillStyle = rnd() < 0.7 ? '#0c0a0c' : '#8c8078'; g.beginPath(); g.ellipse(rnd() * w, rnd() * h, range(3, 9), range(3, 7), rnd() * 3, 0, 7); g.fill(); } // gum
  for (let i = 0; i < 1600; i++) { g.fillStyle = `rgba(${150 + rnd() * 70},${140 + rnd() * 60},${120 + rnd() * 50},0.22)`; g.fillRect(rnd() * w, rnd() * h, range(1, 4), range(1, 3)); }
});
/** wood panel to the waist, nicotine above, water down both */
export const wall = (metres: number, extra?: (g: Ctx, w: number, h: number) => void): HTMLCanvasElement => canvas(Math.round(metres * 170), 512, (g, w, h) => {
  fade(g, w, h, [[0, '#6a5e33'], [0.35, '#8a7b45'], [0.62, '#75683a'], [1, '#4c4426']]);
  for (let i = 0; i < metres * 26; i++) { g.globalAlpha = range(0.03, 0.1); g.fillStyle = rnd() < 0.5 ? '#2b2410' : '#c6b878'; g.beginPath(); g.ellipse(rnd() * w, rnd() * h * 0.6, range(10, 90), range(8, 50), 0, 0, 7); g.fill(); }
  g.globalAlpha = 1;
  for (let i = 0; i < metres * 2.2; i++) { const x = rnd() * w, l = range(60, 300), f = g.createLinearGradient(0, 0, 0, l); f.addColorStop(0, 'rgba(38,26,8,0.6)'); f.addColorStop(1, 'rgba(38,26,8,0)'); g.fillStyle = f; g.fillRect(x, 0, range(4, 26), l); }
  extra?.(g, w, h);
  const y = h * 0.61;
  for (let x = 0; x < w; x += 34) { const t = range(0.8, 1.15); g.fillStyle = `rgb(${74 * t},${46 * t},${27 * t})`; g.fillRect(x, y, 33, h - y); for (let k = 0; k < 5; k++) { g.fillStyle = 'rgba(20,10,4,0.3)'; g.fillRect(x + range(2, 30), y, 1.4, h - y); } g.fillStyle = '#140b06'; g.fillRect(x + 32, y, 2.5, h - y); }
  g.fillStyle = '#2a190e'; g.fillRect(0, y - 9, w, 13); g.fillStyle = '#17100b'; g.fillRect(0, h - 30, w, 30);
  for (let i = 0; i < metres * 9; i++) { g.globalAlpha = range(0.15, 0.5); g.strokeStyle = '#c0a070'; g.lineWidth = 1.2; g.beginPath(); const x = rnd() * w, yy = range(y, h); g.moveTo(x, yy); g.lineTo(x + range(-40, 40), yy + range(-12, 12)); g.stroke(); }
  g.globalAlpha = 1; const f = g.createLinearGradient(0, h * 0.75, 0, h); f.addColorStop(0, 'rgba(8,5,3,0)'); f.addColorStop(1, 'rgba(8,5,3,0.8)'); g.fillStyle = f; g.fillRect(0, h * 0.75, w, h);
});
export const scrawl = (g: Ctx, text: string, x: number, y: number, px: number, color: string, turn = -0.06): void => { g.save(); g.translate(x, y); g.rotate(turn); g.font = `${px}px "Permanent Marker"`; g.fillStyle = color; g.globalAlpha = 0.85; g.fillText(text, 0, 0); g.restore(); };
export const ceiling = (): HTMLCanvasElement => canvas(1280, 960, (g, w, h) => {
  g.fillStyle = '#6d6750'; g.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y += 64) for (let x = 0; x < w; x += 64) { const t = range(0.75, 1.05); g.fillStyle = `rgb(${118 * t},${110 * t},${84 * t})`; g.fillRect(x + 2, y + 2, 60, 60); for (let k = 0; k < 22; k++) { g.fillStyle = 'rgba(40,34,20,0.5)'; g.fillRect(x + 4 + rnd() * 56, y + 4 + rnd() * 56, 2, 2); } }
  for (let i = 0; i < 16; i++) { const x = rnd() * w, y = rnd() * h, r = range(30, 120); g.lineWidth = 6; g.strokeStyle = 'rgba(70,42,12,0.5)'; g.fillStyle = 'rgba(84,54,18,0.38)'; g.beginPath(); g.ellipse(x, y, r, r * range(0.6, 1), rnd() * 3, 0, 7); g.fill(); g.stroke(); }
  for (const [x, y] of [[9, 6], [10, 6], [4, 11], [15, 3]]) { g.fillStyle = '#060505'; g.fillRect(x * 64 + 1, y * 64 + 1, 62, 62); }
});
export const poster = (kind: number, house = 'LOST QUARTER'): HTMLCanvasElement => canvas(384, 540, (g, w, h) => {
  const P = [['#e0447c', '#ffe08a', 'HIGH SCORE', 'FRIDAY', 'BRING QUARTERS'], ['#1f6f8a', '#ffd23c', 'NO TILTING', 'NO CRYING', 'WE CAN HEAR YOU'], ['#2c2436', '#7dffea', house, 'SINCE 1983', 'CLEANED 1984']][kind];
  g.fillStyle = P[0]; g.fillRect(0, 0, w, h); g.fillStyle = P[1]; g.globalAlpha = 0.9;
  if (kind === 0) for (let i = 0; i < 7; i++) g.fillRect(50 + i * 42, 330 - i * 30, 32, 30 * i + 40); else if (kind === 1) { g.beginPath(); g.arc(w / 2, 270, 110, 0, 7); g.fill(); g.fillStyle = P[0]; g.beginPath(); g.arc(w / 2, 270, 78, 0, 7); g.fill(); g.save(); g.translate(w / 2, 270); g.rotate(0.8); g.fillStyle = P[1]; g.fillRect(-100, -15, 200, 30); g.restore(); } else { g.beginPath(); g.arc(w / 2, 270, 110, 0, 7); g.fill(); g.fillStyle = P[0]; g.font = '120px Bungee'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('25', w / 2, 278); }
  g.globalAlpha = 1; g.textBaseline = 'alphabetic'; g.fillStyle = '#fff6e0'; g.textAlign = 'center'; g.font = '46px "Lilita One"'; g.fillText(P[2], w / 2, 70, w - 30); g.fillText(P[3], w / 2, 118, w - 30); g.font = '30px "Lilita One"'; g.fillText(P[4], w / 2, h - 60, w - 30);
  for (let i = 0; i < 12; i++) { g.strokeStyle = 'rgba(255,250,235,0.22)'; g.lineWidth = 2; g.beginPath(); g.moveTo(rnd() * w, rnd() * h); g.lineTo(rnd() * w, rnd() * h); g.stroke(); } wear(g, w, h, 0.8);
});
export const neon = (text: string, color: string, w = 1024, h = 256, dead = -1): HTMLCanvasElement => canvas(w, h, (g) => {
  g.font = `${h * 0.56}px "Lilita One"`; g.textBaseline = 'middle'; g.lineJoin = 'round'; let x = (w - g.measureText(text).width) / 2;
  [...text].forEach((c, i) => { const on = i !== dead; g.strokeStyle = on ? color : '#3a2a30'; g.shadowColor = color; g.shadowBlur = on ? 34 : 0; g.lineWidth = 9; g.strokeText(c, x, h / 2); if (on) { g.shadowBlur = 12; g.strokeStyle = '#fff4f0'; g.lineWidth = 3; g.strokeText(c, x, h / 2); } x += g.measureText(c).width; });
});
