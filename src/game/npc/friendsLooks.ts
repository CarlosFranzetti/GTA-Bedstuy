/**
 * FRIENDS4: Los Fiesta's days (docs/swarm/tasks/FRIENDS4.md). One body; what differs by the game's day is laid over it: the head without
 * the moustache and the black outfit are small pictures over the baked one (`looks` in cameo/losfiesta/index.json), the grey cap is a small
 * mesh on the head joint, and the heavier days of a long save are the same skin moved a little (no second body, no morph in the file).
 * The same day shows the same him everywhere. Loaded only with friends.ts.
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { cameoLooks, type NightPicture } from '@/entities/models/cameoOutfit';
import { LOS_SPEC } from '@/textures/painters/pedFriends';
import type { PedSpec } from '@/textures/painters/ped';

export interface LosLook { /** no moustache */ clean: boolean; /** the black outfit instead of the track suit */ black: boolean; /** the grey cap */ cap: boolean; /** about 25 pounds more */ heavy: boolean }
/** from this day of a save on, some days are heavier ones */
export const HEAVY_FROM = 10;
const roll = (day: number, salt: number): number => { let h = (Math.imul(day + 1, 0x9e3779b1) ^ Math.imul(salt, 0x85ebca6b)) >>> 0; h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d) >>> 0; h = Math.imul(h ^ (h >>> 12), 0x297a2d39) >>> 0; return ((h ^ (h >>> 15)) >>> 0) / 4294967296; };
/** What he looks like on a day of the game (0 the first). The first day is the look the owner signed off: moustache, track suit, no cap. */
export function losLook(day: number): LosLook {
  const d = Math.max(0, Math.floor(day));
  if (d === 0) return { clean: false, black: false, cap: false, heavy: false };
  return { clean: roll(d, 1) < 0.5, black: roll(d, 2) < 0.4, cap: roll(d, 3) < 0.36, heavy: d >= HEAVY_FROM && roll(d, 4) < 0.42 };
}
/** the day a look belongs to: his night out is still the day it started on (he is nowhere from 2 to 5, and changes then) */
export const lookDay = (hour: number, day: number): number => (((hour % 24) + 24) % 24 < 5 ? day - 1 : day);
export const lookKey = (l: LosLook): string => (l.clean ? 'c' : '') + (l.black ? 'b' : '') + (l.cap ? 'k' : '') + (l.heavy ? 'h' : '');
export function lookOfId(id: string): LosLook {
  const k = id.startsWith(LOS_SPEC.id + '-') ? id.slice(LOS_SPEC.id.length + 1) : '';
  return { clean: k.includes('c'), black: k.includes('b'), cap: k.includes('k'), heavy: k.includes('h') };
}
export const CAP_GREY = '#8b8d91';
const specs = new Map<string, PedSpec>();
/** the spec of a look: its id says the look (the realistic body reads it there); our own bodies on phones and "Classic" are dressed from the rest */
export function losSpec(l: LosLook): PedSpec {
  const k = lookKey(l);
  if (!k) return LOS_SPEC;
  let s = specs.get(k);
  if (!s) {
    s = { ...LOS_SPEC, id: `${LOS_SPEC.id}-${k}`, face: { ...LOS_SPEC.face, mustache: !l.clean }, build: l.heavy ? 'stocky' : LOS_SPEC.build };
    if (l.cap) Object.assign(s, { hat: 'cap', hatColor: CAP_GREY, hatTrim: CAP_GREY, hatLogo: '' });
    if (l.black) Object.assign(s, { top: { kind: 'hoodie', color: '#1d1d20', trim: '#1d1d20', sleeves: 'long', print: 'none', printColor: '#1d1d20' }, bottom: { kind: 'jeans', color: '#1a1c23', trim: '#121318' } });
    specs.set(k, s);
  }
  return s;
}

// ---------------------------------------------------------------- the pictures

