/**
 * People from a real humanoid base mesh (MakeHuman base mesh, CC0 data; see scripts/people-pipeline.mjs and
 * src/assets/models/people/src/LICENSE.txt). The pipeline ships one meshopt glb per body shape with three LODs (hi ~3.4k, mid ~1.1k,
 * far ~400 triangles), skinned to the same 12-bone rig as pedBodyHi.ts, unwrapped per body part (cylinder tiles).
 * One clean closed skin mesh per person, the way GTA III and IV did it: the clothes, face, shoes and soft shading are painted into
 * one 512 px colour map baked by position (textures/painters/pedSkinPaint.ts), so there are no garment shells, gaps or shards.
 * The body type (silhouette) and the thickness of puffers and coats are a smooth deformation of the skin (dressLod).
 *
 * Hair, hats, skirts, hoods and packs are the only extra volumes: caps lofted around the shape's measured head / torso / hip rings
 * and merged into the body geometry, so a person is ONE SkinnedMesh per LOD (one draw), with one material per variant.
 *
 * Feature flag: VITE_PEOPLE=mh (default) uses these bodies once `loadPeople()` has finished; VITE_PEOPLE=hi, or any failure to
 * load, keeps PEDHI's procedural people (buildPedModel of pedBodyHi.ts) as the fallback.
 */
import { loadFaceBake } from '@/textures/painters/pedFaceBake';
import { healHeadUv } from './pedUvFix';
import { HandShapes, Hands, HOLD, mapHand, mapMitten, settleThumb } from './pedHands';
import * as THREE from 'three';
import { normalizeShape } from './pedProportions';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { GLTF } from 'three/addons/loaders/GLTFLoader.js';
import { Rng } from '@/core/Rng';
import type { IMaterialLibrary } from '@/world/types';
import { createGltfLoader, warnOnce } from './gltf/loader';
import type { HiTile } from '@/textures/painters/pedHi';
import { SK_RECTS, SK_TILES, bakeSkinSteps, type BakeInput } from '@/textures/painters/pedSkinPaint';
import { releasesCanvases, textureTier } from '@/textures/texTier';
import { faceDebug, faceTraits, morphHead } from './pedHead';
import { eyePatchFor, eyeOuter, patchColor, type EyePatch } from './pedEyes';
import { PED_SPECS, pedVariantIndex, shortsLen, skirtShape, type PedSpec, type PxRect } from '@/textures/painters/ped';
import { pickWardrobeVariant } from '@/textures/painters/pedWardrobe';
import { FAR_DIST, MID_DIST, PedLod, buildPedModel as buildProcedural, pedPhone, type PedDetail } from './pedBodyHi';
import { hijabShell } from './pedGarments';
import { peopleMode } from '@/textures/painters/pedMode';
import { legTubes, isCoveredLeg, StripMesh, addStrip, type Row, type LegTube, type LegDetail } from './pedLegs';
import { splitBy } from './pedSeat';
import { BONE, followSkin } from './pedPiecesKit';
import { addCollarStrip, addPolarStrip, collarRows, cuffRows, hemRows, necklineLoop, straightenArms, swingSkirt, type CollarStyle, type CuffStyle } from './pedCuts';
import { necklineY } from '@/textures/painters/pedPaintBody';
import { bodyTypeOf, bodyTypeId, bodyBuildOf, type BodyType } from './pedBodyTypes';
import { frameOf, applyFrame, armShift, frameSplay } from './pedFrame';
import { gridPointOf } from './pedGrid';
import { fitMass, replayMass, sexOf, type MassFit } from './pedMass';
import { applyTorso } from './pedTorso';
import { applyLimbs } from './pedLimbs';
import { applyAges } from './pedAges';
import { makeCtx, personPiecesSteps } from './pedPieces';
import { pickPedVariant, type PedModel, type PedOptions } from './pedBody';

type Ring = [number, number, number, number, number?]; // y, rx, cz, rz, cx (half extents round the centre)
/** `normal` = smooth normals of the low-poly mesh itself; `normal0` = the normals of the full-resolution MakeHuman surface it was reduced from; `dw` / `dm` = MakeHuman's weight and muscle shapes as position deltas (normalised by deltaScale, hi LOD only) */
export interface MhLod { position: Float32Array; normal: Float32Array; uv: Float32Array; joints: Uint16Array; weights: Float32Array; index: Uint32Array; normal0?: Float32Array; /** BASE (round 3): MakeHuman's muscle by weight grid as position deltas (m) per grid key 'mw' (0 min, 1 average, 2 max; '11' is the base): shipped on the hi level, looked up from it for mid and far (gridFor) */ grid?: Record<string, Float32Array>; /** set when the trouser legs were cut and replaced by tubes (pedLegs.ts): where the shoes stand */ tube?: LegTube; /** FACES2: how far the face morph moved each vertex (the skin painter reads the unmorphed position so painted features travel with the surface) */ faceDelta?: Float32Array }
export interface MhShape {
  name: string;
  height: number;
  rig: Record<string, number[]>;
  landmarks: { chinY: number; crownY: number; eyeY: number; eyeX: number; hemY: number; ankleY: number; wristY: number; uAxisHead?: number; uAxisNeck?: number; uPower?: number };
  headRings: Ring[]; torsoRings: Ring[]; hipRings: Ring[];
  /** left limbs (x < 0), ascending in y */
  armRings: { upper: Ring[]; fore: Ring[] }; legRings: { thigh: Ring[]; shin: Ring[] };
  lods: Record<PedDetail, MhLod>;
  /** BASE (round 3): per grid key, how far each rig joint moves at that grid point (m) */
  gridRig?: Record<string, Record<string, number[]>>;
}

const shapes = new Map<string, MhShape>();
export function peopleFlag(): boolean { return (import.meta.env?.VITE_PEOPLE ?? 'mh') !== 'hi'; }
export function peopleReady(): boolean { return peopleFlag() && shapes.size > 0; }
export function peopleShapes(): string[] { return [...shapes.keys()]; }
/** a shipped base shape by name (the BODY harness and measuring tests read the joints and landmarks from it) */
export function shapeByName(name: string): MhShape | undefined { return shapes.get(name); }
export function clearPeople(): void { shapes.clear(); geoCache.clear(); dressCache.clear(); massCache.clear(); }
/** BODY (second shift): the mass fit of a shape and body type, calibrated once on the hi mesh and replayed on the other levels (pedMass.ts) */
const massCache = new Map<string, MassFit | null>();
function massApply(s: MhShape, spec: PedSpec, L: MhLod, pos: Float32Array): void {
  const age = spec.age ?? 'adult'; if (age === 'kid' || spec.build === 'kid') return;
  const id = bodyTypeId(spec), sx = sexOf(spec), key = `${s.name}:${id}:${sx}`;
  let fit = massCache.get(key);
  if (fit === undefined) {
    if (L === s.lods.hi) { fit = fitMass(s, L, pos, sx, id); massCache.set(key, fit); return; }
    dressLodBody(s, spec, s.lods.hi, false); fit = massCache.get(key) ?? null;
  }
  if (fit) replayMass(s, L, pos, fit);
}

/** smooth normals; vertices at the same position (tile borders of the UV projection) share one normal */
export function weldedNormals(pos: Float32Array, idx: Uint32Array): Float32Array {
  const acc = new Map<string, number[]>(), keys: string[] = [];
  const key = (i: number): string => `${Math.round(pos[i * 3] * 1e5)},${Math.round(pos[i * 3 + 1] * 1e5)},${Math.round(pos[i * 3 + 2] * 1e5)}`;
  for (let i = 0; i < pos.length / 3; i++) { const k = key(i); keys.push(k); if (!acc.has(k)) acc.set(k, [0, 0, 0]); }
  for (let t = 0; t < idx.length; t += 3) {
    const a = idx[t] * 3, b = idx[t + 1] * 3, c = idx[t + 2] * 3;
    const ux = pos[b] - pos[a], uy = pos[b + 1] - pos[a + 1], uz = pos[b + 2] - pos[a + 2], vx = pos[c] - pos[a], vy = pos[c + 1] - pos[a + 1], vz = pos[c + 2] - pos[a + 2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    for (let k = 0; k < 3; k++) { const s = acc.get(keys[idx[t + k]])!; s[0] += nx; s[1] += ny; s[2] += nz; }
  }
  const out = new Float32Array(pos.length);
  keys.forEach((k, i) => { const s = acc.get(k)!, l = Math.hypot(s[0], s[1], s[2]) || 1; out[i * 3] = s[0] / l; out[i * 3 + 1] = s[1] / l; out[i * 3 + 2] = s[2] / l; });
  return out;
}

// ---------------------------------------------------------------- loading

/** Parse one shape glb (meshopt compressed) into plain arrays (dequantised, node transforms applied). */
export function parseShape(buf: ArrayBuffer): Promise<MhShape> {
  return new Promise((resolve, reject) => {
    createGltfLoader().parse(buf, '', (gltf: GLTF) => {
      try { resolve(shapeFromGltf(gltf)); } catch (e) { reject(e); }
    }, reject);
  });
}

function shapeFromGltf(gltf: GLTF): MhShape {
  const meta = gltf.scene.userData.people ?? (gltf.scenes[0]?.userData as { people?: Record<string, unknown> }).people;
  if (!meta) throw new Error('people glb without scene.extras.people');
  gltf.scene.updateMatrixWorld(true);
  const lods = {} as Record<PedDetail, MhLod>;
  gltf.scene.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh || !(o.name === 'hi' || o.name === 'mid' || o.name === 'far')) return;
    const g = m.geometry, pa = g.getAttribute('position'), ua = g.getAttribute('uv'), ja = g.getAttribute('skinIndex'), wa = g.getAttribute('skinWeight');
    const n = pa.count, v = new THREE.Vector3(), mat = m.matrixWorld;
    const position = new Float32Array(n * 3), uv = new Float32Array(n * 2), joints = new Uint16Array(n * 4), weights = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) {
      v.set(pa.getX(i), pa.getY(i), pa.getZ(i)).applyMatrix4(mat); position.set([v.x, v.y, v.z], i * 3);
      uv[i * 2] = ua.getX(i); uv[i * 2 + 1] = ua.getY(i);
      let s = 0;
      for (let k = 0; k < 4; k++) { joints[i * 4 + k] = ja.getComponent(i, k); weights[i * 4 + k] = wa.getComponent(i, k); s += weights[i * 4 + k]; }
      for (let k = 0; k < 4; k++) weights[i * 4 + k] /= s || 1;
    }
    const ix = g.index!, index = new Uint32Array(ix.count);
    for (let i = 0; i < ix.count; i++) index[i] = ix.getX(i);
    const na = g.getAttribute('normal');
    let normal0: Float32Array | undefined, grid: Record<string, Float32Array> | undefined;
    if (na) { normal0 = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const x = na.getX(i), y = na.getY(i), z = na.getZ(i), l = Math.hypot(x, y, z) || 1; normal0[i * 3] = x / l; normal0[i * 3 + 1] = y / l; normal0[i * 3 + 2] = z / l; } }
    const gs = (meta as { gridScale?: Record<string, number> }).gridScale;
    if (gs) for (const key of GRID_KEYS) {
      const a = g.getAttribute(`_g${key}`); if (!a) continue;
      const d = new Float32Array(n * 3), k127 = 127 * gs[key];      // normalised int8: the attribute reads q / 127, the delta is q * step
      for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) d[i * 3 + k] = a.getComponent(i, k) * k127;
      (grid ??= {})[key] = d;
    }
    if (o.name === 'hi') for (const [w, bone, side] of [['wristL', 5, -1], ['wristR', 7, 1]] as const) {      // GRIP: the baked thumb lay over the back of the hand
      const at = (meta as { rig?: Record<string, number[]> }).rig?.[w], hand = at && mapHand({ position, index, joints, weights }, at, bone, side);
      if (hand) settleThumb(position, hand, normal0);
    }
    { const lm = (meta as { landmarks?: MhShape['landmarks'] }).landmarks; if (lm) healHeadUv(uv, position, index, lm.chinY, lm.eyeY); }      // BODY9: scraps of beard behind the ears
    lods[o.name as PedDetail] = { position, normal: weldedNormals(position, index), uv, joints, weights, index, normal0, grid };
  });
  if (!lods.hi || !lods.mid || !lods.far) throw new Error('people glb needs meshes hi, mid and far');
  const p = meta as Omit<MhShape, 'name' | 'lods'> & { shape: string };
  return normalizeShape({ gridRig: (p as { gridRig?: MhShape['gridRig'] }).gridRig, name: p.shape, height: p.height, rig: p.rig, landmarks: p.landmarks, headRings: p.headRings, torsoRings: p.torsoRings, hipRings: p.hipRings, armRings: p.armRings, legRings: p.legRings, lods });
}

const FILES = peopleFlag() ? import.meta.glob('@/assets/models/people/*.glb', { eager: true, query: '?url', import: 'default' }) as Record<string, string> : {};

let loading: Promise<number> | null = null;
/** Load every shipped shape glb once. Resolves with the number of shapes; never rejects (a failure keeps the procedural people). */
export function loadPeople(): Promise<number> {
  if (!loading) {
    loading = (async () => {
      const faces = loadFaceBake();
      for (const url of Object.values(FILES)) {
        try {
          const buf = await (await fetch(url)).arrayBuffer();
          const s = await parseShape(buf);
          shapes.set(s.name, s);
        } catch (e) { warnOnce(`people:${url.slice(-24)}`, 'people glb failed, using procedural people', e); }
      }
      await faces;               // FACES6: the faces' picture layer, before the first person is painted (never rejects; without it faces are painted as before)
      return shapes.size;
    })();
  }
  return loading;
}
export function registerShape(s: MhShape): void { shapes.set(s.name, s); }

// ---------------------------------------------------------------- shape per variant

/** body shape of a person: group, sex and age pick one of the shipped MakeHuman shapes (nearest when a combination is not shipped) */
export function shapeFor(spec: PedSpec): string {
  const g = spec.group === 'hj' || !spec.group ? 'wh' : spec.group, sex = spec.sex ?? 'm', age = spec.age ?? 'adult';
  if (age === 'kid') return sex === 'f' ? 'kid_b' : 'kid_a';      // BASE (round 3): children are the source's child shapes
  if (age === 'teen') return g === 'ea' || sex === 'f' ? 'teen_b' : 'teen_a';
  if (sex === 'x') return 'mx_x';
  const dark = g === 'ba' || g === 'ca';
  if (age === 'old') return sex === 'f' ? (dark ? 'ba_f_old' : 'wh_f_old') : (dark || g === 'la' ? 'ba_m_old' : 'wh_m_old');
  return `${g}_${sex === 'f' ? 'f' : 'm'}`;
}
/** build -> [width, height] scale of the shape (a child is a scaled teen) */
const BUILD_SCALE: Record<PedSpec['build'], [number, number]> = { avg: [1, 1], slim: [0.94, 0.99], stocky: [1.1, 0.98], tall: [1, 1.04], kid: [0.78, 0.78] };

// ---------------------------------------------------------------- caps (hair, hats, skirt, pack) lofted round the measured rings

interface R { y: number; rx: number; rz: number; cx?: number; cz?: number }
const ATLAS = 512;

