#!/usr/bin/env node
// OPENCAR: bakes "80s Generic midsize sedan - Low poly model" (Fairheaven LT '80) by Daniel Zhabotinsky, CC BY 4.0,
// https://sketchfab.com/3d-models/80s-generic-midsize-sedan-low-poly-model-e2678da920cc4be68dbc193727919ffb
// into public/opencar/fairheaven80.bin. GEOMETRY ONLY: no texture, no UV, no plate, no badge is read or written.
// Usage: node scripts/opencar-bake.mjs <source.glb> [out.bin]
// Output: u32 json length, json, padding to 4, then int16 positions (unit 0.5 mm), int8 normals, uint8 rgb, uint16/32 indices.
// Axes out: x across (left negative), y up from the ground, z along with the NOSE AT -z, metres at the source's own size.
import fs from 'node:fs';
import { MeshoptSimplifier } from 'meshoptimizer';
import * as THREE from 'three';

const src = process.argv[2];
const out = process.argv[3] ?? 'public/opencar/fairheaven80.bin';
if (!src) { console.error('usage: opencar-bake.mjs <source.glb> [out.bin]'); process.exit(2); }
const buf = fs.readFileSync(src);
const jl = buf.readUInt32LE(12);
const J = JSON.parse(buf.subarray(20, 20 + jl).toString('utf8'));
const BIN = buf.subarray(20 + jl + 8);
const CT = { 5120: Int8Array, 5121: Uint8Array, 5122: Int16Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array };
const NC = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };
function acc(i) {
  const a = J.accessors[i], bv = J.bufferViews[a.bufferView], T = CT[a.componentType], n = NC[a.type];
  const stride = bv.byteStride ?? T.BYTES_PER_ELEMENT * n, o = new T(a.count * n);
  const dv = new DataView(BIN.buffer, BIN.byteOffset + (bv.byteOffset ?? 0) + (a.byteOffset ?? 0));
  const rd = { 5126: 'getFloat32', 5123: 'getUint16', 5125: 'getUint32', 5121: 'getUint8', 5122: 'getInt16', 5120: 'getInt8' }[a.componentType];
  for (let k = 0; k < a.count; k++) for (let c = 0; c < n; c++) o[k * n + c] = dv[rd](k * stride + c * T.BYTES_PER_ELEMENT, true);
  return o;
}

// which source node goes where: [bucket, r, g, b]; anything not listed is dropped (engine bay, suspension, inner panels, plates, badges)
const CHROME = [0.74, 0.75, 0.77], BLACK = [0.045, 0.045, 0.05], CABIN = [0.2, 0.17, 0.15], DARK = [0.09, 0.085, 0.08], HOUSING = [0.5, 0.5, 0.52];
const RULES = [
  [/_Bodycolor_/, 'paint', null],
  [/_UCB_GLASS_CLEAN_/, 'glass', null],
  [/^(Headlights_Glass|Turn_signals_Glass)_/, 'lampHead', null],
  [/^(Stoplights_Glass|Turnsignal_rear_Glass|Reverselights_Glass)_/, 'lampTail', null],
  [/^Wheel_(FL|FR|RL|RR)_/, 'wheel', null],
  [/^(bumper_front|bumper_rear|Bodytrim|Sidemirror_left|Sidemirror_right)_UCB/, 'details', CHROME],
  [/^grill_UCB/, 'details', [0.2, 0.2, 0.21]],
  [/^(headlights|Taillights)_UCB/, 'details', HOUSING],
  [/^(Sweepers|exhaust|bottom)_UCB/, 'details', BLACK],
  [/^(Seats|interior|Doorcard_\w\w|Rearview_mirror)_GEN4DR/, 'details', CABIN],
  [/^(Dashboard|Steering_wheel|Steering_column)_GEN4DR/, 'details', DARK],
];
const soup = {}; // bucket -> { p: [], n: [], c: [] } unindexed triangles
const wheelsRaw = {};
const dropped = [];
function add(bucket, P, N, I, m, col) {
  const s = (soup[bucket] ??= { p: [], n: [], c: [] });
  const v = new THREE.Vector3(), nm = new THREE.Matrix3().getNormalMatrix(m), flip = m.determinant() < 0;
  const order = flip ? [0, 2, 1] : [0, 1, 2];
  for (let t = 0; t < I.length; t += 3) for (const k of order) {
    const i = I[t + k];
    v.set(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]).applyMatrix4(m); s.p.push(v.x, v.y, v.z);
    v.set(N[i * 3], N[i * 3 + 1], N[i * 3 + 2]).applyMatrix3(nm).normalize(); s.n.push(v.x, v.y, v.z);
    s.c.push(...(col ?? [1, 1, 1]));
  }
}
function walk(ni, parent) {
  const n = J.nodes[ni], m = new THREE.Matrix4();
  if (n.matrix) m.fromArray(n.matrix);
  else m.compose(new THREE.Vector3(...(n.translation ?? [0, 0, 0])), new THREE.Quaternion(...(n.rotation ?? [0, 0, 0, 1])), new THREE.Vector3(...(n.scale ?? [1, 1, 1])));
  m.premultiply(parent);
  if (n.mesh != null) {
    const name = n.name ?? '';
    const rule = RULES.find((r) => r[0].test(name));
    for (const pr of J.meshes[n.mesh].primitives) {
      const P = acc(pr.attributes.POSITION), N = acc(pr.attributes.NORMAL), I = pr.indices != null ? acc(pr.indices) : Uint32Array.from({ length: P.length / 3 }, (_, i) => i);
      if (!rule) { dropped.push(`${name} (${I.length / 3})`); continue; }
      const w = /^Wheel_(\w\w)_/.exec(name);
      add(w ? `wheel_${w[1]}` : rule[1], P, N, I, m, rule[2]);
    }
  }
  for (const c of n.children ?? []) walk(c, m);
}
for (const r of J.scenes[J.scene ?? 0].nodes) walk(r, new THREE.Matrix4());

