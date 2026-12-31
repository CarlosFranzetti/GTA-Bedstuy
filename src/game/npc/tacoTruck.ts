/**
 * TACOTRUCK (docs/swarm/tasks/TACOTRUCK.md): an older mint-green step van parked on Throop, evenings and nights, with a cook at the
 * window, sometimes a short queue, and a taco for a few dollars. Our own design and our own invented soda on its sides; four draws.
 * Local axes: +x is the serving side (the pavement), -z is the nose. Lazy chunk, asked for only by loader.ts.
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { hyp, type Vec2 } from '@/core/Math2';
import { Rng } from '@/core/Rng';
import type { Pedestrian } from '@/entities/Pedestrian';
import { rocketCount, rocketOptions, rocketTemplate } from '@/entities/models/rocketPeople';
import { NAMED, type Named } from '@/entities/models/rocketNamed';
import { registerSpec, type PedSpec } from '@/textures/painters/ped';
import { frontLamps, type NightLampSpot } from '@/render/NightLights';
import { groundAt } from '@/world/Ground';
import type { Body2D } from '@/world/types';
import type { CameoHost } from './mcbibbims';

/** THE NAME IS NOT SETTLED (the owner's words came through cut off): change it here and nowhere else. */
export const TACO_TRUCK_NAME = 'TACO FOR';
export const SODA_NAME = 'SODA TROMPO';
export const TACO_PRICE = 4;
export const TACO_HEAL = 20;

/** the east kerb of Throop, over the Van Buren corner from Coyotto's block, clear of the crosswalk (ends z 179) and the hydrant (z 183.6); the nose points with the one-way traffic (-z) */
export const TRUCK = { x: 4.78, z: 192.4, halfW: 1.17, halfL: 3.18 } as const;
/** where a customer stands, on the pavement at the window */
export const WINDOW_SPOT: Vec2 = { x: 6.55, z: TRUCK.z + 0.9 };
const REACH = 1.7;
const BUILD = 140, DROP = 170;
const COOK_LIFT = 0.38;

/** 6 p.m. to 4 a.m. */
export const truckOut = (hour: number): boolean => { const h = ((hour % 24) + 24) % 24; return h >= 18 || h < 4; };

export const MENU: ReadonlyArray<readonly [string, string]> = [
  ['BIRRIA DE LA ESQUINA', '$4'], ['AL PASTOR DEL G', '$4'], ['CARNITAS THROOP', '$4'], ['HONGOS A LAS 3AM', '$4'], ['QUESADILLA TARDE', '$7'], [SODA_NAME, '$2'],
];
const BOUGHT = [
  'Cook: "Two tortillas, because one is a lie." The taco is gone in three bites.',
  'Cook: "Green sauce is the mild one. I am lying to you." Your eyes water. You feel better.',
  'Cook: "Lime, onion, cilantro. Do not ask me to hold the cilantro."',
  'Cook: "Careful, it drips." It drips.',
];
const SHORT = `Cook: "Four dollars, amigo. The window stays open."`;
const SHUT = 'Cook: "Grill is off, amigo. Six o\'clock."';

// ---------------------------------------------------------------- the van

const MINT = '#8fcfb0', WHITE = '#e8e6de', DARK = '#15191c', GLASS = '#26333c', RUBBER = '#111113', CHROME = '#b9bcc0', INSIDE = '#8a6a48';

function tint(g: THREE.BufferGeometry, color: string): THREE.BufferGeometry {
  const c = new THREE.Color(color), n = g.getAttribute('position').count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return g;
}
function merged(parts: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const flat = parts.map((p) => (p.index ? p.toNonIndexed() : p));
  const g = mergeGeometries(flat)!;
  for (let i = 0; i < parts.length; i++) { parts[i].dispose(); if (flat[i] !== parts[i]) flat[i].dispose(); }
  return g;
}

interface Kit { solid: THREE.BufferGeometry[]; glow: THREE.BufferGeometry[] }
/** a box from its two corners */
function box(into: THREE.BufferGeometry[], color: string, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number): void {
  into.push(tint(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), color));
}
/** a disc or short drum whose axis is x or z */
function drum(into: THREE.BufferGeometry[], color: string, r: number, len: number, x: number, y: number, z: number, axis: 'x' | 'z', seg = 16): void {
  const g = new THREE.CylinderGeometry(r, r, len, seg);
  if (axis === 'x') g.rotateZ(Math.PI / 2); else g.rotateX(Math.PI / 2);
  into.push(tint(g.translate(x, y, z), color));
}