function loft(rings: R[], seg: number, rect: PxRect, bone: number, cap: 'top' | 'bottom' | 'both' | 'none' = 'none'): THREE.BufferGeometry {
  const rs = [...rings].sort((a, b) => a.y - b.y);
  const ymin = rs[0].y, dy = Math.max(1e-6, rs[rs.length - 1].y - ymin);
  const pos: number[] = [], uv: number[] = [], idx: number[] = [];
  const uvAt = (fu: number, ft: number): void => { const px = rect.x + 3 + fu * (rect.w - 6), py = rect.y + 3 + (1 - ft) * (rect.h - 6); uv.push(px / ATLAS, 1 - py / ATLAS); };
  for (const r of rs) for (let j = 0; j <= seg; j++) {
    const a = (j / seg) * Math.PI * 2;
    pos.push((r.cx ?? 0) + r.rx * Math.sin(a), r.y, (r.cz ?? 0) + r.rz * Math.cos(a));
    uvAt(j / seg, (r.y - ymin) / dy);
  }
  const row = seg + 1;
  for (let i = 0; i + 1 < rs.length; i++) for (let j = 0; j < seg; j++) { const a = i * row + j, b = a + 1, c = a + row, d = c + 1; idx.push(a, b, c, b, d, c); }
  const addCap = (ri: number, up: boolean): void => {
    const base = pos.length / 3, r = rs[ri];
    pos.push(r.cx ?? 0, r.y, r.cz ?? 0); uvAt(0.5, (r.y - ymin) / dy);
    for (let j = 0; j < seg; j++) { const a = ri * row + j, b = a + 1; if (up) idx.push(base, a, b); else idx.push(base, b, a); }
  };
  if (cap === 'top' || cap === 'both') addCap(rs.length - 1, true);
  if (cap === 'bottom' || cap === 'both') addCap(0, false);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  const n = pos.length / 3, si = new Uint16Array(n * 4), sw = new Float32Array(n * 4);
  for (let k = 0; k < n; k++) { si[k * 4] = bone; sw[k * 4] = 1; }
  g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4));
  g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4));
  // outward winding check on the middle ring
  const nn = g.getAttribute('normal'), mid = Math.floor(rs.length / 2) * row, r0 = rs[Math.floor(rs.length / 2)];
  if ((pos[mid * 3] - (r0.cx ?? 0)) * nn.getX(mid) + (pos[mid * 3 + 2] - (r0.cz ?? 0)) * nn.getZ(mid) < 0) {
    const ix = g.index!; for (let i = 0; i < ix.count; i += 3) { const t = ix.getY(i); ix.setY(i, ix.getZ(i)); ix.setZ(i, t); }
    g.computeVertexNormals();
  }
  return g;
}

function ringAt(rings: Ring[], y: number): { rx: number; cz: number; rz: number } {
  if (y <= rings[0][0]) return { rx: rings[0][1], cz: rings[0][2], rz: rings[0][3] };
  for (let i = 1; i < rings.length; i++) if (y <= rings[i][0]) {
    const a = rings[i - 1], b = rings[i], t = (y - a[0]) / Math.max(1e-6, b[0] - a[0]);
    return { rx: a[1] + (b[1] - a[1]) * t, cz: a[2] + (b[2] - a[2]) * t, rz: a[3] + (b[3] - a[3]) * t };
  }
  const l = rings[rings.length - 1];
  return { rx: l[1], cz: l[2], rz: l[3] };
}

// hair, hats, headgear, glasses and bags are the separate pieces of pedPieces.ts (wired in geometryFor); the old lofted head parts are gone

function bodyParts(s: MhShape, spec: PedSpec, hiDetail: boolean, L: MhLod): THREE.BufferGeometry[] {
  const out: THREE.BufferGeometry[] = [];
  const seg = hiDetail ? 20 : 9;
  const hip = s.hipRings, tor = s.torsoRings;
  if (spec.bottom.kind === 'skirt') {
    const sk = skirtShape(spec.bottom, spec.top.kind === 'dress'), top = hip[hip.length - 1], hem = s.landmarks.crownY * sk.hem, waist = tor[0];
    const hw = peopleMode() === 'skin' ? Math.max(0.95, bodyTypeOf(spec).hips) : 1;
    // the top ring sits inside the dressed waist so the skirt grows out of the body (no shelf); pleats and hem are the lower rows of the pelvis tile
    const skirtRect = SK_RECTS.pelvis;
    // BODY6: the upper rings go round THIS person's built hips and belly (the skin under the skirt is cut away, so the skirt is their silhouette)
    out.push(seamTop(swingSkirt(seatRows(loft([
      { y: hem, rx: (top[1] + sk.o1) * hw, rz: top[3] + sk.o1 + 0.055, cz: top[2] }, roundBody(L, { y: (hem + top[0]) / 2, rx: (top[1] + sk.o2) * hw, rz: top[3] + sk.o2 + 0.055, cz: top[2] }, 0.014),
      ...(hiDetail ? [{ y: top[0] - 0.085, rx: (top[1] + 0.024) * hw, rz: top[3] + 0.024, cz: top[2] }] : []),      // BODY8: the widest of the hips and the seat
      roundBody(L, { y: top[0] - 0.01, rx: (top[1] + 0.022) * hw, rz: top[3] + 0.022, cz: top[2] }, 0.012),
      { y: (top[0] - 0.01 + waist[0] + 0.05) / 2, rx: waist[1] * 0.96, rz: waist[3] * 0.96, cz: waist[2] }, roundBody(L, { y: waist[0] + 0.05, rx: waist[1] * 0.985 * Math.max(1, frameOf(spec).waist), rz: waist[3] * 0.985, cz: waist[2] }, 0.004, 0.025),
    ], seg, skirtRect, 1), L, seg, waist[2], hiDetail ? 4 : 3, 0.007, 0.012), waist[0] + 0.05, hem), L, waist[0] + 0.05));      // PEOPLE5: the hem follows the thighs, so a leg never walks out of the front of a skirt
  }
  return out;
}

/**
 * BODY7: the upper rows of a skirt or coat follow the body all round, angle by angle: the top row lies on it (an ellipse round the widest point stood off the waist as a shelf with a flat edge), the
 * rows from the hip up stay at least `clear` outside it (the shirt came through the seat in patches).
 */
function seatRows(g: THREE.BufferGeometry, L: MhLod, seg: number, cz: number, rows: number, off: number, clear: number): THREE.BufferGeometry {
  const P = g.getAttribute('position'), B = L.position, I = L.index;
  const hang = new Array<number>(seg + 1).fill(0);
  for (let q = 0; q < rows; q++) {
    const n0 = P.count - (seg + 1) * (q + 1), y = P.getY(n0), cut: number[] = [];
    for (let t = 0; t < I.length; t += 3) {
      if (wsumAt(L, I[t], W_ARMS) > 0.3) continue;
      const h: number[] = [];
      for (let e = 0; e < 3; e++) { const a = I[t + e] * 3, b = I[t + (e + 1) % 3] * 3, da = B[a + 1] - y, db = B[b + 1] - y; if (da < 0 !== db < 0) { const k = da / (da - db); h.push(B[a] + (B[b] - B[a]) * k, B[a + 2] + (B[b + 2] - B[a + 2]) * k - cz); } }
      if (h.length === 4) cut.push(h[0], h[1], h[2], h[3]);
    }
    for (let j = 0; j <= seg; j++) {
      const a = (j / seg) * Math.PI * 2, ux = Math.sin(a), uz = Math.cos(a), x0 = P.getX(n0 + j), z0 = P.getZ(n0 + j) - cz; let r = 0;
      for (let c = 0; c < cut.length; c += 4) {
        const dx = cut[c + 2] - cut[c], dz = cut[c + 3] - cut[c + 1], den = ux * dz - uz * dx; if (Math.abs(den) < 1e-9) continue;
        const s = (cut[c + 1] * ux - cut[c] * uz) / -den, d = (cut[c] * dz - cut[c + 1] * dx) / den;
        if (s >= -0.001 && s <= 1.001 && d > r) r = d;
      }
      if (r <= 0.02) continue;
      // BODY8: every one of these rows lies on the body (an ellipse round its widest point made a corner at the waist of wide hips); from the hip down cloth hangs: no row is narrower than the one above it
      const rr = q === 0 ? r + off : q === 1 ? r + (off + clear) / 2 : Math.max(hang[j], r + clear);
      hang[j] = rr;
      if (q === 0) P.setXYZ(n0 + j, ux * rr, y, cz + uz * rr); else { const k = rr / Math.max(1e-6, Math.hypot(x0, z0)); P.setXYZ(n0 + j, x0 * k, y, cz + z0 * k); }
    }
  }
  g.computeVertexNormals();
  return g;
}

/** BODY6: a skirt or coat ring let out until it goes round the built body (arms left out) in a band about its height */
function roundBody(L: MhLod, r: R, margin: number, band = 0.05): R {
  let x = 0, z = 0;
  const cz = r.cz ?? 0;
  for (let i = 0, n = L.position.length / 3; i < n; i++) {
    if (Math.abs(L.position[i * 3 + 1] - r.y) > band || wsumAt(L, i, W_ARMS) > 0.3) continue;
    x = Math.max(x, Math.abs(L.position[i * 3])); z = Math.max(z, Math.abs(L.position[i * 3 + 2] - cz));
  }
  return { ...r, rx: Math.max(r.rx, x + margin), rz: Math.max(r.rz, z + margin) };
}

// ---------------------------------------------------------------- clothing shells, ambient occlusion

const smooth = (a: number, b: number, x: number): number => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** vertex colour = baked ambient occlusion (armpits, under the chin, crotch, eye sockets, soles), in this shape's own landmarks */
function bodyAo(s: MhShape, pos: Float32Array, trousers = false): Float32Array {
  const lm = s.landmarks, H = lm.crownY, g2 = (d: number, w: number): number => Math.exp(-(d / w) * (d / w));
  const sx = Math.abs(s.rig.shoulderL[0]), sy = s.rig.shoulderL[1];
  const eyeRing = s.headRings.reduce((b, r) => (Math.abs(r[0] - lm.eyeY) < Math.abs(b[0] - lm.eyeY) ? r : b));
  const frontZ = eyeRing[2] - eyeRing[3], k = H / 1.78;
  const out = new Float32Array(pos.length);
  for (let i = 0; i < pos.length; i += 3) {
    const x = pos[i], y = pos[i + 1], z = pos[i + 2], ax = Math.abs(x);
    let f = 1;
    f *= 1 - 0.38 * g2(y - (sy - 0.11 * k), 0.065 * k) * g2(ax - (sx - 0.02), 0.045);
    f *= 1 - 0.42 * g2(y - lm.chinY, 0.04) * smooth(frontZ + 0.1, frontZ + 0.02, z) * (ax < 0.09 ? 1 : 0.4);
    f *= 1 - (trousers ? 0.08 : 0.45) * (1 - Math.min(1, ax / 0.075)) * g2(y - H * 0.47, 0.06 * k);
    if (z < frontZ + 0.03) for (const e of [-1, 1]) f *= 1 - 0.16 * g2(Math.hypot(x - e * lm.eyeX, y - lm.eyeY), 0.016);
    f *= 1 - 0.2 * smooth(0.05, 0, y);
    f = Math.max(0.35, f);
    out[i] = f; out[i + 1] = Math.pow(f, 1.25); out[i + 2] = Math.pow(f, 1.5);   // warm, subsurface-ish shadows
  }
  return out;
}

// ---------------------------------------------------------------- body types and the dressed body (skin mode)

const sstep = (a: number, b: number, x: number): number => { const t = Math.min(1, Math.max(0, (x - a) / (b - a || 1e-6))); return t * t * (3 - 2 * t); };
const gauss = (d: number, w: number): number => Math.exp(-(d / w) * (d / w));
const wsumAt = (L: MhLod, i: number, set: readonly number[]): number => { let t = 0; for (let k = 0; k < 4; k++) if (set.includes(L.joints[i * 4 + k])) t += L.weights[i * 4 + k]; return t; };
const W_TORSO = [2], W_HIPS = [1], W_ARMS = [4, 5, 6, 7], W_LEGS = [8, 9, 10, 11];

/**
 * BASE (round 3): the run-time deformers that shape a body after the source's own build morphs, each switchable. Round 3 retires the shape-making ones
 * (the build comes from MakeHuman's muscle by weight grid); `VITE_BODY_OLD=1` restores the whole old stack for comparison sheets. Harnesses may flip
 * entries before building (scripts/dev/base-sheet.html `stack=`); geometry is cached, so flip before the first build.
 *   torso   width profile of the trunk (hips, waist, chest, shoulders factors)      wedge  the waist pulled in (bt.waist)
 *   shtop   trapezius slope and the rounded shoulder corner                          depth  chest depth, belly forward, back and seat
 *   hipx    hips widen the top of the thigh                                          arms   arm shift with the shoulders, thickness, slab, ARM_IN
 *   legs    legX (legs out with the hips) and legProfile (thickness along the leg)   flatten  flattenTorso (smooths pecs and blades under clothes)
 *   mass    pedMass girth fit                                                        r2     round-2 hooks (pedTorso, pedLimbs, pedAges)
 */
export const BODY_DEFORMERS = ['torso', 'wedge', 'shtop', 'depth', 'hipx', 'arms', 'legs', 'flatten', 'mass', 'r2'] as const;
export type BodyDeformer = typeof BODY_DEFORMERS[number];
const bodyOld = (): boolean => (import.meta.env?.VITE_BODY_OLD ?? '') === '1';
/** on by default only with VITE_BODY_OLD=1: the sheets of round 3 (docs/swarm/teams/sheets/base-*) showed every one of them making the body worse once the grid builds it */
export const bodyStack: Record<BodyDeformer, boolean> = Object.fromEntries(BODY_DEFORMERS.map((k) => [k, bodyOld()])) as Record<BodyDeformer, boolean>;
/** where the joints go for a body type: shoulders and arms follow the shoulder width, legs the hip width */
export function jointFor(name: string, p: number[], bt: BodyType, pivot?: number[]): number[] {
  if (/^(shoulder|elbow|wrist)/.test(name)) return leanPoint(bodyStack.arms ? [p[0] * bt.shoulders - Math.sign(p[0] || 1) * ARM_IN * (name.startsWith('elbow') ? 0.5 : name.startsWith('wrist') ? 1 : 0), p[1], p[2]] : p, bt, pivot);
  if (name === 'head') return leanPoint(p, bt, pivot);
  if (/^(hip[LR]|knee|ankle)/.test(name)) return [p[0] * legX(bt), p[1], p[2]];
  return p;
}
/** the arm hangs a little inward from the deltoid to the hand (m, at the wrist): the shoulder keeps its width, the waist and hips read narrower */
const ARM_IN = 0.014;
const legX = (bt: BodyType): number => (bodyStack.legs ? 1 + (bt.hips - 1) * 0.8 : 1);
/** forward lean of the upper body about the waist (rad): the stoop of an older person is part of the body, so it shows in any pose */
export const leanOf = (bt: BodyType): number => -bt.stoop * 0.85;
function leanPoint(p: number[], bt: BodyType, pivot?: number[]): number[] {
  const phi = leanOf(bt);
  if (!pivot || phi === 0) return p;
  const dy = p[1] - pivot[1], dz = p[2] - pivot[2], c = Math.cos(phi), sn = Math.sin(phi);
  return [p[0], pivot[1] + dy * c + dz * sn, pivot[2] + dz * c - dy * sn];
}
/** lean the vertices of upper-body bones (torso 2, head 3, arms 4 to 7) about the waist; hips and legs stay; the lean fades in over the waist */
function leanGeometry(pos: Float32Array, nrm: Float32Array | null, jx: ArrayLike<number>, wx: ArrayLike<number>, bt: BodyType, pivot: number[]): void {
  const phi = leanOf(bt);
  if (phi === 0) return;
  const py = pivot[1], pz = pivot[2], c = Math.cos(phi), sn = Math.sin(phi);
  for (let i = 0; i < pos.length / 3; i++) {
    let u = 0;
    for (let k = 0; k < 4; k++) { const j = jx[i * 4 + k]; if (j >= 2 && j <= 7) u += wx[i * 4 + k]; }
    u = Math.min(1, u) * sstep(py - 0.14, py + 0.1, pos[i * 3 + 1]);
    if (u <= 0) continue;
    const dy = pos[i * 3 + 1] - py, dz = pos[i * 3 + 2] - pz;
    pos[i * 3 + 1] = py + dy + (dy * c + dz * sn - dy) * u; pos[i * 3 + 2] = pz + dz + (dz * c - dy * sn - dz) * u;
    if (nrm) {
      const ny = nrm[i * 3 + 1], nz = nrm[i * 3 + 2], qy = ny * c + nz * sn, qz = nz * c - ny * sn;
      nrm[i * 3 + 1] = ny + (qy - ny) * u; nrm[i * 3 + 2] = nz + (qz - nz) * u;
      const l = Math.hypot(nrm[i * 3], nrm[i * 3 + 1], nrm[i * 3 + 2]) || 1; nrm[i * 3] /= l; nrm[i * 3 + 1] /= l; nrm[i * 3 + 2] /= l;
    }
  }
}

