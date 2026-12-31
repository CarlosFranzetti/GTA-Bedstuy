/**
 * COYOTTOIN: the dogs of Coyotto. There is always one, often two. One is LALILA, the owner's own dog, in by name (31 Dec): a medium
 * short-haired black dog with a deep chest, soft folded ears, brown eyes, a muzzle gone grey-white round the nose and chin, and a pale
 * collar. She sits by the middle booth and looks up at you; pet her (the action key) and her name comes up, the tail goes, she leans
 * in, follows you a few steps and goes back to her spot. The other, Biscuit, is flat out by the far booth in the evenings. They are
 * shapes of the room with no body in the world: nothing in the game can hit or hurt them.
 */
import * as THREE from 'three';
import type { RoomDeps, Spot } from '@/world/interiors/rooms';
import { DOG2_HOME, LALILA_HOME, keepOff, secondDogIn } from '@/world/interiors/coyotto/config';
import { DOG2_LINES, DOG2_NAME, LALILA_LINES, LALILA_NAME } from './coyottoInLines';

type V = [number, number, number];
/** a point of a tube: where, and its half width and half height */
type T = [x: number, y: number, z: number, rx: number, ry: number];
export type DogPose = 'sit' | 'lie' | 'stand' | 'walk0' | 'walk1' | 'walk2' | 'walk3';
export interface DogLook { scale: number; coat: string; top: string; muzzle: string; grey: number; ears: 'fold' | 'up'; eye: string; collar: string; chest: number }
export const LALILA_LOOK: DogLook = { scale: 1, coat: '#262220', top: '#3a3532', muzzle: '#aaa49b', grey: 1, ears: 'fold', eye: '#7a4a22', collar: '#e2d6b4', chest: 1.12 };
export const BISCUIT_LOOK: DogLook = { scale: 0.64, coat: '#b5843c', top: '#8a5c28', muzzle: '#e6d2ae', grey: 0.3, ears: 'up', eye: '#3a2412', collar: '#8d2f2a', chest: 1 };

class Soup {
  pos: number[] = []; col: number[] = [];
  private readonly c = new THREE.Color();
  /** a tube along `pts`; `paint(ring, up)` gives the colour of a corner, `up` from -1 (underside) to 1 (top) */
  tube(pts: readonly T[], paint: (ring: number, up: number) => string, sides = 8): void {
    const rings: V[][] = [], cols: number[][][] = [];
    pts.forEach((p, i) => {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
      const t = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize();
      const side = new THREE.Vector3(1, 0, 0); if (Math.abs(t.x) > 0.9) side.set(0, 0, 1);
      const up = new THREE.Vector3().crossVectors(side, t).normalize(); side.crossVectors(t, up).normalize();
      if (up.y < 0 && Math.abs(up.y) > 0.2) up.negate();
      const ring: V[] = [], rc: number[][] = [];
      for (let s = 0; s < sides; s++) {
        const g = (s / sides) * Math.PI * 2, cx = Math.cos(g), sy = Math.sin(g);
        const q: V = [p[0] + side.x * cx * p[3] + up.x * sy * p[4], p[1] + side.y * cx * p[3] + up.y * sy * p[4], p[2] + side.z * cx * p[3] + up.z * sy * p[4]];
        const ny = side.y * cx + up.y * sy; // how much this corner faces the ceiling: the light in the room comes from above
        this.c.set(paint(i, ny)).multiplyScalar(0.5 + 0.42 * Math.max(0, ny) + 0.08 * Math.max(0, cx * side.x)); // a dim room
        ring.push(q); rc.push([this.c.r, this.c.g, this.c.b]);
      }
      rings.push(ring); cols.push(rc);
    });
    for (let i = 0; i + 1 < rings.length; i++) for (let s = 0; s < sides; s++) {
      const n = (s + 1) % sides;
      for (const [r0, s0, r1, s1, r2, s2] of [[i, s, i, n, i + 1, n], [i, s, i + 1, n, i + 1, s]]) { this.pos.push(...rings[r0][s0], ...rings[r1][s1], ...rings[r2][s2]); this.col.push(...cols[r0][s0], ...cols[r1][s1], ...cols[r2][s2]); }
    }
  }
  geometry(scale: number): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos.map((v) => v * scale), 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.computeBoundingSphere();
    return g;
  }
}

