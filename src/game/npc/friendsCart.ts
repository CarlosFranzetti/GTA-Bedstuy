/**
 * Berserker's cart of screens (docs/swarm/tasks/FRIENDS1.md; the model is scripts/dev/berserker-cart.ts, built in code, no maker's mark):
 * three draws (the frame, four wheels that turn, the screens), towed by its handle. The handle is at the cart's -z end, 0.95 m up.
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Vec2 } from '@/core/Math2';
import { hyp } from '@/core/Math2';

export const HANDLE_Z = 0.1, HANDLE_Y = 0.95, AXLE_Z = 1.14;
/** handle to the rear axle: the cart trails at this distance, as anything towed does */
export const TOW = AXLE_Z - HANDLE_Z;
const WHEEL_R = 0.152;
const WHEELS: ReadonlyArray<readonly [number, number]> = [[-0.31, 0.36], [0.31, 0.36], [-0.31, 1.14], [0.31, 1.14]];
const BLACK = '#17181a', RUBBER = '#0f0f10', STEEL = '#9b9da1';

function tint(g: THREE.BufferGeometry, color: string): THREE.BufferGeometry {
  const c = new THREE.Color(color), n = g.getAttribute('position').count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return g;
}

function frame(): { solid: THREE.BufferGeometry; screens: THREE.BufferGeometry } {
  const parts: THREE.BufferGeometry[] = [], shown: THREE.BufferGeometry[] = [];
  const put = (g: THREE.BufferGeometry, color: string, x: number, y: number, z: number, rx = 0): void => { if (rx) g.rotateX(rx); parts.push(tint(g.translate(x, y, z), color)); };
  const box = (w: number, h: number, d: number, color: string, x: number, y: number, z: number, rx = 0): void => put(new THREE.BoxGeometry(w, h, d), color, x, y, z, rx);
  const rod = (r: number, len: number, color: string, x: number, y: number, z: number, axis: 'x' | 'y' | 'z' = 'y'): void => {
    const g = new THREE.CylinderGeometry(r, r, len, 8); if (axis === 'x') g.rotateZ(Math.PI / 2); if (axis === 'z') g.rotateX(Math.PI / 2); put(g, color, x, y, z);
  };
  // two trays with lips, four posts, forks, the handle
  for (const [y, h] of [[0.4, 0.13], [0.9, 0.07]] as const) {
    box(0.6, 0.02, 1.08, BLACK, 0, y, 0.75);
    for (const s of [-1, 1]) { box(0.02, h, 1.1, BLACK, s * 0.3, y + h / 2, 0.75); box(0.6, h, 0.02, BLACK, 0, y + h / 2, 0.75 + s * 0.54); }
  }
  for (const x of [-0.27, 0.27]) for (const z of [0.26, 1.24]) rod(0.019, 0.6, BLACK, x, 0.66, z);
  for (const [x, z] of WHEELS) box(0.05, 0.1, 0.05, BLACK, x * 0.86, 0.35, z);
  rod(0.016, 0.4, RUBBER, 0, HANDLE_Y, HANDLE_Z, 'x'); for (const x of [-0.2, 0.2]) rod(0.013, 0.16, BLACK, x, HANDLE_Y, 0.18, 'z');
  // the screens look out to the cart's right side (+x), where whoever works at it stands
  const screen = (w: number, h: number, x: number, y: number, z: number, yaw: number, tilt = 0): void => {
    const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(tilt, yaw, 0, 'YXZ')).setPosition(x, y, z);
    parts.push(tint(new THREE.BoxGeometry(w, h, 0.025).applyMatrix4(m), BLACK));
    shown.push(new THREE.PlaneGeometry(w - 0.03, h - 0.03).translate(0, 0, 0.0135).applyMatrix4(m));
  };
  const out = Math.PI / 2;
  rod(0.018, 0.55, BLACK, -0.12, 1.15, 0.62); screen(0.62, 0.38, -0.08, 1.5, 0.62, out, -0.03); rod(0.012, 0.3, BLACK, -0.05, 1.08, 1.12);
  screen(0.36, 0.23, 0.02, 1.32, 1.1, out, -0.16); box(0.26, 0.014, 0.38, BLACK, 0.12, 1.2, 1.1); screen(0.27, 0.2, 0.2, 1.05, 0.72, out, -0.28); screen(0.17, 0.25, 0.22, 1.16, 0.24, out + 0.25, -0.1);
  // a laptop, a bag and a battery box
  box(0.12, 0.012, 0.42, '#d9dadc', 0.2, 0.945, 0.98); box(0.24, 0.17, 0.2, '#8a8272', 0.02, 0.51, 1.12);
  put(new THREE.SphereGeometry(0.17, 10, 8).scale(1.1, 0.55, 1.7), '#1b1b1d', 0, 0.5, 0.68);
  for (const [color, pts] of [['#e0762a', [[0.29, 0.98, 1.2], [0.34, 0.7, 1.26], [0.33, 0.35, 1.32], [0.3, 0.44, 1.05]]], ['#e8e8e8', [[0.2, 0.96, 0.4], [0.33, 0.75, 0.46], [0.24, 0.52, 0.62]]], [RUBBER, [[-0.08, 1.33, 0.62], [0.05, 1.1, 0.8], [0.1, 0.95, 1.05]]]] as const) {
    const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(p[0], p[1], p[2])));
    parts.push(tint(new THREE.TubeGeometry(curve, 16, 0.006, 4), color));
  }
  const solid = mergeGeometries(parts)!, screens = mergeGeometries(shown)!;
  for (const g of [...parts, ...shown]) g.dispose();
  return { solid, screens };
}