/** the flap over the window: hinge on the wall, outer edge higher */
const HINGE = { x: 1.15, y: 2.27 }, LIP = { x: 1.78, y: 2.56 }, WIN = { z0: 0.0, z1: 1.8, y0: 1.36, y1: 2.27 };

function body(): Kit {
  const s: THREE.BufferGeometry[] = [], g: THREE.BufferGeometry[] = [];
  // the box behind the cab: four walls, the right one in pieces round the window
  box(s, MINT, -1.15, -1.11, 0.55, 2.8, -1.7, 3.1);
  box(s, MINT, -1.11, 1.11, 0.55, 2.8, 3.06, 3.1);
  box(s, MINT, 1.11, 1.15, 0.55, WIN.y0, -1.7, 3.1);
  box(s, MINT, 1.11, 1.15, WIN.y1, 2.8, -1.7, 3.1);
  box(s, MINT, 1.11, 1.15, WIN.y0, WIN.y1, -1.7, WIN.z0);
  box(s, MINT, 1.11, 1.15, WIN.y0, WIN.y1, WIN.z1, 3.1);
  // inside, lit from a strip: a warm back wall, a shelf with bottles
  box(g, '#5a4028', -1.11, -1.09, 0.9, 2.5, WIN.z0 - 0.3, WIN.z1 + 0.3);
  box(g, '#ffd79a', -0.3, 0.3, 2.66, 2.68, 0.1, 1.7);
  box(s, INSIDE, -1.09, -0.8, 1.55, 1.6, 0.1, 1.7);
  for (let i = 0; i < 6; i++) box(s, ['#c9402c', '#d9a321', '#3f7d3a'][i % 3], -1.02, -0.9, 1.6, 1.86, 0.2 + i * 0.26, 0.3 + i * 0.26);
  // the counter and the frame of the window, the flap open over it, its two struts
  box(s, CHROME, 1.11, 1.42, WIN.y0 - 0.06, WIN.y0, WIN.z0 - 0.08, WIN.z1 + 0.08);
  for (const z of [WIN.z0, WIN.z1]) box(s, CHROME, 1.14, 1.18, WIN.y0, WIN.y1, z - 0.03, z + 0.03);
  const dx = LIP.x - HINGE.x, dy = LIP.y - HINGE.y, len = Math.hypot(dx, dy), a = Math.atan2(dy, dx);
  s.push(tint(new THREE.BoxGeometry(len, 0.035, WIN.z1 - WIN.z0 + 0.1).rotateZ(a).translate((HINGE.x + LIP.x) / 2, (HINGE.y + LIP.y) / 2 + 0.02, (WIN.z0 + WIN.z1) / 2), MINT));
  for (const z of [WIN.z0 + 0.03, WIN.z1 - 0.03]) s.push(tint(new THREE.CylinderGeometry(0.012, 0.012, 0.66, 6).rotateZ(-0.82).translate(1.39, 2.19, z), CHROME));
  // napkins and two sauce bottles on the counter
  box(s, WHITE, 1.2, 1.34, WIN.y0, WIN.y0 + 0.12, 0.12, 0.26);
  for (const [z, c] of [[1.55, '#b8331f'], [1.68, '#4f8a2c']] as const) s.push(tint(new THREE.CylinderGeometry(0.035, 0.04, 0.2, 8).translate(1.27, WIN.y0 + 0.1, z), c));
  // roof: the flat, a narrower crown, a vent and a generator box
  box(s, MINT, -1.15, 1.15, 2.78, 2.86, -1.7, 3.1);
  box(s, MINT, -0.98, 0.98, 2.86, 2.93, -1.68, 3.04);
  box(s, WHITE, -0.35, 0.35, 2.93, 3.05, 0.5, 1.2);
  box(s, CHROME, -0.6, 0.0, 2.93, 3.07, 1.9, 2.6);
  // the cab: a side profile pushed across the width, short nose, leaning screen
  const p = new THREE.Shape();
  p.moveTo(-3.1, 0.55); p.lineTo(-3.1, 1.48); p.lineTo(-2.96, 1.6); p.lineTo(-2.68, 2.66); p.lineTo(-2.45, 2.86); p.lineTo(-1.7, 2.86); p.lineTo(-1.7, 0.55); p.closePath();
  s.push(tint(new THREE.ExtrudeGeometry(p, { depth: 2.3, bevelEnabled: false }).rotateY(-Math.PI / 2).translate(1.15, 0, 0), MINT));
  // the screen in two panes, side windows, door lines, mirrors
  const lean = Math.atan2(0.28, 1.06);
  for (const x of [-0.53, 0.53]) s.push(tint(new THREE.BoxGeometry(0.98, 0.9, 0.02).rotateX(lean).translate(x, 2.14, -2.832), GLASS));
  for (const x of [-1.16, 1.16]) {
    box(s, GLASS, x - 0.006, x + 0.006, 1.72, 2.52, -2.5, -1.86);
    for (const z of [-2.58, -1.78]) box(s, DARK, x - 0.008, x + 0.008, 0.62, 2.62, z - 0.008, z + 0.008);
    box(s, CHROME, x - 0.012, x + 0.012, 1.5, 1.56, -2.05, -1.9);
    box(s, DARK, x * 1.02 - 0.02, x * 1.22 + 0.02, 1.95, 1.99, -2.62, -2.58);
    box(s, DARK, x * 1.22 - 0.05, x * 1.22 + 0.05, 1.7, 2.08, -2.65, -2.57);
  }
  // white grille surround, slats, round headlights in chrome rings, amber markers
  box(s, WHITE, -1.08, 1.08, 0.82, 1.38, -3.135, -3.09);
  box(s, DARK, -0.55, 0.55, 0.9, 1.3, -3.15, -3.12);
  for (let i = 0; i < 4; i++) box(s, CHROME, -0.53, 0.53, 0.94 + i * 0.095, 0.965 + i * 0.095, -3.165, -3.14);
  for (const x of [-0.81, 0.81]) { drum(s, CHROME, 0.17, 0.05, x, 1.1, -3.15, 'z'); drum(g, '#fff3cf', 0.13, 0.03, x, 1.1, -3.18, 'z'); box(g, '#ffa43a', x - 0.08, x + 0.08, 0.86, 0.9, -3.16, -3.13); }
  // bumpers, tail lights, the back door's line, a step
  box(s, WHITE, -1.19, 1.19, 0.48, 0.74, -3.26, -3.08);
  box(s, WHITE, -1.19, 1.19, 0.48, 0.7, 3.08, 3.24);
  for (const x of [-0.98, 0.98]) box(g, '#c2231d', x - 0.08, x + 0.08, 0.95, 1.25, 3.095, 3.115);
  box(s, DARK, -0.008, 0.008, 0.72, 2.68, 3.098, 3.108);
  box(s, DARK, -1.05, 1.05, 0.42, 0.55, -3.0, 3.0);
  // wheels in dark arches
  for (const z of [-2.15, 1.95]) for (const x of [-1, 1]) {
    drum(s, DARK, 0.52, 0.03, x * 1.152, 0.46, z, 'x', 20);
    drum(s, RUBBER, 0.42, 0.28, x * 1.05, 0.42, z, 'x', 20);
    drum(s, WHITE, 0.23, 0.3, x * 1.05, 0.42, z, 'x', 16);
    drum(s, CHROME, 0.08, 0.34, x * 1.05, 0.42, z, 'x', 10);
  }
  // LEDs round the roof edge
  const LED = '#00e64d';
  for (const x of [-1.165, 1.165]) box(g, LED, x - 0.012, x + 0.012, 2.8, 2.84, -2.45, 3.1);
  box(g, LED, -1.16, 1.16, 2.8, 2.84, 3.1, 3.124);
  box(g, LED, -1.16, 1.16, 2.84, 2.88, -2.47, -2.445);
  // white string lights along the serving side, sagging between four hooks
  const HOOKS = [-1.6, -0.45, 0.7, 1.85, 3.05];
  const bulb = new THREE.OctahedronGeometry(0.038, 0);
  for (let h = 0; h < HOOKS.length - 1; h++) {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 6; i++) {
      const u = i / 6, z = HOOKS[h] + (HOOKS[h + 1] - HOOKS[h]) * u, y = 2.74 - Math.sin(u * Math.PI) * 0.11;
      // over the window the string runs along the flap's outer edge
      const over = z > WIN.z0 - 0.06 && z < WIN.z1 + 0.06;
      pts.push(new THREE.Vector3(over ? LIP.x + 0.02 : 1.2, over ? y - 0.14 : y, z));
      if (i > 0 && i < 6) g.push(tint(bulb.clone().translate(pts[i].x, pts[i].y - 0.045, z), '#fff6dc'));
    }
    s.push(tint(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 10, 0.006, 3), DARK));
  }
  bulb.dispose();
  return { solid: s, glow: g };
}

