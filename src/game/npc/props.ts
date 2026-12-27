/**
 * NPCMIND: the small things street people carry or stand behind (a shopping bag, a dog, a phone, a vendor's table, a runaway hat), all
 * written into ONE mesh each frame: one draw call however many there are, none when there are none. Low counts and box shapes, so the
 * whole buffer is a few thousand vertices at most; the slots are capped (`cap`).
 */
import * as THREE from 'three';
import type { Pedestrian } from '@/entities/Pedestrian';
import { collarOf, dogShape, PHASES } from './dogShape';
import { handsOf, type HandPose } from '@/entities/models/pedHands';

/** HANDS2: the shape the right hand takes for each thing held in it */
export const PROP_HAND: Partial<Record<PropKind, HandPose>> = { bag: 'grip', dog: 'grip', phone: 'phone', flyers: 'pinch', cup: 'grip', cig: 'pinch' };
/** where a pinched thing stands in the hand: the flyer's lower edge a centimetre under the pinch, the phone held a third up */
const PINCHED: Partial<Record<PropKind, number>> = { flyers: 0, phone: 0, cig: 0 };
const PHONE_UP = 0.048;
type Framed = { frame?: (pose: HandPose, side: 0 | 1) => { at: THREE.Vector3; palm: THREE.Vector3; thumb: THREE.Vector3 } | null };

export type PropKind = 'bag' | 'dog' | 'phone' | 'table' | 'hat' | 'stop' | 'flyers' | 'cup' | 'cig' | 'crate' | 'card';
export interface Prop {
  kind: PropKind; ped: Pedestrian | null; seed: number;
  /** a prop with no owner, or a table: where it stands, and its spin (a table: the way its front faces) */
  at: { x: number; y: number; z: number; spin: number } | null;
  t: number;
}

type Box = readonly [w: number, h: number, d: number, x: number, y: number, z: number, color: string, shade?: number, tiltX?: number];
/** a round or tapered piece: top and bottom radius, height, sides; `flat` turns it to face the front (a record, a sign) */
interface Cyl { r0: number; r1: number; h: number; sides: number; x: number; y: number; z: number; color: string; flat?: boolean }
type Part = Box | Cyl;
const isCyl = (p: Part): p is Cyl => !Array.isArray(p);
const BAGS = ['#c9c4b6', '#3f5a46', '#8d3f35', '#4b5566', '#b98d4e'];
const CLOTHS = ['#7a2f34', '#24484f', '#4a3a5e', '#2f4a33'];
const GOODS = ['#a34a3a', '#c9a24a', '#4d6b7a', '#6f7f4a', '#8c6a8a', '#c8bfa8', '#3f4448'];

