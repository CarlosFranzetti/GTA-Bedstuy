/**
 * AMBULANCE (docs/swarm/tasks/AMBULANCE.md): the volunteer corps's ambulance, built from the owner's words about the one on Marcus Garvey:
 * a heavy extended-cab chassis, a tall square box, twin rear wheels, a push bar with small lamps, big mirrors, lamps all round the top of
 * the box, a red band with AMBULANCE, chevrons on the back. Every word on it is invented and the blue six-armed mark is our own drawing.
 * Importing this file registers the body in carModel.ts; only the ambulance's own chunk imports it (game/npc/ambulance.ts).
 * Car space: nose -z, the right (kerb) side +x, y from the ground. All lettering is one painted sheet on the plate mesh (no extra draw).
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { IMaterialLibrary, VehicleSpec } from '@/world/types';
import { createCanvas } from '@/textures/canvas';
import { FACES, loadSignFonts } from '@/textures/painters/signFonts';
import { bx, cylX, cylZ, TRIM_CHROME, TRIM_DARK, TRIM_GREY, type CarParts } from './carBodies';
import { colored } from './carExtras';
import { customCars } from './carModel';
import type { CabinKit } from './carCabin';
import type { CarLook } from './carLook';

/** A real Type I ambulance's size (m). Kept at real size like the game's other heavy trucks (box truck 7 x 2.44 x 3.3). */
export const MEDIC_DIMS = { L: 7.3, W: 2.4, H: 2.8 } as const;
export const MEDIC_PAINT = '#f3f3f0';
export const MEDIC_NAME = 'STUY HEIGHTS';
export const MEDIC_UNIT = 'SHV-5';
export const MEDIC_PLATE = 'SHV 0005';
export const MEDIC_SINCE = 'Since 1989';
export const MEDIC_SERVES = 'STUY HEIGHTS · SUMNER FLATS · EL SIDE · TOMPKINS END';

const R = 0.44, WW = 0.26;
const Z_FRONT = -2.65, Z_REAR = 1.75;
const BOX = { x: 1.2, y0: 0.55, y1: 2.8, z0: 0.06, z1: 3.45 } as const;
const CAB_X = 1.05, BELT = 1.45;
const AMBER = 0xe8961e, CLEAR = 0xc3ccd2, LAMP_OFF = 0xaeb8bf;

const box = (out: THREE.BufferGeometry[], hex: number, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number): void => {
  out.push(colored(bx(x1 - x0, y1 - y0, z1 - z0, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), hex));
};
/** plain (uncoloured) box for the paint and lamp geometries */
const pbox = (out: THREE.BufferGeometry[], x0: number, x1: number, y0: number, y1: number, z0: number, z1: number): void => {
  out.push(bx(x1 - x0, y1 - y0, z1 - z0, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2));
};
function join(list: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const flat = list.map((g) => (g.index ? g.toNonIndexed() : g));
  const m = mergeGeometries(flat, false);
  if (!m) throw new Error('carMedic: merge failed');
  for (let i = 0; i < list.length; i++) { list[i].dispose(); if (flat[i] !== list[i]) flat[i].dispose(); }
  return m;
}
/** a side profile (pairs of z, y) pushed across the width */
function profile(pts: ReadonlyArray<readonly [number, number]>, halfW: number): THREE.BufferGeometry {
  const s = new THREE.Shape();
  pts.forEach(([z, y], i) => (i ? s.lineTo(z, y) : s.moveTo(z, y)));
  s.closePath();
  return new THREE.ExtrudeGeometry(s, { depth: halfW * 2, bevelEnabled: false, curveSegments: 1 }).rotateY(-Math.PI / 2).translate(halfW, 0, 0);
}
/** the underside of a profile over a wheel: points from the front of the arch to its back */
function arch(z: number, y0: number, r: number, n = 8): [number, number][] {
  const out: [number, number][] = [];
  const a0 = Math.asin((y0 - R) / r);
  for (let i = 0; i <= n; i++) {
    const a = Math.PI - a0 - (i / n) * (Math.PI - 2 * a0);
    out.push([z + Math.cos(a) * r, R + Math.sin(a) * r]);
  }
  return out;
}
/** a flat quad from four corners (counter-clockwise seen from the outside) */
function quad(a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, d: THREE.Vector3): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry().setFromPoints([a, b, c, a, c, d]);
  g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1], 2));
  g.computeVertexNormals();
  return g;
}
const v = (x: number, y: number, z: number): THREE.Vector3 => new THREE.Vector3(x, y, z);