export interface DogParts { body: THREE.BufferGeometry; neck: V; rump: V; pitch: number; triangles: number }

/** The body of a dog in a pose (barrel, neck with its collar, four legs), feet on y = 0, looking along -z; and where the head and tail go on. */
export function dogBody(look: DogLook, pose: DogPose): DogParts {
  const s = new Soup(), sitting = pose === 'sit', lying = pose === 'lie';
  const th = sitting ? 0.72 : 0, hy = sitting ? 0.2 : lying ? 0.2 : 0.5, hz = 0.25, co = Math.cos(th), si = Math.sin(th);
  /** a point `f` ahead of the hips and `dy` over them, as the pose carries it */
  const at = (f: number, dy: number, x = 0): V => [x, hy + dy * co + f * si, hz - (f * co - dy * si)];
  const fur = (_: number, up: number): string => (up > 0.55 ? look.top : look.coat);
  const c = look.chest;
  s.tube(([[-0.08, 0, 0.02, 0.02], [-0.04, 0, 0.075, 0.08], [0.05, -0.01, 0.095, 0.105], [0.2, -0.005, 0.085, 0.09], [0.35, -0.03, 0.105, 0.135 * c], [0.46, -0.04, 0.11, 0.15 * c], [0.54, -0.01, 0.085, 0.115], [0.58, 0.01, 0.02, 0.03]] as Array<[number, number, number, number]>)
    .map(([f, dy, rx, ry]): T => [...at(f, dy), rx, ry]), fur, 9);
  // the neck, more upright the more she sits up; the pale collar near the top of it
  const base = at(0.5, 0.04), lift = 0.98 + th * 0.55, nx = Math.cos(lift) * 0.24, ny = Math.sin(lift) * 0.24, neck: V = [0, base[1] + ny, base[2] - nx];
  s.tube([[0, base[1] - ny * 0.25, base[2] + nx * 0.25, 0.085, 0.1], [0, base[1] + ny * 0.5, base[2] - nx * 0.5, 0.068, 0.078], [0, neck[1], neck[2], 0.056, 0.06]], fur, 8);
  s.tube([[0, base[1] + ny * 0.62, base[2] - nx * 0.62, 0.071, 0.079], [0, base[1] + ny * 0.76, base[2] - nx * 0.76, 0.067, 0.074]], () => look.collar, 8);
  s.tube([[0, base[1] + ny * 0.6 - 0.07, base[2] - nx * 0.7 - 0.05, 0.001, 0.001], [0, base[1] + ny * 0.6 - 0.085, base[2] - nx * 0.7 - 0.055, 0.016, 0.016], [0, base[1] + ny * 0.6 - 0.1, base[2] - nx * 0.7 - 0.05, 0.001, 0.001]], () => '#c9ccd0', 5);
  const walk = pose.startsWith('walk') ? Number(pose[4]) : -1;
  const swing = (front: boolean, left: boolean): { a: number; lift: number } => {
    if (walk < 0) return { a: 0, lift: 0 };
    const ph = (walk / 4) * Math.PI * 2 + (front === left ? 0 : Math.PI);
    return { a: Math.sin(ph), lift: Math.max(0, Math.cos(ph)) * 0.045 };
  };
  for (const x of [-1, 1]) {
    // front legs
    const S = at(0.44, -0.07, x * 0.07), f = swing(true, x < 0);
    if (lying) s.tube([[S[0], S[1], S[2], 0.036, 0.05], [x * 0.085, 0.07, S[2] + 0.02, 0.034, 0.04], [x * 0.085, 0.04, S[2] - 0.16, 0.026, 0.026], [x * 0.08, 0.03, S[2] - 0.27, 0.027, 0.022], [x * 0.08, 0.02, S[2] - 0.3, 0.008, 0.008]], fur, 6);
    else {
      const k = (d: number): number => -f.a * 0.11 * d * d;
      s.tube([[S[0], S[1], S[2], 0.034, 0.05], [x * 0.076, S[1] - 0.12, S[2] + 0.012 + k(0.3), 0.034, 0.042], [x * 0.076, S[1] * 0.45, S[2] + 0.012 + k(0.6), 0.023, 0.026], [x * 0.074, 0.06 + f.lift, S[2] + k(0.9), 0.018, 0.02], [x * 0.074, 0.024 + f.lift, S[2] - 0.022 + k(1), 0.026, 0.022], [x * 0.074, 0.016 + f.lift, S[2] - 0.065 + k(1), 0.012, 0.01]], fur, 6);
    }
    // hind legs: under her when she stands, folded beside the belly when she sits or lies
    const K = at(0, -0.05, x * 0.075), h = swing(false, x < 0);
    if (sitting || lying) s.tube([[K[0], K[1], K[2], 0.045, 0.07], [x * 0.115, 0.125, K[2] - 0.15, 0.05, 0.075], [x * 0.12, 0.05, K[2] - 0.03, 0.024, 0.026], [x * 0.12, 0.028, K[2] - 0.17, 0.026, 0.022], [x * 0.12, 0.02, K[2] - 0.21, 0.008, 0.008]], fur, 6);
    else {
      const k = (d: number): number => -h.a * 0.11 * d * d;
      s.tube([[K[0], K[1], K[2], 0.04, 0.055], [x * 0.085, K[1] - 0.1, K[2] - 0.02 + k(0.3), 0.045, 0.066], [x * 0.086, K[1] - 0.22, K[2] - 0.045 + k(0.55), 0.03, 0.038], [x * 0.084, K[1] - 0.34, K[2] + 0.05 + k(0.8), 0.018, 0.021], [x * 0.084, 0.05 + h.lift, K[2] + 0.02 + k(1), 0.017, 0.018], [x * 0.084, 0.024 + h.lift, K[2] - 0.005 + k(1), 0.025, 0.022], [x * 0.084, 0.016 + h.lift, K[2] - 0.05 + k(1), 0.012, 0.01]], fur, 6);
    }
  }
  const rump = at(-0.07, 0.01);
  return { body: s.geometry(look.scale), neck: neck.map((v) => v * look.scale) as V, rump: rump.map((v) => v * look.scale) as V, pitch: th, triangles: s.pos.length / 9 };
}