/** the muscle by weight grid keys the pipeline ships ('11', average muscle and weight, is the base mesh itself) */
export const GRID_KEYS = ['00', '01', '02', '10', '12', '20', '21', '22'] as const;
/** how far past the grid's corners (|weight| or |muscle| = 1) a build may go: the source shapes extrapolate cleanly to here (BASE sheets, round 3) */
export const GRID_REACH = { lo: -1.05, weightHi: 1.4, muscleHi: 1 };
/** the build a person is drawn with: grid coordinates, -1 = the source's min shape, 0 average, 1 max (SOMATO owns the numbers in pedBodyTypes.ts) */
/** the most the street draws, by age: proportions, not bodybuilders (the owner: his references are "a bit extreme in muscular detail"); at muscle +1 the
 * trapezius swallows the neck. Children and teenagers stay on their own band's grid (kid_* and teen_* shapes) and plain: no muscle shape past 0.3 / 0.5. */
export const STREET_CAP: Record<'adult' | 'old' | 'teen' | 'kid', { weight: number; muscle: number }> = { adult: { weight: 1.4, muscle: 0.8 }, old: { weight: 1.4, muscle: 0.6 }, teen: { weight: 1.1, muscle: 0.5 }, kid: { weight: 1, muscle: 0.3 } };
export const buildDebug = new Map<string, { weight: number; muscle: number }>();      // harnesses: a build by spec id (scripts/dev/base-sheet.html)
export function buildOf(spec: PedSpec): { weight: number; muscle: number } {
  const o = buildDebug.get(spec.id); if (o) return o;
  if (bodyOld()) { const bt = bodyTypeOf(spec); return { weight: bt.weight, muscle: bt.muscle }; }
  // SOMATO designs a person as a BMI and a muscle tendency (bodyBuildOf); pedGrid.ts places that on the source's measured grid
  const p = bodyBuildOf(spec), sx = spec.sex === 'f' ? 'f' : spec.sex === 'x' ? 'x' : 'm', g = gridPointOf(p.bmi, p.muscle, p.age, sx), cap = STREET_CAP[p.age];
  return { weight: Math.min(cap.weight, g.weight), muscle: Math.min(cap.muscle, g.muscle) };
}
/** bilinear weights of the grid keys for a build, as the source blends its macro targets: min / average / max = max(0, -t), 1 - |t|, max(0, t) */
export function gridCoeffs(b: { weight: number; muscle: number }): Array<[string, number]> {
  // past weight 1 only with average muscle or less: the strong-and-heavy corner (1, 1) is already the extreme, beyond it knees and thighs break into ledges
  const mu = Math.min(GRID_REACH.muscleHi, Math.max(GRID_REACH.lo, b.muscle)), wt = Math.min(1 + (GRID_REACH.weightHi - 1) * (1 - Math.max(0, mu)), Math.max(GRID_REACH.lo, b.weight));
  const f = (t: number): number[] => [Math.max(0, -t), 1 - Math.abs(t), Math.max(0, t)];
  const fm = f(mu), fw = f(wt), out: Array<[string, number]> = [];
  for (const k of GRID_KEYS) { const c = fm[+k[0]] * fw[+k[1]]; if (c !== 0) out.push([k, c]); }
  return out;
}
/** how far a rig joint moves for a person's build (m) */
export function gridJoint(s: MhShape, spec: PedSpec, name: string): number[] {
  // arms only: the build widens the shoulders and the arm must turn about the new shoulder; the legs and spine keep the shape's own joints, because the foot
  // planting reads the shape's ankle height and leg lengths (moving them per build made feet slide 6 to 20 cm in tests/unit/entities/gait3-slide.test.ts)
  const out = [0, 0, 0]; if (!/^(shoulder|elbow|wrist)/.test(name)) return out;
  if (!bodyOld()) out[0] = Math.sign(s.rig[name]?.[0] ?? 0) * armShift(spec);      // BODY4: the arm turns about the framed shoulder
  if (!s.gridRig) return out;
  for (const [k, c] of gridCoeffs(buildOf(spec))) { const d = s.gridRig[k]?.[name]; if (d) for (let j = 0; j < 3; j++) out[j] += c * d[j]; }
  return out;
}
/** grid deltas of a LOD: shipped for the hi LOD; a mid or far vertex takes those of the hi vertex at the same place (93 and 84 percent are the same source vertex), else the nearest hi vertex on the same main bone */
const gridCache = new WeakMap<MhLod, Record<string, Float32Array> | null>();
function gridFor(s: MhShape, L: MhLod): Record<string, Float32Array> | null {
  if (L.grid) return L.grid;
  let c = gridCache.get(L);
  if (c !== undefined) return c;
  const H = s.lods.hi;
  if (!H.grid) { gridCache.set(L, null); return null; }
  const cell = 0.04, grid = new Map<string, number[]>(), key = (x: number, y: number, z: number): string => `${Math.floor(x / cell)},${Math.floor(y / cell)},${Math.floor(z / cell)}`;
  for (let i = 0; i < H.position.length / 3; i++) { const k = key(H.position[i * 3], H.position[i * 3 + 1], H.position[i * 3 + 2]); const a = grid.get(k); if (a) a.push(i); else grid.set(k, [i]); }
  const n = L.position.length / 3, out: Record<string, Float32Array> = {};
  for (const k of Object.keys(H.grid)) out[k] = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const x = L.position[i * 3], y = L.position[i * 3 + 1], z = L.position[i * 3 + 2], bone = L.joints[i * 4];
    let best = -1, bd = Infinity;
    for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) for (let dz = -1; dz <= 1; dz++) for (const j of grid.get(`${Math.floor(x / cell) + dx},${Math.floor(y / cell) + dy},${Math.floor(z / cell) + dz}`) ?? []) {
      const d = (H.position[j * 3] - x) ** 2 + (H.position[j * 3 + 1] - y) ** 2 + (H.position[j * 3 + 2] - z) ** 2 + (H.joints[j * 4] === bone ? 0 : 1e-4);
      if (d < bd) { bd = d; best = j; }
    }
    if (best >= 0) for (const k of Object.keys(H.grid)) for (let q = 0; q < 3; q++) out[k][i * 3 + q] = H.grid[k][best * 3 + q];
  }
  c = out; gridCache.set(L, c);
  return c;
}
/** a person's build on a level: pos += sum of the grid deltas by their bilinear weights */
export function applyBuild(s: MhShape, spec: PedSpec, L: MhLod, pos: Float32Array): void {
  const G = gridFor(s, L); if (!G) return;
  for (const [k, c] of gridCoeffs(buildOf(spec))) { const d = G[k]; if (d) for (let i = 0; i < pos.length; i++) pos[i] += c * d[i]; }
}
/** normals of a deformed low-poly mesh: the smooth normals of the full MakeHuman surface, turned by however much the deformation turned the low-poly surface */
function shadeNormals(L: MhLod, pos: Float32Array): Float32Array {
  const now = weldedNormals(pos, L.index);
  if (!L.normal0) return now;
  const out = new Float32Array(now.length);
  for (let i = 0; i < now.length; i += 3) {
    const x = L.normal0[i] + now[i] - L.normal[i], y = L.normal0[i + 1] + now[i + 1] - L.normal[i + 1], z = L.normal0[i + 2] + now[i + 2] - L.normal[i + 2], l = Math.hypot(x, y, z) || 1;
    out[i] = x / l; out[i + 1] = y / l; out[i + 2] = z / l;
  }
  return out;
}
interface Weld { canon: Int32Array; members: Map<number, number[]>; adj: Map<number, number[]> }
const weldCache = new WeakMap<Uint32Array, Weld>();
/** vertices at the same place (the UV seams) welded, with their neighbours */
function weldOf(L: MhLod): Weld {
  let w = weldCache.get(L.index);
  if (w) return w;
  const n = L.position.length / 3, canon = new Int32Array(n), first = new Map<string, number>(), members = new Map<number, number[]>();
  for (let i = 0; i < n; i++) {
    const k = `${Math.round(L.position[i * 3] * 1e4)},${Math.round(L.position[i * 3 + 1] * 1e4)},${Math.round(L.position[i * 3 + 2] * 1e4)}`;
    const f = first.get(k) ?? i; first.set(k, f); canon[i] = f;
    const m = members.get(f); if (m) m.push(i); else members.set(f, [i]);
  }
  const sets = new Map<number, Set<number>>();
  for (let t = 0; t < L.index.length; t += 3) for (let k = 0; k < 3; k++) {
    const a = canon[L.index[t + k]], b = canon[L.index[t + (k + 1) % 3]], c = canon[L.index[t + (k + 2) % 3]];
    let s = sets.get(a); if (!s) { s = new Set(); sets.set(a, s); } s.add(b); s.add(c);
  }
  const adj = new Map<number, number[]>(); for (const [k, v] of sets) adj.set(k, [...v]);
  w = { canon, members, adj }; weldCache.set(L.index, w);
  return w;
}
/**
 * A clothed torso is one smooth cloth volume: the pecs, nipples, abs and shoulder blades of the base mesh must not read through a top or a
 * coat. Relax the front and the back of the trunk (z only, so the side silhouette and the belly / bust mass stay) with a Laplacian pass over
 * the welded mesh, then pull what still stands proud of the mean cross-section of its height band back to it.
 */
function flattenTorso(L: MhLod, pos: Float32Array, yLo: number, yHi: number, cz0: number, strength: number): void {
  const w = weldOf(L), sel: number[] = [];
  for (const [c] of w.members) if (pos[c * 3 + 1] > yLo && pos[c * 3 + 1] < yHi && wsumAt(L, c, W_TORSO) > 0.6 && Math.abs(pos[c * 3]) < 0.2) sel.push(c);
  const selSet = new Set(sel);
  for (let it = 0; it < 18; it++) {
    const next = sel.map((i) => { let z = 0, c = 0; for (const j of w.adj.get(i) ?? []) { if (!selSet.has(j) && Math.abs(pos[j * 3 + 2] - pos[i * 3 + 2]) > 0.05) continue; z += pos[j * 3 + 2]; c++; } return c ? pos[i * 3 + 2] * 0.35 + (z / c) * 0.65 : pos[i * 3 + 2]; });
    sel.forEach((i, k) => { const z = pos[i * 3 + 2], z2 = z + (next[k] - z) * strength; for (const m of w.members.get(i)!) pos[m * 3 + 2] = z2; });
  }
  // the mean surface of each height band (front and back separately), as an ellipse in x: z(x) = zMean * sqrt(1 - (x / xMax)^2)... measured, not assumed
  const bands = new Map<string, { sum: number; n: number }>();
  const bk = (i: number): string => `${Math.round(pos[i * 3 + 1] / 0.035)}${pos[i * 3 + 2] < cz0 ? 'f' : 'b'}`;
  for (const i of sel) { if (Math.abs(pos[i * 3]) > 0.12) continue; const k = bk(i), e = bands.get(k) ?? { sum: 0, n: 0 }; e.sum += pos[i * 3 + 2]; e.n++; bands.set(k, e); }
  for (const i of sel) {
    const e = bands.get(bk(i)); if (!e || e.n < 2) continue;
    const zm = e.sum / e.n, z = pos[i * 3 + 2], front = z < cz0, fade = Math.max(0, 1 - (Math.abs(pos[i * 3]) / 0.15) ** 2);
    const over = front ? zm - z : z - zm;          // how far it stands proud of the band mean
    if (over > 0.002) { const z2 = z + (front ? 1 : -1) * over * 0.85 * strength * fade; for (const m of w.members.get(i)!) pos[m * 3 + 2] = z2; }
  }
}

/** thickness of the clothes on the body (m): the volume of a puffer, the drop of a hoodie, the trouser leg; skin and hands get none */
const THICK_SKIN: Partial<Record<PedSpec['top']['kind'], number>> = { puffer: 0.03, hoodie: 0.017, jacket: 0.014, cardigan: 0.013, uniform: 0.011, tracksuit: 0.01, vest: 0.01, apron: 0.008, jersey: 0.005, tee: 0.005, blouse: 0.005, scrubs: 0.006, dress: 0.005 };
const THICK_BOT_SKIN: Partial<Record<PedSpec['bottom']['kind'], number>> = { jeans: 0.008, trousers: 0.009, cargo: 0.016, sweats: 0.014, shorts: 0.008, leggings: 0.002 };
export function topHemY(s: MhShape, spec: PedSpec): number {
  const k = spec.top.kind, hemY = s.landmarks.hemY;
  if (spec.top.long) return s.rig.kneeL[1] + 0.05;
  return hemY - (['puffer', 'hoodie', 'jacket', 'cardigan'].includes(k) ? 0.09 : k === 'tee' || k === 'blouse' || k === 'jersey' ? 0 : 0.04);
}

/**
 * One continuous body: first the body type (shoulders, chest, belly, hips, limb thickness) then the clothes as a smooth offset along the
 * normals, weighted by the skin weights so the neck, hands and bare legs stay bare and nothing can gap. Returns new positions and normals.
 */
/** FACES2: dressLod hands the face morph's displacement to its wrapper here (the LOD objects are built in several returns) */
let lastFaceDelta: Float32Array | undefined;
export function dressLod(s: MhShape, spec: PedSpec, L: MhLod, dress: boolean): MhLod {
  lastFaceDelta = undefined;
  const r = dressLodBody(s, spec, L, dress);
  return lastFaceDelta ? { ...r, faceDelta: lastFaceDelta } : r;
}
/** SPIKES: `dressLod` with pauses (it was one forge slice of 20 to 110 ms). Run to its end it is `dressLod`: the same statements in the same order. */
export function* dressLodSteps(s: MhShape, spec: PedSpec, L: MhLod, dress: boolean): Generator<void, MhLod, void> {
  lastFaceDelta = undefined;
  const r = yield* dressLodBodySteps(s, spec, L, dress);
  return lastFaceDelta ? { ...r, faceDelta: lastFaceDelta } : r;
}
function dressLodBody(s: MhShape, spec: PedSpec, L: MhLod, dress: boolean): MhLod {
  const it = dressLodBodySteps(s, spec, L, dress);
  for (;;) { const r = it.next(); if (r.done) return r.value; }
}
/** SPIKES: a pause of the dressing. `lastFaceDelta` belongs to the person being dressed: somebody dressed at once during the pause (the street, a coat's bare body) would
 * leave their own there, so it is put back. Everything else the body uses is its own or is only read. */
