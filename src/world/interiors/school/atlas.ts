/** SCHOOL: every sign, poster, drawing and the stage set of Sparrowhawk Elementary on one canvas, painted in code. */
import type { AtlasDef, Panel } from '../shops/atlas';

const sign = (w: number, h: number, t: string, bg: string, fg: string): Panel => ({ kind: 'sign', w, h, text: t, bg, fg });
type G = CanvasRenderingContext2D;

/** a crayon drawing on a sheet of paper, pinned a little crooked */
const drawing = (what: 'school' | 'sun' | 'tree' | 'boiler' | 'rainbow' | 'bus'): Panel => ({ kind: 'art', w: 128, h: 128, paint: (g: G, w, h) => {
  g.fillStyle = '#f7f3e6'; g.fillRect(0, 0, w, h); g.lineWidth = 4; g.lineCap = 'round';
  const line = (c: string, p: number[]): void => { g.strokeStyle = c; g.beginPath(); g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.stroke(); };
  const dot = (c: string, x: number, y: number, r: number): void => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
  line('#4f9a3c', [6, 110, 40, 106, 80, 112, 122, 108]);
  if (what === 'school') { g.fillStyle = '#b8432e'; g.fillRect(26, 48, 76, 60); g.fillStyle = '#f2d34a'; for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) g.fillRect(34 + i * 23, 56 + j * 22, 13, 13); line('#2a4a8a', [22, 48, 64, 22, 106, 48]); }
  if (what === 'sun') { dot('#f2b32c', 64, 52, 24); for (let i = 0; i < 9; i++) { const a = (i / 9) * 6.28; line('#f2b32c', [64 + Math.cos(a) * 30, 52 + Math.sin(a) * 30, 64 + Math.cos(a) * 44, 52 + Math.sin(a) * 44]); } line('#26221c', [56, 56, 64, 62, 73, 55]); dot('#26221c', 56, 46, 3); dot('#26221c', 72, 46, 3); }
  if (what === 'tree') { line('#7a5030', [62, 108, 66, 66]); dot('#3f8a3a', 48, 52, 20); dot('#4f9a3c', 74, 46, 24); dot('#3f8a3a', 66, 68, 18); dot('#c83a2a', 52, 50, 5); dot('#c83a2a', 80, 58, 5); }
  if (what === 'boiler') { g.fillStyle = '#6b7078'; g.fillRect(34, 50, 60, 56); dot('#e8782a', 64, 86, 12); line('#6b7078', [46, 50, 46, 26, 90, 26]); line('#9ab4c4', [92, 24, 104, 12]); line('#9ab4c4', [84, 18, 88, 6]); }
  if (what === 'rainbow') { ['#c83a2a', '#e8862a', '#eccb30', '#4f9a3c', '#3a6ab0'].forEach((c, i) => { g.strokeStyle = c; g.lineWidth = 7; g.beginPath(); g.arc(64, 106, 52 - i * 8, Math.PI, 0); g.stroke(); }); }
  if (what === 'bus') { g.fillStyle = '#e8b62c'; g.fillRect(20, 58, 88, 36); g.fillStyle = '#9ac8e0'; for (let i = 0; i < 4; i++) g.fillRect(26 + i * 20, 64, 14, 12); dot('#26221c', 40, 96, 11); dot('#26221c', 90, 96, 11); }
  g.fillStyle = '#c23a2a'; g.beginPath(); g.arc(64, 8, 5, 0, 7); g.fill();
} });

