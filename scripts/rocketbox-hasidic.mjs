// HASIDIC: the dress of the Hasidic neighbours, built at bake time (docs/swarm/tasks/HASIDIC.md). A cast entry with `"kit": "hasidic"` gets it:
// one kit for every man, fitted to each body: black wide-brim hat with a low round crown, white shirt buttoned with no tie, a long black coat to
// the knee, black trousers and shoes, sidelocks, a full beard (the colour is the entry's `beard`), glasses where the entry says `glasses`.
// The geometry's scaffolding is that of rocketbox-mcbibbims.mjs. Every shape and picture here is made by this code; no lettering anywhere.
import { raster } from './rocketbox-paint.mjs';

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;
const noise = (i, j) => { const s = Math.sin(i * 12.9898 + j * 78.233) * 43758.5453; return s - Math.floor(s); };
const smoothNoise = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, f = (t) => t * t * (3 - 2 * t); return mix(mix(noise(i, j), noise(i + 1, j), f(u)), mix(noise(i, j + 1), noise(i + 1, j + 1), f(u)), f(v)); };
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));

/** spreads repainted texels a few pixels past their island, so no old colour shows along a seam */
function bleed(data, isl, n, painted, rounds = 6) {
  let edge = []; const done = Uint8Array.from(isl, (i) => (i >= 0 ? 1 : 0));
  for (let t = 0; t < n * n; t++) if (painted[t]) edge.push(t);
  for (let r = 0; r < rounds; r++) {
    const next = [];
    for (const t of edge) for (const d of [-1, 1, -n, n]) { const q = t + d; if (q < 0 || q >= n * n || done[q]) continue; done[q] = 1; next.push(q); for (let c = 0; c < 3; c++) data[q * 4 + c] = data[t * 4 + c]; }
    edge = next;
  }
}

/** how grey a strand is here: whole locks turn, `share` of them */
const greyAt = (x, y, share) => (share <= 0 ? 0 : ss(1 - share - 0.12, 1 - share + 0.12, 0.25 + 0.5 * smoothNoise(x, y) + 0.5 * (noise(Math.floor(x), 7) - 0.25)));
/** the lower edge of the hair on the face: the cheek line, by how far to the side (ax, metres) */
const cheekLine = (ax, eyeY, mouthY) => mix(mouthY - 0.006, eyeY - 0.022, ss(0.026, 0.074, ax));

export function paintHasidic(pictures, prims, uvPos, { face, jointPos, wrists, C }) {
  const { LEye, REye, MNose, MBottomLip } = face, eyeY = LEye.y, mouthY = MBottomLip.y + 0.006, chinY = eyeY - 0.118;
  const hair = hex(C.beard), grey = C.greying ?? 0;
  const strand = (x, y) => { const g = smoothNoise(x / 1.4, y / 5), s = noise(x, y >> 2); const k = 0.7 + 0.6 * g + 0.2 * (s - 0.5); const w = greyAt(x / 2, y / 6, grey); return hair.map((c) => mix(c, 172, w) * k); };
  // ---- head: the face stays the photograph's own; the beard's ground and short dark hair under the hat are painted on
  {
    const n = pictures.head.width, d = pictures.head.data, H = raster(prims.get('head'), uvPos.head, n), painted = new Uint8Array(n * n);
    const put = (t, col, a) => { for (let c = 0; c < 3; c++) d[t * 4 + c] = Math.round(clamp(mix(d[t * 4 + c], col[c], a), 0, 255)); painted[t] = 1; };
    const inner = (t) => (t % n) / n < 0.232 && ((t / n) | 0) / n > 0.6;      // the mouth, teeth and eyeballs of the picture
    for (let t = 0; t < n * n; t++) {
      if (H.isl[t] < 0 || inner(t)) continue;
      const x = H.P[t * 3], y = H.P[t * 3 + 1], z = H.P[t * 3 + 2], ax = Math.abs(x);
      if (Math.min(Math.hypot(x - LEye.x, y - LEye.y, z - LEye.z), Math.hypot(x - REye.x, y - REye.y, z - REye.z)) < 0.028) continue;
      const g = (noise(t % n, (t / n) | 0) - 0.5) * 0.006;
      const col = strand(t % n, (t / n) | 0);
      const ear = ax > 0.071 && y < eyeY - 0.008 && y > eyeY - 0.046 && z > LEye.z + 0.07 && z < LEye.z + 0.112;
      const crown = ss(eyeY + 0.040, eyeY + 0.050, y), back = ss(LEye.z + 0.105, LEye.z + 0.122, z) * ss(eyeY - 0.055, eyeY - 0.03, y);
      const side = ss(LEye.z + 0.055, LEye.z + 0.07, z) * ss(eyeY - 0.004, eyeY + 0.01, y) * ss(0.05, 0.062, ax);
      const short = ear ? 0 : Math.max(crown, back, side);
      if (short > 0) put(t, col.map((v) => v * 0.8), short * 0.96);
      const lips = Math.hypot(x * 0.5, (y - mouthY) * 1.5, (z - MBottomLip.z) * 0.8) < 0.0125;
      if (!lips && z < LEye.z + 0.095 && y > chinY - 0.075) {
        const edge = cheekLine(ax, eyeY, mouthY) + g * 2.2 + (smoothNoise(x * 300, y * 300) - 0.5) * 0.008, cheek = ss(edge + 0.008, edge - 0.016, y) * (0.55 + 0.45 * ss(edge, edge - 0.03, y)) * (0.75 + 0.25 * noise((t % n) >> 1, ((t / n) | 0) >> 1));
        const mou = ss(1.3, 0.8, Math.hypot(ax / 0.032, (y + ax * ax * 8 - mouthY - 0.011) / 0.0075));
        const a = Math.max(cheek, mou);
        if (a > 0) put(t, col, a * 0.82);
      }
    }
    bleed(d, H.isl, n, painted);
  }
  // ---- body: white shirt above the waist, black trousers, black shoes; hands and neck stay the person's own
  {
    const n = pictures.body.width, d = pictures.body.data, B = raster(prims.get('body'), uvPos.body, n), painted = new Uint8Array(n * n);
    const hipY = jointPos[8].y, neckY = jointPos[3].y;
    const set = (t, r, g, b) => { d[t * 4] = clamp(r, 0, 255); d[t * 4 + 1] = clamp(g, 0, 255); d[t * 4 + 2] = clamp(b, 0, 255); painted[t] = 1; };
    for (let t = 0; t < n * n; t++) {
      if (B.isl[t] < 0) continue;
      const x = B.P[t * 3], y = B.P[t * 3 + 1], z = B.P[t * 3 + 2], bone = B.bone[t];
      const r = d[t * 4], g = d[t * 4 + 1], b = d[t * 4 + 2], lum = 0.3 * r + 0.59 * g + 0.11 * b;
      const isArm = bone >= 4 && bone <= 7, skin = r > g * 1.08 && r < g * 2.1 && g > b;
      if (bone === 5 || bone === 7) {
        const w = wrists.find((e) => Math.sign(e.at.x) === Math.sign(x)), al = (x - w.at.x) * w.dir.x + (y - w.at.y) * w.dir.y + (z - w.at.z) * w.dir.z;
        if (al > -0.005 && skin) continue;
      }
      if (y < 0.095 && bone >= 8) { const k = 12 + lum * 0.12; set(t, k, k, k * 1.04); continue; }      // plain black shoes
      if (!isArm && y < hipY + 0.07) {
        const th = Math.atan2(Math.abs(x) - 0.1, -z);
        const k = 20 + (y < hipY - 0.3 ? (noise(t % n, (t / n) | 0) - 0.5) * 3 + (smoothNoise(th * 5, y * 6) - 0.5) * 6 : 0);
        set(t, k, k, k * 1.05); continue; }
      if (y > neckY - 0.01 && !isArm && skin) continue;      // the neck
      if (y > neckY + 0.02 && !isArm) continue;
      // the white shirt: soft folds, a placket with small buttons
      if (C.hood && !isArm && z > jointPos[3].z + 0.015 && y > neckY - 0.12) { set(t, 16, 16, 18); continue; }
      if (isArm || z > jointPos[2].z || Math.abs(x) > 0.09) { set(t, 212, 212, 215); continue; }      // under the coat: flat
      if (C.waistcoat && !isArm && z < jointPos[2].z && y < jointPos[4].y - 0.115 + Math.abs(x) * 0.9) { const v = Math.abs(x) < 0.006 && Math.abs(((y - neckY) / 0.055 % 1 + 1) % 1 - 0.5) < 0.09 ? 70 : 21 + (noise(t % n, (t / n) | 0) - 0.5) * 4; set(t, v, v, v * 1.08); continue; }
      let k = 216 + (noise(t % n, (t / n) | 0) - 0.5) * 3 + (smoothNoise(x * 16, y * 9) - 0.5) * 7;
      if (!isArm && z < jointPos[2].z) { if (Math.abs(Math.abs(x) - 0.014) < 0.0015) k -= 30; if (Math.abs(x) < 0.005 && Math.abs(((y - neckY) / 0.07 % 1 + 1) % 1 - 0.5) < 0.06) k = 120; }
      set(t, k, k, k * 1.02);
    }
    bleed(d, B.isl, n, painted);
  }
  pictures.tools = swatches(hair, grey, C.sparse ?? 0);
}