// ---------------------------------------------------------------- the painted sheet

const SHEET = 1024;
/** regions of the sheet: x, y, width, height in canvas pixels */
export const CELLS = {
  band: [0, 0, 1024, 124], stripes: [0, 132, 64, 124], panel: [0, 264, 1024, 300], chevrons: [0, 572, 452, 384],
  star: [460, 572, 192, 192], window: [660, 572, 192, 192], hood: [460, 772, 560, 110], board: [460, 890, 560, 90],
  plate: [0, 964, 120, 60], unit: [128, 964, 200, 60],
} as const;
type Cell = keyof typeof CELLS;

/** a quad showing one cell: width and height in metres, facing +z before it is turned */
function decal(cell: Cell, w: number, h: number): THREE.PlaneGeometry {
  const [x, y, cw, ch] = CELLS[cell];
  const g = new THREE.PlaneGeometry(w, h);
  const uv = g.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (x + uv.getX(i) * cw) / SHEET, 1 - (y + (1 - uv.getY(i)) * ch) / SHEET);
  return g;
}
/** on the side s (-1 left, +1 right) at |x|; on the back face at z */
const onSide = (g: THREE.BufferGeometry, s: number, x: number, y: number, z: number): THREE.BufferGeometry => g.rotateY((s * Math.PI) / 2).translate(s * x, y, z);
const onBack = (g: THREE.BufferGeometry, x: number, y: number, z: number): THREE.BufferGeometry => g.translate(x, y, z);

function decals(): THREE.BufferGeometry {
  const list: THREE.BufferGeometry[] = [];
  const bx0 = BOX.x + 0.02, zm = (BOX.z0 + BOX.z1) / 2, zb = BOX.z1 + 0.012;
  for (const s of [-1, 1]) {
    list.push(onSide(decal('band', BOX.z1 - BOX.z0 - 0.02, 0.4), s, bx0, 1.24, zm));
    list.push(onSide(decal('stripes', 2.18, 0.4), s, CAB_X + 0.012, 1.24, -1.11));
    // on the kerb side the lettering sits behind the side door, a size smaller
    list.push(s < 0 ? onSide(decal('panel', 3.2, 0.94), s, bx0, 1.98, zm) : onSide(decal('panel', 2.25, 0.66), s, bx0, 1.98, 2.24));
    list.push(onSide(decal('star', 0.34, 0.34), s, CAB_X + 0.014, 0.85, -1.45));
    list.push(onSide(decal('star', 0.5, 0.5), s, bx0 + 0.002, 0.78, 0.62));
    list.push(onSide(decal('unit', 0.4, 0.12), s, CAB_X + 0.014, 0.9, -0.55));
  }
  list.push(onBack(decal('chevrons', 2.36, 2.0), 0, 1.76, zb - 0.004));
  list.push(onBack(decal('board', 1.7, 0.27), 0, 2.4, zb + 0.022));
  for (const x of [-0.5, 0.5]) {
    list.push(onBack(decal('window', 0.56, 0.56), x, 1.86, zb + 0.022));
    list.push(onBack(decal('star', 0.34, 0.34), x, 1.34, zb + 0.022));
  }
  list.push(onBack(decal('unit', 0.34, 0.1), 0.66, 0.9, zb + 0.022));
  list.push(onBack(decal('plate', 0.34, 0.17), -0.66, 0.9, zb + 0.024));
  list.push(decal('plate', 0.34, 0.17).rotateY(Math.PI).translate(0, 0.72, -3.652));
  // the word on the bonnet, mirrored for the driver ahead: it lies on the slope with its head to the nose
  const rise = Math.atan2(1.45 - 1.26, 3.42 - 2.18);
  list.push(decal('hood', 1.6, 0.32).rotateX(-Math.PI / 2).rotateY(Math.PI).rotateX(-rise).translate(0, (1.26 + 1.45) / 2 + 0.014, -2.8));
  return join(list);
}

