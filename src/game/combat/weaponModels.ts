/**
 * GRIP: the things people hold, built around the hand. Each is one mesh with colours in its vertices (one draw however many parts), its origin
 * at the middle of the handle where the closed fist is. In the hand's space the forearm points along -y, the thumb side is -z and the palm faces -x
 * (right hand), so a gun lies along -y with its top toward -z, and a club leaves the fist at the thumb side, tilted `carry` or `use` radians up
 * from the forearm's line. All primitives, our own shapes; nothing here is a real maker's model.
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { HandPose } from '@/entities/models/pedHands';
import type { HandItem } from './items';

export interface HeldDef {
  hand: HandPose;
  /** the other hand's shape and where its own handle point goes, in the item's space (null: one-handed) */
  off: HandPose;
  offAt: readonly [number, number, number] | null;
  /** the item turned about the hand's x (rad): 0 = along the forearm, positive = the far end toward the thumb side; hanging at the side, and arm raised */
  carry: number;
  use: number;
  /** guns: the muzzle in the item's space, and the barrel is kept on the line the body faces while the arm is raised */
  muzzle: readonly [number, number, number] | null;
  /** moved in the hand: a thing too thick for a closed fist sits against the palm */
  shift?: readonly [number, number, number];
  /** HANDS3: the realistic hand's own fitted place for it, where that is not the hand shape's */
  frame?: 'long';
}

export const HELD: Record<Exclude<HandItem, 'fists'>, HeldDef> = {
  pistol: { hand: 'gun', off: 'cup', offAt: [-0.012, -0.018, 0.012], carry: 0, use: 0, muzzle: [0, -0.162, -0.058] },
  revolver: { hand: 'gun', off: 'cup', offAt: [-0.012, -0.018, 0.012], carry: 0, use: 0, muzzle: [0, -0.2, -0.062] },
  shotgun: { hand: 'gun', off: 'cup', offAt: [0, -0.3, -0.022], carry: -0.35, use: -0.6, muzzle: [0, -0.68, -0.068], frame: 'long' },
  bat: { hand: 'grip', off: 'grip', offAt: [0, 0.088, 0], carry: 0.5, use: 0.5, muzzle: null },
  pipe: { hand: 'grip', off: 'grip', offAt: [0, 0.088, 0], carry: 0.45, use: 0.55, muzzle: null },
  fish: { hand: 'grip', off: 'open', offAt: null, carry: 0.4, use: 0.5, muzzle: null },
  bottle: { hand: 'grip', off: 'open', offAt: null, carry: 0.6, use: 0.9, muzzle: null },
  brick: { hand: 'block', off: 'open', offAt: null, carry: 0, use: 0, muzzle: null, shift: [-0.013, 0.002, 0] },
};

const GUN = 0x24272c, STEEL = 0x3a3d44, BLACK = 0x15161a, WOOD = 0x6a4a30, ASH = 0xa8773f, TAPE = 0x2c2622, PIPE = 0x7d8790, RUST = 0x7a5136, FISH = 0xa9c1d1, BELLY = 0xd8dfe0, FIN = 0x6f8796, GLASS = 0x3f8f58, LABEL = 0xd9cfae, BRICK = 0x9a4b34;

function paint(g: THREE.BufferGeometry, color: number): THREE.BufferGeometry {
  const c = new THREE.Color(color), n = g.getAttribute('position').count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('uv');
  return g.index ? g.toNonIndexed() : g;
}
const box = (c: number, w: number, l: number, h: number, x: number, y: number, z: number, rx = 0): THREE.BufferGeometry => paint(new THREE.BoxGeometry(w, l, h).rotateX(rx).translate(x, y, z), c);
const rod = (c: number, r0: number, r1: number, l: number, y: number, z: number, seg = 10, x = 0): THREE.BufferGeometry => paint(new THREE.CylinderGeometry(r1, r0, l, seg).translate(x, y, z), c);
/** a round thing along -y: [distance along, radius] pairs from the fist outward */
const turned = (c: number, pts: ReadonlyArray<readonly [number, number]>, seg = 10): THREE.BufferGeometry => paint(new THREE.LatheGeometry([...pts].reverse().map(([d, r]) => new THREE.Vector2(r, -d)), seg), c);

