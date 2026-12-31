/**
 * COYOTTO2: the bar's street front as the owner described it (words only; docs/swarm/tasks/COYOTTO2.md). The walls behind it (dark
 * chocolate ground floor, raised brick bands, tan brick above, fire escape) are the facade kit's (facadeKit/coyotto2.ts). Here: the black
 * awning with its hand-lettered name, swoosh and star, big coloured bulbs, the black door in a worn wood frame, the small warm window with the
 * old neon coyote hanging inside it (again in the transom over the door),
 * our own stickers, gooseneck lamps, a low pipe railing, a chalkboard, a locked bike, a bare tree, a black hydrant and a concrete
 * forecourt. One mesh of coloured solids and one of painted quads (2 draws). Same interface as crowdFront.ts, which it replaces unless
 * built with `VITE_COYOTTO2=0`. Local axes: u along the wall (to the viewer's right), y up, d out from the wall.
 */
import * as THREE from 'three';
import { groundAt } from '@/world/Ground';
import { FACES, loadSignFonts } from '@/textures/painters/signFonts';
import type { buildFront } from './crowdFront';

export const COYOTTO2_ON: boolean = import.meta.env.VITE_COYOTTO2 !== '0';

const AW = 1024, AH = 512;
type Rect = readonly [x: number, y: number, w: number, h: number];
const R_SIGN: Rect = [0, 0, 1024, 200], R_WIN: Rect = [0, 204, 256, 256], R_CHALK: Rect = [260, 204, 192, 256], R_STICK: Rect = [456, 204, 128, 256], R_LAMP: Rect = [872, 204, 64, 64], R_TRAN: Rect = [600, 280, 384, 120];
const BULBS = ['#e0332b', '#2f6fe0', '#2fae4e', '#f08a1c'] as const;
const bulbRect = (i: number): Rect => [600 + i * 68, 204, 64, 64];

