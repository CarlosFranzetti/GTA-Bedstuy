/** INSIDE2: the paper and brass of Pistachio Arms. Nothing here names a person, a flat or a house number. */
import type { AtlasDef } from '../shops/atlas';

const paper = (lines: string[], ink: string, tilt = 0) => (g: CanvasRenderingContext2D, w: number, h: number): void => {
  g.fillStyle = '#e9e3cf'; g.fillRect(0, 0, w, h);
  g.fillStyle = 'rgba(120,100,60,0.12)'; g.fillRect(0, h * 0.62, w, h * 0.38);
  g.fillStyle = '#b9b39c'; g.fillRect(w * 0.4, 0, w * 0.2, h * 0.06); // tape
  g.save(); g.translate(w / 2, h / 2); g.rotate(tilt);
  g.fillStyle = ink; g.textAlign = 'center'; g.textBaseline = 'middle';
  lines.forEach((l, i) => { g.font = `${i ? Math.floor(h * 0.1) : Math.floor(h * 0.14)}px "Barlow Condensed", "Arial Narrow", sans-serif`; g.fillText(l, 0, (i - (lines.length - 1) / 2) * h * 0.145, w - 16); });
  g.restore();
};

export const ARMS_ATLAS: AtlasDef = {
  name: 'arms',
  panels: {
    note: { kind: 'art', w: 256, h: 256, paint: paper(['PLEASE HOLD THE DOOR SHUT', 'it does not shut itself', 'neither do I, after nine', 'thank you', '(whoever you are)'], '#232a55', -0.035) },
    board: { kind: 'art', w: 256, h: 256, paint: paper(['BUILDING NOTICE', 'Water off Tuesday 9 to 4.', 'Boiler man says it is fine.', 'Boiler says otherwise.', 'Roof: chairs are communal.', 'The cooler is not.'], '#2c2420') },
    bin: { kind: 'art', w: 192, h: 192, paint: paper(['TO THE PARCEL TAKER', 'it was cat litter', 'enjoy'], '#8a1f1f', 0.05) },
    menuA: { kind: 'sign', w: 192, h: 256, text: 'DRAGON|BURRITO|HALAL|since lunch', bg: '#b8342a', fg: '#fff3d0' },
    menuB: { kind: 'sign', w: 192, h: 256, text: 'NAPOLI|NAPOLEON|PIZZA|2 for 1-ish', bg: '#e8d9a0', fg: '#6b2a1a' },
    exit: { kind: 'sign', w: 256, h: 96, text: 'EXIT', bg: '#1d6b3a', fg: '#eafff0' },
    roof: { kind: 'sign', w: 384, h: 96, text: 'ROOF  -  DOOR STICKS', bg: '#d9a72a', fg: '#241c10' },
    buzzer: { kind: 'art', w: 192, h: 320, paint: (g, w, h) => {
      g.fillStyle = '#8f9396'; g.fillRect(0, 0, w, h); g.fillStyle = '#6d7174'; g.fillRect(8, 8, w - 16, h - 16);
      g.fillStyle = '#2b2e30'; for (let y = 22; y < 90; y += 10) g.fillRect(36, y, w - 72, 4); // the speaker
      for (let r = 0; r < 4; r++) for (let c = 0; c < 2; c++) {
        const x = 30 + c * 76, y = 116 + r * 46;
        g.fillStyle = '#d8dadb'; g.beginPath(); g.arc(x + 8, y + 12, 11, 0, 7); g.fill();
        g.fillStyle = r === 2 && c === 1 ? '#c9b98a' : '#e7e3d5'; g.fillRect(x + 24, y + 3, 32, 18); // blank slips, one retaped
      }
    } },
    mail: { kind: 'art', w: 384, h: 256, paint: (g, w, h) => {
      g.fillStyle = '#6e5a34'; g.fillRect(0, 0, w, h);
      for (let r = 0; r < 2; r++) for (let c = 0; c < 4; c++) {
        const x = 6 + c * 94, y = 6 + r * 124;
        g.fillStyle = (r + c) % 3 ? '#b59a5c' : '#a68a4e'; g.fillRect(x, y, 88, 118);
        g.fillStyle = '#d8c48a'; g.fillRect(x + 4, y + 4, 80, 6);
        g.fillStyle = '#4a3c20'; g.fillRect(x + 18, y + 22, 52, 7); g.beginPath(); g.arc(x + 44, y + 80, 8, 0, 7); g.fill();
        if (r === 1 && c === 2) { g.fillStyle = '#e9e3cf'; g.fillRect(x + 24, y + 16, 44, 30); } // a flyer stuck in the slot
      }
    } },
  },
};