const baseOf = new WeakMap<THREE.Texture, THREE.Texture>();
const worn = new WeakMap<THREE.Texture, { key: string; tex: THREE.Texture }>();
/** lays the named pictures over a copy of the baked one (one copy at a time is kept) and hangs it on the materials; none: the baked one again */
export function wearPictures(looks: Record<string, NightPicture> | undefined, materials: Iterable<THREE.MeshStandardMaterial>, names: readonly string[]): void {
  const key = names.join('+');
  for (const m of materials) {
    if (!m.map) continue;
    const base = baseOf.get(m.map) ?? m.map;
    if (!key) { m.map = base; continue; }
    let w = worn.get(base);
    if (!w || w.key !== key) {
      const src = base.image as { width: number; height: number } | undefined;
      if (!src?.width || typeof document === 'undefined' || names.some((n) => !looks?.[n]?.image)) continue;
      const c = document.createElement('canvas'); c.width = src.width; c.height = src.height;
      const x = c.getContext('2d'); if (!x) continue;
      try {
        x.drawImage(src as CanvasImageSource, 0, 0);
        const k = c.width / 1024;
        for (const n of names) { const [ax, ay, pw, ph] = looks![n].at; x.drawImage(looks![n].image!, ax * k, ay * k, pw * k, ph * k); }
      } catch { continue; }      // a picture already handed to the card and let go: he keeps the baked look
      w?.tex.dispose();
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = base.colorSpace; t.flipY = base.flipY; t.anisotropy = base.anisotropy; t.wrapS = base.wrapS; t.wrapT = base.wrapT; t.magFilter = base.magFilter; t.minFilter = base.minFilter;
      baseOf.set(t, base); w = { key, tex: t }; worn.set(base, w);
    }
    m.map = w.tex;
  }
}

// ---------------------------------------------------------------- the shape

type Model = Parameters<(typeof cameoLooks)[string]>[3];
interface Frame { head: number; torso: number; hips: number; legs: number[]; knees: number[]; at: (i: number) => THREE.Vector3; front: number; top: number }
const M4 = new THREE.Matrix4();
const ss = (a: number, b: number, x: number): number => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const bell = (x: number, c: number, s: number): number => Math.exp(-(((x - c) / s) ** 2));

/** where the joints are in the skin's own space, which way he faces, and the top of his head */
function frameOf(mesh: THREE.SkinnedMesh, m: Model): Frame {
  const sk = mesh.skeleton, idx = (o: THREE.Object3D | undefined, d: number): number => { const i = o ? sk.bones.indexOf(o as THREE.Bone) : -1; return i < 0 ? d : i; };
  const at = (i: number): THREE.Vector3 => new THREE.Vector3().setFromMatrixPosition(M4.copy(sk.boneInverses[i]).invert());
  const head = idx(m.head, 3), ankle = idx(m.ankles?.[0], 12), g = mesh.geometry, P = g.getAttribute('position'), JI = g.getAttribute('skinIndex'), JW = g.getAttribute('skinWeight');
  let toe = 0, n = 0, top = -1;
  const w = (i: number, b: number): number => { let s = 0; for (let c = 0; c < 4; c++) if (JI.getComponent(i, c) === b) s += JW.getComponent(i, c); return s; };
  for (let i = 0; i < P.count; i++) { if (w(i, ankle) > 0.8) { toe += P.getZ(i); n++; } if (w(i, head) > 0.9) top = Math.max(top, P.getY(i)); }
  return { head, torso: idx(m.torso, 2), hips: idx(m.hips, 1), legs: [idx(m.legs[0], 8), idx(m.legs[1], 10)], knees: [idx(m.legs[0], 8) + 1, idx(m.legs[1], 10) + 1], at, front: n && toe / n < at(ankle).z ? -1 : 1, top };
}

