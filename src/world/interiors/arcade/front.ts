/**
 * ARCADEIN, ARCADE3: LOST QUARTER from the street, laid against the ground floor of the house already standing on the lot: a name in
 * neon with one tired letter, a blade sign with a giant coin that sticks out over the pavement, chasing bulbs (some dead), a cabinet
 * in the window running its attract screen, hand-painted glass, a sandwich board, a gumball machine, a coin ride of our own (the
 * Turbo Snail), bills and stickers, light on the pavement, and a painted shutter for the closed hours.
 * Local axes: x along the wall, y up, z out toward the pavement. All our own drawing and words.
 * ARCADE4: nothing hangs straight any more: the name has dropped at one end, the coin leans, a letter is dead, bulbs are gone.
 * One painted sheet, four draws at most: still things, lit things, moving lights, and the light on the ground (the shutter instead
 * of it when shut).
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Rng } from '@/core/Rng';
import { groundAt } from '@/world/Ground';
import marker from '../../../../arcade/fonts/permanent-marker.woff2?url';
import bungee from '../../../../arcade/fonts/bungee.woff2?url';
import { ARCADE_NAME } from '@/game/arcade/config';
import type { DoorDef } from '../defs';

export interface ArcadeFront { group: THREE.Group; setOpen(open: boolean, hour: number): void }

type G = CanvasRenderingContext2D;
export const FRONT_W = 6.4, FRONT_H = 3.3;

const HAND = '"Permanent Marker", "Comic Sans MS", cursive', TUBE = '"Bungee", "Arial Black", sans-serif';

async function fonts(): Promise<void> {
  if (typeof FontFace === 'undefined') return;
  await Promise.all(([['Permanent Marker', marker], ['Bungee', bungee]] as const).map(async ([name, url]) => {
    try { document.fonts.add(await new FontFace(name, `url(${url})`).load()); } catch { /* a system face instead */ }
  }));
}