function build(item: Exclude<HandItem, 'fists'>): THREE.BufferGeometry[] {
  switch (item) {
    case 'pistol': return [
      box(GUN, 0.027, 0.188, 0.03, 0, -0.066, -0.06), box(STEEL, 0.023, 0.15, 0.014, 0, -0.055, -0.04), rod(BLACK, 0.007, 0.007, 0.006, -0.161, -0.06, 8),
      box(BLACK, 0.028, 0.044, 0.105, 0, 0.004, 0.006, 0.22), box(STEEL, 0.008, 0.05, 0.005, 0, -0.045, -0.01), box(STEEL, 0.008, 0.005, 0.026, 0, -0.069, -0.022),
      box(BLACK, 0.014, 0.008, 0.006, 0, 0.018, -0.077), box(BLACK, 0.004, 0.006, 0.006, 0, -0.152, -0.077)];
    case 'revolver': return [
      rod(STEEL, 0.0105, 0.0105, 0.14, -0.128, -0.064, 8), box(STEEL, 0.012, 0.11, 0.012, 0, -0.112, -0.046), rod(GUN, 0.021, 0.021, 0.042, -0.034, -0.055, 8),
      box(STEEL, 0.018, 0.09, 0.012, 0, -0.03, -0.08), box(STEEL, 0.018, 0.026, 0.055, 0, 0.004, -0.052), box(STEEL, 0.008, 0.014, 0.02, 0, 0.022, -0.082, -0.5),
      box(WOOD, 0.027, 0.036, 0.06, 0, 0.002, -0.008, 0.15), box(WOOD, 0.031, 0.042, 0.05, 0, 0.016, 0.034, 0.4), box(STEEL, 0.008, 0.05, 0.005, 0, -0.04, -0.012), box(STEEL, 0.004, 0.012, 0.01, 0, -0.188, -0.078)];
    case 'shotgun': return [
      rod(STEEL, 0.0115, 0.0115, 0.5, -0.43, -0.068, 8), rod(STEEL, 0.0125, 0.0125, 0.36, -0.36, -0.04, 8), rod(WOOD, 0.021, 0.021, 0.15, -0.31, -0.04, 10),
      box(GUN, 0.034, 0.19, 0.062, 0, -0.085, -0.055), box(STEEL, 0.008, 0.05, 0.005, 0, -0.05, -0.006),
      box(WOOD, 0.029, 0.05, 0.075, 0, 0.012, -0.022, 0.6), box(WOOD, 0.033, 0.25, 0.062, 0, 0.145, -0.022, -0.06), box(WOOD, 0.034, 0.1, 0.05, 0, 0.225, 0.012, -0.12), box(BLACK, 0.035, 0.018, 0.115, 0, 0.279, 0.002, -0.06),
      box(BLACK, 0.004, 0.006, 0.008, 0, -0.672, -0.083)];
    case 'bat': return [
      turned(TAPE, [[-0.137, 0], [-0.135, 0.023], [-0.122, 0.023], [-0.112, 0.0145], [0.16, 0.0145]]), turned(ASH, [[0.16, 0.0145], [0.3, 0.019], [0.44, 0.029], [0.53, 0.0335], [0.67, 0.0335], [0.695, 0.027], [0.7, 0]])];
    case 'pipe': return [turned(PIPE, [[-0.14, 0], [-0.14, 0.0145], [0.5, 0.0145]]), turned(RUST, [[0.5, 0.0145], [0.5, 0.021], [0.56, 0.021], [0.56, 0]]), turned(RUST, [[-0.14, 0], [-0.14, 0.02], [-0.1, 0.02], [-0.1, 0.0145]])];
    case 'fish': {
      const body = new THREE.SphereGeometry(1, 10, 8).scale(0.032, 0.205, 0.068).translate(0, -0.27, 0), belly = new THREE.SphereGeometry(1, 8, 6).scale(0.027, 0.17, 0.05).translate(0, -0.27, 0.026);
      return [paint(body, FISH), paint(belly, BELLY), turned(FIN, [[-0.035, 0.012], [0.12, 0.018]], 8),
        box(FIN, 0.007, 0.06, 0.028, 0, 0.082, -0.018, 0.5), box(FIN, 0.007, 0.06, 0.028, 0, 0.082, 0.018, -0.5), rod(FIN, 0.009, 0.012, 0.04, 0.045, 0, 8), box(FIN, 0.007, 0.13, 0.04, 0, -0.25, -0.07, 0.12), box(BLACK, 0.056, 0.012, 0.012, 0, -0.42, -0.016)];
    }
    case 'bottle': return [turned(GLASS, [[-0.05, 0.011], [-0.045, 0.0145], [-0.035, 0.0125], [0.045, 0.0135], [0.085, 0.034], [0.21, 0.0345], [0.215, 0]]), turned(LABEL, [[0.11, 0.0352], [0.18, 0.0352]])];
    case 'brick': return [box(BRICK, 0.05, 0.088, 0.19, 0, 0, 0)];
  }
}