function boxes(kind: PropKind, seed: number): Part[] {
  const g = (i: number): string => GOODS[(seed + i * 3) % GOODS.length];
  switch (kind) {
    case 'bag': { const b = BAGS[seed % BAGS.length]; return [[0.26, 0.3, 0.13, 0, -0.28, 0, b], [0.02, 0.16, 0.02, -0.08, -0.06, 0, b, 0.8], [0.02, 0.16, 0.02, 0.08, -0.06, 0, b, 0.8], [0.08, 0.12, 0.06, 0.05, -0.1, 0.01, '#7d8b4a'], [0.05, 0.2, 0.05, -0.05, -0.08, 0, '#c39a5b']]; }
    case 'phone': return [[0.072, 0.146, 0.009, 0, 0.048, 0, '#1b1d20']];
    case 'hat': return [[0.34, 0.025, 0.32, 0, 0.02, 0, '#6d2f2a'], [0.21, 0.13, 0.2, 0, 0.09, 0, '#7a352e'], [0.215, 0.03, 0.205, 0, 0.045, 0, '#22201f']];
    case 'dog': return []; // dogShape.ts
    // CROWD: a paper cup, a cigarette, a milk crate to sit on, and a piece of card with strokes on it that read as nothing
    case 'cup': return [{ r0: 0.045, r1: 0.032, h: 0.11, sides: 8, x: 0, y: 0.0, z: 0, color: '#d9d2c2' }, { r0: 0.046, r1: 0.044, h: 0.018, sides: 8, x: 0, y: 0.052, z: 0, color: '#4a6a7a' }];
    case 'cig': return [[0.009, 0.075, 0.009, 0, 0.038, 0, '#eee9de'], [0.01, 0.014, 0.01, 0, 0.082, 0, '#e8702a']];
    case 'crate': return [[0.4, 0.04, 0.34, 0, 0.4, 0, '#2f5f8a'], [0.4, 0.05, 0.34, 0, 0.21, 0, '#2f5f8a', 0.85], [0.4, 0.05, 0.34, 0, 0.025, 0, '#2f5f8a', 0.7],
      [0.04, 0.4, 0.04, -0.18, 0.2, -0.15, '#2f5f8a'], [0.04, 0.4, 0.04, 0.18, 0.2, -0.15, '#2f5f8a'], [0.04, 0.4, 0.04, -0.18, 0.2, 0.15, '#2f5f8a'], [0.04, 0.4, 0.04, 0.18, 0.2, 0.15, '#2f5f8a']];
    case 'card': return [[0.42, 0.3, 0.012, 0, 0.16, 0, '#a5825a', 1, 0.22], [0.3, 0.022, 0.012, -0.02, 0.235, 0.006, '#2a2420', 1, 0.22], [0.24, 0.018, 0.012, 0.03, 0.175, -0.008, '#2a2420', 1, 0.22], [0.14, 0.018, 0.012, -0.05, 0.12, -0.02, '#2a2420', 1, 0.22]];
    case 'table': return tableParts(seed);
    case 'stop': return stopParts();
    // held by the lower edge: the sheet stands up from the pinch (y 0), a centimetre of it below
    case 'flyers': return [[0.13, 0.185, 0.005, 0, 0.0825, 0, '#e9dfc6'], [0.116, 0.092, 0.007, 0, 0.12, 0, '#3b2a5e'], [0.116, 0.018, 0.008, 0, 0.055, 0, '#f0913a']];
  }
}

