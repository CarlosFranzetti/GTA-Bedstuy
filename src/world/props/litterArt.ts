/**
 * TRASH: the one painted atlas (512 px, sixteen 128 px cells, about 1.4 MB on the card with its mips) and the low-polygon shapes of
 * every kind of litter. Every brand on it is invented. A shape is plain arrays in its own frame (origin on the ground under it);
 * litterMesh copies them into one buffer. Vertex colour multiplies the atlas.
 */
import * as THREE from 'three';
import { Rng } from '@/core/Rng';
import type { LitterKind } from './litterPlan';

export const CELLS = 4;
export const ATLAS_PX = 512;
/** atlas cell numbers */
const WHITE = 0, PLASTIC = 1, CARD = 2, NEWS = 3, PIZZA = 4, CHIPS = 5, CUP = 6, CAN = 7, SCRATCH = 8, RECEIPT = 9, LEAVES = 10, NAPKIN = 11, CRATE = 12, TICKING = 13, CLOTH = 14, CLEAR = 15;

/** Paint the atlas. Returns null where there is no canvas (tests): the mesh then draws in vertex colour alone. */
export function paintLitterAtlas(): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = ATLAS_PX;
  const g = canvas.getContext('2d');
  if (!g) return null;
  const S = ATLAS_PX / CELLS;
  const rng = new Rng('litter-atlas');
  const cell = (i: number, f: () => void): void => {
    g.save();
    g.translate((i % CELLS) * S, Math.floor(i / CELLS) * S);
    g.beginPath(); g.rect(0, 0, S, S); g.clip();
    f();
    g.restore();
  };
  const fill = (c: string, x = 0, y = 0, w = S, h = S): void => { g.fillStyle = c; g.fillRect(x, y, w, h); };
  const speck = (n: number, c: string, r: number): void => {
    g.fillStyle = c;
    for (let i = 0; i < n; i++) g.fillRect(rng.range(0, S), rng.range(0, S), rng.range(1, r), rng.range(1, r));
  };
  const word = (t: string, x: number, y: number, px: number, c: string): void => {
    g.fillStyle = c; g.font = `bold ${px}px sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, x, y);
  };
  const blob = (x: number, y: number, rx: number, ry: number, rot: number, c: string): void => {
    g.fillStyle = c; g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2); g.fill();
  };
  cell(WHITE, () => { fill('#ffffff'); speck(220, 'rgba(0,0,0,0.07)', 3); });
  cell(PLASTIC, () => {
    fill('#cfcfcf');
    for (let i = 0; i < 46; i++) {
      const x = rng.range(0, S), y = rng.range(0, S);
      g.strokeStyle = rng.chance(0.5) ? 'rgba(255,255,255,0.85)' : 'rgba(0,0,0,0.3)';
      g.lineWidth = rng.range(1, 3);
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + rng.range(-22, 22), y + rng.range(-30, 30)); g.lineTo(x + rng.range(-26, 26), y + rng.range(-34, 34)); g.stroke();
    }
  });
  cell(CARD, () => {
    fill('#b08a5a'); speck(500, 'rgba(60,40,20,0.18)', 3);
    for (let x = 4; x < S; x += 9) fill('rgba(90,62,34,0.14)', x, 0, 2, S);
    fill('#c9a97a', 0, S * 0.44, S, 13);
    word('THIS WAY UP', S * 0.5, S * 0.2, 13, '#5a3f22');
    word('MOONBOX MOVING', S * 0.5, S * 0.74, 11, '#5a3f22');
  });
  cell(NEWS, () => {
    fill('#d9d6cc'); word('THE BED STUY BUGLE', S / 2, 12, 11, '#1c1c1c');
    fill('#2a2a2a', 4, 20, S - 8, 2);
    fill('#8b8880', 6, 28, 54, 42);
    for (let y = 30; y < S - 6; y += 6) for (let c = 0; c < 2; c++) if (!(c === 0 && y < 74)) fill('rgba(40,40,40,0.55)', 6 + c * 62, y, rng.range(34, 54), 2);
  });
  cell(PIZZA, () => {
    fill('#e9e2d0'); speck(120, 'rgba(120,80,30,0.25)', 6);
    g.strokeStyle = '#b3261e'; g.lineWidth = 5; g.strokeRect(10, 10, S - 20, S - 20);
    word('SLICE', S / 2, 44, 24, '#b3261e'); word('SAINT', S / 2, 70, 24, '#b3261e'); word('hot and holy', S / 2, 96, 11, '#3a2a18');
    blob(96, 100, 13, 10, 0.4, 'rgba(150,100,30,0.3)');
  });
  cell(CHIPS, () => {
    fill('#f0b41c'); fill('#c7331f', 0, 0, S, 26); fill('#c7331f', 0, S - 24, S, 24);
    word('KRUNCH', S / 2, 52, 24, '#7a1210'); word('KOOP', S / 2, 78, 24, '#7a1210');
    for (let x = 0; x < S; x += 8) { fill('#d8d8d8', x, 0, 4, 7); fill('#d8d8d8', x, S - 7, 4, 7); }
  });
  cell(CUP, () => {
    fill('#f1eee6'); fill('#1f4f8c', 0, 34, S, 56);
    for (const x of [S * 0.25, S * 0.75]) { word('BODEGA', x, 52, 12, '#f1eee6'); word('BLUE', x, 70, 16, '#f1eee6'); }
    speck(60, 'rgba(110,70,30,0.35)', 4);
  });
  cell(CAN, () => {
    fill('#e8e8e8'); fill('#3a9a55', 0, 14, S, 100);
    for (const x of [S * 0.25, S * 0.75]) { word('FIZZ', x, 48, 20, '#f6f2d0'); word('ROY', x, 74, 22, '#f6f2d0'); }
    for (let x = 0; x < S; x += 16) fill('rgba(255,255,255,0.25)', x, 14, 4, 100);
  });
  cell(SCRATCH, () => {
    fill('#e85a8a'); word('LUCKY PIGEON', S / 2, 20, 14, '#fff7d0');
    for (let i = 0; i < 6; i++) { const x = 20 + (i % 3) * 34, y = 44 + Math.floor(i / 3) * 34; fill('#b9bcc0', x, y, 28, 26); if (rng.chance(0.6)) word('$', x + 14, y + 13, 16, '#2a6a2a'); }
    word('WIN BREAD FOR LIFE', S / 2, S - 12, 9, '#fff7d0');
  });
  cell(RECEIPT, () => {
    fill('#f3f2ec'); word('GOOD DAY DELI', S / 2, 12, 11, '#333');
    for (let y = 26; y < S - 14; y += 8) { fill('rgba(40,40,40,0.55)', 14, y, rng.range(30, 70), 2); fill('rgba(40,40,40,0.55)', 92, y, 22, 2); }
    word('THANK YOU', S / 2, S - 7, 9, '#333');
  });
  cell(LEAVES, () => {
    const c = ['#8a6a2a', '#a4742c', '#6d5a24', '#5d6b2a', '#96501f', '#7a4a1e'];
    for (let i = 0; i < 34; i++) {
      const a = rng.range(0, Math.PI * 2), r = Math.sqrt(rng.next()) * 52, x = S / 2 + Math.cos(a) * r, y = S / 2 + Math.sin(a) * r;
      const rot = rng.range(0, 6.3);
      blob(x, y, rng.range(7, 13), rng.range(3, 7), rot, rng.pick(c));
      g.strokeStyle = 'rgba(40,24,8,0.6)'; g.lineWidth = 1; g.beginPath(); g.moveTo(x - Math.cos(rot) * 11, y - Math.sin(rot) * 11); g.lineTo(x + Math.cos(rot) * 9, y + Math.sin(rot) * 9); g.stroke();
    }
  });
  cell(NAPKIN, () => {
    g.fillStyle = '#eceae2';
    g.beginPath();
    for (let i = 0; i < 11; i++) { const a = (i / 11) * Math.PI * 2, r = rng.range(36, 62); g.lineTo(S / 2 + Math.cos(a) * r, S / 2 + Math.sin(a) * r); }
    g.fill();
    g.strokeStyle = 'rgba(0,0,0,0.18)'; g.lineWidth = 2;
    for (let i = 0; i < 8; i++) { g.beginPath(); g.moveTo(rng.range(30, 98), rng.range(30, 98)); g.lineTo(rng.range(30, 98), rng.range(30, 98)); g.stroke(); }
    blob(70, 60, 9, 7, 1, 'rgba(150,90,30,0.4)');
  });
  cell(CRATE, () => {
    fill('#ffffff');
    g.globalCompositeOperation = 'destination-out';
    for (let y = 18; y < S - 30; y += 28) for (let x = 10; x < S - 20; x += 29) g.fillRect(x, y, 20, 19);
    g.globalCompositeOperation = 'source-over';
    fill('rgba(0,0,0,0.2)', 0, 8, S, 4); fill('rgba(0,0,0,0.2)', 0, S - 18, S, 4);
  });
  cell(TICKING, () => {
    fill('#d5cfc0');
    for (let x = 0; x < S; x += 12) fill('#7f8ba0', x, 0, 3, S);
    for (let y = 16; y < S; y += 32) for (let x = 14; x < S; x += 32) blob(x, y, 3, 3, 0, 'rgba(0,0,0,0.35)');
    blob(84, 48, 26, 18, 0.5, 'rgba(120,90,40,0.28)'); blob(40, 96, 16, 12, 1, 'rgba(100,80,40,0.22)');
  });
  cell(CLOTH, () => {
    fill('#c8c8c8'); speck(900, 'rgba(0,0,0,0.16)', 3); speck(500, 'rgba(255,255,255,0.18)', 3);
    g.strokeStyle = 'rgba(0,0,0,0.25)'; g.lineWidth = 2; g.strokeRect(6, 6, S - 12, S - 12);
  });
  cell(CLEAR, () => {
    fill('#aeb8b6');
    const c = ['#3a9a55', '#c7331f', '#1f4f8c', '#d9a21b', '#e9e9e9', '#8a5a2a'];
    for (let i = 0; i < 26; i++) blob(rng.range(8, S - 8), rng.range(30, S - 4), rng.range(8, 17), rng.range(4, 9), rng.range(0, 3.1), rng.pick(c));
    fill('rgba(205,214,212,0.3)');
    for (let i = 0; i < 24; i++) {
      g.strokeStyle = 'rgba(255,255,255,0.9)'; g.lineWidth = rng.range(1, 3);
      const x = rng.range(0, S), y = rng.range(0, S);
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + rng.range(-20, 20), y + rng.range(-30, 30)); g.stroke();
    }
  });
  return canvas;
}

// ---------------------------------------------------------------- shapes

export interface Shape { pos: Float32Array; nor: Float32Array; uv: Float32Array; col: Uint8Array; sway: Float32Array; tris: number }

const _c = new THREE.Color();

/** One piece: a geometry painted `hex`, its uv squeezed into atlas cell `cell` (or one texel of it when `texel`), swaying by `sway`. */
function part(geo: THREE.BufferGeometry, cell: number, hex: string, sway = 0, opts: { shadeBase?: number; texel?: boolean } = {}): THREE.BufferGeometry {
  const g = geo.index ? geo.toNonIndexed() : geo;
  if (g !== geo) geo.dispose();
  const n = g.getAttribute('position').count;
  const p = g.getAttribute('position') as THREE.BufferAttribute;
  const uv = g.getAttribute('uv') as THREE.BufferAttribute;
  const cx = (cell % CELLS) / CELLS, cy = 1 - (Math.floor(cell / CELLS) + 1) / CELLS, pad = 2 / ATLAS_PX, span = 1 / CELLS - 2 * pad;
  let top = 0;
  for (let i = 0; i < n; i++) top = Math.max(top, p.getY(i));
  const col = new Float32Array(n * 3), sw = new Float32Array(n);
  _c.set(hex);
  for (let i = 0; i < n; i++) {
    const u = opts.texel ? 0.5 : uv.getX(i), v = opts.texel ? 0.5 : uv.getY(i);
    uv.setXY(i, cx + pad + Math.min(1, Math.max(0, u)) * span, cy + pad + Math.min(1, Math.max(0, v)) * span);
    // darker toward the ground: stands in for the shade under a bag
    const k = opts.shadeBase !== undefined && top > 0 ? opts.shadeBase + (1 - opts.shadeBase) * Math.min(1, Math.max(0, p.getY(i)) / (top * 0.7)) : 1;
    col[i * 3] = _c.r * k; col[i * 3 + 1] = _c.g * k; col[i * 3 + 2] = _c.b * k;
    sw[i] = sway;
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setAttribute('sway', new THREE.BufferAttribute(sw, 1));
  return g;
}

function bake(parts: THREE.BufferGeometry[]): Shape {
  let n = 0;
  for (const g of parts) n += g.getAttribute('position').count;
  const s: Shape = { pos: new Float32Array(n * 3), nor: new Float32Array(n * 3), uv: new Float32Array(n * 2), col: new Uint8Array(n * 4), sway: new Float32Array(n), tris: n / 3 };
  let o = 0;
  for (const g of parts) {
    const c = g.getAttribute('color').array as Float32Array, m = g.getAttribute('position').count;
    s.pos.set(g.getAttribute('position').array as Float32Array, o * 3);
    s.nor.set(g.getAttribute('normal').array as Float32Array, o * 3);
    s.uv.set(g.getAttribute('uv').array as Float32Array, o * 2);
    s.sway.set(g.getAttribute('sway').array as Float32Array, o);
    for (let i = 0; i < m; i++) {
      for (let k = 0; k < 3; k++) s.col[(o + i) * 4 + k] = Math.round(Math.min(1, c[i * 3 + k]) * 255);
      s.col[(o + i) * 4 + 3] = 255;
    }
    o += m;
    g.dispose();
  }
  return s;
}

const flat = (w: number, d: number, y = 0.008): THREE.BufferGeometry => new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2).translate(0, y, 0);
/** a sheet with a crease: two halves tipped up a little */
const creased = (w: number, d: number, lift: number): THREE.BufferGeometry => {
  const g = new THREE.PlaneGeometry(w, d, 2, 1).rotateX(-Math.PI / 2);
  const p = g.getAttribute('position');
  for (let i = 0; i < p.count; i++) p.setY(i, 0.008 + (Math.abs(p.getX(i)) > w / 4 ? lift : 0));
  g.computeVertexNormals();
  return g;
};
const tube = (r0: number, r1: number, h: number, seg = 7): THREE.BufferGeometry => new THREE.CylinderGeometry(r1, r0, h, seg, 1, true);
const disc = (r: number, seg = 7): THREE.BufferGeometry => new THREE.CircleGeometry(r, seg).rotateX(-Math.PI / 2);
const bx = (w: number, h: number, d: number, x = 0, y = 0, z = 0): THREE.BufferGeometry => new THREE.BoxGeometry(w, h, d).translate(x, y, z);

/** a tied sack: a lumpy squashed ball with a knot */
function sack(rng: Rng, r: number, squash: number): THREE.BufferGeometry {
  // unindexed, so every facet keeps its own normal: creased plastic catching the light, not an egg
  const ball = new THREE.SphereGeometry(r, 8, 5);
  const g = ball.toNonIndexed();
  ball.dispose();
  const p = g.getAttribute('position');
  const jit = (x: number, y: number, z: number): number => { const h = Math.sin(Math.round(x * 900) * 12.9898 + Math.round(y * 900) * 78.233 + Math.round(z * 900) * 37.719) * 43758.5453; return h - Math.floor(h); };
  const lumps = [0, 1, 2, 3, 4].map(() => ({ d: new THREE.Vector3(rng.range(-1, 1), rng.range(-0.3, 1), rng.range(-1, 1)).normalize(), k: rng.range(-0.22, 0.28) }));
  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const dir = v.clone().normalize();
    let k = 0.86 + jit(v.x, v.y, v.z) * 0.3;
    for (const l of lumps) { const c = Math.max(0, dir.dot(l.d)); k += l.k * c * c * c; }
    v.multiplyScalar(k);
    let y = v.y * squash;
    if (y < -r * squash * 0.62) y = -r * squash * 0.62; // sits flat
    if (dir.y > 0.86) y += r * 0.16; // drawn up to the tie
    p.setXYZ(i, v.x, y + r * squash * 0.62, v.z);
  }
  g.computeVertexNormals();
  return g;
}

const BLACK_BAGS = ['#4a4e57', '#3f434b', '#55585f', '#2f4a38'];

/** The shape of one kind, in one of four variants. Same arguments, same shape. */
export function makeShape(kind: LitterKind, variant: number): Shape {
  const rng = new Rng(`litter-shape:${kind}:${variant}`);
  const pick = <T,>(a: readonly T[]): T => a[variant % a.length];
  switch (kind) {
    case 'leaves': return bake([part(flat(0.42, 0.42, 0.006), LEAVES, pick(['#ffffff', '#e8d8c0', '#d9d0a8', '#c8b8a0']), 0.35)]);
    case 'paper': return bake([part(creased(0.21, 0.28, 0.03), pick([WHITE, NEWS, RECEIPT, WHITE]), pick(['#ffffff', '#ffffff', '#f2e9c8', '#e6e2d8']), 0.8)]);
    case 'newspaper': return bake([part(creased(0.56, 0.38, 0.05), NEWS, '#ffffff', 0.45), part(creased(0.4, 0.3, 0.02).rotateY(0.7).translate(0.16, 0.012, 0.1), NEWS, '#d8d4c8', 0.7)]);
    case 'napkin': return bake([part(creased(0.2, 0.2, 0.035), NAPKIN, pick(['#ffffff', '#ffffff', '#d8c4a0', '#f4ece0']), 1)]);
    case 'receipt': return bake([part(creased(0.09, 0.26, 0.022), RECEIPT, '#ffffff', 1)]);
    case 'scratch': return bake([part(flat(0.13, 0.17, 0.012), SCRATCH, pick(['#ffffff', '#c8ffe0', '#ffe8a0', '#d0d8ff']), 0.55)]);
    case 'chips': return bake([part(creased(0.2, 0.24, 0.045), CHIPS, pick(['#ffffff', '#b8d8ff', '#d8ffb8', '#ffd0e8']), 0.7)]);
    case 'cup': {
      const lie = variant !== 3;
      const g = [part(tube(0.033, 0.047, 0.14), CUP, '#ffffff', 0.25), part(disc(0.049).translate(0, 0.072, 0), WHITE, variant % 2 ? '#3a2a20' : '#f4f4f0', 0.25)];
      for (const q of g) { if (lie) q.rotateZ(Math.PI / 2).translate(0, 0.043, 0); else q.translate(0, 0.07, 0); }
      return bake(g);
    }
    case 'can': {
      const g = [part(tube(0.033, 0.033, 0.12), CAN, pick(['#ffffff', '#ffb0a0', '#a8c8ff', '#ffe890']), 0.12), part(disc(0.033).translate(0, 0.06, 0), WHITE, '#b8bcc0')];
      for (const q of g) { if (variant === 2) q.translate(0, 0.06, 0); else q.rotateX(Math.PI / 2).translate(0, 0.033, 0); }
      return bake(g);
    }
    case 'bottle': {
      const col = pick(['#4a6b38', '#8a5a26', '#c8d8dc', '#4a6b38']);
      const g = [
        part(tube(0.037, 0.037, 0.16), WHITE, col), part(tube(0.037, 0.014, 0.05).translate(0, 0.105, 0), WHITE, col), part(tube(0.014, 0.014, 0.05).translate(0, 0.155, 0), WHITE, col),
        part(tube(0.038, 0.038, 0.07, 7), CAN, '#ffe8b0'), part(disc(0.037).translate(0, -0.08, 0).rotateZ(Math.PI), WHITE, col),
      ];
      for (const q of g) q.rotateZ(Math.PI / 2).translate(0, 0.039, 0);
      return bake(g);
    }
    case 'takeout': return bake(variant < 2
      ? [part(bx(0.17, 0.05, 0.14, 0, 0.026, 0), WHITE, variant ? '#3a3a3c' : '#eeeade'), part(bx(0.17, 0.008, 0.14).rotateX(-1.1).translate(0, 0.095, -0.1), WHITE, '#f6f4ee', 0.15), part(flat(0.13, 0.1, 0.053), NAPKIN, '#c8a870')]
      : [part(tube(0.06, 0.075, 0.09, 8).translate(0, 0.045, 0), CUP, '#ffd8d0'), part(disc(0.075, 8).translate(0, 0.091, 0), WHITE, '#e8ecec')]);
    case 'pizza': {
      const g = [part(bx(0.42, 0.045, 0.42, 0, 0.024, 0), CARD, '#f4ead8'), part(flat(0.41, 0.41, 0.048), PIZZA, '#ffffff')];
      if (variant === 1) g.push(part(bx(0.42, 0.012, 0.42).rotateX(-0.9).translate(0, 0.2, -0.33), PIZZA, '#e8e0cc'));
      return bake(g);
    }
    case 'glove': {
      const col = pick(['#2c2c30', '#7a3326', '#d8a82a', '#38507a']);
      const g = [part(bx(0.1, 0.028, 0.12, 0, 0.016, 0), CLOTH, col), part(bx(0.032, 0.026, 0.08, 0.07, 0.015, 0.01).rotateY(0.25), CLOTH, col)];
      for (let i = 0; i < 4; i++) g.push(part(bx(0.021, 0.022, 0.085, -0.037 + i * 0.025, 0.013, -0.1), CLOTH, col));
      return bake(g);
    }
    case 'sneaker': {
      const col = pick(['#eceae4', '#c23a2c', '#2a2c32', '#3a6ab8']);
      const g = [
        part(bx(0.11, 0.035, 0.29, 0, 0.02, 0), WHITE, '#d8d4c8'), part(bx(0.105, 0.075, 0.18, 0, 0.075, -0.05), CLOTH, col),
        part(bx(0.1, 0.045, 0.11, 0, 0.06, 0.09), CLOTH, col), part(bx(0.075, 0.012, 0.08, 0, 0.118, -0.08), WHITE, '#202226'),
      ];
      if (variant % 2) for (const q of g) q.rotateZ(Math.PI / 2).translate(0.05, 0.055, 0);
      return bake(g);
    }
    case 'umbrella': {
      const col = pick(['#2a2c34', '#7a2440', '#2a2c34', '#24566a']);
      // blown inside out: a lopsided cone with ribs showing, lying on its side
      const canopy = new THREE.ConeGeometry(0.42, 0.2, 7, 1, true);
      const p = canopy.getAttribute('position');
      for (let i = 0; i < p.count; i++) if (p.getY(i) < 0) { const k = rng.range(0.45, 1.1); p.setXYZ(i, p.getX(i) * k, p.getY(i) + rng.range(-0.06, 0.1), p.getZ(i) * k); }
      canopy.computeVertexNormals();
      const g = [part(canopy, CLOTH, col, 0.18), part(tube(0.008, 0.008, 0.8, 4), WHITE, '#9a9ca2'), part(bx(0.02, 0.1, 0.02, 0, -0.43, 0), WHITE, '#4a3424')];
      for (let i = 0; i < 4; i++) g.push(part(tube(0.004, 0.004, 0.55, 3).rotateZ(1.35).translate(0.26, 0.02, 0).rotateY(i * 1.7 + 0.4), WHITE, '#9a9ca2'));
      for (const q of g) q.rotateZ(1.75).translate(0, 0.19, 0);
      return bake(g);
    }
    case 'bag': case 'tornBag': {
      const r = rng.range(0.24, 0.33), col = pick(BLACK_BAGS);
      const g = [
        part(sack(rng, r, kind === 'tornBag' ? 0.66 : 0.9), PLASTIC, col, 0, { shadeBase: 0.45 }),
        part(new THREE.ConeGeometry(0.07, 0.13, 5).rotateZ(rng.range(-0.6, 0.6)).translate(0, r * (kind === 'tornBag' ? 1.05 : 1.45), 0), PLASTIC, col, 0.25),
      ];
      if (kind === 'tornBag') {
        g.push(part(flat(0.26, 0.2, 0.01).translate(r * 0.95, 0, 0.05), PIZZA, '#c8b890', 0.3), part(flat(0.18, 0.2, 0.016).translate(r * 1.05, 0, -0.12), CHIPS, '#ffffff', 0.5));
        g.push(part(creased(0.3, 0.14, 0.03).rotateY(1.2).translate(r * 0.8, 0.02, 0.1), PLASTIC, col, 0.6));
        g.push(part(tube(0.033, 0.033, 0.12).rotateX(Math.PI / 2).translate(r * 1.25, 0.033, 0.12), CAN, '#ffffff'));
      }
      return bake(g);
    }
    case 'clearBag': {
      const r = rng.range(0.22, 0.3);
      return bake([
        part(sack(rng, r, 0.92), CLEAR, pick(['#ffffff', '#e8f0ff', '#ffffff', '#f0ffe8']), 0, { shadeBase: 0.7 }),
        part(new THREE.ConeGeometry(0.06, 0.12, 5).translate(0, r * 1.45, 0), WHITE, '#c8d0d0', 0.25),
      ]);
    }
    case 'cardboard': {
      // flattened boxes: standing tied bundle against the kerb, or a loose stack on the ground, both with string round them
      const g: THREE.BufferGeometry[] = [];
      if (variant % 2 === 0) {
        for (let i = 0; i < 4; i++) g.push(part(bx(rng.range(0.72, 0.95), rng.range(0.55, 0.72), 0.028).translate(rng.range(-0.04, 0.04), 0.32, -0.06 + i * 0.033).rotateX(-0.12), CARD, pick(['#ffffff', '#e8dccc']), 0, { shadeBase: 0.65 }));
        for (const x of [-0.2, 0.2]) g.push(part(bx(0.012, 0.7, 0.15, x, 0.34, -0.03).rotateX(-0.12), WHITE, '#e8e0cc'));
      } else {
        for (let i = 0; i < 4; i++) g.push(part(bx(rng.range(0.6, 0.9), 0.026, rng.range(0.45, 0.65)).rotateY(rng.range(-0.18, 0.18)).translate(0, 0.016 + i * 0.03, 0), CARD, i % 2 ? '#e0d4c0' : '#ffffff'));
        g.push(part(bx(0.014, 0.01, 0.62, 0, 0.135, 0), WHITE, '#e8e0cc'), part(bx(0.82, 0.01, 0.014, 0, 0.137, 0), WHITE, '#e8e0cc'));
      }
      return bake(g);
    }
    case 'box': {
      const w = rng.range(0.34, 0.55), h = rng.range(0.24, 0.4), d = rng.range(0.3, 0.45);
      const g = [part(bx(w, h, d, 0, h / 2, 0), CARD, pick(['#ffffff', '#e8dccc', '#f8f0e0', '#d8c8b0']), 0, { shadeBase: 0.65 })];
      // one flap stands open
      g.push(part(bx(w, 0.014, d * 0.5, 0, 0, d * 0.25).rotateX(-0.95).translate(0, h, d / 2), CARD, '#f0e4d0', 0.12));
      if (variant >= 2) g.push(part(bx(w * 0.7, h * 0.6, d * 0.7, 0, h * 0.3, 0).rotateY(0.5).translate(w * 0.62, 0, 0.1), CARD, '#e8dccc'));
      return bake(g);
    }
    case 'pallet': {
      const g: THREE.BufferGeometry[] = [];
      for (let i = 0; i < 5; i++) g.push(part(bx(0.16, 0.022, 0.8, -0.42 + i * 0.21, 0.13, 0), CARD, '#c8b496', 0, { texel: true }));
      for (const x of [-0.42, 0, 0.42]) g.push(part(bx(0.1, 0.1, 0.8, x, 0.068, 0), CARD, '#8a745a', 0, { texel: true }));
      for (const x of [-0.42, 0, 0.42]) g.push(part(bx(0.16, 0.02, 0.8, x, 0.012, 0), CARD, '#9a8468', 0, { texel: true }));
      return bake(g);
    }
    case 'mattress': {
      const col = pick(['#ffffff', '#e8e0d0', '#f4e8e8', '#e0e4ec']);
      // stood on its long edge and slumped
      const g = new THREE.BoxGeometry(1.85, 0.95, 0.2, 3, 1, 1);
      const p = g.getAttribute('position');
      for (let i = 0; i < p.count; i++) if (p.getY(i) > 0) p.setY(i, p.getY(i) - Math.abs(p.getX(i) - 0.2) * 0.1);
      g.computeVertexNormals();
      return bake([part(g.translate(0, 0.475, 0).rotateX(-0.2), TICKING, col, 0, { shadeBase: 0.7 })]);
    }
    case 'armchair': {
      const col = pick(['#8a4a3a', '#5a6a52', '#7a6a55', '#4a5468']);
      const c = (g: THREE.BufferGeometry): THREE.BufferGeometry => part(g, CLOTH, col, 0, { shadeBase: 0.6 });
      return bake([
        c(bx(0.78, 0.24, 0.68, 0, 0.22, 0)), c(bx(0.54, 0.14, 0.52, 0, 0.41, 0.07).rotateY(0.04)), c(bx(0.78, 0.66, 0.2, 0, 0.66, -0.27).rotateX(-0.08)),
        c(bx(0.16, 0.3, 0.68, -0.39, 0.48, 0)), c(bx(0.16, 0.3, 0.68, 0.39, 0.48, 0)),
        part(bx(0.06, 0.1, 0.06, -0.32, 0.05, 0.27), WHITE, '#3a2a1c'), part(bx(0.06, 0.1, 0.06, 0.32, 0.05, 0.27), WHITE, '#3a2a1c'),
      ]);
    }
    case 'crate': {
      const col = pick(['#2a64b5', '#c03a2b', '#2e2e34', '#2f7a4a']);
      const g: THREE.BufferGeometry[] = [part(flat(0.32, 0.32, 0.015), CRATE, col)];
      for (let k = 0; k < 4; k++) g.push(part(new THREE.PlaneGeometry(0.33, 0.28).translate(0, 0.14, 0.165).rotateY((k * Math.PI) / 2), CRATE, col));
      if (variant % 2) for (const q of g) q.rotateX(Math.PI / 2).translate(0, 0.165, -0.14);
      return bake(g);
    }
    case 'treeBag': {
      const g = new THREE.PlaneGeometry(0.34, 0.46, 2, 3);
      const p = g.getAttribute('position');
      for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) * (p.getY(i) > 0.1 ? 0.45 : 1) + rng.range(-0.05, 0.05), p.getY(i) + rng.range(-0.04, 0.04), rng.range(-0.11, 0.11));
      g.computeVertexNormals();
      return bake([part(g, PLASTIC, pick(['#f4f4f0', '#f4f4f0', '#7ab0e0', '#e8d860']), 1)]);
    }
  }
}