/** How far each point of the skin moves on a heavier day: a belly, a little at the sides and the seat, fuller cheeks and under the chin, a thicker neck. Drawn kindly: about 25 pounds, not a costume. */
export function heavyDelta(mesh: THREE.SkinnedMesh, f: Frame): Float32Array {
  const g = mesh.geometry, P = g.getAttribute('position'), JI = g.getAttribute('skinIndex'), JW = g.getAttribute('skinWeight'), out = new Float32Array(P.count * 3);
  const hip = f.at(f.hips), neck = f.at(f.head), chest = f.at(f.torso), span = neck.y - hip.y, bellyY = hip.y + span * 0.24, legAt = f.legs.map(f.at), kneeAt = f.knees.map(f.at), headH = Math.max(0.12, f.top - neck.y);
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i), y = P.getY(i), z = P.getZ(i);
    let trunk = 0, head = 0; const leg = [0, 0];
    for (let c = 0; c < 4; c++) { const b = JI.getComponent(i, c), w = JW.getComponent(i, c); if (b === f.torso || b === f.hips) trunk += w; else if (b === f.head) head += w; else if (b === f.legs[0]) leg[0] += w; else if (b === f.legs[1]) leg[1] += w; }
    let dx = 0, dy = 0, dz = 0;
    if (trunk > 0) {
      const fz = Math.min(1, Math.max(-1, ((z - chest.z) * f.front) / 0.1)), b = bell(y, bellyY, span * 0.27) * trunk, s = Math.sign(x) * ss(0.02, 0.07, Math.abs(x));
      dz += f.front * 0.058 * b * Math.max(0, 0.3 + 0.7 * fz);                  // the belly
      dx += s * 0.022 * b * (1 - 0.4 * Math.abs(fz));                           // the sides
      dz -= f.front * 0.009 * bell(y, hip.y - 0.02, 0.09) * trunk * Math.max(0, -fz);      // the seat
      dz += f.front * 0.008 * bell(y, hip.y + span * 0.62, span * 0.16) * trunk * Math.max(0, fz);      // a softer chest
    }
    for (const k of [0, 1]) if (leg[k] > 0) { const t = ss(kneeAt[k].y, legAt[k].y, y) * leg[k] * 0.05; dx += (x - legAt[k].x) * t; dz += (z - legAt[k].z) * t; }
    if (head > 0) {
      const u = (y - neck.y) / headH, fz = Math.min(1, Math.max(0, ((z - neck.z) * f.front) / 0.07));
      const cheek = bell(u, 0.28, 0.2) * head; dx += x * 0.1 * cheek; dz += f.front * 0.0025 * cheek * fz;      // cheeks and jaw
      const chin = bell(u, 0.04, 0.1) * fz * ss(0.06, 0.0, Math.abs(x)) * head; dy -= 0.005 * chin; dz += f.front * 0.004 * chin;      // under the chin
    }
    { const nk = bell(y, neck.y - 0.035, 0.045) * ss(0.085, 0.05, Math.abs(x)) * Math.min(1, trunk + head); dx += x * 0.07 * nk; dz += (z - neck.z) * 0.07 * nk; }
    out[i * 3] = dx; out[i * 3 + 1] = dy; out[i * 3 + 2] = dz;
  }
  return out;
}

const deltas = new WeakMap<THREE.BufferGeometry, Float32Array>();
const isHeavy = new WeakMap<THREE.BufferGeometry, boolean>();
function shift(g: THREE.BufferGeometry, d: Float32Array, k: number): void {
  const P = g.getAttribute('position'); if (P.count * 3 !== d.length) return;
  for (let i = 0; i < P.count; i++) { const a = d[i * 3], b = d[i * 3 + 1], c = d[i * 3 + 2]; if (a || b || c) P.setXYZ(i, P.getX(i) + a * k, P.getY(i) + b * k, P.getZ(i) + c * k); }
  P.needsUpdate = true;
}
/** the body's skin and every copy of it the hands made, moved to the heavier shape or back (each only if it is not there already) */
export function setHeavy(skinned: readonly THREE.SkinnedMesh[], m: Model, hands: readonly unknown[], on: boolean, top?: number): void {
  const copies = new Map<THREE.BufferGeometry, THREE.BufferGeometry[]>();
  for (const h of hands as Array<{ open?: THREE.BufferGeometry; made?: Map<string, THREE.BufferGeometry> }>) if (h?.open && h.made) copies.set(h.open, [...h.made.values()]);
  const done = new Set<THREE.BufferGeometry>();
  for (const mesh of skinned) {
    const own = mesh.geometry, g = [...copies].find(([, list]) => list.includes(own))?.[0] ?? own;      // a hand shape is on: its open original leads
    if (done.has(g) || !g.getAttribute('skinIndex')) continue; done.add(g);
    const was = isHeavy.get(g) ?? false;
    let d = deltas.get(g);
    if (!d) { if (!on && !was) continue; d = heavyDelta(Object.assign(Object.create(mesh), { geometry: g }) as THREE.SkinnedMesh, { ...frameOf(mesh, m), ...(top !== undefined ? { top } : {}) }); deltas.set(g, d); }
    for (const c of [g, ...(copies.get(g) ?? [])]) {
      const has = isHeavy.get(c) ?? was;      // a copy made since took the shape its original had then
      if (has !== on) shift(c, d, on ? 1 : -1);
      isHeavy.set(c, on);
    }
  }
}

// ---------------------------------------------------------------- the cap