function* dressPause(): Generator<void, void, void> { const keep = lastFaceDelta; yield; lastFaceDelta = keep; }
function* dressLodBodySteps(s: MhShape, spec: PedSpec, L: MhLod, dress: boolean): Generator<void, MhLod, void> {
  const bt = bodyTypeOf(spec), lm = s.landmarks, R = s.rig;
  const shY = R.shoulderL[1], elY = R.elbowL[1], wrY = R.wristL[1], knY = R.kneeL[1], anY = lm.ankleY, hemY = lm.hemY;
  const n = L.position.length / 3, pos = new Float32Array(L.position);
  // MakeHuman's own weight and muscle shapes, at the strength of the body type (no inflating)
  applyBuild(s, spec, L, pos);
  if (!bodyOld()) applyFrame(spec, L, pos, { shY, hipY: R.hipL[1], hipX: Math.abs(R.hipL[0]), kneeY: knY, neckY: lm.chinY - 0.03, K: lm.crownY / 1.78 });      // BODY4: this person's shoulders, waist and hips
  const tor = s.torsoRings, cz0 = tor[Math.floor(tor.length / 2)][2], K = lm.crownY / 1.78;
  const armX = Math.abs(R.shoulderL[0]), hipX = Math.abs(R.hipL[0]), legK = legX(bt), wristX = Math.abs(R.wristL[0]), hipY = R.hipL[1];
  const yBelly = hipY + 0.09 * K, yWaist = hipY + 0.14 * K, yChest = shY - 0.13 * K, neckY = lm.chinY - 0.03;
  const waistK = bt.waist;
  const fWaist = 1 + 0.07 + Math.max(0, bt.belly) * 1.1 + Math.max(0, bt.hips - 1) * 0.3 + Math.min(0, bt.belly) * 2;
  const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
  // a leg's thickness along its length: thigh full, knee slimmer, calf a little fuller than the ankle, then the ankle (a heavy leg is a solid leg, not a sausage)
  const legProfile = (t: number): number => {
    const L2 = bt.legs, a = [1, 1 + (L2 - 1) * 0.5, 1 + (L2 - 1) * 0.25, L2, L2 * 0.97], at = [0, 0.28, 0.5, 0.75, 1];
    for (let i = 1; i < at.length; i++) if (t <= at[i]) return lerp(a[i - 1], a[i], sstep(at[i - 1], at[i], t));
    return a[a.length - 1];
  };
  for (let i = 0; i < n; i++) {
    let x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2];
    const wT = wsumAt(L, i, W_TORSO), wH = wsumAt(L, i, W_HIPS), wA = wsumAt(L, i, W_ARMS), wL = wsumAt(L, i, W_LEGS);
    const sx = Math.sign(x) || 1, torsoLike = Math.min(1, wT + wH * 0.9);
    // torso: one continuous width profile (hips, waist, chest, shoulders) so nothing pinches; weight sits at the belly, the chest and the back
    const sum = (bt.hips - 1) * gauss(y - (hipY + 0.02), 0.16) + (fWaist - 1) * gauss(y - yWaist, 0.13) + (bt.chest - 1) * 0.8 * gauss(y - yChest, 0.12)
      + (bt.shoulders - 1) * sstep(yChest - 0.02, shY, y) * (1 - sstep(shY + 0.02, neckY, y));
    if (bodyStack.torso) x *= 1 + sum * torsoLike;
    // the wedge: the waist comes in (men more than women); the shoulder line slopes from the neck down to the deltoid and the corner is rounded off
    // (the base mesh has a flat, wide trapezius that reads as a padded box once it is dressed)
    if (waistK < 1 && bodyStack.wedge) x *= 1 - (1 - waistK) * gauss(y - (yWaist + 0.03 * K), 0.11 * K) * torsoLike;
    const shTop = sstep(shY - 0.07 * K, shY + 0.03 * K, y) * (1 - sstep(neckY - 0.01, neckY + 0.06, y)) * Math.min(1, wT + wA);
    if (shTop > 0 && bodyStack.shtop) {
      const xo = armX * bt.shoulders, ax = Math.abs(x), reach = sstep(0.07, xo + 0.01, ax), corner = sstep(xo - 0.035, xo + 0.035, ax);
      // BODY (second shift): the trapezius slopes from the neck to the shoulder point (men more, women less) and the deltoid cap is round, not a squared corner
      const slope = spec.sex === 'f' ? 0.030 : 0.042, cap = spec.sex === 'f' ? 0.015 : 0.02;
      y -= (slope * reach + cap * corner) * K * shTop;
      x -= sx * 0.026 * corner * K * sstep(shY - 0.02, shY + 0.04, y + 0.03) * shTop;
    }
    const front = z < cz0;
    if (bodyStack.depth) {
    z = cz0 + (z - cz0) * (1 + (bt.chest - 1) * (front ? 0.9 : 0.5) * gauss(y - yChest, 0.13) * torsoLike);
    if (front) z -= (bt.belly + 0.012) * gauss(y - yBelly, 0.12) * Math.min(1, wT + wH) * Math.max(0, 1 - (Math.abs(x) / 0.25) ** 2);
    else z += Math.max(0, bt.hips - 1) * 0.1 * gauss(y - (hipY - 0.03), 0.1) * Math.min(1, wH + wL) + Math.max(0, bt.belly) * 0.25 * gauss(y - (yChest - 0.05), 0.12) * torsoLike;   // back and seat
    }
    // the hips and the top of the thigh follow the hips
    if (wL > 0.01 && bodyStack.hipx) x *= 1 + (bt.hips - 1) * 0.6 * gauss(y - (hipY - 0.04), 0.1) * wL;
    // arms: the whole arm shifts out with the shoulder; the upper arm carries the thickness, the forearm tapers
    if (wA > 0.01 && bodyStack.arms) {
      const fx = 1 + (bt.shoulders - 1) * wA;
      const t = sstep(shY, wrY, y), axX = sx * (armX + (wristX - armX) * (1 - t)) * bt.shoulders;
      x -= sx * ARM_IN * sstep(shY - 0.03, wrY, y) * wA;
      const dx = x * fx - axX, dz = z - cz0;
      const kUp = bt.arms / Math.max(0.8, bt.shoulders), k = 1 + (lerp(kUp, 1 + (kUp - 1) * 0.5, sstep(elY + 0.02, elY - 0.1, y)) - 1) * wA;
      x = axX + dx * k; z = cz0 + dz * k;
      // PEOPLE5: a sleeve is a straight-cut slab, not a sausage: the upper arm is a little flatter front to back (and wider by a fraction), the forearm breaks slightly forward at the elbow
      const za = lerp(R.shoulderL[2], R.wristL[2], t), slab = sstep(shY - 0.015, shY - 0.1 * K, y) * (1 - sstep(elY + 0.05, elY - 0.05, y)) * wA;
      z = za + (z - za) * (1 - 0.16 * slab); x = axX + (x - axX) * (1 + 0.05 * slab);
      z -= 0.014 * K * sstep(elY + 0.03, elY - 0.08, y) * wA;
    }
    // legs: out with the hips, thickness about the leg axis following the profile
    if (wL > 0.01 && bodyStack.legs) {
      const axX = sx * hipX * legK, kk = 1 + (legProfile(Math.min(1, Math.max(0, (y - anY) / (hipY - anY))) ) - 1) * wL, zc = R.kneeL[2];
      x = axX + (x * (1 + (legK - 1) * wL) - axX) * kk;
      z = zc + (z - zc) * kk;
    }
    pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z;
  }
  if (faceDebug.morph) { const pre = Float32Array.from(pos); morphHead(s, L, pos, faceTraits(spec)); for (let i = 0; i < pos.length; i++) pre[i] = pos[i] - pre[i]; lastFaceDelta = pre; }       // FACES2: a face of their own (pedHead.ts); the same parameters at every level
  if (bodyStack.flatten) flattenTorso(L, pos, hipY + 0.02, shY + 0.01, cz0, 1);
  if (bodyStack.mass) massApply(s, spec, L, pos);
  if (bodyStack.r2) { applyTorso(s, spec, L, pos); applyLimbs(s, spec, L, pos); applyAges(s, spec, L, pos); }   // body team round 2: anatomy passes (pedTorso.ts, pedLimbs.ts, pedAges.ts), in this order, on every level
  yield* dressPause();
  let normal = shadeNormals(L, pos);
  const covered = isCoveredLeg(spec.bottom.kind), detail: LegDetail = L === s.lods.hi ? 'hi' : L === s.lods.mid ? 'mid' : L === s.lods.far ? 'far' : L.index.length / 3 > 2200 ? 'hi' : L.index.length / 3 > 700 ? 'mid' : 'far';
  if (dress) {
    const top = spec.top, bot = spec.bottom;
    const ease = frameOf(spec).ease, tk = (THICK_SKIN[top.kind] ?? 0) * ease, tb = (THICK_BOT_SKIN[bot.kind] ?? 0) * (0.5 + 0.5 * ease) + (bot.kind === 'shorts' ? (bot.cut === 'long' ? 0.024 : bot.cut === 'pocket' ? 0.012 : 0) : 0), hemTop = topHemY(s, spec);
    const sleeveCut = top.sleeves === 'short' ? elY + (shY - elY) * 0.42 : top.sleeves === 'long' ? wrY + 0.06 : (top.kind === 'jersey' ? shY - 0.05 : 9);
    const baggy = ['puffer', 'hoodie', 'jacket', 'cardigan', 'tracksuit'].includes(top.kind);
    const shortsEnd = knY + shortsLen(bot.cut) + 0.01;
    const big = top.off === 'big' ? 0.024 : 0;   // WEAR2: a jacket a size too big stands off the body and arm
    const out = new Float32Array(pos);
    for (let i = 0; i < n; i++) {
      const y = pos[i * 3 + 1], x = pos[i * 3];
      const wT = wsumAt(L, i, W_TORSO), wH = wsumAt(L, i, W_HIPS), wA = wsumAt(L, i, W_ARMS), wL = wsumAt(L, i, W_LEGS);
      const cover = sstep(hemTop - 0.025, hemTop + 0.06, y), neck = sstep(shY + 0.09, shY + 0.02, y);
      let t = 0;
      if (top.kind !== 'vest' || true) t += (tk + big) * Math.min(1, wT + wH * 0.8) * cover * neck;
      if (top.sleeves !== 'none' || top.kind === 'jersey') t += (tk * 0.85 + big * 0.8) * wA * sstep(sleeveCut - 0.03, sleeveCut + 0.03, y) * sstep(wrY, wrY + 0.1, y);
      if (baggy || top.long) t += tk * 0.8 * gauss(y - (hemY + 0.02), 0.12) * Math.min(1, wT + wH) * cover;           // the hem hangs off the hips
      if (top.kind === 'puffer') t *= 0.97 + 0.03 * Math.sin(((shY + 0.1 - y) / 0.088) * Math.PI * 2);                  // baffles are painted; the geometry keeps only a trace of them (ridges read as muscle)
      const botW = bot.kind === 'shorts' ? sstep(shortsEnd - 0.03, shortsEnd + 0.03, y) : 1;
      t += tb * Math.min(1, wL + wH * (1 - cover)) * sstep(anY + 0.02, anY + 0.14, y) * botW * (bot.kind === 'skirt' || bot.kind === 'leggings' && false ? 0 : 1);
      if ((bot.kind === 'cargo' || bot.kind === 'sweats') && wL > 0.3) t += 0.008 * sstep(knY, knY - 0.2, y) * sstep(anY + 0.04, anY + 0.12, y);   // the leg breaks over the shoe
      void x;
      if (t > 0) { out[i * 3] += normal[i * 3] * t; out[i * 3 + 1] += normal[i * 3 + 1] * t * 0.3; out[i * 3 + 2] += normal[i * 3 + 2] * t; }
    }
    yield* dressPause();
    // the clothed arm is a straight cut: its radius never grows from the shoulder down to the cuff (pedCuts.straightenArms)
    if (top.sleeves === 'long' || top.sleeves === 'short') straightenArms(L, out, shY - 0.08 * K, (top.sleeves === 'long' ? wrY + (top.off ? -0.02 : 0.03) : sleeveCut + 0.01), sleeveEase(top.kind, baggy));
    if (top.sleeves === 'long' || top.sleeves === 'short') dropShoulder(L, out, shY, elY, K, DROP_MARGIN[top.kind] ?? 0.008);
    yield* dressPause();
    normal = shadeNormals(L, out);
    if (covered) yield* dressPause();
    const r = covered ? withTubes(s, spec, L, out, normal, bt, legK, detail) : { ...L, position: out, normal };
    womanWaist(spec, r, r.position, hipY, K);      // after the trousers, so the hips it is measured against are the ones seen
    return r;
  }
  if (covered) yield* dressPause();
  return covered ? withTubes(s, spec, L, pos, normal, bt, legK, detail) : { ...L, position: pos, normal };
}
/** BODY6: how far a sleeve may stand outside the line of the upper arm (metres): a tee lies on the arm, padded things keep their loft */
const DROP_MARGIN: Partial<Record<PedSpec['top']['kind'], number>> = { tee: 0.005, blouse: 0.005, dress: 0.005, jersey: 0.006, scrubs: 0.007, puffer: 0.024, hoodie: 0.012, jacket: 0.012, tracksuit: 0.01, cardigan: 0.01 };
/**
 * BODY6 (owner: tops bulged outside the arm like padded puff sleeves): the sleeve drops from the point of the shoulder and lies on the arm. The outline is measured where the upper arm
 * has stopped swelling (half way to the elbow); above that nothing stands further out than it, and over the top of the shoulder the limit rounds in toward the neck. Bone width stays.
 */
function dropShoulder(L: MhLod, pos: Float32Array, shY: number, elY: number, K: number, margin: number): void {
  const yRef = shY - (shY - elY) * 0.62, n = pos.length / 3;
  for (const side of [-1, 1] as const) {
    // the outer side of the arm at the reference height, cut through the triangles (the coarse levels have no vertex there)
    let ref = 0;
    for (let t = 0; t < L.index.length; t += 3) for (let k = 0; k < 3; k++) {
      const a = L.index[t + k], b = L.index[t + (k + 1) % 3], ya = pos[a * 3 + 1], yb = pos[b * 3 + 1];
      if ((ya - yRef) * (yb - yRef) > 0 || ya === yb) continue;
      ref = Math.max(ref, side * (pos[a * 3] + (pos[b * 3] - pos[a * 3]) * ((yRef - ya) / (yb - ya))));
    }
    if (!ref) continue;
    for (let i = 0; i < n; i++) {
      const y = pos[i * 3 + 1], x = side * pos[i * 3];
      if (y < yRef || y > shY + 0.09 * K) continue;
      const up = Math.max(0, (y - (shY - 0.035 * K)) / K);
      const lim = ref + margin - 9 * up * up;
      if (x > lim && x > ref - 0.08 * K) pos[i * 3] = side * (lim + (x - lim) * 0.15);
    }
  }
}
/** BODY5: how much of a woman's waist each top shows (1 = it follows her, 0 = it hangs straight) */
const WAIST_FIT: Partial<Record<PedSpec['top']['kind'], number>> = { tee: 0.85, blouse: 0.9, dress: 1, scrubs: 0.45, uniform: 0.65, jersey: 0.35, jacket: 0.65, cardigan: 0.55, tracksuit: 0.4, hoodie: 0.3, puffer: 0.1, vest: 0.7, apron: 0.7 };
/** waist breadth over hip breadth by build (docs/reference/anatomy-trunk.md 4: about 0.8 on an average woman, near 1 on the heaviest) */
const WAIST_OF_HIP: Record<string, number> = { avg: 0.78, slim: 0.79, petite: 0.79, pear: 0.73, swimmer: 0.8, wiry: 0.81, ecto: 0.82, 'tall-thin': 0.81, 'skinny-fat': 0.82, soft: 0.82, athletic: 0.8, broad: 0.83, stout: 0.88, heavy: 0.85, 'elder-heavy': 0.9, obese: 0.93, pregnant: 1.05, elder: 0.86, 'stoop-slim': 0.84 };
/**
 * BODY5 (24 Dec): women's tops hung as boxes. After the cloth is on, the sides are taken in at the waist toward the build's own waist-to-hip ratio
 * (the person's frame draw moves it: straighter and curvier figures), by as much as the garment is cut to follow the body. No vertices added.
 */
