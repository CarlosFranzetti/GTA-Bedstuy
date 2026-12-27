// HASIDIC2: the neighbours' women, built at bake time (docs/swarm/tasks/HASIDIC2.md). A cast entry with `"kit": "hasidic-woman"` gets one cut:
// high neck, long sleeves, a waist, a skirt to mid-calf, dark tights and flat shoes; `cover` puts a scarf or a small hat on (without it her own
// hair is the wig), `over` a cardigan or a quilted jacket, `bag` a shoulder bag. The dress is painted grey with alpha 200: the game draws the
// pattern and colour on those texels (src/entities/models/rocketHasidicDress.ts). No lettering anywhere.
import { raster } from './rocketbox-paint.mjs';

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;
const noise = (i, j) => { const s = Math.sin(i * 12.9898 + j * 78.233) * 43758.5453; return s - Math.floor(s); };
const smoothNoise = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, f = (t) => t * t * (3 - 2 * t); return mix(mix(noise(i, j), noise(i + 1, j), f(u)), mix(noise(i, j + 1), noise(i + 1, j + 1), f(u)), f(v)); };
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
export const DRESS_GREY = 128, DRESS_ALPHA = 200, PLAIN_ALPHA = 170;
/** the flat shoes' and the hem's heights */
const hemOf = (S) => S[12].y + (S[9].y - S[12].y) * 0.5;

export function paintHasidicWoman(pictures, prims, uvPos, { face, jointPos, wrists, C }) {
  const { LEye, REye, MBottomLip } = face, eyeY = LEye.y, chinY = eyeY - 0.118;
  const hipY = jointPos[8].y, neckY = jointPos[3].y, hem = hemOf(jointPos), over = C.over ? hex(C.overColor) : null;
  const marks = {};
  for (const key of ['body', 'head']) {
    const n = pictures[key].width, d = pictures[key].data, B = raster(prims.get(key), uvPos[key], n), painted = new Uint8Array(n * n), alpha = (marks[key] = { n, data: new Uint8Array(n * n).fill(255) });
    const set = (t, c, a = 255) => { for (let q = 0; q < 3; q++) d[t * 4 + q] = clamp(c[q], 0, 255); alpha.data[t] = a; painted[t] = 1; };
    // how light the old cloth was here against its own mean, for folds that stay
    let sum = 0, cnt = 0; for (let t = 0; t < n * n; t++) if (B.isl[t] >= 0) { sum += 0.3 * d[t * 4] + 0.59 * d[t * 4 + 1] + 0.11 * d[t * 4 + 2]; cnt++; }
    const mean = sum / cnt;
    for (let t = 0; t < n * n; t++) {
      if (B.isl[t] < 0) continue;
      const x = B.P[t * 3], y = B.P[t * 3 + 1], z = B.P[t * 3 + 2], ax = Math.abs(x), bone = B.bone[t];
      const lum = 0.3 * d[t * 4] + 0.59 * d[t * 4 + 1] + 0.11 * d[t * 4 + 2], fold = (smoothNoise(x * 30 + y * 7, y * 11) - 0.5) * 0.14 + (noise(t % n, (t / n) | 0) - 0.5) * 0.04;
      const cloth = DRESS_GREY * (1 + fold) * (0.9 + 0.1 * clamp(lum / mean, 0, 2));
      const collar = jointPos[4].y + 0.088 + 0.018 * ss(-0.03, 0.05, z - jointPos[3].z);
      const band = (k) => [cloth * k, cloth * k, cloth * k];      // HASIDIC3: a plain collar band (alpha 170: the game keeps it the cloth's own colour, no print)
      if (key === 'head') {      // only the neck of the head's picture is dressed
        if (y < collar && y < chinY - 0.022 && y > chinY - 0.2 && !((t % n) / n < 0.232 && ((t / n) | 0) / n > 0.6)) set(t, y > collar - 0.03 ? band(0.82) : band(1), y > collar - 0.03 ? PLAIN_ALPHA : DRESS_ALPHA);
        continue;
      }
      if (bone === 5 || bone === 7) {
        const w = wrists.find((e) => Math.sign(e.at.x) === Math.sign(x)), al = (x - w.at.x) * w.dir.x + (y - w.at.y) * w.dir.y + (z - w.at.z) * w.dir.z;
        if (al > -0.006) continue;
      }
      const arm = bone >= 4 && bone <= 7;
      if (!arm && y > collar) continue;
      if (y < 0.085 && bone >= 8) { const k = 15 + lum * 0.1; set(t, [k, k, k * 1.04]); continue; }      // plain flat shoes
      if (!arm && y < hem + 0.12) { const k = 27 + (noise(t % n, (t / n) | 0) - 0.5) * 5 + 9 * ss(-0.02, -0.06, z - jointPos[y > jointPos[9].y ? 8 : 12].z); set(t, [k * 1.05, k, k]); continue; }      // dark tights
      // the quilted jacket to the hips, or the cardigan open down the front
      const open = 0.028 + 0.035 * ss(neckY - 0.22, neckY, y);
      if (over && y > hipY + 0.04 && (C.over === 'jacket' ? arm || y < neckY - 0.005 : arm || ax > open || z > jointPos[2].z)) {
        let k = 1 + fold * 1.6;
        if (C.over === 'jacket') { k *= 1 - 0.3 * ss(0.14, 0.0, Math.abs((((arm ? y + ax * 0.4 : y) / 0.062) % 1) - 0.5) - 0.0) + 0.06 * Math.sin(y * 101); if (!arm && ax < 0.006 && z < jointPos[2].z) k = 2.2; }
        else { k *= 1 + 0.1 * Math.sin(x * 900) * Math.sin(y * 420); if (!arm && z < jointPos[2].z && ax < open + 0.014) k *= 1.22; }
        set(t, over.map((v) => v * k)); continue;
      }
      // the dress: a placket seam, a waist seam, a neck band, cuffs
      let k = cloth;
      if (!arm && (Math.abs(y - (hipY + 0.115)) < 0.012 || y > collar - 0.014)) k *= 0.72;
      if (!arm && z < jointPos[2].z && ax < 0.0022 && y > hipY + 0.12) k *= 0.7;
      if (arm && bone % 2 === 1) { const w = wrists.find((e) => Math.sign(e.at.x) === Math.sign(x)), al = (x - w.at.x) * w.dir.x + (y - w.at.y) * w.dir.y + (z - w.at.z) * w.dir.z; if (al > -0.035) k *= 0.72; }
      set(t, [k, k, k], !arm && y > collar - 0.03 ? PLAIN_ALPHA : DRESS_ALPHA);
    }
    // spread past the islands, colour and mark together
    let edge = []; const done = Uint8Array.from(B.isl, (i) => (i >= 0 ? 1 : 0)); for (let t = 0; t < n * n; t++) if (painted[t]) edge.push(t);
    for (let r = 0; r < 8; r++) { const next = []; for (const t of edge) for (const s of [-1, 1, -n, n]) { const q = t + s; if (q < 0 || q >= n * n || done[q]) continue; done[q] = 1; next.push(q); for (let c = 0; c < 3; c++) d[q * 4 + c] = d[t * 4 + c]; alpha.data[q] = alpha.data[t]; } edge = next; }
  }
  pictures.marks = marks;
  pictures.tools = swatches(C);
}