// ---------------------------------------------------------------- what is written on it

const W = 1024, H = 1024;
/** x, y, w, h on the canvas */
const RECT = { side: [0, 0, 1024, 330], flap: [0, 334, 720, 250], menu: [0, 590, 520, 430], neon: [530, 590, 494, 170], low: [530, 770, 494, 130], can: [730, 334, 250, 250] } as const;

function paint(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const k = c.getContext('2d');
  if (!k) return null;
  const FONT = "'Barlow Condensed', 'Arial Narrow', sans-serif", BIG = "Anton, 'Arial Black', sans-serif";
  const at = (r: readonly number[], draw: (w: number, h: number) => void): void => { k.save(); k.translate(r[0], r[1]); k.beginPath(); k.rect(0, 0, r[2], r[3]); k.clip(); draw(r[2], r[3]); k.restore(); };
  const words = (t: string, x: number, y: number, size: number, color: string, max: number, font = BIG, align: CanvasTextAlign = 'center'): void => {
    k.font = `${font === BIG ? '' : 'bold '}${size}px ${font}`; k.fillStyle = color; k.textAlign = align; k.textBaseline = 'middle'; k.fillText(t, x, y, max);
  };
  /** our own spinning top: the soda's mark */
  const top = (x: number, y: number, r: number): void => {
    k.save(); k.translate(x, y); k.rotate(-0.25);
    k.fillStyle = '#ffd23e'; k.beginPath(); k.moveTo(-r, -r * 0.35); k.quadraticCurveTo(0, -r * 0.9, r, -r * 0.35); k.lineTo(0, r); k.closePath(); k.fill();
    k.fillStyle = '#b3202c'; k.fillRect(-r * 0.78, -r * 0.2, r * 1.56, r * 0.22); k.fillRect(-r * 0.1, -r * 1.02, r * 0.2, r * 0.45);
    k.restore();
  };
  // the long side: a soda wrap in tangerine and plum
  at(RECT.side, (w, h) => {
    k.fillStyle = '#ee7b2c'; k.fillRect(0, 0, w, h);
    k.fillStyle = '#7a2352'; k.beginPath(); k.moveTo(0, h * 0.72); k.bezierCurveTo(w * 0.3, h * 0.45, w * 0.55, h * 1.05, w, h * 0.55); k.lineTo(w, h); k.lineTo(0, h); k.fill();
    k.fillStyle = 'rgba(255,240,210,.55)';
    for (let i = 0; i < 42; i++) { k.beginPath(); k.arc((i * 197) % w, (i * 89) % (h * 0.6), 3 + (i % 4) * 2, 0, 7); k.fill(); }
    top(150, h * 0.44, 92);
    words(SODA_NAME, w * 0.6, h * 0.36, 118, '#fff4dc', w * 0.66);
    words('GIRA LA SED  ·  SABOR TAMARINDO', w * 0.6, h * 0.62, 44, '#fff4dc', w * 0.66, FONT);
    words(TACO_TRUCK_NAME, w * 0.5, h * 0.87, 62, '#ffd23e', w * 0.9);
  });
  // the underside of the flap: the truck's name
  at(RECT.flap, (w, h) => {
    k.fillStyle = '#fbe9c0'; k.fillRect(0, 0, w, h);
    k.strokeStyle = '#1f6b50'; k.lineWidth = 14; k.strokeRect(16, 16, w - 32, h - 32);
    words(TACO_TRUCK_NAME, w / 2, h * 0.45, 130, '#b3202c', w * 0.88);
    words('TACOS  ·  QUESADILLAS  ·  HASTA LAS 4', w / 2, h * 0.79, 34, '#1f6b50', w * 0.86, FONT);
  });
  at(RECT.menu, (w, h) => {
    const g = k.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#ffb13c'); g.addColorStop(1, '#f2761c');
    k.fillStyle = g; k.fillRect(0, 0, w, h);
    words('MENU', w / 2, 50, 66, '#3a1206', w);
    MENU.forEach(([dish, price], i) => {
      const y = 112 + i * 47;
      words(dish, 22, y, 38, '#2a0d04', w - 120, FONT, 'left'); words(price, w - 22, y, 38, '#2a0d04', 80, FONT, 'right');
    });
    words('CASH. NO PINEAPPLE ARGUMENTS.', w / 2, h - 18, 26, '#7a1e0a', w - 30, FONT);
  });
  // neon: tubes on nothing, cut out by alphaTest
  at(RECT.neon, (w, h) => {
    k.lineJoin = 'round'; k.fillStyle = '#12060c'; k.fillRect(0, 0, w, h); k.shadowColor = '#ff1f78'; k.shadowBlur = 24; k.strokeStyle = '#ff2f86'; k.lineWidth = 13;
    k.font = `100px ${BIG}`; k.textAlign = 'center'; k.textBaseline = 'middle';
    for (let i = 0; i < 2; i++) k.strokeText('ABIERTO', w / 2, h / 2, w - 70);
    k.shadowBlur = 0; k.strokeStyle = '#ffd0e4'; k.lineWidth = 4; k.strokeText('ABIERTO', w / 2, h / 2, w - 70);
    k.strokeStyle = '#49e0ff'; k.lineWidth = 6; k.beginPath(); k.roundRect(8, 8, w - 16, h - 16, 36); k.stroke();
  });
  at(RECT.low, (w, h) => {
    k.fillStyle = '#1f6b50'; k.fillRect(0, 0, w, h);
    words(`HECHO AL MOMENTO`, w / 2, h / 2, 62, '#fbe9c0', w * 0.9);
  });
  at(RECT.can, (w, h) => {
    k.fillStyle = '#7a2352'; k.fillRect(0, 0, w, h);
    top(w / 2, h * 0.38, 62);
    words(SODA_NAME, w / 2, h * 0.74, 46, '#fff4dc', w * 0.9);
    words('$2 BIEN FRIA', w / 2, h * 0.9, 30, '#ffd23e', w * 0.9, FONT);
  });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}