function womanWaist(spec: PedSpec, L: MhLod, pos: Float32Array, hipY: number, K: number): void {
  const age = spec.age ?? 'adult';
  if (spec.sex !== 'f' || age === 'kid' || age === 'teen' || spec.build === 'kid') return;
  const top = spec.top, fit = (WAIST_FIT[top.kind] ?? 0.5) * (top.fit === 'oversized' ? 0.25 : 1) * (top.long && top.kind !== 'dress' ? 0.6 : 1);
  const target = (WAIST_OF_HIP[bodyTypeId(spec)] ?? 0.82) + (frameOf(spec).waist - 0.91) * 0.8;
  const yW = hipY + 0.15 * K, n = pos.length / 3, trunk = (i: number): number => 1 - Math.min(1, (wsumAt(L, i, W_ARMS) + wsumAt(L, i, [3])) * 1.6);
  // half widths cut through the triangles: the coarse levels have no vertex at the waist
  const half = (y: number): number => {
    let m = 0;
    for (let t = 0; t < L.index.length; t += 3) for (let k = 0; k < 3; k++) {
      const a = L.index[t + k], b = L.index[t + (k + 1) % 3], ya = pos[a * 3 + 1], yb = pos[b * 3 + 1];
      if ((ya - y) * (yb - y) > 0 || ya === yb || trunk(a) < 0.6 || trunk(b) < 0.6) continue;
      m = Math.max(m, Math.abs(pos[a * 3] + (pos[b * 3] - pos[a * 3]) * ((y - ya) / (yb - ya))));
    }
    return m;
  };
  const waist = Math.min(half(yW - 0.025 * K), half(yW)), hip = Math.max(half(hipY - 0.03 * K), half(hipY + 0.03 * K));
  if (!waist || !hip) return;
  // never more than a sixth off the width; a waist already narrow enough is left alone
  const pull = fit * Math.min(0.18, Math.max(0, 1 - (target * hip) / waist));
  if (pull <= 0) return;
  // the middle of the waist, front to back. The far level may have no vertex in that band (the average of none was NaN, and half of that woman's trunk was not drawn): then a wider band
  let cz = 0;
  for (let band = 0.03; band < 0.5; band *= 2) {
    let a = Infinity, b = -Infinity;
    for (let i = 0; i < n; i++) if (Math.abs(pos[i * 3 + 1] - yW) < band * K && trunk(i) > 0.6) { a = Math.min(a, pos[i * 3 + 2]); b = Math.max(b, pos[i * 3 + 2]); }
    if (b >= a) { cz = (a + b) / 2; break; }
  }
  for (let i = 0; i < n; i++) {
    const y = pos[i * 3 + 1], w = gauss(y - yW, (y > yW ? 0.11 : 0.085) * K) * Math.max(0, trunk(i));
    if (w < 0.02) continue;
    pos[i * 3] *= 1 - pull * w;
    pos[i * 3 + 2] = cz + (pos[i * 3 + 2] - cz) * (1 - pull * 0.25 * w);
  }
}
/** FIT-TOPS: how far a sleeve is pulled toward a straight cut (1 = the old pipe). The built arm has a deltoid, a deeper-than-wide upper arm and a tapering forearm: a fitted sleeve (tee, shirt, blouse) keeps most of it, a fuller one (hoodie, jacket, puffer) hangs straighter. */
export function sleeveEase(kind: string, baggy: boolean): number { return kind === 'puffer' ? 0.7 : baggy ? 0.5 : 0.25; }
function withTubes(s: MhShape, spec: PedSpec, L: MhLod, pos: Float32Array, normal: Float32Array, bt: BodyType, legK: number, detail: LegDetail): MhLod {
  const r = legTubes(s, spec, L, pos, normal, bt, legK, detail, topHemY(s, spec), lastFaceDelta);
  if (lastFaceDelta) lastFaceDelta = r.lod.faceDelta;      // BODY8: the leg cut renumbers the vertices; the face morph's displacement goes with them
  return { ...r.lod, tube: r.tube };
}

/** extra geometry the silhouette needs in skin mode: a hood roll round the neck, the flare of a long coat */
/** x / z extents of the dressed body in a height band, from the vertices that pass `keep` */
function bodyRing(L: MhLod, y0: number, y1: number, keep: (i: number) => boolean): { cx: number; cz: number; rx: number; rz: number } | null {
  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
  for (let i = 0; i < L.position.length / 3; i++) {
    const y = L.position[i * 3 + 1];
    if (y < y0 || y > y1 || !keep(i)) continue;
    x0 = Math.min(x0, L.position[i * 3]); x1 = Math.max(x1, L.position[i * 3]); z0 = Math.min(z0, L.position[i * 3 + 2]); z1 = Math.max(z1, L.position[i * 3 + 2]);
  }
  return isFinite(x0) ? { cx: (x0 + x1) / 2, cz: (z0 + z1) / 2, rx: (x1 - x0) / 2, rz: (z1 - z0) / 2 } : null;
}
/** the cloth shapes the skin cannot hold: the standing hem of a jacket or hoodie, a kangaroo pocket, the break of a trouser leg over the shoe */
function stripGeometry(m: StripMesh): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(m.pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(m.nrm, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(m.uv, 2));
  g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(m.jnt, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(m.wgt, 4)); g.setIndex(m.idx);
  return g;
}
/**
 * FIT-TOPS: the collar ring of a top. The neckline is traced ON the dressed body (pedCuts.necklineLoop, the same function the painter uses for the painted edge) and a collar profile is swept along it
 * (a rib band, a thin roll, a standing shirt collar, a roll neck). It lies over the painted edge, so the paint's stair-steps are never seen. One merged mesh, the garment's own atlas: no new draw call.
 */
export function neckCollar(s: MhShape, spec: PedSpec, L: MhLod, hi: boolean): THREE.BufferGeometry | null {
  const top = spec.top, k = top.kind;
  if (k === 'apron' || spec.hat === 'hijab') return null;      // NAPE: a vest has a thin ring too: its bare painted edge was ragged behind the neck
  const R = peopleRig(s, spec), hs = (s.landmarks.crownY - s.landmarks.chinY) / 0.2285, shY = R.shoulderL[1];
  const style: CollarStyle = top.neck === 'roll' ? 'turtle' : top.neck === 'band' || top.neck === 'henley' ? 'rib'
    : k === 'jacket' || k === 'uniform' || k === 'blouse' || ['shirt', 'workshirt', 'polo', 'blazer', 'denim'].includes(top.style ?? '') ? 'shirt'
    : k === 'dress' || k === 'scrubs' || k === 'jersey' || k === 'vest' ? 'roll' : 'rib';
  const prm = { shY, hs, kind: k, style: top.style, neck: top.neck, open: !!top.open && !!top.under };
  const loop = necklineLoop(L, L.position, L.normal, (x, z) => necklineY(prm, x, z), hi ? 28 : 16, shY - 0.02, shY + 0.3);
  if (!loop) return null;
  const rows = collarRows(loop.pts, style, Math.max(0.85, Math.min(1.15, hs)), loop.c, L, L.position);
  const m = new StripMesh(), q = SK_RECTS.torso;
  addCollarStrip(m, hi ? rows : rows.filter((_, i) => i % 2 === 0 || i === rows.length - 1), L, (u) => [(q.x + 3 + u * (q.w - 6)) / ATLAS, 1 - (q.y + 3 + 0.5 * (q.h - 6)) / ATLAS]);
  return stripGeometry(m);
}
/** WAIST: what closes on the body at the waist (the hem band of a top, the top of a skirt or coat) moves with the skin under it. Weights of their own (the chest's, the hips') parted them from
 * the body as soon as the torso leaned or twisted, and the street showed through. `keep(p)`: the share of the piece's own weights that stays at a point. */
function seamSkin(L: MhLod, pos: ArrayLike<number>, si: ArrayLike<number>, sw: ArrayLike<number>, keep?: (p: [number, number, number]) => number): void {
  followSkin({ skin: L } as Parameters<typeof followSkin>[0], { pos, si, sw } as unknown as Parameters<typeof followSkin>[1], { end: BONE.hips, keep });
}
/** `seamSkin` for the upper 10 cm of a skirt or a coat's lower half: all the body's at its top ring, all its own from there down (the stride's swing) */
function seamTop(g: THREE.BufferGeometry, L: MhLod, yTop: number): THREE.BufferGeometry {
  seamSkin(L, g.getAttribute('position').array, g.getAttribute('skinIndex').array, g.getAttribute('skinWeight').array, (p) => 1 - Math.min(1, Math.max(0, (p[1] - yTop + 0.1) / 0.1)));
  return g;
}
/** SPIKES: the collar, the hem, each cuff and the trouser ends with a pause between them (together they were one forge slice of up to 55 ms); the same list in the same order. */
function* clothExtrasSteps(s: MhShape, spec: PedSpec, L: MhLod, hi: boolean): Generator<void, THREE.BufferGeometry[], void> {
  const out: THREE.BufferGeometry[] = [], seg = hi ? 18 : 10, k = spec.top.kind, hemTop = topHemY(s, spec), anY = s.landmarks.ankleY;
  const collar = neckCollar(s, spec, L, hi); if (collar) out.push(collar);
  yield;
  if (['jacket', 'hoodie', 'puffer', 'cardigan', 'tracksuit', 'uniform'].includes(k) && !spec.top.long && spec.bottom.kind !== 'skirt') {      // BODY8: a top worn with a skirt is tucked in (its hem ring came through the seat of the skirt in patches)
    const notArm = (i: number): boolean => wsumAt(L, i, W_ARMS) < 0.3;
    const r = bodyRing(L, hemTop - 0.06, hemTop + 0.1, notArm), r2 = bodyRing(L, hemTop + 0.1, hemTop + 0.16, notArm);
    if (r && r2) {
      // the hem of a top is a layer of its own: a wall standing 10 mm proud of the trousers (hard-shaded lip, flat underside), then a soft return into the body
      // PEOPLE8: three ways to end a top (pedCuts.HemStyle): a puffer ends in a soft rounded baffle, a hoodie, track jacket or bomber in a ribbed band, everything else in a thin rolled edge
      const style = k === 'puffer' ? 'baffle' : k === 'hoodie' || k === 'tracksuit' || spec.top.style === 'bomber' ? 'rib' : 'roll';
      const o = style === 'baffle' ? 0.012 : style === 'rib' ? 0.009 : 0.007;
      const m = new StripMesh(), uvT = (u: number, v: number): [number, number] => { const q = SK_RECTS.torso; return [(q.x + 3 + u * (q.w - 6)) / ATLAS, 1 - (q.y + 3 + (1 - v) * (q.h - 6)) / ATLAS]; };
      // PEOPLE5: the band is lofted along the measured outline of the body (pedCuts.hemRows), so it always stands outside the body: a clean ring, no chips, no diamonds
      const hb = hemRows(L, L.position, hemTop, o, hi ? 20 : 12, hi, style);
      if (hb) for (const rows of hb.rows) addPolarStrip(m, rows, { seg: hi ? 20 : 12, skin: { j: [2, 0, 0, 0], w: [1, 0, 0, 0] }, uv: (u) => uvT(u, 0.5) });
      seamSkin(L, m.pos, m.jnt, m.wgt);
      out.push(stripGeometry(m));
      if (k === 'hoodie') {
        const zf = r.cz - r.rz;      // the pocket: a soft pad on the front of the belly
        out.push(loft([
          { y: hemTop + 0.055, rx: r.rx * 0.6, rz: 0.008, cx: r.cx, cz: zf + 0.012 },
          { y: hemTop + 0.1, rx: r.rx * 0.66, rz: 0.022, cx: r.cx, cz: zf + 0.004 },
          { y: hemTop + 0.17, rx: r.rx * 0.5, rz: 0.012, cx: r.cx, cz: zf + 0.012 },
        ], hi ? 12 : 8, SK_RECTS.torso, 2, 'both'));
      }
    }
  }
  yield;
  // PEOPLE5: the crisp end of a sleeve, the same edge language as the trouser hem: a lip 5 to 6.5 mm proud of the arm with a flat underside facing the hand (pedCuts.cuffRows)
  if (spec.top.sleeves === 'long' || spec.top.sleeves === 'short') {
    const Rr = s.rig, long = spec.top.sleeves === 'long', yEnd = long ? Rr.wristL[1] + (spec.top.off && long ? -0.045 : 0.012) : Rr.elbowL[1] + (Rr.shoulderL[1] - Rr.elbowL[1]) * 0.42, sg = hi ? 10 : 6;
    // PEOPLE8: ribbed cuff on hoodies, track jackets, sweaters, bombers, puffers and cardigans; a flat band on shirts, blazers and jackets; a plain hem on a short sleeve
    const rib = ['hoodie', 'tracksuit', 'puffer', 'cardigan'].includes(spec.top.kind) || ['sweater', 'bomber', 'track', 'boiler'].includes(spec.top.style ?? ''), cs: CuffStyle = !long ? 'hem' : rib ? 'rib' : 'flat';
    for (const side of [-1, 1] as const) {
      const rows = cuffRows(L, L.position, side, yEnd, cs === 'hem' ? 0.016 : cs === 'rib' ? 0.04 : 0.032, cs === 'rib' ? 0.0035 : 0.0025, sg, cs);
      if (!rows) continue;
      const m = new StripMesh(), q = SK_RECTS.torso, bone = (yEnd > Rr.elbowL[1] ? 4 : 5) + (side < 0 ? 0 : 2);
      for (const rr of rows) addPolarStrip(m, rr, { seg: sg, skin: { j: [bone, 0, 0, 0], w: [1, 0, 0, 0] }, uv: (u) => [(q.x + 3 + u * (q.w - 6)) / ATLAS, 1 - (q.y + 3 + 0.5 * (q.h - 6)) / ATLAS] });
      out.push(stripGeometry(m));
      yield;
    }
  }
  if (['jeans', 'trousers', 'cargo', 'sweats'].includes(spec.bottom.kind) && !L.tube) {
    const R = peopleRig(s, spec);
    for (const side of ['L', 'R']) {
      const a = R['ankle' + side], bone = side === 'L' ? 9 : 11;
      const r = bodyRing(L, anY + 0.03, anY + 0.075, (i) => Math.abs(L.position[i * 3] - a[0]) < 0.07 && wsumAt(L, i, W_LEGS) > 0.5);
      if (!r) continue;
      const f = spec.bottom.kind === 'trousers' ? 0.012 : spec.bottom.kind === 'cargo' ? 0.018 : 0.008;
      out.push(loft([
        { y: anY + 0.012, rx: r.rx + f + 0.006, rz: r.rz + f + 0.008, cx: r.cx, cz: r.cz - 0.008 },
        { y: anY + 0.05, rx: r.rx + f * 0.7 + 0.004, rz: r.rz + f * 0.7 + 0.004, cx: r.cx, cz: r.cz - 0.004 },
        { y: anY + 0.13, rx: r.rx + 0.002, rz: r.rz + 0.002, cx: r.cx, cz: r.cz },
      ], hi ? 12 : 8, SK_RECTS.pelvis, bone));
    }
  }
  return out;
}
function skinExtras(s: MhShape, spec: PedSpec, hi: boolean, L: MhLod): THREE.BufferGeometry[] {
  const out: THREE.BufferGeometry[] = [], lm = s.landmarks, R = s.rig, seg = hi ? 20 : 9;
  const hr = s.headRings, bt = bodyTypeOf(spec);
  // (no hood roll round the neck any more: it read as a black collar block; the neckline and the hood opening are painted into the skin)
  if (spec.top.long && spec.top.kind !== 'dress') {
    // a coat's lower half: narrower flare than before (the hands hang outside it), starts inside the dressed waist, textured with the bottom rows of the torso tile
    const hip = s.hipRings, top0 = hip[hip.length - 1], tor = s.torsoRings, waist = tor[0], kneeY = R.kneeL[1] + 0.05, w = Math.max(1, bt.hips);
    const coatRect = SK_RECTS.torso;
    // the skirt of a coat goes round THIS person's hips and thighs (the built body), not the base shape's hip ring: a heavier build's thighs came through the front in a stride
    const keepDelta = lastFaceDelta, bare = dressLodBody(s, spec, s.lods.mid, false); lastFaceDelta = keepDelta;
    let hx = top0[1], hz = top0[3];
    for (let i = 0, n = bare.position.length / 3; i < n; i++) {
      const y = bare.position[i * 3 + 1];
      if (y < kneeY || y > top0[0] + 0.03 || wsumAt(bare, i, [1, 8, 9, 10, 11]) < 0.6) continue;
      hx = Math.max(hx, Math.abs(bare.position[i * 3])); hz = Math.max(hz, Math.abs(bare.position[i * 3 + 2] - top0[2]));
    }
    const top = [top0[0], Math.min(hx, top0[1] + 0.09), top0[2], Math.min(hz, top0[3] + 0.09)];
    out.push(seamTop(swingSkirt(seatRows(loft([
      { y: kneeY, rx: (top[1] + 0.062) * w, rz: top[3] + 0.05, cz: top[2] },
      { y: (kneeY + top[0]) / 2 + 0.05, rx: (top[1] + 0.04) * w, rz: top[3] + 0.034, cz: top[2] },
      { y: top[0] - 0.01, rx: (top[1] + 0.024) * w, rz: top[3] + 0.024, cz: top[2] },
      { y: (top[0] - 0.01 + waist[0] + 0.05) / 2, rx: waist[1] * 0.96, rz: waist[3] * 0.96, cz: waist[2] },
      { y: waist[0] + 0.05, rx: waist[1] * 0.985 * Math.max(1, frameOf(spec).waist), rz: waist[3] * 0.985, cz: waist[2] },
    ].map((r, i) => (i && i !== 3 ? roundBody(L, r, i === 4 ? 0.006 : 0.012) : r)), seg, coatRect, 1), L, seg, waist[2], 3, 0.006, 0.012), waist[0] + 0.05, kneeY), L, waist[0] + 0.05));
  }
  return out;
}

// ---------------------------------------------------------------- geometry per shape, variant and LOD

