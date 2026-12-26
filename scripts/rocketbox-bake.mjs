// ROCKET: bakes Microsoft Rocketbox avatars (MIT) into compact glb files our 13-bone clips can drive.
//   node scripts/rocketbox-bake.mjs <rocketbox/Assets/Avatars/Adults> <outDir> Name[:height] ...
// The FBX and TGA files are parsed as data only. Weights of the 80-odd Biped bones are merged into the nearest mapped ancestor, the A pose
// arms are turned down to our rest pose, the figure is scaled to the asked height with the soles at y = 0, and three levels are written.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
globalThis.self = globalThis.window = globalThis;
const THREE = await import('three');
const { FBXLoader } = await import('three/examples/jsm/loaders/FBXLoader.js');
const { TGALoader } = await import('three/examples/jsm/loaders/TGALoader.js');
const { MeshoptSimplifier } = await import('meshoptimizer');
const sharp = require('sharp');
await MeshoptSimplifier.ready;
THREE.TextureLoader.prototype.load = function () { return new THREE.Texture(); };
const [src, out, ...names] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const OURS = ['rig', 'hips', 'torso', 'head', 'armL', 'elbowL', 'armR', 'elbowR', 'legL', 'kneeL', 'legR', 'kneeR', 'ankleL', 'ankleR'];
const PARENT = [-1, 0, 0, 0, 2, 4, 2, 6, 0, 8, 0, 10, 9, 11];
const MAP = [[/Pelvis$/, 1], [/Spine\d*$/, 2], [/Neck$/, 2], [/Head$/, 3], [/L[ _]UpperArm$/, 4], [/L[ _]Forearm$/, 5], [/R[ _]UpperArm$/, 6], [/R[ _]Forearm$/, 7],
  [/L[ _]Thigh$/, 8], [/L[ _]Calf$/, 9], [/R[ _]Thigh$/, 10], [/R[ _]Calf$/, 11], [/L[ _]Foot$/, 12], [/R[ _]Foot$/, 13]];