/** our own mark: six round-ended blue arms, a white ring, a brownstone stoop inside */
function star(x: CanvasRenderingContext2D, cx: number, cy: number, r: number): void {
  x.save(); x.translate(cx, cy);
  x.lineCap = 'round';
  for (const [w, col] of [[r * 0.46, '#ffffff'], [r * 0.36, '#1d4fa8']] as const) {
    x.strokeStyle = col; x.lineWidth = w;
    for (let i = 0; i < 6; i++) { const a = (i * Math.PI) / 3 - Math.PI / 2; x.beginPath(); x.moveTo(0, 0); x.lineTo(Math.cos(a) * r * 0.76, Math.sin(a) * r * 0.76); x.stroke(); }
  }
  x.fillStyle = '#1d4fa8'; x.strokeStyle = '#ffffff'; x.lineWidth = r * 0.06;
  x.beginPath(); x.arc(0, 0, r * 0.4, 0, Math.PI * 2); x.fill(); x.stroke();
  // three steps and a door
  x.fillStyle = '#ffffff';
  for (let i = 0; i < 3; i++) x.fillRect(-r * (0.28 - i * 0.07), r * (0.2 - i * 0.1), r * (0.56 - i * 0.14), r * 0.08);
  x.fillRect(-r * 0.09, -r * 0.24, r * 0.18, r * 0.24);
  x.restore();
}

/** letters along an arc: the middle of the arch at (cx, top), radius rad */
function archText(x: CanvasRenderingContext2D, text: string, cx: number, top: number, rad: number): void {
  const total = x.measureText(text).width;
  let at = -total / 2;
  for (const ch of text) {
    const w = x.measureText(ch).width, a = (at + w / 2) / rad;
    x.save(); x.translate(cx + Math.sin(a) * rad, top + rad - Math.cos(a) * rad); x.rotate(a); x.fillText(ch, 0, 0); x.restore();
    at += w;
  }
}