export function buildArcadeFront(door: DoorDef): ArcadeFront {
  const group = new THREE.Group(); group.name = 'arcade-front';
  group.position.set(door.x, groundAt(door.x + door.outX, door.z + door.outZ), door.z);
  group.rotation.y = Math.atan2(door.outX, door.outZ);
  const rng = new Rng(1981);
  const AW = 2048, AH = 1024;
  type Rect = readonly [x: number, y: number, w: number, h: number];
  const canvas = typeof document === 'undefined' ? null : document.createElement('canvas');
  if (canvas) { canvas.width = AW; canvas.height = AH; }
  const sheet = canvas?.getContext('2d') ?? null;
  const map = canvas && sheet ? new THREE.CanvasTexture(canvas) : null;
  if (map) { map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4; }
  const painters: Array<() => void> = [];
  const tex = (r: Rect, paint: (g: G) => void): Rect => {
    const [x, y, w, h] = r;
    const draw = (): void => {
      if (!sheet || !map) return;
      sheet.save(); sheet.translate(x, y); sheet.beginPath(); sheet.rect(0, 0, w, h); sheet.clip(); sheet.clearRect(0, 0, w, h); paint(sheet); sheet.restore(); map.needsUpdate = true;
    };
    draw(); painters.push(draw);
    return r;
  };
  /** `g`'s picture mapped into `r` of the sheet (a little inside, so no neighbour bleeds in) */
  const into = (g: THREE.BufferGeometry, [x, y, w, h]: Rect): THREE.BufferGeometry => {
    const uv = g.getAttribute('uv') as THREE.BufferAttribute;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (x + 1 + uv.getX(i) * (w - 2)) / AW, 1 - (y + 1 + (1 - uv.getY(i)) * (h - 2)) / AH);
    return g;
  };
  const grime = (g: G, w: number, h: number, n: number): void => {
    for (let i = 0; i < n; i++) { g.globalAlpha = rng.range(0.05, 0.22); g.fillStyle = rng.chance(0.6) ? '#0b0806' : '#8a7a5c'; const x = rng.range(0, w), y = rng.range(0, h); g.fillRect(x, y, rng.range(2, 40), rng.range(2, 9)); if (rng.chance(0.2)) g.fillRect(x, y, rng.range(1, 3), rng.range(20, 90)); }
    g.globalAlpha = 1;
  };
  const words = (g: G, text: string, x: number, y: number, size: number, color: string, tilt = 0, max?: number, font = HAND): void => {
    g.save(); g.translate(x, y); g.rotate(tilt); g.fillStyle = color; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.font = `${size}px ${font}`; g.fillText(text, 0, 0, max); g.restore();
  };
  const disc = (g: G, x: number, y: number, r: number, color: string): void => { g.fillStyle = color; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };

  // plain colours for the things that have a shape of their own: a row of little squares
  const COLORS = ['#2a1f2e', '#ffffff', '#b02a24', '#d8a83a', '#2f8a58', '#1a161c', '#b9b3a4', '#e8e0c8', '#c2407a', '#3a8ac8', '#6a4a2a', '#9ac83a', '#8a4a22'] as const;
  tex([1110, 196, 160, 96], (g) => { COLORS.forEach((c, i) => { g.fillStyle = c; g.fillRect((i % 5) * 32, Math.floor(i / 5) * 32, 32, 32); }); });
  const solid = (g: THREE.BufferGeometry, color: (typeof COLORS)[number]): THREE.BufferGeometry => {
    const i = COLORS.indexOf(color), x = 1110 + (i % 5) * 32 + 16, y = 196 + Math.floor(i / 5) * 32 + 16;
    const uv = g.getAttribute('uv') as THREE.BufferAttribute;
    for (let k = 0; k < uv.count; k++) uv.setXY(k, x / AW, 1 - y / AH);
    return g.index ? g : withIndex(g);
  };
  /** merging wants every part indexed or none */
  const withIndex = (g: THREE.BufferGeometry): THREE.BufferGeometry => { g.setIndex(Array.from({ length: g.getAttribute('position').count }, (_, i) => i)); return g; };

  const dark: THREE.BufferGeometry[] = [], lit: THREE.BufferGeometry[] = [], shut: THREE.BufferGeometry[] = [];
  const plane = (to: THREE.BufferGeometry[], w: number, h: number, r: Rect, x: number, y: number, z: number): void => { to.push(into(new THREE.PlaneGeometry(w, h), r).translate(x, y, z)); };

  // ---- ARCADE4: how far things have slipped. The name hangs from its left end; the coin leans out of true on its top arm
  const SIGN_Y = 2.86, SIGN_TILT = -0.049, BLADE_TILT = 0.1;
  const BX = 3.05, BZ = 0.78, BY = 3.58;
  /** a thing made level (at the sign's own height and place) swung onto the crooked sign */
  const hung = <T extends THREE.BufferGeometry>(g: T): T => g.translate(0, -SIGN_Y, 0).rotateZ(SIGN_TILT).translate(0, SIGN_Y, 0) as T;
  const lean = <T extends THREE.BufferGeometry>(g: T): T => g.translate(0, -BY - 0.9, -0.3).rotateX(BLADE_TILT).translate(0, BY + 0.9, 0.3) as T;
  /** tape, rust and old paper on the sheet */
  const patch = (g: G, x: number, y: number, w: number, h: number, a: number, color: string): void => { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = color; g.fillRect(-w / 2, -h / 2, w, h); g.restore(); };
  const rust = (g: G, x: number, y: number, n: number, len: number): void => { for (let i = 0; i < n; i++) { g.globalAlpha = rng.range(0.25, 0.6); g.fillStyle = rng.chance(0.5) ? '#8a4a22' : '#5a2a10'; g.fillRect(x + rng.range(-12, 12), y, rng.range(2, 6), rng.range(8, len)); disc(g, x + rng.range(-16, 16), y + rng.range(-4, 6), rng.range(3, 8), g.fillStyle as string); } g.globalAlpha = 1; };
  const faded = (g: G, x: number, y: number, w: number, h: number): void => { const f = g.createLinearGradient(x, y, x + w, y + h); f.addColorStop(0, 'rgba(214,200,170,.34)'); f.addColorStop(0.55, 'rgba(214,200,170,.12)'); f.addColorStop(1, 'rgba(214,200,170,0)'); g.fillStyle = f; g.fillRect(x, y, w, h); };

  // ---- the painted-over ground floor, its brickwork and what people stuck on it
  dark.push(solid(new THREE.BoxGeometry(FRONT_W, FRONT_H, 0.16), '#2a1f2e').translate(0, FRONT_H / 2, 0.02));
  plane(dark, FRONT_W, FRONT_H, tex([0, 194, 640, 330], (g) => {
    g.fillStyle = '#342440'; g.fillRect(0, 0, 640, 330);
    g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 2;
    for (let y = 0; y < 330; y += 11) { g.beginPath(); g.moveTo(0, y); g.lineTo(640, y); g.stroke(); for (let x = (y / 11) % 2 ? 0 : 16; x < 640; x += 32) g.fillRect(x, y, 1, 11); }
    g.fillStyle = '#161018'; g.fillRect(0, 296, 640, 34);
    // bills pasted over bills, and stickers
    const bills = [['#e8e0c8', 'SKEE BALL', 'IS BACK'], ['#d8f04a', 'WE BUY', 'TOKENS (NO)'], ['#ff9ab8', 'PINBALL', 'WAKE'], ['#e8e0c8', 'LOST CAT', 'HAS HIGH SCORE']] as const;
    for (let i = 0; i < 9; i++) {
      const [c, a, b] = bills[i % 4], x = i < 5 ? 20 + rng.range(-6, 14) + (i % 2) * 24 : 596 + rng.range(-10, 14), y = i < 5 ? 130 + i * 34 : 90 + (i - 5) * 52;
      g.save(); g.translate(x, y); g.rotate(rng.range(-0.14, 0.14)); g.fillStyle = c; g.fillRect(-32, -22, 64, 46); words(g, a, 0, -2, 13, '#1c1612', 0, 60); words(g, b, 0, 15, 11, '#8a1c1c', 0, 60); g.restore();
    }
    for (let i = 0; i < 34; i++) { const x = rng.range(10, 630), y = rng.range(200, 292); g.save(); g.translate(x, y); g.rotate(rng.range(-0.5, 0.5)); g.fillStyle = COLORS[2 + rng.int(0, 9)]; if (i % 3) g.fillRect(-9, -5, 18, 10); else disc(g, 0, 0, 7, g.fillStyle as string); g.restore(); }
    // paint coming off in sheets, the old brick under it, and rust run down from the sign's screws
    for (const [x, y, n] of [[18, 60, 9], [600, 36, 12], [470, 270, 8], [130, 266, 7]] as const) for (let i = 0; i < n; i++) patch(g, x + rng.range(-20, 20), y + rng.range(-14, 14), rng.range(8, 30), rng.range(5, 16), rng.range(-0.5, 0.5), i % 3 ? '#7a4a38' : '#8a7a68');
    for (const x of [36, 600]) rust(g, x, 74, 10, 110);
    grime(g, 640, 330, 520);
  }), 0, FRONT_H / 2, 0.101);

  // ---- the window: a machine facing the street, the backs of others, and the painted glass
  const WIN_X = -1.85, WIN_Y = 1.45;
  plane(lit, 2.3, 1.62, tex([644, 194, 460, 324], (g) => {
    g.fillStyle = '#120a1e'; g.fillRect(0, 0, 460, 324);
    const glow = (x: number, y: number, r: number, c: string): void => { const f = g.createRadialGradient(x, y, 2, x, y, r); f.addColorStop(0, c); f.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = f; g.fillRect(x - r, y - r, r * 2, r * 2); };
    glow(80, 150, 160, 'rgba(160,110,255,.8)'); glow(390, 140, 170, 'rgba(255,90,160,.65)'); glow(230, 40, 200, 'rgba(226,240,196,.3)');
    for (const [x, w, c] of [[24, 78, '#ff8a1c'], [372, 66, '#4ab04a']] as const) { g.fillStyle = '#060408'; g.fillRect(x, 130, w, 194); g.fillStyle = c; g.fillRect(x + 7, 137, w - 14, 22); g.globalAlpha = 0.7; g.fillRect(x + 12, 172, w - 24, 46); g.globalAlpha = 1; }
    // the machine in the window (its screen is the moving part, laid over)
    g.fillStyle = '#c2407a'; g.beginPath(); g.moveTo(150, 324); g.lineTo(150, 72); g.lineTo(310, 72); g.lineTo(310, 324); g.fill();
    g.fillStyle = '#f2c230'; g.fillRect(158, 80, 144, 34); words(g, 'COIN GOBLIN', 230, 104, 21, '#2a0c14', 0, 136, TUBE);
    g.fillStyle = '#08060c'; g.fillRect(168, 122, 124, 128);
    g.fillStyle = '#2a1630'; g.fillRect(150, 254, 160, 30); disc(g, 190, 266, 9, '#e0342c'); disc(g, 236, 268, 7, '#38a8e8'); disc(g, 260, 268, 7, '#5ac25a');
    g.fillStyle = '#8a1c4a'; g.fillRect(162, 288, 136, 36);
    // glass, frame and the hand lettering
    g.fillStyle = 'rgba(200,220,255,.07)'; g.beginPath(); g.moveTo(30, 0); g.lineTo(110, 0); g.lineTo(20, 324); g.lineTo(-60, 324); g.fill();
    g.strokeStyle = '#5a4650'; g.lineWidth = 14; g.strokeRect(0, 0, 460, 324);
    words(g, 'TOKENS? NO.', 130, 44, 34, '#ffe9a8', -0.04, 230); words(g, 'QUARTERS.', 340, 56, 36, '#ffe9a8', 0.04, 200);
    words(g, '25c a go', 70, 108, 26, '#9ae8ff', -0.12); words(g, 'no refunds', 392, 112, 22, '#ff9ab8', 0.1);
    grime(g, 460, 324, 90);
  }), WIN_X, WIN_Y, 0.112);
  // a sill
  dark.push(solid(new THREE.BoxGeometry(2.45, 0.08, 0.14), '#6a4a2a').translate(WIN_X, WIN_Y - 0.85, 0.15));

  // ---- the door, at the spot the prompt measures from
  plane(lit, 1.12, 2.36, tex([0, 528, 224, 472], (g) => {
    g.fillStyle = '#2f6a52'; g.fillRect(0, 0, 224, 472); g.fillStyle = '#10140f'; g.fillRect(34, 36, 156, 170);
    g.fillStyle = 'rgba(255,120,190,.45)'; g.fillRect(34, 36, 156, 170);
    g.fillStyle = '#e8dcc0'; g.fillRect(56, 108, 112, 52); words(g, 'PULL', 112, 132, 24, '#8a1c1c'); words(g, '(push)', 112, 154, 22, '#8a1c1c');
    g.fillStyle = '#1f4636'; g.fillRect(34, 240, 156, 190); g.fillStyle = '#b8a060'; g.fillRect(186, 244, 20, 40);
    words(g, 'NO FOOD NO DRINK', 112, 300, 18, '#e8e0c8', -0.02, 150); words(g, 'ok some drink', 112, 326, 17, '#d8f04a', -0.05);
    for (let i = 0; i < 7; i++) { g.save(); g.translate(rng.range(50, 175), rng.range(350, 420)); g.rotate(rng.range(-0.4, 0.4)); g.fillStyle = COLORS[2 + rng.int(0, 9)]; g.fillRect(-12, -7, 24, 14); g.restore(); }
    grime(g, 224, 472, 130);
  }), 0, 1.18, 0.114);

  // ---- a board of old flyers, our own words
  dark.push(into(new THREE.PlaneGeometry(1.5, 1.24), tex([228, 528, 340, 280], (g) => {
    g.fillStyle = '#5a4632'; g.fillRect(0, 0, 340, 280);
    const paper = (x: number, y: number, a: number, w: number, h: number, c: string, lines: string[]): void => { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = c; g.fillRect(-w / 2, -h / 2, w, h); lines.forEach((l, i) => words(g, l, 0, -h / 2 + 30 + i * 26, 20, '#1c1612', 0, w - 8)); g.restore(); };
    paper(90, 90, -0.08, 140, 130, '#e8e0c8', ['HIGH SCORE', 'NIGHT', 'FRIDAYS', '(some)']);
    paper(245, 100, 0.06, 150, 150, '#d8f04a', ['NO GUM IN', 'THE SLOTS', 'WE MEAN IT', '- Dee']);
    paper(140, 215, 0.03, 200, 80, '#ff9ab8', ['LOST: ONE JOYSTICK', 'ASK INSIDE']);
    patch(g, 40, 30, 60, 16, -0.7, 'rgba(200,190,150,.85)'); patch(g, 306, 160, 44, 70, 0.3, '#b8ae94'); // half a flyer, torn
    faded(g, 0, 0, 340, 280);
    grime(g, 340, 280, 90);
  })).rotateZ(0.045).translate(1.75, 1.52, 0.112));
  // a crack across the window glass, held with brown tape
  plane(lit, 0.7, 0.36, tex([1284, 752, 256, 140], (g) => {
    g.fillStyle = '#140c1a'; g.fillRect(0, 0, 256, 140);
    g.strokeStyle = 'rgba(220,230,255,.8)'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, 130); g.lineTo(70, 92); g.lineTo(96, 100); g.lineTo(180, 44); g.lineTo(256, 8); g.moveTo(96, 100); g.lineTo(140, 138); g.moveTo(180, 44); g.lineTo(166, 4); g.stroke();
    patch(g, 92, 96, 130, 30, 0.5, '#a88a5a'); patch(g, 184, 46, 110, 26, -0.9, '#98794c'); words(g, 'DONT LEAN', 130, 82, 24, '#2a1a10', -0.56, 150);
  }), WIN_X + 0.76, WIN_Y - 0.6, 0.119);

  // ---- the name, in neon tubes: fixed places for the letters, so one of them can be tired on its own
  const PITCH = 92, FIRST = 640 - (ARCADE_NAME.length * PITCH) / 2 + PITCH / 2, TIRED = Math.max(0, ARCADE_NAME.indexOf('Q'));
  const tube = (g: G, ch: string, x: number, color: string, on: boolean): void => {
    g.save(); g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `108px ${TUBE}`; g.lineJoin = 'round';
    if (on) { g.shadowColor = color; g.shadowBlur = 26; }
    g.strokeStyle = on ? color : '#4a3a40'; g.lineWidth = 9; g.strokeText(ch, x, 100, PITCH - 8);
    g.shadowBlur = 0; g.strokeStyle = on ? '#fff6e0' : '#4a2a3a'; g.lineWidth = 3; g.strokeText(ch, x, 100, PITCH - 8);
    g.restore();
  };
  const DEAD = 2; // the S of LOST has not lit since spring
  lit.push(hung(into(new THREE.PlaneGeometry(5.6, 0.83), tex([0, 0, 1280, 190], (g) => {
    g.fillStyle = '#140c1a'; g.fillRect(0, 0, 1280, 190); g.strokeStyle = '#6a4a2a'; g.lineWidth = 8; g.strokeRect(4, 4, 1272, 182);
    [...ARCADE_NAME].forEach((ch, i) => tube(g, ch, FIRST + i * PITCH, i < 4 ? '#ffb02c' : '#ff4a8a', i !== TIRED && i !== DEAD));
    for (const [x, s] of [[46, 1], [1234, -1]] as const) { disc(g, x, 95, 30, '#ffb02c'); words(g, '25', x, 108, 32, '#3a1c00', 0.1 * s, 50, TUBE); }
    // years of it: sun on the left half, rust under the screws, a split corner taped, a bill half scraped off
    faded(g, 8, 8, 700, 174);
    for (const x of [30, 380, 900, 1250]) rust(g, x, 12, 7, 70);
    g.strokeStyle = 'rgba(225,215,195,.65)'; g.lineWidth = 3; g.beginPath(); g.moveTo(1272, 40); g.lineTo(1200, 70); g.lineTo(1214, 104); g.lineTo(1150, 182); g.stroke();
    patch(g, 1240, 74, 90, 20, -0.7, 'rgba(150,148,140,.92)'); patch(g, 1228, 146, 84, 18, 0.35, 'rgba(160,158,150,.85)');
    patch(g, 92, 166, 120, 34, 0.08, '#cfc6ac'); words(g, 'WE BUY GO', 90, 172, 17, '#6a3a30', 0.08, 110);
    grime(g, 1280, 190, 200);
  })).translate(0, SIGN_Y, 0.14)));
  // its ironwork: a rusted bracket still holding at the left, the right one torn loose and swinging under its end
  dark.push(hung(solid(new THREE.BoxGeometry(0.09, 0.34, 0.06), '#8a4a22').translate(-2.72, SIGN_Y + 0.46, 0.12)));
  dark.push(hung(solid(new THREE.BoxGeometry(0.34, 0.05, 0.05), '#8a4a22').translate(-2.86, SIGN_Y + 0.6, 0.11)));
  dark.push(solid(new THREE.BoxGeometry(0.07, 0.38, 0.05), '#8a4a22').rotateZ(0.5).translate(2.72, SIGN_Y - 0.62, 0.13));
  // the cable that should be inside, sagging from the name to the coin, held up with a white zip tie
  const cable = (pts: ReadonlyArray<readonly [number, number, number]>): void => { dark.push(solid(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(([x, y, z]) => new THREE.Vector3(x, y, z))), 16, 0.014, 4), '#1a161c')); };
  cable([[2.6, SIGN_Y + 0.28, 0.16], [2.78, SIGN_Y - 0.22, 0.2], [2.98, SIGN_Y + 0.02, 0.24], [3.0, BY - 0.62, 0.27]]);
  dark.push(solid(new THREE.TorusGeometry(0.045, 0.008, 4, 10), '#e8e0c8').rotateY(Math.PI / 2).translate(2.99, SIGN_Y + 0.05, 0.245));
  dark.push(solid(new THREE.BoxGeometry(0.012, 0.11, 0.012), '#e8e0c8').rotateZ(-0.7).translate(3.03, SIGN_Y + 0.13, 0.255));

  // ---- the blade sign: a giant coin on a board that sticks out, readable from down the block
  const blade = tex([1284, 0, 256, 512], (g) => {
    g.fillStyle = '#1a0f24'; g.fillRect(0, 0, 256, 512); g.strokeStyle = '#ff4a8a'; g.lineWidth = 8; g.strokeRect(14, 14, 228, 484);
    disc(g, 128, 144, 108, '#a86a10'); disc(g, 128, 140, 104, '#ffc23a'); disc(g, 128, 140, 82, '#e89a1c'); disc(g, 128, 140, 76, '#ffcc4a');
    words(g, '25', 128, 170, 86, '#7a3c00', 0, 140, TUBE); words(g, 'CENTS', 128, 196, 20, '#7a3c00', 0, 100, TUBE);
    [...'ARCADE'].forEach((ch, i) => words(g, ch, i < 3 ? 70 + i * 58 : 70 + (i - 3) * 58, i < 3 ? 350 : 420, 62, '#9ae8ff', 0, 52, TUBE));
    words(g, 'still a quarter', 128, 472, 30, '#ffe9a8', -0.04, 200);
    faded(g, 14, 14, 228, 484);
    // the face is cracked across and somebody has taped it
    g.strokeStyle = 'rgba(20,12,10,.9)'; g.lineWidth = 4; g.beginPath(); g.moveTo(232, 40); g.lineTo(176, 108); g.lineTo(188, 140); g.lineTo(96, 214); g.lineTo(70, 262); g.moveTo(176, 108); g.lineTo(120, 92); g.moveTo(96, 214); g.lineTo(150, 250); g.stroke();
    g.strokeStyle = 'rgba(240,240,255,.6)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(229, 40); g.lineTo(173, 108); g.lineTo(185, 140); g.lineTo(93, 214); g.stroke();
    patch(g, 182, 116, 96, 24, 0.7, 'rgba(176,170,150,.88)'); patch(g, 100, 214, 84, 22, 0.55, 'rgba(176,170,150,.82)');
    patch(g, 206, 268, 58, 44, 0.18, '#d8cfb4'); words(g, 'YARD', 206, 264, 14, '#3a2a22', 0.18, 50); words(g, 'SALE', 204, 281, 14, '#3a2a22', 0.18, 50); patch(g, 208, 245, 24, 9, 0.18, 'rgba(230,220,170,.8)');
    for (const x of [24, 232]) rust(g, x, 20, 6, 90);
    grime(g, 256, 512, 130);
  });
  dark.push(lean(solid(new THREE.BoxGeometry(0.12, 2.0, 1.02), '#1a161c').translate(BX, BY, BZ)));
  dark.push(solid(new THREE.BoxGeometry(0.06, 0.06, 0.42), '#8a4a22').translate(BX, BY + 0.86, 0.24)); // the one arm it still hangs from
  dark.push(solid(new THREE.BoxGeometry(0.05, 0.05, 0.24), '#8a4a22').rotateX(0.7).translate(BX, BY - 0.9, 0.13)); // and the one that let go
  for (const s of [-1, 1]) lit.push(lean(into(new THREE.PlaneGeometry(0.98, 1.96), blade).rotateY((s * Math.PI) / 2).translate(BX + s * 0.062, BY, BZ)));

  // ---- on the pavement, close to the wall so the way stays clear: the Turbo Snail (ours), a gumball machine, a sandwich board
  const ball = (r: number, sx: number, sy: number, sz: number): THREE.BufferGeometry => new THREE.SphereGeometry(r, 10, 7).scale(sx, sy, sz);
  const SX = -2.45, SZ = 0.5;
  dark.push(solid(new THREE.BoxGeometry(1.05, 0.2, 0.52), '#3a8ac8').translate(SX, 0.1, SZ), solid(new THREE.BoxGeometry(1.0, 0.05, 0.48), '#d8a83a').translate(SX, 0.22, SZ));
  dark.push(solid(new THREE.CylinderGeometry(0.04, 0.05, 0.16, 8), '#b9b3a4').translate(SX, 0.32, SZ));
  dark.push(solid(ball(0.17, 2.5, 0.8, 1), '#9ac83a').translate(SX - 0.02, 0.5, SZ), solid(ball(0.14, 1, 1.45, 1), '#9ac83a').translate(SX + 0.36, 0.66, SZ));
  for (const s of [-1, 1]) dark.push(solid(new THREE.CylinderGeometry(0.018, 0.018, 0.2, 6), '#9ac83a').translate(SX + 0.38, 0.91, SZ + s * 0.07), solid(ball(0.05, 1, 1, 1), '#e8e0c8').translate(SX + 0.38, 1.03, SZ + s * 0.07), solid(ball(0.022, 1, 1, 1), '#1a161c').translate(SX + 0.422, 1.035, SZ + s * 0.07));
  const shell = tex([1804, 196, 200, 200], (g) => {
    g.fillStyle = '#c2407a'; g.fillRect(0, 0, 200, 200); g.strokeStyle = '#ffd23c'; g.lineWidth = 13; g.beginPath();
    for (let a = 0; a < 17; a += 0.15) { const r = a * 5.6, x = 100 + Math.cos(a) * r, y = 100 + Math.sin(a) * r; if (a === 0) g.moveTo(x, y); else g.lineTo(x, y); } g.stroke(); grime(g, 200, 200, 30);
  });
  dark.push(solid(new THREE.CylinderGeometry(0.3, 0.3, 0.24, 14).rotateX(Math.PI / 2), '#c2407a').translate(SX - 0.14, 0.8, SZ));
  for (const s of [-1, 1]) dark.push(into(new THREE.CircleGeometry(0.3, 14), shell).rotateY(s > 0 ? 0 : Math.PI).translate(SX - 0.14, 0.8, SZ + s * 0.122));
  plane(dark, 0.62, 0.15, tex([1284, 684, 256, 62], (g) => { g.fillStyle = '#e8e0c8'; g.fillRect(0, 0, 256, 62); words(g, 'TURBO SNAIL 25c', 128, 40, 27, '#8a1c1c', -0.02, 244); }), SX, 0.11, SZ + 0.262);
  const GX = 0.95, GZ = 0.34;
  dark.push(solid(new THREE.CylinderGeometry(0.15, 0.18, 0.05, 12), '#b02a24').translate(GX, 0.025, GZ), solid(new THREE.CylinderGeometry(0.03, 0.03, 0.72, 8), '#b9b3a4').translate(GX, 0.41, GZ), solid(new THREE.CylinderGeometry(0.12, 0.14, 0.18, 10), '#b02a24').translate(GX, 0.85, GZ), solid(new THREE.CylinderGeometry(0.07, 0.09, 0.05, 10), '#b02a24').translate(GX, 1.28, GZ));
  dark.push(into(ball(0.165, 1, 1, 1), tex([1544, 540, 200, 120], (g) => { g.fillStyle = '#9ab8c8'; g.fillRect(0, 0, 200, 120); for (let i = 0; i < 150; i++) disc(g, rng.range(0, 200), rng.range(45, 120), rng.range(5, 8), ['#e0342c', '#f2c230', '#38a8e8', '#5ac25a', '#e87ac0'][i % 5]); })).translate(GX, 1.1, GZ));
  const board = tex([1544, 196, 256, 340], (g) => {
    g.fillStyle = '#6a4a2a'; g.fillRect(0, 0, 256, 340); g.fillStyle = '#1e2420'; g.fillRect(16, 16, 224, 308);
    words(g, 'TODAY:', 128, 62, 38, '#e8e0c8', -0.04); words(g, 'lose to a', 128, 116, 34, '#ffd23c', 0.02, 200); words(g, 'CHILD\'S GAME', 128, 164, 36, '#ffd23c', -0.02, 210);
    words(g, 'AC broken', 128, 224, 30, '#9ae8ff', 0.03); words(g, 'vibes working', 128, 262, 30, '#ff9ab8', -0.03, 200); words(g, 'come in ->', 128, 306, 30, '#e8e0c8');
    grime(g, 256, 340, 60);
  });
  const AX = 1.9, AZ = 0.55;
  for (const s of [1, -1]) {
    dark.push(into(new THREE.PlaneGeometry(0.56, 0.78), board).rotateX(-0.24).rotateY(s > 0 ? 0.09 : Math.PI + 0.09).rotateZ(-0.03).translate(AX, 0.4, AZ + s * 0.095));
  }

  // ---- the shutter, down outside the hours, with our own mural on it
  plane(shut, 5.9, 2.4, tex([572, 528, 590, 240], (g) => {
    for (let y = 0; y < 240; y += 14) { g.fillStyle = '#55506a'; g.fillRect(0, y, 590, 14); g.fillStyle = '#6e6888'; g.fillRect(0, y + 2, 590, 4); g.fillStyle = '#332f46'; g.fillRect(0, y + 11, 590, 3); }
    // a quarter with legs running off with the last of somebody's evening
    disc(g, 108, 112, 66, '#7a7468'); disc(g, 108, 108, 62, '#d8d4c4'); disc(g, 108, 108, 50, '#c0bcac');
    disc(g, 90, 94, 9, '#141018'); disc(g, 130, 94, 9, '#141018'); g.strokeStyle = '#141018'; g.lineWidth = 7; g.lineCap = 'round';
    g.beginPath(); g.arc(110, 118, 24, 0.2, 2.9); g.stroke();
    g.beginPath(); g.moveTo(88, 168); g.lineTo(62, 206); g.lineTo(40, 204); g.moveTo(128, 168); g.lineTo(150, 196); g.lineTo(176, 190); g.moveTo(48, 116); g.lineTo(14, 92); g.stroke();
    words(g, 'GONE HOME', 384, 74, 54, '#ffd23c', -0.04, 360); words(g, 'so should you', 396, 120, 34, '#ff9ab8', 0.02, 320);
    words(g, 'OPEN 12 NOON TO 2 AM', 388, 176, 30, '#efe6cc', -0.01, 380); words(g, 'no, we do not have change at this hour', 388, 212, 20, '#efe6cc', 0, 390);
    grime(g, 590, 240, 240);
  }), 0, 1.2, 0.2);

  // ---- bulbs, the tired letter and the attract screen: one mesh, moved by its colours and picture places
  const WHITE = [1110 + 32 + 16, 196 + 16] as const;
  const screens = [0, 1].map((f) => tex([1284 + f * 132, 516, 128, 160], (g) => {
    g.fillStyle = '#0a0620'; g.fillRect(0, 0, 128, 160);
    for (let i = 0; i < 26; i++) { g.fillStyle = '#fff'; g.fillRect(rng.range(0, 126), rng.range(0, 158), 2, 2); }
    // the goblin of the name, and what he wants
    const x = f ? 52 : 76, y = 74;
    disc(g, x, y, 24, '#5ac25a'); g.fillStyle = '#5ac25a'; g.beginPath(); g.moveTo(x - 20, y - 8); g.lineTo(x - 44, y - 22); g.lineTo(x - 18, y + 8); g.moveTo(x + 20, y - 8); g.lineTo(x + 44, y - 22); g.lineTo(x + 18, y + 8); g.fill();
    disc(g, x - 8, y - 5, 5, '#141018'); disc(g, x + 8, y - 5, 5, '#141018'); g.fillStyle = '#141018'; g.fillRect(x - 11, y + 8, 22, f ? 10 : 3);
    disc(g, f ? 104 : 24, 112, 12, '#ffcc4a'); words(g, f ? 'INSERT COIN' : 'FEED ME', 64, 146, 15, '#ffd23c', 0, 120, TUBE); words(g, 'HI 002450', 64, 20, 12, '#9ae8ff', 0, 120, TUBE);
  }));
  const tired = tex([1548, 676, 120, 190], (g) => { tube(g, ARCADE_NAME[TIRED], 60, '#ff4a8a', true); });
  const bits: THREE.BufferGeometry[] = [], bulbStart: number[] = [], bulbDead: boolean[] = [];
  let verts = 0;
  const add = (g: THREE.BufferGeometry): number => { const at = verts; if (!g.index) withIndex(g); bits.push(g); verts += g.getAttribute('position').count; return at; };
  const bulb = (x: number, y: number, z: number, swing: <T extends THREE.BufferGeometry>(g: T) => T): void => {
    if (rng.chance(0.14)) return; // gone: broken or borrowed
    const g = new THREE.OctahedronGeometry(0.035);
    const uv = g.getAttribute('uv') as THREE.BufferAttribute;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, WHITE[0] / AW, 1 - WHITE[1] / AH);
    bulbStart.push(add(swing(g.translate(x, y, z)))); bulbDead.push(rng.chance(0.15));
  };
  const loop = (w: number, h: number, gap: number, at: (u: number, v: number) => void): void => {
    const nx = Math.round(w / gap), ny = Math.round(h / gap);
    for (let i = 0; i < nx; i++) at(-w / 2 + (i * w) / nx, h / 2);
    for (let i = 0; i < ny; i++) at(w / 2, h / 2 - (i * h) / ny);
    for (let i = 0; i < nx; i++) at(w / 2 - (i * w) / nx, -h / 2);
    for (let i = 0; i < ny; i++) at(-w / 2, -h / 2 + (i * h) / ny);
  };
  loop(5.72, 0.95, 0.19, (u, v) => bulb(u, SIGN_Y + v, 0.16, hung));
  for (const s of [-1, 1]) loop(1.0, 2.0, 0.17, (u, v) => bulb(BX + s * 0.085, BY + v, BZ + u * s, lean));
  const bulbsEnd = verts;
  const letterAt = add(hung(into(new THREE.PlaneGeometry((120 / 1280) * 5.6, 0.83), tired).translate((FIRST + TIRED * PITCH - 640) / 1280 * 5.6, SIGN_Y, 0.146)));
  const screen = new THREE.PlaneGeometry((124 / 460) * 2.3, (128 / 324) * 1.62);
  const screenAt = add(into(screen, screens[0]).translate(WIN_X, WIN_Y + (162 - 186) / 324 * 1.62, 0.118));

  // ---- what the window and the door throw on the pavement at night
  const spillRect = tex([1680, 676, 320, 240], (g) => {
    g.fillStyle = '#000'; g.fillRect(0, 0, 320, 240);
    for (const [x, r, c] of [[95, 130, 'rgba(170,90,255,.55)'], [160, 120, 'rgba(255,100,180,.45)'], [235, 90, 'rgba(255,190,90,.3)']] as const) { g.save(); g.translate(x, 0); g.scale(0.75, 1); const f = g.createRadialGradient(0, 0, 4, 0, 0, r * 1.4); f.addColorStop(0, c); f.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = f; g.fillRect(-220, 0, 440, 240); g.restore(); }
  });

  const made = (parts: THREE.BufferGeometry[], material: THREE.Material): THREE.Mesh => {
    const geo = mergeGeometries(parts)!;
    for (const p of parts) p.dispose();
    const o = new THREE.Mesh(geo, material); group.add(o); return o;
  };
  const std = (glow: boolean): THREE.MeshStandardMaterial => {
    const m = new THREE.MeshStandardMaterial({ map, color: map ? '#ffffff' : '#2e2233', roughness: 0.88 });
    if (glow) { m.emissive = new THREE.Color('#ffffff'); m.emissiveMap = map; }
    return m;
  };
  made(dark, std(false)).receiveShadow = true;
  const glowing = made(lit, std(true)).material as THREE.MeshStandardMaterial;
  const colors = new THREE.BufferAttribute(new Float32Array(verts * 3).fill(1), 3);
  const lights = made(bits, new THREE.MeshBasicMaterial({ map, alphaTest: 0.4, toneMapped: false }));
  lights.name = 'arcade-lights';
  lights.geometry.setAttribute('color', colors);
  (lights.material as THREE.MeshBasicMaterial).vertexColors = true;
  const spill = made([into(new THREE.PlaneGeometry(5.2, 2.4), spillRect).rotateX(-Math.PI / 2).translate(-0.6, 0.02, 1.3)],
    new THREE.MeshBasicMaterial({ map, color: '#ffffff', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
  spill.visible = false;
  const shutter = made(shut, std(false));
  shutter.visible = false;

  if (typeof document !== 'undefined') void fonts().then(() => { for (const draw of painters) draw(); });

  const paint = (from: number, to: number, r: number, g: number, b: number): void => { for (let i = from; i < to; i++) colors.setXYZ(i, r, g, b); };
  const screenUv = (frame: number): void => {
    const uv = lights.geometry.getAttribute('uv') as THREE.BufferAttribute, [x, y, w, h] = screens[frame];
    const base = [[0, 1], [1, 1], [0, 0], [1, 0]] as const; // the corners of a plane, in three's order
    base.forEach(([u, v], i) => uv.setXY(screenAt + i, (x + 1 + u * (w - 2)) / AW, 1 - (y + 1 + (1 - v) * (h - 2)) / AH));
    uv.needsUpdate = true;
  };
  let shown = -1;
  /** the lamps' step: seven a second */
  const animate = (open: boolean, t: number): void => {
    const step = Math.floor(t * 7), key = open ? step : -2;
    if (key === shown) return;
    shown = key;
    for (let n = 0; n < bulbStart.length; n++) {
      const from = bulbStart[n], to = n + 1 < bulbStart.length ? bulbStart[n + 1] : bulbsEnd;
      if (bulbDead[n] || !open) paint(from, to, 0.09, 0.07, 0.06);
      else if ((n + step) % 3 === 0) paint(from, to, 1.6, 1.25, 0.6);
      else paint(from, to, 0.5, 0.3, 0.12);
    }
    // the tired letter: mostly lit, then it stutters
    const tiredNow = open && !(step % 61 < 9 && step % 2 === 0) && step % 97 > 3;
    paint(letterAt, letterAt + 4, tiredNow ? 1.1 : 0.16, tiredNow ? 1.1 : 0.14, tiredNow ? 1.1 : 0.18);
    const k = open ? 1 : 0;
    paint(screenAt, screenAt + 4, k, k, k);
    screenUv(Math.floor(step / 5) % 2);
    colors.needsUpdate = true;
  };
  animate(true, 0);

  return {
    group,
    setOpen(open, hour) {
      shutter.visible = !open;
      const night = hour >= 19 || hour < 6 ? 1 : hour >= 17 ? (hour - 17) / 2 : 0;
      glowing.emissiveIntensity = open ? 0.22 + night * 0.95 : 0.06;
      spill.visible = open && night > 0;
      (spill.material as THREE.MeshBasicMaterial).color.setScalar(night);
      animate(open, typeof performance === 'undefined' ? 0 : performance.now() / 1000);
    },
  };
}