const TW = 256, TH = 384;
const SW = { skirt: [2, 2, 254, 200], inner: [2, 206, 60, 260], cover: [64, 206, 254, 300], bag: [2, 306, 100, 382], over: [104, 306, 200, 382], belt: [2, 266, 60, 300], tights: [204, 306, 254, 340], shoe: [204, 346, 254, 382] };
function swatches(C) {
  const data = new Uint8Array(TW * TH * 4).fill(255), cover = hex(C.coverColor ?? '#1c1c20'), over = hex(C.overColor ?? '#202026'), bag = hex(C.bag ?? '#241c18');
  const fill = (key, fn, a = 255) => { const [x0, y0, x1, y1] = SW[key]; for (let y = y0 - 2; y < y1 + 2; y++) for (let x = x0 - 2; x < x1 + 2; x++) { if (x < 0 || y < 0 || x >= TW || y >= TH) continue; const c = fn(clamp((x - x0) / (x1 - x0)), clamp((y - y0) / (y1 - y0)), x, y); data.set([clamp(c[0], 0, 255), clamp(c[1], 0, 255), clamp(c[2], 0, 255), a], (y * TW + x) * 4); } };
  fill('skirt', (u, v, x, y) => {
    const fold = Math.sin(u * 2 * Math.PI * (C.pleats ?? 11) + Math.sin(v * 4) * 0.7);
    let k = 1 + (C.pleats > 14 ? 0.2 : 0.12) * fold * ss(0.05, 0.6, v) + (noise(x, y) - 0.5) * 0.05;
    if (v > 0.955) k *= 0.8; if (v < 0.035) k *= 0.72;
    const g = DRESS_GREY * k; return [g, g, g];
  }, DRESS_ALPHA);
  // HASIDIC3: the lining and the belt are the cloth's own dark tone (grey under the mark: the game shades the cloth's colour by it)
  fill('inner', (u, v, x, y) => { const g = 74 * (1 + (noise(x, y) - 0.5) * 0.08); return [g, g, g]; }, PLAIN_ALPHA);
  fill('belt', (u, v, x, y) => { const g = (v < 0.12 || v > 0.88 ? 70 : 88) * (1 + (noise(x, y) - 0.5) * 0.08); return [g, g, g]; }, PLAIN_ALPHA);
  fill('tights', (u, v, x, y) => { const k = 27 + (noise(x, y) - 0.5) * 4; return [k * 1.05, k, k]; });
  fill('shoe', (u, v, x, y) => { const k = 17 + (noise(x, y) - 0.5) * 3 + 14 * ss(0.3, 0.0, Math.abs(v - 0.35)); return [k, k, k * 1.04]; });
  fill('cover', (u, v, x, y) => { const k = 1 + (noise(x, y) - 0.5) * 0.12 + 0.11 * Math.sin((x + y * (C.cover === 'hat' ? 0.1 : 0.7)) / (C.cover === 'hat' ? 1.6 : 5)) + (v > 0.9 ? -0.25 : 0); return cover.map((c) => c * k); });
  fill('bag', (u, v, x, y) => { const k = 1 + (noise(x >> 1, y >> 1) - 0.5) * 0.16 - 0.25 * ss(0.04, 0, Math.abs(v - 0.34)) - 0.2 * ss(0.05, 0, Math.min(u, 1 - u, 1 - v)); return bag.map((c) => c * k); });
  fill('over', (u, v, x, y) => over.map((c) => c * (1 + (noise(x, y) - 0.5) * 0.14)));
  return { width: TW, height: TH, data };
}