const box = (p) => { const b = new THREE.Box3(); for (let i = 0; i < p.length; i += 3) b.expandByPoint(new THREE.Vector3(p[i], p[i + 1], p[i + 2])); return b; };
const all = box(Object.values(soup).flatMap((s) => s.p));
const size = all.getSize(new THREE.Vector3()), ctr = all.getCenter(new THREE.Vector3());
console.log('source box', size.toArray().map((v) => +v.toFixed(3)), 'centre', ctr.toArray().map((v) => +v.toFixed(3)));
// the long axis becomes z; the nose (headlamps) goes to -z; the ground to y = 0
const longX = size.x > size.z;
const headC = box(soup.lampHead.p).getCenter(new THREE.Vector3());
const fix = new THREE.Matrix4();
if (longX) fix.makeRotationY(Math.PI / 2); // x -> -z ... sign settled below
const tmp = headC.clone().applyMatrix4(fix);
if (tmp.z > ctr.clone().applyMatrix4(fix).z) fix.premultiply(new THREE.Matrix4().makeRotationY(Math.PI));
const c2 = ctr.clone().applyMatrix4(fix);
fix.premultiply(new THREE.Matrix4().makeTranslation(-c2.x, -all.min.y, -c2.z));
const nfix = new THREE.Matrix3().getNormalMatrix(fix);
for (const s of Object.values(soup)) {
  const v = new THREE.Vector3();
  for (let i = 0; i < s.p.length; i += 3) {
    v.set(s.p[i], s.p[i + 1], s.p[i + 2]).applyMatrix4(fix); s.p[i] = v.x; s.p[i + 1] = v.y; s.p[i + 2] = v.z;
    v.set(s.n[i], s.n[i + 1], s.n[i + 2]).applyMatrix3(nfix); s.n[i] = v.x; s.n[i + 1] = v.y; s.n[i + 2] = v.z;
  }
}
// wheels: positions from the four, the shape from the front left one, centred; tyre black, rim steel by radius
const wheels = [];
let wheelR = 0, wheelW = 0;
for (const k of ['FL', 'FR', 'RL', 'RR']) {
  const b = box(soup[`wheel_${k}`].p), c = b.getCenter(new THREE.Vector3()), sz = b.getSize(new THREE.Vector3());
  wheels.push({ x: +c.x.toFixed(4), y: +c.y.toFixed(4), z: +c.z.toFixed(4), front: c.z < 0 });
  wheelR = Math.max(wheelR, sz.y / 2); wheelW = Math.max(wheelW, sz.x);
}
{
  const w = soup.wheel_FL, c = box(w.p).getCenter(new THREE.Vector3());
  const left = c.x < 0;
  for (let i = 0; i < w.p.length; i += 3) {
    w.p[i] -= c.x; w.p[i + 1] -= c.y; w.p[i + 2] -= c.z;
    if (left) { w.p[i] = -w.p[i]; w.n[i] = -w.n[i]; } // stored as a RIGHT wheel (outboard = +x)
    const r = Math.hypot(w.p[i + 1], w.p[i + 2]);
    const col = r > wheelR * 0.66 ? [0.03, 0.03, 0.032] : r > wheelR * 0.5 ? [0.5, 0.51, 0.53] : r > wheelR * 0.22 ? [0.3, 0.3, 0.32] : [0.55, 0.56, 0.58];
    w.c[i] = col[0]; w.c[i + 1] = col[1]; w.c[i + 2] = col[2];
  }
  if (left) for (let i = 0; i < w.p.length; i += 9) for (const a of [w.p, w.n, w.c]) for (let k = 0; k < 3; k++) { const t = a[i + 3 + k]; a[i + 3 + k] = a[i + 6 + k]; a[i + 6 + k] = t; }
  soup.wheel = w;
  for (const k of ['FL', 'FR', 'RL', 'RR']) delete soup[`wheel_${k}`];
}