/** a w by h panel showing `r` of the canvas, placed by a matrix */
function panel(r: readonly number[], w: number, h: number, m: THREE.Matrix4): THREE.BufferGeometry {
  const g = new THREE.PlaneGeometry(w, h), uv = g.getAttribute('uv') as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (r[0] + uv.getX(i) * r[2]) / W, 1 - (r[1] + (1 - uv.getY(i)) * r[3]) / H);
  return g.applyMatrix4(m);
}
const faceX = (side: 1 | -1, x: number, y: number, z: number): THREE.Matrix4 => new THREE.Matrix4().makeRotationY(side * Math.PI / 2).setPosition(x * side, y, z);

function decals(): { painted: THREE.BufferGeometry; lit: THREE.BufferGeometry } {
  // flap underside: text right is -z, text up is towards the outer lip
  const up = new THREE.Vector3(LIP.x - HINGE.x, LIP.y - HINGE.y, 0).normalize(), right = new THREE.Vector3(0, 0, -1);
  const under = new THREE.Matrix4().makeBasis(right, up, new THREE.Vector3().crossVectors(right, up)).setPosition((HINGE.x + LIP.x) / 2 + 0.006, (HINGE.y + LIP.y) / 2 - 0.006, (WIN.z0 + WIN.z1) / 2);
  const painted = mergeGeometries([
    panel(RECT.side, 4.6, 1.48, faceX(-1, 1.154, 1.72, 0.66)),
    panel(RECT.low, 1.75, 0.46, faceX(1, 1.154, 0.98, 0.45)),
    panel(RECT.can, 1.05, 1.05, faceX(1, 1.154, 1.82, 2.45)),
    panel(RECT.flap, 1.7, 0.59, under),
    panel(RECT.can, 0.9, 0.9, new THREE.Matrix4().setPosition(0.55, 1.75, 3.112)),
  ])!;
  const screen = new THREE.Matrix4().makeRotationY(Math.PI).premultiply(new THREE.Matrix4().makeRotationX(Math.atan2(0.28, 1.06))).setPosition(0.45, 2.0, -2.892);
  const lit = mergeGeometries([
    panel(RECT.menu, 1.42, 1.17, faceX(1, 1.158, 1.9, -0.86)),
    panel(RECT.neon, 1.0, 0.36, screen),
  ])!;
  return { painted, lit };
}