let material: THREE.MeshLambertMaterial | null = null;
const cache = new Map<HandItem, THREE.BufferGeometry>();
/** A mesh of the item (geometry and material are shared: do not dispose them). */
export function heldMesh(item: Exclude<HandItem, 'fists'>): THREE.Mesh {
  let g = cache.get(item);
  if (!g) { g = mergeGeometries(build(item), false)!; g.name = `held:${item}`; cache.set(item, g); }
  material ??= new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  const m = new THREE.Mesh(g, material); m.name = `held:${item}`;
  return m;
}

/** An item in a hand: `root` sits at the hold point of the forearm bone, `body` turns inside the fist. */
export class HeldItem {
  readonly root = new THREE.Group();
  readonly body = new THREE.Group();
  readonly off: THREE.Object3D | null = null;
  readonly def: HeldDef;
  constructor(readonly item: Exclude<HandItem, 'fists'>, hold: THREE.Vector3, scale: number, fitted = false) {
    this.def = HELD[item];
    const mesh = heldMesh(item);
    this.root.position.copy(hold);
    if (this.def.shift && !fitted) mesh.position.set(this.def.shift[0] * scale, this.def.shift[1] * scale, this.def.shift[2] * scale);
    this.body.add(mesh); this.root.add(this.body);
    if (this.def.offAt) { const o = new THREE.Object3D(); o.position.set(...this.def.offAt); this.body.add(o); this.off = o; }
    this.body.rotation.x = this.def.carry;
  }

  private static readonly q = new THREE.Quaternion();
  private static readonly d = new THREE.Vector3();
  private static readonly m = new THREE.Matrix4();
  /**
   * Turn the item in the fist for how the arm is held: hanging it lies along the leg, raised it points ahead. A gun's barrel is also swung sideways
   * onto the line the body faces (`figure`'s own -z), so it points where the shot goes whatever the build. Up and down is the arm's: recoil shows.
   */
  settle(figure: THREE.Object3D | null): void {
    const { q, d, m } = HeldItem;
    this.root.updateWorldMatrix(true, false);
    m.copy(this.root.matrixWorld);
    d.set(0, -1, 0).transformDirection(m);
    const up = Math.min(1, Math.max(0, (d.y + 0.75) / 0.6)), f = up * up * (3 - 2 * up);
    const tilt = this.def.carry + (this.def.use - this.def.carry) * f;
    this.body.rotation.set(tilt, 0, 0);
    if (!this.def.muzzle || !figure || f <= 0) return;
    d.set(0, -Math.cos(tilt), -Math.sin(tilt)).transformDirection(m);
    const flat = Math.hypot(d.x, d.z); if (flat < 0.2) return;
    const e = figure.matrixWorld.elements, fx = -e[8], fz = -e[10];
    const turn = Math.atan2(d.z * fx - d.x * fz, d.x * fx + d.z * fz);
    // the turn about the world's up, written in the hand's own space
    d.set(m.elements[1], m.elements[5], m.elements[9]).normalize();
    this.body.quaternion.premultiply(q.setFromAxisAngle(d, Math.max(-0.7, Math.min(0.7, turn)) * f));
  }
}