/** `neon` paints only what gives light (the emissive map); otherwise the whole picture */
function paint(c: CanvasRenderingContext2D, neon: boolean): void {
  c.clearRect(0, 0, AW, AH);
  if (neon) { c.fillStyle = '#000'; c.fillRect(0, 0, AW, AH); }
  // the awning cloth with the name written on it
  { const [x, y, w, h] = R_SIGN;
    if (!neon) { c.fillStyle = '#121113'; c.fillRect(x, y, w, h); c.strokeStyle = 'rgba(255,255,255,0.07)'; c.lineWidth = 3; for (let u = 128; u < w; u += 128) { c.beginPath(); c.moveTo(x + u, y); c.lineTo(x + u, y + h); c.stroke(); } }
    const ink = neon ? '#4a453c' : '#f4f1ea';
    c.fillStyle = ink; c.strokeStyle = ink; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.lineCap = 'round';
    c.save(); c.translate(x + w * 0.46, y + h * 0.66); c.rotate(-0.04);
    c.font = `${FACES.brush.weight} 150px ${FACES.brush.family}`; c.fillText('Coyotto', 0, 0, w * 0.62);
    c.restore();
    c.lineWidth = 9; c.beginPath(); c.moveTo(x + w * 0.2, y + h * 0.86); c.quadraticCurveTo(x + w * 0.48, y + h * 0.72, x + w * 0.76, y + h * 0.8); c.quadraticCurveTo(x + w * 0.6, y + h * 0.84, x + w * 0.42, y + h * 0.93); c.stroke();
    star(c, x + w * 0.82, y + h * 0.36, 36);
  }
  // the small window: a dim warm room, a few bottles, and the old neon coyote with his mirror ball hanging inside the glass
  { const [x, y, w, h] = R_WIN;
    const g = c.createRadialGradient(x + w * 0.5, y + h * 0.45, 8, x + w / 2, y + h / 2, w * 0.8);
    g.addColorStop(0, neon ? '#7a3c14' : '#7a4520'); g.addColorStop(0.6, neon ? '#3c1c0a' : '#43200f'); g.addColorStop(1, neon ? '#140802' : '#22100a');
    c.fillStyle = g; c.fillRect(x, y, w, h);
    c.fillStyle = neon ? '#0c0502' : '#1c0e08';
    for (let i = 0; i < 6; i++) { const bx = x + 22 + i * 38, bh = 20 + ((i * 29) % 18); c.fillRect(bx, y + h - 20 - bh, 16, bh); c.fillRect(bx + 5, y + h - 32 - bh, 6, 12); }
    c.fillRect(x, y + h - 20, w, 8);
    neonCoyote(c, x + 4, y + 30, 0.53);
  }
  // the transom over the door: the same sign, seen through it
  { const [x, y, w, h] = R_TRAN;
    c.fillStyle = neon ? '#1c0c04' : '#2a160c'; c.fillRect(x, y, w, h);
    neonCoyote(c, x + w / 2 - 78, y + 3, 0.31);
  }
  // the chalkboard: blue frame, chalk
  { const [x, y, w, h] = R_CHALK;
    if (!neon) {
      c.fillStyle = '#2456b0'; c.fillRect(x, y, w, h); c.fillStyle = '#1d2320'; c.fillRect(x + 14, y + 14, w - 28, h - 28);
      c.fillStyle = '#ece8da'; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.font = '700 34px "Barlow Condensed", sans-serif'; c.fillText('HOWDY', x + w / 2, y + 48);
      c.font = '600 24px "Barlow Condensed", sans-serif';
      ['WELL DRINK 6', 'BEER + HUG 8', 'TOTS 5', 'WATER 0', '', 'DJ AT TEN', '(TEN-ISH)'].forEach((t, i) => c.fillText(t, x + w / 2, y + 88 + i * 24, w - 36));
    }
  }
  // stickers of our own: a moon, a smiling sun, two invented words
  { const [x, y] = R_STICK;
    const sticker = (cx: number, cy: number, rx: number, ry: number, bg: string, fg: string, t: string, turn: number): void => {
      c.save(); c.translate(x + cx, y + cy); c.rotate(turn); c.fillStyle = bg; c.beginPath(); c.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2); c.fill();
      c.fillStyle = fg; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '900 24px "Barlow Condensed", sans-serif'; c.fillText(t, 0, 2, rx * 1.7); c.restore();
    };
    if (!neon) {
      sticker(40, 34, 34, 22, '#e8e2cf', '#15120e', 'NAP CLUB', -0.2); sticker(90, 80, 28, 28, '#e8b02c', '#15120e', ':)', 0.1);
      sticker(36, 126, 30, 18, '#d4387a', '#fff', 'ZOOB', 0.25); sticker(84, 170, 36, 20, '#2f8f5a', '#fff', 'DJ SOUP', -0.1);
      sticker(44, 214, 26, 26, '#2c64c0', '#fff', 'HOWL', 0.15);
    }
  }
  for (let i = 0; i < 5; i++) {
    const [x, y, w] = i < 4 ? bulbRect(i) : R_LAMP, col = i < 4 ? BULBS[i] : '#ffc870';
    const g = c.createRadialGradient(x + 32, y + 30, 2, x + 32, y + 32, w / 2);
    g.addColorStop(0, '#fffaf0'); g.addColorStop(0.35, col); g.addColorStop(1, col);
    c.fillStyle = g; c.beginPath(); c.arc(x + 32, y + 32, 31, 0, Math.PI * 2); c.fill();
  }
}

/**
 * The sign that used to fill the old saloon front's window (crowdFront.ts): our own coyote, sitting, nose up, howling at a mirror ball,
 * in bent tube. Drawn in a 470 by 380 space from (ox, oy) at scale `k`.
 */