export class TruckModel {
  readonly group = new THREE.Group();
  private readonly geos: THREE.BufferGeometry[];
  private readonly mats: THREE.Material[];
  private readonly map: THREE.CanvasTexture | null;

  constructor() {
    const kit = body(), d = decals();
    this.map = paint();
    const solid = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.15, side: THREE.DoubleSide });
    const glow = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
    const painted = new THREE.MeshStandardMaterial({ map: this.map, color: this.map ? '#ffffff' : '#ee7b2c', roughness: 0.6, emissive: '#ffffff', emissiveMap: this.map, emissiveIntensity: this.map ? 0.16 : 0 });
    const lit = new THREE.MeshBasicMaterial({ map: this.map, color: this.map ? '#e6e6e6' : '#ff9a30', alphaTest: 0.4 });
    this.geos = [merged(kit.solid), merged(kit.glow), d.painted, d.lit];
    this.mats = [solid, glow, painted, lit];
    for (let i = 0; i < 4; i++) {
      const m = new THREE.Mesh(this.geos[i], this.mats[i]);
      if (i === 0) m.castShadow = m.receiveShadow = true;
      this.group.add(m);
    }
    this.group.name = 'tacoTruck';
  }

  get triangles(): number { return this.geos.reduce((n, g) => n + (g.index ? g.index.count : g.getAttribute('position').count) / 3, 0); }

  dispose(): void {
    this.group.removeFromParent();
    for (const g of this.geos) g.dispose();
    for (const m of this.mats) m.dispose();
    this.map?.dispose();
  }
}

