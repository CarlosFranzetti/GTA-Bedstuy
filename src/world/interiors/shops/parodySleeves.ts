/**
 * POSTERS: twenty parody records for The Wax Museum's crates and wall. Invented artists, titles and labels; each name nods to
 * a real one by sound or pun. The "nods to" comments are a note for the owner (the artists are from the record catalogue of his own
 * game re:parteé). They are comments on purpose: a real name must not be in anything a player can read, the built code included
 * (REVIEW9). No audio, never sold. The covers are our own shapes and type (`paintParodySleeve`).
 */
import type { RecordDef } from '@/game/records';

export type SleeveArt = 'rings' | 'stripes' | 'blocks' | 'grid' | 'stencil' | 'wave' | 'sun' | 'sticker' | 'bolt' | 'dots';
export interface ParodySleeve extends RecordDef { art: SleeveArt }

const s = (n: number, artist: string, title: string, art: SleeveArt, a: string, b: string, label: string, year: number): ParodySleeve =>
  ({ id: `par-${n}`, artist, title, art, colors: [a, b], label, year, cat: `${label.split(' ')[0]} ${n}`, genre: 'odd', price: 0, bpm: 120, kind: 'procedural', sleeve: 'art' });

export const PARODY_SLEEVES: readonly ParodySleeve[] = [
  s(1, 'Carry Candlelight', 'Hammond at Dawn', 'rings', '#e8b23a', '#1c1712', 'Mad House Plants', 1992), // nods to Kerri Chandler
  s(2, 'Geoff Windmills', 'The Belt Sander', 'stencil', '#d8d8d4', '#111111', 'Axle Grease', 1996), // nods to Jeff Mills
  s(3, 'Algorithm Is Algorithm', 'Strings of Wi-Fi', 'grid', '#63d6ff', '#0b1330', 'Bathmat', 1987), // nods to Rhythim Is Rhythim
  s(4, 'Sedan 400', 'No Parking On Mars', 'stripes', '#e8402c', '#e9e4d6', 'Metroplop', 1985), // nods to Model 500
  s(5, 'Cybertoaster', 'Clear Crumbs', 'bolt', '#b8f23a', '#20242a', 'Phantasmal', 1983), // nods to Cybotron
  s(6, 'Basic Cable', 'Channel Nine', 'dots', '#8a9a92', '#16201c', 'Low Signal', 1994), // nods to Basic Channel
  s(7, 'Basement Reluctance', 'Riot Act, Politely', 'stencil', '#c23a2a', '#0d0d0f', 'Submerged', 1991), // nods to Underground Resistance
  s(8, 'Drenchiya', 'Wet Socks Of Atlantis', 'wave', '#2fc4b6', '#05253a', 'Tidal Basement', 1997), // nods to Drexciya
  s(9, 'Apex Sibling', 'Window Licker? No', 'blocks', '#f0e8d0', '#7a2a5a', 'Refill', 1999), // nods to Aphex Twin
  s(10, 'Craftfair', 'Trans-Bodega Express', 'stripes', '#111111', '#e8552c', 'Klang Klub', 1981), // nods to Kraftwerk
  s(11, 'The Bulb', 'Little Fluffy Bills', 'sun', '#ffb347', '#3a2a6a', 'Big Lamp', 1990), // nods to The Orb
  s(12, 'Mr. Thumbs', 'Can You Feel The Yam', 'sticker', '#3f7a4a', '#f2f0dc', 'Tracts', 1986), // nods to Mr. Fingers
  s(13, 'Interns At Lunch', 'Deep Inside The Fridge', 'blocks', '#1f4f9e', '#ffd23f', 'Loosely Rhythm', 1993), // nods to Masters At Work
  s(14, 'Dawna Autumn', 'I Feel Damp', 'sun', '#ff5f8f', '#2a0f3a', 'Cassa Blanket', 1977), // nods to Donna Summer
  s(15, 'Sheek', 'Good Grief', 'rings', '#e9e2cd', '#8a1f3d', 'Atlantish', 1979), // nods to Chic
  s(16, 'Frankie Elbows', 'Your Love (Returned)', 'dots', '#f6b45a', '#2b1d3a', 'Trousers', 1987), // nods to Frankie Knuckles
  s(17, 'Sheriff Jeffers', 'Move Your Sofa', 'bolt', '#ffd21f', '#2a1a10', 'Tracts', 1986), // nods to Marshall Jefferson
  s(18, 'Nothing But The Laundry', 'Missing (A Sock)', 'wave', '#cfe1ff', '#31456b', 'Blanco Rinse', 1995), // nods to Everything But The Girl
  s(19, 'XL Warm J', 'Mama Said Soup', 'sticker', '#b3261a', '#f4efdd', 'Def Jar', 1990), // nods to LL Cool J
  s(20, 'Robin Hoodie', 'Minimal Effort', 'grid', '#e6e6e2', '#c8502a', 'M-Plain', 1994), // nods to Robert Hood
];