export function paintSheet(x: CanvasRenderingContext2D): void {
  const RedCss = '#c41f24', GREEN = '#1c7a3c', INK = '#141416';
  const serif = FACES.serifCaps.family, grot = FACES.grot.family;
  x.clearRect(0, 0, SHEET, SHEET);
  x.textAlign = 'center'; x.textBaseline = 'middle';
  const stripes = (cx: number, cy: number, w: number, h: number): void => {
    // green, black, the red band, black, green
    const rows: Array<[number, string]> = [[0.07, GREEN], [0.035, '#f3f3f0'], [0.05, INK], [0.69, RedCss], [0.05, INK], [0.035, '#f3f3f0'], [0.07, GREEN]];
    let y = cy;
    for (const [share, col] of rows) { x.fillStyle = col; x.fillRect(cx, y, w, Math.ceil(share * h)); y += share * h; }
  };
  { const [cx, cy, w, h] = CELLS.band; stripes(cx, cy, w, h); x.fillStyle = '#ffffff'; x.font = `72px ${grot}`; x.fillText('A M B U L A N C E', cx + w / 2, cy + h / 2 + 3, w * 0.8); }
  { const [cx, cy, w, h] = CELLS.stripes; stripes(cx, cy, w, h); }
  {
    const [cx, cy, w] = CELLS.panel, mid = cx + w / 2;
    x.fillStyle = RedCss;
    x.font = `bold 74px ${serif}`;
    archText(x, MEDIC_NAME, mid, cy + 70, 900);
    x.font = `bold 52px ${serif}`;
    x.fillText('VOLUNTEER AMBULANCE', mid, cy + 154, w * 0.72);
    x.fillText('C R E W', mid, cy + 208, w * 0.7);
    x.fillStyle = GREEN; x.font = `62px ${FACES.brush.family}`;
    x.fillText(MEDIC_SINCE, cx + w * 0.8, cy + 212, 260);
    x.fillStyle = RedCss; x.font = `bold 40px ${serif}`;
    x.fillText(MEDIC_SERVES, mid, cy + 268, w * 0.96);
    star(x, cx + 78, cy + 150, 70);
    star(x, cx + w - 78, cy + 120, 70);
  }
  {
    const [cx, cy, w, h] = CELLS.chevrons;
    x.save(); x.beginPath(); x.rect(cx, cy, w, h); x.clip();
    x.fillStyle = '#f3f3f0'; x.fillRect(cx, cy, w, h);
    x.fillStyle = RedCss;
    const step = 96, rise = w * 0.42;
    for (let y = -rise; y < h + step; y += step) {
      x.beginPath();
      x.moveTo(cx, cy + y + rise); x.lineTo(cx + w / 2, cy + y); x.lineTo(cx + w, cy + y + rise);
      x.lineTo(cx + w, cy + y + rise + step / 2); x.lineTo(cx + w / 2, cy + y + step / 2); x.lineTo(cx, cy + y + rise + step / 2);
      x.closePath(); x.fill();
    }
    x.restore();
  }
  { const [cx, cy, w, h] = CELLS.star; star(x, cx + w / 2, cy + h / 2, w * 0.49); }
  {
    const [cx, cy, w, h] = CELLS.window;
    const round = (px: number, py: number, pw: number, ph: number, rad: number, col: string): void => { x.fillStyle = col; x.beginPath(); x.roundRect(px, py, pw, ph, rad); x.fill(); };
    round(cx + 2, cy + 2, w - 4, h - 4, 26, '#9aa0a6');
    round(cx + 12, cy + 12, w - 24, h - 24, 18, '#1b252d');
    x.strokeStyle = 'rgba(190,215,235,0.25)'; x.lineWidth = 14;
    x.beginPath(); x.moveTo(cx + 30, cy + h - 40); x.lineTo(cx + 90, cy + 26); x.stroke();
    star(x, cx + w / 2, cy + h / 2, w * 0.17);
  }
  {
    const [cx, cy, w, h] = CELLS.hood;
    x.save(); x.translate(cx + w / 2, cy + h / 2); x.scale(-1, 1);
    x.fillStyle = RedCss; x.font = `86px ${grot}`; x.fillText('AMBULANCE', 0, 4, w - 12);
    x.restore();
  }
  {
    const [cx, cy, w, h] = CELLS.board;
    x.fillStyle = '#f7f7f4'; x.fillRect(cx, cy, w, h);
    x.strokeStyle = RedCss; x.lineWidth = 4; x.strokeRect(cx + 4, cy + 4, w - 8, h - 8);
    x.fillStyle = RedCss; x.font = `bold 36px ${serif}`;
    x.fillText(`${MEDIC_NAME} VOLUNTEER`, cx + w / 2, cy + 28, w - 30);
    x.fillText('AMBULANCE CREW', cx + w / 2, cy + 64, w - 30);
  }
  {
    const [cx, cy, w, h] = CELLS.plate;
    x.fillStyle = '#f4f2ea'; x.fillRect(cx, cy, w, h);
    x.fillStyle = '#1c3f94'; x.fillRect(cx, cy, w, 12);
    x.fillStyle = '#c9a227'; x.fillRect(cx, cy + h - 10, w, 10);
    x.fillStyle = '#1c3f94'; x.font = `bold 24px Arial, Helvetica, sans-serif`; x.fillText(MEDIC_PLATE, cx + w / 2, cy + 31, w - 10);
  }
  { const [cx, cy, w, h] = CELLS.unit; x.fillStyle = INK; x.font = `44px ${grot}`; x.fillText(MEDIC_UNIT, cx + w / 2, cy + h / 2, w - 6); }
}

let sheetMat: THREE.MeshStandardMaterial | null = null;
export function medicSheetMaterial(): THREE.Material {
  if (sheetMat) return sheetMat;
  sheetMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.45, metalness: 0.05, alphaTest: 0.5, name: 'medicSheet' });
  if (typeof document === 'undefined') return sheetMat;
  const c = createCanvas(SHEET, SHEET);
  const x = c.getContext('2d');
  if (!x) return sheetMat;
  paintSheet(x as CanvasRenderingContext2D);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  sheetMat.map = tex;
  // the sign fonts may arrive after the first paint: paint once more when they do
  void loadSignFonts().then(() => { paintSheet(x as CanvasRenderingContext2D); tex.needsUpdate = true; });
  return sheetMat;
}

// ---------------------------------------------------------------- the body