/**
 * The foot: the skin's own foot is cut off at the ankle and replaced by a chunky shoe (one lofted form per foot, painted from the shoe swatch): a flat sole on
 * the ground, a square-ish section (a superellipse, not an egg), a toe cap, a heel block that stands out behind the trouser hem. Length about 1.1 head heights,
 * wider than the ankle, pointing straight forward. Under trousers it stands on the axis of the cut leg tube (L.tube) and its heel is 2.6 cm behind the hem.
 */
function shoeParts(s: MhShape, spec: PedSpec, L: MhLod, hi: boolean): THREE.BufferGeometry[] {
  const out: THREE.BufferGeometry[] = [], R = peopleRig(s, spec), anY = s.landmarks.ankleY, rect = SK_RECTS.shoe, seg = hi ? 12 : 8;
  const bt = bodyTypeOf(spec), K = Math.min(1.15, Math.max(0.85, (s.landmarks.crownY / 1.78) * (0.9 + 0.1 * bt.legs)));
  const T = [0, 0.03, 0.1, 0.24, 0.42, 0.6, 0.78, 0.92, 1];
  const W = [0.017, 0.039, 0.052, 0.059, 0.057, 0.051, 0.045, 0.042, 0.04], H = [0.034, 0.06, 0.078, 0.088, 0.097, 0.115, 0.131, 0.138, 0.134];      // PEOPLE5: a taller, wider toe box; the vamp reaches 10 cm at the trouser hem
  const flat = spec.sex === 'f' && !spec.shoes.high && !/#f|#e/i.test(spec.shoes.color), len = 0.272 * Math.max(0.93, K);
  for (const side of ['L', 'R']) {
    const a = R['ankle' + side], bone = side === 'L' ? 12 : 13;      // ANIM2: the shoe follows the new ankle bones (12, 13), not the knee
    let cx: number, zHeel: number;
    if (L.tube) { cx = side === 'L' ? L.tube.xL : L.tube.xR; zHeel = L.tube.cz + L.tube.rz + 0.026; }
    else {
      // bare legs: the leg's own radius at the ankle, from the dressed skin
      let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
      for (let i = 0; i < L.position.length / 3; i++) {
        const y = L.position[i * 3 + 1], x = L.position[i * 3];
        if (y > anY + 0.03 && y < anY + 0.075 && Math.abs(x - a[0]) < 0.07) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, L.position[i * 3 + 2]); z1 = Math.max(z1, L.position[i * 3 + 2]); }
      }
      if (!isFinite(x0)) { const r0 = s.legRings.shin.find((q) => q) ?? [anY + 0.03, 0.04, 0, 0.04, a[0]]; x0 = a[0] - r0[1]; x1 = a[0] + r0[1]; z0 = r0[2] - r0[3]; z1 = r0[2] + r0[3]; }
      cx = (x0 + x1) / 2; zHeel = (z0 + z1) / 2 + (z1 - z0) / 2 + 0.02;
    }
    const zToe = zHeel - len;
    const pos: number[] = [], uv: number[] = [], idx: number[] = [], row = seg + 1;
    for (let i = 0; i < T.length; i++) {
      const z = zToe + T[i] * (zHeel - zToe), w = W[i] * K, h = (flat ? H[i] * 0.85 : H[i]) * K;
      for (let j = 0; j <= seg; j++) {
        const th = (j / seg) * Math.PI * 2, c = Math.cos(th), sn = Math.sin(th);
        const bottom = Math.abs(((th + Math.PI) % (Math.PI * 2)) - Math.PI) < 0.55;            // the sole: flat on the ground
        pos.push(cx + w * Math.sign(sn) * Math.pow(Math.abs(sn), 0.5), bottom ? 0 : Math.max(0, h * (1 - Math.sign(c) * Math.pow(Math.abs(c), 0.5)) / 2), z);
        const px = rect.x + 0.5 + (j / seg) * (rect.w - 1), py = rect.y + 0.5 + T[i] * (rect.h - 1);
        uv.push(px / 512, 1 - py / 512);
      }
    }
    for (let i = 0; i + 1 < T.length; i++) for (let j = 0; j < seg; j++) { const p = i * row + j, q = p + 1, r = p + row, t = r + 1; idx.push(p, r, q, q, r, t); }
    // heel block (closes the back) and the toe cap
    for (const [ri, up] of [[T.length - 1, true], [0, false]] as const) {
      const base = pos.length / 3; let sy = 0;
      for (let j = 0; j < seg; j++) sy += pos[(ri * row + j) * 3 + 1]; sy /= seg;
      pos.push(cx, sy, pos[(ri * row) * 3 + 2]); uv.push(uv[(ri * row) * 2], uv[(ri * row) * 2 + 1]);
      for (let j = 0; j < seg; j++) { const p = ri * row + j; if (up) idx.push(base, p + 1, p); else idx.push(base, p, p + 1); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
    g.computeVertexNormals();
    const n = pos.length / 3, si = new Uint16Array(n * 4), sw = new Float32Array(n * 4);
    for (let k = 0; k < n; k++) { si[k * 4] = bone; sw[k * 4] = 1; }
    g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4));
    out.push(g);
  }
  return out;
}

/**
 * ANIM2: the part of the leg near the ankle follows the ankle bones (12, 13), so a foot that rolls from heel to toe takes its shoe, the cuff and the
 * lowest part of the shin with it. Skin below the ankle (the far level still has its own feet) goes fully to the ankle; a trouser cuff or shin
 * 4 to 16 cm above it shares up to half its weight. Shoes are already on the ankle bones. At most four weights per vertex are kept.
 */
export function followAnkles(geo: THREE.BufferGeometry, R: Record<string, number[]>): void {
  const pos = geo.getAttribute('position'), ji = geo.getAttribute('skinIndex'), jw = geo.getAttribute('skinWeight');
  if (!pos || !ji || !jw) return;
  const anY = R.ankleL[1], hi = anY + 0.16, lo = anY + 0.035;
  const ids: number[] = [0, 0, 0, 0], ws: number[] = [0, 0, 0, 0];
  for (let v = 0; v < pos.count; v++) {
    const y = pos.getY(v);
    if (y > hi) continue;
    const t = Math.min(1, Math.max(0, (hi - y) / (hi - lo)));
    const f = y < anY ? 1 : 0.5 * t * t * (3 - 2 * t);
    let moveL = 0, moveR = 0;
    for (let k = 0; k < 4; k++) {
      ids[k] = ji.getComponent(v, k); ws[k] = jw.getComponent(v, k);
      if (ids[k] === 9) { moveL += ws[k] * f; ws[k] -= ws[k] * f; } else if (ids[k] === 11) { moveR += ws[k] * f; ws[k] -= ws[k] * f; }
    }
    if (moveL + moveR <= 0) continue;
    // fold the moved weight into an ankle slot (the existing one, else the weakest slot)
    const add = (bone: number, w: number): void => {
      if (w <= 0) return;
      let slot = ids.findIndex((j, k) => j === bone && ws[k] > 0);
      if (slot < 0) { slot = 0; for (let k = 1; k < 4; k++) if (ws[k] < ws[slot]) slot = k; ids[slot] = bone; ws[slot] = 0; }
      ws[slot] += w;
    };
    add(12, moveL); add(13, moveR);
    let sum = 0; for (let k = 0; k < 4; k++) sum += ws[k];
    for (let k = 0; k < 4; k++) { ji.setComponent(v, k, ids[k]); jw.setComponent(v, k, ws[k] / (sum || 1)); }
  }
  ji.needsUpdate = true; jw.needsUpdate = true;
}

const geoCache = new Map<string, { geo: THREE.BufferGeometry; triangles: number; hands?: HandShapes }>();
const dressCache = new Map<string, MhLod>();
/** the body of a variant at a LOD: body type and clothing thickness applied to the shape's skin (shared by the geometry and the texture bake) */
function dressedFor(s: MhShape, variant: number, detail: PedDetail): MhLod {
  const key = `${s.name}:${variant}:${detail}`;
  let dl = dressCache.get(key);
  if (!dl) { dl = dressLod(s, PED_SPECS[variant], s.lods[detail], true); dressCache.set(key, dl); }
  return dl;
}
/** SPIKES: `dressedFor` with pauses. One dressed level per look for good: when the street dressed the same person at once during a pause, theirs is the one (the eye patch and the hands hang on it). */
function* dressedForSteps(s: MhShape, variant: number, detail: PedDetail): Generator<void, MhLod, void> {
  const key = `${s.name}:${variant}:${detail}`;
  const dl = dressCache.get(key);
  if (dl) return dl;
  const mine = yield* dressLodSteps(s, PED_SPECS[variant], s.lods[detail], true);
  const made = dressCache.get(key);
  if (made) return made;
  dressCache.set(key, mine);
  return mine;
}
/** the skin without its own feet (the shoes replace them) */
/** PEOPLE5: under a skirt, a dress or a long coat the legs are cut away above this height (just above the hem), so no thigh can walk out of the front of the garment; undefined = no cut */
export function legCutY(s: MhShape, spec: PedSpec): number | undefined {
  if (spec.bottom.kind === 'skirt') return s.landmarks.crownY * skirtShape(spec.bottom, spec.top.kind === 'dress').hem + 0.035;
  if (spec.top.long && spec.top.kind !== 'dress') return s.rig.kneeL[1] + 0.05 + 0.035;
  return undefined;
}
/** BODY6: `legCut`..the waist is inside a closed skirt or coat: every trunk and leg triangle wholly in that band goes (the hips swing differently from the cloth and came through it in a walk) */
function noFoot(s: MhShape, L: MhLod, hide?: Set<number>, legCut?: number, feet = false): Uint32Array {
  const coverTop = s.torsoRings[0][0] + 0.012;      // WAIST: was 0.052, above the top of the coat itself: the gap between the two showed the street through
  const cut = s.landmarks.ankleY + 0.035, keep: number[] = [];
  for (let t = 0; t < L.index.length; t += 3) {
    if (hide?.has(t / 3)) continue;
    // wholly under the waist, its middle above the cut and no corner below the hem itself (a corner just under the cut used to leave a long thigh triangle that poked out)
    if (legCut !== undefined) {
      const y0 = L.position[L.index[t] * 3 + 1], y1 = L.position[L.index[t + 1] * 3 + 1], y2 = L.position[L.index[t + 2] * 3 + 1];
      if (Math.min(y0, y1, y2) > legCut + 0.05 && (y0 + y1 + y2) / 3 > legCut + 0.07 && Math.max(y0, y1, y2) < coverTop && [0, 1, 2].every((k) => wsumAt(L, L.index[t + k], W_ARMS) < 0.5)) continue;
    }
    let foot = !feet;
    for (let k = 0; k < 3; k++) { const v = L.index[t + k]; if (!(L.position[v * 3 + 1] < cut && (wsumAt(L, v, [9]) + wsumAt(L, v, [11])) > 0.5)) foot = false; }
    if (!foot) keep.push(L.index[t], L.index[t + 1], L.index[t + 2]);
  }
  return Uint32Array.from(keep);
}
/**
 * BODY8, far level: the neckline is one clean cut. The painted map is made from the close level; where a big triangle of the far neck reaches down into the back of the top (or one of the top up
 * into the neck) it carried the other's colour: a wedge of skin between the shoulder blades. Cut along the neckline; what is below it takes the cloth's swatch, what is above it the neck's skin.
 */
function farNeck(s: MhShape, spec: PedSpec, L: MhLod): MhLod {
  if (spec.hat === 'hijab') return L;
  const R = peopleRig(s, spec), lm = s.landmarks, top = spec.top, shY = R.shoulderL[1], n = L.position.length / 3, f = new Float32Array(n);
  const prm = { shY, hs: (lm.crownY - lm.chinY) / 0.2285, kind: top.kind, style: top.style, neck: top.neck, open: !!top.open && !!top.under };
  for (let i = 0; i < n; i++) f[i] = L.position[i * 3 + 1] - necklineY(prm, L.position[i * 3], L.position[i * 3 + 2]) - 0.006;
  const Y = (i: number): number => L.position[i * 3 + 1], Z = (i: number): number => L.position[i * 3 + 2];
  // the back and the sides: the front has its open collars and shirts
  const cand = (a: number, b: number, c: number): boolean => Math.min(Y(a), Y(b), Y(c)) < lm.chinY + 0.02 && Math.min(Y(a), Y(b), Y(c)) > shY - 0.2 && Math.max(Y(a), Y(b), Y(c)) < lm.chinY + 0.2 && (Z(a) + Z(b) + Z(c)) / 3 > -0.02;
  const tileOf = (a: number, b: number, c: number, q: { x: number; y: number; w: number; h: number }): boolean => { const u = (L.uv[a * 2] + L.uv[b * 2] + L.uv[c * 2]) / 3 * ATLAS, v = (1 - (L.uv[a * 2 + 1] + L.uv[b * 2 + 1] + L.uv[c * 2 + 1]) / 3) * ATLAS; return u >= q.x && u <= q.x + q.w && v >= q.y && v <= q.y + q.h; };
  // only the triangles that show the wrong colour are cut, the worst first, and no more than the far level's 400 triangles leave room for (a cut costs two)
  const bad: Array<[number, string]> = [], I = L.index, skirt = spec.bottom.kind === 'skirt' || (!!spec.top.long && spec.top.kind !== 'dress');
  for (let t = 0; t < I.length; t += 3) {
    const a = I[t], b = I[t + 1], c = I[t + 2]; if (!cand(a, b, c)) continue;
    const lo = Math.min(f[a], f[b], f[c]), hi = Math.max(f[a], f[b], f[c]), over = tileOf(a, b, c, SK_TILES.torso) ? hi : tileOf(a, b, c, SK_TILES.neck) || tileOf(a, b, c, SK_TILES.head) ? -lo : 0;
    if (over > 0.004) bad.push([over, `${a},${b},${c}`]);
  }
  const room = Math.max(0, Math.floor(((skirt ? 374 : 396) - I.length / 3) / 2)), pickT = new Set(bad.sort((p, q) => q[0] - p[0]).slice(0, room).map((p) => p[1]));
  const r = splitBy(L, f, (a, b, c) => pickT.has(`${a},${b},${c}`), L.faceDelta), A = r.L, idx = Array.from(A.index), pos = Array.from(A.position), nrm = Array.from(A.normal), uv = Array.from(A.uv), jnt = Array.from(A.joints), wgt = Array.from(A.weights);
  const inTile = (t: number, q: { x: number; y: number; w: number; h: number }): boolean => { let u = 0, v = 0; for (let k = 0; k < 3; k++) { u += A.uv[A.index[t + k] * 2] / 3; v += A.uv[A.index[t + k] * 2 + 1] / 3; } u *= ATLAS; v = (1 - v) * ATLAS; return u >= q.x && u <= q.x + q.w && v >= q.y && v <= q.y + q.h; };
  const cloth = [(SK_RECTS.torso.x + 32) / ATLAS, 1 - (SK_RECTS.torso.y + 32) / ATLAS], skin = [(SK_TILES.neck.x + 6) / ATLAS, 1 - (SK_TILES.neck.y + 26) / ATLAS];
  for (let t = 0; t < idx.length; t += 3) {
    const sd = r.side[t / 3], swap = sd < 0 && (inTile(t, SK_TILES.neck) || inTile(t, SK_TILES.head)) ? cloth : sd > 0 && inTile(t, SK_TILES.torso) ? skin : null;
    if (!swap) continue;
    for (let k = 0; k < 3; k++) { const v = idx[t + k]; idx[t + k] = pos.length / 3; for (let q = 0; q < 3; q++) { pos.push(pos[v * 3 + q]); nrm.push(nrm[v * 3 + q]); } uv.push(swap[0], swap[1]); for (let q = 0; q < 4; q++) { jnt.push(jnt[v * 4 + q]); wgt.push(wgt[v * 4 + q]); } }
  }
  return { ...L, position: Float32Array.from(pos), normal: Float32Array.from(nrm), uv: Float32Array.from(uv), joints: Uint16Array.from(jnt), weights: Float32Array.from(wgt), index: Uint32Array.from(idx), faceDelta: undefined };
}
/** BODY8, far level: a skirt or the lower half of a coat as a bell of 28 triangles (there was none: at a distance people in skirts walked in their underwear) */
function farSkirt(s: MhShape, spec: PedSpec, L: MhLod): THREE.BufferGeometry[] {
  const coatToo = !!spec.top.long && spec.top.kind !== 'dress', kinds = [...(spec.bottom.kind === 'skirt' ? [false] : []), ...(coatToo ? [true] : [])];
  return kinds.map((coat) => {
  const sk = skirtShape(spec.bottom, spec.top.kind === 'dress'), top = s.hipRings[s.hipRings.length - 1], waist = s.torsoRings[0], hem = coat ? s.rig.kneeL[1] + 0.05 : s.landmarks.crownY * sk.hem, o1 = coat ? 0.055 : sk.o1, w = Math.max(1, bodyTypeOf(spec).hips), yT = waist[0] + 0.05;
  return seamTop(swingSkirt(seatRows(loft([
    { y: hem, rx: (top[1] + o1) * w, rz: top[3] + o1 + 0.04, cz: top[2] }, { y: top[0] - 0.05, rx: (top[1] + 0.024) * w, rz: top[3] + 0.024, cz: top[2] }, { y: yT, rx: waist[1], rz: waist[3], cz: waist[2] },
  ], 7, coat ? SK_RECTS.torso : SK_RECTS.pelvis, 1), L, 7, waist[2], 2, 0.016 + (coat ? 0.006 : 0), 0.024 + (coat ? 0.006 : 0)), yT, hem), L, yT);
  });
}
/** BODY6: what is left of a leg above the cut (the upper corners of the triangles that cross it) is drawn in toward the leg's own axis: it is inside the cloth and never seen, and no thigh can reach out of the front of it */
function tuckLegs(s: MhShape, L: MhLod, legCut: number): void {
  const P = L.position, ax = Math.abs(s.rig.kneeL[0]), az = s.rig.kneeL[2], yWaist = s.torsoRings[0][0] + 0.05;
  for (let i = 0, n = P.length / 3; i < n; i++) {
    if (P[i * 3 + 1] <= legCut - 0.012 || wsumAt(L, i, W_ARMS) > 0.3) continue;
    if (wsumAt(L, i, W_LEGS) < 0.5) {      // BODY8: the trunk just inside the waistband too (its big triangles came through the cloth between two rows in specks and patches)
      const k = 1 - 0.14 * sstep(yWaist - 0.002, yWaist - 0.045, P[i * 3 + 1]), zc = s.torsoRings[0][2];
      P[i * 3] *= k; P[i * 3 + 2] = zc + (P[i * 3 + 2] - zc) * k; continue;
    }
    const c = Math.sign(P[i * 3]) * ax;
    P[i * 3] = c + (P[i * 3] - c) * 0.55; P[i * 3 + 2] = az + (P[i * 3 + 2] - az) * 0.55;
  }
}
/** hair, beard, hat, glasses and bags as separate pieces fitted to the dressed skin (pedPieces.ts); at the mid level only the big forms (no earbuds, chain, glasses). The hi level hijab is the drape of hijabShell. */
const MID_SKIP = new Set(['earbuds', 'chain', 'glasses', 'sunglasses']);
function* separatePiecesSteps(s: MhShape, spec: PedSpec, bt: BodyType, L0: MhLod, detail: PedDetail, veil: boolean): Generator<void, THREE.BufferGeometry[], void> {      // STOPS3: a pause after the ray index and after each piece
  const ctx = makeCtx(s, spec, bt, L0, peopleRig(s, spec), detail as 'hi' | 'mid');
  yield;
  const ps = (yield* personPiecesSteps(ctx)).pieces;
  return ps.filter((p) => !(veil && p.slot === 'hat') && !(detail !== 'hi' && p.slot === 'accessory' && MID_SKIP.has(p.id.split(':')[1] ?? p.id))).map((p) => p.geo);
}
/** BODY5: the decimated mid and far faces have a ledge of a few big triangles under each eye and at the mouth; the sun caught each as a hard pale band (worst on
 * dark skin). Their shading normals are turned most of the way to a smooth head shape. No vertex moves. */