const caps = new WeakMap<object, THREE.BufferGeometry>();
let capMaterial: THREE.MeshStandardMaterial | null = null;
/** a plain grey baseball cap, cut to his own head: a low crown, a short bill, a button. No lettering, no mark. Hair shows below it at the sides and back. */
export function capGeometry(meshes: THREE.SkinnedMesh | readonly THREE.SkinnedMesh[], f: Frame): THREE.BufferGeometry {
  // the band sits just over the ears and brows; the crown clears the hair (a shell of its own, a little proud of the scalp)
  const y0 = f.top - 0.112;
  let x0 = 9, x1 = -9, z0 = 9, z1 = -9;
  for (const mesh of Array.isArray(meshes) ? meshes as readonly THREE.SkinnedMesh[] : [meshes as THREE.SkinnedMesh]) { const g = mesh.geometry, P = g.getAttribute('position'), JI = g.getAttribute('skinIndex'), JW = g.getAttribute('skinWeight'); if (!JI) continue; for (let i = 0; i < P.count; i++) {
    let h = 0; for (let c = 0; c < 4; c++) if (JI.getComponent(i, c) === f.head) h += JW.getComponent(i, c);
    const y = P.getY(i); if (h < 0.9 || y < y0 - 0.012 || y > y0 + 0.04) continue;
    x0 = Math.min(x0, P.getX(i)); x1 = Math.max(x1, P.getX(i)); z0 = Math.min(z0, P.getZ(i)); z1 = Math.max(z1, P.getZ(i));
  } }
  if (x0 > x1) { x0 = -0.085; x1 = 0.085; z0 = -0.1; z1 = 0.1; }
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, rx = ((x1 - x0) / 2) * 1.07 + 0.006, rz = ((z1 - z0) / 2) * 1.06 + 0.006, h = f.top - y0 + 0.014;
  // a cap's crown is fuller at the shoulders than a dome (a dome let the hair through at the upper sides and, made taller, read as a hard hat: seen 31 Dec)
  const crown = new THREE.SphereGeometry(1, 16, 6, 0, Math.PI * 2, 0, Math.PI / 2), C = crown.getAttribute('position');
  for (let i = 0; i < C.count; i++) { const r = Math.hypot(C.getX(i), C.getZ(i)); if (r > 1e-6) { const k = Math.pow(r, 0.5) / r; C.setX(i, C.getX(i) * k); C.setZ(i, C.getZ(i) * k); } }
  crown.computeVertexNormals(); crown.scale(rx, h, rz).translate(cx, y0, cz);
  const bill = new THREE.CylinderGeometry(1, 1, 0.007, 14, 1, false, -Math.PI / 2, Math.PI).scale(rx * 0.9, 1, 0.088);
  if (f.front < 0) bill.rotateY(Math.PI);
  bill.rotateX(0.2 * f.front).translate(cx, y0 + 0.008, cz + f.front * rz * 0.84);
  const button = new THREE.SphereGeometry(0.009, 6, 4).translate(cx, y0 + h, cz);
  const out = mergeGeometries([crown, bill, button])!;
  crown.dispose(); bill.dispose(); button.dispose();
  return out;
}

function wearCap(entry: object, skinned: readonly THREE.SkinnedMesh[], m: Model, f: Frame, on: boolean): void {
  const old = m.head.getObjectByName('los-cap');
  if (old) m.head.remove(old);
  if (!on) return;
  let g = caps.get(entry);
  if (!g) { g = capGeometry(skinned, f); caps.set(entry, g); }
  capMaterial ??= new THREE.MeshStandardMaterial({ color: CAP_GREY, roughness: 0.93, metalness: 0, side: THREE.DoubleSide });
  const cap = new THREE.Mesh(g, capMaterial), sk = skinned[0].skeleton;
  cap.name = 'los-cap'; cap.castShadow = skinned[0].castShadow;
  // it rides the head joint exactly as the skin of the head does
  cap.matrixAutoUpdate = false; cap.matrix.copy(sk.boneInverses[f.head]).multiply(skinned[0].bindMatrix);
  m.head.add(cap);
}

/** dresses the realistic body for the look its spec names */
export const dressLos: (typeof cameoLooks)[string] = (spec, entry, skinned, m, hands) => {
  if (!skinned.length) return;
  const l = lookOfId(spec.id);
  // the head is in one of the meshes (the first of the closest level, as a rule): the one that reaches highest
  let f = frameOf(skinned[0], m), headed = skinned[0];
  let top = f.top;
  for (const x of skinned.slice(1)) { const g = frameOf(x, m); top = Math.max(top, g.top); if (g.top > f.top + 0.01 && skinned.indexOf(x) < 4) { f = g; headed = x; } }
  f = { ...f, top };
  wearPictures((entry as { looks?: Record<string, NightPicture> }).looks, new Set(skinned.map((x) => x.material as THREE.MeshStandardMaterial)), [...(l.clean ? ['clean'] : []), ...(l.black ? ['black'] : [])]);
  setHeavy(skinned, m, hands, l.heavy, f.top);
  wearCap(entry as object, [headed, ...skinned.filter((x) => x !== headed)], m, f, l.cap);
};
cameoLooks.LosFiesta_Male = dressLos;