export function neonCoyote(c: CanvasRenderingContext2D, ox: number, oy: number, k: number): void {
  c.save(); c.translate(ox, oy); c.scale(k, k); c.lineCap = 'round'; c.lineJoin = 'round';
  const tube = (color: string, width: number, path: () => void): void => {
    c.strokeStyle = color; c.globalAlpha = 0.35; c.lineWidth = width * 3; c.beginPath(); path(); c.stroke();
    c.globalAlpha = 1; c.lineWidth = width * 1.4; c.beginPath(); path(); c.stroke();
    c.strokeStyle = '#fff8ee'; c.lineWidth = width * 0.4; c.beginPath(); path(); c.stroke();
  };
  const m = (i: number, j: number): void => c.moveTo(i, j), l = (i: number, j: number): void => c.lineTo(i, j);
  const q = (i: number, j: number, u: number, v: number): void => c.quadraticCurveTo(i, j, u, v);
  tube('#ff9a3c', 8, () => {
    m(132, 292); q(120, 214, 188, 188); q(214, 172, 214, 140); l(186, 92); l(238, 122);
    q(268, 112, 312, 52); l(328, 62); l(290, 108); l(326, 104); q(312, 128, 268, 144);
    q(268, 200, 252, 238); l(256, 322); l(280, 326); l(276, 338); l(232, 338); l(228, 270);
    q(222, 286, 206, 296); q(216, 334, 204, 338); l(146, 338); l(128, 322); q(60, 352, 32, 300); q(24, 268, 56, 252); q(62, 304, 132, 292); c.closePath();
  });
  tube('#7fd8ff', 6, () => {
    const bx = 392, by = 116, r = 62;
    c.moveTo(bx + r, by); c.arc(bx, by, r, 0, Math.PI * 2);
    for (const t of [-0.55, 0, 0.55]) { m(bx - r * Math.cos(t), by + r * t); l(bx + r * Math.cos(t), by + r * t); }
    m(bx, by - r); l(bx, by + r); m(bx + r * 0.5, by); c.ellipse(bx, by, r * 0.5, r, 0, 0, Math.PI * 2);
    m(bx, by - r); l(bx, -10);
  });
  tube('#ff5fa8', 6, () => { for (const [i, j, r] of [[318, 76, 14], [458, 196, 18], [350, 236, 12], [70, 120, 16]] as const) { m(i - r, j); l(i + r, j); m(i, j - r); l(i, j + r); } });
  c.restore();
}

function star(c: CanvasRenderingContext2D, x: number, y: number, r: number): void {
  c.beginPath();
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, q = i % 2 ? r * 0.44 : r; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); }
  c.closePath(); c.fill();
}

