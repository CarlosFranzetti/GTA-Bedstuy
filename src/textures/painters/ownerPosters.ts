/**
 * POSTERS: five street posters the owner asked for, drawn by us in code: no screenshot, photograph, logo or traced art.
 *  - three of his own apps (Repartee, Discogs Stream, RA NYC), each in that app's own colours with our own words;
 *  - two of his night posters redrawn from a description in words: a worn mid-century film poster and a comic-book cover.
 *    Their people are invented figures of our own; every name on the fanned sleeves is a parody.
 * Each is painted in a 400 x 600 space and then worn: torn edges, creases, grime (deterministic, seeded).
 */
import { Rng } from '@/core/Rng';
import { FACES } from './signFonts';

type G = CanvasRenderingContext2D;
export type PosterId = 'repartee' | 'discogs' | 'ranyc' | 'film' | 'comic';
export const POSTER_IDS: readonly PosterId[] = ['repartee', 'discogs', 'ranyc', 'film', 'comic'];
export const PW = 400, PH = 600;

const ANTON = 'Anton, Impact, "Arial Narrow", sans-serif';
const BARLOW = '"Barlow Condensed", "Arial Narrow", sans-serif';
const BRUSH = (): string => FACES.brush.family;

function text(g: G, t: string, x: number, y: number, px: number, color: string, font = ANTON, maxW = PW - 24, weight = ''): void {
  g.fillStyle = color; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.font = `${weight} ${px}px ${font}`.trim(); g.fillText(t, x, y, maxW);
}
const rect = (g: G, x: number, y: number, w: number, h: number, c: string): void => { g.fillStyle = c; g.fillRect(x, y, w, h); };
const disc = (g: G, x: number, y: number, r: number, c: string, ry = r): void => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, r, ry, 0, 0, Math.PI * 2); g.fill(); };
const poly = (g: G, c: string, ...p: number[]): void => { g.fillStyle = c; g.beginPath(); g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.closePath(); g.fill(); };
const line = (g: G, c: string, w: number, ...p: number[]): void => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.stroke(); };

