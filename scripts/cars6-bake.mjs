#!/usr/bin/env node
// CARS6: bakes Daniel Zhabotinsky's low-poly cars (CC BY 4.0, docs/CREDITS.md) into public/cars6/<key>.bin for
// src/entities/models/carOpenSet.ts. GEOMETRY ONLY: no texture, texture coordinate, plate or badge is read or written.
// Wheels are not stored (the game draws its own), only where they are and how big.
// Usage: node scripts/cars6-bake.mjs <key> <source.glb> [<key> <source.glb> ...]
// Format as scripts/opencar-bake.mjs: u32 json length, json (space padded to 4), int16 positions (0.5 mm), int8 normals, uint8 rgb, indices.
// Axes out: x across, y up from the ground (tyres touch 0), z along with the NOSE AT -z, the car scaled to 4.6 m long.
import fs from 'node:fs';
import { MeshoptSimplifier } from 'meshoptimizer';
import * as THREE from 'three';

const CT = { 5120: Int8Array, 5121: Uint8Array, 5122: Int16Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array };
const NC = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };
const CHROME = [0.62, 0.63, 0.66], BLACK = [0.045, 0.045, 0.05], CABIN = [0.2, 0.17, 0.15], GREY = [0.17, 0.17, 0.18], HOUSING = [0.45, 0.45, 0.47], SIGN = [0.86, 0.83, 0.68];

/** modern bodies wear black plastic where the old ones wear chrome */
const MODERN = new Set(['ace11', 'kiri10', 'urban10', 'tiara83', 'shvan92', 'conquer89', 'doutrive78']);

const DROP = /numberplate|badge|licence|engine|suspension|hood_inner|hood inner|trunk_?door_inner|trunkdoor_inner|trunkdoor_doorcard|door_?inner|door_innerl|_inner_|fender_front_inner|transfer|gearknob|brakes|wipers/i;
const WHEEL = /^wheel/i;

function load(src) {
  const buf = fs.readFileSync(src);
  const jl = buf.readUInt32LE(12);
  const J = JSON.parse(buf.subarray(20, 20 + jl).toString('utf8'));
  const BIN = buf.subarray(20 + jl + 8);
  const acc = (i) => {
    const a = J.accessors[i], bv = J.bufferViews[a.bufferView], T = CT[a.componentType], n = NC[a.type];
    const stride = bv.byteStride ?? T.BYTES_PER_ELEMENT * n, o = new T(a.count * n);
    const dv = new DataView(BIN.buffer, BIN.byteOffset + (bv.byteOffset ?? 0) + (a.byteOffset ?? 0));
    const rd = { 5126: 'getFloat32', 5123: 'getUint16', 5125: 'getUint32', 5121: 'getUint8', 5122: 'getInt16', 5120: 'getInt8' }[a.componentType];
    for (let k = 0; k < a.count; k++) for (let c = 0; c < n; c++) o[k * n + c] = dv[rd](k * stride + c * T.BYTES_PER_ELEMENT, true);
    return o;
  };
  const meshes = [];
  const walk = (ni, parent) => {
    const nd = J.nodes[ni], m = new THREE.Matrix4();
    if (nd.matrix) m.fromArray(nd.matrix);
    else m.compose(new THREE.Vector3(...(nd.translation ?? [0, 0, 0])), new THREE.Quaternion(...(nd.rotation ?? [0, 0, 0, 1])), new THREE.Vector3(...(nd.scale ?? [1, 1, 1])));
    m.premultiply(parent);
    if (nd.mesh != null) {
      for (const pr of J.meshes[nd.mesh].primitives) {
        const P = acc(pr.attributes.POSITION), N = acc(pr.attributes.NORMAL), I = pr.indices != null ? acc(pr.indices) : Uint32Array.from({ length: P.length / 3 }, (_, i) => i);
        const nm = new THREE.Matrix3().getNormalMatrix(m), v = new THREE.Vector3(), flip = m.determinant() < 0;
        const p = [], n = [];
        for (let t = 0; t < I.length; t += 3) for (const k of flip ? [0, 2, 1] : [0, 1, 2]) {
          const i = I[t + k];
          v.set(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]).applyMatrix4(m); p.push(v.x, v.y, v.z);
          v.set(N[i * 3], N[i * 3 + 1], N[i * 3 + 2]).applyMatrix3(nm).normalize(); n.push(v.x, v.y, v.z);
        }
        meshes.push({ name: nd.name ?? '', mat: J.materials?.[pr.material]?.name ?? '', p, n });
      }
    }
    for (const c of nd.children ?? []) walk(c, m);
  };
  for (const r of J.scenes[J.scene ?? 0].nodes) walk(r, new THREE.Matrix4());
  return meshes;
}

