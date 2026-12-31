/**
 * ARCADE3: what makes LOST QUARTER a place and not a room with cabinets in it: the change booth and its glass, a shelf of sad
 * prizes, a pay phone, a mop in the leak bucket, cables taped down, a path worn into the carpet, a missing ceiling tile and a duct,
 * notices, the coloured light off the tubes, and cigarette smoke under the lamps (not on the phone tier). All our own drawing.
 * One painted sheet; five draws: solid things, glass and floor wear, light, haze, the curl off the ashtray. Nobody is shown smoking.
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Rng } from '@/core/Rng';
import { textureTier } from '@/textures/texTier';
import { CABINETS, ROOM_D, ROOM_H, ROOM_W, cabinetPoint } from './layout';
import { BOOTH, PRIZES_X } from './booth';

import { POSTERS_ON, posterMesh } from '@/world/posters/posterSheet';

export interface Dressing { group: THREE.Group; update(t: number): void }

type G = CanvasRenderingContext2D;
type Rect = readonly [x: number, y: number, w: number, h: number];
const HAND = '"Permanent Marker", "Comic Sans MS", cursive';
/** plain colours, a row of little squares on the sheet; the first is white */
const C = ['#ffffff', '#3a2430', '#6a4a2a', '#b02a24', '#d8a83a', '#2f8a58', '#1a161c', '#8a8678', '#e8e0c8', '#c2407a', '#3a8ac8', '#9ac83a', '#5a5862', '#c8b83a', '#e87ac0', '#04030a'] as const;
type Col = (typeof C)[number];