// ---------------------------------------------------------------- the added geometry
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const lerp3 = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = (a) => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
function hull(pts) {
  const p = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]); if (p.length < 3) return p;
  const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), half = (list) => { const h = []; for (const q of list) { while (h.length > 1 && cr(h[h.length - 2], h[h.length - 1], q) <= 0) h.pop(); h.push(q); } h.pop(); return h; };
  return [...half(p), ...half(p.slice().reverse())];
}
function reach(h, cx, cz, dx, dz) {
  let best = 0;
  for (let i = 0; i < h.length; i++) {
    const a = h[i], b = h[(i + 1) % h.length], ex = b[0] - a[0], ez = b[1] - a[1], den = dx * ez - dz * ex;
    if (Math.abs(den) < 1e-12) continue;
    const t = ((a[0] - cx) * ez - (a[1] - cz) * ex) / den, s = ((a[0] - cx) * dz - (a[1] - cz) * dx) / den;
    if (t > 0 && s >= -1e-6 && s <= 1 + 1e-6) best = Math.max(best, t);
  }
  return best;
}
const RES = {
  close: { around: 32, down: 9, cover: [22, 7], inner: true, foot: [9, 10] },
  mid: { around: 16, down: 5, cover: [12, 4], inner: false, foot: [5, 7] },
  lean: { around: 12, down: 4, cover: [10, 3], inner: false, foot: [4, 6] },
  far: { around: 8, down: 2, cover: [6, 2], inner: false, foot: [2, 4] },
};

