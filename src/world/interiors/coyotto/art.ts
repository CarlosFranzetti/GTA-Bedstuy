/**
 * COYOTTOIN: everything painted in Coyotto's rooms, on one sheet. All of it is drawn here: the banner and the poster are for the
 * owner's own two apps (RA-NYC and Discogs Stream), made in their colours from his public repositories, no file of theirs used.
 */
import { neonCoyote } from '@/game/npc/crowd/coyottoFront';
import type { AtlasDef, Panel } from '../shops/atlas';

const art = (w: number, h: number, paint: (g: CanvasRenderingContext2D, w: number, h: number) => void): Panel => ({ kind: 'art', w, h, paint });
const seeded = (seed: number): (() => number) => { let s = seed * 977 + 13; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; };
const ANTON = '"Anton", Impact, "Arial Narrow", sans-serif', BARLOW = '"Barlow Condensed", "Arial Narrow", sans-serif';
const fit = (g: CanvasRenderingContext2D, t: string, x: number, y: number, maxW: number, px: number, family: string, weight = ''): void => {
  let s = px; g.font = `${weight} ${s}px ${family}`;
  while (s > 7 && g.measureText(t).width > maxW) { s--; g.font = `${weight} ${s}px ${family}`; }
  g.fillText(t, x, y);
};
/** creases, a torn corner and tape: paper that has hung in a bar for a while */
function wornPaper(g: CanvasRenderingContext2D, w: number, h: number, seed: number): void {
  const rnd = seeded(seed);
  for (let i = 0; i < 5; i++) { g.strokeStyle = `rgba(255,255,255,${(0.04 + rnd() * 0.05).toFixed(3)})`; g.lineWidth = 1 + rnd() * 2; g.beginPath(); g.moveTo(rnd() * w, 0); g.lineTo(rnd() * w, h); g.stroke(); }
  for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(20,12,6,${(rnd() * 0.22).toFixed(3)})`; g.beginPath(); g.arc(rnd() * w, rnd() * h, 2 + rnd() * rnd() * 16, 0, 7); g.fill(); }
  g.fillStyle = 'rgba(232,222,190,0.85)';
  for (const [x, y, a] of [[2, 2, 0.5], [w - 34, 3, -0.4], [4, h - 16, -0.3], [w - 36, h - 15, 0.45]]) { g.save(); g.translate(x + 16, y + 6); g.rotate(a); g.fillRect(-17, -6, 34, 12); g.restore(); }
}

export const COYOTTO_ATLAS: AtlasDef = {
  name: 'coyottoin',
  panels: {
    // ---- RA-NYC: a long cloth banner, the white block with the black letters, the app's line, cyan
    banner: art(640, 240, (g, w, h) => {
      g.fillStyle = '#08090a'; g.fillRect(0, 0, w, h);
      g.strokeStyle = '#19d3ea'; g.lineWidth = 5; g.strokeRect(9, 9, w - 18, h - 18);
      g.fillStyle = '#f2f4f5'; const bw = 196, bh = 118, bx = 34, by = 40;
      const rr = (g as unknown as { roundRect?: (x: number, y: number, w: number, h: number, r: number) => void }).roundRect;
      g.beginPath(); if (rr) rr.call(g, bx, by, bw, bh, 26); else g.rect(bx, by, bw, bh); g.fill();
      g.fillStyle = '#08090a'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.font = '700 92px Helvetica, Arial, sans-serif'; g.fillText('RA', bx + bw / 2, by + bh / 2 + 5);
      g.fillStyle = '#f2f4f5'; g.textAlign = 'left'; g.font = `120px ${ANTON}`; g.fillText('NYC', 256, 102);
      g.fillStyle = '#19d3ea'; g.fillRect(256, 164, 348, 4);
      g.fillStyle = '#19d3ea'; g.textAlign = 'center'; fit(g, 'EVERY PARTY IN NEW YORK, TONIGHT.', w / 2, 198, w - 70, 34, BARLOW, '600');
      // grommets, and the cloth's sag lines
      g.fillStyle = '#8d9294'; for (const [x, y] of [[20, 20], [w - 20, 20], [20, h - 20], [w - 20, h - 20], [w / 2, 16]]) { g.beginPath(); g.arc(x, y, 6, 0, 7); g.fill(); }
      wornPaper(g, w, h, 5);
    }),
    // ---- DISCOGS STREAM: a small poster, a record and the blue
    poster: art(256, 352, (g, w, h) => {
      g.fillStyle = '#11141a'; g.fillRect(0, 0, w, h);
      const cx = w / 2, cy = 132;
      g.fillStyle = '#05070a'; g.beginPath(); g.arc(cx, cy, 98, 0, 7); g.fill();
      g.strokeStyle = 'rgba(255,255,255,0.09)'; g.lineWidth = 1.2; for (let r = 44; r < 96; r += 6) { g.beginPath(); g.arc(cx, cy, r, 0, 7); g.stroke(); }
      g.fillStyle = '#0da2e7'; g.beginPath(); g.arc(cx, cy, 36, 0, 7); g.fill();
      g.fillStyle = '#11141a'; g.beginPath(); g.arc(cx, cy, 5, 0, 7); g.fill();
      // a play mark on the label
      g.fillStyle = '#eaf6ff'; g.beginPath(); g.moveTo(cx - 9, cy - 16); g.lineTo(cx + 17, cy); g.lineTo(cx - 9, cy + 16); g.closePath(); g.fill();
      g.fillStyle = '#eaf6ff'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.font = `58px ${ANTON}`; g.fillText('DISCOGS', cx, 262); g.fillStyle = '#0da2e7'; g.fillText('STREAM', cx, 316);
      g.fillStyle = '#eaf6ff'; fit(g, 'YOUR WHOLE CRATE, IN YOUR POCKET', cx, 22, w - 26, 19, BARLOW, '600');
      wornPaper(g, w, h, 9);
    }),
    // ---- the old neon coyote and his mirror ball, on the wall behind the bar
    neon: art(384, 288, (g, w, h) => { g.fillStyle = '#120a07'; g.fillRect(0, 0, w, h); neonCoyote(g, 12, 4, 0.76); }),
    // ---- the back bar: bottles against a mirror with the neon's colours in it
    bottles: art(256, 96, (g, w, h) => {
      const rnd = seeded(31);
      const m = g.createLinearGradient(0, 0, w, 0); m.addColorStop(0, '#3a2414'); m.addColorStop(0.35, '#7a4420'); m.addColorStop(0.55, '#2c3c4a'); m.addColorStop(0.8, '#6a2c48'); m.addColorStop(1, '#3a2414');
      g.fillStyle = m; g.fillRect(0, 0, w, h);
      for (let x = 3; x < w - 10;) {
        const bw = 11 + rnd() * 7, bh = 46 + rnd() * 40, hue = ['#3d5a2a', '#6a3a14', '#c9a24a', '#2a3f5a', '#7a1f24', '#d8d2c0', '#1d1a17'][Math.floor(rnd() * 7)];
        g.fillStyle = hue; g.fillRect(x, h - bh * 0.72, bw, bh * 0.72); g.fillRect(x + bw * 0.32, h - bh, bw * 0.36, bh * 0.3);
        g.fillStyle = 'rgba(240,232,208,0.85)'; g.fillRect(x + 1, h - bh * 0.5, bw - 2, bh * 0.2);
        g.fillStyle = 'rgba(255,170,90,0.5)'; g.fillRect(x + 1, h - bh * 0.7, 2, bh * 0.66); // the neon, in the glass
        x += bw + 2 + rnd() * 3;
      }
    }),
    wood: art(128, 128, (g, w, h) => {
      const rnd = seeded(3);
      for (let i = 0; i < 4; i++) { g.fillStyle = ['#4a2c18', '#54321b', '#432614', '#4e2f1a'][i]; g.fillRect(i * 32, 0, 32, h); g.fillStyle = 'rgba(0,0,0,0.4)'; g.fillRect(i * 32, 0, 1.5, h); }
      for (let i = 0; i < 90; i++) { g.strokeStyle = `rgba(${rnd() < 0.5 ? '20,10,4' : '120,80,44'},${(rnd() * 0.2).toFixed(3)})`; g.lineWidth = 1; const x = rnd() * w; g.beginPath(); g.moveTo(x, rnd() * h); g.lineTo(x + (rnd() - 0.5) * 3, rnd() * h); g.stroke(); }
    }),
    floor: art(128, 128, (g, w, h) => {
      const rnd = seeded(17);
      for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) { g.fillStyle = (r + c) % 2 ? '#2c2622' : '#6a5a48'; g.fillRect(c * 32, r * 32, 32, 32); }
      for (let i = 0; i < 160; i++) { g.fillStyle = `rgba(14,10,8,${(rnd() * 0.3).toFixed(3)})`; g.beginPath(); g.arc(rnd() * w, rnd() * h, 1 + rnd() * rnd() * 9, 0, 7); g.fill(); }
    }),
    // ---- the photobooth's lit sign, and a strip of somebody else's pictures taped to its side
    photo: art(256, 96, (g, w, h) => {
      g.fillStyle = '#f4e2a0'; g.fillRect(0, 0, w, h); g.fillStyle = '#c2302a'; g.fillRect(0, 0, w, 10); g.fillRect(0, h - 10, w, 10);
      g.fillStyle = '#c2302a'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `50px ${ANTON}`; g.fillText('PHOTOS', w / 2, 40);
      g.fillStyle = '#2a1c14'; fit(g, '4 POSES · NO REFUNDS · NO DIGNITY', w / 2, 74, w - 20, 17, BARLOW, '600');
    }),
    strip: art(64, 224, (g, w, h) => {
      g.fillStyle = '#ece6d6'; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 4; i++) {
        const y = 6 + i * 54; g.fillStyle = ['#5a6a7a', '#7a5a4a', '#4a6a5a', '#6a4a6a'][i]; g.fillRect(6, y, w - 12, 48);
        g.fillStyle = '#1c1612'; g.beginPath(); g.arc(w / 2 + (i - 1.5) * 4, y + 22, 11, 0, 7); g.fill(); g.fillRect(w / 2 - 15 + (i - 1.5) * 4, y + 34, 30, 14);
      }
    }),
    menu: art(160, 224, (g, w, h) => {
      g.fillStyle = '#1b201d'; g.fillRect(0, 0, w, h); g.strokeStyle = '#6b4a2c'; g.lineWidth = 8; g.strokeRect(4, 4, w - 8, h - 8);
      g.fillStyle = '#ece8da'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `30px ${ANTON}`; g.fillText('TONIGHT', w / 2, 34);
      g.font = `600 19px ${BARLOW}`;
      ['WELL DRINK 6', 'BEER + HUG 8', 'TOTS 5', 'WATER 0', 'DOG BISCUIT 0', '', 'DECKS ARE ON', 'THE BAR. ASK', 'NICELY.'].forEach((t, i) => g.fillText(t, w / 2, 66 + i * 17.5, w - 26));
    }),
    stick: art(128, 128, (g, w, h) => {
      g.clearRect(0, 0, w, h);
      const rnd = seeded(41);
      for (let i = 0; i < 9; i++) {
        g.save(); g.translate(16 + rnd() * 96, 16 + rnd() * 96); g.rotate((rnd() - 0.5) * 1.2);
        g.fillStyle = ['#e0332b', '#f4e2a0', '#19d3ea', '#f2f4f5', '#2fae4e', '#ff5fa8', '#f08a1c'][i % 7];
        if (i % 3 === 0) { g.beginPath(); g.arc(0, 0, 13, 0, 7); g.fill(); } else g.fillRect(-18, -9, 36, 18);
        g.fillStyle = '#14100c'; g.font = `600 11px ${BARLOW}`; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.fillText(['HOWL', 'B-SIDE', 'OK!', 'NO REQUESTS', 'TOTS', 'WAG', 'LATE', 'G TRAIN?', 'HI'][i], 0, 1, 32);
        g.restore();
      }
    }),
    // ---- the bathrooms
    tile: art(128, 128, (g, w, h) => {
      const rnd = seeded(23);
      g.fillStyle = '#3c3a36'; g.fillRect(0, 0, w, h);
      for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) { g.fillStyle = ['#c98a86', '#c2807c', '#d09690', '#b87a76'][Math.floor(rnd() * 4)]; g.fillRect(c * 32 + 1.5, r * 32 + 1.5, 29, 29); g.fillStyle = 'rgba(255,255,255,0.16)'; g.fillRect(c * 32 + 1.5, r * 32 + 1.5, 29, 3); }
    }),
    mirror: art(256, 128, (g, w, h) => {
      const m = g.createLinearGradient(0, 0, w, h); m.addColorStop(0, '#93a4a8'); m.addColorStop(0.5, '#c6d2d2'); m.addColorStop(1, '#7c8c92');
      g.fillStyle = m; g.fillRect(0, 0, w, h);
      g.strokeStyle = 'rgba(255,255,255,0.5)'; g.lineWidth = 3; for (const x of [40, 62, 190]) { g.beginPath(); g.moveTo(x, h); g.lineTo(x + 36, 0); g.stroke(); }
      g.fillStyle = '#c2407a'; g.font = `600 20px ${BARLOW}`; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.save(); g.translate(w * 0.72, h * 0.3); g.rotate(-0.12); g.fillText('YOU LOOK GREAT', 0, 0); g.fillText('GO DANCE', 0, 22); g.restore();
      g.strokeStyle = '#5a4630'; g.lineWidth = 8; g.strokeRect(4, 4, w - 8, h - 8);
    }),
    one: { kind: 'sign', w: 128, h: 48, text: 'ONE AT A TIME', bg: '#1d1a17', fg: '#f4e2a0' },
    many: { kind: 'sign', w: 128, h: 48, text: 'THE BIG ONE', bg: '#1d1a17', fg: '#ff9a3c' },
  },
};