export function medicParts(_spec: VehicleSpec, _refine: 1 | 2): CarParts {
  const paint: THREE.BufferGeometry[] = [], glass: THREE.BufferGeometry[] = [], trim: THREE.BufferGeometry[] = [];
  const head: THREE.BufferGeometry[] = [], tail: THREE.BufferGeometry[] = [];

  // ---- the box: square corners, a wheel arch cut from its underside, the floor a step lower than the cab's
  paint.push(profile([[BOX.z0, BOX.y0], ...arch(Z_REAR, BOX.y0, 0.56), [BOX.z1, BOX.y0], [BOX.z1, BOX.y1], [BOX.z0, BOX.y1]], BOX.x));
  // ---- the cab: nose, bonnet and lower body in one profile, then pillars and roof
  paint.push(profile([[-3.45, 0.62], ...arch(Z_FRONT, 0.62, 0.55), [-0.02, 0.62], [-0.02, BELT], [-2.18, BELT], [-3.42, 1.26], [-3.46, 1.14]], CAB_X));
  pbox(paint, -0.99, 0.99, 2.04, 2.15, -1.62, -0.02);                     // roof
  for (const s of [-1, 1]) {
    const x0 = s * 0.99, x1 = s * 0.91;
    pbox(paint, Math.min(x0, x1), Math.max(x0, x1), BELT, 2.05, -0.14, -0.02);   // rear pillar
    pbox(paint, Math.min(x0, x1), Math.max(x0, x1), BELT, 2.05, -0.92, -0.82);   // the pillar between the two side windows
    const a = new THREE.BoxGeometry(0.08, 0.82, 0.1).rotateX(Math.atan2(0.56, 0.6)).translate(s * 0.95, 1.75, -1.88); // screen pillar
    paint.push(a);
    // side glass: the door's (slanted front edge) and the back window of the extended cab
    const xg = s * 0.975;
    const corners = [v(xg, BELT, -2.1), v(xg, BELT, -0.92), v(xg, 2.05, -0.92), v(xg, 2.05, -1.56)];
    const rear = [v(xg, BELT, -0.82), v(xg, BELT, -0.14), v(xg, 2.05, -0.14), v(xg, 2.05, -0.82)];
    for (const q of [corners, rear]) {
      // seen from +x the order runs toward -z
      glass.push(s > 0 ? quad(q[1], q[0], q[3], q[2]) : quad(q[0], q[1], q[2], q[3]));
    }
  }
  pbox(paint, -0.91, 0.91, BELT, 2.05, -0.1, -0.02);                        // the cab's back wall
  glass.push(quad(v(0.92, BELT + 0.02, -2.16), v(-0.92, BELT + 0.02, -2.16), v(-0.92, 2.06, -1.6), v(0.92, 2.06, -1.6)));

  // ---- chassis, running board, fuel step
  box(trim, TRIM_DARK, -0.6, 0.6, 0.42, 0.7, -3.3, 3.4);
  for (const s of [-1, 1]) {
    const x = (n: number): number => s * n;
    const sb = (hex: number, a: number, b: number, y0: number, y1: number, z0: number, z1: number): void => box(trim, hex, Math.min(x(a), x(b)), Math.max(x(a), x(b)), y0, y1, z0, z1);
    sb(TRIM_GREY, 0.95, 1.18, 0.46, 0.54, -2.02, -0.06);                   // step under the doors
    sb(TRIM_CHROME, 1.17, 1.19, 0.47, 0.53, -2.0, -0.08);
    // wheel arch flares
    for (const [z, r, out] of [[Z_FRONT, 0.57, 1.09], [Z_REAR, 0.58, 1.23]] as const) {
      const p = arch(z, z < 0 ? 0.62 : BOX.y0, r, 7);
      for (let i = 0; i + 1 < p.length; i++) {
        const dz = p[i + 1][0] - p[i][0], dy = p[i + 1][1] - p[i][1];
        trim.push(colored(new THREE.BoxGeometry(0.05, 0.07, Math.hypot(dz, dy) + 0.02).rotateX(-Math.atan2(dy, dz)).translate(x(out - 0.02), (p[i][1] + p[i + 1][1]) / 2, (p[i][0] + p[i + 1][0]) / 2), TRIM_DARK));
      }
    }
    // the big square mirrors on two arms
    sb(TRIM_DARK, 1.0, 1.34, 1.55, 1.59, -2.06, -2.02);
    sb(TRIM_DARK, 1.0, 1.34, 1.92, 1.96, -2.0, -1.96);
    sb(TRIM_DARK, 1.3, 1.46, 1.5, 2.02, -2.12, -1.98);
    sb(TRIM_CHROME, 1.31, 1.45, 1.53, 1.99, -1.98, -1.97);
    // door seams and handles on the cab
    for (const z of [-2.1, -0.87]) sb(TRIM_GREY, 1.045, 1.054, 0.66, BELT - 0.02, z - 0.007, z + 0.007);
    sb(TRIM_CHROME, 1.05, 1.075, 1.33, 1.37, -1.08, -0.92);
    // roof trim of the box: a drip rail, corner posts
    sb(TRIM_CHROME, 1.19, 1.215, 2.78, 2.82, BOX.z0, BOX.z1);
    for (const z of [BOX.z0 + 0.02, BOX.z1 - 0.02]) sb(TRIM_CHROME, 1.185, 1.212, BOX.y0, BOX.y1, z - 0.02, z + 0.02);
    // diamond plate along the foot of the box
    sb(TRIM_GREY, 1.195, 1.215, BOX.y0, 0.68, BOX.z0, 1.17);
    sb(TRIM_GREY, 1.195, 1.215, BOX.y0, 0.68, 2.33, BOX.z1);
  }
  // compartment doors: seams and chrome latches (the right side has the side door with its window)
  const seam = (s: number, z0: number, z1: number, y0: number, y1: number): void => {
    const x0 = Math.min(s * 1.2, s * 1.216), x1 = Math.max(s * 1.2, s * 1.216);
    box(trim, TRIM_GREY, x0, x1, y1 - 0.012, y1, z0, z1);
    box(trim, TRIM_GREY, x0, x1, y0, y0 + 0.012, z0, z1);
    box(trim, TRIM_GREY, x0, x1, y0, y1, z0, z0 + 0.012);
    box(trim, TRIM_GREY, x0, x1, y0, y1, z1 - 0.012, z1);
    box(trim, TRIM_CHROME, Math.min(s * 1.2, s * 1.235), Math.max(s * 1.2, s * 1.235), (y0 + y1) / 2 - 0.03, (y0 + y1) / 2 + 0.03, z1 - 0.14, z1 - 0.05);
  };
  seam(-1, 0.16, 0.92, 0.6, 2.4);
  seam(-1, 0.98, 1.6, 1.5, 2.4);
  seam(-1, 2.36, 3.36, 0.6, 2.4);
  seam(1, 0.24, 1.08, 0.6, 2.45);                                           // the side door
  seam(1, 2.36, 3.36, 0.6, 2.4);
  box(trim, TRIM_CHROME, 1.2, 1.222, 1.8, 2.28, 0.44, 0.88);
  box(trim, 0x1b252d, 1.2, 1.226, 1.84, 2.24, 0.48, 0.84);                   // its small window (over the lettering sheet)
  box(trim, TRIM_GREY, 1.0, 1.24, 0.38, 0.46, 0.3, 1.02);                    // the step at the side door

  // ---- the nose: grille, bumper, push bar, amber corners
  box(trim, TRIM_CHROME, -0.66, 0.66, 0.74, 1.2, -3.475, -3.44);
  box(trim, TRIM_DARK, -0.6, 0.6, 0.78, 1.16, -3.49, -3.47);
  for (let i = 0; i < 4; i++) box(trim, TRIM_CHROME, -0.6, 0.6, 0.83 + i * 0.09, 0.855 + i * 0.09, -3.5, -3.48);
  box(trim, TRIM_CHROME, -1.08, 1.08, 0.56, 0.78, -3.56, -3.42);
  box(trim, TRIM_DARK, -1.06, 1.06, 0.46, 0.56, -3.54, -3.42);
  for (const x of [-0.62, 0.62]) box(trim, TRIM_DARK, x - 0.045, x + 0.045, 0.52, 1.36, -3.64, -3.57);
  for (const y of [0.92, 1.31]) trim.push(colored(cylX(0.035, 1.66, 0, y, -3.61, 8), TRIM_DARK));
  for (const x of [-0.83, 0.83]) box(trim, TRIM_DARK, x - 0.03, x + 0.03, 0.92, 1.31, -3.62, -3.58);
  for (let i = 0; i < 5; i++) head.push(bx(0.14, 0.05, 0.05, -0.42 + i * 0.21, 1.37, -3.61)); // the row of small lamps on the bar
  for (const s of [-1, 1]) {
    box(trim, TRIM_CHROME, s * 0.87 - 0.17, s * 0.87 + 0.17, 0.9, 1.16, -3.47, -3.44);
    head.push(bx(0.27, 0.19, 0.03, s * 0.87, 1.03, -3.48));
    box(trim, AMBER, s * 1.02 - 0.03, s * 1.02 + 0.03, 0.9, 1.14, -3.47, -3.42);
  }
  for (const x of [-0.72, -0.36, 0, 0.36, 0.72]) box(trim, AMBER, x - 0.055, x + 0.055, 2.15, 2.19, -1.58, -1.5); // cab roof markers

  // ---- the scene light on its arm, at the front of the box
  trim.push(colored(cylZ(0.025, 0.42, 0.86, 2.92, -0.12, 6), TRIM_CHROME));
  box(trim, TRIM_CHROME, 0.835, 0.885, 2.8, 2.94, 0.06, 0.11);
  box(trim, TRIM_DARK, 0.74, 0.98, 2.84, 3.0, -0.4, -0.32);
  head.push(bx(0.2, 0.12, 0.02, 0.86, 2.92, -0.41));

  // ---- the back: two doors, latches, the diamond-plate step bumper, tail lamps
  const zb = BOX.z1;
  box(trim, TRIM_GREY, -0.008, 0.008, 0.78, 2.56, zb, zb + 0.016);
  for (const x of [-1.04, 1.04]) box(trim, TRIM_GREY, x - 0.007, x + 0.007, 0.78, 2.56, zb, zb + 0.016);
  for (const y of [0.78, 2.56]) box(trim, TRIM_GREY, -1.04, 1.04, y - 0.007, y + 0.007, zb, zb + 0.016);
  for (const x of [-0.1, 0.1]) box(trim, TRIM_CHROME, x - 0.025, x + 0.025, 1.42, 1.66, zb, zb + 0.045);
  box(trim, TRIM_GREY, -1.2, 1.2, 0.5, 0.62, zb, 3.65);
  for (let i = 0; i < 22; i++) for (let j = 0; j < 2; j++) box(trim, TRIM_CHROME, -1.14 + i * 0.105 + (j ? 0.05 : 0), -1.09 + i * 0.105 + (j ? 0.05 : 0), 0.62, 0.628, zb + 0.04 + j * 0.08, zb + 0.07 + j * 0.08);
  for (const x of [-1.08, 1.08]) {
    box(trim, TRIM_CHROME, x - 0.1, x + 0.1, 0.86, 1.2, zb, zb + 0.02);
    tail.push(bx(0.14, 0.28, 0.03, x, 1.03, zb + 0.03));
  }

  // ---- the lamps round the top of the box (every other one red, the rest white), each in a chrome frame
  const sets: [THREE.BufferGeometry[], THREE.BufferGeometry[]] = [[], []];
  const lamp = (set: number, w: number, h: number, d: number, x: number, y: number, z: number): void => {
    sets[set].push(bx(w, h, d, x, y, z));
  };
  for (const s of [-1, 1]) {
    [0.3, 1.0, 2.5, 3.2].forEach((z, i) => {
      box(trim, TRIM_CHROME, Math.min(s * 1.2, s * 1.222), Math.max(s * 1.2, s * 1.222), 2.54, 2.72, z - 0.17, z + 0.17);
      lamp((i + (s > 0 ? 0 : 1)) % 2, 0.035, 0.12, 0.27, s * 1.232, 2.63, z);
    });
  }
  [-0.95, -0.4, 0.4, 0.95].forEach((x, i) => {
    box(trim, TRIM_CHROME, x - 0.17, x + 0.17, 2.6, 2.78, zb, zb + 0.022);
    lamp(i % 2, 0.27, 0.12, 0.035, x, 2.69, zb + 0.035);
    box(trim, TRIM_CHROME, x - 0.17, x + 0.17, 2.34, 2.52, BOX.z0 - 0.022, BOX.z0);
    lamp((i + 1) % 2, 0.27, 0.12, 0.035, x, 2.43, BOX.z0 - 0.035);
  });
  // vents and hatches on the roof
  box(trim, TRIM_GREY, -0.4, 0.4, 2.8, 2.85, 1.2, 1.9);
  box(trim, CLEAR, -0.25, 0.25, 2.8, 2.83, 2.3, 2.7);

  // ---- axles (the wheels themselves are the game's, with stud rings added below)
  for (const z of [Z_FRONT, Z_REAR]) trim.push(colored(cylX(0.07, 1.9, 0, R, z, 6), TRIM_DARK));

  return {
    paint: join(paint),
    glass: join(glass),
    trim: join(trim),
    lampHead: join(head),
    lampTail: join(tail),
    plate: decals(),
    wheels: [
      { x: -0.96, z: Z_FRONT, front: true }, { x: -1.02, z: Z_REAR, front: false },
      { x: 0.96, z: Z_FRONT, front: true }, { x: 1.02, z: Z_REAR, front: false },
    ],
    wheelR: R,
    wheelW: WW,
    dualRear: true,
    lightbar: { lens: join(sets[0]), lensB: join(sets[1]), off: LAMP_OFF, a: v(0, 0, 0), b: v(0, 0, 0) },
    sections: 2,
    cabin: {
      hw: 0.9, dashY: 1.47, dashZ: -1.82,
      wheelX: -0.5, wheelY: 1.42, wheelZ: -1.55, wheelTilt: 0.4,
      seatY: 1.0, seatZ: -1.08, seatX: 0.5, seatW: 0.56, seatD: 0.52, seatBackH: 0.72,
    },
  };
}