/** The vendor's goods on a cloth, front to the street (-z): a crate of records, books in stacks, two lamps, a card of sunglasses. */
function tableParts(seed: number): Part[] {
  const g = (i: number): string => GOODS[(seed + i * 3) % GOODS.length];
  const cloth = CLOTHS[seed % CLOTHS.length], hem = '#d8cfb4', wood = '#8a6a45', leg = '#4a4845';
  const out: Part[] = [
    [1.58, 0.025, 0.7, 0, 0.755, 0, cloth], [1.58, 0.36, 0.015, 0, 0.59, -0.35, cloth, 0.85], [0.015, 0.36, 0.7, -0.785, 0.59, 0, cloth, 0.75], [0.015, 0.36, 0.7, 0.785, 0.59, 0, cloth, 0.75],
    [1.582, 0.025, 0.018, 0, 0.45, -0.352, hem], [1.582, 0.012, 0.018, 0, 0.49, -0.352, hem],
  ];
  for (const x of [-0.7, 0.7]) for (const z of [-0.26, 0.26]) out.push([0.04, 0.74, 0.04, x, 0.37, z, leg]);
  // records: square sleeves standing in an open crate, their tops well clear of it
  out.push([0.38, 0.14, 0.015, -0.52, 0.84, -0.2, wood], [0.38, 0.14, 0.015, -0.52, 0.84, 0.16, wood, 0.8], [0.015, 0.14, 0.36, -0.71, 0.84, -0.02, wood, 0.7], [0.015, 0.14, 0.36, -0.33, 0.84, -0.02, wood, 0.7]);
  for (let i = 0; i < 6; i++) out.push([0.31, 0.31, 0.012, -0.52 + ((seed + i) % 3 - 1) * 0.012, 0.93 + ((seed * 3 + i * 5) % 4) * 0.012, -0.15 + i * 0.055, g(i), 1, 0.12]);
  // one sleeve propped on the crate's front with the black disc half out of it
  out.push({ r0: 0.14, r1: 0.14, h: 0.006, sides: 12, x: -0.45, y: 1.01, z: -0.235, color: '#121214', flat: true }, { r0: 0.045, r1: 0.045, h: 0.008, sides: 10, x: -0.45, y: 1.01, z: -0.24, color: g(2), flat: true },
    [0.3, 0.3, 0.012, -0.52, 0.92, -0.255, g(4), 1, 0.1], [0.3, 0.05, 0.014, -0.52, 1.0, -0.249, hem, 1, 0.1]);
  // books: two stacks, covers round a pale block of pages
  const stack = (x: number, z: number, n: number, k: number): void => {
    let y = 0.768;
    for (let i = 0; i < n; i++) {
      const w = 0.2 - ((k + i) % 3) * 0.018, t = 0.032 + ((k + i * 2) % 3) * 0.006, dx = ((k + i * 5) % 5 - 2) * 0.008, c = g(k + i);
      out.push([w, 0.007, 0.14, x + dx, y + 0.0035, z, c], [w - 0.008, t, 0.132, x + dx + 0.006, y + 0.007 + t / 2, z, '#e6dfca'], [w, 0.007, 0.14, x + dx, y + t + 0.0105, z, c], [0.008, t + 0.014, 0.14, x + dx - w / 2, y + 0.007 + t / 2, z, c, 0.8]);
      y += t + 0.014;
    }
  };
  stack(-0.16, -0.14, 4, seed); stack(0.02, 0.14, 3, seed + 2);
  // two lamps: foot, stem, a shade that widens downwards
  for (const [x, z, h, k] of [[0.62, 0.14, 0.4, 1], [0.24, 0.16, 0.3, 5]] as const) {
    out.push({ r0: 0.055, r1: 0.075, h: 0.035, sides: 8, x, y: 0.785, z, color: g(k) }, { r0: 0.013, r1: 0.022, h: h - 0.1, sides: 6, x, y: 0.8 + (h - 0.1) / 2, z, color: '#b79a55' },
      { r0: 0.065, r1: 0.125, h: 0.13, sides: 10, x, y: 0.77 + h - 0.03, z, color: '#e9ddb8' });
  }
  // sunglasses: a tilted card with three pairs on it
  out.push([0.4, 0.015, 0.3, 0.42, 0.81, -0.15, '#2f3337', 1, -0.5]);
  for (let i = 0; i < 3; i++) {
    const y = 0.768 + 0.028 + i * 0.043, z = -0.265 + i * 0.085, x = 0.42 + (i % 2) * 0.03 - 0.015, lens = i === 1 ? '#6b4320' : '#0d0f12', frame = i === 2 ? '#b8433a' : '#d8c48a';
    for (const s of [-1, 1]) out.push([0.088, 0.05, 0.008, x + s * 0.055, y + 0.012, z, frame], [0.07, 0.036, 0.01, x + s * 0.055, y + 0.012, z - 0.002, lens], [0.007, 0.007, 0.09, x + s * 0.1, y + 0.03, z + 0.045, frame]);
    out.push([0.026, 0.008, 0.008, x, y + 0.026, z, frame]);
  }
  return out;
}

/** A bus stop: a grey pole with a blue plate carrying a white bus in a ring of colour. No lettering, nobody's sign. Front to the road (-z), read from both sides. */
function stopParts(): Part[] {
  const out: Part[] = [{ r0: 0.035, r1: 0.04, h: 2.6, sides: 8, x: 0, y: 1.3, z: 0, color: '#8b9095' }, [0.022, 0.62, 0.46, 0.05, 2.38, 0, '#1d4e86'], [0.024, 0.07, 0.462, 0.05, 2.73, 0, '#e0a43a'], [0.1, 0.03, 0.03, 0.02, 2.38, 0, '#8b9095']];
  for (const x of [0.063, 0.037]) {
    const d = x > 0.05 ? 0.003 : -0.003;
    out.push([0.006, 0.19, 0.32, x, 2.41, 0, '#f2f0e8'], [0.008, 0.07, 0.085, x + d, 2.445, -0.1, '#1d4e86'], [0.008, 0.07, 0.085, x + d, 2.445, 0, '#1d4e86'], [0.008, 0.07, 0.085, x + d, 2.445, 0.1, '#1d4e86'],
      [0.006, 0.065, 0.07, x, 2.3, -0.09, '#14161a'], [0.006, 0.065, 0.07, x, 2.3, 0.09, '#14161a'], [0.006, 0.03, 0.3, x, 2.16, 0, '#f2f0e8']);
  }
  return out;
}
interface Template { pos: Float32Array; nrm: Float32Array; col: Float32Array; n: number; uv?: Float32Array }
const cache = new Map<string, Template>();
/**
 * HANDS3: a printed picture for the flyer, on the one material all props share: the picture above, a white strip below that every other
 * corner points at. A corner's uv is the same across its triangle there, so only the full-size level is ever read for them.
 */
