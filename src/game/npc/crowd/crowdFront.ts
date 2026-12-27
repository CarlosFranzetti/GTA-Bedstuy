/**
 * CROWD: the front of COYOTTO, a western saloon joke in our own drawing. Added against a wall that is already there, so it takes no world
 * file: one mesh of coloured boxes (boards, door, frames, bench, menu stand) and one mesh of painted quads (sign, two windows with a
 * neon coyote howling at a disco ball, swing doors and two small flags, the menu, the string bulbs). Two draws, under 2,000 triangles.
 * The door does not open. Local axes: u along the wall (to the viewer's right), y up, d out from the wall.
 */
import * as THREE from 'three';
import { groundAt } from '@/world/Ground';

export const SIGN_TEXT = 'COYOTTO';
const AW = 1024, AH = 1024;
type Rect = readonly [x: number, y: number, w: number, h: number];
const R_SIGN: Rect = [0, 0, 1024, 196], R_WINL: Rect = [0, 204, 508, 380], R_WINR: Rect = [516, 204, 508, 380], R_MENU: Rect = [0, 592, 256, 384], R_BULB: Rect = [270, 592, 64, 64];

/** `neon` paints only what gives light (the emissive map); otherwise the whole picture. */
function paint(c: CanvasRenderingContext2D, neon: boolean): void {
  c.clearRect(0, 0, AW, AH);
  if (neon) { c.fillStyle = '#000'; c.fillRect(0, 0, AW, AH); }
  const tube = (color: string, width: number, path: () => void): void => {
    c.lineCap = 'round'; c.lineJoin = 'round';
    c.strokeStyle = color; c.globalAlpha = 0.35; c.lineWidth = width * 2.6; c.beginPath(); path(); c.stroke();
    c.globalAlpha = 1; c.lineWidth = width; c.beginPath(); path(); c.stroke();
    c.strokeStyle = '#fff8ee'; c.lineWidth = width * 0.3; c.beginPath(); path(); c.stroke();
  };
  // the sign: cream letters on a dark stained board with a double rule
  { const [x, y, w, h] = R_SIGN;
    if (!neon) {
      c.fillStyle = '#3a1f16'; c.fillRect(x, y, w, h);
      c.strokeStyle = '#d9a441'; c.lineWidth = 7; c.strokeRect(x + 12, y + 12, w - 24, h - 24); c.lineWidth = 2; c.strokeRect(x + 26, y + 26, w - 52, h - 52);
    }
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '900 122px Anton, "Barlow Condensed", Impact, sans-serif';
    c.fillStyle = neon ? '#7a5418' : '#f6e2b0'; c.fillText(SIGN_TEXT, x + w / 2, y + h / 2 + 6, w - 190);
    for (const s of [90, w - 90]) { c.fillStyle = neon ? '#a0661c' : '#d9a441'; star(c, x + s, y + h / 2, 30); }
  }
  const pane = (r: Rect): void => {
    const [x, y, w, h] = r;
    const g = c.createLinearGradient(0, y, 0, y + h);
    if (neon) { g.addColorStop(0, '#2a1608'); g.addColorStop(1, '#4a2a10'); } else { g.addColorStop(0, '#2b1a1c'); g.addColorStop(1, '#6a3c22'); }
    c.fillStyle = g; c.fillRect(x, y, w, h);
  };
  // left window: the coyote, sitting, nose up, howling at a mirror ball
  { pane(R_WINL); const [x, y] = R_WINL;
    const m = (i: number, j: number): void => c.moveTo(x + i, y + j), l = (i: number, j: number): void => c.lineTo(x + i, y + j);
    const q = (i: number, j: number, k: number, n: number): void => c.quadraticCurveTo(x + i, y + j, x + k, y + n);
    const coyote = (): void => {
      m(132, 292);
      q(120, 214, 188, 188); q(214, 172, 214, 140);        // back and neck
      l(186, 92); l(238, 122);                             // ear
      q(268, 112, 312, 52); l(328, 62); l(290, 108);       // forehead, long muzzle raised
      l(326, 104); q(312, 128, 268, 144);                  // open jaw
      q(268, 200, 252, 238); l(256, 322); l(280, 326); l(276, 338); l(232, 338); l(228, 270); // chest, foreleg, paw
      q(222, 286, 206, 296); q(216, 334, 204, 338); l(146, 338); l(128, 322);    // haunch
      q(60, 352, 32, 300); q(24, 268, 56, 252); q(62, 304, 132, 292);             // bushy tail
      c.closePath();
    };
    c.beginPath(); coyote(); c.fillStyle = neon ? '#3a1c08' : 'rgba(255,140,50,0.22)'; c.fill();
    tube('#ff9a3c', 8, coyote);
    tube('#ff9a3c', 4, () => { m(234, 134); q(244, 128, 254, 132); m(154, 334); q(140, 282, 196, 266); });
    tube('#7fd8ff', 5, () => {
      const bx = x + 392, by = y + 116, r = 62;
      c.arc(bx, by, r, 0, Math.PI * 2);
      for (const k of [-0.55, 0, 0.55]) { c.moveTo(bx - r * Math.cos(k), by + r * k); c.lineTo(bx + r * Math.cos(k), by + r * k); c.moveTo(bx, by - r); c.ellipse(bx, by, Math.abs(r * Math.sin(k)) || 2, r, 0, -Math.PI / 2, k < 0 ? Math.PI / 2 : -Math.PI * 1.5, k > 0); }
      c.moveTo(bx, by - r); c.lineTo(bx, y + 8);
    });
    tube('#ff5fa8', 5, () => { for (const [i, j, k] of [[318, 76, 14], [458, 196, 18], [330, 186, 11], [452, 46, 12]] as const) { c.moveTo(x + i - k, y + j); c.lineTo(x + i + k, y + j); c.moveTo(x + i, y + j - k); c.lineTo(x + i, y + j + k); } });
  }
  // right window: the swing doors' shape against the light inside, and two small flags in the corner
  { pane(R_WINR); const [x, y] = R_WINR;
    for (const [left, dir] of [[92, 1], [416, -1]] as const) {
      const px = (i: number): number => x + left + dir * i;
      if (!neon) { c.fillStyle = '#4a2a14'; c.fillRect(px(0) - (dir > 0 ? 18 : 0), y + 20, 18, 344); }
      c.beginPath(); c.moveTo(px(0), y + 92); c.bezierCurveTo(px(44), y + 80, px(84), y + 176, px(146), y + 140); c.lineTo(px(146), y + 262); c.bezierCurveTo(px(96), y + 232, px(52), y + 292, px(0), y + 278); c.closePath();
      c.fillStyle = neon ? '#160c05' : '#a0662e'; c.fill();
      if (!neon) {
        c.strokeStyle = '#d99a56'; c.lineWidth = 8; c.stroke();
        c.strokeStyle = '#3c2010'; c.lineWidth = 9; for (let s = 164; s <= 232; s += 17) { c.beginPath(); c.moveTo(px(16), y + s); c.lineTo(px(130), y + s); c.stroke(); }
        c.fillStyle = '#2a1a10'; for (const hy of [112, 250]) c.fillRect(px(0) - 8, y + hy, 16, 22);
      }
    }
    const flag = (fx: number, stripes: readonly string[]): void => stripes.forEach((s, i) => { c.fillStyle = s; c.globalAlpha = neon ? 0.45 : 1; c.fillRect(x + fx, y + 316 + i * (48 / stripes.length), 72, 48 / stripes.length + 0.5); c.globalAlpha = 1; });
    flag(176, ['#d5302c', '#ee8424', '#f2d22e', '#2f9a48', '#2c64c0', '#7a3a9a']);
    flag(260, ['#5bc8f0', '#f4a8b8', '#f4f4f4', '#f4a8b8', '#5bc8f0']);
  }
  // the menu on its stand: chalk, short and ordinary
  { const [x, y, w, h] = R_MENU;
    if (!neon) {
      c.fillStyle = '#20241f'; c.fillRect(x, y, w, h); c.strokeStyle = '#8a6438'; c.lineWidth = 14; c.strokeRect(x + 7, y + 7, w - 14, h - 14);
      c.fillStyle = '#e9e4d4'; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.font = '700 40px "Barlow Condensed", sans-serif'; c.fillText('TONIGHT', x + w / 2, y + 56);
      c.font = '600 30px "Barlow Condensed", sans-serif';
      ['WELL DRINK  6', 'BEER + HUG  8', 'MOCKTAIL  7', 'TOTS  5', 'WATER  0', '', 'DJ AT TEN', '(TEN-ISH)'].forEach((t, i) => c.fillText(t, x + w / 2, y + 108 + i * 34));
    }
  }
  // one bulb
  { const [x, y, w] = R_BULB, g = c.createRadialGradient(x + 32, y + 32, 3, x + 32, y + 32, w / 2);
    g.addColorStop(0, '#fff6d8'); g.addColorStop(0.55, '#ffc860'); g.addColorStop(1, '#e8902c');
    c.fillStyle = g; c.beginPath(); c.arc(x + 32, y + 32, 30, 0, Math.PI * 2); c.fill();
  }
}