/** Builds the front with its back on the wall at `wall` (a point on the wall face), facing `out`. */
export function buildCoyotto(wall: { x: number; z: number }, out: { x: number; z: number }): ReturnType<typeof buildFront> {
  const pos: number[] = [], nrm: number[] = [], col: number[] = [];
  const colour = new THREE.Color();
  const push = (g: THREE.BufferGeometry, hex: number): void => {
    const n = g.index ? g.toNonIndexed() : g;
    colour.setHex(hex);
    const p = n.getAttribute('position').array as Float32Array;
    for (let i = 0; i < p.length; i++) pos.push(p[i]);
    const q = n.getAttribute('normal').array as Float32Array;
    for (let i = 0; i < q.length; i++) nrm.push(q[i]);
    for (let i = 0; i < p.length / 3; i++) col.push(colour.r, colour.g, colour.b);
    if (n !== g) n.dispose();
    g.dispose();
  };
  const box = (u0: number, u1: number, y0: number, y1: number, d0: number, d1: number, hex: number): void => push(new THREE.BoxGeometry(u1 - u0, y1 - y0, d1 - d0).translate((u0 + u1) / 2, (y0 + y1) / 2, (d0 + d1) / 2), hex);
  const UP = new THREE.Vector3(0, 1, 0), q = new THREE.Quaternion(), dir = new THREE.Vector3();
  /** a round bar from a to b, r0 at a and r1 at b */
  const rod = (a: readonly [number, number, number], b: readonly [number, number, number], r0: number, hex: number, r1 = r0, sides = 5): void => {
    dir.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    const L = dir.length();
    q.setFromUnitVectors(UP, dir.normalize());
    push(new THREE.CylinderGeometry(r1, r0, L, sides, 1, r0 < 0.03).applyQuaternion(q).translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), hex);
  };
  const qp: number[] = [], qn: number[] = [], quv: number[] = [];
  /** a painted quad; `d` at the top, `d1` at the foot */
  const quad = (u0: number, u1: number, y0: number, y1: number, d: number, r: Rect, d1 = d): void => {
    const [x, y, w, h] = r, s0 = x / AW, s1 = (x + w) / AW, t0 = 1 - (y + h) / AH, t1 = 1 - y / AH;
    const v = [[u0, y0, d1, s0, t0], [u1, y0, d1, s1, t0], [u1, y1, d, s1, t1], [u0, y0, d1, s0, t0], [u1, y1, d, s1, t1], [u0, y1, d, s0, t1]];
    const ny = d1 - d, nz = y1 - y0, l = Math.hypot(ny, nz);
    for (const [a, b, e, s, t] of v) { qp.push(a, b, e); qn.push(0, ny / l, nz / l); quv.push(s, t); }
  };

  const BLACK = 0x17161a, WOOD = 0x8a6440, WORN = 0xa4825a, DOOR = 0x121113, PIPE = 0x141416, SILVER = 0xc8ccd0;
  // the forecourt: bare concrete in big slabs, from the wall to near the kerb
  for (let i = 0; i < 6; i++) for (let j = 0; j < 2; j++) box(-4.8 + i * 1.6 + 0.012, -3.2 + i * 1.6 - 0.012, -0.03, 0.012 + ((i + j) % 2) * 0.001, 0.02 + j * 1.6, 1.6 + j * 1.6, (i * 3 + j) % 4 ? 0x99968f : 0x8e8b85);
  // the awning: a black slope with the name on it, closed ends, a short valance with a scalloped foot
  const A = 3.2, TOP = 3.95, EDGE = 3.05, OUT = 0.9;
  quad(-A, A, EDGE, TOP, 0.05, R_SIGN, OUT);
  for (const s of [-1, 1]) { const u = s * A; const tri = new THREE.BufferGeometry(); const v = s < 0 ? [u, EDGE, 0, u, EDGE, OUT, u, TOP, 0.05] : [u, EDGE, OUT, u, EDGE, 0, u, TOP, 0.05]; tri.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); tri.computeVertexNormals(); push(tri, BLACK); }
  box(-A, A, EDGE - 0.22, EDGE, OUT - 0.03, OUT, BLACK);
  for (let u = -A; u < A - 0.01; u += 0.4) box(u + 0.08, u + 0.32, EDGE - 0.27, EDGE - 0.22, OUT - 0.03, OUT, BLACK);
  for (const u of [-A + 0.03, 0, A - 0.03]) rod([u, EDGE - 0.02, 0.02], [u, EDGE - 0.02, OUT - 0.02], 0.02, PIPE);
  // big coloured bulbs along the edge, on their wire
  for (let i = 0; i < 17; i++) {
    const u = -A + 0.05 + (i * (2 * A - 0.1)) / 16, y = EDGE - 0.3 - (i % 2) * 0.03;
    box(u - 0.025, u + 0.025, y + 0.06, y + 0.11, OUT - 0.01, OUT + 0.04, PIPE);
    quad(u - 0.075, u + 0.075, y - 0.1, y + 0.07, OUT + 0.05, bulbRect(i % 4));
  }
  // the door, deep in a worn wood frame: black leaf, two panels, a pull, a step
  for (const s of [-1, 1]) box(s * 0.56, s * 0.74, 0, 2.62, 0, 0.17, s < 0 ? WOOD : WORN);
  box(-0.74, 0.74, 2.46, 2.66, 0, 0.19, WOOD);
  box(-0.56, 0.56, 0, 2.02, 0, 0.055, DOOR);
  box(-0.56, 0.56, 2.02, 2.09, 0, 0.09, WOOD);
  quad(-0.56, 0.56, 2.09, 2.46, 0.05, R_TRAN);
  for (const [y0, y1] of [[0.25, 0.92], [1.15, 1.86]] as const) box(-0.4, 0.4, y0, y1, 0.055, 0.068, 0x1d1b1f);
  box(0.36, 0.42, 1.05, 1.28, 0.068, 0.12, 0xb59a5a);
  box(-0.8, 0.8, 0, 0.09, 0, 0.3, 0x6d6a66);
  quad(-0.735, -0.57, 0.75, 2.15, 0.175, R_STICK);
  // the small window, to the right of the door
  box(1.36, 2.34, 1.27, 1.35, 0, 0.14, WOOD); box(1.36, 2.34, 2.2, 2.3, 0, 0.12, WOOD);
  for (const u of [1.36, 2.26]) box(u, u + 0.08, 1.35, 2.2, 0, 0.11, WOOD);
  quad(1.44, 2.26, 1.35, 2.2, 0.06, R_WIN);
  // gooseneck lamps on the wall either side of the awning, and one over the window end
  for (const u of [-3.75, 3.75]) {
    box(u - 0.07, u + 0.07, 2.72, 2.88, 0, 0.05, PIPE);
    rod([u, 2.8, 0.04], [u, 3.1, 0.24], 0.022, PIPE); rod([u, 3.1, 0.24], [u, 3.02, 0.46], 0.022, PIPE);
    rod([u, 3.06, 0.46], [u, 2.86, 0.52], 0.04, PIPE, 0.17, 10);
    quad(u - 0.085, u + 0.085, 2.76, 2.9, 0.6, R_LAMP);
  }
  // the low black pipe railing left of the door
  for (const u of [-3.3, -2.3, -1.3]) rod([u, 0, 0.62], [u, 0.62, 0.62], 0.035, PIPE);
  rod([-3.36, 0.62, 0.62], [-1.24, 0.62, 0.62], 0.035, PIPE); rod([-3.3, 0.32, 0.62], [-1.3, 0.32, 0.62], 0.025, PIPE);
  // the road bike, locked to it
  { const D = 0.77, wheel = (u: number): void => { push(new THREE.TorusGeometry(0.33, 0.018, 4, 16).translate(u, 0.35, D), 0x141416); push(new THREE.TorusGeometry(0.3, 0.006, 3, 16).translate(u, 0.35, D), SILVER); for (let i = 0; i < 4; i++) { const a = (i * Math.PI) / 4; rod([u - Math.cos(a) * 0.3, 0.35 - Math.sin(a) * 0.3, D], [u + Math.cos(a) * 0.3, 0.35 + Math.sin(a) * 0.3, D], 0.004, SILVER, 0.004, 3); } };
    const F = 0xb8472e; wheel(-2.95); wheel(-1.9);
    const bb: [number, number, number] = [-2.48, 0.32, D], seat: [number, number, number] = [-2.62, 0.82, D], head: [number, number, number] = [-2.1, 0.78, D];
    for (const [a, b] of [[[-2.95, 0.35, D], bb], [[-2.95, 0.35, D], seat], [bb, seat], [bb, head], [seat, head], [head, [-1.9, 0.35, D]]] as Array<[[number, number, number], [number, number, number]]>) rod(a, b, 0.017, F);
    rod(seat, [-2.65, 0.93, D], 0.012, SILVER); box(-2.77, -2.54, 0.92, 0.96, D - 0.04, D + 0.04, BLACK);
    rod(head, [-2.06, 0.94, D], 0.012, SILVER); rod([-2.06, 0.94, D], [-1.92, 0.93, D], 0.016, BLACK); rod([-1.92, 0.93, D], [-1.94, 0.8, D], 0.016, BLACK);
    rod([-2.4, 0.45, D], [-2.3, 0.62, 0.62], 0.012, 0xd8b12c); }
  // the blue A-frame chalkboard: two boards leaning together
  quad(-1.12, -0.5, 0.04, 0.92, 0.5, R_CHALK, 0.72);
  for (const u of [-1.13, -0.49]) { rod([u, 0, 0.73], [u, 0.93, 0.49], 0.022, 0x2456b0); rod([u, 0, 0.27], [u, 0.93, 0.49], 0.022, 0x2456b0); }
  rod([-1.13, 0.93, 0.49], [-0.49, 0.93, 0.49], 0.022, 0x2456b0);
  // the bare street tree at the kerb, in its pit
  { const u = -4.3, D = 3.85, BARK = 0x4b4038;
    box(u - 0.55, u + 0.55, 0.004, 0.02, D - 0.55, D + 0.55, 0x2c241c);
    rod([u, 0, D], [u + 0.06, 2.4, D + 0.02], 0.13, BARK, 0.095, 7);
    const limb = (a: readonly [number, number, number], du: number, dy: number, dd: number, r: number, depth: number): void => {
      const b: [number, number, number] = [a[0] + du, a[1] + dy, a[2] + dd];
      rod(a, b, r, BARK, r * 0.55, depth > 1 ? 5 : 3);
      if (depth <= 0) return;
      limb(b, du * 0.35 + dd * 0.5, dy * 0.72, dd * 0.3 - du * 0.45, r * 0.55, depth - 1);
      limb(b, du * 0.55 - dd * 0.45, dy * 0.6, dd * 0.55 + du * 0.3, r * 0.5, depth - 1);
    };
    const t: [number, number, number] = [u + 0.06, 2.4, D + 0.02];
    limb(t, -0.8, 1.2, -0.3, 0.075, 3); limb(t, 0.75, 1.35, 0.2, 0.075, 3); limb(t, 0.05, 1.7, -0.55, 0.07, 3); limb(t, -0.1, 1.5, 0.45, 0.06, 2);
  }
  // the hydrant: black, with a silver cap
  { const u = 3.3, D = 3.9;
    rod([u, 0, D], [u, 0.08, D], 0.2, 0x131315, 0.2, 10); rod([u, 0.08, D], [u, 0.6, D], 0.14, 0x1a1a1d, 0.14, 10); rod([u, 0.6, D], [u, 0.66, D], 0.18, 0x1a1a1d, 0.18, 10);
    rod([u, 0.66, D], [u, 0.78, D], 0.15, SILVER, 0.1, 10); rod([u, 0.78, D], [u, 0.86, D], 0.035, SILVER, 0.035, 6);
    rod([u - 0.22, 0.44, D], [u + 0.22, 0.44, D], 0.065, SILVER, 0.065, 8); rod([u, 0.4, D], [u, 0.4, D - 0.24], 0.085, SILVER, 0.085, 8); }

  const geo = (p: number[], n: number[]): THREE.BufferGeometry => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); return g; };
  const solid = geo(pos, nrm); solid.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  const flat = geo(qp, qn); flat.setAttribute('uv', new THREE.Float32BufferAttribute(quv, 2));

  const textures: THREE.CanvasTexture[] = [];
  const tex = (neon: boolean): THREE.CanvasTexture | null => {
    if (typeof document === 'undefined') return null;
    const cv = document.createElement('canvas'); cv.width = AW; cv.height = AH;
    const c = cv.getContext('2d');
    if (!c) return null;
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    const draw = (): void => { paint(c, neon); t.needsUpdate = true; };
    draw(); void loadSignFonts().then(draw).catch(() => undefined);
    textures.push(t);
    return t;
  };
  const solidMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, metalness: 0, side: THREE.DoubleSide });
  const flatMat = new THREE.MeshStandardMaterial({ map: tex(false), emissiveMap: tex(true), emissive: '#ffffff', emissiveIntensity: 0.15, roughness: 0.75, alphaTest: 0.5, side: THREE.DoubleSide });
  const group = new THREE.Group(); group.name = 'coyotto';
  for (const [g, m] of [[solid, solidMat], [flat, flatMat]] as const) { const mesh = new THREE.Mesh(g, m); mesh.castShadow = false; mesh.receiveShadow = true; group.add(mesh); }
  group.position.set(wall.x, groundAt(wall.x + out.x, wall.z + out.z), wall.z);
  group.rotation.y = Math.atan2(out.x, out.z);
  return {
    group, triangles: (pos.length + qp.length) / 9,
    door: { x: wall.x + out.x * 0.9, z: wall.z + out.z * 0.9 },
    setNight: (k) => { flatMat.emissiveIntensity = 0.15 + k * 1.3; },
    dispose: () => { group.removeFromParent(); solid.dispose(); flat.dispose(); solidMat.dispose(); flatMat.dispose(); for (const t of textures) t.dispose(); },
  };
}

/** COYOTTOIN: a roll-down shutter over the door of a built front, down outside the bar's hours. Added only when the bar can be walked into (crowd.ts). */
export function addShutter(front: THREE.Object3D): THREE.Mesh {
  const shutter = new THREE.Mesh(new THREE.BoxGeometry(1.12, 2.04, 0.05).translate(0, 1.02, 0.085), new THREE.MeshStandardMaterial({ color: 0x5a5f63, roughness: 0.55, metalness: 0.5 }));
  shutter.name = 'coyotto-shutter'; shutter.visible = false; shutter.castShadow = false; front.add(shutter);
  return shutter;
}
