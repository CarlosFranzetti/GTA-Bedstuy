// ROCKET: bakes Microsoft Rocketbox avatars (MIT) into compact glb files our 13-bone clips can drive.
//   node scripts/rocketbox-bake.mjs <dir of avatar folders> <outDir> [Name ...]      (people and their settings: scripts/rocketbox-cast.json; no names = all)
// Version 2 (RP-CAST, docs/swarm/tasks/RP-CAST.md): one material, garment mask, closed hands, lashes and loose hair, meshopt, a half-size set in <outDir>/low.
// The FBX and TGA files are parsed as data only. Weights of the 80-odd Biped bones are merged into the nearest mapped ancestor, the A pose
// arms are turned down to our rest pose, the figure is scaled to the asked height with the soles at y = 0, and three levels are written.
import { readFileSync, writeFileSync, mkdirSync, readdirSync, existsSync } from 'node:fs';
import { atlasAndMask, SLOT } from './rocketbox-paint.mjs';
import { closedHands, FINGER } from './rocketbox-hands.mjs';
import { findTga, ageHead, ageShape, greyPicture, retone, cheek } from './rocketbox-age.mjs';   // FACEHUNT: only for entries with `older`, `src`, `headFrom` or `tint`
import { paintMcBibbims, mcbibbimsKit } from './rocketbox-mcbibbims.mjs';   // MCBIBBIMS: only for an entry with `kit`
import { paintLosFiesta, shapeLosFiesta } from './rocketbox-losfiesta.mjs';   // LOSFIESTA: `"kit": "losfiesta"`
import { paintBerserker, shapeBerserker, berserkerKit } from './rocketbox-berserker.mjs';   // BERSERKER: `"kit": "berserker"`
import { couture, pieces } from './rocketbox-couture.mjs';   // CROWD2: only for an entry with `dress`
import { paintHasidic, hasidicKit } from './rocketbox-hasidic.mjs';   // HASIDIC: `"kit": "hasidic"`
import { paintHasidicWoman, hasidicWomanKit } from './rocketbox-hasidic-women.mjs';   // HASIDIC2: `"kit": "hasidic-woman"`
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
globalThis.self = globalThis.window = globalThis;
const THREE = await import('three');
const { FBXLoader } = await import('three/examples/jsm/loaders/FBXLoader.js');
const { TGALoader } = await import('three/examples/jsm/loaders/TGALoader.js');
const { MeshoptSimplifier, MeshoptEncoder } = await import('meshoptimizer');
const sharp = require('sharp');
await MeshoptSimplifier.ready; await MeshoptEncoder.ready;
THREE.TextureLoader.prototype.load = function () { return new THREE.Texture(); };
// CAST=<file> bakes another list: an entry may take its body from another avatar (src), its face picture from a third (headFrom) and be made older (older; `age` stays the index word: young, adult, elder)
const CAST = JSON.parse(readFileSync(process.env.CAST ?? new URL('./rocketbox-cast.json', import.meta.url), 'utf8'));
const [src, out, ...asked] = process.argv.slice(2), names = asked.length ? asked : Object.keys(CAST);
mkdirSync(`${out}/low`, { recursive: true });
const OURS = ['rig', 'hips', 'torso', 'head', 'armL', 'elbowL', 'armR', 'elbowR', 'legL', 'kneeL', 'legR', 'kneeR', 'ankleL', 'ankleR'];
const PARENT = [-1, 0, 0, 0, 2, 4, 2, 6, 0, 8, 0, 10, 9, 11];
const MAP = [[/Pelvis$/, 1], [/Spine\d*$/, 2], [/Neck$/, 2], [/Head$/, 3], [/L[ _]UpperArm$/, 4], [/L[ _]Forearm$/, 5], [/R[ _]UpperArm$/, 6], [/R[ _]Forearm$/, 7],
  [/L[ _]Thigh$/, 8], [/L[ _]Calf$/, 9], [/R[ _]Thigh$/, 10], [/R[ _]Calf$/, 11], [/L[ _]Foot$/, 12], [/R[ _]Foot$/, 13]];