/** The head on its own, the joint with the neck at the origin, nose along -z. */
export function dogHead(look: DogLook): THREE.BufferGeometry {
  const s = new Soup(), g = look.grey;
  // the grey-white of an older dog's face: round the nose, the lips and the chin, fading up the muzzle
  const face = (ring: number, up: number): string => {
    if (ring < 3) return up > 0.55 ? look.top : look.coat;
    // rings: 3 the stop, 4 the bridge, 5 mid muzzle, 6 and 7 the nose end. Grey round the nose, along the lips and under the chin only.
    const pale = ring >= 6 ? (up > 0.6 ? 0.55 : 1) : ring === 5 ? (up > 0.25 ? 0.12 : 0.85) : ring === 4 ? (up < -0.3 ? 0.6 : 0.05) : 0;
    return `#${new THREE.Color(look.coat).lerp(new THREE.Color(look.muzzle), Math.min(1, pale * (0.35 + 0.65 * g))).getHexString()}`;
  };
  s.tube([[0, 0.015, 0.05, 0.012, 0.012], [0, 0.03, 0.01, 0.06, 0.058], [0, 0.036, -0.065, 0.069, 0.065], [0, 0.022, -0.118, 0.057, 0.053], [0, 0.002, -0.16, 0.041, 0.04], [0, -0.008, -0.225, 0.034, 0.032], [0, -0.008, -0.262, 0.025, 0.024], [0, -0.006, -0.272, 0.003, 0.003]], face, 9);
  s.tube([[0, 0.008, -0.258, 0.004, 0.004], [0, 0.008, -0.268, 0.017, 0.013], [0, 0.005, -0.286, 0.012, 0.009], [0, 0.004, -0.29, 0.001, 0.001]], () => '#0c0b0b', 6);
  for (const x of [-1, 1]) {
    s.tube([[x * 0.046, 0.058, -0.104, 0.002, 0.002], [x * 0.048, 0.056, -0.113, 0.0115, 0.0115], [x * 0.045, 0.054, -0.123, 0.002, 0.002]], () => look.eye, 6);
    s.tube([[x * 0.046, 0.06, -0.117, 0.001, 0.001], [x * 0.046, 0.06, -0.1215, 0.004, 0.004], [x * 0.046, 0.06, -0.125, 0.001, 0.001]], () => '#0c0b0b', 4);
    if (look.ears === 'fold') s.tube([[x * 0.05, 0.085, -0.015, 0.02, 0.012], [x * 0.082, 0.07, -0.022, 0.014, 0.034], [x * 0.094, 0.012, -0.03, 0.01, 0.038], [x * 0.09, -0.045, -0.036, 0.004, 0.014]], () => look.top, 6);
    else s.tube([[x * 0.044, 0.08, -0.01, 0.026, 0.016], [x * 0.05, 0.13, -0.008, 0.016, 0.01], [x * 0.053, 0.17, -0.012, 0.002, 0.002]], () => look.top, 6);
  }
  return s.geometry(look.scale);
}