// ------------------------------------------------------------------ 1. REPARTEE: chunky pixel art, flat colour steps
function repartee(g: G): void {
  // painted on a 4-unit grid, so every edge is a pixel edge
  const px = (x: number, y: number, w: number, h: number, c: string): void => rect(g, x * 4, y * 4, w * 4, h * 4, c);
  px(0, 0, 100, 150, '#05030a');
  (['#0c0919', '#140e2b', '#1f1440', '#2d1b55'] as const).forEach((c, i) => px(0, 30 + i * 12, 100, 12, c));
  const rng = new Rng('repartee-stars');
  for (let i = 0; i < 40; i++) px(Math.floor(rng.next() * 99), 34 + Math.floor(rng.next() * 30), 1, 1, '#b7aaf0');
  // rooftops with lit windows
  for (let x = 0; x < 100; x += 12) { const h = 10 + Math.floor(rng.next() * 16); px(x, 82 - h, 11, h, '#0c0919'); for (let j = 0; j < h - 4; j += 4) for (let k = 2; k < 9; k += 4) if (rng.chance(0.4)) px(x + k, 84 - h + j, 2, 2, rng.chance(0.5) ? '#ffc44d' : '#62e6ff'); }
  // two light beams and the floor
  poly(g, 'rgba(255,63,164,0.20)', 40, 150, 56, 150, 210, 440, 120, 440); poly(g, 'rgba(98,230,255,0.18)', 344, 150, 360, 150, 290, 440, 190, 440);
  px(0, 82, 100, 36, '#140e2b');
  // the DJ: head, headphones, shoulders, one arm up
  px(45, 63, 10, 10, '#c9855c'); px(44, 61, 12, 4, '#1b1020'); px(42, 66, 3, 6, '#ff3fa4'); px(55, 66, 3, 6, '#ff3fa4'); px(44, 60, 12, 2, '#ff3fa4');
  px(47, 68, 2, 1, '#05030a'); px(52, 68, 2, 1, '#05030a'); px(48, 71, 4, 1, '#6a2a20');
  px(40, 74, 20, 14, '#62e6ff'); px(40, 74, 5, 14, '#3aa9c4'); px(60, 64, 4, 14, '#62e6ff'); px(61, 58, 4, 6, '#c9855c'); px(33, 76, 7, 4, '#3aa9c4');
  // the table: two decks and a mixer
  px(14, 86, 72, 4, '#8c84b8'); px(14, 90, 72, 16, '#2d2456'); px(14, 90, 72, 2, '#4a3d86');
  for (const x of [28, 72]) { disc(g, x * 4, 338, 44, '#05030a', 13); disc(g, x * 4, 338, 15, '#ffc44d', 5); px(x + 8, 81, 2, 4, '#efeaff'); }
  px(44, 82, 12, 4, '#3a3266'); for (const [x, c] of [[46, '#9be15d'], [49, '#ffc44d'], [52, '#ff3fa4']] as const) px(x, 83, 2, 2, c);
  // the crowd: heads and raised hands
  for (let x = 1; x < 100; x += 9) { const y = 105 + Math.floor(rng.next() * 6); px(x, y, 8, 8, '#05030a'); px(x + 1, y - 2, 6, 2, '#05030a'); if (rng.chance(0.45)) px(x + 6, y - 10, 2, 9, '#05030a'); px(x - 1, y + 8, 10, 118 - y - 8 + 6, '#05030a'); }
  // the name: blocky, with a hard drop shadow
  g.save(); g.font = `92px ${ANTON}`; g.textAlign = 'center';
  g.fillStyle = '#ff3fa4'; g.fillText('re:parteé', 206, 108, 372); g.fillStyle = '#62e6ff'; g.fillText('re:parteé', 200, 102, 372); g.restore();
  text(g, 'A PIXEL DJ ADVENTURE', 200, 138, 30, '#ffc44d', BARLOW, 372, '700');
  px(0, 119, 100, 31, '#05030a'); px(0, 119, 100, 1, '#ff3fa4');
  text(g, 'FROM BEDROOM DJ', 200, 512, 42, '#efeaff');
  text(g, 'TO HEADLINER', 200, 556, 42, '#9be15d');
  text(g, 'one bad idea at a time · free in your browser · by LOS FIESTA', 200, 586, 17, '#b7aaf0', BARLOW, 372, '600');
}

// ------------------------------------------------------------------ 2. DISCOGS STREAM: dark slate, one blue, a record
function discogs(g: G): void {
  rect(g, 0, 0, PW, PH, '#111418');
  rect(g, 0, 0, PW, 12, '#0da6f2');
  text(g, 'DISCOGS', 200, 92, 78, '#e6ebef'); text(g, 'STREAM', 200, 172, 88, '#0da6f2');
  // a record sliding out of its sleeve
  const cx = 248, cy = 302;
  disc(g, cx, cy, 108, '#050608');
  for (let r = 100; r > 46; r -= 9) { g.strokeStyle = r % 2 ? '#23282e' : '#1a1e23'; g.lineWidth = 2; g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.stroke(); }
  g.strokeStyle = 'rgba(180,220,255,0.28)'; g.lineWidth = 7; g.beginPath(); g.arc(cx, cy, 84, -0.9, -0.2); g.stroke();
  disc(g, cx, cy, 40, '#0da6f2');
  poly(g, '#111418', cx - 10, cy - 18, cx + 20, cy, cx - 10, cy + 18);
  rect(g, 40, 196, 188, 212, '#232a33'); rect(g, 40, 196, 188, 7, '#3b4552');
  for (let i = 0; i < 5; i++) rect(g, 58, 224 + i * 16, 152 - i * 26, 7, i ? '#4a5664' : '#0da6f2');
  text(g, 'SIDE A', 134, 390, 24, '#8d9aa8', BARLOW, 160, '700');
  // a waveform
  const rng = new Rng('discogs-wave');
  for (let i = 0; i < 44; i++) { const h = 8 + rng.next() * 42 * Math.sin(((i + 3) / 50) * Math.PI); rect(g, 26 + i * 8, 446 - h / 2, 5, h, i < 17 ? '#0da6f2' : '#3b4552'); }
  text(g, 'YOUR WHOLE CRATE,', 200, 514, 40, '#e6ebef');
  text(g, 'PLAYING IN YOUR POCKET', 200, 552, 34, '#e6ebef');
  text(g, 'load your collection · press shuffle', 200, 582, 19, '#8d9aa8', BARLOW, 372, '600');
}