const mapBone = (b) => { for (let o = b; o; o = o.parent) for (const [re, i] of MAP) if (re.test(o.name)) return i; return 1; };
const ARM_OUT = 0.07;   // rad: how far the rest arm hangs out from straight down (ours hang close)
const report = [], reportLow = [];
for (const spec of names) {
  const name = spec, C = CAST[name], S = C.src ?? name, height = C.h, has = (t) => (C.tags ?? []).includes(t);
  const buf = readFileSync(`${src}/${S}/Export/${S}.fbx`);
  const root = new FBXLoader().parse(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.length), '');
  root.updateMatrixWorld(true);
  // gather primitives per material, in world space, weights merged onto our bones
  const prims = new Map(), jointPos = {}, fj = {}, face = {};
  const v = new THREE.Vector3(), n = new THREE.Vector3();
  const gather = (root, prims, jointPos, fj, face) => {
  const meshes = []; root.traverse((o) => { if (o.isSkinnedMesh) meshes.push(o); });
  for (const m of meshes) {
    const g = m.geometry, P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, SI = g.attributes.skinIndex, SW = g.attributes.skinWeight;
    const nm = new THREE.Matrix3().getNormalMatrix(m.matrixWorld), map = m.skeleton.bones.map(mapBone);
    for (const b of m.skeleton.bones) for (const [re, i] of MAP) if (re.test(b.name) && !/Spine\d$|Neck/.test(b.name) && !jointPos[i]) jointPos[i] = new THREE.Vector3().setFromMatrixPosition(b.matrixWorld);
    for (const b of m.skeleton.bones) { if (/L[ _]Hand$/.test(b.name)) jointPos.handL = new THREE.Vector3().setFromMatrixPosition(b.matrixWorld); if (/R[ _]Hand$/.test(b.name)) jointPos.handR = new THREE.Vector3().setFromMatrixPosition(b.matrixWorld); }
    const fing = m.skeleton.bones.map((b) => FINGER(b.name));
    for (const b of m.skeleton.bones) { const f = FINGER(b.name); if (f >= 0) fj[f] ??= new THREE.Vector3().setFromMatrixPosition(b.matrixWorld); for (const k of ['LEye', 'REye', 'MNose', 'MBottomLip']) if (b.name.endsWith(k)) face[k] ??= new THREE.Vector3().setFromMatrixPosition(b.matrixWorld); }
    const mats = Array.isArray(m.material) ? m.material : [m.material];
    const groups = g.groups.length ? g.groups : [{ start: 0, count: (g.index ? g.index.count : P.count), materialIndex: 0 }];
    for (const gr of groups) {
      const mn = (mats[gr.materialIndex]?.name ?? 'body').toLowerCase(), key = /helmet|tools|glasses/.exec(mn)?.[0] ?? (/head/.test(mn) ? 'head' : /opac|hair|lash/.test(mn) ? 'opacity' : 'body');
      if (!prims.has(key)) prims.set(key, { pos: [], nor: [], uv: [], ji: [], jw: [], fi: [], matName: mn });
      const p = prims.get(key);
      for (let k = gr.start; k < gr.start + gr.count; k++) {
        const i = g.index ? g.index.getX(k) : k;
        v.fromBufferAttribute(P, i).applyMatrix4(m.matrixWorld); n.fromBufferAttribute(N, i).applyMatrix3(nm).normalize();
        p.pos.push(v.x, v.y, v.z); p.nor.push(n.x, n.y, n.z); p.uv.push(U.getX(i), 1 - U.getY(i));
        const w = new Map(); for (let c = 0; c < 4; c++) { const ww = SW.getComponent(i, c); if (ww > 0) { const j = map[SI.getComponent(i, c)]; w.set(j, (w.get(j) ?? 0) + ww); } }
        let fb = -1, fw = 0, hw = 0; for (let c = 0; c < 4; c++) { const f = fing[SI.getComponent(i, c)], ww = SW.getComponent(i, c); if (f >= 0) { hw += ww; if (ww > fw) { fw = ww; fb = f; } } }
        const f2 = [0, 1, 2, 3].map((c) => [fing[SI.getComponent(i, c)], SW.getComponent(i, c)]).filter((e) => e[0] >= 0 && e[1] > 0);
        p.fi.push(f2.length ? f2 : null);
        const top = [...w.entries()].sort((a, b) => b[1] - a[1]).slice(0, 4), tot = top.reduce((s, e) => s + e[1], 0) || 1;
        for (let c = 0; c < 4; c++) { p.ji.push(top[c]?.[0] ?? 0); p.jw.push((top[c]?.[1] ?? 0) / tot); }
      }
    }
  }
  };
  gather(root, prims, jointPos, fj, face);
  if (C.headMesh) {      // LOSFIESTA: another avatar's whole head, set on this body's head joint (the neck seam must sit inside a collar)
    const b2 = readFileSync(`${src}/${C.headMesh}/Export/${C.headMesh}.fbx`), root2 = new FBXLoader().parse(b2.buffer.slice(b2.byteOffset, b2.byteOffset + b2.length), ''), P2 = new Map(), J2 = {}, F2 = {};
    root2.updateMatrixWorld(true); gather(root2, P2, J2, {}, F2);
    const by = jointPos[3].clone().sub(J2[3]);
    for (const k2 of ['head', 'opacity']) { const p = P2.get(k2); if (!p) { prims.delete(k2); continue; } for (let i = 0; i < p.pos.length; i += 3) { p.pos[i] += by.x; p.pos[i + 1] += by.y; p.pos[i + 2] += by.z; } prims.set(k2, p); }
    for (const [k2, v2] of Object.entries(F2)) face[k2] = v2.add(by);
  }
  // world box, scale, soles to the ground, facing +z
  const box = new THREE.Box3(); for (const p of prims.values()) for (let i = 0; i < p.pos.length; i += 3) box.expandByPoint(v.set(p.pos[i], p.pos[i + 1], p.pos[i + 2]));
  const k = height / (box.max.y - box.min.y), cx = (jointPos[8].x + jointPos[10].x) / 2, cz = (jointPos[8].z + jointPos[10].z) / 2;
  const fix = (q) => q.set(-(q.x - cx) * k, (q.y - box.min.y) * k, -(q.z - cz) * k);   // half a turn: our people face -z
  for (const j of [...Object.values(jointPos), ...Object.values(fj), ...Object.values(face)]) fix(j);
  let armSwap = false;
  for (const p of prims.values()) for (let i = 0; i < p.pos.length; i += 3) { fix(v.set(p.pos[i], p.pos[i + 1], p.pos[i + 2])); p.pos[i] = v.x; p.pos[i + 1] = v.y; p.pos[i + 2] = v.z; p.nor[i] = -p.nor[i]; p.nor[i + 2] = -p.nor[i + 2]; }
  // our left is -x (the figure faces -z); Rocketbox's "L" bones must sit on that side, else swap names
  if (jointPos[4].x > 0) armSwap = true;
  if (armSwap) for (const [a, b] of [[4, 6], [5, 7], [8, 10], [9, 11], [12, 13]]) {
    [jointPos[a], jointPos[b]] = [jointPos[b], jointPos[a]]; if (a === 4) [jointPos.handL, jointPos.handR] = [jointPos.handR, jointPos.handL];
    for (const p of prims.values()) for (let i = 0; i < p.ji.length; i++) p.ji[i] = p.ji[i] === a ? b : p.ji[i] === b ? a : p.ji[i];
  }
  const orig = process.env.DUMP && Object.fromEntries([...prims].map(([k2, p]) => [k2, p.pos.slice()]));      // LOADART6: the shape before our changes
  if (C.kit === 'berserker') shapeBerserker(prims, face);
  if (C.kit === 'losfiesta') shapeLosFiesta(prims, face, jointPos);
  if (C.older) ageShape(prims, face, C.older.shape);
  // A pose to arms down, in two turns: the upper arm about the shoulder (shoulder to elbow goes down), then the forearm about the
  // elbow (the A pose keeps the elbow bent), each by the vertex's weight on the bones below the pivot
  const uvPos = {}; for (const [k2, p] of prims) uvPos[k2] = new Float32Array(p.pos);   // the unposed shape, for the masks
  const wrists = [[5, 'handL'], [7, 'handR']].map(([e, h]) => ({ at: jointPos[h].clone(), dir: jointPos[h].clone().sub(jointPos[e]).normalize() }));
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
    const own = Object.entries(fj).filter(([, j]) => Math.sign(j.x) === sx).map(([, j]) => j);
    for (const j of own) j.sub(s).applyQuaternion(q1).add(s);
    const e = jointPos[el].clone();
    const q2 = new THREE.Quaternion().setFromUnitVectors(hand.clone().sub(e).normalize(), new THREE.Vector3(Math.sin(ARM_OUT * 0.5) * sx, -1, -0.10).normalize());
    turn(e, q2, [el]);
    hand.sub(e).applyQuaternion(q2).add(e);
    for (const j of own) j.sub(e).applyQuaternion(q2).add(e);
  }
  // pictures: one atlas (body, head, opacity) and the garment mask
  const tex = `${src}/${S}/Textures`, tfs = readdirSync(tex), tgaRaw = (part) => { const f = tfs.find((q) => q.endsWith(`_${part}_color.tga`) || q.endsWith(`_${part}_color_a.tga`) || (part === 'glasses' && q.endsWith('_glasses_opacity_color.tga'))) ; if (!f) return null; const b = readFileSync(`${tex}/${f}`), t = new TGALoader().parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); return { data: Buffer.from(t.data.buffer), width: t.width, height: t.height }; };
  const pictures = { body: tgaRaw('body'), head: tgaRaw('head'), ...Object.fromEntries(Object.keys(SLOT).filter((k) => k === 'opacity' || prims.has(k)).map((k) => [k, tgaRaw(k)])) };
  if (C.headFrom) {      // another face of the library in the same picture layout; the hands and neck follow its colour
    const was = cheek(pictures.head.data); pictures.head = findTga(TGALoader, src, C.headFrom, 'head_color');
    retone(pictures.body.data, was, cheek(pictures.head.data));
    if (C.opacityFrom) pictures.opacity = findTga(TGALoader, src, C.headFrom, 'opacity_color') ?? pictures.opacity;
  }
  if (C.tint) { const was = cheek(pictures.head.data), to = was.map((x, i) => x * C.tint[i]); retone(pictures.head.data, was, to); retone(pictures.body.data, was, to); }
  if (C.older) {
    const A = C.older, donors = {};
    if (A.donor) donors.detail = findTga(TGALoader, src, A.donor, 'head_color');
    if (A.forehead) donors.wrinkle = [findTga(TGALoader, src, 'Female_Adult_01', 'head_normal'), findTga(TGALoader, src, 'Female_Adult_01', 'head_normal_wrinkle')];
    ageHead(pictures.head.data, A, donors);
    if (A.grey && pictures.opacity) greyPicture(pictures.opacity.data, A.grey, () => 1, A.white);
  }
  if (C.kit === 'berserker') paintBerserker(pictures, prims, uvPos, { face, eyes: findTga(TGALoader, src, 'Male_Adult_10', 'head_color') });
  if (C.kit === 'losfiesta') paintLosFiesta(pictures, prims, uvPos, { face, jointPos, wrists, eyes: findTga(TGALoader, src, S, 'head_color') });
  if (C.kit === 'mcbibbims') paintMcBibbims(pictures, prims, uvPos, { face, jointPos, wrists });
  if (C.kit === 'hasidic') paintHasidic(pictures, prims, uvPos, { face, jointPos, wrists, C });
  if (C.kit === 'hasidic-woman') paintHasidicWoman(pictures, prims, uvPos, { face, jointPos, wrists, C });
  // LOADART6 (scripts/dev/loadart3/cameo.py): DUMP=<dir> writes what the loading pictures need at the source's own size: the painted
  // pictures, our change of shape (before and after, arms as the source has them), and after the weld the added pieces
  if (process.env.DUMP) {
    mkdirSync(process.env.DUMP, { recursive: true });
    for (const [part2, t] of Object.entries(pictures)) if (t?.data && t.width) await sharp(Buffer.from(t.data), { raw: { width: t.width, height: t.height, channels: 4 } }).png().toFile(`${process.env.DUMP}/${name}-${part2}.png`);
    writeFileSync(`${process.env.DUMP}/${name}.json`, JSON.stringify({ k, face, joints: jointPos, orig: Object.fromEntries(Object.entries(orig).map(([k2, a2]) => [k2, Array.from(a2)])), shaped: Object.fromEntries(Object.keys(orig).map((k2) => [k2, Array.from(uvPos[k2])])) }));
  }
  const paint = await atlasAndMask(sharp, pictures, prims, uvPos, { C, height, face, jointPos, name: S, wrists });
  const swatch = C.dress ? await couture(sharp, paint, { C, height, wrists }) : null;
  // MCBIBBIMS: a second outfit is the atlas's texels that differ, cut to their box and clear elsewhere: the game lays it over the first
  const overlay = async (alt) => {
    const other = (await atlasAndMask(sharp, { ...pictures, looks: undefined, ...alt }, prims, uvPos, { C, height, face, jointPos, name: S, wrists })).atlas, A = paint.atlas;
    let x0 = 1024, y0 = 1792, x1 = 0, y1 = 0;
    const differs = (i) => Math.abs(A[i] - other[i]) + Math.abs(A[i + 1] - other[i + 1]) + Math.abs(A[i + 2] - other[i + 2]) > 2;
    for (let y = 0; y < 1792; y++) for (let x = 0; x < 1024; x++) if (differs((y * 1024 + x) * 4)) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x + 1); y1 = Math.max(y1, y + 1); }
    x0 &= ~1; y0 &= ~1; x1 += x1 & 1; y1 += y1 & 1;
    const w = x1 - x0, h = y1 - y0, cut = Buffer.alloc(w * h * 4);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = ((y + y0) * 1024 + x + x0) * 4; if (differs(i)) { other.copy(cut, (y * w + x) * 4, i, i + 3); cut[(y * w + x) * 4 + 3] = 255; } }
    const pic = () => sharp(cut, { raw: { width: w, height: h, channels: 4 } }), q = { quality: 82, alphaQuality: 100, effort: 6 };
    return { at: [x0, y0, w, h], full: await pic().webp(q).toBuffer(), low: await pic().resize(w / 2, h / 2).webp(q).toBuffer() };
  };
  const night = pictures.night && await overlay(pictures.night);
  // FRIENDS4: any number of such pictures, by name (Los Fiesta's days); their boxes may be laid over each other in any order when they do not meet
  const looks = {}; for (const [k2, alt] of Object.entries(pictures.looks ?? {})) looks[k2] = await overlay(alt);
  const HEAD_C = new THREE.Vector3((face.LEye.x + face.REye.x) / 2, face.LEye.y + 0.02, jointPos[3].z);
  // weld: one vertex list for body, head and opacity, uv in the atlas
  const RECT = { body: [0, 0, 1024, 1024], head: [0, 1024, 768, 768], ...paint.slots }, AW = 1024, AH = 1792;
  const w = { pos: [], nor: [], uv: [], ji: [], jw: [], fi: [] }, part = {};
  for (const [key, p] of prims) {
    const seen = new Map(), idx = [], [rx, ry, rw, rh] = RECT[key];
    for (let i = 0; i < p.pos.length / 3; i++) {
      const h = [p.pos[i * 3], p.pos[i * 3 + 1], p.pos[i * 3 + 2], p.uv[i * 2], p.uv[i * 2 + 1], ...(key === 'opacity' || key === 'glasses' ? [] : [p.nor[i * 3], p.nor[i * 3 + 1], p.nor[i * 3 + 2]])].map((x) => x.toFixed(4)).join(',');
      let j = seen.get(h);
      if (j === undefined) {
        j = w.pos.length / 3; seen.set(h, j); w.pos.push(p.pos[i * 3], p.pos[i * 3 + 1], p.pos[i * 3 + 2]);
        if (key === 'opacity' || key === 'glasses') { v.set(p.pos[i * 3], p.pos[i * 3 + 1], p.pos[i * 3 + 2]).sub(HEAD_C).normalize(); w.nor.push(v.x, v.y, v.z); } else w.nor.push(p.nor[i * 3], p.nor[i * 3 + 1], p.nor[i * 3 + 2]);
        const cu = Math.min(1 - 0.6 / rw, Math.max(0.6 / rw, p.uv[i * 2])), cv = Math.min(1 - 0.6 / rh, Math.max(0.6 / rh, p.uv[i * 2 + 1]));
        w.uv.push((rx + cu * rw) / AW, (ry + cv * rh) / AH);
        for (let c = 0; c < 4; c++) { w.ji.push(p.ji[i * 4 + c]); w.jw.push(p.jw[i * 4 + c]); }
        w.fi.push(p.fi[i]);
      }
      idx.push(j);
    }
    // drop triangles with no area
    const keep = []; for (let t = 0; t < idx.length; t += 3) if (idx[t] !== idx[t + 1] && idx[t + 1] !== idx[t + 2] && idx[t] !== idx[t + 2]) keep.push(idx[t], idx[t + 1], idx[t + 2]);
    part[key] = keep;
  }
  part.opacity = [...(part.opacity ?? []), ...(part.glasses ?? [])]; part.body.push(...(part.tools ?? []));
  const hands = closedHands(THREE, w, fj);      // curls the resting hand in place, returns the closed ones
  const P3 = (i) => new THREE.Vector3(w.pos[i * 3], w.pos[i * 3 + 1], w.pos[i * 3 + 2]);
  // loose hair: every card seen from both sides; split into cards, the big ones first
  const cards = [];
  if (part.opacity.length) {
    const par = new Map(), find = (a) => { while (par.get(a) !== a) { par.set(a, par.get(par.get(a))); a = par.get(a); } return a; };
    const key = (i) => `${w.pos[i * 3].toFixed(4)},${w.pos[i * 3 + 1].toFixed(4)},${w.pos[i * 3 + 2].toFixed(4)}`, rep = new Map(), R = (i) => { const k2 = key(i); if (!rep.has(k2)) { rep.set(k2, i); par.set(i, i); } return rep.get(k2); };
    const o = part.opacity, sides = new Set();
    for (let t = 0; t < o.length; t += 3) { const [a, b, c] = [R(o[t]), R(o[t + 1]), R(o[t + 2])]; par.set(find(a), find(b)); par.set(find(b), find(c)); const m = [a, b, c].indexOf(Math.min(a, b, c)); sides.add([[a, b, c][m], [a, b, c][(m + 1) % 3], [a, b, c][(m + 2) % 3]].join()); }
    const by = new Map();
    for (let t = 0; t < o.length; t += 3) { const r = find(R(o[t])); if (!by.has(r)) by.set(r, { idx: [], area: 0, box: new THREE.Box3() }); const g = by.get(r); g.area += P3(o[t + 1]).sub(P3(o[t])).cross(P3(o[t + 2]).sub(P3(o[t]))).length() / 2; for (let c = 0; c < 3; c++) g.box.expandByPoint(P3(o[t + c])); g.idx.push(o[t], o[t + 1], o[t + 2]);
      const [a, b, c] = [R(o[t]), R(o[t + 1]), R(o[t + 2])], m = [a, c, b].indexOf(Math.min(a, b, c)), rv = [[a, c, b][m], [a, c, b][(m + 1) % 3], [a, c, b][(m + 2) % 3]].join(); if (!sides.has(rv)) g.idx.push(o[t], o[t + 2], o[t + 1]); }
    for (const g of by.values()) { const c = g.box.getCenter(new THREE.Vector3()), s = g.box.getSize(new THREE.Vector3()); g.lash = Math.min(c.distanceTo(face.LEye), c.distanceTo(face.REye)) < 0.03 && s.length() < 0.06; cards.push(g); }
    cards.sort((a, b) => b.area - a.area);
    if (C.kit === 'hasidic' || (C.kit === 'hasidic-woman' && C.cover === 'scarf')) cards.splice(0, cards.length, ...cards.filter((g) => g.lash));      // the hat and the painted hair take the place of loose hair
  }
  // RP-HAIR: a card's back face must not carry the front face's normal: a normal that points away from the eye takes a grazing sheen and the
  // hair turns flat grey. Every corner's normal is pulled onto the side its triangle is drawn from; the two sides get their own vertices.
  const own = new Map(), used = new Set();      // vertex -> [{ g: summed face normal, verts: corner slots }]
  for (const card of cards) if (!card.lash) for (let t = 0; t < card.idx.length; t += 3) {
    const a = P3(card.idx[t]), g = P3(card.idx[t + 1]).sub(a).cross(P3(card.idx[t + 2]).sub(a)).normalize();
    for (let c = 0; c < 3; c++) {
      const i = card.idx[t + c]; if (!own.has(i)) own.set(i, []);
      let side = own.get(i).find((s) => s.g.clone().normalize().dot(g) > 0.3); if (!side) own.get(i).push(side = { g: new THREE.Vector3(), at: [] });
      side.g.add(g); side.at.push([card, t + c]);
    }
  }
  const loose = has('hijab');      // a scarf's fringe hangs far below the head: the direction from the head is no normal for it
  for (const [i, sides] of own) sides.forEach((side, k) => {
    let j = i;
    if (k) { j = w.pos.length / 3; w.pos.push(...w.pos.slice(i * 3, i * 3 + 3)); w.nor.push(...w.nor.slice(i * 3, i * 3 + 3)); w.uv.push(w.uv[i * 2], w.uv[i * 2 + 1]); w.ji.push(...w.ji.slice(i * 4, i * 4 + 4)); w.jw.push(...w.jw.slice(i * 4, i * 4 + 4)); w.fi.push(w.fi[i]); for (const [card, q] of side.at) card.idx[q] = j; }
    used.add(j);
  });
  for (const [i, sides] of own) {
    const radial = new THREE.Vector3().fromArray(w.nor, i * 3);      // still the radial one for every side: read before any is written
    sides.forEach((side) => {
      const g = side.g.normalize(), j = side.at[0][0].idx[side.at[0][1]];
      const out = loose ? g : radial.clone().addScaledVector(g, Math.max(0, 0.35 - radial.dot(g))).normalize();
      w.nor[j * 3] = out.x; w.nor[j * 3 + 1] = out.y; w.nor[j * 3 + 2] = out.z;
    });
  }
  const mouth = (t) => { const [, , rw, rh] = RECT.head; const u = (w.uv[t * 2] * AW) / rw, vv = (w.uv[t * 2 + 1] * AH - 1024) / rh; return u < 0.23 && vv > 0.62 && P3(t).distanceTo(face.MBottomLip) < 0.09; };
  const headOut = []; for (let t = 0; t < part.head.length; t += 3) if (!(mouth(part.head[t]) && mouth(part.head[t + 1]) && mouth(part.head[t + 2]))) headOut.push(part.head[t], part.head[t + 1], part.head[t + 2]);
  part.head.push(...(part.helmet ?? [])); headOut.push(...(part.helmet ?? []));
  // MCBIBBIMS: coat, hat, glasses and the rest, one list of triangles a level; what they cover is taken off
  let kit = null;
  if (swatch) { const head = []; for (const k2 of ['head', 'opacity']) { const P = prims.get(k2)?.pos ?? []; for (let i = 0; i < P.length; i += 3) head.push([P[i], P[i + 1], P[i + 2]]); } kit = pieces(w, part, { D: C.dress, face, swatch, head }); }
  const dresser = { berserker: berserkerKit, mcbibbims: mcbibbimsKit, hasidic: hasidicKit, 'hasidic-woman': hasidicWomanKit }[C.kit];
  if (dresser) { part.headOut = headOut.slice(); kit = dresser(w, part, { face, jointPos, rect: RECT.tools, atlas: [AW, AH], C }); headOut.length = 0; headOut.push(...part.headOut); delete part.headOut; }
  if (process.env.DUMP && kit) writeFileSync(`${process.env.DUMP}/${name}-kit.json`, JSON.stringify({ pos: w.pos, uv: w.uv, ji: w.ji, jw: w.jw, tris: kit.close, joints: jointPos, rect: RECT.tools, atlas: [AW, AH] }));
  const attrs = new Float32Array(w.pos.length / 3 * 5); for (let i = 0; i < w.pos.length / 3; i++) attrs.set([w.nor[i * 3], w.nor[i * 3 + 1], w.nor[i * 3 + 2], w.uv[i * 2], w.uv[i * 2 + 1]], i * 5);
  const posF = new Float32Array(w.pos);
  const simp = (idx, tris, lock = null) => { idx = new Uint32Array(idx); if (idx.length / 3 <= tris) return idx; let r = MeshoptSimplifier.simplifyWithAttributes(idx, posF, 3, attrs, 5, [0.25, 0.25, 0.25, 1, 1], lock, tris * 3, 0.08)[0]; if (r.length > tris * 3 * 1.02) r = MeshoptSimplifier.simplifyWithAttributes(idx, posF, 3, attrs, 5, [0.1, 0.1, 0.1, 2, 2], lock, tris * 3, 0.5, ['Permissive', 'Prune'])[0]; if (r.length > tris * 3 * 1.02) r = MeshoptSimplifier.simplifySloppy(r, posF, 3, lock, tris * 3, 0.2)[0]; return r; };
  // RP-FINAL: the thin ends (forearm and hand: bones 5 and 7; foot: 12 and 13) are simplified one by one, each with its own allowance and
  // never pruned, or the simplifier collapses a boot into a spike and a hand into nothing on the mid and far levels. The ring where an end
  // meets its limb is locked in both halves, so no crack opens.
  const endOf = (v) => { let best = 0; for (let c = 1; c < 4; c++) if (w.jw[v * 4 + c] > w.jw[v * 4 + best]) best = c; const b = w.ji[v * 4 + best]; return [5, 7, 9, 11, 12, 13].includes(b) ? b : 0; };
  const endSimp = (idx, tris, lock) => {
    idx = new Uint32Array(idx); if (idx.length / 3 <= tris) return idx;
    let r = MeshoptSimplifier.simplifyWithAttributes(idx, posF, 3, attrs, 5, [0.1, 0.1, 0.1, 0.5, 0.5], lock, tris * 3, 0.1)[0];
    if (r.length > tris * 3 * 1.05) r = MeshoptSimplifier.simplifyWithAttributes(idx, posF, 3, attrs, 5, [0, 0, 0, 0.2, 0.2], lock, tris * 3, 1, ['Permissive'])[0];
    if (r.length > tris * 3 * 1.3) r = MeshoptSimplifier.simplifySloppy(r, posF, 3, lock, tris * 3, 1)[0];
    return r;
  };
  const bodySimp = (idx, tris, ends) => {
    if (!ends) return simp(idx, tris);
    const piece = new Map(), rest = [];
    for (let t = 0; t < idx.length; t += 3) {
      const e = endOf(idx[t]);
      if (e && endOf(idx[t + 1]) === e && endOf(idx[t + 2]) === e) { if (!piece.has(e)) piece.set(e, []); piece.get(e).push(idx[t], idx[t + 1], idx[t + 2]); } else rest.push(idx[t], idx[t + 1], idx[t + 2]);
    }
    const lock = new Uint8Array(w.pos.length / 3), inRest = new Uint8Array(w.pos.length / 3);
    for (const v of rest) inRest[v] = 1; for (const list of piece.values()) for (const v of list) if (inRest[v]) lock[v] = 1;
    const out = [];
    for (const [e, list] of piece) { const want = e >= 12 ? ends.foot : e >= 9 ? ends.shin : ends.arm; if (want) out.push(...endSimp(list, want, lock)); else rest.push(...list); }
    return [...out, ...simp(rest, Math.max(C.kit && ends.foot < 50 ? (C.kit === 'hasidic-woman' && ends.foot < 50 ? 96 : C.kit.startsWith('hasidic') ? 142 : 125) : 60, tris - out.length / 3), lock)];      // MCBIBBIMS: under a coat this long the far shins need their own floor, or they vanish
  };
  const someCards = (max, lashes) => { const o = []; for (const g of cards) { if (g.lash && !lashes) continue; if ((o.length + g.idx.length) / 3 <= max) o.push(...g.idx); } return o; };
  const level = (budget, cardMax, lashes, full, ends) => { const c = someCards(Math.round(cardMax), lashes), solid = Math.max(100, budget - c.length / 3), head = full ? part.head : headOut, tot = (part.body.length + head.length) / 3; if (solid >= tot) return [...part.body, ...head, ...c]; const hs = Math.round(solid * Math.min(budget < 800 ? (C.kit?.startsWith('hasidic') ? 0.14 : 0.26) : 0.36, head.length / 3 / tot)); return [...bodySimp(part.body, solid - hs, ends), ...simp(head, hs), ...c]; };
  const chunk = () => ({ chunks: [], off: 0, views: [], accessors: [], fb: 0 });
  const LEVELS = { '': [['close', C.dress ? 6800 : 8500, 2200, true, true], ['mid', 2500, 600, false, false], ['far', 645, 110, false, false]], low: [['close', 4200, 900, false, false], ['mid', 1500, 300, false, false], ['far', 498, 60, false, false]] };
  const ENDS = { mid: { arm: 100, foot: 90, shin: 0 }, far: { arm: 36, foot: C.kit?.startsWith('hasidic') ? 46 : 36, shin: 0 } };      // triangles each (HASIDIC: these shoes need a few more)
  const W = OURS.map((_, i) => (i === 0 ? new THREE.Vector3() : jointPos[i]));
  const nodes = OURS.map((nm, i) => { const pw = PARENT[i] < 0 ? new THREE.Vector3() : W[PARENT[i]]; const ch = OURS.map((_, j) => j).filter((j) => PARENT[j] === i); return { name: nm, translation: [W[i].x - pw.x, W[i].y - pw.y, W[i].z - pw.z], ...(ch.length ? { children: ch } : {}) }; });
  const ibm = new Float32Array(16 * OURS.length); W.forEach((p, i) => { ibm.set([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, -p.x, -p.y, -p.z, 1], i * 16); });
  for (const set of ['', 'low']) {
    const G = chunk();
    const raw = (b) => { const o = { buffer: 0, byteOffset: G.off, byteLength: b.length }; G.chunks.push(b); const pad = (4 - (b.length % 4)) % 4; if (pad) G.chunks.push(Buffer.alloc(pad)); G.off += b.length + pad; return o; };
    const packed = (bytes, count, stride, mode, filter) => { // one meshopt stream; decoded size in the (absent) fallback buffer
      const e = raw(Buffer.from(MeshoptEncoder.encodeGltfBuffer(bytes, count, stride, mode))), len = count * stride;
      G.views.push({ buffer: 1, byteOffset: G.fb, byteLength: len, ...(mode === 'ATTRIBUTES' ? { byteStride: stride, target: 34962 } : { target: 34963 }), extensions: { EXT_meshopt_compression: { ...e, byteStride: stride, count, mode, ...(filter ? { filter } : {}) } } });
      if (mode !== 'ATTRIBUTES' ) delete G.views.at(-1).byteStride; G.fb += len + ((4 - (len % 4)) % 4); return G.views.length - 1; };
    const A = (view, comp, count, type, extra = {}) => { G.accessors.push({ bufferView: view, componentType: comp, count, type, ...extra }); return G.accessors.length - 1; };
    const exp3 = (arr, bits) => { const n = arr.length / 3, f = MeshoptEncoder.encodeFilterExp(new Float32Array(arr), n, 12, bits); return packed(new Uint8Array(f.buffer, f.byteOffset, f.byteLength), n, 12, 'ATTRIBUTES', 'EXPONENTIAL'); };
    const minmax = (arr) => { const mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9]; arr.forEach((x, i) => { mn[i % 3] = Math.min(mn[i % 3], x); mx[i % 3] = Math.max(mx[i % 3], x); }); return { min: mn, max: mx }; };
    const plain = (arr, type, comp, size) => { G.views.push(raw(Buffer.from(arr.buffer, arr.byteOffset, arr.byteLength))); return A(G.views.length - 1, comp, arr.length / size, type); };
    const imgRaw = raw(set ? paint.low : paint.full); G.views.push(imgRaw); const imgView = G.views.length - 1;
    const gmeshes = [], tris = {}; let handX = null;
    for (const [lv, budget, cardMax, lashes, full] of LEVELS[set]) {
      const worn = kit ? kit[set && lv === 'close' ? 'mid' : set && lv === 'mid' ? 'lean' : lv] : [];      // the kit is made at its own detail and never simplified
      const ends = lv === 'far' && C.dress?.farArm ? { ...ENDS.far, arm: C.dress.farArm } : C.kit === 'hasidic-woman' && ENDS[lv] ? { ...ENDS[lv], shin: lv === 'far' ? 24 : 90, arm: lv === 'far' ? 48 : ENDS[lv].arm } : ENDS[lv];
      let idx = Uint32Array.from([...level(budget - worn.length / 3, cardMax, lashes, full, ends), ...worn]); tris[lv] = idx.length / 3;
      const [remap, n] = MeshoptEncoder.reorderMesh(idx, true, true);      // rewrites idx in place as well
      const back = new Uint32Array(n); remap.forEach((to, from) => { if (to < n) back[to] = from; });
      const pos = [], nor = [], uv = new Uint16Array(n * 2), ji = new Uint8Array(n * 4), jw = new Uint8Array(n * 4);
      for (let i = 0; i < n; i++) {
        const o = back[i]; for (let c = 0; c < 3; c++) { pos.push(w.pos[o * 3 + c]); nor.push(w.nor[o * 3 + c]); }
        uv[i * 2] = Math.round(w.uv[o * 2] * 65535); uv[i * 2 + 1] = Math.round(w.uv[o * 2 + 1] * 65535);
        const q = [0, 1, 2, 3].map((c) => Math.round(w.jw[o * 4 + c] * 255)); q[q.indexOf(Math.max(...q))] += 255 - q.reduce((a, b) => a + b, 0);
        for (let c = 0; c < 4; c++) { ji[i * 4 + c] = q[c] ? w.ji[o * 4 + c] : 0; jw[i * 4 + c] = q[c]; }
      }
      const by = (x) => new Uint8Array(x.buffer, x.byteOffset, x.byteLength), at = (x, st, comp, type, extra) => A(packed(by(x), n, st, 'ATTRIBUTES'), comp, n, type, extra);
      const prim = { attributes: { POSITION: A(exp3(pos, 15), 5126, n, 'VEC3', minmax(pos)), NORMAL: A(exp3(nor, 9), 5126, n, 'VEC3'), TEXCOORD_0: at(uv, 4, 5123, 'VEC2', { normalized: true }), JOINTS_0: at(ji, 4, 5121, 'VEC4'), WEIGHTS_0: at(jw, 4, 5121, 'VEC4', { normalized: true }) }, indices: A(packed(by(new Uint16Array(idx)), idx.length, 2, 'TRIANGLES'), 5123, idx.length, 'SCALAR'), material: 0 };
      if (n > 65535) throw new Error('too many vertices');
      const mesh = { name: lv, primitives: [prim] };
      if (lv === 'close') {
        const at2 = new Map(); back.forEach((o, i) => at2.set(o, i));
        const use = hands.ids.map((o, k2) => [at2.get(o), k2, w.pos[o * 3]]).filter((e) => e[0] !== undefined).sort((a, b) => Math.sign(a[2]) - Math.sign(b[2]) || a[0] - b[0]);
        handX = { ids: plain(new Uint16Array(use.map((e) => e[0])), 'SCALAR', 5123, 1), n: use.filter((e) => e[2] < 0).length };
        for (const ps of ['fist', 'grip', 'gun']) { const pp = [], nn = []; for (const [, k2] of use) for (let c = 0; c < 3; c++) { pp.push(hands[ps].pos[k2 * 3 + c]); nn.push(hands[ps].nor[k2 * 3 + c]); } handX[ps] = [A(exp3(pp, 14), 5126, use.length, 'VEC3'), A(exp3(nn, 8), 5126, use.length, 'VEC3')]; }
        mesh.extras = { hands: handX };
      }
      gmeshes.push(mesh);
    }
    G.views.push(raw(Buffer.from(ibm.buffer))); const ibmA = A(G.views.length - 1, 5126, OURS.length, 'MAT4');
    const skin = { joints: OURS.map((_, i) => i), skeleton: 0, inverseBindMatrices: ibmA }, all = [...nodes, ...gmeshes.map((m, i) => ({ name: m.name, mesh: i, skin: 0 }))];
    const json = {
      asset: { version: '2.0', generator: 'rocketbox-bake 2', copyright: 'Copyright (c) 2020 Microsoft. MIT License: see LICENSE.txt beside this file.' }, extensionsUsed: ['EXT_meshopt_compression', 'EXT_texture_webp', 'KHR_mesh_quantization'], extensionsRequired: ['EXT_meshopt_compression', 'EXT_texture_webp', 'KHR_mesh_quantization'],
      scene: 0, scenes: [{ nodes: [0, ...gmeshes.map((_, i) => OURS.length + i)] }], nodes: all, meshes: gmeshes, skins: [skin],
      materials: [{ name: 'person', alphaMode: 'MASK', alphaCutoff: 0.4, pbrMetallicRoughness: { baseColorTexture: { index: 0 }, metallicFactor: 0, roughnessFactor: 0.85 } }], textures: [{ sampler: 0, extensions: { EXT_texture_webp: { source: 0 } } }], samplers: [{ magFilter: 9729, minFilter: 9987, wrapS: 33071, wrapT: 33071 }], images: [{ bufferView: imgView, mimeType: 'image/webp' }],
      accessors: G.accessors, bufferViews: G.views, buffers: [{ byteLength: G.off }, { byteLength: Math.max(4, G.fb), extensions: { EXT_meshopt_compression: { fallback: true } } }], extras: { height, source: S, v: 2 },
    };
    let js = Buffer.from(JSON.stringify(json)); js = Buffer.concat([js, Buffer.alloc((4 - (js.length % 4)) % 4, 0x20)]);
    const bin = Buffer.concat(G.chunks), head = Buffer.alloc(12), h1 = Buffer.alloc(8), h2 = Buffer.alloc(8);
    head.writeUInt32LE(0x46546c67, 0); head.writeUInt32LE(2, 4); head.writeUInt32LE(28 + js.length + bin.length, 8);
    h1.writeUInt32LE(js.length, 0); h1.writeUInt32LE(0x4e4f534a, 4); h2.writeUInt32LE(bin.length, 0); h2.writeUInt32LE(0x004e4942, 4);
    const low = name.toLowerCase(), dir = set ? `${out}/low` : out;
    if (night) writeFileSync(`${dir}/${low}.night.webp`, set ? night.low : night.full);
    for (const [k2, o2] of Object.entries(looks)) writeFileSync(`${dir}/${low}.${k2}.webp`, set ? o2.low : o2.full);
    writeFileSync(`${dir}/${low}.glb`, Buffer.concat([head, h1, js, h2, bin])); writeFileSync(`${dir}/${low}.mask.png`, set ? paint.maskLow : paint.mask);
    const r = { v: 2, name, ...(C.src ? { from: S } : {}), file: `${low}.glb`, mask: `${low}.mask.png`, bytes: 28 + js.length + bin.length, height, sex: /Female/.test(S) ? 'f' : 'm', age: C.age, build: C.build, tone: C.tone, tags: C.tags, tris, skin: paint.skin, mean: paint.mean, ...(night ? { night: { file: `${low}.night.webp`, at: night.at } } : {}), ...(Object.keys(looks).length ? { looks: Object.fromEntries(Object.entries(looks).map(([k2, o2]) => [k2, { file: `${low}.${k2}.webp`, at: o2.at }])) } : {}) };
    (set ? reportLow : report).push(r); console.log(name, set || 'full', r.bytes, 'img', imgRaw.byteLength, ...(night ? ['night', (set ? night.low : night.full).length, night.at.join(',')] : []), ...Object.entries(looks).flatMap(([k2, o2]) => [k2, (set ? o2.low : o2.full).length, o2.at.join(',')]), 'mask', (set ? paint.maskLow : paint.mask).length, JSON.stringify(tris), 'hands', handX.n);
  }
}
for (const [dir, rep] of [[out, report], [`${out}/low`, reportLow]]) {      // people baked now replace their rows, the rest stay
  const f = `${dir}/index.json`, old = existsSync(f) ? JSON.parse(readFileSync(f, 'utf8')) : [], order = Object.keys(CAST);
  const rows = [...old.filter((e) => e.v === 2 && CAST[e.name] && !rep.some((r) => r.name === e.name)), ...rep].sort((a, b) => order.indexOf(a.name) - order.indexOf(b.name));
  writeFileSync(f, `[\n${rows.map((r) => JSON.stringify(r)).join(',\n')}\n]\n`);
}
