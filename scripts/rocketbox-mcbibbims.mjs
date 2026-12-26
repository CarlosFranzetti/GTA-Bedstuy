// MCBIBBIMS: the promoter cameo's outfit, built at bake time (docs/swarm/tasks/MCBIBBIMS.md). A cast entry with `"kit": "mcbibbims"` gets it.
// `paintMcBibbims` repaints the source avatar's pictures (plaid to black, grey and white; dark tee; black trousers and shoes; goatee; hair for the
// hat; invented line tattoos on the neck and hands). `mcbibbimsKit` adds a long open work coat with thickness, collar, pockets and buttons, a felt
// hat, square sunglasses, an earring and a chain to the welded mesh, and takes away what they cover. Every shape here is made by this code.
import { raster } from './rocketbox-paint.mjs';

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;
const noise = (i, j) => { const s = Math.sin(i * 12.9898 + j * 78.233) * 43758.5453; return s - Math.floor(s); };
const smoothNoise = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, f = (t) => t * t * (3 - 2 * t); return mix(mix(noise(i, j), noise(i + 1, j), f(u)), mix(noise(i, j + 1), noise(i + 1, j + 1), f(u)), f(v)); };

// ---------------------------------------------------------------- pictures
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
/** a list of points drawn as a curve through them */
const curve = (pts) => { const out = []; for (let i = 0; i < pts.length - 1; i++) { const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)]; for (let k = 0; k < 5; k++) { const t = k / 5; out.push([0, 1].map((c) => 0.5 * (2 * p1[c] + (p2[c] - p0[c]) * t + (2 * p0[c] - 5 * p1[c] + 4 * p2[c] - p3[c]) * t * t + (3 * p1[c] - p0[c] - 3 * p2[c] + p3[c]) * t * t * t))); } } out.push(pts[pts.length - 1]); return out; };
/** invented marks: distance (in the unit of the arguments) to a few curves and hooks */
const stroke = (px, py, raw) => { const pts = curve(raw); let best = 1e9; for (let i = 1; i < pts.length; i++) { const [ax, ay] = pts[i - 1], [bx, by] = pts[i], dx = bx - ax, dy = by - ay, t = clamp(((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1)); best = Math.min(best, Math.hypot(px - ax - dx * t, py - ay - dy * t)); } return best; };
const INK = [46, 60, 64];
/** his skin in the picture: light olive */
const SKIN = [190, 146, 112];
const ink = (d, k, width) => ss(width * 1.7, width * 0.6, d) * k;

// ---------------------------------------------------------------- the two outfits (MCBIBBIMS5): one mesh, one atlas, a small second picture
/** flannel in black, grey and white: the source's red field reads as mid grey, its dark bars stay black, a fine light check is added */
const plaid = (u, v, field, fine) => {
  const bar = (q) => { const m = ((q % 0.062) + 0.062) % 0.062; return m < 0.0045 || (m > 0.011 && m < 0.0155); };
  let k = 22 + field * 92 + fine;
  if (bar(u)) k = mix(k, 205, 0.45); if (bar(v)) k = mix(k, 205, 0.45);
  return [k, k, k * 1.03];
};
/**
 * THE SHIRT, the one thing to change when the owner says what it should be (each outfit has its own swatch; then bake again, nothing else).
 * (u, v): metres round him and up him (up and front to back on a sleeve); `field`: 0 to 1, the light and dark of the photographed flannel;
 * `fine`: grain. Returns the colour, 0 to 255.
 */
export const SHIRT = { morning: plaid, night: plaid };
/**
 * The cloths that differ. Morning (the atlas): butter yellow coat and hat, painted for light cloth (soft broad folds, thin seams, no bands).
 * Night (the second picture): all black, told apart by the cloth itself: matt cotton coat, mottled felt hat, ribbed band, a dark sheen on the snaps.
 */
export const OUTFIT = {
  morning: { light: true, coat: [222, 205, 140], felt: [230, 214, 152], band: [176, 150, 82], edge: [138, 118, 62], lining: [168, 148, 86], snap: [172, 138, 70], glint: 40, rib: 0.04, mottle: 0.35 },
  night: { light: false, coat: [27, 27, 30], felt: [40, 35, 33], band: [20, 20, 23], edge: [52, 52, 58], lining: [17, 17, 22], snap: [46, 48, 56], glint: 120, rib: 0.3, mottle: 1.25 },
};

export function paintMcBibbims(pictures, prims, uvPos, { face, jointPos, wrists }) {
  const { LEye, REye, MNose, MBottomLip } = face, eyeY = LEye.y, mouthY = MBottomLip.y + 0.006, chinY = eyeY - 0.118;
  // ---- head
  let lift;
  {
    const n = pictures.head.width, d = pictures.head.data, H = raster(prims.get('head'), uvPos.head, n), was = Uint8Array.from(d), painted = new Uint8Array(n * n);
    const lumOf = (i) => 0.3 * was[i * 4] + 0.59 * was[i * 4 + 1] + 0.11 * was[i * 4 + 2];
    // clean skin of the photograph: the open cheeks beside the nose
    const got = [[], [], []];
    for (let t = 0; t < n * n; t++) { if (H.isl[t] < 0) continue; const x = H.P[t * 3], y = H.P[t * 3 + 1], z = H.P[t * 3 + 2]; if (Math.abs(x) > 0.022 && Math.abs(x) < 0.042 && y < eyeY - 0.022 && y > MNose.y + 0.002 && z < LEye.z + 0.01) for (let c = 0; c < 3; c++) got[c].push(was[t * 4 + c]); }
    const clean = got.map((l) => l.sort((p, q) => p - q)[l.length >> 1] ?? 128);
    lift = SKIN.map((v, c) => v / Math.max(1, clean[c]));
    const skin = SKIN, skinY = 0.3 * clean[0] + 0.59 * clean[1] + 0.11 * clean[2];
    const inner = (t) => (t % n) / n < 0.232 && ((t / n) | 0) / n > 0.6;      // the mouth, teeth and eyeballs of the picture
    /** the grain of clean skin, tiled from the side of the neck: its light against its own surroundings */
    const grain = (t) => {
      const S = n / 1024, tile = 90 * S, m = (v) => { const q = ((v % (2 * tile)) + 2 * tile) % (2 * tile); return q < tile ? q : 2 * tile - q; };
      const x = Math.round(245 * S + m(t % n)), y = Math.round(540 * S + m((t / n) | 0)), r = Math.max(2, Math.round(4 * S));
      let sum = 0; for (let dy = -r; dy <= r; dy += 2) for (let dx = -r; dx <= r; dx += 2) sum += lumOf((y + dy) * n + x + dx);
      return clamp(lumOf(y * n + x) / (sum / (Math.floor(r) + 1) ** 2), 0.86, 1.12);
    };
    const put = (t, col, a) => { for (let c = 0; c < 3; c++) d[t * 4 + c] = Math.round(mix(d[t * 4 + c], col[c], a)); painted[t] = 1; };
    // first the whole head's skin to the new tone, pores and all
    for (let t = 0; t < n * n; t++) if (H.isl[t] >= 0 && !inner(t) && was[t * 4] > was[t * 4 + 2] * 1.12 && lumOf(t) > skinY * 0.35) put(t, [0, 1, 2].map((c) => clamp(was[t * 4 + c] * lift[c], 0, 244)), 1);
    for (let t = 0; t < n * n; t++) {
      if (H.isl[t] < 0) continue;
      const x = H.P[t * 3], y = H.P[t * 3 + 1], z = H.P[t * 3 + 2], ax = Math.abs(x), front = z < LEye.z + 0.075;
      if (Math.min(Math.hypot(x - LEye.x, y - LEye.y, z - LEye.z), Math.hypot(x - REye.x, y - REye.y, z - REye.z)) < 0.03) continue;
      const lum = 0.3 * was[t * 4] + 0.59 * was[t * 4 + 1] + 0.11 * was[t * 4 + 2];
      const g1 = noise(t % n, (t / n) | 0), g2 = smoothNoise((t % n) / 3, ((t / n) | 0) / 3);
      if (inner(t)) continue;
      // the hair under the hat (the source wears a knitted cap): cropped dark hair, short at the sides; the ears stay skin
      const ear = ax > 0.071 && y < eyeY - 0.008 && y > eyeY - 0.046 && z > LEye.z + 0.07 && z < LEye.z + 0.112;
      const crown = ss(eyeY + 0.040, eyeY + 0.050, y), back = ss(LEye.z + 0.105, LEye.z + 0.122, z) * ss(eyeY - 0.055, eyeY - 0.03, y);
      const side = ss(LEye.z + 0.055, LEye.z + 0.07, z) * ss(eyeY - 0.004, eyeY + 0.01, y) * ss(0.05, 0.062, ax);
      const burn = ss(LEye.z + 0.048, LEye.z + 0.054, z) * ss(LEye.z + 0.070, LEye.z + 0.064, z) * ss(eyeY - 0.038, eyeY - 0.02, y) * ss(eyeY + 0.03, eyeY + 0.02, y) * ss(0.055, 0.065, ax);
      const knit = y > eyeY + 0.004 && ax > 0.05 && z > LEye.z + 0.02 && lum < skinY * 0.62;      // what is left of the cap
      const hair = ear ? 0 : Math.max(crown, back, side, burn * 0.85, knit ? 1 : 0, ss(eyeY + 0.022, eyeY + 0.032, y) * ss(0.062, 0.07, ax));
      if (ear && lum < skinY * 0.72) put(t, skin.map((v) => v * 0.9 * grain(t)), 1);
      if (hair > 0) { const k = 0.75 + 0.42 * smoothNoise((t % n) / 1.6, ((t / n) | 0) / 3.5) + 0.22 * (g1 - 0.5); const fade = Math.max(ss(eyeY - 0.005, eyeY - 0.055, y), 0.45 * ss(eyeY + 0.035, eyeY, y));      // cut short: skin shows through low down
                     put(t, [17 * k, 15 * k, 15 * k], hair * (0.92 + 0.08 * g2)); if (fade > 0) put(t, skin.map((v) => v * 0.8 * grain(t)), fade * hair * 0.7); continue; }
      const inMouth = Math.hypot(x * 0.55, (y - mouthY) * 1.5, (z - MBottomLip.z) * 0.8) < 0.016;
      // one clean light olive over the face: the source's full beard and weathered patches come off, the grain of its skin stays
      const nearEye = Math.min(Math.hypot((x - LEye.x) * 0.8, (y - eyeY - 0.004) * 1.7), Math.hypot((x - REye.x) * 0.8, (y - eyeY - 0.004) * 1.7));
      if (z < LEye.z + 0.11 && !inMouth && ax < 0.095 && y < eyeY + 0.05 && y > chinY - 0.085) {
        const low = ss(MNose.y + 0.008, MNose.y - 0.016, y) * ss(chinY - 0.085, chinY - 0.045, y);      // where the beard grew
        const even = front ? ss(0.018, 0.028, nearEye) * ss(0.016, 0.024, Math.hypot(x, y - MNose.y, z - MNose.z)) * (y > eyeY + 0.014 ? 0.85 : 0.62) : 0;
        const a = Math.max(low, even) * ss(0.095, 0.066, ax);
        if (a > 0) {
          const shave = ss(chinY - 0.02, chinY + 0.004, y) * ss(mouthY + 0.02, mouthY + 0.002, y) * ss(0.075, 0.045, ax), warm = Math.exp(-(((ax - 0.042) / 0.018) ** 2) - (((y - eyeY + 0.036) / 0.018) ** 2));
          const k = grain(t) * (1 - 0.06 * shave) * (0.97 + 0.06 * smoothNoise((t % n) / 23, ((t / n) | 0) / 23)) * (1 - 0.1 * ss(chinY - 0.005, chinY - 0.05, y));
          put(t, [skin[0] * k * (1 + 0.03 * warm), skin[1] * k * (1 - 0.035 * warm), skin[2] * k * (1 - 0.02 * warm + 0.02 * shave)], a);
        }
      }
      // on top of it a neatly trimmed goatee, near black and dense: a narrow moustache, a thin line past each corner of the mouth down to a
      // small chin beard. Crisp edges (the hairs break them only a little); no skin shows through the middle
      if (front && z < MBottomLip.z + 0.045 && !inMouth) {
        const soft = (dd) => ss(1.14, 0.82, dd + (g2 - 0.5) * 0.22);      // an ellipse's distance (1 on its rim)
        const mou = soft(Math.hypot(ax / 0.027, (y + ax * ax * 9 - mouthY - 0.0105) / 0.0048));
        const join = soft(Math.hypot((ax - 0.0262 + (mouthY - y) * 0.2) / 0.0036, (y - mouthY + 0.011) / 0.024));
        const chin = soft(Math.hypot(ax / 0.028, (y - chinY - 0.006 - ax * ax * 7) / 0.0145)) * ss(mouthY - 0.013, mouthY - 0.022, y);
        const tuft = soft(Math.hypot(ax / 0.0055, (y - mouthY + 0.015) / 0.008));
        const goat = Math.max(mou, join * 0.94, chin, tuft * 0.85);
        if (goat > 0) { const k = 0.75 + 0.35 * g2 + 0.15 * g1; put(t, [15 * k, 13 * k, 13 * k], goat * (0.9 + 0.08 * g2)); }
      }
      // neck tattoos: invented fine line work on both sides, climbing from under the collar
      if (y < chinY - 0.006 && y > chinY - 0.11 && ax > 0.012) {
        const u = Math.atan2(ax, -(z - jointPos[3].z)) * 0.062, v = y - (chinY - 0.11);
        const side = x > 0 ? 1 : -1;
        // one tangle a side: long stems that wave up from a shared root under the collar, narrow pointed leaves along them (no loose dots,
        // rings or curls: alone on skin those read as figures and letters)
        const stem = (lean, ph) => { const at = (i) => [0.062 + lean * i * 0.012 + Math.sin(i * 1.1 + ph) * 0.0045 * Math.min(1, i / 3), i * 0.0115]; let d = stroke(u, v, Array.from({ length: 9 }, (_, i) => at(i)));
          for (const [i, s2] of [[2, 1], [3, -1], [4, 1], [5, -1], [6, 1], [7, -1]]) { const [bu, bv] = at(i), tu = bu + s2 * 0.012, tv = bv + 0.009; for (const bow of [0.0028, -0.0028]) d = Math.min(d, stroke(u, v, [[bu, bv], [(bu + tu) / 2 - s2 * bow * 0.6, (bv + tv) / 2 + bow], [tu, tv]])); }
          return d; };
        const dist = Math.min(stem(-0.15 * side, side), stem(0.42, 2.4 * side), stem(side > 0 ? 0.85 : -0.5, 4));
        const a = ink(dist, 0.66, 0.00095) || (dist < 0.007 && smoothNoise(u * 420, v * 420) > 0.68 ? 0.24 : 0);
        if (a > 0) put(t, INK, a);
      }
    }
    bleed(d, H.isl, n, painted);
  }
  // ---- body
  {
    const n = pictures.body.width, d = pictures.body.data, B = raster(prims.get('body'), uvPos.body, n), painted = new Uint8Array(n * n);
    const hipY = jointPos[8].y, neckY = jointPos[3].y;
    const hands = [[], [], []];
    for (let t = 0; t < n * n; t++) if (B.isl[t] >= 0 && (B.bone[t] === 5 || B.bone[t] === 7) && d[t * 4] > d[t * 4 + 1] * 1.15 && d[t * 4] < d[t * 4 + 1] * 1.8 && B.P[t * 3 + 1] < jointPos.handL.y + 0.03) for (let c = 0; c < 3; c++) hands[c].push(d[t * 4 + c]);
    const handLift = SKIN.map((v, c) => v / Math.max(1, hands[c].sort((p, q) => p - q)[hands[c].length >> 1] ?? v));
    const shirtAt = [];      // [texel, night colour]: applied to a copy of the finished picture
    const set = (t, r, g, b) => { d[t * 4] = clamp(r, 0, 255); d[t * 4 + 1] = clamp(g, 0, 255); d[t * 4 + 2] = clamp(b, 0, 255); painted[t] = 1; };
    for (let t = 0; t < n * n; t++) {
      if (B.isl[t] < 0) continue;
      const x = B.P[t * 3], y = B.P[t * 3 + 1], z = B.P[t * 3 + 2], bone = B.bone[t], ax = Math.abs(x);
      const r = d[t * 4], g = d[t * 4 + 1], b = d[t * 4 + 2], lum = 0.3 * r + 0.59 * g + 0.11 * b;
      const isArm = bone >= 4 && bone <= 7;
      if (bone === 5 || bone === 7) {
        const w = wrists.find((e) => Math.sign(e.at.x) === Math.sign(x)), al = (x - w.at.x) * w.dir.x + (y - w.at.y) * w.dir.y + (z - w.at.z) * w.dir.z;
        if (al > -0.005 && r > g * 1.08 && r < g * 2.1) {      // the hand: plain skin with the photograph's grain, no tattoos (the owner, 26 Dec)
          const col = [r, g, b].map((v, c) => clamp(v * handLift[c], 0, 244)); set(t, col[0], col[1], col[2]);
          continue;
        }
      }
      if (y < 0.082 && bone >= 8) { const k = 13 + lum * 0.22; set(t, k, k, k * 1.04); continue; }      // plain low black shoes
      if (!isArm && y < hipY + 0.07 && !(bone === 2 && r > g * 1.6)) {      // loose black trousers: a twill with soft hanging folds, a crease and a turned hem
        const th = Math.atan2(Math.abs(x) - 0.1, -z);
        let k = 27 + (noise(t % n, (t / n) | 0) - 0.5) * 5 + (smoothNoise(th * 5, y * 6) - 0.5) * 9;
        k *= 1 + 0.16 * Math.sin(th * 4 + y * 5) * ss(0.45, 0.2, y) + 0.13 * Math.sin(y * 75 + th * 2) * ss(0.19, 0.1, y) + 0.12 * Math.sin(y * 68 - th * 3) * ss(0.11, 0.0, Math.abs(y - 0.48));
        set(t, k, k * 1.01, k * 1.06); continue; }
      if (y > neckY + 0.02 && !isArm) continue;
      // the shirt
      const field = clamp((r - 34) / 130), fine = (noise(t % n, (t / n) | 0) - 0.5) * 9;
      const u = isArm ? y : Math.atan2(x, -z) * 0.16, v = isArm ? z : y;
      // a dark plain tee in the open neck of the shirt
      const front = z < jointPos[2].z - 0.02, V = (y - (neckY - 0.215)) * 0.36;
      if (!isArm && front && y > neckY - 0.215 && ax < V) { const e = V - ax < 0.007 ? 62 : 27; set(t, e + fine * 0.5, e + fine * 0.5, e + 3 + fine * 0.5); continue; }
      shirtAt.push([t, SHIRT.night(u, v, field, fine)]);
      set(t, ...SHIRT.morning(u, v, field, fine));
    }
    bleed(d, B.isl, n, painted);
    // the night picture of the body: the same but for the shirt's texels (the same bytes while the two swatches are one)
    const nd = Uint8Array.from(d), np = new Uint8Array(n * n);
    for (const [t, c] of shirtAt) { for (let k = 0; k < 3; k++) nd[t * 4 + k] = clamp(c[k], 0, 255); np[t] = 1; }
    bleed(nd, B.isl, n, np);
    pictures.night = { body: { ...pictures.body, data: Buffer.from(nd.buffer) } };
  }
  pictures.tools = swatches(OUTFIT.morning); pictures.night.tools = swatches(OUTFIT.night);
}

// ---------------------------------------------------------------- the kit's own picture: 256 x 384 in the atlas's free corner
const TW = 256, TH = 384;
/** places in it: [x0, y0, x1, y1] */
const SW = { coat: [2, 2, 254, 222], sleeve: [2, 228, 150, 332], dark: [154, 228, 200, 280], felt: [204, 228, 254, 280], band: [154, 286, 180, 332], frame: [184, 286, 212, 332], lens: [218, 286, 254, 332], gold: [2, 338, 40, 374], brass: [46, 338, 84, 374], lining: [90, 338, 200, 374], flap: [206, 338, 254, 374] };
function swatches(P) {
  const data = new Uint8Array(TW * TH * 4).fill(255);
  const fill = (key, fn) => { const [x0, y0, x1, y1] = SW[key]; for (let y = y0 - 2; y < y1 + 2; y++) for (let x = x0 - 2; x < x1 + 2; x++) { if (x < 0 || y < 0 || x >= TW || y >= TH) continue; const c = fn(clamp((x - x0) / (x1 - x0)), clamp((y - y0) / (y1 - y0)), x, y); data.set([clamp(c[0], 0, 255), clamp(c[1], 0, 255), clamp(c[2], 0, 255), 255], (y * TW + x) * 4); } };
  const flat = (c, k) => [c[0] * k, c[1] * k, c[2] * k];
  /** cotton canvas: a diagonal weave, slubs and wear; `k` carries the folds. On light cloth the same grain reads as dirt, so it is faint. */
  const gr = P.light ? 0.28 : 1;
  const canvas = (k, x, y, c = P.coat) => flat(c, k * (1 + gr * ((noise(x, y) - 0.5) * 0.2 + (((x + y) & 3) < 2 ? 0.035 : -0.035) + (smoothNoise(x / 13, y / 19) - 0.5) * 0.22 + (smoothNoise(x / 3, y / 11) - 0.5) * 0.08)));
  const seam = (q) => (Math.abs(q) < 1 ? 0.7 : q > 1.4 && q < 3 ? 1.22 : 1);      // dark cloth: a shadowed join with a line of stitching beside it
  const thin = (q) => (Math.abs(q) < 0.8 ? 0.87 : 1);                              // light cloth: one thin line
  // the coat's body: u round him (0 the middle of the front), v down from the collar to the hem (see coatV)
  fill('coat', (u, v, x, y) => {
    let k = 1;
    const th = u * 2 * Math.PI, side = Math.abs(Math.sin(th));
    if (P.light) {      // soft and broad: a few slow folds down the skirt, a little shade under the arm and collar, no bands anywhere
      k *= 1 + 0.055 * Math.sin(th * 5 + Math.sin(v * 3) * 0.9) * ss(0.5, 0.95, v);
      k *= 1 - 0.09 * ss(0.1, 0.22, v) * ss(0.48, 0.22, v) * side * side;
      for (const s of [0.27, 0.73]) if (v > 0.16) k *= thin((u - s) * 252);
      if (u > 0.3 && u < 0.7 && v > 0.5) k *= thin((u - 0.5) * 252);                                   // a back vent's seam
      k *= thin((v - 0.965) * 220);
      k *= 1 + 0.035 * ss(0.2, 0.02, v) - 0.05 * ss(0.8, 1, v);
      k *= 1 - 0.1 * ss(0.07, 0.12, v) * ss(0.19, 0.12, v) * ss(0.6, 0.2, side);
    } else {
      k *= 1 + 0.18 * Math.sin(th * 9 + Math.sin(v * 8) * 1.3) * ss(0.56, 0.9, v);                       // the skirt hangs in folds
      k *= 1 + 0.07 * Math.sin(v * 150 + Math.sin(th * 3) * 2.2) * ss(0.36, 0.45, v) * ss(0.6, 0.5, v) * (0.35 + 0.65 * side);   // pulled soft at the waist
      k *= 1 + 0.07 * Math.sin(th * 7 - v * 34) * ss(0.2, 0.3, v) * ss(0.46, 0.34, v) * side;           // drag folds under the arms
      k *= 1 - 0.28 * ss(0.13, 0.2, v) * ss(0.34, 0.2, v) * side * side;                                  // shade under the arm
      for (const s of [0.27, 0.5, 0.73]) if (v > 0.16) k *= seam((u - s) * 252);
      if (u > 0.2 && u < 0.8) k *= seam((v - 0.215) * 220);                                               // the back yoke
      k *= seam((v - 0.965) * 220);                                                                        // the turned hem
      if (v > 0.985) k *= 1.25;
      k *= 1 + 0.14 * ss(0.2, 0.02, v) - 0.1 * ss(0.85, 1, v);                                            // light on the shoulders
      k *= 1 - 0.3 * ss(0.07, 0.12, v) * ss(0.19, 0.12, v) * ss(0.6, 0.2, side);                          // shade under the collar
    }
    return canvas(k, x, y);
  });
  // a sleeve: u round the arm, v from the shoulder seam to the cuff
  fill('sleeve', (u, v, x, y) => {
    const th = u * 2 * Math.PI;
    if (P.light) return canvas((1 + 0.035 * Math.sin(th + v * 5)) * thin((u - 0.5) * 148) * thin((v - 0.035) * 104), x, y);
    let k = 1 + 0.08 * Math.sin(v * 95 + Math.sin(th * 2) * 2.4) * ss(0.36, 0.48, v) * ss(0.68, 0.56, v);      // the elbow
    k *= 1 + 0.07 * Math.sin(v * 55 + th * 2) * ss(0.76, 0.86, v) * ss(1, 0.92, v);                        // gathered above the cuff
    k *= 1 + 0.05 * Math.sin(v * 24 - th) * ss(0.1, 0.25, v) * ss(0.45, 0.3, v);
    k *= seam((v - 0.035) * 104) * seam((u - 0.5) * 148) * seam((v - 0.93) * 104);
    k *= 1 + 0.08 * ss(0.3, 0.05, v);
    return canvas(k, x, y);
  });
  // collar, lapels and pocket panels: the edge of each is turned in, a line of stitching above the lower one
  fill('flap', (u, v, x, y) => {
    const rim = v > 0.86 || u < 0.05 || u > 0.95, stitch = Math.abs(v - 0.72) < 0.045 && ((x >> 2) & 1);
    if (P.light) return rim ? canvas(1, x, y, P.coat.map((c, i) => mix(c, P.edge[i], 0.8))) : canvas(stitch ? 0.9 : 1.035 - 0.05 * v, x, y);
    let k = 1.55 - 0.45 * ss(0.1, 0.8, v); if (rim) k *= 0.66; if (stitch) k = 1.9; return canvas(k, x, y);
  });
  fill('dark', (u, v, x, y) => canvas(1, x, y, P.edge));      // edges turned in, the pockets' shadow
  fill('felt', (u, v, x, y) => flat(P.felt, 1 + P.mottle * ((noise(x, y) - 0.5) * 0.12 + (smoothNoise(x / 9, y / 9) - 0.5) * 0.14)));
  fill('band', (u, v, x) => flat(P.band, 1 + Math.sin(x * 2.2) * P.rib * 2));      // grosgrain ribs
  fill('frame', (u, v) => { const k = 0.8 + 0.9 * ss(0.35, 0, v) + 0.5 * ss(0.1, 0, Math.abs(u - 0.3)); return [24 * k, 17 * k, 13 * k]; });      // thick dark acetate
  fill('lens', (u, v) => { const glint = 46 * ss(0.09, 0, Math.abs(u + v * 0.9 - 0.62)) + 26 * ss(0.05, 0, Math.abs(u + v * 0.9 - 0.82)), sky = 1 - v; return [18 + 16 * sky + glint, 20 + 19 * sky + glint, 24 + 26 * sky + glint * 1.15]; });
  fill('gold', (u, v, x, y) => { const k = 0.8 + 0.4 * noise(x >> 1, y >> 1); return [214 * k, 166 * k, 78 * k]; });
  fill('brass', (u, v) => { const d = Math.hypot(u - 0.35, v - 0.35), g = P.glint * ss(0.34, 0.05, d), k = 0.75 + 0.5 * ss(0.8, 0.1, d); return P.snap.map((c) => c * k + g); });      // the snaps
  fill('lining', (u, v, x, y) => canvas(1 + (P.light ? 0.04 : 0.12) * Math.sin(u * 40), x, y, P.lining));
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
  close: { front: 6, hole: 4, back: 8, neck: 3, pit: 2, down: 10, rings: [0.08, 0.19, 0.32, 0.42, 0.49, 0.56, 0.67, 0.79, 0.89, 0.97], hat: 16, lens: 14, small: true, lining: true },
  mid: { front: 3, hole: 2, back: 6, neck: 2, pit: 2, down: 6, rings: [0.14, 0.36, 0.5, 0.66, 0.97], hat: 12, lens: 10, small: false, lining: true },
  lean: { front: 2, hole: 1, back: 4, neck: 1, pit: 1, down: 4, rings: [0.5, 0.97], hat: 8, lens: 4, small: false, lining: true, bare: true, flat: true, specs: true },      // the middle level of the half-size set
  far: { front: 1, hole: 1, back: 2, neck: 1, pit: 1, down: 2, rings: [0.97], hat: 4, lens: 4, small: false, lining: false, bare: true, flat: true },
};

/**
 * `w` is the welded vertex list (positions posed to our rest, the eyes of `face` in the same space), `part` the triangles by picture.
 * Shapes the head and the trousers under the clothes, takes away what the hat and coat cover and returns the kit's triangles for each
 * level; vertices are appended to `w`.
 */
export function mcbibbimsKit(w, part, { face, jointPos, rect, atlas }) {
  const [AW, AH] = atlas, { LEye, REye } = face, eyeY = LEye.y;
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

  // the trouser legs are let down over the shoes. The jeans are told from the boots by their place in the picture (its two upper corners);
  // they end in a turned-up cuff well above the ankle, so their lower part is stretched down to the instep.
  {
    const isJeans = (i) => { const u = w.uv[i * 2] * AW, v = w.uv[i * 2 + 1] * AH; return v < 420 && (u < 318 || u > 708); };
    const legs = used(['body']).filter((i) => isJeans(i) && P(i)[1] < 0.34);
    const low = Math.min(...legs.map((i) => P(i)[1]));
    if (process.env.MCBIBBIMS_LOG) console.log('jeans verts', legs.length, 'lowest', low.toFixed(3));
    for (const i of legs) {
      const [x, y, z] = P(i), s = x < 0 ? -1 : 1, [, k, a] = legJoints(s), t = clamp((y - low) / (0.34 - low));
      const c = lerp3(a, k, clamp((y - a[1]) / (k[1] - a[1]))), dx = x - c[0], dz = z - c[2], r = Math.hypot(dx, dz) || 1e-6;
      const floor = dz < 0 ? 0.076 : 0.060, ny = mix(floor, 0.34, t), nr = mix(0.081 + (dz < 0 ? 0.004 : 0), r, ss(0, 0.7, t));      // a break over the instep, lower at the heel
      let nx = c[0] + (dx / r) * nr; if (nx * s < 0.004) nx = s * 0.004;
      setP(i, [nx, ny, c[2] + (dz / r) * nr]);
      for (let q = 0; q < 4; q++) if (w.ji[i * 4 + q] >= 12) w.ji[i * 4 + q] = w.ji[i * 4 + q] === 12 ? 9 : 11;      // the hem hangs with the shin, not the foot
    }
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
  const hem = kneeY + 0.06, pitY = shY - 0.14, top = shY + 0.095;

  // ---- the coat's envelope below the armpit: a hull of the body at each height, hung like cloth
  const NA = 72, NY = 48, dy = (pitY + 0.09 - hem) / (NY - 1), env = [];
  for (let k = 0; k < NY; k++) {
    const y = pitY + 0.09 - k * dy, slab = trunk.filter((s) => Math.abs(s.p[1] - y) < Math.max(0.028, dy) && Math.abs(s.p[0]) < (y > hipY + 0.1 ? 0.175 : 0.24)).map((s) => [s.p[0], s.p[2]]), h = hull(slab);
    env.push(Array.from({ length: NA }, (_, j) => { const th = (j / NA) * 2 * Math.PI; return reach(h, 0, zc, Math.sin(th), -Math.cos(th)); }));
  }
  for (let k = 0; k < NY; k++) {
    const y = pitY + 0.09 - k * dy;
    for (let j = 0; j < NA; j++) {
      let r = env[k][j] + 0.017 + 0.007 * ss(shY - 0.2, hipY, y);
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
  const gap = (y) => (y > pitY ? mix(0.4, 0.62, ss(pitY, shY + 0.05, y)) : y > hipY ? mix(0.34, 0.4, ss(hipY, pitY, y)) : mix(0.48, 0.34, ss(hem, hipY, y)));
  const fold = (th, y) => Math.sin(th * 9 + Math.sin(y * 9) * 1.3) * 0.009 * ss(hipY + 0.02, hem + 0.1, y) + Math.sin(y * 95 + Math.sin(th * 3) * 2) * 0.0035 * ss(hipY - 0.02, hipY + 0.07, y) * ss(pitY - 0.03, pitY - 0.12, y);
  const atY = (th, y) => { const r = radius(th, y) + fold(th, y); return [Math.sin(th) * r, y, zc - Math.cos(th) * r]; };

  // ---- the shoulders: from the collar, down a slope, to the edge where the sleeve is set in
  const neckZ = S[3].z - 0.008;
  const neckPt = (th) => { const c = Math.cos(th), r = 1 / Math.hypot(Math.sin(th) / 0.088, c / (c > 0 ? 0.082 : 0.090)); return [Math.sin(th) * r, mix(shY + 0.094, shY + 0.048, ss(-0.2, 1, c)), neckZ - c * r]; };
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
      const k = ss(hipY + 0.05, hipY - 0.2, y) * 0.93, left = ss(0.085, -0.085, p[0]);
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

    // ---- the collar: wide, flat, folded down on the shoulders; its points and short lapels lie along the open front
    {
      const g0 = gap(shY + 0.06), n = res.small ? 16 : res.bare ? 6 : 10;
      const th = Array.from({ length: n + 1 }, (_, j) => mix(g0 + 0.02, 2 * Math.PI - g0 - 0.02, j / n));
      const R = res.neck;
      const stand = lay(th.map((a) => [a, 0, 0.004])).map((i, j) => { V[i][1] += 0.024 * ss(0.7, -0.2, Math.cos(th[j])) + 0.004; return i; });
      const fold_ = lay(th.map((a) => [a, R * 0.22, 0.020]));
      const edge = lay(th.map((a, j) => [a, R * (j === 0 || j === n ? 1.3 : 1.02), 0.012]));
      const up = () => [0, 1, 0];
      strip(stand, fold_, (j) => ['flap', j / n, 0.02], (j) => ['flap', j / n, 0.3], up);
      strip(fold_, edge, (j) => ['flap', j / n, 0.3], (j) => ['flap', j / n, 1], (p) => [p[0], 0.6, p[2] - zc]);
      lip(edge, [0, -0.3, 0]);
      // lapels
      const L = res.small ? 6 : res.bare ? 2 : 4, end = rowAt(shY - 0.2);
      for (const side of [1, -1]) {
        const a = (q) => (side > 0 ? q : 2 * Math.PI - q);
        const col = (k) => Array.from({ length: L + 1 }, (_, i) => {
          const t = i / L, r = mix(R * 0.6, end, t), wide = mix(0.50, 0.05, Math.pow(t, 0.8)) * (i === 2 && res.small ? 0.74 : 1);
          const g = gap(sample(g0, r, 0).p[1]);
          return [a(g + 0.01 + wide * k), r, k === 0 ? 0.005 : k < 0.9 ? 0.019 : 0.012];
        });
        const c0 = lay(col(0)), c1 = lay(col(0.55)), c2 = lay(col(1));
        const out = (p) => [p[0], 0.2, p[2] - zc];
        strip(c0, c1, (i) => ['flap', 0.1, i / L * 0.6], (i) => ['flap', 0.5, i / L * 0.6], out);
        strip(c1, c2, (i) => ['flap', 0.5, i / L * 0.6], (i) => ['flap', 0.95, i / L * 0.6 + 0.35], out);
      }
    }
    // ---- pockets: a flapped one on the left of the chest, a big patch low on each side, small brass snaps
    const disc = (q, r) => {
      const { p, n } = q, t = unit(cross([0, 1, 0], n)), b = unit(cross(n, t)), c = point(add(p, n, 0.004), q.w);
      const ring = Array.from({ length: 7 }, (_, i) => { const a = (i / 6) * 2 * Math.PI; return point(add(add(add(p, t, Math.cos(a) * r), b, Math.sin(a) * r), n, 0.0012), q.w); });
      for (let i = 0; i < 6; i++) { const f = [c, ring[i], ring[i + 1]], [x, y, z] = f.map((k) => V[k]); tri(dot(cross(sub(y, x), sub(z, x)), n) < 0 ? [c, ring[i + 1], ring[i]] : f, [['brass', 0.35, 0.35], ['brass', 0, 1], ['brass', 1, 1]]); }
    };
    if (!res.bare) {
      const cols = res.small ? 4 : 3;
      /** a panel on the coat from th0 to th1, from height y0 down to y1 */
      const panel = (th0, th1, y0, y1, key, out, nr, droop = 0) => {
        const g = Array.from({ length: nr + 1 }, (_, i) => lay(Array.from({ length: cols + 1 }, (_, j) => [mix(th0, th1, j / cols), rowAt(mix(y0, y1, i / nr) - (i === nr ? droop * Math.sin(Math.PI * j / cols) : 0)), out])));
        const o = (p) => [p[0], 0, p[2] - zc];
        for (let i = 0; i < nr; i++) strip(g[i], g[i + 1], (j) => [key, j / cols, i / nr], (j) => [key, j / cols, (i + 1) / nr], o);
        lip(g[nr], [0, -1, 0]);
        for (const [c, d] of [[0, th0 - th1], [cols, th1 - th0]]) { const e = g.map((row) => row[c]), low = e.map((i) => point(add(V[i], unit(sub(V[i], [0, V[i][1], zc])), -0.006), Wt[i])); const a = (th0 + th1) / 2 + d / 2; strip(e, low, () => ['dark', 0, 0], () => ['dark', 1, 1], () => [Math.cos(a) * Math.sign(d), 0, Math.sin(a) * Math.sign(d)]); }
      };
      const L = (q) => 2 * Math.PI - q;      // the wearer's left (-x)
      panel(L(1.02), L(0.58), shY - 0.115, shY - 0.235, 'flap', 0.006, res.small ? 3 : 2);
      panel(L(1.05), L(0.55), shY - 0.11, shY - 0.152, 'flap', 0.012, 1, 0.012);
      disc(sample(L(0.8), rowAt(shY - 0.146), 0.016), 0.0075);
      for (const s of [1, -1]) {
        const a = (q) => (s > 0 ? q : L(q));
        const [t0, t1] = [Math.min(a(0.62), a(1.34)), Math.max(a(0.62), a(1.34))];
        panel(t0, t1, hipY - 0.01, hipY - 0.215, 'flap', 0.010, res.small ? 3 : 2);
        panel(t0 - 0.025, t1 + 0.025, hipY + 0.006, hipY - 0.048, 'flap', 0.017, 1, 0.014);
        disc(sample(a(0.98), rowAt(hipY - 0.04), 0.022), 0.008);
      }
      if (res.small) for (let i = 0; i < 4; i++) { const y = mix(shY - 0.2, hipY + 0.02, i / 3); disc(sample(gap(y) + 0.09, rowAt(y), 0.003), 0.0085); }
    }
    emit();

    // ---- the hat: soft felt, a tall pinched crown, a wide brim with a slight curve, a narrow band
    const headW = () => new Map([[3, 1]]);
    {
      const m = res.hat, y0 = eyeY + 0.043;
      const skull = used(['head']).map(P).filter((p) => Math.abs(p[1] - (y0 + 0.008)) < 0.022);
      const xs = skull.map((q) => q[0]), zs = skull.map((q) => q[2]);
      const rx = (Math.max(...xs) - Math.min(...xs)) / 2 + 0.006, rz = (Math.max(...zs) - Math.min(...zs)) / 2 + 0.006, cz = (Math.min(...zs) + Math.max(...zs)) / 2;
      const tip = (p) => [p[0], p[1] + (cz - p[2]) * 0.13, p[2]];
      const at = (th, y, k, extra = 0) => [Math.sin(th) * (rx * k + extra), y, cz - Math.cos(th) * (rz * k + extra)];
      const loop = (fn) => Array.from({ length: m }, (_, j) => point(tip(fn((j / m) * 2 * Math.PI)), headW()));
      const H = 0.104;
      const wrap = (th) => Math.atan2(Math.sin(th), Math.cos(th));
      const pinch = (th) => Math.exp(-(((Math.abs(wrap(th)) - 0.55) / 0.36) ** 2));      // two dents at the front
      const round = (j, n) => j / n;
      const crown = [
        loop((th) => at(th, y0 - 0.006, 1, 0.006)),
        loop((th) => at(th, y0 + 0.016, 1, 0.006)),
        loop((th) => at(th, y0 + H * 0.46, 0.985 - 0.07 * pinch(th), 0.004)),
        loop((th) => at(th, y0 + H * 0.74, 0.93 - 0.2 * pinch(th), 0.003)),
        loop((th) => at(th, y0 + H * 0.93 + 0.006 * Math.cos(th), 0.83 - 0.27 * pinch(th))),
        loop((th) => at(th, y0 + H + 0.008 * Math.cos(th) - 0.006 * pinch(th), 0.62 - 0.22 * pinch(th))),
        loop((th) => at(th, y0 + H - 0.008 + 0.006 * Math.cos(th), 0.34 * (1 - 0.3 * Math.abs(Math.sin(th))))),
      ];
      const out = (p) => [p[0], (p[1] - y0 - H * 0.35) * 1.4, p[2] - cz];
      if (res.flat) crown.splice(0, crown.length, ...(res.hat < 6 ? [crown[0], crown[4]] : [crown[0], crown[3], crown[5]]));      // coarse levels: a cone of a crown and a one-ring brim
      for (let r = 0; r < crown.length - 1; r++) strip(crown[r], crown[r + 1], (j) => ['felt', round(j, m), r / crown.length], (j) => ['felt', round(j, m), (r + 1) / crown.length], out, true);
      const c0 = point(tip([0, y0 + H - 0.024, cz]), headW()), last = crown[crown.length - 1];      // the crease along the top
      for (let j = 0; j < m; j++) { const f = [c0, last[j], last[(j + 1) % m]], [a, b, c] = f.map((i) => V[i]); tri(cross(sub(b, a), sub(c, a))[1] < 0 ? [c0, last[(j + 1) % m], last[j]] : f, [['felt', 0.5, 0.5], ['felt', 0, 0.9], ['felt', 0.3, 0.9]]); }
      const brimPt = (th, q, under) => {
        const p = at(th, 0, 1, 0.006 + q * 0.072);
        p[1] = y0 + q * q * (0.020 * Math.sin(th) ** 2 - 0.013 * Math.max(0, Math.cos(th)) + 0.008 * Math.max(0, -Math.cos(th))) - under;
        return p;
      };
      for (const [under, up] of res.hat < 6 ? [[0, 1]] : [[0, 1], [0.0055, -1]]) {
        const rings = (res.flat ? [0, 1] : [0, 0.4, 0.75, 1]).map((q) => loop((th) => brimPt(th, q, under)));
        for (let r = 0; r < rings.length - 1; r++) strip(rings[r], rings[r + 1], (j) => ['felt', j / m, under ? 0.05 : 0.4 + r * 0.2], (j) => ['felt', j / m, under ? 0.15 : 0.6 + r * 0.2], () => [0, up, 0], true);
        if (up > 0 && !res.flat) { const low = loop((th) => brimPt(th, 1, 0.0055)); strip(rings[3], low, (j) => ['felt', j / m, 0.95], (j) => ['felt', j / m, 0.2], (p) => [p[0], 0, p[2] - cz], true); }
      }
      emit();
      if (!res.flat) strip(loop((th) => at(th, y0 - 0.001, 1, 0.0085)), loop((th) => at(th, y0 + 0.017, 1, 0.0082)), (j) => ['band', j / m, 0], (j) => ['band', j / m, 1], out, true);
      emit();
    }
    // ---- sunglasses: thick rounded squares of dark acetate that follow the face round, arms back to the ears
    if (!res.bare) {
      let brow = LEye.z - 0.03;
      for (const s of samples) if (s.head && Math.abs(s.p[0]) > 0.012 && Math.abs(s.p[0]) < 0.058 && Math.abs(s.p[1] - eyeY) < 0.019 && s.p[2] < brow) brow = s.p[2];
      const z = brow - 0.007, mx = (LEye.x + REye.x) / 2, cx = Math.abs(LEye.x - REye.x) / 2 + 0.002, y = eyeY - 0.003;
      const wrap = (x) => z + Math.pow(Math.max(0, Math.abs(x - mx) - 0.012), 2) * 7.5;      // curves back toward the temples
      const nq = res.lens, sq = (a, hw, hh) => { const c = Math.cos(a), si = Math.sin(a), e = 0.5; return [Math.sign(c) * Math.pow(Math.abs(c), e) * hw, Math.sign(si) * Math.pow(Math.abs(si), e) * hh]; };
      for (const s of [-1, 1]) {
        const ex = mx + s * cx;
        const ring = (hw, hh, dz, dyy = 0) => Array.from({ length: nq }, (_, i) => { const [dx, dY] = sq((i / nq) * 2 * Math.PI, hw, hh); return point([ex + dx, y + dY + dyy, wrap(ex + dx) + dz], headW()); });
        const o = ring(0.0292, 0.0215, 0.0008), f = ring(0.0274, 0.0198, -0.0032), i = ring(0.0222, 0.0150, -0.0030, -0.0008), l = ring(0.0216, 0.0145, 0.0004, -0.0008);
        const b = ring(0.0292, 0.0215, 0.0062);
        const away = (p) => [p[0] - ex, p[1] - y, 0];
        const uv = (v) => (j) => ['frame', (j % nq) / nq, v];
        strip(b, o, uv(0.8), uv(0.3), away, true); strip(o, f, uv(0.3), uv(0.05), (p) => [p[0] - ex, p[1] - y, -0.02], true);
        strip(f, i, uv(0.2), uv(0.55), () => [0, 0, -1], true); strip(i, l, uv(0.7), uv(0.9), (p) => [ex - p[0], y - p[1], -0.004], true);
        const c = point([ex, y - 0.001, wrap(ex) - 0.0008], headW());
        const luv = (p) => ['lens', 0.5 + (p[0] - ex) / 0.046, 0.5 - (p[1] - y) / 0.031];
        for (let j = 0; j < nq; j++) { let t = [c, l[j], l[(j + 1) % nq]]; const [p, q, r] = t.map((k) => V[k]); if (cross(sub(q, p), sub(r, p))[2] > 0) t = [c, t[2], t[1]]; tri(t, t.map((k) => luv(V[k]))); }
        // the arm: a thick temple from the corner of the frame back over the ear
        const pts = [[ex + s * 0.0284, y + 0.011, wrap(ex + s * 0.0284) + 0.002], [mx + s * 0.079, y + 0.011, z + 0.028], [mx + s * 0.086, y + 0.008, LEye.z + 0.088], [mx + s * 0.080, y - 0.012, LEye.z + 0.112]];
        for (const [o0, o1, nrm] of [[[0, 0.0042], [0, -0.0032], [s, 0, 0]], [[s * -0.003, 0.0042], [s * 0, 0.0042], [0, 1, 0]]]) strip(pts.map((p) => point(add(p, [o0[0], o0[1], 0]), headW())), pts.map((p) => point(add(p, [o1[0], o1[1], 0]), headW())), (j) => ['frame', j / 3, 0.2], (j) => ['frame', j / 3, 0.6], () => nrm);
      }
      // the bridge
      const br = (dyy, dz) => [-1, 0, 1].map((k) => point([mx + k * (cx - 0.026), y + dyy - Math.abs(k) * 0.0015, z + dz - (k === 0 ? 0.0015 : 0)], headW()));
      strip(br(0.0125, -0.001), br(0.006, -0.001), (j) => ['frame', j / 2, 0.1], (j) => ['frame', j / 2, 0.5], () => [0, 0, -1]);
      emit();
    }
    if (res.bare) {      // from far off: two dark squares
      let brow = LEye.z - 0.03;
      for (const s of samples) if (s.head && Math.abs(s.p[0]) > 0.012 && Math.abs(s.p[0]) < 0.058 && Math.abs(s.p[1] - eyeY) < 0.019 && s.p[2] < brow) brow = s.p[2];
      for (const [x0, x1] of [[-0.064, -0.004], [0.004, 0.064]]) {
        const q = [[x0, eyeY + 0.016], [x1, eyeY + 0.016], [x1, eyeY - 0.022], [x0, eyeY - 0.022]].map(([x, y]) => point([x, y, brow - 0.008 + Math.abs(x) * 0.12], headW()));
        for (const f of [[0, 1, 2], [0, 2, 3]]) { const [a, b, c] = f.map((i) => V[q[i]]); const g = cross(sub(b, a), sub(c, a))[2] > 0 ? [f[0], f[2], f[1]] : f; tri(g.map((i) => q[i]), g.map(() => ['lens', 0.5, 0.8])); }
      }
      emit();
    }
    if (!res.bare) {
      // ---- one small dangling earring: a stem at the lobe and a drop
      const lobe = samples.filter((s) => s.head && s.p[0] < -0.055 && s.p[1] < eyeY - 0.028 && s.p[1] > eyeY - 0.055 && s.p[2] > LEye.z + 0.055 && s.p[2] < LEye.z + 0.13);
      if (lobe.length) {
        const low = lobe.reduce((a, b) => (b.p[0] < a.p[0] ? b : a)).p, c = [low[0] - 0.003, low[1] - 0.009, low[2]];
        const rings = [[0.011, 0.0012], [-0.004, 0.0012], [-0.012, 0.0045], [-0.021, 0.0004]].map(([yy, r]) => Array.from({ length: 4 }, (_, j) => point([c[0] + Math.cos(j * Math.PI / 2) * r, c[1] + yy, c[2] + Math.sin(j * Math.PI / 2) * r], headW())));
        for (let r = 0; r < 3; r++) strip(rings[r], rings[r + 1], (j) => ['gold', j / 4, r / 3], (j) => ['gold', j / 4, (r + 1) / 3], (p) => [p[0] - c[0], 0, p[2] - c[2]], true);
      }
      // ---- a thin chain from the neck down the front of the shirt
      const front = trunk.filter((s) => s.p[2] < zc && s.p[1] > shY - 0.3);
      const zAt = (x, y) => { let best = zc; for (const s of front) if (Math.abs(s.p[0] - x) < 0.022 && Math.abs(s.p[1] - y) < 0.022) best = Math.min(best, s.p[2]); return best - 0.0055; };
      const n = res.small ? 17 : 9, path = Array.from({ length: n }, (_, i) => { const t = (i / (n - 1)) * 2 - 1; return [t * 0.06, shY - 0.14 + Math.pow(Math.abs(t), 1.7) * 0.165]; });
      const [c0, c1] = [-0.002, 0.002].map((o) => path.map(([x, y]) => { const p = [x, y + o, zAt(x, y)]; return point(p, bodyWeights(p)); }));
      strip(c0, c1, (j) => ['gold', (j % 3) / 2, 0], (j) => ['gold', (j % 3) / 2, 1], () => [0, 0.3, -1]);
      emit();
    }
    return idx.slice();
  };

  const levels = { close: build(RES.close), mid: build(RES.mid), lean: build(RES.lean), far: build(RES.far) };
  if (process.env.MCBIBBIMS_LOG) console.log('kit triangles', Object.entries(levels).map(([k, v]) => `${k} ${v.length / 3}`).join(', '));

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
    return behind > gap(p[1]) + (p[1] > shY ? 0.45 : 0.2) ? [0, p[1] > shY ? p[1] - 0.05 : p[1], zc] : 0;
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
  for (const i of used(['body'])) { const to = drawn.get(i); if (to && P(i)[1] <= hatLine) { const p = P(i), d = Math.hypot(...sub(p, to)); setP(i, lerp3(p, to, Math.min(0.3, 0.015 / (d || 1)))); } }
  return levels;
}