export function buildDressing(): Dressing {
  const group = new THREE.Group(); group.name = 'arcade-dressing';
  if (typeof document === 'undefined') return { group, update: () => undefined };
  const rng = new Rng(1983);
  const S = 1024;
  const canvas = document.createElement('canvas'); canvas.width = canvas.height = S;
  const g = canvas.getContext('2d')!;
  const map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
  const tex = (r: Rect, paint: (g: G, w: number, h: number) => void): Rect => {
    g.save(); g.translate(r[0], r[1]); g.beginPath(); g.rect(0, 0, r[2], r[3]); g.clip(); g.clearRect(0, 0, r[2], r[3]); paint(g, r[2], r[3]); g.restore(); return r;
  };
  const words = (t: string, x: number, y: number, size: number, color: string, tilt = 0, max?: number): void => { g.save(); g.translate(x, y); g.rotate(tilt); g.fillStyle = color; g.textAlign = 'center'; g.font = `${size}px ${HAND}`; g.fillText(t, 0, 0, max); g.restore(); };
  const disc = (x: number, y: number, r: number, color: string): void => { g.fillStyle = color; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
  const soft = (x: number, y: number, r: number, color: string): void => { const f = g.createRadialGradient(x, y, 1, x, y, r); f.addColorStop(0, color); f.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = f; g.fillRect(x - r, y - r, r * 2, r * 2); };
  const grime = (w: number, h: number, n: number): void => { for (let i = 0; i < n; i++) { g.globalAlpha = rng.range(0.05, 0.22); g.fillStyle = rng.chance(0.6) ? '#0b0806' : '#8a7a5c'; g.fillRect(rng.range(0, w), rng.range(0, h), rng.range(2, 30), rng.range(1, 7)); } g.globalAlpha = 1; };

  C.forEach((c, i) => { g.fillStyle = c; g.fillRect(i * 32, 992, 32, 32); });

  const into = (geo: THREE.BufferGeometry, [x, y, w, h]: Rect): THREE.BufferGeometry => {
    const uv = geo.getAttribute('uv') as THREE.BufferAttribute;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (x + 1 + uv.getX(i) * (w - 2)) / S, 1 - (y + 1 + (1 - uv.getY(i)) * (h - 2)) / S);
    return geo;
  };
  const paint = (geo: THREE.BufferGeometry, c: Col): THREE.BufferGeometry => {
    const uv = geo.getAttribute('uv') as THREE.BufferAttribute, x = C.indexOf(c) * 32 + 16;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, x / S, 1 - 1008 / S);
    return geo;
  };
  const solid: THREE.BufferGeometry[] = [], clear: THREE.BufferGeometry[] = [], light: THREE.BufferGeometry[] = [];
  const box = (w: number, h: number, d: number, c: Col, x: number, y: number, z: number, yaw = 0): void => { solid.push(paint(new THREE.BoxGeometry(w, h, d), c).rotateY(yaw).translate(x, y, z)); };
  const cyl = (r0: number, r1: number, h: number, c: Col, x: number, y: number, z: number, n = 8): void => { solid.push(paint(new THREE.CylinderGeometry(r0, r1, h, n), c).translate(x, y, z)); };
  const ball = (r: number, c: Col, x: number, y: number, z: number, sx = 1, sy = 1, sz = 1): void => { solid.push(paint(new THREE.SphereGeometry(r, 7, 5), c).scale(sx, sy, sz).translate(x, y, z)); };
  /** a flat picture standing at (x, y, z), turned `yaw` (0 faces south, the door) */
  const sheetAt = (to: THREE.BufferGeometry[], w: number, h: number, r: Rect, x: number, y: number, z: number, yaw = 0): void => { to.push(into(new THREE.PlaneGeometry(w, h), r).rotateY(yaw).translate(x, y, z)); };
  const flat = (to: THREE.BufferGeometry[], w: number, d: number, r: Rect, x: number, y: number, z: number, yaw = 0, down = false): void => { to.push(into(new THREE.PlaneGeometry(w, d), r).rotateX(down ? Math.PI / 2 : -Math.PI / 2).rotateY(yaw).translate(x, y, z)); };

  // ---------------------------------------------------------------- the change booth, south-west corner
  const { x0, x1, z0, z1 } = BOOTH, bw = x1 - x0, bd = z1 - z0, mx = (x0 + x1) / 2;
  const boards = tex([0, 0, 384, 192], (_, w, h) => {
    g.fillStyle = '#5a3a24'; g.fillRect(0, 0, w, h); g.fillStyle = '#3a2416'; for (let x = 0; x < w; x += 32) g.fillRect(x, 0, 3, h);
    g.fillStyle = '#e8e0c8'; g.save(); g.translate(192, 92); g.rotate(-0.02); g.fillRect(-130, -48, 260, 96); g.restore();
    words('NO CHANGE FOR BUSES', 192, 74, 25, '#8a1c1c', -0.02, 244); words('NO CHANGE FOR LAUNDRY', 192, 106, 23, '#1c1612', -0.02, 244); words('no change in me either', 192, 132, 18, '#1c1612', -0.02);
    grime(w, h, 120);
  });
  box(bw, 1.02, 0.1, '#6a4a2a', mx, 0.51, z0);
  sheetAt(solid, bw, 1.02, boards, mx, 0.51, z0 - 0.056, Math.PI);
  box(0.1, 1.02, bd, '#6a4a2a', x1, 0.51, z0 + bd / 2);
  sheetAt(solid, bd, 1.02, boards, x1 + 0.056, 0.51, z0 + bd / 2, Math.PI / 2);
  box(bw + 0.1, 0.07, 0.36, '#3a2430', mx, 1.05, z0 - 0.06);
  box(0.36, 0.07, bd, '#3a2430', x1 + 0.06, 1.05, z0 + bd / 2);
  // posts, the rail on top and the sign over it
  for (const [px, pz] of [[x1, z0], [x0 + 0.04, z0], [x1, z1 - 0.04]] as const) box(0.07, 2.1, 0.07, '#8a8678', px, 1.05, pz);
  box(bw, 0.07, 0.07, '#8a8678', mx, 2.1, z0); box(0.07, 0.07, bd, '#8a8678', x1, 2.1, z0 + bd / 2);
  const over = tex([0, 192, 384, 72], (_, w, h) => { g.fillStyle = '#14101c'; g.fillRect(0, 0, w, h); words('CHANGE BOOTH', 192, 38, 34, '#ffd23c', 0, 360); words('knock. it wont help', 192, 62, 18, '#9ae8ff'); });
  sheetAt(solid, 1.7, 0.32, over, mx, 2.3, z0 - 0.02, Math.PI);
  // the glass: scratched, a slot to pass money through, a card stuck on the inside
  const glass = tex([0, 264, 384, 192], (_, w, h) => {
    g.fillStyle = 'rgba(170,200,215,.13)'; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(235,245,255,.28)'; g.lineWidth = 1; for (let i = 0; i < 60; i++) { const x = rng.range(0, w), y = rng.range(0, h); g.beginPath(); g.moveTo(x, y); g.lineTo(x + rng.range(-24, 24), y + rng.range(-12, 12)); g.stroke(); }
    g.fillStyle = 'rgba(255,255,255,.1)'; g.beginPath(); g.moveTo(60, 0); g.lineTo(130, 0); g.lineTo(40, h); g.lineTo(-30, h); g.fill();
    g.strokeStyle = 'rgba(20,16,24,.9)'; g.lineWidth = 6; g.beginPath(); g.arc(150, 130, 24, 0, 7); g.stroke(); g.fillStyle = '#14101c'; g.fillRect(122, 180, 56, 12);
    g.fillStyle = 'rgba(232,224,200,.95)'; g.fillRect(268, 26, 98, 70); words('ON BREAK', 317, 52, 17, '#8a1c1c'); words('(sitting', 317, 72, 15, '#1c1612'); words('right here)', 317, 89, 15, '#1c1612');
  });
  sheetAt(clear, bw, 0.98, glass, mx, 1.58, z0, Math.PI);
  sheetAt(clear, bd, 0.98, glass, x1, 1.58, z0 + bd / 2, Math.PI / 2);
  // on the counter: a jar, a bell, rolls of quarters
  cyl(0.07, 0.07, 0.16, '#3a8ac8', x0 + 0.5, 1.17, z0 - 0.08); cyl(0.02, 0.06, 0.04, '#d8a83a', x0 + 1.5, 1.11, z0 - 0.1);
  for (let i = 0; i < 3; i++) box(0.05, 0.05, 0.13, '#8a8678', x0 + 0.95 + i * 0.07, 1.11, z0 - 0.04);

  // ---------------------------------------------------------------- the prize shelf, south wall: nobody has ever won enough
  const SX = PRIZES_X, SZ = z1 - 0.16;
  for (const y of [0.85, 1.3, 1.75]) box(1.7, 0.05, 0.3, '#6a4a2a', SX, y, SZ);
  for (const s of [-0.86, 0.86]) box(0.05, 1.3, 0.3, '#6a4a2a', SX + s, 1.3, SZ);
  // a bear with one eye, a duck, a single shoe, a kazoo, a plunger, a goldfish bowl with a note instead of a fish, spider rings
  ball(0.11, '#6a4a2a', SX - 0.6, 0.99, SZ, 1, 1.1, 0.9); ball(0.08, '#6a4a2a', SX - 0.6, 1.16, SZ); for (const s of [-1, 1]) ball(0.03, '#6a4a2a', SX - 0.6 + s * 0.065, 1.23, SZ); ball(0.014, '#1a161c', SX - 0.57, 1.18, SZ - 0.075);
  ball(0.08, '#c8b83a', SX - 0.1, 0.95, SZ, 1.2, 0.85, 1); ball(0.05, '#c8b83a', SX - 0.04, 1.05, SZ); box(0.06, 0.025, 0.04, '#b02a24', SX + 0.02, 1.045, SZ);
  box(0.22, 0.07, 0.1, '#e8e0c8', SX + 0.5, 0.91, SZ); box(0.1, 0.09, 0.1, '#e8e0c8', SX + 0.44, 0.97, SZ); box(0.22, 0.025, 0.11, '#b02a24', SX + 0.5, 0.88, SZ);
  cyl(0.025, 0.04, 0.2, '#e87ac0', SX - 0.55, 1.43, SZ);
  cyl(0.012, 0.012, 0.28, '#d8a83a', SX + 0.05, 1.52, SZ); cyl(0.035, 0.07, 0.07, '#b02a24', SX + 0.05, 1.36, SZ);
  ball(0.11, '#3a8ac8', SX + 0.55, 1.43, SZ, 1, 0.9, 1);
  for (let i = 0; i < 5; i++) solid.push(paint(new THREE.TorusGeometry(0.035, 0.009, 3, 8), ['#9ac83a', '#c2407a', '#d8a83a', '#3a8ac8', '#b02a24'][i] as Col).translate(SX - 0.6 + i * 0.3, 1.82, SZ));
  const tags = tex([384, 0, 384, 80], (_, w, h) => { g.fillStyle = '#e8e0c8'; g.fillRect(0, 0, w, h); words('PRIZES', 192, 34, 30, '#8a1c1c'); words('bear 9000 tickets. tickets discontinued', 192, 66, 19, '#1c1612', 0, 370); });
  sheetAt(solid, 1.5, 0.3, tags, SX, 2.05, z1 - 0.02, Math.PI);

  // ---------------------------------------------------------------- a pay phone that only takes calls
  const PX = 0.6, PZ = z1 - 0.07;
  box(0.34, 0.5, 0.12, '#5a5862', PX, 1.38, PZ); box(0.24, 0.12, 0.02, '#1a161c', PX, 1.5, PZ - 0.07);
  for (let i = 0; i < 9; i++) box(0.03, 0.03, 0.015, '#e8e0c8', PX - 0.055 + (i % 3) * 0.055, 1.37 - Math.floor(i / 3) * 0.055, PZ - 0.065);
  box(0.06, 0.26, 0.06, '#1a161c', PX - 0.215, 1.36, PZ - 0.07); for (const y of [1.48, 1.24]) box(0.08, 0.06, 0.09, '#1a161c', PX - 0.215, y, PZ - 0.07);
  solid.push(paint(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[-0.215, 1.21], [-0.24, 0.8], [-0.13, 0.62], [-0.06, 0.85], [-0.09, 1.13]].map(([x, y]) => new THREE.Vector3(PX + x, y, PZ - 0.06))), 20, 0.008, 4), '#1a161c'));
  const phone = tex([384, 80, 256, 112], (_, w, h) => { g.fillStyle = '#d8f04a'; g.fillRect(0, 0, w, h); words('PHONE', 128, 36, 30, '#1c1612'); words('incoming only', 128, 66, 22, '#1c1612'); words('its always for Dee', 128, 96, 20, '#8a1c1c'); });
  sheetAt(solid, 0.36, 0.16, phone, PX, 1.76, z1 - 0.02, Math.PI);

  // ---------------------------------------------------------------- the mop in the leak bucket, and a wet-floor sign
  solid.push(paint(new THREE.CylinderGeometry(0.016, 0.016, 1.35, 6), '#6a4a2a').rotateZ(-0.3).translate(3.55, 0.78, 2.6));
  ball(0.1, '#8a8678', 3.36, 0.2, 2.6, 1, 0.7, 1); box(0.12, 0.05, 0.05, '#b02a24', 3.38, 0.3, 2.6);
  const wet = tex([640, 80, 128, 192], (_, w, h) => { g.fillStyle = '#c8b83a'; g.fillRect(0, 0, w, h); words('WET', 64, 56, 40, '#1a161c'); words('since', 64, 96, 26, '#1a161c'); words('MARCH', 64, 130, 30, '#1a161c'); g.strokeStyle = '#1a161c'; g.lineWidth = 5; g.strokeRect(6, 6, w - 12, h - 12); });
  for (const s of [1, -1]) solid.push(into(new THREE.PlaneGeometry(0.3, 0.55), wet).rotateX(-0.22).rotateY(s > 0 ? Math.PI : 0).translate(2.55, 0.27, 2.75 - s * 0.063));

  // ---------------------------------------------------------------- gaffer tape over the leads, and one new lead to the booth
  const tape = tex([768, 80, 128, 32], (_, w, h) => { g.fillStyle = '#4a4a52'; g.fillRect(0, 0, w, h); g.fillStyle = '#6a6a72'; for (let x = 4; x < w; x += 7) g.fillRect(x, 0, 2, h); grime(w, h, 20); });
  for (const [x, z, yaw] of [[-0.9, -4.15, 0.3], [0.1, -4.33, -1.1], [2.1, -4.22, 1.3], [-5.62, -3.1, 0.2], [-5.2, -3.85, 0.9], [-3.6, -4.28, 1.5], [-6.1, 0.15, 0.1], [-6.9, -0.9, -0.5], [-1.0, 0.95, 0.2]] as const) flat(solid, 0.34, 0.09, tape, x, 0.026, z, yaw);
  // one new lead, run out to the two machines standing on the floor
  for (const [x, z, l, yaw] of [[-6.95, -0.62, 2.75, 0.82], [-6.65, 0.42, 1.55, Math.PI / 2], [0.35, 0.85, 2.5, Math.PI / 2 + 0.08]] as const) box(0.024, 0.018, l, '#1a161c', x, 0.014, z, yaw);

  // ---------------------------------------------------------------- the way people walk, worn into the carpet
  const worn = tex([0, 456, 512, 384], (_, w, h) => {
    // the sheet is the floor seen from above, the whole room; the paths run from the door to each machine
    const at = (x: number, z: number): [number, number] => [((x + ROOM_W / 2) / ROOM_W) * w, ((z + ROOM_D / 2) / ROOM_D) * h];
    const path = (pts: ReadonlyArray<readonly [number, number]>, r: number): void => {
      for (let i = 0; i + 1 < pts.length; i++) for (let k = 0; k < 1; k += 0.07) { const [x, y] = at(pts[i][0] + (pts[i + 1][0] - pts[i][0]) * k + rng.range(-0.15, 0.15), pts[i][1] + (pts[i + 1][1] - pts[i][1]) * k + rng.range(-0.15, 0.15)); soft(x, y, r * rng.range(0.8, 1.2), 'rgba(150,128,104,.11)'); }
    };
    path([[3.9, 4.3], [3.2, 1.6], [1.2, -0.8]], 24);
    for (const c of CABINETS) { const p = cabinetPoint(c, 0, 1.35); path(c.x < -5 && c.z < -1 ? [[1.2, -0.8], [-3.6, -1.4], [p.x, p.z]] : c.id === 'tadpole' ? [[1.2, -0.8], [-1.8, -0.7], [p.x, p.z]] : [[1.2, -0.8], [p.x, p.z]], 18); }
    path([[3.2, 1.6], [ROOM_W / 2 - 0.9, 1.6]], 16);
    for (let i = 0; i < 60; i++) { const [x, y] = at(rng.range(-ROOM_W / 2 + 1, ROOM_W / 2 - 1), rng.range(-3.5, 4)); disc(x, y, rng.range(1, 3), 'rgba(10,8,10,.55)'); }
  });
  flat(clear, ROOM_W, ROOM_D, worn, 0, 0.012, 0);

  // ---------------------------------------------------------------- the ceiling: a tile gone, a damp one, a duct
  const hole = tex([768, 112, 128, 128], (_, w, h) => { g.fillStyle = '#04030a'; g.fillRect(0, 0, w, h); g.strokeStyle = '#3a3628'; g.lineWidth = 7; g.strokeRect(0, 0, w, h); g.fillStyle = '#2a2420'; g.fillRect(10, 30, w - 20, 16); g.strokeStyle = '#b02a24'; g.lineWidth = 3; g.beginPath(); g.moveTo(20, 0); g.quadraticCurveTo(70, 90, 100, 60); g.stroke(); });
  flat(solid, 0.62, 0.62, hole, -0.9, ROOM_H - 0.006, 0.2, 0, true);
  solid.push(paint(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(-1.05, ROOM_H, 0.1), new THREE.Vector3(-0.95, ROOM_H - 0.3, 0.2), new THREE.Vector3(-0.78, ROOM_H - 0.36, 0.3), new THREE.Vector3(-0.72, ROOM_H - 0.24, 0.32)]), 14, 0.009, 4), '#b02a24'));
  const stain = tex([896, 0, 128, 128], () => { soft(64, 64, 62, 'rgba(90,56,20,.75)'); soft(48, 70, 34, 'rgba(60,34,12,.7)'); });
  for (const [x, z, r] of [[1.2, -1.4, 0.9], [-4.5, 1.4, 0.6], [5.6, 2.6, 0.7]] as const) flat(clear, r, r, stain, x, ROOM_H - 0.008, z, x, true);
  // one tile hanging on by a corner
  box(0.6, 0.025, 0.6, '#8a8678', 2.05, ROOM_H - 0.04, -1.5, 0.1);
  const DUCT = -ROOM_W / 2 + 1.45;
  box(0.34, 0.26, ROOM_D - 0.1, '#5a5862', DUCT, ROOM_H - 0.14, 0);
  for (let z = -3.6; z < 4; z += 1.5) box(0.38, 0.3, 0.05, '#8a8678', DUCT, ROOM_H - 0.14, z);

  // ---------------------------------------------------------------- the two out on the floor show their backs: people write on them
  const back = tex([384, 200, 256, 248], (_, w, h) => {
    g.fillStyle = '#1a161c'; g.fillRect(0, 0, w, h); for (let y = 30; y < 90; y += 12) { g.fillStyle = '#04030a'; g.fillRect(50, y, 156, 5); }
    g.save(); g.translate(128, 150); g.rotate(-0.06); g.fillStyle = '#e8e0c8'; g.fillRect(-92, -40, 184, 82); words('DO NOT', 0, -6, 30, '#8a1c1c'); words('UNPLUG (Dee)', 0, 28, 24, '#1c1612', 0, 170); g.restore();
    words('MOOSE 2', 70, 222, 26, '#9ae8ff', -0.2); words('wuz here', 180, 232, 22, '#ff9ab8', 0.12);
    grime(w, h, 90);
  });
  for (const id of ['tadpole', 'ld4']) { const c = CABINETS.find((k) => k.id === id)!, p = cabinetPoint(c, 0, -0.012); sheetAt(solid, c.w - 0.07, 0.66, back, p.x, 1.2, p.z, c.yaw + Math.PI); }

  // ---------------------------------------------------------------- notices
  const notice = (r: Rect, ground: string, lines: ReadonlyArray<readonly [string, number, string]>): Rect => tex(r, (_, w, h) => { g.fillStyle = ground; g.fillRect(0, 0, w, h); let y = 12; for (const [t, size, c] of lines) { y += size + 8; words(t, w / 2, y, size, c, rng.range(-0.02, 0.02), w - 14); } grime(w, h, 30); });
  const smoking = notice([512, 456, 256, 160], '#e8e0c8', [['NO SMOKING', 34, '#8a1c1c'], ['(indoors)', 20, '#1c1612'], ['(this is outdoors', 18, '#1c1612'], ['if you believe)', 18, '#1c1612']]);
  sheetAt(solid, 0.56, 0.35, smoking, -ROOM_W / 2 + 0.015, 1.78, 3.55, Math.PI / 2);
  const tilt = notice([768, 256, 256, 200], '#d8a83a', [['TILTING', 36, '#1c1612'], ['a machine', 24, '#1c1612'], ['= $2', 40, '#8a1c1c'], ['kicking it is free', 22, '#1c1612']]);
  sheetAt(solid, 0.5, 0.4, tilt, ROOM_W / 2 - 0.015, 1.72, -0.2, -Math.PI / 2);
  const hi = notice([512, 624, 256, 224], '#1a1a2a', [['HALL OF FAME', 26, '#ffd23c'], ['DEE  999999', 24, '#9ae8ff'], ['DEE  999998', 24, '#9ae8ff'], ['DEE  999997', 24, '#9ae8ff'], ['(self reported)', 18, '#ff9ab8']]);
  sheetAt(solid, 0.56, 0.5, hi, ROOM_W / 2 - 0.015, 1.72, 2.8, -Math.PI / 2);

  // ---------------------------------------------------------------- the claw machine that has not moved its claw in a year
  const KX = ROOM_W / 2 - 0.42, KZ = -2.6;
  box(0.76, 0.78, 0.76, '#3a8ac8', KX, 0.39, KZ); box(0.82, 0.06, 0.82, '#1a161c', KX, 0.81, KZ);
  for (const sx of [-0.35, 0.35]) for (const sz of [-0.35, 0.35]) box(0.05, 0.9, 0.05, '#8a8678', KX + sx, 1.29, KZ + sz);
  for (let i = 0; i < 9; i++) ball(0.11, (['#c2407a', '#d8a83a', '#9ac83a', '#6a4a2a', '#e87ac0'] as const)[i % 5], KX - 0.2 + (i % 3) * 0.2 + rng.range(-0.04, 0.04), 0.93 + (i === 4 ? 0.09 : 0), KZ - 0.2 + Math.floor(i / 3) * 0.2, 1, 0.9, 1);
  box(0.012, 0.34, 0.012, '#8a8678', KX + 0.08, 1.56, KZ); box(0.09, 0.03, 0.03, '#8a8678', KX + 0.08, 1.38, KZ); for (const s of [-1, 1]) box(0.015, 0.12, 0.015, '#8a8678', KX + 0.08 + s * 0.045, 1.32, KZ);
  box(0.82, 0.26, 0.82, '#b02a24', KX, 1.87, KZ);
  const grab = tex([640, 624, 384, 120], (_, w, h) => { g.fillStyle = '#b02a24'; g.fillRect(0, 0, w, h); words('GRABBY', 192, 68, 58, '#ffd23c'); words('everybody loses equally', 192, 104, 24, '#e8e0c8'); });
  sheetAt(solid, 0.76, 0.24, grab, KX - 0.415, 1.87, KZ, -Math.PI / 2);
  const cage = tex([640, 744, 192, 208], (_, w, h) => { g.fillStyle = 'rgba(180,220,235,.1)'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(255,255,255,.12)'; g.beginPath(); g.moveTo(20, 0); g.lineTo(60, 0); g.lineTo(10, h); g.lineTo(-30, h); g.fill(); });
  sheetAt(clear, 0.72, 0.9, cage, KX - 0.37, 1.29, KZ, -Math.PI / 2); for (const s of [-1, 1]) sheetAt(clear, 0.72, 0.9, cage, KX, 1.29, KZ + s * 0.37, s > 0 ? 0 : Math.PI);
  const broke = tex([832, 744, 192, 144], (_, w, h) => { g.fillStyle = '#e8e0c8'; g.fillRect(0, 0, w, h); words('OUT OF', 96, 50, 38, '#8a1c1c', -0.04); words('ORDER', 96, 90, 38, '#8a1c1c', -0.03); words('(the claw knows', 96, 116, 17, '#1c1612'); words('what it did)', 96, 135, 17, '#1c1612'); g.fillStyle = 'rgba(200,190,150,.8)'; g.fillRect(70, 0, 52, 14); });
  sheetAt(solid, 0.34, 0.255, broke, KX - 0.392, 1.34, KZ + 0.06, -Math.PI / 2);

  // ---------------------------------------------------------------- the ashtray, on the first laserdisc machine's control panel
  const host = CABINETS.find((c) => c.id === 'ld1') ?? CABINETS[CABINETS.length - 1];
  const tray = cabinetPoint(host, 0.22, 0.76), TRAY_Y = 1.04;
  cyl(0.065, 0.055, 0.035, '#8a8678', tray.x, TRAY_Y, tray.z, 10);
  box(0.085, 0.012, 0.012, '#e8e0c8', tray.x + 0.03, TRAY_Y + 0.026, tray.z, 0.5); box(0.015, 0.014, 0.014, '#d8a83a', tray.x + 0.072, TRAY_Y + 0.027, tray.z - 0.023, 0.5);
  box(0.05, 0.012, 0.012, '#e8e0c8', tray.x - 0.01, TRAY_Y + 0.024, tray.z + 0.02, -0.9);

  // ---------------------------------------------------------------- the light off the tubes, on the floor and up the ceiling
  const pool = tex([896, 456, 128, 128], () => { g.fillStyle = '#000'; g.fillRect(0, 0, 128, 128); soft(64, 64, 63, 'rgba(255,255,255,.95)'); });
  const HUES: ReadonlyArray<readonly [number, number, number]> = [[0.5, 0.28, 0.9], [0.95, 0.3, 0.55], [0.25, 0.6, 0.9], [0.3, 0.85, 0.4], [0.9, 0.55, 0.15]];
  const tint = (geo: THREE.BufferGeometry, [r, gg, b]: readonly [number, number, number], k: number): THREE.BufferGeometry => {
    const n = geo.getAttribute('position').count, col = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) col.set([r * k, gg * k, b * k], i * 3);
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    return geo;
  };
  CABINETS.forEach((c, i) => {
    const p = cabinetPoint(c, 0, 1.35), hue = HUES[i % HUES.length];
    light.push(tint(into(new THREE.PlaneGeometry(c.w + 0.7, 1.5), pool).rotateX(-Math.PI / 2).rotateY(c.yaw).translate(p.x, 0.018, p.z), hue, 0.42));
    const q = cabinetPoint(c, 0, 0.95);
    light.push(tint(into(new THREE.PlaneGeometry(c.w + 0.5, 1.1), pool).rotateX(Math.PI / 2).rotateY(c.yaw).translate(q.x, ROOM_H - 0.012, q.z), hue, 0.22));
  });
  // the booth has one bare bulb
  box(0.07, 0.09, 0.07, '#c8b83a', mx, ROOM_H - 0.25, z0 + 0.8); box(0.012, 0.2, 0.012, '#1a161c', mx, ROOM_H - 0.1, z0 + 0.8);
  for (const yaw of [0, Math.PI / 2]) light.push(tint(into(new THREE.PlaneGeometry(0.9, 0.9), pool).rotateY(yaw).translate(mx, ROOM_H - 0.3, z0 + 0.8), [1, 0.8, 0.45], 0.7));

  // ---------------------------------------------------------------- put together
  const made = (parts: THREE.BufferGeometry[], material: THREE.Material, name: string): THREE.Mesh => {
    for (const p of parts) if (!p.index) p.setIndex(Array.from({ length: p.getAttribute('position').count }, (_, i) => i));
    const geo = mergeGeometries(parts)!;
    for (const p of parts) p.dispose();
    const o = new THREE.Mesh(geo, material); o.name = name; group.add(o); return o;
  };
  made(solid, new THREE.MeshStandardMaterial({ map, roughness: 0.86, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: 0.07, side: THREE.DoubleSide }), 'arcade-things');
  made(clear, new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, side: THREE.DoubleSide }), 'arcade-glass');
  made(light, new THREE.MeshBasicMaterial({ map, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }), 'arcade-glow');

  // POSTERS: a dirty comic-cover poster on the back wall, crooked, half hidden by the machine pulled out in front of it
  if (POSTERS_ON) { const p = posterMesh('comic', 0.82, 0.13); p.position.set(1.62, 1.38, -ROOM_D / 2 + 0.02); group.add(p); }

  // ---------------------------------------------------------------- smoke: a slow layer under the lamps and a curl off the tray
  let haze: THREE.Mesh | null = null, curl: THREE.Points | null = null;
  if (textureTier() !== 'phone') {
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const s = c.getContext('2d')!;
    for (let i = 0; i < 46; i++) { const a = rng.range(0, 7), d = rng.range(0, 36), x = 64 + Math.cos(a) * d, y = 64 + Math.sin(a) * d, r = rng.range(10, 27); const f = s.createRadialGradient(x, y, 0, x, y, r); f.addColorStop(0, 'rgba(255,255,255,.12)'); f.addColorStop(1, 'rgba(255,255,255,0)'); s.fillStyle = f; s.fillRect(x - r, y - r, r * 2, r * 2); }
    const puff = new THREE.CanvasTexture(c);
    const layers: THREE.BufferGeometry[] = [];
    // flat drifts under the lamps, and thin upright ones round them so that it is seen from the door too
    for (const [x, y, z, w, d] of [[-2.4, 2.56, 0.6, 3.6, 2.6], [2.6, 2.5, 0.9, 3.4, 2.8], [0.2, 2.38, -1.4, 4.6, 2.4], [-3.6, 2.44, -1.0, 2.8, 2.6], [1.8, 2.62, -2.8, 3.6, 2.0], [-0.6, 2.66, 2.2, 3.8, 2.4]] as const) layers.push(new THREE.PlaneGeometry(w * 1.2, d).rotateX(-Math.PI / 2).rotateY(rng.range(-0.6, 0.6)).translate((x * ROOM_W) / 12, y, z));
    for (const [x, y, z, w, h] of [[-2.4, 2.35, 0.2, 2.8, 0.9], [2.6, 2.3, 0.4, 3.0, 1.0], [0.4, 2.3, -2.2, 4.2, 0.9], [-3.5, 2.2, -2.4, 2.4, 0.9]] as const) layers.push(new THREE.PlaneGeometry(w * 1.2, h).translate((x * ROOM_W) / 12, y, z));
    const geo = mergeGeometries(layers)!;
    for (const l of layers) l.dispose();
    haze = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: puff, color: '#b9b4ae', transparent: true, opacity: 0.34, depthWrite: false, side: THREE.DoubleSide }));
    haze.name = 'arcade-haze'; haze.renderOrder = 2; group.add(haze);
    // each puff fades as it rises (the fourth number of its colour), so it reads as one thread of smoke and not as beads
    const N = 34, pos = new Float32Array(N * 3), col = new Float32Array(N * 4);
    const cg = new THREE.BufferGeometry(); cg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); cg.setAttribute('color', new THREE.BufferAttribute(col, 4));
    curl = new THREE.Points(cg, new THREE.PointsMaterial({ map: puff, vertexColors: true, size: 0.2, transparent: true, depthWrite: false }));
    curl.name = 'arcade-curl'; curl.frustumCulled = false; curl.renderOrder = 3; group.add(curl);
  }

  const update = (t: number): void => {
    if (haze) { haze.position.set(Math.sin(t * 0.13) * 0.35, Math.sin(t * 0.31) * 0.03, Math.cos(t * 0.09) * 0.3); }
    if (curl) {
      const p = curl.geometry.getAttribute('position') as THREE.BufferAttribute;
      const col = curl.geometry.getAttribute('color') as THREE.BufferAttribute;
      for (let i = 0; i < p.count; i++) {
        const k = (t * 0.1 + i / p.count) % 1;
        col.setXYZW(i, 0.75, 0.73, 0.7, 0.62 * Math.min(1, k * 12) * (1 - k));
        p.setXYZ(i, tray.x + 0.05 + Math.sin(k * 9 - t * 0.9) * 0.1 * k, TRAY_Y + 0.05 + k * 0.8, tray.z + Math.cos(k * 7 - t * 0.6) * 0.07 * k);
      }
      p.needsUpdate = true; col.needsUpdate = true;
    }
  };
  update(0);
  return { group, update };
}