// ------------------------------------------------------------------ 3. RA NYC: near black, one cyan, tonight's list
function ranyc(g: G): void {
  rect(g, 0, 0, PW, PH, '#090c0d');
  rect(g, 0, 0, PW, 176, '#12d8f0');
  text(g, 'RA NYC', 200, 122, 118, '#090c0d');
  text(g, 'UNOFFICIAL LISTINGS APP', 200, 160, 24, '#090c0d', BARLOW, 360, '700');
  text(g, 'EVERY PARTY', 200, 236, 58, '#eff3f4'); text(g, 'IN NEW YORK,', 200, 298, 58, '#eff3f4'); text(g, 'TONIGHT.', 200, 368, 68, '#12d8f0');
  // the night's list, as it looks scrolled past: time, a name's worth of bar, a heart
  const rows: ReadonlyArray<readonly [string, number, number]> = [['22:00', 190, 110], ['23:00', 150, 160], ['00:30', 220, 90], ['04:00', 130, 130]];
  rows.forEach(([t, a, b], i) => {
    const y = 392 + i * 36;
    rect(g, 24, y, 352, 30, '#141b1d');
    g.textAlign = 'left'; g.fillStyle = '#12d8f0'; g.font = `700 20px ${BARLOW}`; g.fillText(t, 34, y + 22);
    rect(g, 96, y + 7, a, 7, '#c9d4d6'); rect(g, 96, y + 19, b, 5, '#55676b');
    poly(g, i % 2 ? '#55676b' : '#12d8f0', 356, y + 22, 346, y + 12, 351, y + 8, 356, y + 12, 361, y + 8, 366, y + 12);
  });
  text(g, 'flyers · line-ups · hear the DJ first', 200, 564, 24, '#eff3f4', BARLOW, 372, '700');
  text(g, 'not made by or linked to Resident Advisor', 200, 588, 15, '#7f9296', BARLOW, 372, '600');
}

// ------------------------------------------------------------------ 4. the film poster: cream paper, red brush, mist, a gate
function film(g: G): void {
  const RED = '#b02319', INK = '#1a1512', rng = new Rng('film');
  rect(g, 0, 0, PW, PH, '#e6d8b4');
  // a red sun behind the gate
  disc(g, 268, 252, 72, '#c4503a');
  // the great gatehouse, half ruined
  poly(g, '#3a332c', 46, 250, 88, 222, 176, 206, 300, 218, 334, 208, 372, 244, 330, 250, 80, 254);
  poly(g, '#2a241f', 92, 220, 128, 190, 262, 188, 306, 218, 250, 210, 236, 222, 214, 206);
  for (let x = 70; x < 340; x += 19) line(g, '#1a1512', 3, x, 250, x + 6, 232);
  rect(g, 80, 254, 264, 14, INK);
  for (const x of [96, 150, 258, 312]) rect(g, x, 266, 18, 148, '#2a241f');
  rect(g, 92, 300, 240, 9, '#2a241f');
  // mist in bands, rain in strokes
  for (const [y, a] of [[318, 0.55], [368, 0.75], [402, 0.9]] as const) { g.fillStyle = `rgba(230,216,180,${a})`; for (let i = 0; i < 9; i++) { g.beginPath(); g.ellipse(i * 52 + rng.range(-20, 20), y + rng.range(-6, 6), 58, 13, 0, 0, Math.PI * 2); g.fill(); } }
  for (let i = 0; i < 130; i++) { const x = rng.range(-20, PW), y = rng.range(120, 430), n = rng.range(10, 26); line(g, 'rgba(40,34,30,0.28)', 1.2, x, y, x + n * 0.32, y + n); }
  // the swordsman, our own silhouette: broad hat, loose sleeves, wide skirt, the blade held low
  poly(g, INK, 112, 436, 132, 366, 146, 330, 134, 318, 152, 298, 176, 296, 196, 312, 204, 340, 190, 350, 188, 366, 214, 438, 182, 440, 162, 392, 146, 440);
  disc(g, 162, 286, 13, INK); poly(g, INK, 128, 282, 162, 262, 200, 280, 164, 278);
  line(g, INK, 11, 190, 318, 210, 352); line(g, INK, 5, 210, 352, 222, 362); line(g, '#2a241f', 3, 220, 361, 318, 426); line(g, '#f6eeda', 1.4, 224, 361, 318, 423);
  poly(g, INK, 0, 452, 60, 432, 130, 442, 220, 436, 300, 448, 400, 428, 400, 462, 0, 466);
  // the words, in red brush
  g.save(); g.translate(200, 92); g.rotate(-0.035); text(g, 'RASHO:MAN', 0, 0, 82, RED, BRUSH(), 370); g.restore();
  text(g, 'b2b', 200, 134, 46, INK, BRUSH());
  g.save(); g.translate(200, 184); g.rotate(-0.02); text(g, 'DAYBREAKS & DONUTS', 0, 0, 44, RED, BRUSH(), 372); g.restore();
  line(g, RED, 5, 40, 196, 180, 200, 362, 192);
  text(g, 'ONLY FOR THE', 200, 500, 42, INK, BRUSH());
  g.save(); g.translate(200, 552); g.rotate(-0.04); text(g, 'HEADSTRONG!!', 0, 0, 60, RED, BRUSH(), 370); g.restore();
  text(g, 'ONE NIGHT ONLY · BRING YOUR OWN VERSION OF EVENTS', 200, 586, 17, INK, BARLOW, 372, '700');
}