export const SCHOOL_ATLAS: AtlasDef = {
  name: 'sparrowhawk',
  panels: {
    name: sign(640, 80, 'SPARROWHAWK ELEMENTARY|a public building since 1959, mostly', '#6b2a25', '#efe6cf'),
    out: sign(128, 64, 'EXIT', '#14703c', '#ffffff'),
    gym: sign(640, 64, 'GYMNASIUM · LUNCHROOM · AUDITORIUM', '#23402f', '#efe6cf'),
    weekend: sign(256, 80, 'WEEKEND HALL USE|sign in. someone will read it', '#f4efdd', '#23402f'),
    d1: drawing('school'),
    d2: drawing('sun'),
    d3: drawing('tree'),
    d4: drawing('boiler'),
    d5: drawing('rainbow'),
    d6: drawing('bus'),
    wet: sign(128, 128, 'CAUTION|WET|SINCE|TUESDAY', '#e8c32c', '#26221c'),
    set: { kind: 'art', w: 512, h: 160, paint: (g: G, w, h) => {
      g.scale(w / 768, h / 256); w = 768; h = 256;
      g.fillStyle = '#e9e4d6'; g.fillRect(0, 0, w, h); // primer
      g.fillStyle = '#79b4dc'; g.beginPath(); g.moveTo(0, 0); g.lineTo(w * 0.62, 0); g.lineTo(w * 0.5, h * 0.3); g.lineTo(w * 0.56, h * 0.55); g.lineTo(w * 0.42, h); g.lineTo(0, h); g.fill();
      g.fillStyle = '#4f8a3a'; g.beginPath(); g.moveTo(0, h); g.quadraticCurveTo(w * 0.14, h * 0.45, w * 0.3, h * 0.78); g.quadraticCurveTo(w * 0.38, h * 0.62, w * 0.46, h); g.fill();
      g.fillStyle = '#f2b32c'; g.beginPath(); g.arc(w * 0.12, h * 0.26, 34, 0, 7); g.fill();
      g.fillStyle = '#9a5a3a'; g.fillRect(w * 0.3, h * 0.45, 56, 70); g.fillStyle = '#6b2a25'; g.beginPath(); g.moveTo(w * 0.3 - 10, h * 0.45); g.lineTo(w * 0.3 + 28, h * 0.27); g.lineTo(w * 0.3 + 66, h * 0.45); g.fill();
      // the rest is still pencil
      g.strokeStyle = '#8a8578'; g.lineWidth = 2; g.setLineDash([9, 7]);
      g.strokeRect(w * 0.64, h * 0.4, 110, 150); g.beginPath(); g.moveTo(w * 0.62, h * 0.4); g.lineTo(w * 0.71, h * 0.18); g.lineTo(w * 0.81, h * 0.4); g.stroke();
      g.beginPath(); g.arc(w * 0.9, h * 0.62, 44, 0, 7); g.stroke(); g.setLineDash([]);
      g.fillStyle = '#6a6558'; g.font = '22px "Barlow Condensed", "Arial Narrow", sans-serif'; g.textAlign = 'left'; g.fillText('paint: pending approval (form 7-B)', w * 0.64, h * 0.12);
    } },
    score: { kind: 'art', w: 512, h: 192, paint: (g: G, w, h) => {
      g.fillStyle = '#14201c'; g.fillRect(0, 0, w, h); g.strokeStyle = '#8a8f8a'; g.lineWidth = 8; g.strokeRect(4, 4, w - 8, h - 8);
      g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#e8e4d4'; g.font = '34px "Anton", Impact, sans-serif';
      g.fillText('HOME', w * 0.22, 34); g.fillText('VISITORS', w * 0.78, 34); g.fillText('PERIOD', w * 0.5, 108);
      g.font = '72px "Anton", Impact, sans-serif'; g.fillStyle = '#2b3a34'; g.fillText('88', w * 0.22, 96); g.fillText('88', w * 0.78, 96); g.fillText('8', w * 0.5, 164);
      // one line of the board stuck on, for good
      g.fillStyle = '#ff7a2a'; g.fillRect(w * 0.12, 92, w * 0.2, 9);
    } },
    boardT: sign(384, 64, 'OUR BUILDING, BY ROOM 104', '#e8b62c', '#2a2016'),
    notices: sign(384, 160, 'NOTICES|Fire drill: moved|Budget hearing: moved again|Radiator 3B: do not ask|Lost: one (1) ladder', '#e9e2cd', '#2a2016'),
    desk: sign(256, 96, 'ALL VISITORS SIGN IN|yes, again', '#f4efdd', '#6b2a25'),
    back: sign(256, 80, 'BACK IN 5 MINUTES|posted 1987', '#d9c39a', '#2a2016'),
    t1: sign(256, 56, 'MOST IMPROVED BOILER · 1974', '#c9a646', '#2a2016'),
    t2: sign(256, 56, 'CUSTODIAL BOWLING · 3RD PLACE', '#c9a646', '#2a2016'),
    t3: sign(256, 56, 'BAKE-OFF · RUNNER UP (DISPUTED)', '#c9a646', '#2a2016'),
    water: sign(192, 64, 'PLEASE LET IT RUN', '#f4efdd', '#23402f'),
    lost: sign(192, 64, 'LOST AND FOUND', '#3a5a80', '#f4efdd'),
    bake: sign(384, 128, 'PTA BAKE SALE|brownie $2 · pound cake $3 · coffee $1|all proceeds to one ceiling tile', '#d8547a', '#fff8e8'),
    booth: sign(192, 64, 'PRIVACY, APPROXIMATELY', '#1f3a6a', '#f4f4ee'),
    vote: sign(256, 96, 'VOTE HERE|districts 41 and some of 42', '#f4f4ee', '#1f3a6a'),
  },
};