export function dogTail(look: DogLook): THREE.BufferGeometry {
  const s = new Soup();
  s.tube([[0, 0, -0.02, 0.028, 0.028], [0, -0.02, 0.1, 0.024, 0.024], [0, -0.05, 0.2, 0.018, 0.018], [0, -0.04, 0.29, 0.004, 0.005]], (_, up) => (up > 0.4 ? look.top : look.coat), 6);
  return s.geometry(look.scale);
}

const POSES: readonly DogPose[] = ['sit', 'lie', 'stand', 'walk0', 'walk1', 'walk2', 'walk3'];
const MAT = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, fog: false });

/** One dog: a body for every pose it takes (one drawn at a time), a head and a tail that move. Three draws. */
export class Dog {
  readonly group = new THREE.Group();
  readonly head: THREE.Mesh;
  readonly tail: THREE.Mesh;
  pose: DogPose;
  private readonly bodies = new Map<DogPose, { mesh: THREE.Mesh; parts: DogParts }>();
  constructor(readonly look: DogLook, poses: readonly DogPose[] = POSES) {
    for (const p of poses) { const parts = dogBody(look, p), mesh = new THREE.Mesh(parts.body, MAT); mesh.visible = false; mesh.name = `dog-${p}`; this.group.add(mesh); this.bodies.set(p, { mesh, parts }); }
    this.head = new THREE.Mesh(dogHead(look), MAT); this.tail = new THREE.Mesh(dogTail(look), MAT);
    this.head.name = 'dog-head'; this.tail.name = 'dog-tail';
    this.group.add(this.head, this.tail);
    this.pose = poses[0]; this.set(poses[0]);
  }
  set(p: DogPose): void {
    const b = this.bodies.get(p); if (!b) return;
    for (const [k, v] of this.bodies) v.mesh.visible = k === p;
    this.pose = p;
    this.head.position.set(...b.parts.neck); this.tail.position.set(...b.parts.rump);
    this.tail.rotation.x = p === 'sit' ? 0.5 : p === 'lie' ? 0.25 : -0.35;
  }
  place(x: number, z: number, heading: number): void { this.group.position.set(x, 0, z); this.group.rotation.y = -heading; }
  get triangles(): number { let n = 0; for (const b of this.bodies.values()) if (b.mesh.visible) n += b.parts.triangles; return n; }
  dispose(): void { for (const b of this.bodies.values()) b.mesh.geometry.dispose(); this.head.geometry.dispose(); this.tail.geometry.dispose(); }
}

export type LalilaState = 'home' | 'petted' | 'follow' | 'return';
/** how far she comes after you before she thinks better of it, and for how long */
export const FOLLOW_METRES = 4.5, FOLLOW_SECONDS = 10, PET_HEAL = 2;
const FLOOR = { x0: -1.55, x1: 0.45, z0: -5.0, z1: 6.6 } as const;
const headingTo = (dx: number, dz: number): number => Math.atan2(dx, -dz);
const turn = (from: number, to: number, by: number): number => { const d = ((to - from + Math.PI * 3) % (Math.PI * 2)) - Math.PI; return from + Math.max(-by, Math.min(by, d)); };