// ------------------------------------------------------------------ 5. the comic cover
/** the seven fanned sleeves: a parody name and a joke title about a holiday dinner */
export const FAN: ReadonlyArray<readonly [artist: string, title: string, a: string, b: string]> = [
  ['CARRY CANDLELIGHT', 'PASS THE GRAVY', '#d94f30', '#fff1d0'], ['GEOFF WINDMILLS', 'SECOND HELPING', '#2b6c9e', '#eaf4ff'],
  ['BASIC CABLE', 'THE KIDS TABLE', '#f2b632', '#241a0a'], ['MR. THUMBS', 'CAN YOU FEEL THE YAM', '#3f7a4a', '#f2f7e6'],
  ['FRANKIE ELBOWS', 'YOUR AUNT ASKS AGAIN', '#7a3d8c', '#f7e9ff'], ['SHERIFF JEFFERS', 'DRY BIRD BLUES', '#1f1d22', '#ffd25a'],
  ['CRAFTFAIR', 'LEFTOVERS MIX', '#c8412f', '#101010'],
];

function comic(g: G): void {
  const INK = '#141018', rng = new Rng('comic');
  rect(g, 0, 0, PW, PH, '#2f3566');
  // the window: a night skyline
  rect(g, 150, 150, 236, 150, '#141a40'); disc(g, 352, 178, 15, '#f7efc0');
  for (let x = 152; x < 380; x += 26) { const h = 34 + rng.next() * 70; rect(g, x, 300 - h, 22, h, '#0a0d22'); for (let j = 8; j < h - 6; j += 12) for (const k of [4, 13]) if (rng.chance(0.55)) rect(g, x + k, 300 - h + j, 5, 6, '#ffd25a'); }
  for (const x of [150, 266, 382]) line(g, INK, 6, x, 150, x, 300); line(g, INK, 6, 150, 150, 386, 150); line(g, INK, 6, 150, 300, 386, 300);
  // shelves of records and a turntable on the left, a lamp on the right
  for (let s = 0; s < 3; s++) { const y = 186 + s * 46; for (let x = 16; x < 132; x += 6 + rng.next() * 3) rect(g, x, y - 34 + rng.next() * 6, 5, 34, rng.pick(['#d8d0bc', '#8a3f34', '#33506a', '#b08a3c', '#4a6247', '#1d1e24'])); line(g, '#a9754a', 6, 12, y + 2, 138, y + 2); }
  rect(g, 20, 300, 112, 34, '#6b4226'); disc(g, 70, 304, 36, '#141416', 9); disc(g, 70, 304, 10, '#e0447c', 3); line(g, '#c9ccd0', 3, 116, 296, 92, 306);
  disc(g, 372, 268, 44, 'rgba(255,210,120,0.20)'); poly(g, '#e8a13c', 356, 248, 386, 248, 396, 276, 346, 276); line(g, INK, 4, 371, 276, 371, 350);
  // the sofa
  rect(g, 30, 322, 340, 66, '#5c1f2a'); rect(g, 30, 322, 340, 9, '#7e2f3c'); disc(g, 36, 360, 22, '#70273a', 34); disc(g, 366, 360, 22, '#70273a', 34); rect(g, 36, 376, 330, 30, '#70273a');
  for (let x = 80; x < 340; x += 52) disc(g, x, 346, 3, '#3a1018');
  const ink = (): void => { g.strokeStyle = INK; g.lineWidth = 3; g.lineJoin = 'round'; g.stroke(); };
  // the lounging figure, invented: tall teal curls, round orange glasses' worth of attitude, pearls, an orange jumpsuit
  poly(g, '#f07c1e', 96, 330, 140, 322, 176, 342, 236, 356, 306, 336, 346, 356, 352, 372, 300, 374, 246, 392, 160, 390, 106, 378, 92, 356); ink();
  line(g, '#b8560c', 3, 128, 328, 150, 362, 188, 384); line(g, '#b8560c', 2, 236, 358, 262, 372);
  poly(g, '#f07c1e', 236, 356, 290, 322, 318, 334, 292, 366); ink();
  for (const [x, y] of [[352, 366], [318, 326]] as const) { disc(g, x, y, 13, '#e0447c', 8); g.beginPath(); g.ellipse(x, y, 13, 8, 0, 0, Math.PI * 2); ink(); }
  disc(g, 110, 296, 25, '#8d5a3b', 28); g.beginPath(); g.ellipse(110, 296, 25, 28, 0, 0, Math.PI * 2); ink();
  for (const [x, y, r] of [[92, 270, 16], [112, 258, 19], [132, 272, 15], [86, 290, 11], [134, 292, 10]] as const) { disc(g, x, y, r, '#1f8f86'); }
  for (const x of [101, 121]) { g.strokeStyle = '#ffb02e'; g.lineWidth = 3; g.beginPath(); g.arc(x, 292, 9, 0, Math.PI * 2); g.stroke(); disc(g, x, 293, 2.5, INK); }
  line(g, '#ffb02e', 2, 110, 292, 112, 292); line(g, '#7a1f2a', 4, 102, 311, 112, 314, 121, 309);
  for (let i = 0; i <= 10; i++) { const a = 0.25 + (i / 10) * 2.6; disc(g, 112 + Math.cos(a) * 25, 322 + Math.sin(a) * 15, 4.2, '#f6f1e6'); }
  // the martini, in the near hand
  line(g, '#f07c1e', 15, 146, 338, 176, 318); disc(g, 180, 314, 7, '#8d5a3b'); poly(g, 'rgba(220,245,255,0.85)', 162, 280, 200, 280, 181, 300); line(g, '#e8f4ff', 3, 181, 300, 181, 318); disc(g, 189, 285, 4, '#7ba23c');
  // the phone, with an invented caller: a bucket hat, a big moustache
  line(g, '#f07c1e', 15, 112, 350, 214, 340); disc(g, 216, 338, 8, '#8d5a3b');
  g.save(); g.translate(236, 318); g.rotate(0.12);
  rect(g, -24, -38, 48, 74, INK); rect(g, -20, -33, 40, 63, '#7fc4d8'); disc(g, 0, 2, 13, '#e8b48c', 14); poly(g, '#3f7a4a', -17, -8, -9, -22, 9, -22, 17, -8); disc(g, -5, -1, 2, INK); disc(g, 5, -1, 2, INK); poly(g, '#4a2a18', -11, 9, 0, 4, 11, 9, 0, 11); rect(g, -13, 17, 26, 13, '#c8412f');
  g.restore();
  // the table: whisky, ashtray, a tray with buds and cigars, a little mirror with two white lines
  poly(g, '#3a2418', 30, 420, 370, 420, 396, 470, 4, 470); line(g, '#8a6238', 4, 30, 420, 370, 420);
  poly(g, 'rgba(220,235,245,0.55)', 40, 424, 70, 424, 66, 456, 44, 456); poly(g, '#c8861f', 43, 440, 68, 440, 66, 455, 45, 455);
  disc(g, 108, 452, 26, '#8d9294', 9); disc(g, 108, 450, 19, '#4a4c50', 6); line(g, '#efe6d0', 4, 108, 448, 130, 438);
  rect(g, 150, 434, 96, 30, '#b59a5a'); for (const [x, y] of [[166, 446], [182, 452], [176, 440], [192, 444]] as const) disc(g, x, y, 8, '#4c7a2e', 6); for (const y of [442, 454]) { line(g, '#6a3a1c', 7, 206, y, 238, y); line(g, '#d9a72a', 8, 216, y, 219, y); }
  rect(g, 266, 438, 70, 22, '#c9d6e0'); line(g, '#ffffff', 3, 276, 445, 320, 444); line(g, '#ffffff', 3, 280, 453, 324, 452);
  // the sleeves fanned across the front
  FAN.forEach(([artist, title, a, b], i) => {
    g.save(); g.translate(200 + (i - 3) * 55.5, 543 + Math.abs(i - 3) * 4); g.rotate((i - 3) * 0.045);
    rect(g, -28, -84, 56, 108, INK); rect(g, -26, -82, 52, 104, a);
    disc(g, 0, -27, 15, b); disc(g, 0, -27, 5, a);
    const [first, ...rest] = artist.split(' ');
    text(g, first, 0, -67, 14, b, ANTON, 48); text(g, rest.join(' '), 0, -52, 14, b, ANTON, 48);
    const w = title.split(' '), cut = Math.ceil(w.length / 2);
    text(g, w.slice(0, cut).join(' '), 0, 0, 12, b, BARLOW, 49, '700'); text(g, w.slice(cut).join(' '), 0, 13, 12, b, BARLOW, 49, '700');
    g.restore();
  });
  // the title: fat, yellow, slanted, red drop shadow
  g.save(); g.translate(200, 108); g.rotate(-0.07); g.transform(1, 0, -0.14, 1, 0, 0);
  g.font = `72px ${ANTON}`; g.textAlign = 'center'; g.lineJoin = 'round';
  g.fillStyle = '#c3231b'; g.fillText('NOFUCHSGIVEN!', 7, 9, 366);
  g.strokeStyle = INK; g.lineWidth = 9; g.strokeText('NOFUCHSGIVEN!', 0, 0, 366);
  g.fillStyle = '#ffd21f'; g.fillText('NOFUCHSGIVEN!', 0, 0, 366);
  g.restore();
  // the corners
  for (const [x, a, b] of [[10, 'VOL. 1', 'NO. 1'], [318, '$2.50', 'CHEAP']] as const) { rect(g, x, 8, 72, 40, '#f4ead2'); g.strokeStyle = INK; g.lineWidth = 2.5; g.strokeRect(x, 8, 72, 40); text(g, a, x + 36, 27, 18, INK, ANTON, 66); text(g, b, x + 36, 43, 14, INK, BARLOW, 66, '700'); }
  // the torn caption
  poly(g, '#f4ead2', 90, 122, 120, 127, 160, 120, 214, 128, 262, 121, 316, 127, 320, 146, 282, 142, 240, 150, 190, 143, 140, 151, 96, 144); ink();
  text(g, '9pm-till we ... somewhere else', 206, 141, 19, INK, BARLOW, 214, '700');
  // the footer bar
  rect(g, 0, 578, PW, 22, '#c3231b'); line(g, INK, 3, 0, 578, PW, 578);
  text(g, 'VINYL SESSION, NO TURKEY, NO RACIST PILGRIMS', 200, 595, 17, '#fff6e2', BARLOW, 386, '700');
}