function softFaceNormals(s: MhShape, p: Float32Array, n: Float32Array, amount: number, only?: (v: number) => boolean): void {
  const lm = s.landmarks, k = lm.crownY / 1.78;
  const eye = s.headRings.reduce((b, r) => (Math.abs(r[0] - lm.eyeY) < Math.abs(b[0] - lm.eyeY) ? r : b));
  for (let i = 0; i < p.length; i += 3) {
    const x = p[i] / k, y = (p[i + 1] - lm.eyeY) / k + 0.02, z = (p[i + 2] - eye[2]) / k;
    const r = Math.hypot(x / 0.09, y / 0.11);
    if (r >= 1.2 || z > 0 || p[i + 1] > lm.eyeY + 0.08 * k) continue;      // the face only: front of the head, brow to chin
    if (only && !only(i / 3)) continue;
    const w = amount * Math.min(1, (1.2 - r) / 0.35);
    let ex = x / 0.0075, ey = y / 0.016, ez = z / 0.009;
    const el = Math.hypot(ex, ey, ez) || 1; ex /= el; ey /= el; ez /= el;
    const nx = n[i] + (ex - n[i]) * w, ny = n[i + 1] + (ey - n[i + 1]) * w, nz = n[i + 2] + (ez - n[i + 2]) * w, l = Math.hypot(nx, ny, nz) || 1;
    n[i] = nx / l; n[i + 1] = ny / l; n[i + 2] = nz / l;
  }
}
/** FACES5: how far the close face's shading is turned to a smooth head (the eye patch: its outer rings only, the ball and lids keep their own) */
const HI_SOFT = 0.4;
type LevelGeo = { geo: THREE.BufferGeometry; triangles: number; hands?: HandShapes };
function geometryFor(s: MhShape, variant: number, detail: PedDetail): LevelGeo {
  const it = geometryForSteps(s, variant, detail);
  for (;;) { const r = it.next(); if (r.done) return r.value; }
}
/** STOPS2: `geometryFor` with a pause after each stage (the dressed mesh, hair and hats, body parts, cloth extras, the merge); run to its end it is `geometryFor`. */
function* geometryForSteps(s: MhShape, variant: number, detail: PedDetail): Generator<void, LevelGeo, void> {
  const key = `${s.name}:${variant}:${detail}`;
  let c = geoCache.get(key);
  if (c) return c;
  const spec = PED_SPECS[variant];
  const D0 = yield* dressedForSteps(s, variant, detail);
  const L0 = detail === 'far' ? farNeck(s, spec, D0) : D0, bt = bodyTypeOf(spec), pivot = s.rig.torso;
  yield;
  const L = { ...L0, position: new Float32Array(L0.position), normal: new Float32Array(L0.normal) };
  softFaceNormals(s, L0.position, L.normal, detail === 'hi' ? HI_SOFT : 0.7);      // FACES5: the close level too, more gently
  leanGeometry(L.position, L.normal, L.joints, L.weights, bt, pivot);
  const base = new THREE.BufferGeometry();
  base.setAttribute('position', new THREE.BufferAttribute(L.position, 3));
  base.setAttribute('normal', new THREE.BufferAttribute(L.normal, 3));
  base.setAttribute('uv', new THREE.BufferAttribute(L.uv, 2));
  base.setAttribute('skinIndex', new THREE.BufferAttribute(L.joints, 4));
  base.setAttribute('skinWeight', new THREE.BufferAttribute(L.weights, 4));
  const ao = bodyAo(s, L0.position, isCoveredLeg(spec.bottom.kind));
  const cut = legCutY(s, spec);
  if (cut !== undefined) tuckLegs(s, L, cut);
  const veil = detail === 'hi' && spec.hat === 'hijab' ? hijabShell(s, L0, ao, spec) : null;      // the hijab at the hi level is a drape made from the head and shoulders
  const eyes = detail === 'hi' ? eyePatchFor(s, spec, L0) : null;      // FACES4: real eyes on the hi level (pedEyes.ts)
  if (eyes) for (const v of eyes.sink) for (let k = 0; k < 3; k++) L.position[v * 3 + k] -= L0.normal[v * 3 + k] * 0.0045;      // BODY6
  const hide = eyes ? new Set<number>([...(veil?.hide ?? []), ...eyes.hide]) : veil?.hide;
  base.setIndex(new THREE.BufferAttribute(noFoot(s, L, hide, cut, detail === 'far'), 1));
  let parts: THREE.BufferGeometry[];
  if (detail === 'far') parts = farSkirt(s, spec, L0);
  else {      // STOPS2: the same four lists in the same order, with a pause between them
    yield;
    parts = [...(yield* separatePiecesSteps(s, spec, bt, L0, detail, !!veil))];
    yield;
    parts.push(...bodyParts(s, spec, detail === 'hi', L0), ...skinExtras(s, spec, detail === 'hi', L0));
    yield;
    parts.push(...(yield* clothExtrasSteps(s, spec, L0, detail === 'hi')));
    yield;
  }
  if (eyes) { const g = eyePatchGeometry(eyes, ao); if (detail === 'hi') softFaceNormals(s, eyes.position, g.getAttribute('normal').array as Float32Array, HI_SOFT, (v) => eyeOuter(v)); parts.push(g); }
  if (detail === 'hi' && veil) parts.push(...veil.shell);
  for (const g of parts) leanGeometry(g.getAttribute('position').array as Float32Array, (g.getAttribute('normal')?.array as Float32Array) ?? null, g.getAttribute('skinIndex').array, g.getAttribute('skinWeight').array, bt, pivot);
  base.setAttribute('color', new THREE.BufferAttribute(ao, 3));
  for (const g of parts) if (!g.getAttribute('color')) g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(g.getAttribute('position').count * 3).fill(1), 3));
  const geo = parts.length ? mergeGeometries([base, ...parts], false) : base;
  if (!geo) throw new Error('pedMesh: merge failed');
  yield;
  { const made = geoCache.get(key); if (made) { geo.dispose(); return made; } }      // made at once by the street while this one was paused
  followAnkles(geo, peopleRig(s, spec));
  geo.computeBoundingBox(); geo.computeBoundingSphere();
  c = { geo, triangles: geo.index!.count / 3 };
  if (detail !== 'far') {      // GRIP: fists and grips, built when first needed (BODY9: a mitten at the mid level, which is all a phone ever shows)
    const R = peopleRig(s, spec), map = detail === 'hi' ? mapHand : mapMitten;
    c.hands = new HandShapes(geo, L0, [map(L0, R.wristL, 5, -1), map(L0, R.wristR, 7, 1)], (p, n) => leanGeometry(p, n, L0.joints, L0.weights, bt, pivot));
  }
  geoCache.set(key, c);
  return c;
}

// ---------------------------------------------------------------- the painted material (clothes, face, shoes: one colour map per person)

const matCache = new WeakMap<object, Map<string, THREE.Material>>();
function skinMaterial(materials: IMaterialLibrary, s: MhShape, variant: number, phone: boolean): THREE.Material {
  const it = skinMaterialSteps(materials, s, variant, phone, Infinity);
  for (;;) { const r = it.next(); if (r.done) return r.value; }
}
/** STOPS2: `skinMaterial` with pauses (after the dressed mesh, then wherever the bake pauses); run to its end it is `skinMaterial`. `chunk`: texels shaded between two pauses. */
function* skinMaterialSteps(materials: IMaterialLibrary, s: MhShape, variant: number, phone: boolean, chunk?: number): Generator<void, THREE.Material, void> {
  let byV = matCache.get(materials);
  if (!byV) { byV = new Map(); matCache.set(materials, byV); }
  const key = `${variant}:${phone ? 'p' : 'n'}`;
  let m = byV.get(key);
  if (m) return m;
  const spec = PED_SPECS[variant];
  const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.88, metalness: 0, vertexColors: true, name: `ped:${spec.id}` });
  if (typeof document !== 'undefined') {
    try {
      const L = yield* dressedForSteps(s, variant, 'hi');
      yield;
      const eyes = eyePatchFor(s, spec, L), p0 = L.faceDelta ? L.position.map((v, i) => (i < L.faceDelta!.length ? v - L.faceDelta![i] : v)) : L.position; // the leg tubes are appended after the face delta: without the guard their bake positions were NaN and painted black wedges under every hem
      yield;      // STOPS3: the eye patch and the rasteriser were one slice (5.6 medians in the probe)
      const canvas = yield* bakeSkinSteps({ ...(eyes ? bakeWithEyes(L, p0, eyes) : { position: p0, normal: L.normal, uv: L.uv, index: L.index, joints: L.joints, weights: L.weights }), eyePatch: !!eyes, landmarks: s.landmarks, rig: peopleRig(s, spec), headRings: s.headRings as number[][], topHem: topHemY(s, spec), seatY: L.tube ? L.tube.ySeat - 0.02 : undefined, spec, shape: s.name }, phone || textureTier() === 'phone' ? 256 : 512, chunk);
      const made = byV.get(key);
      if (made) return made; // a bake in slices was overtaken by the street asking for the same person at once
      const tex = new THREE.CanvasTexture(canvas);
      tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4; tex.name = `ped:${spec.id}`;
      // phone: the baked canvas is only needed for the upload; free its backing store right after (no per-person canvas kept alive)
      if (phone || releasesCanvases()) tex.onUpdate = () => { canvas.width = 1; canvas.height = 1; tex.onUpdate = () => undefined; };
      mat.map = tex;
    } catch (e) { warnOnce(`pedbake:${spec.id}`, 'ped texture bake failed, flat colour', e); }
  }
  if (!mat.map) mat.color.set(spec.top.color);
  byV.set(key, mat);
  return mat;
}
/** FACES4: the eye patch as a part of the skinned geometry (same attributes as the body) */
function eyePatchGeometry(e: EyePatch, ao: Float32Array): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(Float32Array.from(e.position), 3));
  g.setAttribute('normal', new THREE.BufferAttribute(Float32Array.from(e.normal), 3));
  g.setAttribute('uv', new THREE.BufferAttribute(e.uv, 2));
  g.setAttribute('skinIndex', new THREE.BufferAttribute(Uint16Array.from(e.joints), 4));
  g.setAttribute('skinWeight', new THREE.BufferAttribute(e.weights, 4));
  g.setAttribute('color', new THREE.BufferAttribute(patchColor(e, ao), 3));
  g.setIndex(new THREE.BufferAttribute(Uint32Array.from(e.index), 1));
  return g;
}
/** the arrays of the bake: the skin plus the eye patch (its unmorphed skin points and the skin's normals, so the painter sees what it always saw) */
function bakeWithEyes(L: MhLod, p0: Float32Array, e: EyePatch): Pick<BakeInput, 'position' | 'normal' | 'uv' | 'index' | 'joints' | 'weights'> {
  const n = L.position.length / 3, cat = <T extends Float32Array | Uint16Array>(a: T, b: T): T => { const o = new (a.constructor as new (n: number) => T)(a.length + b.length); o.set(a, 0); o.set(b, a.length); return o; };
  const idx = new Uint32Array(L.index.length + e.index.length); idx.set(L.index, 0); for (let i = 0; i < e.index.length; i++) idx[L.index.length + i] = e.index[i] + n;
  return { position: cat(Float32Array.from(p0), e.position0), normal: cat(Float32Array.from(L.normal), e.normal0), uv: cat(Float32Array.from(L.uv), e.uv), index: idx, joints: cat(Uint16Array.from(L.joints), e.joints), weights: cat(Float32Array.from(L.weights), e.weights) };
}
export function peopleRig(s: MhShape, spec: PedSpec): Record<string, number[]> {
  const bt = bodyTypeOf(spec), R: Record<string, number[]> = {};
  for (const [k, v] of Object.entries(s.rig)) { const g = gridJoint(s, spec, k); R[k] = jointFor(k, Array.isArray(v) ? v.map((x, j) => x + g[j]) : v, bt); }
  return R;
}

// ---------------------------------------------------------------- the model

/** BODY6: how far the arms must be lifted (rad) for the hanging hands to clear this person's hips as built (wide hips held the hands inside them) */
function handClear(L: MhLod, wristY: number, shoulderY: number, skirtHip = 0): number {
  let hip = skirtHip, hand = Infinity;
  for (let i = 0, n = L.position.length / 3; i < n; i++) {
    const x = Math.abs(L.position[i * 3]), y = L.position[i * 3 + 1];
    if (y > wristY + 0.06 || y < wristY - 0.17) continue;
    const arm = wsumAt(L, i, W_ARMS);
    if (arm > 0.7) hand = Math.min(hand, x); else if (arm < 0.3 && y > wristY - 0.15) hip = Math.max(hip, x);
  }
  const cap = skirtHip > 0 ? 0.09 : 0.05, over = hip + 0.016 - hand, len = shoulderY - wristY + 0.05;
  return over > 0 && isFinite(over) ? Math.min(cap, Math.asin(Math.min(0.5, over / len))) : 0;
}