await MeshoptSimplifier.ready;
function weld(s) {
  const map = new Map(), p = [], n = [], c = [], idx = [];
  const q = (v, k) => Math.round(v * k);
  for (let i = 0; i < s.p.length; i += 3) {
    const key = `${q(s.p[i], 4000)},${q(s.p[i + 1], 4000)},${q(s.p[i + 2], 4000)},${q(s.n[i], 12)},${q(s.n[i + 1], 12)},${q(s.n[i + 2], 12)},${q(s.c[i], 50)}`;
    let j = map.get(key);
    if (j === undefined) { j = p.length / 3; map.set(key, j); p.push(s.p[i], s.p[i + 1], s.p[i + 2]); n.push(s.n[i], s.n[i + 1], s.n[i + 2]); c.push(s.c[i], s.c[i + 1], s.c[i + 2]); }
    idx.push(j);
  }
  return { p: new Float32Array(p), n: new Float32Array(n), c: new Float32Array(c), idx: new Uint32Array(idx) };
}
function simplify(g, ratio, err) {
  if (ratio >= 1) return g;
  const target = Math.max(3, Math.floor((g.idx.length / 3) * ratio) * 3);
  const [idx] = MeshoptSimplifier.simplify(g.idx, g.p, 3, target, err, []);
  // drop unused vertices
  const remap = new Int32Array(g.p.length / 3).fill(-1), p = [], n = [], c = [], o = new Uint32Array(idx.length);
  for (let i = 0; i < idx.length; i++) {
    let j = remap[idx[i]];
    if (j < 0) { j = p.length / 3; remap[idx[i]] = j; const a = idx[i] * 3; p.push(g.p[a], g.p[a + 1], g.p[a + 2]); n.push(g.n[a], g.n[a + 1], g.n[a + 2]); c.push(g.c[a], g.c[a + 1], g.c[a + 2]); }
    o[i] = j;
  }
  return { p: new Float32Array(p), n: new Float32Array(n), c: new Float32Array(c), idx: o };
}
// close about 12k, mid about 4k
const CLOSE = { paint: 1, glass: 1, lampHead: 1, lampTail: 1, details: 0.42, wheel: 1 };
const MID = { paint: 0.42, glass: 1, lampHead: 0.6, lampTail: 0.6, details: 0.1, wheel: 0.3 };
const chunks = [], header = { title: "Fairheaven LT '80 (80s Generic midsize sedan)", author: 'Daniel Zhabotinsky', licence: 'CC BY 4.0', modified: true, unit: 0.0005, parts: {}, wheels, wheelR: +wheelR.toFixed(4), wheelW: +wheelW.toFixed(4) };
let off = 0;
const push = (ta) => { const b = Buffer.from(ta.buffer, ta.byteOffset, ta.byteLength); const pad = (4 - (b.length % 4)) % 4; chunks.push(b, Buffer.alloc(pad)); const at = off; off += b.length + pad; return at; };
const tris = { close: 0, mid: 0 };
const allBox = new THREE.Box3();
for (const [lvName, table] of [['close', CLOSE], ['mid', MID]]) {
  for (const [name, ratio] of Object.entries(table)) {
    const g = simplify(weld(soup[name]), ratio, lvName === 'mid' ? 0.05 : 0.01);
    const nv = g.p.length / 3, P = new Int16Array(nv * 3), N = new Int8Array(nv * 3), C = new Uint8Array(nv * 3);
    for (let i = 0; i < nv * 3; i++) { P[i] = Math.round(g.p[i] / header.unit); N[i] = Math.round(g.n[i] * 127); C[i] = Math.round(g.c[i] * 255); }
    if (name !== 'wheel') allBox.union(box(g.p));
    const I = nv > 65535 ? g.idx : new Uint16Array(g.idx);
    const t = g.idx.length / 3;
    tris[lvName] += name === 'wheel' ? t * 4 : t;
    header.parts[`${name}${lvName === 'mid' ? '_mid' : ''}`] = { verts: nv, tris: t, pos: push(P), nrm: push(N), col: push(C), idx: push(I), wide: nv > 65535 };
  }
}
const sz = allBox.getSize(new THREE.Vector3());
header.dims = { L: +sz.z.toFixed(4), W: +sz.x.toFixed(4), H: +sz.y.toFixed(4) };
header.tris = tris;
let json = Buffer.from(JSON.stringify(header), 'utf8');
json = Buffer.concat([json, Buffer.alloc((4 - (json.length % 4)) % 4, 0x20)]);
const head = Buffer.alloc(4); head.writeUInt32LE(json.length, 0);
fs.writeFileSync(out, Buffer.concat([head, json, ...chunks]));
console.log('dims', header.dims, 'wheels', wheels, 'wheelR', header.wheelR, 'wheelW', header.wheelW);
console.log('triangles', tris, 'bytes', fs.statSync(out).size);
console.log('dropped:', dropped.join(', '));
for (const [k, v] of Object.entries(header.parts)) console.log(' ', k, v.verts, 'verts', v.tris, 'tris');