// ---------------------------------------------------------------- the people

function man(id: string, skin: string, top: string, bottom: string, hat: PedSpec['hat'], sex: 'm' | 'f' = 'm'): PedSpec {
  return {
    id: `taco-${id}`, seed: `taco-${id}`, role: 'shopkeeper', group: 'mx', sex, age: 'adult', skin, hair: sex === 'f' ? 'ponytail' : 'short', hairColor: '#17120f', hat, hatColor: '#e8e6de', hatTrim: '#22302c', hatLogo: '',
    face: { eyes: 'dot', brows: 'thick', mouth: 'smile' }, top: { kind: 'jacket', color: top, trim: '#1a1a1c', sleeves: 'long', print: 'none', printColor: '#ffffff', under: '#e8e6de' },
    bottom: { kind: 'jeans', color: bottom, trim: '#15151a' }, shoes: { color: '#2a2422', sole: '#d8d4cc', accent: '#17151a' }, gear: 'none', gearColor: '#334455', build: 'avg', weight: 0,
  };
}
const COOK = man('cook', '#b07a52', '#e4e0d4', '#2c3846', 'none');
const COOK_BODIES = ['Male_Adult_17', 'Male_Adult_08', 'Male_Adult_12'];
const QUEUE: readonly PedSpec[] = [man('q1', '#7a4a30', '#5a2a6a', '#1c1a1e', 'none'), man('q2', '#c99a7c', '#2a4a62', '#33404f', 'none', 'f'), man('q3', '#8a5a3c', '#4d5642', '#3c3a36', 'none')];
/** by the menu board and one at the tail, each turned to the window (the hydrant, a tree and a bin stand on this pavement) */
const LINE: readonly Vec2[] = [{ x: 6.75, z: TRUCK.z - 0.55 }, { x: 6.85, z: TRUCK.z - 1.4 }, { x: 7.0, z: TRUCK.z + 2.4 }];

export interface TacoWallet { spend(n: number): boolean }
export interface TacoOptions { host: CameoHost; scene?: THREE.Object3D; /** phones: the cook only, no lamp */ lite?: boolean }