const PAGE_W = 256, PAGE_H = 384, ART_H = 358, BLANK_V = (PAGE_H - ART_H) / 2 / PAGE_H;
let pictured: Template | null = null;
function picturedFlyer(): Template {
  if (pictured) return pictured;
  const box = new THREE.BoxGeometry(0.13, 0.185, 0.005).toNonIndexed().translate(0, 0.0825, 0), n = box.getAttribute('position').count;
  const uv = Float32Array.from(box.getAttribute('uv').array), col = new Float32Array(n * 3).fill(0.8);
  // the box's corners run +x, -x, +y, -y, +z, -z: the last two are the printed faces, the edges stay paper
  for (let i = 0; i < n; i++) {
    if (i >= 24) { uv[i * 2 + 1] = 1 - ART_H / PAGE_H * (1 - uv[i * 2 + 1]); col.fill(1, i * 3, i * 3 + 3); }
    else { uv[i * 2] = 0.5; uv[i * 2 + 1] = BLANK_V; }
  }
  pictured = { pos: Float32Array.from(box.getAttribute('position').array), nrm: Float32Array.from(box.getAttribute('normal').array), col, uv, n };
  box.dispose();
  return pictured;
}

function template(kind: PropKind, seed: number, phase = 0): Template {
  if (kind === 'dog') { const k = `dog:${seed % 36}:${phase}`; let d = cache.get(k); if (!d) cache.set(k, d = dogShape(seed % 36, phase)); return d; }
  const s = kind === 'hat' || kind === 'phone' || kind === 'stop' ? 0 : seed % 30, key = `${kind}:${s}`;
  let t = cache.get(key);
  if (t) return t;
  const list = boxes(kind, s).map((part) => {
    if (isCyl(part)) {
      const g = new THREE.CylinderGeometry(part.r0, part.r1, part.h, part.sides).toNonIndexed();
      if (part.flat) g.rotateX(Math.PI / 2);
      g.translate(part.x, part.y, part.z);
      return { g, color: part.color, shade: 1 };
    }
    const [w, h, d, x, y, z, color, shade, tilt] = part, g = new THREE.BoxGeometry(w, h, d).toNonIndexed();
    if (tilt) g.rotateX(tilt);
    g.translate(x, y, z);
    return { g, color, shade: shade ?? 1 };
  });
  const n = list.reduce((v, l) => v + l.g.getAttribute('position').count, 0);
  t = { pos: new Float32Array(n * 3), nrm: new Float32Array(n * 3), col: new Float32Array(n * 3), n };
  let o = 0;
  const c = new THREE.Color();
  for (const { g, color, shade } of list) {
    const count = g.getAttribute('position').count;
    t.pos.set(g.getAttribute('position').array as Float32Array, o * 3);
    t.nrm.set(g.getAttribute('normal').array as Float32Array, o * 3);
    c.set(color).multiplyScalar(shade);
    for (let i = 0; i < count; i++) t.col.set([c.r, c.g, c.b], (o + i) * 3);
    o += count;
    g.dispose();
  }
  cache.set(key, t);
  return t;
}

/** a dog's corners, rounded up, and the lead's (two four-sided pieces) */
const DOG_VERTS = 2250, LEAD_VERTS = 48;
/** room for this many vendors' tables and bus stop poles, and what each may take */
const MAX_TABLES = 3, TABLE_VERTS = 3600, MAX_STOPS = 3, STOP_VERTS = 600;
/** How far from the player a prop is still written (m). */
const DRAW_RANGE = 60;

export class NpcProps {
  readonly mesh: THREE.Mesh;
  private readonly list: Prop[] = [];
  private readonly geo = new THREE.BufferGeometry();
  private readonly pos: THREE.BufferAttribute;
  private readonly nrm: THREE.BufferAttribute;
  private readonly col: THREE.BufferAttribute;
  private readonly uv: THREE.BufferAttribute;
  private page: THREE.CanvasTexture | null = null;
  private readonly max: number;
  private readonly m = new THREE.Matrix4();
  private readonly v = new THREE.Vector3();
  private readonly x = new THREE.Vector3();
  private readonly y = new THREE.Vector3();
  private readonly z = new THREE.Vector3();
  private readonly e = new THREE.Euler(0, 0, 0, 'YXZ');