function star(c: CanvasRenderingContext2D, x: number, y: number, r: number): void {
  c.beginPath();
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * 0.44 : r; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); }
  c.closePath(); c.fill();
}

interface Built { group: THREE.Group; setNight(k: number): void; dispose(): void; triangles: number; door: { x: number; z: number } }

/** Builds the front with its back on the wall at `wall` (a point on the wall face), facing `out`. */
export function buildFront(wall: { x: number; z: number }, out: { x: number; z: number }): Built {
  const pos: number[] = [], nrm: number[] = [], col: number[] = [];
  const colour = new THREE.Color();
  const box = (u0: number, u1: number, y0: number, y1: number, d0: number, d1: number, hex: number, tilt = 0): void => {
    const g = new THREE.BoxGeometry(u1 - u0, y1 - y0, d1 - d0).toNonIndexed();
    if (tilt) g.rotateX(tilt);
    g.translate((u0 + u1) / 2, (y0 + y1) / 2, (d0 + d1) / 2);
    colour.setHex(hex);
    pos.push(...(g.getAttribute('position').array as Float32Array)); nrm.push(...(g.getAttribute('normal').array as Float32Array));
    for (let i = 0; i < g.getAttribute('position').count; i++) col.push(colour.r, colour.g, colour.b);
    g.dispose();
  };
  const qp: number[] = [], qn: number[] = [], quv: number[] = [];
  const quad = (u0: number, u1: number, y0: number, y1: number, d: number, r: Rect, d1 = d): void => {
    const [x, y, w, h] = r, s0 = x / AW, s1 = (x + w) / AW, t0 = 1 - (y + h) / AH, t1 = 1 - y / AH;
    const v = [[u0, y0, d1, s0, t0], [u1, y0, d1, s1, t0], [u1, y1, d, s1, t1], [u0, y0, d1, s0, t0], [u1, y1, d, s1, t1], [u0, y1, d, s0, t1]];
    const ny = d1 - d, nz = y1 - y0, l = Math.hypot(ny, nz);
    for (const [a, b, e, s, t] of v) { qp.push(a, b, e); qn.push(0, ny / l, nz / l); quv.push(s, t); }
  };

  const WOOD = 0x6e3a22, DARK = 0x44241a, TRIM = 0xb5813f, DOOR = 0x2c1712, IRON = 0x1e1d1c;
  // the boards and the stepped false front
  box(-3.2, 3.2, 0, 3.3, 0, 0.06, WOOD);
  for (let u = -3.2; u <= 3.19; u += 0.32) box(u - 0.009, u + 0.009, 0.14, 3.3, 0.06, 0.066, DARK);
  box(-3.2, 3.2, 0, 0.14, 0.06, 0.09, DARK);
  box(-3.26, 3.26, 3.3, 3.42, 0, 0.2, TRIM);
  box(-2.5, 2.5, 3.42, 4.3, 0, 0.08, DARK);
  box(-1.3, 1.3, 4.3, 4.52, 0, 0.08, DARK);
  box(-2.58, 2.58, 4.3, 4.36, 0, 0.13, TRIM); box(-1.36, 1.36, 4.52, 4.6, 0, 0.13, TRIM);
  for (const u of [-3.2, -0.82, 0.82, 3.2]) { box(u - 0.08, u + 0.08, 0, 3.3, 0.06, 0.16, DARK); box(u - 0.11, u + 0.11, 3.12, 3.3, 0.06, 0.19, TRIM); box(u - 0.11, u + 0.11, 0, 0.2, 0.06, 0.19, TRIM); }
  // window frames
  for (const [a, b] of [[-2.95, -1.02], [1.02, 2.95]] as const) {
    box(a - 0.07, b + 0.07, 0.83, 0.93, 0.06, 0.2, TRIM); box(a - 0.07, b + 0.07, 2.37, 2.45, 0.06, 0.14, TRIM);
    box(a - 0.07, a, 0.93, 2.37, 0.06, 0.14, TRIM); box(b, b + 0.07, 0.93, 2.37, 0.06, 0.14, TRIM);
  }
  // the door: shut, two panels, a round pull, a lamp over it
  box(-0.66, 0.66, 0, 2.5, 0.06, 0.085, TRIM); box(-0.56, 0.56, 0, 2.4, 0.085, 0.11, DOOR);
  for (const [y0, y1] of [[0.25, 1.05], [1.25, 2.15]] as const) for (const u of [-0.45, 0.07]) box(u, u + 0.38, y0, y1, 0.11, 0.122, DARK);
  box(0.34, 0.4, 1.08, 1.22, 0.11, 0.17, TRIM);
  box(-0.04, 0.04, 2.62, 2.66, 0.06, 0.3, IRON); box(-0.11, 0.11, 2.52, 2.62, 0.2, 0.4, IRON);
  // the bench under the left window
  box(-2.95, -1.05, 0.42, 0.48, 0.24, 0.66, 0x8a5a30);
  for (const u of [-2.85, -1.19]) { box(u, u + 0.08, 0, 0.42, 0.28, 0.34, IRON); box(u, u + 0.08, 0, 0.42, 0.56, 0.62, IRON); box(u, u + 0.08, 0.48, 0.86, 0.22, 0.27, IRON); }
  box(-2.95, -1.05, 0.62, 0.72, 0.2, 0.25, 0x8a5a30); box(-2.95, -1.05, 0.78, 0.86, 0.19, 0.24, 0x8a5a30);
  // the menu stand: two legs' worth of board leaning back
  box(1.08, 1.14, 0, 1.0, 0.56, 0.6, 0x8a6438); box(1.7, 1.76, 0, 1.0, 0.56, 0.6, 0x8a6438); box(1.12, 1.72, 0.2, 0.96, 0.5, 0.54, 0x3a2a1a);
  // string lights: a sagging wire in three swags
  const bulbs: Array<[number, number]> = [];
  for (let k = 0; k < 3; k++) {
    const u0 = -3.1 + k * 2.067, u1 = u0 + 2.066;
    for (let i = 0; i < 8; i++) {
      const t = (i + 0.5) / 8, u = u0 + (u1 - u0) * t, y = 3.1 - Math.sin(Math.PI * t) * 0.24;
      box(u - 0.135, u + 0.135, y - 0.006 + Math.cos(Math.PI * t) * -0.02, y + 0.006, 0.33, 0.34, IRON);
      bulbs.push([u, y - 0.055]);
    }
    box(u0 - 0.008, u0 + 0.008, 3.1, 3.12, 0.06, 0.34, IRON);
  }

  quad(-2.35, 2.35, 3.46, 4.36, 0.14, R_SIGN);
  quad(-2.95, -1.02, 0.93, 2.37, 0.075, R_WINL);
  quad(1.02, 2.95, 0.93, 2.37, 0.075, R_WINR);
  quad(1.14, 1.7, 0.14, 0.98, 0.63, R_MENU, 0.71);
  for (const [u, y] of bulbs) quad(u - 0.045, u + 0.045, y - 0.045, y + 0.045, 0.345, R_BULB);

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
    draw(); void document.fonts?.ready.then(draw);
    textures.push(t);
    return t;
  };
  const solidMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, metalness: 0 });
  const flatMat = new THREE.MeshStandardMaterial({ map: tex(false), emissiveMap: tex(true), emissive: '#ffffff', emissiveIntensity: 0.25, roughness: 0.8, alphaTest: 0.5 });
  const group = new THREE.Group(); group.name = 'coyotto';
  for (const [g, m] of [[solid, solidMat], [flat, flatMat]] as const) { const mesh = new THREE.Mesh(g, m); mesh.castShadow = false; mesh.receiveShadow = true; group.add(mesh); }
  group.position.set(wall.x, groundAt(wall.x + out.x, wall.z + out.z), wall.z);
  group.rotation.y = Math.atan2(out.x, out.z);
  return {
    group, triangles: (pos.length + qp.length) / 9,
    door: { x: wall.x + out.x * 0.9, z: wall.z + out.z * 0.9 },
    setNight: (k) => { flatMat.emissiveIntensity = 0.12 + k * 1.15; },
    dispose: () => { group.removeFromParent(); solid.dispose(); flat.dispose(); solidMat.dispose(); flatMat.dispose(); for (const t of textures) t.dispose(); },
  };
}