const ANTON = 'Anton, Impact, "Arial Narrow", sans-serif';
const BARLOW = '"Barlow Condensed", "Arial Narrow", sans-serif';

/** the cover, in a w x h panel: a shape in the manner of that scene's sleeves, then the two names big enough to read */
export function paintParodySleeve(g: CanvasRenderingContext2D, w: number, h: number, r: ParodySleeve): void {
  const [a, b] = r.colors, U = w / 100;
  g.save(); g.scale(U, h / 100);
  const fill = (c: string, x: number, y: number, sw: number, sh: number): void => { g.fillStyle = c; g.fillRect(x, y, sw, sh); };
  const circle = (x: number, y: number, rad: number, c: string): void => { g.fillStyle = c; g.beginPath(); g.arc(x, y, rad, 0, Math.PI * 2); g.fill(); };
  const word = (t: string, x: number, y: number, px: number, c: string, font = ANTON, maxW = 92, align: CanvasTextAlign = 'center'): void => {
    g.fillStyle = c; g.textAlign = align; g.textBaseline = 'alphabetic'; g.font = `${font === BARLOW ? '700 ' : ''}${px}px ${font}`; g.fillText(t, x, y, maxW);
  };
  fill(b, 0, 0, 100, 100);
  /** where the names go: behind them the ground, so they read over any shape */
  let ink = a;
  switch (r.art) {
    case 'rings': for (let i = 6; i > 0; i--) circle(50, 63, i * 4.7, i % 2 ? b : a); break;
    case 'stripes': for (let i = 0; i < 6; i++) fill(a, 0, 38 + i * 10, 100, 9 - i * 1.3); break;
    case 'blocks': fill(a, 0, 34, 58, 40); fill('#e9e2cd', 58, 50, 42, 24); circle(74, 40, 11, a); fill(a, 40, 74, 34, 14); break;
    case 'grid': g.strokeStyle = a; g.lineWidth = 0.9; for (let i = 0; i <= 10; i++) { g.beginPath(); g.moveTo(i * 10, 38); g.lineTo(i * 16 - 30, 88); g.moveTo(0, 38 + i * i * 0.5); g.lineTo(100, 38 + i * i * 0.5); g.stroke(); } break;
    case 'stencil': circle(50, 58, 24, a); fill(b, 46, 30, 8, 60); fill(b, 20, 55, 60, 6); break;
    case 'wave': g.strokeStyle = a; g.lineWidth = 2.6; for (let j = 0; j < 6; j++) { g.beginPath(); for (let x = 0; x <= 100; x += 4) { const y = 42 + j * 8 + Math.sin(x / 9 + j * 1.3) * (2 + j * 0.7); if (x) g.lineTo(x, y); else g.moveTo(x, y); } g.stroke(); } break;
    case 'sun': circle(50, 68, 28, a); for (let i = 0; i < 5; i++) fill(b, 0, 68 + i * 6, 100, 1 + i * 0.8); break;
    case 'sticker': fill('#e6dfcb', 0, 0, 100, 100); circle(50, 63, 26, '#131114'); circle(50, 63, 10, a); circle(50, 63, 1.6, '#e6dfcb'); ink = '#141214'; break;
    case 'bolt': g.fillStyle = a; g.beginPath(); for (const [i, [x, y]] of ([[60, 36], [34, 66], [49, 66], [38, 91], [70, 57], [54, 57], [68, 36]] as const).entries()) { if (i) g.lineTo(x, y); else g.moveTo(x, y); } g.fill(); break;
    case 'dots': for (let y = 0; y < 6; y++) for (let x = 0; x < 9; x++) circle(10 + x * 10, 42 + y * 9, 1 + ((x + y) % 4) * 0.9, a); break;
  }
  word(r.artist.toUpperCase(), 50, 17, 15, ink === a && r.art === 'blocks' ? '#f4efdd' : ink);
  word(r.title, 50, 30, 11.5, ink, BARLOW);
  word(`${r.label ?? ''} · ${r.year ?? ''}`.toUpperCase(), 50, 97, 7, ink, BARLOW);
  g.restore();
}