  constructor(private readonly scene: THREE.Object3D, readonly cap: number) {
    this.max = cap * 300 + 4 * (DOG_VERTS + LEAD_VERTS) + MAX_TABLES * TABLE_VERTS + MAX_STOPS * STOP_VERTS;
    this.pos = new THREE.BufferAttribute(new Float32Array(this.max * 3), 3); this.nrm = new THREE.BufferAttribute(new Float32Array(this.max * 3), 3); this.col = new THREE.BufferAttribute(new Float32Array(this.max * 3), 3);
    this.uv = new THREE.BufferAttribute(new Float32Array(this.max * 2), 2);
    for (const a of [this.pos, this.nrm, this.col, this.uv]) a.setUsage(THREE.DynamicDrawUsage);
    this.geo.setAttribute('uv', this.uv);
    this.geo.setAttribute('position', this.pos); this.geo.setAttribute('normal', this.nrm); this.geo.setAttribute('color', this.col);
    this.mesh = new THREE.Mesh(this.geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, metalness: 0 }));
    this.mesh.name = 'npcProps'; this.mesh.frustumCulled = false; this.mesh.visible = false; this.mesh.castShadow = false; this.mesh.receiveShadow = true;
    scene.add(this.mesh);
  }

  /** the poles of the bus stops near the player: street furniture, outside the people's cap */
  private readonly stops: Prop[] = [];
  setStops(at: ReadonlyArray<NonNullable<Prop['at']>>): void {
    this.stops.length = 0;
    for (const a of at.slice(0, MAX_STOPS)) this.stops.push({ kind: 'stop', ped: null, seed: 0, at: a, t: 0 });
  }
  get stopCount(): number { return this.stops.length; }

  /** HANDS3: print `paint` on the flyers people hold (no new draw: one small picture on the material the props already have). */
  usePicture(paint: (c: CanvasRenderingContext2D, w: number, h: number) => void): void {
    if (this.page || typeof document === 'undefined') return;
    const cv = document.createElement('canvas'); cv.width = PAGE_W; cv.height = PAGE_H;
    const c = cv.getContext('2d');
    if (!c) return;
    const draw = (): void => { c.fillStyle = '#ffffff'; c.fillRect(0, 0, PAGE_W, PAGE_H); paint(c, PAGE_W, ART_H); if (this.page) this.page.needsUpdate = true; };
    draw();
    this.page = new THREE.CanvasTexture(cv); this.page.colorSpace = THREE.SRGBColorSpace; this.page.anisotropy = 4;
    void document.fonts?.ready.then(draw);
    const m = this.mesh.material as THREE.MeshStandardMaterial;
    m.map = this.page; m.needsUpdate = true;
  }

  get count(): number { return this.list.length; }
  countOf(kind: PropKind): number { let n = 0; for (const p of this.list) if (p.kind === kind) n++; return n; }

  add(kind: PropKind, ped: Pedestrian | null, seed: number, at: Prop['at'] = null): Prop | null {
    if (this.list.length >= this.cap) return null;
    const p: Prop = { kind, ped, seed: Math.abs(Math.floor(seed)), at, t: 0 };
    this.list.push(p);
    return p;
  }
  remove(p: Prop | null): void {
    if (!p) return;
    const i = this.list.indexOf(p);
    if (i < 0) return;
    this.list.splice(i, 1);
    if (p.ped && PROP_HAND[p.kind] && !this.list.some((q) => q.ped === p.ped && PROP_HAND[q.kind])) this.hand(p, false);
  }

  /** HANDS2: the holder's right hand takes the shape of what is in it, or lets go. */
  private hand(p: Prop, on: boolean): void {
    const ped = p.ped!, h = handsOf(ped.object3D);
    // the older bodies (and phones) keep what they had: an open hand and the old places
    if (!h || !('frame' in h)) return;
    if (p.kind === 'flyers') ped.npcOffer = on;
    const pose = on ? PROP_HAND[p.kind]! : null;
    if (h.held === pose) return;
    h.held = pose;
    h.set('open', pose ?? 'open');
  }

  /** Once a frame: every prop near the player at its owner's hand, side or front. */
  update(dt: number, player: { x: number; z: number }): void {
    if (!this.list.length && !this.stops.length) { this.mesh.visible = false; return; }
    let o = 0;
    for (const p of this.stops) {
      if (!this.place(p, player)) continue;
      const t = template('stop', 0);
      this.write(t, o); o += t.n;
    }
    for (const p of this.list) {
      p.t += dt;
      if (p.ped && PROP_HAND[p.kind]) this.hand(p, true);
      if (!this.place(p, player)) continue;
      const walking = p.kind === 'dog' && p.ped?.pose === 'walk';
      const t = p.kind === 'flyers' && this.page ? picturedFlyer() : template(p.kind, p.seed, walking ? 1 + Math.floor((p.t * 1.7 % 1) * (PHASES - 1)) : 0);
      if (o + t.n + (p.kind === 'dog' ? LEAD_VERTS : 0) > this.max) break;
      this.write(t, o); o += t.n;
      if (p.kind === 'dog') { const n = this.lead(p, o); for (let i = o; i < o + n; i++) this.uv.array.set([0.5, BLANK_V], i * 2); o += n; }
    }
    this.mesh.visible = o > 0;
    this.geo.setDrawRange(0, o);
    for (const a of [this.pos, this.nrm, this.col, this.uv]) { a.clearUpdateRanges(); a.addUpdateRange(0, o * a.itemSize); a.needsUpdate = true; }
  }

  private place(p: Prop, player: { x: number; z: number }): boolean {
    const e = this.e, ped = p.ped;
    if (!ped) {
      if (!p.at || Math.hypot(p.at.x - player.x, p.at.z - player.z) > DRAW_RANGE) return false;
      if (p.kind === 'stop') this.m.makeRotationFromEuler(e.set(0, -p.at.spin, 0)).setPosition(p.at.x, p.at.y, p.at.z);
      else if (p.kind === 'crate' || p.kind === 'card') this.m.makeRotationFromEuler(e.set(0, -p.at.spin, 0)).setPosition(p.at.x, p.at.y, p.at.z);
      else this.m.makeRotationFromEuler(e.set(p.at.spin * 0.7, p.at.spin * 0.4, 0)).setPosition(p.at.x, p.at.y, p.at.z);
      return true;
    }
    if (ped.npcInside || !ped.object3D.parent) return false;
    const b = ped.body, g = ped.object3D.position;
    if (Math.hypot(b.pos.x - player.x, b.pos.z - player.z) > DRAW_RANGE) return false;
    // the figure's own frame: forward is -z turned by the heading (0 = -z), so the yaw of the mesh is minus the heading
    const yaw = -b.heading, s = Math.sin(b.heading), c = Math.cos(b.heading);
    const put = (right: number, fwd: number, y: number, rx = 0): void => { this.m.makeRotationFromEuler(e.set(rx, yaw, 0)).setPosition(b.pos.x + c * right + s * fwd, y, b.pos.z + s * right - c * fwd); };
    if (p.kind === 'dog') {
      const moving = ped.pose === 'walk';
      put(0.62, 0.45, g.y + (moving ? Math.abs(Math.sin(p.t * 1.7 * Math.PI * 2)) * 0.012 : 0));
      return true;
    }
    if (p.kind === 'table') {
      if (!p.at) put(1.2, -0.3, g.y);
      else this.m.makeRotationFromEuler(e.set(0, -p.at.spin, 0)).setPosition(p.at.x, p.at.y, p.at.z);
      return true;
    }
    const elbow = ped.npcElbow(1);
    if (!elbow) { put(0.28, 0, g.y + 0.72); return true; }
    elbow.updateWorldMatrix(true, false);
    const f = this.frameOf(p);
    if (f && p.kind in PINCHED) {
      // stood in the pinch: flat against the palm's line, its top toward the thumb side, whatever the arm is doing
      const Z = this.z.copy(f.palm).transformDirection(elbow.matrixWorld), Y = this.y.copy(f.thumb).transformDirection(elbow.matrixWorld);
      Y.addScaledVector(Z, -Y.dot(Z)).normalize();
      this.v.copy(f.at).applyMatrix4(elbow.matrixWorld);
      if (p.kind === 'phone') this.v.addScaledVector(Y, -PHONE_UP);   // its template stands this far above its own origin
      this.m.makeBasis(this.x.crossVectors(Y, Z), Y, Z).setPosition(this.v);
      return true;
    }
    this.v.copy(f?.at ?? this.v.set(0, p.kind === 'phone' ? -0.33 : -0.3, 0)).applyMatrix4(elbow.matrixWorld);
    // the older bodies hold a flyer at the old place: its middle there, as before
    if (!f && p.kind === 'flyers') this.v.y -= 0.055;
    this.m.makeRotationFromEuler(e.set(0, yaw + (p.kind === 'bag' ? Math.PI / 2 : 0), 0)).setPosition(this.v.x, this.v.y, this.v.z);
    return true;
  }

  /** where the holder's right hand holds this thing (forearm bone space); null on the older bodies, which keep the old places */
  private frameOf(p: Prop): ReturnType<NonNullable<Framed['frame']>> {
    const pose = PROP_HAND[p.kind], h = pose ? handsOf(p.ped?.object3D) as Framed | null : null;
    return h?.frame?.(pose!, 1) ?? null;
  }

  /** The lead: from the hand to the collar, hanging a little. Returns the corners written. */
  private lead(p: Prop, o: number): number {
    const elbow = p.ped!.npcElbow(1);
    if (!elbow) return 0;
    elbow.updateWorldMatrix(true, false);
    const a = (this.frameOf(p)?.at.clone() ?? new THREE.Vector3(0, -0.3, 0)).applyMatrix4(elbow.matrixWorld), k = collarOf(p.seed % 36), b = new THREE.Vector3(0, k.y, k.z).applyMatrix4(this.m);
    const mid = a.clone().add(b).multiplyScalar(0.5); mid.y -= 0.1;
    const P = this.pos.array as Float32Array, N = this.nrm.array as Float32Array, C = this.col.array as Float32Array, w = 0.007;
    let i = o * 3;
    const put = (v: THREE.Vector3, x: number, y: number, nx: number, ny: number, nz: number): void => { P[i] = v.x + x; P[i + 1] = v.y + y; P[i + 2] = v.z; N[i] = nx; N[i + 1] = ny; N[i + 2] = nz; C[i] = 0.035; C[i + 1] = 0.03; C[i + 2] = 0.03; i += 3; };
    for (const [u, v] of [[a, mid], [mid, b]] as const) for (const [x0, y0, x1, y1, nx, ny] of [[-w, -w, w, w, 0.7, -0.7], [w, w, -w, -w, -0.7, 0.7], [-w, w, w, -w, 0.7, 0.7], [w, -w, -w, w, -0.7, -0.7]] as const) { put(u, x0, y0, nx, ny, 0); put(u, x1, y1, nx, ny, 0); put(v, x1, y1, nx, ny, 0); put(u, x0, y0, nx, ny, 0); put(v, x1, y1, nx, ny, 0); put(v, x0, y0, nx, ny, 0); }
    return (i / 3) - o;
  }

  private write(t: Template, o: number): void {
    const m = this.m.elements, P = this.pos.array as Float32Array, N = this.nrm.array as Float32Array;
    for (let i = 0, k = o * 3; i < t.n * 3; i += 3, k += 3) {
      const x = t.pos[i], y = t.pos[i + 1], z = t.pos[i + 2], a = t.nrm[i], b = t.nrm[i + 1], c = t.nrm[i + 2];
      P[k] = m[0] * x + m[4] * y + m[8] * z + m[12]; P[k + 1] = m[1] * x + m[5] * y + m[9] * z + m[13]; P[k + 2] = m[2] * x + m[6] * y + m[10] * z + m[14];
      N[k] = m[0] * a + m[4] * b + m[8] * c; N[k + 1] = m[1] * a + m[5] * b + m[9] * c; N[k + 2] = m[2] * a + m[6] * b + m[10] * c;
    }
    (this.col.array as Float32Array).set(t.col, o * 3);
    const U = this.uv.array as Float32Array;
    if (t.uv) U.set(t.uv, o * 2); else for (let i = o; i < o + t.n; i++) { U[i * 2] = 0.5; U[i * 2 + 1] = BLANK_V; }
  }

  dispose(): void { for (const p of [...this.list]) this.remove(p); this.stops.length = 0; this.mesh.removeFromParent(); this.geo.dispose(); this.page?.dispose(); (this.mesh.material as THREE.Material).dispose(); }
}