/** The wheels with a ring of chrome studs standing on the face (they turn with the wheel). */
export function studded(wheel: THREE.BufferGeometry, side: 1 | -1): THREE.BufferGeometry {
  const list: THREE.BufferGeometry[] = [wheel.index ? wheel.toNonIndexed() : wheel.clone()];
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const g = new THREE.CylinderGeometry(0.022, 0.028, 0.06, 6).rotateZ(-side * Math.PI / 2).translate(side * WW * 0.52, Math.cos(a) * R * 0.4, Math.sin(a) * R * 0.4);
    const uv = g.attributes.uv as THREE.BufferAttribute;
    for (let k = 0; k < uv.count; k++) uv.setXY(k, 0.5, 0.005); // the silver spot of the tyre texture (carModel.ts UV_CAP)
    list.push(g.toNonIndexed());
    g.dispose();
  }
  const m = mergeGeometries(list, false);
  if (!m) throw new Error('carMedic: wheel merge failed');
  return m;
}

/** A warm-white work-truck cab: flat dash, bench-width buckets, a radio and the jump bag. */
const KIT: CabinKit = {
  family: 'truck', dash: 'slab', spokes: 2, rim: 'truck', seat: 'captain', seatCol: 0x2a3a52, seatAlt: 0x3a4c68, dashCol: 0x222327, trimCol: 0x3d3f44,
  shift: 'column', props: ['radio', 'jumpbag'], key: 'medic',
};

const LOOK: CarLook = {
  wheel: 'steel', lowered: 0, tint: 0, roof: 'none', stickers: [], rideshare: -1, dirt: 0, rust: 0, dents: 0, primer: 0,
  livery: 0, unmarked: false, key: 'medic', condKey: 'medic',
};

function paint(materials: IMaterialLibrary): THREE.Material { return materials.carPaint(MEDIC_PAINT); }

const studCache = new Map<THREE.BufferGeometry, THREE.BufferGeometry>();
const stud = (g: THREE.BufferGeometry, side: 1 | -1): THREE.BufferGeometry => {
  let out = studCache.get(g);
  if (!out) studCache.set(g, (out = studded(g, side)));
  return out;
};

customCars.medic = {
  parts: medicParts, paint, plate: medicSheetMaterial, kit: KIT, look: LOOK,
  wheels: (w) => ({ right: stud(w.right, 1), left: stud(w.left, -1) }),
};