/** stature in head heights (chin to crown) by age: 7.2 for an adult, the GTA IV figure; a bigger head on a body type (short, petite, teen, kid) takes a share of it */
export const HEADS_OF_STATURE: Record<'adult' | 'old' | 'teen' | 'kid', number> = { adult: 7.5, old: 7.5, teen: 7.1, kid: 6.2 };
export function headsOf(spec: PedSpec, bt: BodyType): number {
  const age = spec.age ?? 'adult';
  const base = HEADS_OF_STATURE[age === 'old' ? 'old' : age === 'teen' ? 'teen' : age === 'kid' ? 'kid' : 'adult'];
  return age === 'kid' || age === 'teen' ? base : base / Math.sqrt(bt.head);      // a child's head share is the age's, not the type's
}
/** scale of the head bone that gives a person `headsOf` head heights of stature (the head grows about the neck joint, so the crown rises with it) */
export function headScaleFor(s: MhShape, spec: PedSpec, bt: BodyType): number {
  const lm = s.landmarks, head = lm.crownY - lm.chinY, c = lm.crownY - s.rig.head[1], T = headsOf(spec, bt);
  const k = (s.height - c) / (T * head - c);
  return Math.min(1.35, Math.max(0.95, k));
}

const hs0 = (target: number, shape: MhShape): number => target / shape.height;
export function buildMhPedModel(materials: IMaterialLibrary, rng: Rng, opts: PedOptions = {}): PedModel | null {
  if (!peopleReady()) return null;
  let variant: number;
  if (opts.variant === undefined) variant = pickWardrobeVariant(rng, pickPedVariant(rng), pedPhone());      // PEOPLE6: the street mix picks who, the wardrobe dresses them from the pedestrian's own stream
  else if (typeof opts.variant === 'string') variant = pedVariantIndex(opts.variant);
  else variant = ((Math.floor(opts.variant) % PED_SPECS.length) + PED_SPECS.length) % PED_SPECS.length;
  if (lookDefer && opts.variant === undefined) variant = lookDefer(materials, variant);      // STOPS2: a look that is not made yet is queued and somebody who exists stands in
  const spec = PED_SPECS[variant];
  const shape = shapes.get(shapeFor(spec)) ?? shapes.values().next().value as MhShape;
  const phone = pedPhone();
  const mat = skinMaterial(materials, shape, variant, phone);

  const group = new THREE.Group();
  group.name = 'human';
  group.userData.pedVariant = spec.id;
  group.userData.pedShape = shape.name;
  // arms hang a little out from a wide body or a flared coat: set on the arm pivots by the pedestrian animation (Pedestrian.reactionPose)
  group.userData.splay = ((): number => { const b = bodyTypeOf(spec); return Math.min(0.2, Math.max(0.02, (spec.top.long ? 0.12 : 0) + (spec.top.kind === 'puffer' ? 0.07 : 0) + Math.max(0, (Math.max(b.hips, b.chest, 1) - 1)) * 0.3 + (spec.bottom.kind === 'skirt' ? 0.05 : 0) + frameSplay(spec) + 0.03)); })();
  const bt = bodyTypeOf(spec), R: Record<string, number[]> = {};
  for (const [k, v] of Object.entries(shape.rig)) { const g = gridJoint(shape, spec, k); R[k] = jointFor(k, Array.isArray(v) ? v.map((x, j) => x + g[j]) : v, bt, shape.rig.torso); }
  group.userData.splay = Math.max(group.userData.splay as number, handClear(dressedFor(shape, variant, phone ? 'mid' : 'hi'), R.wristL[1], R.shoulderL[1],
    spec.bottom.kind === 'skirt' && !spec.top.long ? shape.hipRings[shape.hipRings.length - 1][1] * Math.max(0.95, bodyTypeOf(spec).hips) + 0.03 : 0));      // BODY7: under a skirt the hips are cut away, so the skirt's own width counts
  const rig = new THREE.Bone(); rig.name = 'rig'; group.add(rig);
  const bone = (name: string, parent: THREE.Object3D, world: number[], pw: number[]): THREE.Bone => { const b = new THREE.Bone(); b.name = name; b.position.set(world[0] - pw[0], world[1] - pw[1], world[2] - pw[2]); parent.add(b); return b; };
  const O = [0, 0, 0];
  const hips = bone('hips', rig, R.hips, O), torso = bone('torso', rig, R.torso, O), head = bone('head', rig, R.head, O);
  const arms: THREE.Object3D[] = [], elbows: THREE.Object3D[] = [], legs: THREE.Object3D[] = [], knees: THREE.Object3D[] = [];
  for (const side of ['L', 'R']) {
    const arm = bone(`arm${side}`, torso, R['shoulder' + side], R.torso);
    const elbow = bone('elbow', arm, R['elbow' + side], R['shoulder' + side]);
    const leg = bone(`leg${side}`, rig, R['hip' + side], O);
    const knee = bone('knee', leg, R['knee' + side], R['hip' + side]);
    arms.push(arm); elbows.push(elbow); legs.push(leg); knees.push(knee);
  }
  // ANIM2: ankle bones appended (indices 12 left, 13 right), children of the knees: the shoe rolls with the foot and the clips' ankle channels drive it
  const ankles = ['L', 'R'].map((side, i) => bone(`ankle${side}`, knees[i], R['ankle' + side], R['knee' + side]));
  const bones = [rig, hips, torso, head, arms[0], elbows[0], arms[1], elbows[1], legs[0], knees[0], legs[1], knees[1], ankles[0], ankles[1]] as THREE.Bone[];
  group.updateMatrixWorld(true);
  const skeleton = new THREE.Skeleton(bones);
  const lod = new PedLod(); lod.name = 'pedLod'; lod.exempt = opts.heightScale !== undefined;
  const levels: Array<[PedDetail, number]> = phone ? [['mid', 0], ['far', FAR_DIST]] : [['hi', 0], ['mid', MID_DIST], ['far', FAR_DIST]];
  let triangles = 0;
  for (const [detail, dist] of levels) {
    const g = geometryFor(shape, variant, detail);
    const m = new THREE.SkinnedMesh(g.geo, mat);
    m.name = dist === 0 ? 'body' : `body-${detail}`;
    m.frustumCulled = false;
    lod.addLevel(m, dist);
    if (dist === 0) {
      triangles = g.triangles;
      // GRIP: where a handle sits in each closed hand, in the forearm bone's space (the stoop of an elder moves the wrist with the bone)
      const k = g.hands?.hands[1]?.k ?? shape.height / 1.78, W = peopleRig(shape, spec);
      const hold = (side: 'L' | 'R', sx: number, bi: number): THREE.Vector3 => {
        const w = W['wrist' + side], p = new Float32Array([w[0] + HOLD[0] * k * sx, w[1] + HOLD[1] * k, w[2] + HOLD[2] * k]);
        leanGeometry(p, null, [bi, 0, 0, 0], [1, 0, 0, 0], bt, shape.rig.torso);
        const e = R['elbow' + side]; return new THREE.Vector3(p[0] - e[0], p[1] - e[1], p[2] - e[2]);
      };
      const hands = new Hands(m, g.hands ?? null, hold('L', -1, 5), hold('R', 1, 7), k);
      group.userData.hands = hands; elbows[1].userData.hands = hands;
    } else if (g.hands) (group.userData.hands as Hands | undefined)?.also.push({ mesh: m, shapes: g.hands });
  }
  group.add(lod);
  group.updateMatrixWorld(true);
  for (const lv of lod.levels) (lv.object as THREE.SkinnedMesh).bind(skeleton);
  if (opts.heightScale !== undefined) group.scale.setScalar(opts.heightScale);
  else {
    // a person of their own: the body type sets stature and build, a little personal variation on top (stature 1.5 to 1.95 m for adults)
    const age = spec.age ?? 'adult', grown = age === 'adult' || age === 'old';
    const tri = (): number => (rng.range(-1, 1) + rng.range(-1, 1)) * 0.5;
    const gz = (): number => (rng.range(-1, 1) + rng.range(-1, 1) + rng.range(-1, 1)) * 0.577;      // about a normal draw, sd 1 (BODY: stature and build spread like a population, survey sd 3.9 percent of stature)
    const skinMode = peopleMode() === 'skin';
    const bh = skinMode ? bt.h : BUILD_SCALE[spec.build][1], bw = skinMode ? 1 : BUILD_SCALE[spec.build][0];
    // the type sets the build and part of the stature (0.65 of its factor: a type is a tendency, not a mould), a normal draw does the rest
    let target = shape.height * ((skinMode ? 1 + (bh - 1) * 0.65 : bh) + gz() * (grown ? 0.032 : 0.04)) * (age === 'old' ? 0.985 : 1);
    // BODY (second shift): grown people are drawn like the survey's civilians, not from the shape's height: median 1.755 m men and 1.626 m women, sd 3.85 and 4.0 percent
    // (5th to 95th percentile 1.65 to 1.87 m and 1.53 to 1.74 m), the type pulls a third of its factor; over 1.90 m is under 2 in 100, nobody over 1.93 m
    if (grown && skinMode) { const med = spec.sex === 'f' ? 1.626 : spec.sex === 'x' ? 1.69 : 1.755; target = med * (1 + (bh - 1) * 0.35 + gz() * (spec.sex === 'f' ? 0.040 : 0.0385)) * (age === 'old' ? 0.985 : 1); }
    if (grown) target = Math.min(spec.sex === 'f' ? 1.82 : 1.93, Math.max(1.48, target));
    // BASE (round 3): stature is SOMATO's draw (survey P5 to P95 by age and sex, the type's tendency included); the gz() draws above still run so the rng stream is unchanged
    if (skinMode && !bodyOld()) target = bodyBuildOf(spec).statureM;
    // the head is sized by HEADS OF STATURE (adults 7.2, GTA IV proportion), not by a factor on the MakeHuman head (which is a small head: 7.9 heads);
    // the taller head lifts the crown, so the stature is brought back to the target
    const headK = headScaleFor(shape, spec, bt), crownRise = 1 + ((headK - 1) * (shape.landmarks.crownY - shape.rig.head[1])) / shape.height;
    const hs = target / shape.height / crownRise, wide = bw * (1 + gz() * 0.028 + (hs0(target, shape) - 1) * 0.3), deep = 1 + gz() * 0.03;      // taller people are a little broader; depth is its own draw
    group.scale.set(wide * (0.98 + 0.02 * hs), hs, wide * deep * (0.98 + 0.02 * hs));
    if (leanOf(bt) !== 0) torso.userData.stoopBaked = leanOf(bt);      // the lean is in the rest pose of the skin and the rig (not an extra pose)
    for (const k of [0, 1]) arms[k].scale.y = 1 + gz() * 0.015;
    head.scale.setScalar((skinMode ? headK : age === 'kid' ? 1.06 : 1) * rng.range(0.985, 1.015));
    torso.scale.set(1 + rng.range(-0.015, 0.015), 1, 1 + rng.range(-0.02, 0.02));
  }
  return { group, legs, arms, head, knees, elbows, torso, rig, hips, ankles, spec, variant, triangles };
}

// ---------------------------------------------------------------- STOPS2: a look made ahead, in slices (src/entities/models/pedForge.ts drives these)

/** SHOPLOOK: on while the player's own new look is being made: the forge waits, because two sliced bakes restart each other. */
export const forgeHold = { on: false };
/** Set by the forge during play: given the look the street picked, returns the look to build now (the same one when it is ready). */
let lookDefer: ((materials: IMaterialLibrary, variant: number) => number) | null = null;
export function setLookDefer(fn: ((materials: IMaterialLibrary, variant: number) => number) | null): void { lookDefer = fn; }
const lookLevels = (phone: boolean): PedDetail[] => (phone ? ['mid', 'far'] : ['hi', 'mid', 'far']);
export const lookShape = (variant: number): MhShape | undefined => (PED_SPECS[variant] ? shapes.get(shapeFor(PED_SPECS[variant])) ?? (shapes.values().next().value as MhShape | undefined) : undefined);
/** True when a person of this look can be built without painting or meshing anything: the map and every level are cached. */
export function lookReady(materials: IMaterialLibrary, variant: number): boolean {
  const shape = lookShape(variant), phone = pedPhone();
  if (!shape || !matCache.get(materials)?.has(`${variant}:${phone ? 'p' : 'n'}`)) return false;
  for (const d of lookLevels(phone)) if (!geoCache.has(`${shape.name}:${variant}:${d}`)) return false;
  return true;
}
/** STORES3: lets one look's map and meshes go (clothes the player tried on and left on the rail). Nobody may still be drawn with it. */
export function forgetLook(materials: IMaterialLibrary, variant: number): void {
  const byV = matCache.get(materials);
  for (const k of [`${variant}:p`, `${variant}:n`]) {
    const m = byV?.get(k) as THREE.MeshStandardMaterial | undefined;
    if (m) { m.map?.dispose(); m.dispose(); byV!.delete(k); }
  }
  for (const s of shapes.values()) for (const d of ['hi', 'mid', 'far'] as const) {
    const k = `${s.name}:${variant}:${d}`;
    geoCache.get(k)?.geo.dispose(); geoCache.delete(k); dressCache.delete(k);
  }
}
/** The painted map of a look that is made (null when it is not, or was painted flat). */
export function lookMap(materials: IMaterialLibrary, variant: number): THREE.Texture | null {
  const m = matCache.get(materials)?.get(`${variant}:${pedPhone() ? 'p' : 'n'}`) as THREE.MeshStandardMaterial | undefined;
  return m?.map ?? null;
}
/** The looks whose painted map exists for this tier (ascending). */
export function madeLooks(materials: IMaterialLibrary): number[] {
  const out: number[] = [], suffix = pedPhone() ? ':p' : ':n';
  for (const k of matCache.get(materials)?.keys() ?? []) if (k.endsWith(suffix)) out.push(Number(k.slice(0, -2)));
  return out.sort((a, b) => a - b);
}
/** The street's own pick of a person (who, then how dressed); registers the look with the wardrobe. Two draws of `rng` plus the mix's. */
export function pickStreetLook(rng: Rng): number { return pickWardrobeVariant(rng, pickPedVariant(rng), pedPhone()); }
/**
 * Everything the first person of a look costs, with pauses: the dressed mesh, the painted map (pausing every `chunk` texels), then
 * one detail level per step. Afterwards `lookReady` is true and `buildMhPedModel` of that look only assembles bones and meshes.
 */
export function* lookSteps(materials: IMaterialLibrary, variant: number, chunk?: number): Generator<void, void, void> {
  const shape = lookShape(variant), phone = pedPhone();
  if (!peopleReady() || !shape) return;
  yield* skinMaterialSteps(materials, shape, variant, phone, chunk);
  for (const d of lookLevels(phone)) { yield; yield* geometryForSteps(shape, variant, d); }
}

/** RP-NAMED: set by rocketNamed.ts behind `?rocket=1`: may hand back a realistic person in place of the one just built. null: nothing changes. */
export const personSwap: {
  fn: ((own: PedModel, opts: PedOptions, seed: string) => PedModel) | null;
  /** RP-FINAL: asked first, so that somebody with a realistic body is not built twice. null: build ours and ask `fn`. */
  early: ((opts: PedOptions, seed: string) => PedModel | null) | null;
} = { fn: null, early: null };
let swaps = 0;

/** Drop-in for pedBodyHi.buildPedModel: the MakeHuman people when loaded, else PEDHI's procedural ones. */
export function buildPerson(materials: IMaterialLibrary, rng: Rng, opts: PedOptions = {}): PedModel {
  const real = personSwap.early?.(opts, `p${swaps}`);
  if (real) { swaps++; return real; }
  const own = buildMhPedModel(materials, rng, opts) ?? buildProcedural(materials, rng, opts);
  return personSwap.fn ? personSwap.fn(own, opts, `p${swaps++}`) : own;
}
export type { PedDetail, HiTile };