/** one wheel about its own axle (x): tyre, hub and a bar across it, so the turning shows */
function wheel(): THREE.BufferGeometry {
  const parts = [
    tint(new THREE.TorusGeometry(0.105, 0.047, 8, 18).rotateY(Math.PI / 2), RUBBER),
    tint(new THREE.CylinderGeometry(0.064, 0.064, 0.05, 12).rotateZ(Math.PI / 2), BLACK),
    tint(new THREE.CylinderGeometry(0.02, 0.02, 0.07, 6).rotateZ(Math.PI / 2), STEEL),
    tint(new THREE.BoxGeometry(0.056, 0.12, 0.018), STEEL),
  ];
  const g = mergeGeometries(parts)!;
  for (const p of parts) p.dispose();
  return g;
}

/** a cart in front of a brick wall, on a screen, on a screen: what they show at work */
function picture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas'); c.width = 320; c.height = 200;
  const k = c.getContext('2d');
  if (!k) return null;
  const draw = (x: number, y: number, ww: number, hh: number, n: number): void => {
    k.fillStyle = '#e9e9ea'; k.fillRect(x, y, ww, hh); k.fillStyle = '#26282b'; k.fillRect(x, y, ww, hh * 0.07);
    const X = x + ww * 0.13, Y = y + hh * 0.13, W = ww * 0.74, H = hh * 0.78;
    k.fillStyle = '#a67648'; k.fillRect(X, Y, W, H * 0.7); k.fillStyle = '#5f472c'; k.fillRect(X, Y + H * 0.7, W, H * 0.3);
    k.fillStyle = 'rgba(70,35,18,.4)';
    for (let r = 0; r < 9; r++) for (let q = 0; q < 14; q++) if ((r * 7 + q * 5) % 4 < 2) k.fillRect(X + (q + (r % 2) / 2) * (W / 14.5), Y + (r * H * 0.7) / 9, W / 17, H / 15);
    k.fillStyle = BLACK; k.fillRect(X + W * 0.52, Y + H * 0.5, W * 0.34, H * 0.03); k.fillRect(X + W * 0.52, Y + H * 0.72, W * 0.34, H * 0.06);
    k.fillRect(X + W * 0.53, Y + H * 0.5, W * 0.02, H * 0.3); k.fillRect(X + W * 0.83, Y + H * 0.5, W * 0.02, H * 0.3);
    for (const q of [0.56, 0.82]) { k.beginPath(); k.arc(X + W * q, Y + H * 0.86, H * 0.06, 0, 7); k.fill(); }
    k.fillStyle = '#4a4239'; k.fillRect(X + W * 0.17, Y + H * 0.36, W * 0.09, H * 0.25); k.fillStyle = '#1b1b1d'; k.fillRect(X + W * 0.18, Y + H * 0.6, W * 0.07, H * 0.3);
    k.fillStyle = '#c99b78'; k.fillRect(X + W * 0.195, Y + H * 0.26, W * 0.04, H * 0.1);
    if (n) draw(X + W * 0.56, Y + H * 0.18, W * 0.26, H * 0.3, n - 1);
  };
  draw(0, 0, c.width, c.height, 2);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export class Cart {
  readonly group = new THREE.Group();
  /** where the handle and the rear axle are, on the ground plan */
  readonly handle: Vec2 = { x: 0, z: 0 };
  readonly axle: Vec2 = { x: 0, z: 0 };
  /** how far the wheels have turned, radians */
  roll = 0;
  private readonly wheels: THREE.InstancedMesh;
  private readonly mats: THREE.Material[];
  private readonly geos: THREE.BufferGeometry[];
  private readonly map: THREE.CanvasTexture | null;
  /** what the screens show, all of them at once: draw on `screen.map`'s canvas and set `needsUpdate`, or hang another texture on it (whoever does so disposes theirs) */
  readonly screen: THREE.MeshBasicMaterial;
  private readonly m = new THREE.Matrix4();

  /** `at`: the handle; `back`: unit direction in which the cart lies from it */
  constructor(at: Vec2, back: Vec2) {
    const solid = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0.2 });
    this.map = picture();
    const glow = new THREE.MeshBasicMaterial({ map: this.map, color: this.map ? '#d8d8d8' : '#3a4650' });
    const f = frame(), w = wheel();
    const body = new THREE.Mesh(f.solid, solid), screens = new THREE.Mesh(f.screens, glow);
    body.castShadow = body.receiveShadow = true;
    this.wheels = new THREE.InstancedMesh(w, solid, WHEELS.length);
    this.wheels.castShadow = true;
    this.group.name = 'berserkerCart';
    this.group.add(body, this.wheels, screens);
    this.screen = glow;
    this.mats = [solid, glow]; this.geos = [f.solid, f.screens, w];
    this.handle.x = at.x; this.handle.z = at.z;
    this.axle.x = at.x + back.x * TOW; this.axle.z = at.z + back.z * TOW;
    this.turn(0);
    this.tow(at.x, at.z, 0);
    this.wheels.computeBoundingSphere();
  }

  /** The handle has moved to `x, z`: the axle follows at its fixed distance (a tractrix), and the wheels turn by what it rolled. */
  tow(x: number, z: number, y: number): void {
    const a = this.axle, ax = a.x, az = a.z;
    const dx = a.x - x, dz = a.z - z, d = hyp(dx, dz);
    this.handle.x = x; this.handle.z = z;
    if (d > 1e-6) { a.x = x + (dx / d) * TOW; a.z = z + (dz / d) * TOW; }
    const ux = (a.x - x) / TOW, uz = (a.z - z) / TOW;      // handle to axle: the cart's +z
    this.group.position.set(x - ux * HANDLE_Z, y, z - uz * HANDLE_Z);
    this.group.rotation.y = Math.atan2(ux, uz);
    // only what goes along the cart turns the wheels; backwards is backwards
    const rolled = -((a.x - ax) * ux + (a.z - az) * uz);
    if (rolled) this.turn(rolled / WHEEL_R);
  }

  /** a point of the ground plan `along` metres behind the handle */
  point(along: number, into: Vec2): Vec2 {
    into.x = this.handle.x + (this.axle.x - this.handle.x) * (along / TOW);
    into.z = this.handle.z + (this.axle.z - this.handle.z) * (along / TOW);
    return into;
  }

  private turn(by: number): void {
    this.roll += by;
    for (let i = 0; i < WHEELS.length; i++) {
      this.m.makeRotationX(-this.roll).setPosition(WHEELS[i][0], WHEEL_R, WHEELS[i][1]);
      this.wheels.setMatrixAt(i, this.m);
    }
    this.wheels.instanceMatrix.needsUpdate = true;
  }

  dispose(): void {
    this.group.removeFromParent();
    this.wheels.dispose();
    for (const g of this.geos) g.dispose();
    for (const m of this.mats) m.dispose();
    this.map?.dispose();
  }
}