export class BarDogs {
  readonly spinning = 'none' as const;
  lalila: Dog | null = null;
  other: Dog | null = null;
  state: LalilaState = 'home';
  readonly at = { x: LALILA_HOME.x as number, z: LALILA_HOME.z as number, heading: LALILA_HOME.heading as number };
  /** times she has been petted this visit (the first one does the player a little good) */
  pets = 0;
  /** the last line on screen (checks) */
  said = '';
  private wag = 0;
  private lean = 0;
  private gone = 0;
  private since = 0;
  private step = 0;
  private otherWag = 0;
  private line = 0;
  private in = false;
  private readonly petSpot: Spot;
  private readonly otherSpot: Spot;

  constructor(private readonly deps: RoomDeps, private readonly group: THREE.Object3D, spots: Spot[]) {
    this.petSpot = { id: 'lalila', kind: 'use', x: LALILA_HOME.x, z: LALILA_HOME.z, r: 0, label: `Pet ${LALILA_NAME}`, use: (api) => {
      api.say(this.said = `${LALILA_NAME}. ${LALILA_LINES[this.line++ % LALILA_LINES.length]}`);
      if (this.pets++ === 0) api.eat(PET_HEAL); // a dog leaning on your leg: good for you, once a visit
      this.wag = 4; this.lean = 2.6; this.state = 'petted'; this.since = 0; this.gone = 0;
    } };
    let n = 0;
    this.otherSpot = { id: 'dog2', kind: 'use', x: DOG2_HOME.x, z: DOG2_HOME.z, r: 0, label: `Pet ${DOG2_NAME}`, use: (api) => { api.say(this.said = DOG2_LINES[n++ % DOG2_LINES.length]); this.otherWag = 3; } };
    spots.push(this.petSpot, this.otherSpot);
  }

  enter(): void {
    this.in = true; this.state = 'home'; this.pets = 0; this.wag = 0; this.lean = 0;
    Object.assign(this.at, { x: LALILA_HOME.x, z: LALILA_HOME.z, heading: LALILA_HOME.heading });
    if (!this.lalila) { this.lalila = new Dog(LALILA_LOOK); this.lalila.group.name = 'lalila'; }
    this.group.add(this.lalila.group); this.lalila.set('sit'); this.petSpot.r = 1.0;
    const two = secondDogIn(this.deps.getHour?.() ?? 21);
    if (two) { this.other ??= new Dog(BISCUIT_LOOK, ['lie']); this.other.group.name = 'dog2'; this.group.add(this.other.group); this.other.place(DOG2_HOME.x, DOG2_HOME.z, DOG2_HOME.heading); this.other.head.rotation.set(-0.5, 0.5, 0); }
    else if (this.other) this.group.remove(this.other.group);
    this.otherSpot.r = two ? 0.9 : 0;
  }

  leave(): void {
    this.in = false; this.petSpot.r = 0; this.otherSpot.r = 0;
    if (this.lalila) this.group.remove(this.lalila.group);
    if (this.other) this.group.remove(this.other.group);
  }

  private walk(goal: { x: number; z: number }, dt: number, speed: number): boolean {
    const dx = goal.x - this.at.x, dz = goal.z - this.at.z, d = Math.hypot(dx, dz);
    if (d < 0.08) return true;
    const s = Math.min(d, speed * dt);
    this.at.x += (dx / d) * s; this.at.z += (dz / d) * s; this.gone += s; this.step += s * 9;
    this.at.heading = turn(this.at.heading, headingTo(dx, dz), dt * 7);
    this.lalila!.set(`walk${Math.floor(this.step) % 4}` as DogPose);
    return false;
  }