export class TacoTruck {
  model: TruckModel | null = null;
  cook: Pedestrian | null = null;
  readonly queue: Pedestrian[] = [];
  wallet: TacoWallet | null = null;
  onSay: ((who: string, text: string) => void) | null = null;
  /** main.ts: put a little health back */
  onEat: ((health: number) => void) | null = null;
  camera: THREE.Camera | null = null;
  sold = 0;
  private solid: Body2D | null = null;
  private lamp: NightLampSpot | null = null;
  private player: Vec2 = { x: 0, z: 0 };
  private hour = 12;
  private night = 0;
  private lastHour = -1;
  private clock = 0;
  private acc = 0;
  private lastBuy = -9;
  private waited = 0;
  private unhook: (() => void) | null = null;
  private readonly frustum = new THREE.Frustum();
  private readonly sphere = new THREE.Sphere(new THREE.Vector3(), 3.6);
  private readonly proj = new THREE.Matrix4();

  constructor(private readonly o: TacoOptions) {
    const scene = o.scene as THREE.Scene | undefined;
    if (scene?.isScene) {
      const before = scene.onBeforeRender;
      const mine: THREE.Scene['onBeforeRender'] = (...a) => { before.apply(scene, a); const c = a[2] as THREE.PerspectiveCamera; if (c.isPerspectiveCamera) this.camera = c; };
      scene.onBeforeRender = mine;
      this.unhook = () => { if (scene.onBeforeRender === mine) scene.onBeforeRender = before; };
    }
  }

  private dist(p: Vec2): number { return hyp(p.x - this.player.x, p.z - this.player.z); }