const box = (p) => { const b = new THREE.Box3(), v = new THREE.Vector3(); for (let i = 0; i < p.length; i += 3) b.expandByPoint(v.set(p[i], p[i + 1], p[i + 2])); return b; };
const centre = (p) => box(p).getCenter(new THREE.Vector3());

function classify(mesh) {
  const { name, mat } = mesh;
  if (DROP.test(name) || /^(number|generic_badges)/i.test(mat)) return 'drop';
  if (WHEEL.test(name) && !/steering/i.test(name)) return 'wheel';
  if (/lightbar/i.test(name)) return /glass|light_glass|_lights/i.test(mat) ? 'bar' : 'details';
  if (/searchlight|anthena|antenna/i.test(name)) return 'details';
  if (/taxi_rooflight|taxi.*light/i.test(name)) return 'sign';
  if (/rim/i.test(mat) && /glass/i.test(mat)) return 'details';
  if (/interior|void|^material_?.?#?31|^material_31/i.test(mat)) return 'cabin';
  // lamp lenses: by material; front or rear is decided by where they are
  if (/(riverside88_lights|shvan95_headlights|light_glass|solar_headlights|dust_headlights|headlight_glass|chrome_lights|_lights$|^lights$)/i.test(mat) && !/bottom/i.test(mat)) return 'lamp';
  if (/head_?lights?.*glass|stop_?lights?.*glass|glass.*light/i.test(name)) return 'lamp';
  if (/glass/i.test(mat) || /glass|windshield|wiendshield|window/i.test(name) && !/trim|frame/i.test(name) && !/body|bottom/i.test(mat)) return 'glass';
  if (/bodycolou?r|(^|_)body$|solar_body|dust_body|modernhatch_body|w451_body|^body|_old_bodycolour/i.test(mat)) return 'paint';
  return 'details';
}

function detailColour(key, name) {
  if (/bumper/i.test(name)) return MODERN.has(key) ? GREY : CHROME;
  if (/mirror|trim/i.test(name)) return MODERN.has(key) ? BLACK : CHROME;
  if (/grill|rim/i.test(name)) return GREY;
  if (/headlight|taillight|stoplight|taillighs|lights/i.test(name)) return HOUSING;
  return BLACK;
}

await MeshoptSimplifier.ready;
function weld(s) {
  const map = new Map(), p = [], n = [], c = [], idx = [];
  const q = (v, k) => Math.round(v * k);
  for (let i = 0; i < s.p.length; i += 3) {
    const key = `${q(s.p[i], 2000)},${q(s.p[i + 1], 2000)},${q(s.p[i + 2], 2000)},${q(s.n[i], 10)},${q(s.n[i + 1], 10)},${q(s.n[i + 2], 10)},${q(s.c[i], 50)}`;
    let j = map.get(key);
    if (j === undefined) { j = p.length / 3; map.set(key, j); p.push(s.p[i], s.p[i + 1], s.p[i + 2]); n.push(s.n[i], s.n[i + 1], s.n[i + 2]); c.push(s.c[i], s.c[i + 1], s.c[i + 2]); }
    idx.push(j);
  }
  return { p: new Float32Array(p), n: new Float32Array(n), c: new Float32Array(c), idx: new Uint32Array(idx) };
}
function compact(g, idx) {
  const remap = new Int32Array(g.p.length / 3).fill(-1), p = [], n = [], c = [], o = new Uint32Array(idx.length);
  for (let i = 0; i < idx.length; i++) {
    let j = remap[idx[i]];
    if (j < 0) { j = p.length / 3; remap[idx[i]] = j; const a = idx[i] * 3; p.push(g.p[a], g.p[a + 1], g.p[a + 2]); n.push(g.n[a], g.n[a + 1], g.n[a + 2]); c.push(g.c[a], g.c[a + 1], g.c[a + 2]); }
    o[i] = j;
  }
  return { p: new Float32Array(p), n: new Float32Array(n), c: new Float32Array(c), idx: o };
}
/** down to about `target` triangles; `err` is how far (share of the part's size) the surface may move */
function simplify(g, target, err) {
  if (g.idx.length / 3 <= target) return g;
  let [idx] = MeshoptSimplifier.simplify(g.idx, g.p, 3, Math.max(3, Math.floor(target)) * 3, err, []);
  return compact(g, idx);
}
// shares of the budget per level (triangles of the body; the game's four wheels come on top)
const BUDGET = { close: { paint: 5600, glass: 500, lampHead: 180, lampTail: 180, details: 3800 }, mid: { paint: 2700, glass: 260, lampHead: 50, lampTail: 50, details: 900 } };

function bake(key, src) {
  const soup = {};
  const add = (bucket, m, col) => { const s = (soup[bucket] ??= { p: [], n: [], c: [] }); for (let i = 0; i < m.p.length; i++) { s.p.push(m.p[i]); s.n.push(m.n[i]); s.c.push(col[i % 3]); } };
  const meshes = load(src).map((m) => ({ ...m, kind: classify(m) }));
  const kept = meshes.filter((m) => m.kind !== 'drop');
  // ---- orientation: up is +y (glTF); the long flat axis becomes z, the nose (hood, windscreen, headlamps, steering wheel) goes to -z
  const bodyAll = kept.filter((m) => m.kind !== 'wheel').flatMap((m) => m.p);
  const size = box(bodyAll).getSize(new THREE.Vector3()), mid = centre(bodyAll);
  const turn = new THREE.Matrix4();
  if (size.x > size.z) turn.makeRotationY(Math.PI / 2);
  const front = kept.filter((m) => /^hood|steering|dashboard|headlights?_|^headlight|front_?bumper|bumper_?front|windshield|wiendshield|front_glass|grill/i.test(m.name) && !/inner|rear|back/i.test(m.name));
  const rear = kept.filter((m) => /rear_?bumper|bumper_?rear|^trunk|tail|stop_?light|rear_glass|windows_rear|rear_windows/i.test(m.name));
  if (!front.length && !rear.length) throw new Error(`${key}: cannot tell front from rear`);
  const zMid = mid.clone().applyMatrix4(turn).z;
  const vote = (list, sign) => list.reduce((a, m) => a + sign * (centre(m.p).applyMatrix4(turn).z - zMid), 0);
  if (vote(front, 1) + vote(rear, -1) > 0) turn.premultiply(new THREE.Matrix4().makeRotationY(Math.PI));
  const wheelMeshes = kept.filter((m) => m.kind === 'wheel');
  const turned = box(bodyAll.length ? bodyAll : [0, 0, 0]).applyMatrix4(turn);
  const floor = wheelMeshes.length ? Math.min(...wheelMeshes.map((m) => box(m.p).min.y)) : turned.min.y;
  const s = 4.6 / (turned.max.z - turned.min.z);
  const c = turned.getCenter(new THREE.Vector3());
  const fix = new THREE.Matrix4().makeScale(s, s, s).multiply(new THREE.Matrix4().makeTranslation(-c.x, -floor, -c.z)).multiply(turn);
  const nfix = new THREE.Matrix3().getNormalMatrix(fix), v = new THREE.Vector3();
  for (const m of kept) for (let i = 0; i < m.p.length; i += 3) {
    v.set(m.p[i], m.p[i + 1], m.p[i + 2]).applyMatrix4(fix); m.p[i] = v.x; m.p[i + 1] = v.y; m.p[i + 2] = v.z;
    v.set(m.n[i], m.n[i + 1], m.n[i + 2]).applyMatrix3(nfix).normalize(); m.n[i] = v.x; m.n[i + 1] = v.y; m.n[i + 2] = v.z;
  }
  // ---- wheels: by quarter (some models keep all four in one node)
  const q = [[], [], [], []];
  for (const m of wheelMeshes) for (let i = 0; i < m.p.length; i += 3) q[(m.p[i] > 0 ? 1 : 0) + (m.p[i + 2] > 0 ? 2 : 0)].push(m.p[i], m.p[i + 1], m.p[i + 2]);
  if (q.some((a) => a.length === 0)) throw new Error(`${key}: wheels not found (${q.map((a) => a.length / 3)})`);
  let wheelR = 0, wheelW = 0;
  const wheels = q.map((a, i) => {
    const b = box(a), cc = b.getCenter(new THREE.Vector3()), sz = b.getSize(new THREE.Vector3());
    wheelR += sz.y / 8; wheelW += sz.x / 4;
    return { x: +cc.x.toFixed(4), y: +cc.y.toFixed(4), z: +cc.z.toFixed(4), front: i < 2 };
  });
  // ---- buckets
  const bar = [], steer = [], doors = [], glassF = [];
  for (const m of kept) {
    if (m.kind === 'wheel') continue;
    if (/^steering_?wheel/i.test(m.name)) steer.push(...m.p);
    if (/^door_(fl|fr|left|right)(_|$)/i.test(m.name) && !/glass|inner|card/i.test(m.name)) doors.push(box(m.p));
    if (m.kind === 'paint' || m.kind === 'glass') add(m.kind, m, [1, 1, 1]);
    else if (m.kind === 'cabin') add('details', m, CABIN);
    else if (m.kind === 'sign') add('details', m, SIGN);
    else if (m.kind === 'bar') bar.push(...m.p);
    else if (m.kind === 'lamp') {
      // split by triangle: a single mesh may hold both ends (one-node lamp glass)
      for (let t = 0; t < m.p.length; t += 9) {
        const z = (m.p[t + 2] + m.p[t + 5] + m.p[t + 8]) / 3;
        add(z < 0 ? 'lampHead' : 'lampTail', { p: m.p.slice(t, t + 9), n: m.n.slice(t, t + 9) }, [1, 1, 1]);
      }
    } else add('details', m, detailColour(key, m.name));
  }
  if (!soup.paint) throw new Error(`${key}: no paint; materials ${[...new Set(kept.map((m) => m.mat))]}`);
  if (!soup.glass) throw new Error(`${key}: no glass`);
  // lamps a model only painted on its texture: our own boxes at the corners
  const skin = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(soup.paint.p, 3));
  const target = new THREE.Mesh(skin, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })), ray = new THREE.Raycaster();
  const hit = (x, y, sign) => { ray.set(new THREE.Vector3(x, y, sign * 9), new THREE.Vector3(0, 0, -sign)); return ray.intersectObject(target)[0]?.point; };
  const lampBox = (bucket, sign) => {
    const y = bucket === 'lampHead' ? 0.68 : 0.88;
    // as far out as the nose or tail still is at this height, then a little in
    let x = 1.2;
    while (x > 0.3) { const h = hit(x, y, sign); if (h && sign * h.z > 1.7) break; x -= 0.04; }
    x -= 0.23;
    for (const sx of [-1, 1]) {
      // the nose or tail skin under the four corners of the lens: a flat patch laid on it, 8 mm proud
      // a shallow box standing 4 cm proud of the skin, so the simplified surface cannot swallow it
      let z = 0, n = 0;
      for (const [dx, dy] of [[0, 0], [-0.11, -0.04], [0.11, -0.04], [-0.11, 0.04], [0.11, 0.04]]) { const h = hit(sx * x + dx, y + dy, sign); if (h) { z += h.z; n++; } }
      z = n ? z / n : 0;
      const g = new THREE.BoxGeometry(0.26, 0.11, 0.1).translate(sx * x, y, (z || sign * 2.25) - sign * 0.01);
      const f = g.toNonIndexed();
      add(bucket, { p: [...f.attributes.position.array], n: [...f.attributes.normal.array] }, [1, 1, 1]);
    }
  };
  const addedLamps = [];
  if (!soup.lampHead) { lampBox('lampHead', -1); addedLamps.push('head'); }
  if (!soup.lampTail) { lampBox('lampTail', 1); addedLamps.push('tail'); }
  if (!soup.details) throw new Error(`${key}: no details`);

  const chunks = [], header = { key, licence: 'CC BY 4.0', author: 'Daniel Zhabotinsky', modified: true, unit: 0.0005, parts: {}, wheels, wheelR: +wheelR.toFixed(4), wheelW: +wheelW.toFixed(4) };
  let off = 0;
  const push = (ta) => { const b = Buffer.from(ta.buffer, ta.byteOffset, ta.byteLength); const pad = (4 - (b.length % 4)) % 4; chunks.push(b, Buffer.alloc(pad)); const at = off; off += b.length + pad; return at; };
  const tris = { close: 0, mid: 0 }, all = new THREE.Box3();
  for (const lv of ['close', 'mid']) {
    for (const [name, target] of Object.entries(BUDGET[lv])) {
      let g = simplify(weld(soup[name]), target, lv === 'mid' ? 0.025 : 0.012);
      // a part that would not come down within the close error gets a looser one (cabins of many small pieces)
      if (g.idx.length / 3 > target * 1.3) g = simplify(g, target, lv === 'mid' ? 0.08 : 0.04);
      const nv = g.p.length / 3, P = new Int16Array(nv * 3), N = new Int8Array(nv * 3), C = new Uint8Array(nv * 3);
      for (let i = 0; i < nv * 3; i++) { P[i] = Math.round(g.p[i] / header.unit); N[i] = Math.round(g.n[i] * 127); C[i] = Math.round(g.c[i] * 255); }
      all.union(box(g.p));
      const I = nv > 65535 ? g.idx : new Uint16Array(g.idx);
      const t = g.idx.length / 3;
      tris[lv] += t;
      header.parts[`${name}${lv === 'mid' ? '_mid' : ''}`] = { verts: nv, tris: t, pos: push(P), nrm: push(N), col: push(C), idx: push(I), wide: nv > 65535 };
    }
  }
  const painted = box([...soup.paint.p, ...soup.glass.p]), sz = all.getSize(new THREE.Vector3());
  // H is the roof (paint and glass), not an aerial, sign or light bar
  header.dims = { L: +sz.z.toFixed(4), W: +sz.x.toFixed(4), H: +painted.max.y.toFixed(4) };
  header.tris = tris;
  if (steer.length) { const b = centre(steer); header.steer = { x: +b.x.toFixed(3), y: +b.y.toFixed(3), z: +b.z.toFixed(3) }; }
  if (doors.length) header.door = { zF: +Math.min(...doors.map((b) => b.min.z)).toFixed(3), zR: +Math.max(...doors.map((b) => b.max.z)).toFixed(3) };
  if (bar.length) { const b = box(bar); header.bar = { x: +(b.getSize(new THREE.Vector3()).x).toFixed(3), y: +b.getCenter(new THREE.Vector3()).y.toFixed(3), h: +(b.max.y - b.min.y).toFixed(3), z: +b.getCenter(new THREE.Vector3()).z.toFixed(3), d: +(b.max.z - b.min.z).toFixed(3) }; }
  let json = Buffer.from(JSON.stringify(header), 'utf8');
  json = Buffer.concat([json, Buffer.alloc((4 - (json.length % 4)) % 4, 0x20)]);
  const head = Buffer.alloc(4); head.writeUInt32LE(json.length, 0);
  fs.mkdirSync('public/cars6', { recursive: true });
  const out = `public/cars6/${key}.bin`;
  fs.writeFileSync(out, Buffer.concat([head, json, ...chunks]));
  console.log(key, 'dims', JSON.stringify(header.dims), 'R', header.wheelR, 'tris', JSON.stringify(tris), 'bytes', fs.statSync(out).size,
    header.door ? '' : 'no-door-nodes', header.bar ? 'bar' : '', addedLamps.length ? `lamps-added:${addedLamps}` : '',
    '\n   ', Object.entries(header.parts).filter(([k]) => !k.endsWith('_mid')).map(([k, p]) => `${k} ${p.tris}`).join(', '));
}

const args = process.argv.slice(2);
for (let i = 0; i < args.length; i += 2) {
  try { bake(args[i], args[i + 1]); } catch (e) { console.error(args[i], 'FAILED:', e.message); process.exitCode = 1; }
}