// ---------------------------------------------------------------- the kit's own picture: 256 x 384 in the atlas's free corner
const TW = 256, TH = 384;
const SW = { coat: [2, 2, 126, 150], sleeve: [130, 2, 254, 100], flap: [130, 104, 254, 150], beard: [2, 156, 254, 300], lock: [2, 306, 60, 382], dark: [64, 306, 100, 340], felt: [104, 306, 152, 354], band: [156, 306, 204, 340], frame: [208, 306, 254, 340], button: [64, 346, 100, 382], shirt: [156, 346, 204, 382] };
function swatches(hair, grey, sparse) {
  const data = new Uint8Array(TW * TH * 4).fill(255);
  const fill = (key, fn) => { const [x0, y0, x1, y1] = SW[key]; for (let y = y0 - 2; y < y1 + 2; y++) for (let x = x0 - 2; x < x1 + 2; x++) { if (x < 0 || y < 0 || x >= TW || y >= TH) continue; const c = fn(clamp((x - x0) / (x1 - x0)), clamp((y - y0) / (y1 - y0)), x, y); data.set([clamp(c[0], 0, 255), clamp(c[1], 0, 255), clamp(c[2], 0, 255), c[3] ?? 255], (y * TW + x) * 4); } };
  const cloth = (k, x, y) => { const v = 24 * k * (1 + (noise(x, y) - 0.5) * 0.12 + (((x + y) & 3) < 2 ? 0.02 : -0.02)); return [v, v, v * 1.07]; };
  fill('coat', (u, v, x, y) => {
    const th = u * 2 * Math.PI;
    let k = 1 + 0.16 * Math.sin(th * 9 + Math.sin(v * 8) * 1.3) * ss(0.56, 0.9, v) - 0.2 * ss(0.13, 0.2, v) * ss(0.34, 0.2, v) * Math.abs(Math.sin(th));
    k *= 1 + 0.35 * ss(0.2, 0.02, v);
    for (const s of [0.27, 0.5, 0.73]) if (v > 0.16 && Math.abs((u - s) * 122) < 0.7) k *= 0.62;
    return cloth(k, x, y);
  });
  fill('sleeve', (u, v, x, y) => cloth((1 + 0.1 * Math.sin(v * 55 + Math.sin(u * 12)) * ss(0.36, 0.55, v) * ss(0.72, 0.56, v)) * (1 + 0.25 * ss(0.25, 0.02, v)), x, y));
  fill('flap', (u, v, x, y) => cloth(v > 0.88 || u < 0.05 || u > 0.95 ? 0.7 : 1.55 - 0.3 * v, x, y));
  fill('dark', (u, v, x, y) => cloth(0.6, x, y));
  // hair in strands running down: lighter and darker locks, grey ones by the person's share
  const strands = (u, v, x, y) => {
    const wave = Math.sin(y / 7 + Math.floor(x / 3) * 1.7) * 1.6;
    const s = noise(Math.round(x + wave), Math.floor(y / 9 + noise(Math.round(x + wave), 3) * 4));
    const lock = smoothNoise((x + wave) / 4.5, y / 26);
    const k = 0.55 + 0.5 * s + 0.65 * lock;
    const w = greyAt((x + wave) / 3, y / 30, grey);
    return hair.map((c) => mix(c, 178, w) * k);
  };
  // the beard's picture ends in strands: cut-out tips along the lower edge, a thin ragged top and sides; a sparse one is open all over
  fill('beard', (u, v, x, y) => {
    const tip = 0.74 + 0.2 * smoothNoise(x / 3.1, 3.7) + 0.09 * noise(x >> 1, 11);
    const cut = v > tip || (v < 0.07 && noise(x >> 1, y >> 1) > 0.35 + v * 9) || (Math.min(u, 1 - u) < 0.035 && noise(x, y >> 2) > 0.5) || (sparse && noise(x >> 1, y >> 2) < sparse * (0.6 + v));
    return [...strands(u, v, x, y), cut ? 0 : 255];
  });
  fill('lock', strands);
  fill('felt', (u, v, x, y) => { const k = 1 + (noise(x, y) - 0.5) * 0.14 + (smoothNoise(x / 9, y / 9) - 0.5) * 0.14; return [23 * k, 22 * k, 23 * k]; });
  fill('band', (u, v, x) => { const k = 1 + Math.sin(x * 2.2) * 0.14 + 0.25 * ss(0.15, 0, v); return [15 * k, 15 * k, 17 * k]; });
  fill('frame', (u, v) => { const k = 0.9 + 1.1 * ss(0.35, 0, v); return [30 * k, 24 * k, 20 * k]; });
  fill('button', (u, v) => { const d = Math.hypot(u - 0.35, v - 0.35), g = 80 * ss(0.3, 0.05, d); return [22 + g, 22 + g, 25 + g]; });
  fill('shirt', (u, v) => { const k = v > 0.85 || u > 0.93 || u < 0.07 ? 180 : 226; return [k, k, k * 1.02]; });
  return { width: TW, height: TH, data };
}

// ---------------------------------------------------------------- the added geometry
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const lerp3 = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = (a) => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

/** convex hull of [x, z] points */
function hull(pts) {
  const p = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]); if (p.length < 3) return p;
  const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), half = (list) => { const h = []; for (const q of list) { while (h.length > 1 && cr(h[h.length - 2], h[h.length - 1], q) <= 0) h.pop(); h.push(q); } h.pop(); return h; };
  return [...half(p), ...half(p.slice().reverse())];
}
/** how far the hull reaches from (cx, cz) along (dx, dz) */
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

/**
 * The coat by level: `front`, `hole`, `back` are columns (quads) from an edge to the armhole, across it, and across the back;
 * `neck` rows lie between the collar and the shoulder's edge, `pit` rows are the armhole's height, `down` rows fall to the hem.
 */
const RES = {
  close: { front: 4, hole: 3, back: 6, neck: 2, pit: 2, down: 8, rings: [0.1, 0.24, 0.4, 0.49, 0.58, 0.74, 0.88, 0.97], hat: 14, lens: 12, small: true, lining: false, beard: [20, 8], lock: [12, 5] },
  mid: { front: 3, hole: 2, back: 5, neck: 2, pit: 2, down: 5, rings: [0.14, 0.36, 0.5, 0.66, 0.97], hat: 10, lens: 8, small: false, lining: false, beard: [10, 4], lock: [3, 3] },
  lean: { front: 2, hole: 1, back: 4, neck: 1, pit: 1, down: 4, rings: [0.5, 0.97], hat: 8, lens: 4, small: false, lining: false, bare: true, flat: true, beard: [8, 3], lock: [2, 3] },      // the middle level of the half-size set
  far: { front: 1, hole: 1, back: 2, neck: 1, pit: 1, down: 2, rings: [0.97], hat: 5, lens: 4, small: false, lining: false, bare: true, flat: true, beard: [4, 2], lock: null },
};

/**
 * `w` is the welded vertex list (positions posed to our rest, the eyes of `face` in the same space), `part` the triangles by picture.
 * Shapes the head and the trousers under the clothes, takes away what the hat and coat cover and returns the kit's triangles for each
 * level; vertices are appended to `w`.
 */