const PAINT: Record<PosterId, (g: G) => void> = { repartee, discogs, ranyc, film, comic };

/** paste wrinkles, dirt, a water run, tape, and bites out of the edge. `dirt` 0..1. */
function wear(g: G, seed: string, dirt: number): void {
  const r = new Rng(`wear:${seed}`);
  g.save();
  for (let i = 0; i < 9; i++) { // creases: a dark line with a light one beside it
    let x = r.range(0, PW), y = r.range(0, PH); const a = r.range(0, Math.PI), pts: number[] = [x, y];
    for (let k = 0; k < 5; k++) { x += Math.cos(a) * 30 + r.range(-8, 8); y += Math.sin(a) * 30 + r.range(-8, 8); pts.push(x, y); }
    line(g, `rgba(30,20,10,${0.1 + dirt * 0.14})`, 1.6, ...pts); line(g, 'rgba(255,250,235,0.16)', 1.2, ...pts.map((v, k) => v + (k % 2 ? 0 : 2)));
  }
  for (let i = 0; i < 260 + dirt * 700; i++) { g.globalAlpha = r.range(0.04, 0.2) * (0.5 + dirt); disc(g, r.range(0, PW), r.chance(0.6) ? r.range(PH * 0.62, PH) : r.range(0, PH), r.range(0.6, 3.4), r.chance(0.75) ? '#2a1d10' : '#f1ead8'); }
  for (let i = 0; i < 3 + dirt * 9; i++) { const x = r.range(0, PW), y = r.range(0, PH), s = r.range(18, 70); const gr = g.createRadialGradient(x, y, 2, x, y, s); gr.addColorStop(0, 'rgba(70,45,18,0.45)'); gr.addColorStop(0.75, 'rgba(70,45,18,0.22)'); gr.addColorStop(1, 'rgba(70,45,18,0)'); g.globalAlpha = 0.4 + dirt * 0.6; g.fillStyle = gr; g.fillRect(x - s, y - s, s * 2, s * 2); }
  g.globalAlpha = 0.14 + dirt * 0.12;
  for (let i = 0; i < 6; i++) { const x = r.range(8, PW - 8), y = r.range(0, PH * 0.4); rect(g, x, y, r.range(2, 5), r.range(70, 300), '#3a2a18'); }
  g.globalAlpha = 1;
  for (const [x, y] of [[26, 10], [PW - 28, 12]] as const) { g.save(); g.translate(x, y); g.rotate(r.range(-0.7, 0.7)); rect(g, -26, -9, 52, 18, 'rgba(225,215,180,0.62)'); g.restore(); }
  // torn edges and one torn corner, cut right out of the sheet
  g.globalCompositeOperation = 'destination-out';
  const bite = (x: number, y: number, s: number): void => poly(g, '#000', x - s, y, x - s * 0.2, y - s * r.range(0.3, 0.9), x + s, y, x + s * 0.1, y + s * r.range(0.3, 0.9));
  for (let i = 0; i < 26; i++) { const u = r.next(), e = i % 4, s = r.range(3, 7 + dirt * 8); bite(e < 2 ? u * PW : e === 2 ? 0 : PW, e < 2 ? (e ? PH : 0) : u * PH, s); }
  const cx = r.chance(0.5) ? 0 : PW, sx = cx ? -1 : 1, c = 26 + dirt * 46;
  poly(g, '#000', cx, PH, cx + sx * c, PH, cx + sx * c * 0.6, PH - c * 0.35, cx + sx * c * 0.25, PH - c * 0.55, cx, PH - c * 1.1);
  g.restore();
}

/** how dirty each one hangs: the two night posters were asked for "all dirty and crooked" */
const DIRT: Record<PosterId, number> = { repartee: 0.25, discogs: 0.25, ranyc: 0.3, film: 0.7, comic: 0.65 };

/** paints one poster into the box (x, y, w, h); the box is cleared first so the torn edge is real transparency */
export function paintPoster(g: G, id: PosterId, x = 0, y = 0, w = PW, h = PH): void {
  g.save(); g.translate(x, y); g.scale(w / PW, h / PH); g.beginPath(); g.rect(0, 0, PW, PH); g.clip(); g.clearRect(0, 0, PW, PH);
  PAINT[id](g);
  wear(g, id, DIRT[id]);
  g.restore();
}