  /** could the player see it: in the camera's view and near enough to make out. Walls are not asked about. */
  private seen(): boolean {
    if (this.o.host.seen) return this.o.host.seen(TRUCK);
    const cam = this.camera;
    if (!cam || this.dist(TRUCK) > 90) return false;
    this.frustum.setFromProjectionMatrix(this.proj.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    this.sphere.center.set(TRUCK.x, 1.5, TRUCK.z);
    return this.frustum.intersectsSphere(this.sphere);
  }

  update(dt: number, s: { pos: Vec2; hour: number }): void {
    this.clock += dt; this.player = s.pos; this.hour = ((s.hour % 24) + 24) % 24;
    if (this.lastHour >= 0 && this.hour < this.lastHour - 12) this.night++;
    this.lastHour = this.hour;
    this.acc += dt;
    if (this.acc < 0.25) return;
    const step = this.acc; this.acc = 0;
    const want = truckOut(this.hour), d = this.dist(TRUCK);
    if (this.model) {
      // it drives off, or comes, only where nobody is looking
      if (d > DROP || (!want && !this.seen())) { this.park(false); return; }
      this.staff(step);
      return;
    }
    if (!want || d > BUILD || d < 8 || this.seen()) return;
    // never on top of a car somebody left there
    for (const z of [-2.2, 0, 2.2]) if (this.o.host.solidAt({ x: TRUCK.x, z: TRUCK.z + z }, 0.9)) return;
    this.park(true);
    this.staff(step);
  }

  private park(on: boolean): void {
    if (on) {
      this.model = new TruckModel();
      this.model.group.position.set(TRUCK.x, groundAt(TRUCK.x, TRUCK.z), TRUCK.z);
      this.o.scene?.add(this.model.group);
      const { x, z, halfW, halfL } = TRUCK;
      this.solid = { id: 'taco-truck', kind: 'static', mass: Infinity, pos: { x: 0, z: 0 }, vel: { x: 0, z: 0 }, heading: 0,
        shape: { kind: 'polygon', points: [{ x: x - halfW, z: z - halfL }, { x: x + halfW, z: z - halfL }, { x: x + halfW, z: z + halfL }, { x: x - halfW, z: z + halfL }] } };
      this.o.host.solid?.(this.solid, true);
      if (!this.o.lite) frontLamps.push(this.lamp = { pos: { x: x + 3.2, z: z + 0.9 }, height: 2.9, power: 0.14 });
      this.waited = 0;
      return;
    }
    for (const p of [this.cook, ...this.queue]) if (p) { p.dodge = null; p.afterPose = null; this.o.host.remove(p); }
    this.cook = null; this.queue.length = 0;
    if (this.solid) { this.o.host.solid?.(this.solid, false); this.solid = null; }
    if (this.lamp) { frontLamps.splice(frontLamps.indexOf(this.lamp), 1); this.lamp = null; }
    this.model?.dispose(); this.model = null;
  }

  /** the realistic cook is asked for by name and waited for; "Classic" people and phones have nothing to wait for */
  private cookReady(dt: number): boolean {
    const want = rocketOptions.want;
    if (!want) return true;
    const loaded = new Set<string>();
    for (let i = 0; i < rocketCount(); i++) loaded.add(rocketTemplate(i)!.entry.name);
    const named = NAMED as Record<string, Named>, body = COOK_BODIES.find((b) => loaded.has(b));
    if (body) { named[COOK.seed!] = { body, hat: null, note: 'TACOTRUCK' }; return true; }
    want(COOK_BODIES[0]);
    this.waited += dt;
    return this.waited > 45;      // never comes: whoever the stock can spare
  }

  private put(spec: PedSpec, at: Vec2, face: number): Pedestrian {
    const limit = this.o.host.limit?.();
    if (limit && this.o.host.peds().length >= limit) {
      // the farthest stranger well away from here makes room
      let far: Pedestrian | null = null, best = 25;
      for (const p of this.o.host.peds()) { const d = this.dist(p.body.pos); if (d > best && p.isFree && !p.npcOnJob) { best = d; far = p; } }
      if (far) this.o.host.remove(far);
    }
    registerSpec(spec);
    const p = this.o.host.add(at, spec.id);
    p.holdAt(at.x, at.z, face);
    p.regular = true;
    return p;
  }

  private staff(dt: number): void {
    const peds = this.o.host.peds();
    if (this.cook && !peds.includes(this.cook)) this.cook = null;
    for (let i = this.queue.length - 1; i >= 0; i--) if (!peds.includes(this.queue[i])) this.queue.splice(i, 1);
    if (this.cook || !this.cookReady(dt)) return;
    // inside the van: he faces the pavement, has no body in the world (the van has one), and nothing can hurt him
    const at = { x: TRUCK.x + 0.55, z: TRUCK.z + 0.9 };
    const cook = this.put(COOK, at, Math.PI / 2);
    cook.dodge = () => {};
    // he stands on the van's floor, a step above the road
    cook.afterPose = (m) => { m.group.position.y = groundAt(at.x, at.z) + COOK_LIFT; };
    this.o.host.solid?.(cook.body, false);
    this.cook = cook;
    if (this.o.lite) return;
    // some nights two or three wait, some nights nobody does; people on the pavement like any other
    const rng = new Rng(Rng.hash(`taco-queue-${this.night}`)), n = this.night === 0 ? 2 : rng.chance(0.65) ? (rng.chance(0.4) ? 3 : 2) : 0;
    for (let i = 0; i < n && !this.queue.length; i++) {
      for (let j = 0; j < n; j++) {
        const spot = LINE[j];
        if (this.o.host.solidAt(spot, 0.3) || this.dist(spot) < 1.5) continue;
        this.queue.push(this.put(QUEUE[j], spot, spot.z < WINDOW_SPOT.z ? Math.PI + 0.15 : -0.15));
      }
    }
  }

  private atWindow(pos: Vec2): boolean { return !!this.model && !!this.cook && hyp(pos.x - WINDOW_SPOT.x, pos.z - WINDOW_SPOT.z) <= REACH; }

  /** REVIEW8: the HUD's line while he stands at the window of an open truck, else ''. */
  prompt(pos: Vec2): string { return this.atWindow(pos) && truckOut(this.hour) ? `F  Taco $${TACO_PRICE}` : ''; }

  /** The action key at the window. True when it was the window's business. */
  talk(pos: Vec2): boolean {
    if (!this.atWindow(pos)) return false;
    if (this.clock - this.lastBuy < 1.2) return true;
    this.lastBuy = this.clock;
    // past four it may still stand there while he looks at it, but it sells nothing
    if (!truckOut(this.hour)) { this.onSay?.(TACO_TRUCK_NAME, SHUT); return true; }
    if (!this.wallet?.spend(TACO_PRICE)) { this.onSay?.(TACO_TRUCK_NAME, SHORT); return true; }
    this.onEat?.(TACO_HEAL);
    this.onSay?.(TACO_TRUCK_NAME, `-$${TACO_PRICE}. ${BOUGHT[this.sold++ % BOUGHT.length]}`);
    return true;
  }

  dispose(): void {
    this.park(false);
    this.unhook?.(); this.unhook = null;
  }
}