export function hasidicKit(w, part, { face, jointPos, rect, atlas, C }) {
  const [AW, AH] = atlas, { LEye, REye, MNose, MBottomLip } = face, eyeY = LEye.y, mouthY = MBottomLip.y + 0.006, chinY = eyeY - 0.118;
  const P = (i) => [w.pos[i * 3], w.pos[i * 3 + 1], w.pos[i * 3 + 2]];
  const setP = (i, p) => { w.pos[i * 3] = p[0]; w.pos[i * 3 + 1] = p[1]; w.pos[i * 3 + 2] = p[2]; };
  const armW = (i) => { let s = 0; for (let c = 0; c < 4; c++) if (w.ji[i * 4 + c] >= 4 && w.ji[i * 4 + c] <= 7) s += w.jw[i * 4 + c]; return s; };
  const S = jointPos, hipY = S[8].y, kneeY = S[9].y, shY = S[4].y, ankleY = S[12].y;
  const used = (keys) => [...new Set(keys.flatMap((k) => part[k] ?? []))];

  // ---- the head: the knitted cap's thickness is pulled in to the skull (the hat sits over the crown)
  const czHead = LEye.z + 0.090;
  for (const i of used(['head', 'headOut'])) {
    const [x, y, z] = P(i), low = ss(eyeY - 0.005, eyeY - 0.04, y);
    const r = Math.hypot(x / 0.0775, (z - czHead) / (z > czHead ? mix(0.082, 0.064, low) : 0.097));
    const t = Math.max(ss(eyeY - 0.022, eyeY - 0.006, y), ss(czHead - 0.02, czHead + 0.02, z) * ss(eyeY - 0.075, eyeY - 0.05, y));
    if (t <= 0) continue;
    const limit = 1 - 0.28 * ss(eyeY + 0.045, eyeY + 0.12, y);
    if (r > limit) { const k = mix(1, limit / r, t * (y < eyeY + 0.006 && z < LEye.z + 0.066 ? 0 : 1)); setP(i, [x * k, y, czHead + (z - czHead) * k]); }
  }
  // the cap's turned-up rim stood out as a ridge at the back, above the collar: the back of the head and the nape are drawn to one smooth line
  for (const i of used(['head', 'headOut'])) {
    const [x, y, z] = P(i), dy = y - eyeY; if (z < czHead + 0.02 || dy > -0.02 || dy < -0.12) continue;
    const line = mix(0.060, 0.070, ss(-0.055, -0.022, dy)) * Math.sqrt(Math.max(0.35, 1 - (x / 0.085) ** 2));
    if (z - czHead > line) setP(i, [x, y, czHead + line + (z - czHead - line) * 0.08]);
  }
  // ---- the trousers: loose and straight from the thigh down, falling over the shoes
  const legJoints = (s) => (s < 0 ? [S[8], S[9], S[12]] : [S[10], S[11], S[13]]).map((j) => [j.x, j.y, j.z]);
  for (const i of used(['body'])) {
    let lw = 0; for (let c = 0; c < 4; c++) if (w.ji[i * 4 + c] >= 8) lw += w.jw[i * 4 + c];
    const [x, y, z] = P(i); if (lw < 0.35 || y > hipY - 0.06) continue;
    const s = x < 0 ? -1 : 1, [h, k, a] = legJoints(s);
    const c = y > k[1] ? lerp3(k, h, clamp((y - k[1]) / (h[1] - k[1]))) : lerp3(a, k, clamp((y - a[1]) / (k[1] - a[1])));
    if (y < 0.084) { if (y < 0.082) setP(i, [c[0] + (x - c[0]) * 0.95, y * 0.96, c[2] + (z - c[2]) * 0.95]); continue; }
    if (lw > 0 && y < 0.2) continue;      // the ankle and the boot's shaft stay as they are, inside the trouser leg
    const dx = x - c[0], dz = z - c[2], r = Math.hypot(dx, dz) || 1e-6;
    const want = y > k[1] ? mix(0.079, 0.094, clamp((y - k[1]) / 0.3)) : mix(0.074, 0.079, clamp((y - 0.1) / 0.3));
    const nr = mix(r, want + (r - want) * 0.22, ss(hipY - 0.06, hipY - 0.2, y));
    let nx = c[0] + (dx / r) * nr; if (nx * s < 0.004) nx = s * 0.004;
    setP(i, [nx, y, c[2] + (dz / r) * nr]);
  }

  if (C.cuffs) {      // this body's jeans end in a turned-up cuff above the ankle: their lower part is stretched down to the instep (MCBIBBIMS)
    const isJeans = (i) => { const u = w.uv[i * 2] * AW, v = w.uv[i * 2 + 1] * AH; return v < 420 && (u < 318 || u > 708); };
    const legs = used(['body']).filter((i) => isJeans(i) && P(i)[1] < 0.34);
    const low = Math.min(...legs.map((i) => P(i)[1]));
    for (const i of legs) {
      const [x, y, z] = P(i), s = x < 0 ? -1 : 1, [, k, a] = legJoints(s), t = clamp((y - low) / (0.34 - low));
      const c = lerp3(a, k, clamp((y - a[1]) / (k[1] - a[1]))), dx = x - c[0], dz = z - c[2], r = Math.hypot(dx, dz) || 1e-6;
      const floor = dz < 0 ? 0.076 : 0.060, ny = mix(floor, 0.34, t), nr = mix(0.081 + (dz < 0 ? 0.004 : 0), r, ss(0, 0.7, t));
      let nx = c[0] + (dx / r) * nr; if (nx * s < 0.004) nx = s * 0.004;
      setP(i, [nx, ny, c[2] + (dz / r) * nr]);
      for (let q = 0; q < 4; q++) if (w.ji[i * 4 + q] >= 12) w.ji[i * 4 + q] = w.ji[i * 4 + q] === 12 ? 9 : 11;
    }
  }
  if (C.hood) for (const i of used(['body'])) {      // a hood on the source's back would stand out above the collar: drawn in to the neck
    const [x, y, z] = P(i), dz = z - S[3].z; if (armW(i) > 0.2 || y < shY + 0.02 || y > shY + 0.2 || dz < 0 || Math.abs(x) > 0.16) continue;
    const r = Math.hypot(x, dz), most = 0.062; if (r > most) setP(i, [x * most / r, y, S[3].z + dz * most / r]);
  }

  // ---- surface samples of the body and head, with the weights of the nearest corner
  const samples = [];
  for (const key of ['body', 'head']) {
    const I = part[key];
    for (let t = 0; t < I.length; t += 3) for (const [a, b, c] of [[0.34, 0.33, 0.33], [0.8, 0.1, 0.1], [0.1, 0.8, 0.1], [0.1, 0.1, 0.8], [0.5, 0.5, 0], [0, 0.5, 0.5], [0.5, 0, 0.5], [1, 0, 0], [0, 1, 0], [0, 0, 1]]) {
      const v = a >= b && a >= c ? I[t] : b >= c ? I[t + 1] : I[t + 2], A = P(I[t]), B = P(I[t + 1]), C = P(I[t + 2]);
      samples.push({ p: [0, 1, 2].map((k) => A[k] * a + B[k] * b + C[k] * c), v, arm: armW(v), head: key === 'head' });
    }
  }
  const zc = (S[2].z + S[8].z) / 2;
  const trunk = samples.filter((s) => !s.head && s.arm < 0.3);
  const armed = samples.filter((s) => !s.head && s.arm >= 0.4);
  const hem = kneeY - 0.01, pitY = shY - 0.14, top = shY + 0.095;

  // ---- the coat's envelope below the armpit: a hull of the body at each height, hung like cloth
  const NA = 72, NY = 48, dy = (pitY + 0.09 - hem) / (NY - 1), env = [];
  for (let k = 0; k < NY; k++) {
    const y = pitY + 0.09 - k * dy, slab = trunk.filter((s) => Math.abs(s.p[1] - y) < Math.max(0.028, dy) && Math.abs(s.p[0]) < (y > hipY + 0.1 ? 0.175 : 0.24)).map((s) => [s.p[0], s.p[2]]), h = hull(slab);
    env.push(Array.from({ length: NA }, (_, j) => { const th = (j / NA) * 2 * Math.PI; return reach(h, 0, zc, Math.sin(th), -Math.cos(th)); }));
  }
  for (let k = 0; k < NY; k++) {
    const y = pitY + 0.09 - k * dy;
    for (let j = 0; j < NA; j++) {
      const front = Math.max(0, Math.cos((j / NA) * 2 * Math.PI)), belly = (C.belly ?? 0) * Math.pow(front, 1.5) * Math.exp(-(((y - hipY - 0.15) / 0.17) ** 2));
      let r = env[k][j] + 0.015 + 0.007 * ss(shY - 0.2, hipY, y) + (C.girth ?? 0) * ss(shY - 0.02, shY - 0.2, y) + belly;
      if (k && y < shY - 0.2) r = Math.max(r, env[k - 1][j] + (y < hipY ? 0.0017 : -0.004));
      env[k][j] = r;
    }
  }
  for (let pass = 0; pass < 6; pass++) {      // round the hull's corners, around and down
    const o = env.map((r) => r.slice());
    for (let k = 0; k < NY; k++) for (let j = 0; j < NA; j++) {
      const around = (o[k][(j + NA - 2) % NA] + o[k][(j + NA - 1) % NA] + o[k][j] * 2 + o[k][(j + 1) % NA] + o[k][(j + 2) % NA]) / 6;
      env[k][j] = Math.max(o[k][j] - 0.0016, mix(around, (o[Math.max(0, k - 1)][j] + o[Math.min(NY - 1, k + 1)][j]) / 2, 0.4));
    }
  }
  const radius = (th, y) => {
    const fk = clamp((pitY + 0.09 - y) / dy, 0, NY - 1), k = Math.min(NY - 2, Math.floor(fk)), a = ((th / (2 * Math.PI)) * NA + NA * 2) % NA, j = Math.floor(a), t = a - j;
    const at = (kk) => mix(env[kk][j % NA], env[kk][(j + 1) % NA], t);
    return mix(at(k), at(k + 1), fk - k);
  };
  /** how far the front stands open, by height (radians from the middle) */
  // buttoned: open only in the V at the neck, where the white shirt shows; the two fronts barely part below the waist
  const vTop = shY - (C.waistcoat ? 0.15 : 0.06);
  const gap = (y) => (y > vTop ? mix(0.001, C.waistcoat ? 0.22 : 0.2, clamp((y - vTop) / (shY + 0.06 - vTop))) : y > hipY ? 0.001 : mix(0.028, 0.001, ss(hem, hipY, y)));
  const fold = (th, y) => Math.sin(th * 9 + Math.sin(y * 9) * 1.3) * 0.009 * ss(hipY + 0.02, hem + 0.1, y) + Math.sin(y * 95 + Math.sin(th * 3) * 2) * 0.0035 * ss(hipY - 0.02, hipY + 0.07, y) * ss(pitY - 0.03, pitY - 0.12, y);
  const atY = (th, y) => { const r = radius(th, y) + fold(th, y); return [Math.sin(th) * r, y, zc - Math.cos(th) * r]; };

  // ---- the shoulders: from the collar, down a slope, to the edge where the sleeve is set in
  const neckZ = S[3].z - 0.008;
  const neckPt = (th) => { const c = Math.cos(th), r = 1 / Math.hypot(Math.sin(th) / 0.088, c / (c > 0 ? 0.082 : 0.090)); return [Math.sin(th) * r, mix(shY + 0.094, shY + 0.066, ss(-0.2, 1, c)), neckZ - c * r]; };
  const edgePt = (th) => {
    const c = Math.cos(th), si = Math.sin(th), D = radius(c > 0 ? 0 : Math.PI, shY - 0.09) * 0.92, r = 1 / Math.hypot(si / 0.228, c / D);
    return [si * r, shY + 0.028 - (c > 0 ? 0.045 : 0.012) * c * c, zc - c * r];
  };
  const topOf = (x, z) => { let best = -1; for (const s of samples) if (!s.head && s.p[1] > shY - 0.12 && s.p[1] < shY + 0.09 && Math.abs(s.p[0] - x) < 0.022 && Math.abs(s.p[2] - z) < 0.022 && s.p[1] > best) best = s.p[1]; return best; };
  const shoulder = (th, t) => {
    const a = neckPt(th), b = edgePt(th), p = lerp3(a, b, t);
    p[1] = mix(a[1], b[1], Math.pow(t, 1.15));
    if (t > 0 && t < 1) p[1] = Math.max(p[1], topOf(p[0], p[2]) + 0.014);
    return p;
  };

  // ---- weights
  const nearest = (p, list) => { let best = null, bd = 1e9; for (const s of list) { const d = (s.p[0] - p[0]) ** 2 + (s.p[1] - p[1]) ** 2 + (s.p[2] - p[2]) ** 2; if (d < bd) { bd = d; best = s; } } return best.v; };
  const weightsOf = (v) => { const m = new Map(); for (let c = 0; c < 4; c++) if (w.jw[v * 4 + c] > 0) m.set(w.ji[v * 4 + c], (m.get(w.ji[v * 4 + c]) ?? 0) + w.jw[v * 4 + c]); return m; };
  const torso = trunk.filter((s) => s.arm < 0.05), upperAll = samples.filter((s) => !s.head && s.p[1] > pitY - 0.05);
  /** the coat's body: the chest and shoulders with the trunk; the skirt with the hips and, more the lower it hangs, the thigh on its side */
  const bodyWeights = (p) => {
    const y = p[1];
    const upper = () => { const m = weightsOf(nearest([p[0] * 0.85, Math.max(y, hipY + 0.05), zc + (p[2] - zc) * 0.85], y > pitY ? upperAll : torso)); for (const j of [8, 9, 10, 11]) { const x = m.get(j); if (x) { m.set(1, (m.get(1) ?? 0) + x); m.delete(j); } } return m; };
    const t = ss(hipY + 0.09, hipY - 0.04, y);
    const out = new Map();
    if (t < 1) for (const [j, x] of upper()) out.set(j, x * (1 - t));
    if (t > 0) {
      // at the back the cloth hangs more from the hips and shares the legs widely: a narrow split pulled into a flat grey panel in a stride
      const rear = ss(zc - 0.02, zc + 0.08, p[2]), wide = mix(0.085, 0.2, rear);
      const k = ss(hipY + 0.05, hipY - 0.2, y) * mix(0.84, 0.58, rear), left = ss(wide, -wide, p[0]);
      // the back of the hem goes some way with the shin: the trailing leg bends at the knee and came through the cloth at the end of a stride
      const shin = 0 * ss(hem + 0.2, hem, y) * ss(zc - 0.02, zc + 0.07, p[2]);
      out.set(1, (out.get(1) ?? 0) + t * (1 - k));
      for (const [thigh, knee, side] of [[8, 9, left], [10, 11, 1 - left]]) { out.set(thigh, (out.get(thigh) ?? 0) + t * k * side * (1 - shin)); out.set(knee, (out.get(knee) ?? 0) + t * k * side * shin); }
    }
    return out;
  };

  // ---- a mesh builder: points are shared (so normals are smooth and nothing gapes); each triangle's corners carry their own picture place
  let V, Wt, F;
  const point = (p, wm) => { V.push(p); Wt.push(wm); return V.length - 1; };
  const tri = (ids, uvs) => { const [a, b, c] = ids.map((i) => V[i]); if (Math.hypot(...cross(sub(b, a), sub(c, a))) > 1e-9) F.push({ ids, uvs }); };
  /** a strip of quads between two rows of points, wound so that its face looks along `out(mid)` */
  const strip = (r0, r1, u0, u1, out, closed = false) => {
    const C = r0.length;
    let score = 0;
    const quads = [];
    for (let c = 0; c < C - (closed ? 0 : 1); c++) {
      const d = (c + 1) % C, ids = [r0[c], r1[c], r1[d], r0[d]], uvs = [u0(c), u1(c), u1(c + 1), u0(c + 1)];
      const p = ids.map((i) => V[i]), mid = [0, 1, 2].map((k) => (p[0][k] + p[1][k] + p[2][k] + p[3][k]) / 4);
      score += dot(cross(sub(p[2], p[0]), sub(p[3], p[1])), out(mid));
      quads.push({ ids, uvs });
    }
    for (const { ids, uvs } of quads) for (const t of [[0, 1, 2], [0, 2, 3]]) { const f = score < 0 ? [t[0], t[2], t[1]] : t; tri(f.map((i) => ids[i]), f.map((i) => uvs[i])); }
  };
  const normals = () => { const N = V.map(() => [0, 0, 0]); for (const { ids } of F) { const [a, b, c] = ids.map((i) => V[i]), n = cross(sub(b, a), sub(c, a)); for (const i of ids) for (let k = 0; k < 3; k++) N[i][k] += n[k]; } return N.map(unit); };
  const idx = [];
  const uvOf = (key, u, v) => { const [x0, y0, x1, y1] = SW[key], [rx, ry, rw, rh] = rect; return [(rx + (mix(x0, x1, clamp(u)) / TW) * rw) / AW, (ry + (mix(y0, y1, clamp(v)) / TH) * rh) / AH]; };
  /** writes the mesh into the welded list and returns nothing; `idx` gets its triangles */
  const emit = () => {
    const N = normals(), seen = new Map();
    for (const { ids, uvs } of F) for (let c = 0; c < 3; c++) {
      const i = ids[c], [key, u, v] = uvs[c], id = `${i},${key},${u.toFixed(4)},${v.toFixed(4)}`;
      let j = seen.get(id);
      if (j === undefined) {
        j = w.pos.length / 3; seen.set(id, j);
        const top4 = [...Wt[i].entries()].sort((a, b) => b[1] - a[1]).slice(0, 4), tot = top4.reduce((s, e) => s + e[1], 0) || 1;
        w.pos.push(...V[i]); w.nor.push(...N[i]); w.uv.push(...uvOf(key, u, v)); w.fi.push(null);
        for (let q = 0; q < 4; q++) { w.ji.push(top4[q]?.[0] ?? 0); w.jw.push((top4[q]?.[1] ?? 0) / tot); }
      }
      idx.push(j);
    }
    V = []; Wt = []; F = [];
  };

  const build = (res) => {
    idx.length = 0; V = []; Wt = []; F = [];
    const bulge = res.bare ? (res.front < 2 ? 0.02 : 0.009) : res.small ? 0 : 0.004;      // coarser rings cut chords across him: stand them off a little more
    // ---- the coat's body: columns fixed round the armholes, rows from the collar to the hem
    const nF = res.front, nH = res.hole, nB = res.back, NC = nF + nH + nB + nH + nF;
    const a0 = Math.PI / 2 - 0.46, a1 = Math.PI / 2 + 0.44;
    const thetaOf = (c, g) => (c <= nF ? mix(g, a0, c / nF) : c <= nF + nH ? mix(a0, a1, (c - nF) / nH) : c <= nF + nH + nB ? mix(a1, 2 * Math.PI - a1, (c - nF - nH) / nB)
      : c <= NC - nF ? mix(2 * Math.PI - a1, 2 * Math.PI - a0, (c - nF - nH - nB) / nH) : mix(2 * Math.PI - a0, 2 * Math.PI - g, (c - NC + nF) / nF));
    const rows = [];      // { y (nominal, for the gap and the picture), at(th) }
    for (let i = 0; i <= res.neck; i++) { const t = i / res.neck; rows.push({ t, y: mix(shY + 0.075, shY + 0.02, t), at: (th) => shoulder(th, t) }); }
    const edgeRow = res.neck;
    for (let i = 1; i <= res.pit; i++) {
      const t = i / res.pit, y = mix(shY + 0.02, pitY, t);
      rows.push({ y, at: (th) => { const e = edgePt(th), b = atY(th, pitY), p = lerp3(e, b, t), bow = Math.sin(Math.PI * t) * (0.008 + 0.010 * Math.abs(Math.cos(th))); p[0] += Math.sin(th) * bow; p[2] -= Math.cos(th) * bow; return p; } });
    }
    const pitRow = edgeRow + res.pit;
    const downY = [];
    for (let i = 1; i <= res.down; i++) { const t = i / res.down, y = mix(pitY, hem, t); downY.push(y); rows.push({ y, at: (th) => atY(th, y) }); }
    const coatV = (y) => clamp((top - y) / (top - hem));
    const grid = rows.map((row, r) => Array.from({ length: NC + 1 }, (_, c) => {
      const th = thetaOf(c, gap(row.y)); let p = row.at(th);
      if (bulge && r > 0) p = [p[0] + Math.sin(th) * bulge, p[1], p[2] - Math.cos(th) * bulge];
      return point(p, bodyWeights(p));
    }));
    const thOf = rows.map((row) => Array.from({ length: NC + 1 }, (_, c) => thetaOf(c, gap(row.y))));
    const holes = [[nF, nF + nH], [NC - nF - nH, NC - nF]];
    const isHole = (r, c) => r >= edgeRow && r < pitRow && holes.some(([x, y]) => c >= x && c < y);
    const coatUv = (r, c) => ['coat', thOf[r][c] / (2 * Math.PI), coatV(r <= edgeRow ? mix(shY + 0.095, shY + 0.02, r / edgeRow) : rows[r].y)];
    const radialOut = (p) => [p[0], p[1] > shY ? 0.5 : 0, p[2] - zc];
    for (let r = 0; r < rows.length - 1; r++) for (let c = 0; c < NC; c++) {
      if (isHole(r, c)) continue;
      strip([grid[r][c], grid[r][c + 1]], [grid[r + 1][c], grid[r + 1][c + 1]], (k) => coatUv(r, c + k), (k) => coatUv(r + 1, c + k), r < edgeRow ? () => [0, 1, -0.15] : radialOut);
    }
    // ---- the sleeves: sewn to the armhole's own points, so the shoulder is one cloth
    const cuffs = [];
    for (const [up, el, s] of [[4, 5, -1], [6, 7, 1]]) {
      // the wearer's right (+x) is the first hole
      const hole = s > 0 ? holes[0] : holes[1], loop = [];
      for (let c = hole[0]; c <= hole[1]; c++) loop.push(grid[edgeRow][c]);
      for (let r = edgeRow + 1; r <= pitRow; r++) loop.push(grid[r][hole[1]]);
      for (let c = hole[1] - 1; c >= hole[0]; c--) loop.push(grid[pitRow][c]);
      for (let r = pitRow - 1; r > edgeRow; r--) loop.push(grid[r][hole[0]]);
      const hand = S[s < 0 ? 'handL' : 'handR'], sh = [S[up].x, S[up].y, S[up].z], e = [S[el].x, S[el].y, S[el].z], wr = [hand.x, hand.y, hand.z];
      const mine = armed.filter((q) => Math.sign(q.p[0]) === s), mineW = upperAll.filter((q) => Math.sign(q.p[0]) === s && (q.arm > 0.02 || Math.abs(q.p[0]) > 0.14));
      const along = (t) => (t < 0.52 ? lerp3(sh, e, t / 0.52) : lerp3(e, wr, ((t - 0.52) / 0.48) * 0.96));
      const N = loop.length, centre = loop.reduce((m, i) => add(m, V[i], 1 / N), [0, 0, 0]);
      const frame = (dir) => { const a = unit(sub([s, 0, 0], dir.map((x) => x * dir[0] * s))), b = unit(cross(dir, a)); return [a, b]; };      // a: outward, b: across
      // where each point of the armhole sits round the arm, and the even spacing that matches it best
      const d0 = unit(sub(e, sh)), [a_, b_] = frame(d0);
      const ang = loop.map((i) => { const d = sub(V[i], centre); return Math.atan2(dot(d, b_), dot(d, a_)); });
      const turn = Math.sign(Math.atan2(Math.sin(ang[1] - ang[0]), Math.cos(ang[1] - ang[0]))) || 1;
      let sx = 0, sy = 0; ang.forEach((x, j) => { const d = x - turn * j * 2 * Math.PI / N; sx += Math.cos(d); sy += Math.sin(d); });
      const phase = Math.atan2(sy, sx), phi = ang.map((_, j) => phase + turn * j * 2 * Math.PI / N);
      const rings = [loop];
      for (const t of res.rings) {
        const p = along(t), dir = unit(sub(along(Math.min(1, t + 0.04)), along(Math.max(0, t - 0.04)))), [a, b] = frame(dir);
        const near = mine.filter((q) => Math.abs(dot(sub(q.p, p), dir)) < 0.03).map((q) => { const d = sub(q.p, p); return [dot(d, a), dot(d, b)]; }).filter((q) => Math.hypot(...q) < 0.09), h = hull(near);
        const min = t < 0.5 ? mix(0.062, 0.057, t / 0.5) : mix(0.057, 0.045, (t - 0.5) / 0.5);
        const elbow = Math.exp(-(((t - 0.5) / 0.13) ** 2));
        const ring = phi.map((th, j) => {
          const ca = Math.cos(th), sb = Math.sin(th);
          let r = Math.min(min + 0.012, Math.max(min, reach(h, 0, 0, ca, sb) + 0.011)) + bulge * 0.7 + 0.006 * elbow * Math.sin(t * 75 + th * 2) + 0.004 * elbow;
          if (t > 0.95) r = 0.046 + bulge * 0.7;
          let q = add(add(p, a, ca * r), b, sb * r);
          if (t === res.rings[0] && t < 0.3) q = lerp3(V[loop[j]], q, 0.55);      // the sleeve's head eases out of the seam
          return point(q, weightsOf(nearest([q[0] - s * 0.014, q[1], q[2]], t < 0.2 ? mineW : mine)));
        });
        rings.push(ring);
      }
      // weights ease from the coat's body into the arm over the first rings, so the seam does not tear when he swings
      const ease = (ring, from, t) => ring.forEach((i, j) => { const m = new Map(); for (const [k, x] of Wt[i]) m.set(k, x * (1 - t)); for (const [k, x] of Wt[from[j]]) m.set(k, (m.get(k) ?? 0) + x * t); Wt[i] = m; });
      if (rings.length > 2) ease(rings[1], loop, 0.5); if (rings.length > 4) ease(rings[2], rings[1], 0.3);
      const vAt = (i) => (i === 0 ? 0 : res.rings[i - 1]);
      {      // the tube is wound one way throughout, settled by all of it together
        let score = 0;
        const quad = (i, j) => [rings[i][j], rings[i + 1][j], rings[i + 1][(j + 1) % N], rings[i][(j + 1) % N]];
        for (let i = rings.length > 2 ? 1 : 0; i < rings.length - 1; i++) for (let j = 0; j < N; j++) { const p = quad(i, j).map((k) => V[k]), mid = [0, 1, 2].map((k) => (p[0][k] + p[1][k] + p[2][k] + p[3][k]) / 4); score += dot(cross(sub(p[2], p[0]), sub(p[3], p[1])), sub(mid, lerp3(along(vAt(i)), along(vAt(i + 1)), 0.5))); }
        for (let i = 0; i < rings.length - 1; i++) for (let j = 0; j < N; j++) {
          const ids = quad(i, j), uvs = [['sleeve', j / N, vAt(i)], ['sleeve', j / N, vAt(i + 1)], ['sleeve', (j + 1) / N, vAt(i + 1)], ['sleeve', (j + 1) / N, vAt(i)]];
          for (const t of [[0, 1, 2], [0, 2, 3]]) { const f = score < 0 ? [t[0], t[2], t[1]] : t; tri(f.map((k) => ids[k]), f.map((k) => uvs[k])); }
        }
      }
      cuffs.push({ last: rings[rings.length - 1], prev: rings[rings.length - 2] });
    }
    // round off what is left of the corners: a gentle smoothing of the shoulders and sleeve heads
    const nbr = V.map(() => new Set()), edges = new Map();
    for (const { ids } of F) for (let k = 0; k < 3; k++) { const a = ids[k], b = ids[(k + 1) % 3]; nbr[a].add(b); nbr[b].add(a); const key = a < b ? `${a},${b}` : `${b},${a}`; edges.set(key, (edges.get(key) ?? 0) + 1); }
    const rim = new Set(); for (const [key, n] of edges) if (n === 1) for (const i of key.split(',')) rim.add(+i);
    for (let pass = 0; pass < (res.small ? 3 : 1); pass++) {
      const Nn = normals(), next = V.map((p, i) => {
        if (rim.has(i) || p[1] < pitY - 0.08 || !nbr[i].size) return p;
        const m = [...nbr[i]].reduce((q, j) => add(q, V[j], 1 / nbr[i].size), [0, 0, 0]), d = sub(m, p), inward = dot(d, Nn[i]);
        return add(add(p, d, 0.45), Nn[i], inward < -0.002 ? -0.45 * (inward + 0.002) : 0);      // never sinks more than a little into him
      });
      next.forEach((p, i) => { V[i] = p; });
    }
    const N0 = normals();
    // ---- thickness: a turned edge along the open front, the neck, the hem and the cuffs
    const bodyFaces = F.filter((f) => f.uvs[0][0] === 'coat' && (f.ids.some((i) => V[i][1] < pitY - 0.03) || f.uvs.some((u) => u[1] < 0.22 || u[1] > 0.78)));
    const inner = new Map(), inOf = (i) => { if (!inner.has(i)) inner.set(i, point(add(V[i], N0[i], -0.010), Wt[i])); return inner.get(i); };
    const bound = [];
    for (const { ids } of F) for (let k = 0; k < 3; k++) { const a = ids[k], b = ids[(k + 1) % 3], key = a < b ? `${a},${b}` : `${b},${a}`; if (edges.get(key) === 1) bound.push([a, b]); }
    if (res.front > 1) for (const [a, b] of bound) {      // the edge is wound the way its triangle runs it, so this face looks out of the cloth's edge
      const a2 = inOf(a), b2 = inOf(b);
      tri([b, a, a2], [['dark', 0, 0], ['dark', 1, 0], ['dark', 1, 1]]); tri([b, a2, b2], [['dark', 0, 0], ['dark', 1, 1], ['dark', 0, 1]]);
    }
    // ---- the lining, seen from inside the open front and under the hem
    if (res.lining) for (const { ids, uvs } of bodyFaces) tri([inOf(ids[0]), inOf(ids[2]), inOf(ids[1])], [0, 2, 1].map((k) => ['lining', uvs[k][1], uvs[k][2]]));

    // ---- what lies on the coat: points of its surface by angle and row, stood off it
    const sample = (th, r, out) => {
      const at = (rr) => {
        const t = thOf[rr]; let c = 0; while (c < NC - 1 && t[c + 1] < th) c++;
        const f = clamp((th - t[c]) / (t[c + 1] - t[c] || 1));
        return { p: lerp3(V[grid[rr][c]], V[grid[rr][c + 1]], f), n: unit(lerp3(N0[grid[rr][c]], N0[grid[rr][c + 1]], f)), i: grid[rr][f < 0.5 ? c : c + 1] };
      };
      const r0 = Math.min(rows.length - 2, Math.max(0, Math.floor(r))), t = clamp(r - r0), A = at(r0), B = at(r0 + 1);
      const p = lerp3(A.p, B.p, t), n = unit(lerp3(A.n, B.n, t));
      return { p: add(p, n, out + bulge * 0.3), n, w: Wt[(t < 0.5 ? A : B).i] };
    };
    const rowAt = (y) => { for (let r = edgeRow; r < rows.length - 1; r++) if (y <= rows[r].y && y >= rows[r + 1].y) return r + (rows[r].y - y) / (rows[r].y - rows[r + 1].y); return y > rows[edgeRow].y ? edgeRow : rows.length - 1; };
    const lay = (pts) => pts.map(([th, r, out]) => { const q = sample(th, r, out); return point(q.p, q.w); });
    const lip = (row, to) => { const low = row.map((i) => point(add(V[i], unit(sub(V[i], [0, V[i][1], zc])), -0.006), Wt[i])); strip(row, low, () => ['dark', 0, 0], () => ['dark', 1, 1], () => to); };

    // ---- the collar and lapels of a plain coat, narrow, lying along the V
    {
      const g0 = gap(shY + 0.04), n = res.small ? 12 : res.bare ? 6 : 8;
      const th = Array.from({ length: n + 1 }, (_, j) => mix(g0 + 0.02, 2 * Math.PI - g0 - 0.02, j / n));
      const R = res.neck;
      const stand = lay(th.map((a) => [a, 0, 0.004])).map((i, j) => { V[i][1] += 0.018 * ss(0.7, -0.2, Math.cos(th[j])) + 0.004; return i; });
      const edge = lay(th.map((a, j) => [a, R * (j === 0 || j === n ? 0.95 : 0.6), 0.013]));
      strip(stand, edge, (j) => ['flap', j / n, 0.05], (j) => ['flap', j / n, 0.95], () => [0, 0.8, 0]);
      const L = res.small ? 4 : 2, end = rowAt(vTop + 0.02);
      if (!res.flat) for (const side of [1, -1]) {
        const a = (q) => (side > 0 ? q : 2 * Math.PI - q);
        const col = (k) => Array.from({ length: L + 1 }, (_, i) => {
          const t = i / L, r = mix(R * 0.55, end, t), wide = mix(0.19, 0.015, t);
          const g = gap(sample(g0, r, 0).p[1]);
          return [a(g + 0.006 + wide * k), r, k === 0 ? 0.004 : 0.008];
        });
        strip(lay(col(0)), lay(col(1)), (i) => ['flap', 0.1, (i / L) * 0.8], (i) => ['flap', 0.9, (i / L) * 0.8], (p) => [p[0], 0.2, p[2] - zc]);
      }
      // the white shirt collar: two small points at the neck
      if (!res.bare) for (const s of [1, -1]) {
        const at = (dx, dy, out) => { const y = shY + 0.035 + dy, x = s * dx; let z = zc; for (const q of samples) if (!q.head && Math.abs(q.p[0] - x) < 0.02 && Math.abs(q.p[1] - y) < 0.02) z = Math.min(z, q.p[2]); return point([x, y, z - out], bodyWeights([x, y, z])); };
        const a = at(0.003, 0.012, 0.01), b = at(0.028, 0.01, 0.008), c = at(0.017, -0.012, 0.011);
        const f = s > 0 ? [a, b, c] : [a, c, b], [A, B, Cc] = f.map((i) => V[i]);
        tri(cross(sub(B, A), sub(Cc, A))[2] > 0 ? [f[0], f[2], f[1]] : f, [['shirt', 0.1, 0.2], ['shirt', 0.8, 0.3], ['shirt', 0.5, 0.95]]);
      }
    }
    // ---- four buttons down the closed front
    const disc = (q, r) => {
      const { p, n } = q, t = unit(cross([0, 1, 0], n)), b = unit(cross(n, t)), c = point(add(p, n, 0.004), q.w);
      const ring = Array.from({ length: 6 }, (_, i) => { const a = (i / 5) * 2 * Math.PI; return point(add(add(add(p, t, Math.cos(a) * r), b, Math.sin(a) * r), n, 0.0015), q.w); });
      for (let i = 0; i < 5; i++) { const f = [c, ring[i], ring[i + 1]], [x, y, z] = f.map((k) => V[k]); tri(dot(cross(sub(y, x), sub(z, x)), n) < 0 ? [c, ring[i + 1], ring[i]] : f, [['button', 0.35, 0.35], ['button', 0, 1], ['button', 1, 1]]); }
    };
    if (res.small) for (let i = 0; i < (C.double ? 3 : 4); i++) { const y = mix(vTop - 0.02, hipY + 0.02, i / (C.double ? 2 : 3)); for (const th of C.double ? [0.2, 2 * Math.PI - 0.2] : [0.07]) disc(sample(th, rowAt(y), 0.004), 0.009); }
    emit();

    // ---- the hat: black, a wide flat brim, a low round crown, a band
    const headW = () => new Map([[3, 1]]);
    const skullPts = used(['head']).map(P);
    {
      const m = res.hat, y0 = eyeY + 0.043;
      const skull = skullPts.filter((p) => Math.abs(p[1] - (y0 + 0.008)) < 0.022);
      const xs = skull.map((q) => q[0]), zs = skull.map((q) => q[2]);
      const rx = (Math.max(...xs) - Math.min(...xs)) / 2 + 0.006, rz = (Math.max(...zs) - Math.min(...zs)) / 2 + 0.006, cz = (Math.min(...zs) + Math.max(...zs)) / 2;
      const tip = (p) => [p[0], p[1] + (cz - p[2]) * 0.06, p[2]];
      const at = (th, y, k, extra = 0) => [Math.sin(th) * (rx * k + extra), y, cz - Math.cos(th) * (rz * k + extra)];
      const loop = (fn) => Array.from({ length: m }, (_, j) => point(tip(fn((j / m) * 2 * Math.PI)), headW()));
      const SHAPE = { low: { H: 0.1, brim: 0.072, taper: 0, dent: 0 }, tall: { H: 0.114, brim: 0.064, taper: 0.05, dent: 0 }, wide: { H: 0.096, brim: 0.088, taper: -0.04, dent: 0.014 } }[C.hatShape ?? 'low'];
      const H = SHAPE.H, tp = SHAPE.taper;
      const crown = [
        loop((th) => at(th, y0 - 0.006, 1, 0.007)),
        loop((th) => at(th, y0 + H * 0.5, 1.0 - tp * 0.5, 0.006)),
        loop((th) => at(th, y0 + H * 0.86, 0.96 - tp, 0.003)),
        loop((th) => at(th, y0 + H * 1.0, 0.78 - tp)),
        loop((th) => at(th, y0 + H * 1.05 - SHAPE.dent * 0.3, 0.4 - tp * 0.5)),
      ];
      if (res.flat) crown.splice(0, crown.length, ...(res.hat < 7 ? [crown[0], crown[3]] : [crown[0], crown[2], crown[4]]));
      const out = (p) => [p[0], (p[1] - y0 - H * 0.35) * 1.4, p[2] - cz];
      for (let r = 0; r < crown.length - 1; r++) strip(crown[r], crown[r + 1], (j) => ['felt', j / m, r / crown.length], (j) => ['felt', j / m, (r + 1) / crown.length], out, true);
      const c0 = point(tip([0, y0 + H * 1.08 - SHAPE.dent, cz]), headW()), last = crown[crown.length - 1];
      for (let j = 0; j < m; j++) { const f = [c0, last[j], last[(j + 1) % m]], [a, b, c] = f.map((i) => V[i]); tri(cross(sub(b, a), sub(c, a))[1] < 0 ? [c0, last[(j + 1) % m], last[j]] : f, [['felt', 0.5, 0.5], ['felt', 0, 0.9], ['felt', 0.3, 0.9]]); }
      const brimPt = (th, q, under) => {
        const p = at(th, 0, 1, 0.007 + q * SHAPE.brim);
        p[1] = y0 + q * q * 0.006 * Math.sin(th) ** 2 - under;
        return p;
      };
      for (const [under, up] of res.hat < 7 ? [[0, 1]] : [[0, 1], [0.006, -1]]) {
        const rings = (res.flat ? [0, 1] : [0, 0.55, 1]).map((q) => loop((th) => brimPt(th, q, under)));
        for (let r = 0; r < rings.length - 1; r++) strip(rings[r], rings[r + 1], (j) => ['felt', j / m, under ? 0.05 : 0.4 + r * 0.2], (j) => ['felt', j / m, under ? 0.15 : 0.6 + r * 0.2], () => [0, up, 0], true);
        if (up > 0 && !res.flat) { const low = loop((th) => brimPt(th, 1, 0.006)); strip(rings[rings.length - 1], low, (j) => ['felt', j / m, 0.95], (j) => ['felt', j / m, 0.2], (p) => [p[0], 0, p[2] - cz], true); }
      }
      emit();
      if (!res.flat) strip(loop((th) => at(th, y0 - 0.001, 1, 0.0095)), loop((th) => at(th, y0 + 0.024, 1, 0.009)), (j) => ['band', j / m, 0], (j) => ['band', j / m, 1], out, true);
      emit();
    }

    // ---- the head's own surface, asked for by direction round the middle of the head and by height
    const czH = LEye.z + 0.090;
    const headS = samples.filter((q) => q.head).map((q) => ({ a: Math.atan2(q.p[0], -(q.p[2] - czH)), y: q.p[1], r: Math.hypot(q.p[0], q.p[2] - czH) }));
    /** how far out the head reaches at angle `a` (0 the face) and height `y` */
    const surf = (a, y, wa = 0.16, wy = 0.007) => { let r = 0; for (const q of headS) if (Math.abs(q.y - y) < wy && Math.abs(q.a - a) < wa) r = Math.max(r, q.r); return r; };
    const around = (a, r, y) => [Math.sin(a) * r, y, czH - Math.cos(a) * r];

    // ---- the beard: full and natural, one shape for every man, hanging from the face to the top of the chest
    {
      const [NA2, NY2] = res.beard, A = 1.4, drop = C.beardLen ?? 0.085;
      const rows = [];
      for (let i = 0; i <= NY2; i++) rows.push([]);
      for (let j = 0; j <= NA2; j++) {
        const a = mix(-A, A, j / NA2), s = Math.abs(a) / A;
        const yt = mix(mouthY - 0.013, eyeY - 0.034, ss(0.1, 0.92, s)) + (res.small ? (noise(j, 9) - 0.5) * 0.008 : 0);
        const jit = res.small ? (noise(j, 5) - 0.5) * 0.016 : 0;
        const yb = mix(chinY - drop, mouthY - 0.035, Math.pow(s, 2.2)) + jit + drop * 0.14 * s * s;
        const chinR = surf(a, chinY + 0.012, 0.22, 0.012) || surf(a, chinY + 0.025, 0.3, 0.016) || 0.085;
        for (let i = 0; i <= NY2; i++) {
          const t = i / NY2, y = mix(yt, yb, t);
          let r = y > chinY + 0.006 ? surf(a, y, 0.16, 0.009) : 0;
          const thick = mix(0.004, 0.022 * (1 - 0.5 * s * s), ss(0, 0.55, t));
          if (!r) r = chinR - Math.max(0, chinY - y) * 0.16 - 0.004 * s;
          r += thick;
          if (i === 0) r -= 0.006;                                                  // the upper edge comes out of the skin
          if (i === NY2) r -= 0.014;                                                // and the lower one turns in
          r += res.small && i > 0 && i < NY2 ? (noise(j, i + 11) - 0.5) * 0.006 : 0;
          const p = around(a, r, y);
          rows[i].push(point(p, y < chinY - 0.03 ? new Map([[3, 0.75], [2, 0.25]]) : headW()));
        }
      }
      const out = (p) => [p[0], -0.02, p[2] - czH];
      for (let i = 0; i < NY2; i++) strip(rows[i], rows[i + 1], (j) => ['beard', (j / NA2), (i / NY2)], (j) => ['beard', (j / NA2), ((i + 1) / NY2)], out);
      // the underside, so it is not a sheet seen from below: back to the throat
      const under = rows[NY2].map((i, j) => { const a = mix(-A, A, j / NA2), s = Math.abs(a) / A, y = V[i][1] + 0.012; return point(around(a, Math.hypot(V[i][0], V[i][2] - czH) - 0.03 * (1 - s), y), Wt[i]); });
      strip(rows[NY2], under, (j) => ['beard', 0.1 + 0.8 * j / NA2, 0.62], (j) => ['beard', 0.1 + 0.8 * j / NA2, 0.45], () => [0, -1, 0]);
      // the moustache: a soft roll over the upper lip, joining the beard at the corners of the mouth
      const NM = res.bare ? 4 : 8, M = 0.55;
      const roll = [[0.0075, -0.0005], [-0.0005, 0.0055], [-0.010, 0.001]];
      const mrows = roll.map(([dy, out_], k) => Array.from({ length: NM + 1 }, (_, j) => {
        const a = mix(-M, M, j / NM), s = Math.abs(a) / M, y = mouthY + 0.0095 + dy * (1 - 0.15 * s) - 0.030 * s * s;
        const r = (surf(a, mouthY + 0.01 - 0.026 * s * s, 0.14, 0.008) || surf(a, mouthY, 0.25, 0.015)) + out_ * (1 - 0.4 * s) + 0.006 * s * s;
        return point(around(a, r, y), headW());
      }));
      for (let k = 0; k < 2; k++) strip(mrows[k], mrows[k + 1], (j) => ['beard', 0.3 + 0.4 * j / NM, 0.1 + k * 0.25], (j) => ['beard', 0.3 + 0.4 * j / NM, 0.1 + (k + 1) * 0.25], (p) => [p[0], 0, p[2] - czH]);
      emit();
    }

    // ---- the sidelocks: a thin twisted curl before each ear ('curl' tight, 'wave' loose, 'tucked' short and turned back over the ear)
    if (res.lock) {
      const [NL, NS] = res.lock;
      const way = C.locks ?? 'curl';
      const W = { curl: { turns: 4.5, coil: 0.0052, r: 0.0036, drop: 0.108 }, wave: { turns: 2.2, coil: 0.004, r: 0.0042, drop: 0.122 }, tucked: { turns: 2, coil: 0.0028, r: 0.0036, drop: 0.062 } }[way];
      const fine = res.small;
      for (const s of [-1, 1]) {
        const top = eyeY + 0.026, bot = eyeY - W.drop, z0 = LEye.z + 0.062;
        const halfX = (y) => { let x = 0; for (const q of skullPts) if (Math.abs(q[1] - y) < 0.01 && Math.abs(q[2] - z0) < 0.014) x = Math.max(x, q[0] * s); return x; };
        const clear = Math.max(0.068, halfX(top - 0.01), halfX(eyeY), halfX(eyeY - 0.025));
        const path = (t) => {
          const k = ss(0.04, 0.22, t), ang = t * W.turns * 2 * Math.PI;
          const back = way === 'tucked' ? ss(0.35, 1, t) * 0.05 : 0;
          return [s * (clear + 0.006 + Math.cos(ang) * W.coil * k), mix(top, bot, way === 'tucked' ? Math.sin(t * 2.2) / Math.sin(2.2) * 0.9 : t), z0 - 0.004 * t + Math.sin(ang) * W.coil * k + back];
        };
        const n = fine ? Math.round(W.turns * 6) : NL, rings = [];
        for (let i = 0; i <= n; i++) {
          const t = i / n, c = path(t), r = (i === 0 ? 0.0025 : i === n ? 0.001 : W.r * (1 - 0.25 * t)) * (fine ? 1 : 1.7);
          const dir = unit(sub(path(Math.min(1, t + 0.02)), path(Math.max(0, t - 0.02)))), e1 = unit(cross(dir, [0, 0, 1])), e2 = cross(dir, e1);
          rings.push(Array.from({ length: fine ? 4 : NS }, (_, j) => { const a = (j / (fine ? 4 : NS)) * 2 * Math.PI; return point(add(add(c, e1, Math.cos(a) * r), e2, Math.sin(a) * r), headW()); }));
        }
        const m = rings[0].length;
        for (let i = 0; i < n; i++) strip(rings[i], rings[i + 1], (j) => ['lock', j / m, i / n], (j) => ['lock', j / m, (i + 1) / n], (p) => { const c = rings[i].reduce((q, k) => add(q, V[k], 1 / m), [0, 0, 0]); return sub(p, c); }, true);
      }
      emit();
    }

    // ---- glasses, on some: thin dark frames, clear
    if (C.glasses && !res.bare) {
      let brow = LEye.z - 0.03;
      for (const q of samples) if (q.head && Math.abs(q.p[0]) > 0.012 && Math.abs(q.p[0]) < 0.058 && Math.abs(q.p[1] - eyeY) < 0.019 && q.p[2] < brow) brow = q.p[2];
      const z = brow - 0.006, mx = (LEye.x + REye.x) / 2, cx = Math.abs(LEye.x - REye.x) / 2 + 0.002, y = eyeY - 0.002;
      const wrap = (x) => z + Math.pow(Math.max(0, Math.abs(x - mx) - 0.012), 2) * 7.5;
      const nq = res.lens, sq = (a, hw, hh) => { const c = Math.cos(a), si = Math.sin(a), e = 0.7; return [Math.sign(c) * Math.pow(Math.abs(c), e) * hw, Math.sign(si) * Math.pow(Math.abs(si), e) * hh]; };
      for (const s of [-1, 1]) {
        const ex = mx + s * cx;
        const ring = (hw, hh, dz) => Array.from({ length: nq }, (_, i) => { const [dx, dY] = sq((i / nq) * 2 * Math.PI, hw, hh); return point([ex + dx, y + dY, wrap(ex + dx) + dz], headW()); });
        const o = ring(0.0252, 0.0172, 0), inner_ = ring(0.0226, 0.0146, -0.001), back = ring(0.0252, 0.0172, 0.0028);
        const uv = (v) => (j) => ['frame', (j % nq) / nq, v];
        strip(o, inner_, uv(0.2), uv(0.5), () => [0, 0, -1], true);
        strip(back, o, uv(0.8), uv(0.3), (p) => [p[0] - ex, p[1] - y, 0], true);
        const pts = [[ex + s * 0.0246, y + 0.006, wrap(ex + s * 0.0246) + 0.002], [mx + s * 0.077, y + 0.008, z + 0.028], [mx + s * 0.083, y + 0.006, LEye.z + 0.088], [mx + s * 0.078, y - 0.012, LEye.z + 0.108]];
        strip(pts.map((p) => point(add(p, [0, 0.002, 0]), headW())), pts.map((p) => point(add(p, [0, -0.0015, 0]), headW())), (j) => ['frame', j / 3, 0.2], (j) => ['frame', j / 3, 0.6], () => [s, 0, 0]);
      }
      const br = (dyy) => [-1, 0, 1].map((k) => point([mx + k * (cx - 0.0235), y + dyy - Math.abs(k) * 0.0015, z - (k === 0 ? 0.0015 : 0)], headW()));
      strip(br(0.0085), br(0.0055), (j) => ['frame', j / 2, 0.1], (j) => ['frame', j / 2, 0.5], () => [0, 0, -1]);
      emit();
    }
    return idx.slice();
  };

  const levels = { close: build(RES.close), mid: build(RES.mid), lean: build(RES.lean), far: build(RES.far) };
  if (process.env.HASIDIC_LOG) console.log('kit triangles', Object.entries(levels).map(([k, v]) => `${k} ${v.length / 3}`).join(', '));

  // ---- what the hat and the coat hide comes off; what is left at their edges is drawn in, so no cloth or cap shows through
  const hatLine = eyeY + 0.056;
  const armOf = (p) => (p[0] < 0 ? [S[4], S[5], S.handL] : [S[6], S[7], S.handR]).map((j) => [j.x, j.y, j.z]);
  const onSeg = (p, a, b) => { const d = sub(b, a), t = clamp(dot(sub(p, a), d) / dot(d, d)); const c = add(a, d, t); return { c, t, r: Math.hypot(...sub(p, c)) }; };
  /** 0: in the open; else the axis this point may be drawn toward */
  const covered = (i) => {
    const p = P(i), aw = armW(i);
    if (p[1] > hatLine) return p;
    if (aw > 0.5) {
      const [sh, e, h] = armOf(p), u = onSeg(p, sh, e), f = onSeg(p, e, h);
      if (f.r < u.r) return f.t < 0.80 ? f.c : 0;
      return u.c;
    }
    let th = Math.atan2(p[0], -(p[2] - zc)); if (th < 0) th += 2 * Math.PI;
    const behind = Math.min(th, 2 * Math.PI - th);
    const collar = mix(shY + 0.045, shY + 0.088, ss(1.0, 2.0, behind));
    if (p[1] > collar || p[1] < hipY + 0.02) return 0;
    return behind > (p[1] > vTop ? gap(p[1]) + (p[1] > shY ? 0.45 : 0.2) : -1) ? [0, p[1] > shY ? p[1] - 0.05 : p[1], zc] : 0;
  };
  const drawn = new Map();
  for (const i of used(['body', 'head', 'headOut'])) drawn.set(i, covered(i));
  for (const key of ['body', 'head', 'headOut']) {
    const I = part[key], keep = [];
    for (let t = 0; t < I.length; t += 3) {
      const c = [drawn.get(I[t]), drawn.get(I[t + 1]), drawn.get(I[t + 2])];
      const bodyKey = key === 'body';
      if (!(c[0] && c[1] && c[2]) || (!bodyKey && P(I[t])[1] <= hatLine && P(I[t + 1])[1] <= hatLine)) keep.push(I[t], I[t + 1], I[t + 2]);
    }
    part[key] = keep;
  }
  // the back of the trouser legs, out of sight under the coat, is drawn in toward the bone: room for the leg to swing
  for (const i of used(['body'])) {
    const [x, y, z] = P(i); if (armW(i) > 0.2 || y > hipY + 0.02 || y < hem - 0.14) continue;
    const [h, k, a] = legJoints(x < 0 ? -1 : 1), c = y > k[1] ? lerp3(k, h, clamp((y - k[1]) / (h[1] - k[1]))) : lerp3(a, k, clamp((y - a[1]) / (k[1] - a[1])));
    const dz = z - c[2], r = Math.hypot(x - c[0], dz) || 1e-6, q = 1 - 0.6 * ss(-0.5, 0.4, dz / r) * ss(hem - 0.14, hem - 0.01, y);
    setP(i, [c[0] + (x - c[0]) * q, y, c[2] + dz * q]);
  }
  {      // and the backs of the thighs, never seen under it, are taken away: nothing left to come through at the end of a stride
    const hidden = (i) => { const [x, y, z] = P(i); if (armW(i) > 0.2 || y > hipY + 0.02 || y < hem + 0.07) return false; const [h, k] = legJoints(x < 0 ? -1 : 1), c = lerp3(k, h, clamp((y - k[1]) / (h[1] - k[1]))); return z - c[2] > -0.01; };
    const I = part.body, keep = [];
    for (let t = 0; t < I.length; t += 3) if (!(hidden(I[t]) && hidden(I[t + 1]) && hidden(I[t + 2]))) keep.push(I[t], I[t + 1], I[t + 2]);
    part.body = keep;
  }
  for (const i of used(['body'])) { const to = drawn.get(i); if (to && P(i)[1] <= hatLine) { const p = P(i), d = Math.hypot(...sub(p, to)); setP(i, lerp3(p, to, Math.min(0.3, 0.015 / (d || 1)))); } }
  return levels;
}