const mapBone = (b) => { for (let o = b; o; o = o.parent) for (const [re, i] of MAP) if (re.test(o.name)) return i; return 1; };
const ARM_OUT = 0.07;   // rad: how far the rest arm hangs out from straight down (ours hang close)
const report = [];
for (const spec of names) {
  const [name, hs] = spec.split(':'), height = Number(hs ?? 1.72);
  const buf = readFileSync(`${src}/${name}/Export/${name}.fbx`);
  const root = new FBXLoader().parse(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.length), '');
  root.updateMatrixWorld(true);
  const meshes = []; root.traverse((o) => { if (o.isSkinnedMesh) meshes.push(o); });
  // gather primitives per material, in world space, weights merged onto our bones
  const prims = new Map(), jointPos = {};
  const v = new THREE.Vector3(), n = new THREE.Vector3();
  for (const m of meshes) {
    const g = m.geometry, P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, SI = g.attributes.skinIndex, SW = g.attributes.skinWeight;
    const nm = new THREE.Matrix3().getNormalMatrix(m.matrixWorld), map = m.skeleton.bones.map(mapBone);
    for (const b of m.skeleton.bones) for (const [re, i] of MAP) if (re.test(b.name) && !/Spine\d$|Neck/.test(b.name) && !jointPos[i]) jointPos[i] = new THREE.Vector3().setFromMatrixPosition(b.matrixWorld);
    for (const b of m.skeleton.bones) { if (/L[ _]Hand$/.test(b.name)) jointPos.handL = new THREE.Vector3().setFromMatrixPosition(b.matrixWorld); if (/R[ _]Hand$/.test(b.name)) jointPos.handR = new THREE.Vector3().setFromMatrixPosition(b.matrixWorld); }
    const mats = Array.isArray(m.material) ? m.material : [m.material];
    const groups = g.groups.length ? g.groups : [{ start: 0, count: (g.index ? g.index.count : P.count), materialIndex: 0 }];
    for (const gr of groups) {
      const mn = (mats[gr.materialIndex]?.name ?? 'body').toLowerCase(), key = /head/.test(mn) ? 'head' : /opac|hair|lash/.test(mn) ? 'opacity' : 'body';
      if (!prims.has(key)) prims.set(key, { pos: [], nor: [], uv: [], ji: [], jw: [], matName: mn });
      const p = prims.get(key);
      for (let k = gr.start; k < gr.start + gr.count; k++) {
        const i = g.index ? g.index.getX(k) : k;
        v.fromBufferAttribute(P, i).applyMatrix4(m.matrixWorld); n.fromBufferAttribute(N, i).applyMatrix3(nm).normalize();
        p.pos.push(v.x, v.y, v.z); p.nor.push(n.x, n.y, n.z); p.uv.push(U.getX(i), 1 - U.getY(i));
        const w = new Map(); for (let c = 0; c < 4; c++) { const ww = SW.getComponent(i, c); if (ww > 0) { const j = map[SI.getComponent(i, c)]; w.set(j, (w.get(j) ?? 0) + ww); } }
        const top = [...w.entries()].sort((a, b) => b[1] - a[1]).slice(0, 4), tot = top.reduce((s, e) => s + e[1], 0) || 1;
        for (let c = 0; c < 4; c++) { p.ji.push(top[c]?.[0] ?? 0); p.jw.push((top[c]?.[1] ?? 0) / tot); }
      }
    }
  }
  // world box, scale, soles to the ground, facing +z
  const box = new THREE.Box3(); for (const p of prims.values()) for (let i = 0; i < p.pos.length; i += 3) box.expandByPoint(v.set(p.pos[i], p.pos[i + 1], p.pos[i + 2]));
  const k = height / (box.max.y - box.min.y), cx = (jointPos[8].x + jointPos[10].x) / 2, cz = (jointPos[8].z + jointPos[10].z) / 2;
  const fix = (q) => q.set(-(q.x - cx) * k, (q.y - box.min.y) * k, -(q.z - cz) * k);   // half a turn: our people face -z
  for (const j of Object.values(jointPos)) fix(j);
  for (const p of prims.values()) for (let i = 0; i < p.pos.length; i += 3) { fix(v.set(p.pos[i], p.pos[i + 1], p.pos[i + 2])); p.pos[i] = v.x; p.pos[i + 1] = v.y; p.pos[i + 2] = v.z; p.nor[i] = -p.nor[i]; p.nor[i + 2] = -p.nor[i + 2]; }
  // our left is -x (the figure faces -z); Rocketbox's "L" bones must sit on that side, else swap names
  if (jointPos[4].x > 0) for (const [a, b] of [[4, 6], [5, 7], [8, 10], [9, 11], [12, 13]]) {
    [jointPos[a], jointPos[b]] = [jointPos[b], jointPos[a]]; if (a === 4) [jointPos.handL, jointPos.handR] = [jointPos.handR, jointPos.handL];
    for (const p of prims.values()) for (let i = 0; i < p.ji.length; i++) p.ji[i] = p.ji[i] === a ? b : p.ji[i] === b ? a : p.ji[i];
  }
  // A pose to arms down, in two turns: the upper arm about the shoulder (shoulder to elbow goes down), then the forearm about the
  // elbow (the A pose keeps the elbow bent), each by the vertex's weight on the bones below the pivot
  const turn = (pivot, q, ids) => {
    const id = new THREE.Quaternion(), qq = new THREE.Quaternion();
    for (const p of prims.values()) for (let i = 0; i < p.pos.length / 3; i++) {
      let w = 0; for (let c = 0; c < 4; c++) if (ids.includes(p.ji[i * 4 + c])) w += p.jw[i * 4 + c];
      if (w <= 0) continue;
      qq.copy(id).slerp(q, w);
      v.set(p.pos[i * 3], p.pos[i * 3 + 1], p.pos[i * 3 + 2]).sub(pivot).applyQuaternion(qq).add(pivot); p.pos[i * 3] = v.x; p.pos[i * 3 + 1] = v.y; p.pos[i * 3 + 2] = v.z;
      n.set(p.nor[i * 3], p.nor[i * 3 + 1], p.nor[i * 3 + 2]).applyQuaternion(qq); p.nor[i * 3] = n.x; p.nor[i * 3 + 1] = n.y; p.nor[i * 3 + 2] = n.z;
    }
  };
  for (const [arm, el, sx] of [[4, 5, -1], [6, 7, 1]]) {
    const s = jointPos[arm], hand = jointPos[sx < 0 ? 'handL' : 'handR'];
    const q1 = new THREE.Quaternion().setFromUnitVectors(jointPos[el].clone().sub(s).normalize(), new THREE.Vector3(Math.sin(ARM_OUT) * sx, -Math.cos(ARM_OUT), 0));
    const e0 = s.clone();
    turn(e0, q1, [arm, el]);
    jointPos[el].sub(s).applyQuaternion(q1).add(s); hand.sub(s).applyQuaternion(q1).add(s);
    const e = jointPos[el].clone();
    const q2 = new THREE.Quaternion().setFromUnitVectors(hand.clone().sub(e).normalize(), new THREE.Vector3(Math.sin(ARM_OUT * 0.5) * sx, -1, -0.10).normalize());
    turn(e, q2, [el]);
    hand.sub(e).applyQuaternion(q2).add(e);
  }
  // textures: 1024 JPEG colour for head and body
  const tga = async (file, size) => { const t = new TGALoader().parse(readFileSync(file).buffer); return sharp(Buffer.from(t.data.buffer), { raw: { width: t.width, height: t.height, channels: 4 } }).removeAlpha().resize(size, size).jpeg({ quality: 80 }).toBuffer(); };
  const code = require('node:fs').readdirSync(`${src}/${name}/Textures`).find((f) => /_body_color\.tga$/.test(f)).replace('_body_color.tga', '');
  const images = { body: await tga(`${src}/${name}/Textures/${code}_body_color.tga`, 1024), head: await tga(`${src}/${name}/Textures/${code}_head_color.tga`, 1024) };
  // weld, index, simplify, write
  const chunks = []; let off = 0; const views = [], accessors = [];
  const push = (data, target) => { const b = Buffer.from(data.buffer, data.byteOffset, data.byteLength); views.push({ buffer: 0, byteOffset: off, byteLength: b.length, ...(target ? { target } : {}) }); chunks.push(b); const pad = (4 - (b.length % 4)) % 4; if (pad) chunks.push(Buffer.alloc(pad)); off += b.length + pad; return views.length - 1; };
  const acc = (data, type, comp, extra = {}) => { const size = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 }[type]; accessors.push({ bufferView: push(data, type === 'MAT4' ? undefined : type === 'SCALAR' ? 34963 : 34962), componentType: comp, count: data.length / size, type, ...extra }); return accessors.length - 1; };
  const gimg = [], gtex = [], gmat = [], matOf = {};
  for (const key of ['body', 'head']) { gimg.push({ bufferView: push(new Uint8Array(images[key])), mimeType: 'image/jpeg' }); gtex.push({ source: gimg.length - 1 }); gmat.push({ name: key, pbrMetallicRoughness: { baseColorTexture: { index: gtex.length - 1 }, metallicFactor: 0, roughnessFactor: 0.85 } }); matOf[key] = gmat.length - 1; }
  const levels = [['close', 1e9], ['mid', 2500], ['far', 600]], gmeshes = [], tris = {};
  const welded = {};
  for (const [key, p] of prims) {
    if (key === 'opacity') continue;    // lashes and loose hair cards need an alpha material: left out of this proof
    const seen = new Map(), idx = [], w = { pos: [], nor: [], uv: [], ji: [], jw: [] };
    for (let i = 0; i < p.pos.length / 3; i++) {
      const h = [p.pos[i * 3], p.pos[i * 3 + 1], p.pos[i * 3 + 2], p.uv[i * 2], p.uv[i * 2 + 1], p.nor[i * 3], p.nor[i * 3 + 1], p.nor[i * 3 + 2]].map((x) => x.toFixed(4)).join(',');
      let j = seen.get(h);
      if (j === undefined) { j = seen.size; seen.set(h, j); w.pos.push(p.pos[i * 3], p.pos[i * 3 + 1], p.pos[i * 3 + 2]); w.nor.push(p.nor[i * 3], p.nor[i * 3 + 1], p.nor[i * 3 + 2]); w.uv.push(p.uv[i * 2], p.uv[i * 2 + 1]); for (let c = 0; c < 4; c++) { w.ji.push(p.ji[i * 4 + c]); w.jw.push(p.jw[i * 4 + c]); } }
      idx.push(j);
    }
    welded[key] = { ...w, idx: new Uint32Array(idx) };
  }
  const total = Object.values(welded).reduce((s, w) => s + w.idx.length / 3, 0);
  for (const [lv, budget] of levels) {
    const primitives = []; tris[lv] = 0;
    for (const [key, w] of Object.entries(welded)) {
      const pos = new Float32Array(w.pos); let idx = w.idx;
      if (budget < total) { const want = Math.max(36, Math.floor(idx.length * budget / total / 3) * 3); idx = MeshoptSimplifier.simplify(idx, pos, 3, want, 0.05)[0]; }
      // keep only used vertices
      const remap = new Map(), ni = new Uint16Array(idx.length), o = { pos: [], nor: [], uv: [], ji: [], jw: [] };
      idx.forEach((i, t) => { let j = remap.get(i); if (j === undefined) { j = remap.size; remap.set(i, j); o.pos.push(w.pos[i * 3], w.pos[i * 3 + 1], w.pos[i * 3 + 2]); o.nor.push(w.nor[i * 3], w.nor[i * 3 + 1], w.nor[i * 3 + 2]); o.uv.push(w.uv[i * 2], w.uv[i * 2 + 1]); for (let c = 0; c < 4; c++) { o.ji.push(w.ji[i * 4 + c]); o.jw.push(w.jw[i * 4 + c]); } } ni[t] = j; });
      const fp = new Float32Array(o.pos), mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9]; for (let i = 0; i < fp.length; i++) { mn[i % 3] = Math.min(mn[i % 3], fp[i]); mx[i % 3] = Math.max(mx[i % 3], fp[i]); }
      tris[lv] += ni.length / 3;
      primitives.push({ attributes: { POSITION: acc(fp, 'VEC3', 5126, { min: mn, max: mx }), NORMAL: acc(new Float32Array(o.nor), 'VEC3', 5126), TEXCOORD_0: acc(new Float32Array(o.uv), 'VEC2', 5126), JOINTS_0: acc(new Uint8Array(o.ji), 'VEC4', 5121), WEIGHTS_0: acc(new Float32Array(o.jw), 'VEC4', 5126) }, indices: acc(ni, 'SCALAR', 5123), material: matOf[key] });
    }
    gmeshes.push({ name: lv, primitives });
  }
  const W = OURS.map((_, i) => (i === 0 ? new THREE.Vector3() : jointPos[i]));
  const nodes = OURS.map((nm, i) => { const pw = PARENT[i] < 0 ? new THREE.Vector3() : W[PARENT[i]]; const ch = OURS.map((_, j) => j).filter((j) => PARENT[j] === i); return { name: nm, translation: [W[i].x - pw.x, W[i].y - pw.y, W[i].z - pw.z], ...(ch.length ? { children: ch } : {}) }; });
  const ibm = new Float32Array(16 * OURS.length); W.forEach((p, i) => { ibm.set([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, -p.x, -p.y, -p.z, 1], i * 16); });
  const skin = { joints: OURS.map((_, i) => i), skeleton: 0, inverseBindMatrices: acc(ibm, 'MAT4', 5126) };
  gmeshes.forEach((m, i) => nodes.push({ name: m.name, mesh: i, skin: 0 }));
  const json = { asset: { version: '2.0', generator: 'rocketbox-bake', copyright: 'Copyright (c) 2020 Microsoft. MIT License: see LICENSE.txt beside this file.' }, scene: 0, scenes: [{ nodes: [0, ...gmeshes.map((_, i) => OURS.length + i)] }], nodes, meshes: gmeshes, skins: [skin], materials: gmat, textures: gtex, images: gimg, accessors, bufferViews: views, buffers: [{ byteLength: off }], extras: { height, source: name } };
  let js = Buffer.from(JSON.stringify(json)); js = Buffer.concat([js, Buffer.alloc((4 - (js.length % 4)) % 4, 0x20)]);
  const bin = Buffer.concat(chunks), head = Buffer.alloc(12), h1 = Buffer.alloc(8), h2 = Buffer.alloc(8);
  head.writeUInt32LE(0x46546c67, 0); head.writeUInt32LE(2, 4); head.writeUInt32LE(12 + 8 + js.length + 8 + bin.length, 8);
  h1.writeUInt32LE(js.length, 0); h1.writeUInt32LE(0x4e4f534a, 4); h2.writeUInt32LE(bin.length, 0); h2.writeUInt32LE(0x004e4942, 4);
  const file = `${out}/${name.toLowerCase()}.glb`; writeFileSync(file, Buffer.concat([head, h1, js, h2, bin]));
  const r = { name, file: `${name.toLowerCase()}.glb`, bytes: 12 + 16 + js.length + bin.length, height, tris, sourceScale: +k.toFixed(5), prims: [...prims.keys()], joints: Object.fromEntries(OURS.map((nm, i) => [nm, W[i].toArray().map((x) => +x.toFixed(3))])) };
  report.push(r); console.log(JSON.stringify(r));
}
writeFileSync(`${out}/index.json`, JSON.stringify(report.map(({ name, file, bytes, height, tris }) => ({ name, file, bytes, height, tris }))));