export function hasidicWomanKit(w, part, { face, jointPos, rect, atlas, C }) {
  const [AW, AH] = atlas, { LEye } = face, eyeY = LEye.y;
  const P = (i) => [w.pos[i * 3], w.pos[i * 3 + 1], w.pos[i * 3 + 2]];
  const setP = (i, p) => { w.pos[i * 3] = p[0]; w.pos[i * 3 + 1] = p[1]; w.pos[i * 3 + 2] = p[2]; };
  const armW = (i) => { let s = 0; for (let c = 0; c < 4; c++) if (w.ji[i * 4 + c] >= 4 && w.ji[i * 4 + c] <= 7) s += w.jw[i * 4 + c]; return s; };
  const S = jointPos, hipY = S[8].y, kneeY = S[9].y, hem = hemOf(S), waist = hipY + 0.115;
  const used = (keys) => [...new Set(keys.flatMap((k) => part[k] ?? []))];
  const legJoints = (s) => (s < 0 ? [S[8], S[9], S[12]] : [S[10], S[11], S[13]]).map((j) => [j.x, j.y, j.z]);
  const axis = (s, y) => { const [h, k, a] = legJoints(s); return y > k[1] ? lerp3(k, h, clamp((y - k[1]) / (h[1] - k[1]))) : lerp3(a, k, clamp((y - a[1]) / (k[1] - a[1]))); };
  // HASIDIC3: the source's heels and flared trouser hems go altogether: a smooth stockinged ankle and a low flat shoe are built (below)
  const CUT = 0.19, feet = [];
  for (const side of [-1, 1]) {
    const mine = used(['body']).filter((i) => armW(i) < 0.2 && Math.sign(P(i)[0]) === side && P(i)[1] < CUT + 0.04), low = mine.filter((i) => P(i)[1] < 0.07).map(P);
    const ankle = legJoints(side)[2], xs = low.map((p) => p[0]), zs = low.map((p) => p[2]);
    feet.push({ side, ankle, floor: Math.min(...low.map((p) => p[1])), x: (Math.min(...xs) + Math.max(...xs)) / 2, toe: Math.min(...zs), heel: Math.min(Math.max(...zs), ankle[2] + 0.06), skin: mine.map((i) => ({ p: P(i), v: i })) });
  }
  {
    const I = part.body, keep = [], gone = (i) => armW(i) < 0.2 && P(i)[1] < CUT;
    for (let t = 0; t < I.length; t += 3) if (!(gone(I[t]) || gone(I[t + 1]) || gone(I[t + 2]))) keep.push(I[t], I[t + 1], I[t + 2]);
    part.body = keep;
  }
  // the legs above: trousers and boots drawn in to a stockinged calf
  for (const i of used(['body'])) {
    const [x, y, z] = P(i); if (armW(i) > 0.2 || y > hem + 0.14 || y < CUT - 0.05) continue;
    const c = axis(x < 0 ? -1 : 1, y), dx = x - c[0], dz = z - c[2], r = Math.hypot(dx, dz) || 1e-6;
    const calf = mix(0.043, 0.056, clamp((y - 0.2) / 0.1));
    if (r > calf || y < 0.24) setP(i, [c[0] + (dx / r) * calf, y, c[2] + (dz / r) * calf]);
  }
  // what the skirt hides goes: nothing left to come through it
  {
    const hidden = (i) => { const y = P(i)[1]; return armW(i) < 0.2 && y > hem - 0.008 && y < waist - 0.03; };
    const I = part.body, keep = [];
    for (let t = 0; t < I.length; t += 3) if (!(hidden(I[t]) && hidden(I[t + 1]) && hidden(I[t + 2]))) keep.push(I[t], I[t + 1], I[t + 2]);
    part.body = keep;
  }
  const samples = [];
  for (const key of ['body', 'head']) {
    const I = part[key];
    for (let t = 0; t < I.length; t += 3) for (const [a, b, c] of [[0.34, 0.33, 0.33], [1, 0, 0], [0, 1, 0], [0, 0, 1], [0.5, 0.5, 0], [0, 0.5, 0.5], [0.5, 0, 0.5]]) {
      const v = a >= b && a >= c ? I[t] : b >= c ? I[t + 1] : I[t + 2], A = P(I[t]), B = P(I[t + 1]), Q = P(I[t + 2]);
      samples.push({ p: [0, 1, 2].map((k) => A[k] * a + B[k] * b + Q[k] * c), v, arm: armW(v), head: key === 'head' });
    }
  }
  // the hips and legs as they were posed (before the hidden triangles went, the weights are all that is needed): the envelope is by the bones
  const zc = (S[2].z + S[8].z) / 2, trunk = samples.filter((s) => !s.head && s.arm < 0.2 && s.p[1] > hipY - 0.02 && s.p[1] < waist + 0.05);
  const NA = 48, env = (y) => {
    const near = trunk.filter((s) => Math.abs(s.p[1] - y) < 0.03).map((s) => [s.p[0], s.p[2]]), h = hull(near);
    return Array.from({ length: NA }, (_, j) => { const th = (j / NA) * 2 * Math.PI; return reach(h, 0, zc, Math.sin(th), -Math.cos(th)); });
  };
  const top = env(waist), hips = env(hipY + 0.02).map((r, j) => Math.max(r, env(hipY + 0.07)[j]));
  const oval = (th, a, b) => 1 / Math.hypot(Math.sin(th) / a, Math.cos(th) / b);
  const thick = C.over === 'jacket' ? 0.012 : 0;
  const radius = (th, y) => {
    const j = (((th / (2 * Math.PI)) * NA) % NA + NA) % NA, j0 = Math.floor(j), f = j - j0, at = (e) => mix(e[j0], e[(j0 + 1) % NA], f);
    const rw = Math.max(at(top), oval(th, 0.1, 0.075)) + 0.004 + thick, rh = Math.max(at(hips), oval(th, 0.16, 0.115)) + 0.018;
    if (y > hipY + 0.03) return mix(rh, rw, ss(0, 1, clamp((y - hipY - 0.03) / (waist - hipY - 0.03))));
    // below the hips it falls in a gentle A to the hem: wide enough for the calves and a short step
    return mix(rh, Math.max(rh + 0.012, oval(th, 0.21, 0.165)), Math.pow(clamp((hipY + 0.03 - y) / (hipY + 0.03 - hem)), 0.8));
  };
  const pleats = C.pleats ?? 11;
  // HASIDIC3: the body's own outline at any height above the waist (where the bodice is): what the top of the skirt and its hem band hug
  const slices = new Map(), hug = (th, y) => { const k = Math.round(y * 200); let e = slices.get(k); if (!e) slices.set(k, e = env(k / 200)); const j = (((th / (2 * Math.PI)) * NA) % NA + NA) % NA, j0 = Math.floor(j); return mix(e[j0], e[(j0 + 1) % NA], j - j0); };
  const fitted = (th, y) => mix(radius(th, y), hug(th, y) + 0.003 + thick * 0.5, ss(waist - 0.05, waist + 0.015, y));
  const skirtPt = (th, y) => { const d = clamp((waist - y) / (waist - hem)), r = fitted(th, y) + Math.sin(th * pleats + Math.sin(d * 4) * 0.7) * (pleats > 14 ? 0.006 : 0.0045) * ss(0.2, 0.8, d); return [Math.sin(th) * r, y, zc - Math.cos(th) * r]; };

  const nearest = (p, list) => { let best = list[0], bd = 1e9; for (const s of list) { const d = (s.p[0] - p[0]) ** 2 + (s.p[1] - p[1]) ** 2 + (s.p[2] - p[2]) ** 2; if (d < bd) { bd = d; best = s; } } return best.v; };
  const weightsOf = (v) => { const m = new Map(); for (let c = 0; c < 4; c++) if (w.jw[v * 4 + c] > 0) m.set(w.ji[v * 4 + c], (m.get(w.ji[v * 4 + c]) ?? 0) + w.jw[v * 4 + c]); return m; };
  /** hips at the top; further down each side goes with its leg, thigh above the knee and shin below it, so the cloth is always round the leg */
  const skirtWeights = (p) => {
    const [x, y] = p, out = new Map(), put = (j, v) => { if (v > 0.001) out.set(j, (out.get(j) ?? 0) + v); };
    if (y > hipY + 0.05) { const up = ss(hipY + 0.05, waist, y); put(1, 1 - up * 0.5); put(2, up * 0.5); return out; }
    const k = ss(hipY + 0.05, hipY - 0.17, y) * 0.96, left = ss(0.085, -0.085, x), shin = ss(kneeY + 0.07, kneeY - 0.07, y) * 0.97;
    put(1, 1 - k);
    for (const [thigh, knee, side] of [[8, 9, left], [10, 11, 1 - left]]) { put(thigh, k * side * (1 - shin)); put(knee, k * side * shin); }
    return out;
  };

  let V, Wt, F;
  const point = (p, wm) => { V.push(p); Wt.push(wm); return V.length - 1; };
  const tri = (ids, uvs) => { const [a, b, c] = ids.map((i) => V[i]); if (Math.hypot(...cross(sub(b, a), sub(c, a))) > 1e-9) F.push({ ids, uvs }); };
  const strip = (r0, r1, u0, u1, out, closed = false) => {
    const N = r0.length; let score = 0; const quads = [];
    for (let c = 0; c < N - (closed ? 0 : 1); c++) {
      const d = (c + 1) % N, ids = [r0[c], r1[c], r1[d], r0[d]], uvs = [u0(c), u1(c), u1(c + 1), u0(c + 1)], p = ids.map((i) => V[i]), mid = [0, 1, 2].map((k) => (p[0][k] + p[1][k] + p[2][k] + p[3][k]) / 4);
      score += dot(cross(sub(p[2], p[0]), sub(p[3], p[1])), out(mid)); quads.push({ ids, uvs });
    }
    for (const { ids, uvs } of quads) for (const t of [[0, 1, 2], [0, 2, 3]]) { const f = score < 0 ? [t[0], t[2], t[1]] : t; tri(f.map((i) => ids[i]), f.map((i) => uvs[i])); }
  };
  const idx = [];
  const uvOf = (key, u, v) => { const [x0, y0, x1, y1] = SW[key], [rx, ry, rw, rh] = rect; return [(rx + (mix(x0, x1, clamp(u)) / TW) * rw) / AW, (ry + (mix(y0, y1, clamp(v)) / TH) * rh) / AH]; };
  const emit = () => {
    const N = V.map(() => [0, 0, 0]); for (const { ids } of F) { const [a, b, c] = ids.map((i) => V[i]), n = cross(sub(b, a), sub(c, a)); for (const i of ids) for (let k = 0; k < 3; k++) N[i][k] += n[k]; }
    const seen = new Map();
    for (const { ids, uvs } of F) for (let c = 0; c < 3; c++) {
      const i = ids[c], [key, u, v] = uvs[c], id = `${i},${key},${u.toFixed(4)},${v.toFixed(4)}`; let j = seen.get(id);
      if (j === undefined) {
        j = w.pos.length / 3; seen.set(id, j);
        const best = [...Wt[i].entries()].sort((a, b) => b[1] - a[1]).slice(0, 4), tot = best.reduce((s, e) => s + e[1], 0) || 1;
        w.pos.push(...V[i]); w.nor.push(...unit(N[i])); w.uv.push(...uvOf(key, u, v)); w.fi.push(null);
        for (let q = 0; q < 4; q++) { w.ji.push(best[q]?.[0] ?? 0); w.jw.push((best[q]?.[1] ?? 0) / tot); }
      }
      idx.push(j);
    }
    V = []; Wt = []; F = [];
  };

  const headSamples = samples.filter((q) => q.head), czH = LEye.z + 0.092;
  const headS = headSamples.map((q) => ({ a: Math.atan2(q.p[0], -(q.p[2] - czH)), y: q.p[1], r: Math.hypot(q.p[0], q.p[2] - czH) }));
  const surf = (a, y) => { let r = 0; for (const q of headS) { let d = Math.abs(q.a - a); if (d > Math.PI) d = 2 * Math.PI - d; if (Math.abs(q.y - y) < 0.012 && d < 0.22) r = Math.max(r, q.r); } return r; };
  // a plain skull: half widths across and fore and aft, and the top of the head above the eyes
  const skull = { cy: eyeY + 0.012, cz: czH, rx: 0.079, ry: 0.106, rz: 0.097, top: eyeY + 0.118 };
  skull.r = (a, y) => { const k = Math.sqrt(Math.max(0, 1 - ((y - skull.cy) / skull.ry) ** 2)), low = Math.max(k, y < skull.cy ? 0.86 : 0); return low / Math.hypot(Math.sin(a) / skull.rx, Math.cos(a) / skull.rz); };
  const around = (a, r, y) => [Math.sin(a) * r, y, czH - Math.cos(a) * r];

  const build = (res) => {
    idx.length = 0; V = []; Wt = []; F = [];
    // ---- the skirt, from the waist to mid-calf, in one with a narrow waistband
    const n = res.around;
    const ys = Array.from({ length: res.down + 1 }, (_, i) => mix(waist + 0.02, hem, Math.pow(i / res.down, 0.92)));
    const rows = ys.map((y) => Array.from({ length: n }, (_, j) => { const p = skirtPt((j / n) * 2 * Math.PI, y); return point(p, skirtWeights(p)); }));
    for (let i = 0; i < res.down; i++) strip(rows[i], rows[i + 1], (j) => ['skirt', j / n, i / res.down], (j) => ['skirt', j / n, (i + 1) / res.down], (p) => [p[0], 0, p[2] - zc], true);
    // the waist closed to the body
    const lip = rows[0].map((i) => point([V[i][0] * 0.86, V[i][1] + 0.008, zc + (V[i][2] - zc) * 0.86], Wt[i]));
    strip(lip, rows[0], () => ['skirt', 0.5, 0.01], () => ['skirt', 0.5, 0.02], () => [0, 1, 0], true);
    // the lining, the cloth's own dark tone, from the hips to the hem: nothing pale seen under the hem when a leg swings back
    if (res.inner) {
      const low = rows.filter((r) => V[r[0]][1] < hipY + 0.04).map((r) => r.map((i) => point([V[i][0] * 0.975, V[i][1], zc + (V[i][2] - zc) * 0.975], Wt[i])));
      for (let i = 0; i < low.length - 1; i++) strip(low[i], low[i + 1], () => ['inner', 0.5, 0.5], () => ['inner', 0.5, 0.6], (p) => [-p[0], 0, zc - p[2]], true);
    }
    // ---- HASIDIC3: the join at the waist: the cardigan's or jacket's hem lies over the top of the skirt; without one, a thin belt of the dress
    {
      const open = C.over === 'cardigan', key = C.over ? 'over' : 'belt', m = res.around > 8 ? Math.max(n, 12) : 8;
      const [hi, lo, out] = C.over === 'jacket' ? [waist + 0.05, waist - 0.07, 0.006] : C.over ? [waist + 0.05, waist - 0.05, 0.004] : [waist + 0.028, waist - 0.004, 0.003];
      const bandY = res.around > 8 ? [hi, (hi + lo) / 2, lo] : [hi, lo], th = Array.from({ length: m + 1 }, (_, j) => (open ? mix(0.26, 2 * Math.PI - 0.26, j / m) : (j / m) * 2 * Math.PI));
      const bandRows = bandY.map((y, i) => th.slice(0, open ? m + 1 : m).map((a) => { const r = fitted(a, y) + (i === 0 ? 0.0015 : i === 1 ? out + 0.004 : out + 0.001); const p = [Math.sin(a) * r, y, zc - Math.cos(a) * r]; return point(p, skirtWeights(p)); }));
      for (let i = 0; i < bandY.length - 1; i++) strip(bandRows[i], bandRows[i + 1], (j) => [key, j / m, i / 2], (j) => [key, j / m, (i + 1) / 2], (p) => [p[0], 0, p[2] - zc], !open);
    }
    emit();
    // ---- HASIDIC3: the ankle in dark tights, smooth into a low flat shoe
    {
      const [ns, na] = res.foot;
      for (const f of feet) {
        const weights = (p) => weightsOf(nearest(p, f.skin)), len = f.heel - f.toe;
        const put = (p) => point(p, weights(p));
        // the ankle: a plain tube from under the calf down into the shoe
        const tube = (res.around > 8 ? [CUT + 0.095, CUT + 0.01, 0.125, 0.085, 0.045] : [CUT + 0.095, 0.045]).map((y, i, all) => {
          const r = y > CUT ? (y > CUT + 0.05 ? 0.047 : 0.045) : y > 0.1 ? 0.037 : y > 0.06 ? 0.033 : 0.031, c = axis(f.side, Math.max(y, f.ankle[1]));
          return Array.from({ length: na }, (_, j) => { const a = (j / na) * 2 * Math.PI; return put([c[0] + Math.sin(a) * r, y, c[2] - Math.cos(a) * r * 1.08]); });
        });
        for (let i = 0; i < tube.length - 1; i++) strip(tube[i], tube[i + 1], () => ['tights', 0.2, 0.2], () => ['tights', 0.8, 0.8], (p) => [p[0] - f.x, 0, p[2] - f.ankle[2]], true);
        // the shoe: flat sole, rounded toe, low vamp, a little higher round the heel; t runs heel to toe
        const W = [[0, 0.022, 0.052], [0.1, 0.035, 0.068], [0.3, 0.038, 0.064], [0.5, 0.041, 0.048], [0.68, 0.044, 0.038], [0.85, 0.04, 0.032], [0.95, 0.029, 0.026], [1, 0.012, 0.014]];
        const at = (t) => { let k = 0; while (k < W.length - 2 && W[k + 1][0] < t) k++; const u = clamp((t - W[k][0]) / (W[k + 1][0] - W[k][0])); return [mix(W[k][1], W[k + 1][1], u), mix(W[k][2], W[k + 1][2], u)]; };
        const rings = Array.from({ length: ns + 1 }, (_, i) => {
          const t = i / ns, [hw, h] = at(t), z = f.heel - len * t, x = mix(f.ankle[0], f.x, t);
          return Array.from({ length: na }, (_, j) => { const a = (j / na) * 2 * Math.PI, s = Math.sin(a), c = Math.cos(a); return put([x + Math.sign(c) * Math.pow(Math.abs(c), 0.7) * hw, f.floor + (s > 0 ? Math.pow(s, 0.6) * h + 0.008 * (1 - s) : 0.008 * (1 + s)), z]); });
        });
        const mid = (i) => { const z = f.heel - len * (i / ns); return [mix(f.ankle[0], f.x, i / ns), f.floor + 0.012, z]; };
        for (let i = 0; i < ns; i++) strip(rings[i], rings[i + 1], (j) => ['shoe', j / na, i / ns], (j) => ['shoe', j / na, (i + 1) / ns], (p) => sub(p, mid(i + 0.5)), true);
        for (const [ring, dir, i] of [[rings[0], 1, 0], [rings[ns], -1, ns]]) {
          const c = put(mid(i));
          for (let j = 0; j < na; j++) { const t = [c, ring[j], ring[(j + 1) % na]], [a, b, d] = t.map((k) => V[k]); tri(cross(sub(b, a), sub(d, a))[2] * dir < 0 ? [c, t[2], t[1]] : t, [['shoe', 0.5, 0.9], ['shoe', 0.3, 0.95], ['shoe', 0.7, 0.95]]); }
        }
      }
      emit();
    }
    // ---- HASIDIC3: a tichel close to the head, covering all the hair and tied at the nape; or a small pillbox set back on the wig
    if (C.cover === 'scarf') {
      const [na, ny] = res.cover, headW = () => new Map([[3, 1]]);
      // its edge by the angle from the face: the hairline in front, over the tops of the ears, low on the nape
      const edge = (a) => { const b = Math.abs(Math.atan2(Math.sin(a), Math.cos(a))); return b < 0.9 ? mix(eyeY + 0.050, eyeY + 0.016, ss(0.3, 0.9, b)) : b < 1.7 ? mix(eyeY + 0.016, eyeY - 0.022, ss(0.9, 1.7, b)) : mix(eyeY - 0.022, eyeY - 0.07, ss(1.7, 2.8, b)); };
      const rings = Array.from({ length: ny }, (_, i) => Array.from({ length: na }, (_, j) => {
        const a = (j / na) * 2 * Math.PI, t = i / ny, e = edge(a), y = mix(e, skull.top, Math.sin((t * Math.PI) / 2));
        const fit = skull.r(a, y), under = surf(a, y);
        return point(around(a, Math.min(fit + 0.009, Math.max(fit, under) + (i === 0 ? 0.0025 : 0.0045)), y), headW());
      }));
      for (let i = 0; i < ny - 1; i++) strip(rings[i], rings[i + 1], (j) => ['cover', j / na, 1 - i / ny], (j) => ['cover', j / na, 1 - (i + 1) / ny], (p) => [p[0], p[1] - eyeY, p[2] - czH], true);
      const crown = point([0, skull.top + 0.003, skull.cz], headW()), last = rings[ny - 1];
      for (let j = 0; j < na; j++) { const f = [crown, last[j], last[(j + 1) % na]], [a, b, c] = f.map((i) => V[i]); tri(cross(sub(b, a), sub(c, a))[1] < 0 ? [crown, f[2], f[1]] : f, [['cover', 0.5, 0.05], ['cover', 0.2, 0.2], ['cover', 0.8, 0.2]]); }
      // the knot at the nape and two flat ends hanging from it
      const y = edge(Math.PI) + 0.012, c = around(Math.PI, skull.r(Math.PI, y) + 0.012, y), m = na > 10 ? 6 : 4;
      const knot = [[0.014, 0.008], [0.004, 0.017], [-0.012, 0.013]].map(([dy, rr]) => Array.from({ length: m }, (_, j) => { const a = (j / m) * 2 * Math.PI; return point([c[0] + Math.sin(a) * rr * 1.5, c[1] + dy, c[2] + Math.cos(a) * rr * 0.75], headW()); }));
      for (let i = 0; i < 2; i++) strip(knot[i], knot[i + 1], (j) => ['cover', j / m, i / 3], (j) => ['cover', j / m, (i + 1) / 3], (p) => [p[0] - c[0], 0, p[2] - c[2]], true);
      for (const sx of [-1, 1]) {
        const end = [[0.006, -0.006, 0.0], [0.016, -0.05, 0.004], [0.022, -0.085, 0.0]].map(([dx, dy, dz]) => [-0.011, 0.011].map((w2) => point([c[0] + sx * dx + w2, c[1] + dy, c[2] + dz + 0.004], headW())));
        for (let i = 0; i < 2; i++) for (const face of [1, -1]) strip(end[i], end[i + 1], () => ['cover', 0.2, 0.3 + i * 0.3], () => ['cover', 0.6, 0.6 + i * 0.3], () => [0, 0, face]);
      }
      emit();
    }
    if (C.cover === 'hat') {
      const na = res.cover[0], headW = () => new Map([[3, 1]]);
      // a pillbox: straight low sides, a flat top; behind the crown and tipped back
      const cz = czH + 0.022, tip = 0.3;
      let crownY = 0; for (const q of [...used(['head']), ...used(['opacity'])]) { const p = P(q); if (Math.hypot(p[0], p[2] - cz) < 0.035) crownY = Math.max(crownY, p[1]); }
      const base = crownY - 0.028;
      const at = (a, r, h) => { const x = Math.sin(a) * r, z = -Math.cos(a) * r * 1.08; return [x, base + h * Math.cos(tip) - z * Math.sin(tip), cz + z * Math.cos(tip) + h * Math.sin(tip)]; };
      const rings = [[0.064, -0.006], [0.063, 0.022], [0.054, 0.034], [0.03, 0.037]].map(([r, h]) => Array.from({ length: na }, (_, j) => point(at((j / na) * 2 * Math.PI, r, h), headW())));
      for (let i = 0; i < 3; i++) strip(rings[i], rings[i + 1], (j) => ['cover', j / na, 1 - i / 4], (j) => ['cover', j / na, 1 - (i + 1) / 4], (p) => [p[0], p[1] - base, p[2] - cz], true);
      const top = point(at(0, 0, 0.037), headW()), last = rings[3];
      for (let j = 0; j < na; j++) { const f = [top, last[j], last[(j + 1) % na]], [a, b, c] = f.map((i) => V[i]); tri(cross(sub(b, a), sub(c, a))[1] < 0 ? [top, f[2], f[1]] : f, [['cover', 0.5, 0.05], ['cover', 0.2, 0.2], ['cover', 0.8, 0.2]]); }
      emit();
    }
    // ---- a bag on a long strap, at the back of one hip
    if (C.bag && res.around > 8) {
      const at = (x, y, z, j = 1) => point([x, y, z], new Map([[j, 1]]));
      const th = Math.PI * 0.68, r = radius(th, hipY) + 0.035, cx = Math.sin(th) * r, cz = zc - Math.cos(th) * r;
      const box = (y, hx, hz) => [[-hx, -hz], [hx, -hz], [hx, hz], [-hx, hz]].map(([a, b]) => at(cx + a, y, cz + b));
      const layers = [box(hipY + 0.07, 0.055, 0.016), box(hipY + 0.045, 0.075, 0.032), box(hipY - 0.06, 0.08, 0.034), box(hipY - 0.075, 0.062, 0.022)];
      for (let i = 0; i < layers.length - 1; i++) strip(layers[i], layers[i + 1], (j) => ['bag', j / 4, i / 3], (j) => ['bag', j / 4, (i + 1) / 3], (p) => [p[0] - cx, 0, p[2] - cz], true);
      for (const [l, up] of [[layers[0], 1], [layers[3], -1]]) strip([l[0], l[1]], [l[3], l[2]], () => ['bag', 0.2, 0.1], () => ['bag', 0.8, 0.2], () => [0, up, 0]);
      // the strap: up the back to the shoulder and a little over it
      const back = (y) => { let z = -1; for (const s of samples) if (!s.head && s.arm < 0.3 && Math.abs(s.p[1] - y) < 0.025 && Math.abs(s.p[0] - 0.09) < 0.035) z = Math.max(z, s.p[2]); return z; };
      const path = [[cx, hipY + 0.07, cz + 0.01]];
      for (const f of [0.3, 0.6, 0.85, 1]) { const y = mix(hipY + 0.07, S[4].y + 0.01, f); path.push([mix(cx, 0.095, f), y, Math.max(back(y), zc) + 0.014 + (C.over === 'jacket' ? 0.008 : 0)]); }
      let ty = S[4].y; for (const s of samples) if (!s.head && s.arm < 0.5 && Math.abs(s.p[0] - 0.095) < 0.03 && Math.abs(s.p[2] - zc) < 0.04 && s.p[1] > ty) ty = s.p[1];
      path.push([0.095, ty + 0.012, zc]);
      const side = path.map((p) => [-0.011, 0.011].map((dx) => { const q = [p[0] + dx, p[1], p[2]]; return point(q, weightsOf(nearest(q, trunkAll))); }));
      for (let i = 0; i < path.length - 1; i++) strip(side[i], side[i + 1], () => ['bag', 0.1, 0.6], () => ['bag', 0.9, 0.7], (p) => [0, p[1] > S[4].y ? 1 : 0, p[2] - zc]);
      emit();
    }
    return idx.slice();
  };
  const trunkAll = samples.filter((s) => !s.head && s.arm < 0.3);
  // the hair under a scarf is pulled in to the skull: nothing above or behind it shows through
  if (C.cover === 'scarf') for (const i of used(['head'])) {
    const [x, y, z] = P(i), dz = z - czH, a = Math.atan2(x, -dz), back = Math.abs(a);
    const covered = y > (back < 0.9 ? eyeY + 0.048 : back < 1.7 ? eyeY - 0.008 : eyeY - 0.055);
    if (!covered) continue;
    const ny = Math.min(y, skull.top - 0.004), r = Math.hypot(x, dz) || 1e-6, max = skull.r(a, ny) - 0.001;
    if (r > max || ny !== y) setP(i, [x * Math.min(1, max / r), ny, czH + dz * Math.min(1, max / r)]);
  }
  const levels = { close: build(RES.close), mid: build(RES.mid), lean: build(RES.lean), far: build(RES.far) };
  if (process.env.HASIDIC_LOG) console.log('kit triangles', Object.entries(levels).map(([k, v]) => `${k} ${v.length / 3}`).join(', '));
  return levels;
}