  update(t: number, dt: number, player: { x: number; z: number } | null): void {
    const d = this.lalila;
    if (!this.in || !d) return;
    this.wag = Math.max(0, this.wag - dt); this.lean = Math.max(0, this.lean - dt); this.since += dt;
    const dist = player ? Math.hypot(player.x - this.at.x, player.z - this.at.z) : 99;
    const toPlayer = player ? headingTo(player.x - this.at.x, player.z - this.at.z) : this.at.heading;
    if (this.state === 'petted' && this.lean <= 0) { this.state = 'follow'; this.since = 0; this.gone = 0; }
    if (this.state === 'follow') {
      if (!player || this.gone > FOLLOW_METRES || this.since > FOLLOW_SECONDS) this.state = 'return';
      else if (dist > 1.15) { // a few steps after you, never off the open floor
        const k = (dist - 0.8) / dist, goal = { x: Math.min(FLOOR.x1, Math.max(FLOOR.x0, this.at.x + (player.x - this.at.x) * k)), z: Math.min(FLOOR.z1, Math.max(FLOOR.z0, this.at.z + (player.z - this.at.z) * k)) };
        if (this.walk(goal, dt, 1.5)) d.set('stand');
      } else { d.set('sit'); this.at.heading = turn(this.at.heading, toPlayer, dt * 4); }
    } else if (this.state === 'return') {
      if (this.walk(LALILA_HOME, dt, 1.2)) { this.at.heading = turn(this.at.heading, LALILA_HOME.heading, dt * 5); d.set('sit'); if (Math.abs(((this.at.heading - LALILA_HOME.heading + Math.PI * 3) % (Math.PI * 2)) - Math.PI) < 0.05) { this.at.heading = LALILA_HOME.heading; this.state = 'home'; } }
    } else if (d.pose !== 'sit') d.set('sit');
    // leaning in: tipped toward you and a hand's width closer
    const k = this.lean > 0 && player ? Math.min(1, this.lean, (2.6 - this.lean) * 3) : 0, ux = dist > 0.01 && player ? (player.x - this.at.x) / dist : 0, uz = dist > 0.01 && player ? (player.z - this.at.z) / dist : 0;
    d.place(this.at.x + ux * 0.07 * k, this.at.z + uz * 0.07 * k, this.at.heading);
    const rel = ((toPlayer - this.at.heading + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
    d.group.rotation.z = -Math.sin(rel) * 0.16 * k;
    // she looks up at whoever is near; otherwise about the room
    const near = dist < 3.4 && d.pose === 'sit';
    const yaw = near ? Math.max(-1.2, Math.min(1.2, rel)) : Math.sin(t * 0.4) * 0.5;
    d.head.rotation.y += (-yaw - d.head.rotation.y) * Math.min(1, dt * 6);
    d.head.rotation.x += ((near ? 0.2 + 0.5 * Math.max(0, 1 - dist / 2.2) : d.pose === 'sit' ? 0.05 : 0.15) - d.head.rotation.x) * Math.min(1, dt * 6);
    d.head.rotation.z = this.wag > 0 ? Math.sin(t * 3) * 0.08 : near ? Math.sin(t * 0.7) * 0.12 : 0;
    d.tail.rotation.y = Math.sin(t * (this.wag > 0 ? 17 : near ? 9 : 3)) * (this.wag > 0 ? 0.75 : near ? 0.4 : 0.08);
    this.petSpot.x = this.at.x; this.petSpot.z = this.at.z;
    // REVIEW9: not walked through where they rest; while she follows you she gives way instead
    if (this.state === 'home') keepOff(this.deps.world, LALILA_HOME, 0.52);
    if (this.other && this.otherSpot.r > 0) keepOff(this.deps.world, DOG2_HOME, 0.52);
    if (this.other && this.otherSpot.r > 0) {
      this.otherWag = Math.max(0, this.otherWag - dt);
      const close = player ? Math.hypot(player.x - DOG2_HOME.x, player.z - DOG2_HOME.z) < 1.6 : false;
      this.other.tail.rotation.y = Math.sin(t * (this.otherWag > 0 ? 14 : 5)) * (this.otherWag > 0 ? 0.7 : close ? 0.3 : 0);
      this.other.head.rotation.x = -0.5 + (close ? 0.18 : 0) + Math.sin(t * 1.2) * 0.02;
    }
  }
}
