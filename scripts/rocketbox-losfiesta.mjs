// LOSFIESTA: the owner himself, at his own wish (27 Dec 2026): "Los Fiesta", a DJ and rave kid. Painted by this code from what his photos show; no photo of him is here or in any picture.
// Look 1: a brown ribbed track suit with cream striping down the arms and legs, a small stitched zigzag, a sage tee, wide trousers, white trainers; brown hair going grey at the sides, moustache, stubble.
import { raster } from './rocketbox-paint.mjs';
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a + (b - a) * t;
const noise = (i, j) => { const s = Math.sin(i * 12.9898 + j * 78.233) * 43758.5453; return s - Math.floor(s); };
const soft = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, f = (t) => t * t * (3 - 2 * t); return mix(mix(noise(i, j), noise(i + 1, j), f(u)), mix(noise(i, j + 1), noise(i + 1, j + 1), f(u)), f(v)); };

export { clamp, ss, mix, noise, soft, bleed };

/** LOSFIESTA2 (the owner, 29 Dec: "my face isn't the best likeness", with eight more photos): where the hair grows. Angles about the middle of
 * the head: `th` from straight up, `ph` round from the front. Returns th, ph and `line`, the angle at which the hair ends on that side: a
 * forelock in the middle, deep bays at the temples, the source's own line from over the ears back. */
export function hairAt(x, y, z, face) {
  const cy = face.LEye.y + 0.03, cz = face.LEye.z + 0.074, vx = Math.abs(x), vy = y - cy, vz = z - cz, l = Math.hypot(vx, vy, vz) || 1;
  const th = Math.acos(clamp(vy / l, -1, 1)) * 57.2958, ph = Math.atan2(vx, -vz) * 57.2958;
  const bay = Math.exp(-(((ph - 38) / 15) ** 2)), line = ph > 66 ? 999 : 55 - 15 * bay;
  return { th, ph, line, cy, cz, l };
}

/** each look is one row: change the colours, bake again */
export const LOOK = { cloth: [80, 56, 42], stripe: [222, 205, 178], tee: [106, 117, 104], hair: [56, 42, 33], skin: [0.985, 0.962, 0.9] };

/** his build and face: longer and narrower, hollow under the cheekbones, a long straight nose, thin lips; trousers cut wide */
export function shapeLosFiesta(prims, face, J) {
  const N = { ...face.MNose }, M = { x: 0, y: face.MBottomLip.y + 0.006, z: face.MBottomLip.z }, eye = face.LEye.y, near = (x, y, z, c, r) => Math.exp(-(((x - c.x) ** 2 + (y - c.y) ** 2 + (z - c.z) ** 2) / (r * r)));
  const P = prims.get('head').pos;
  for (const key of ['head', 'opacity']) { const p = prims.get(key); if (!p) continue; for (let i = 0; i < p.pos.length / 3; i++) {
    let h = 0; for (let c = 0; c < 4; c++) if (p.ji[i * 4 + c] === 3) h += p.jw[i * 4 + c]; if (h <= 0) continue;
    const x = p.pos[i * 3], y = p.pos[i * 3 + 1], z = p.pos[i * 3 + 2], s = Math.sign(x) || 1, ax = Math.abs(x); let dx = 0, dy = 0, dz = 0;
    dx -= x * 0.082; dy -= (eye - y) * 0.11 * ss(eye, eye - 0.06, y) * ss(eye - 0.16, eye - 0.12, y);
    const cheek = near(ax, y, z, { x: 0.052, y: M.y + 0.012, z: M.z + 0.04 }, 0.026); dx -= s * 0.0092 * cheek; dz += 0.0028 * cheek;
    const bone = near(ax, y, z, { x: 0.05, y: eye - 0.032, z: M.z + 0.032 }, 0.016); dx += s * 0.003 * bone; dz -= 0.0018 * bone;
    const jaw = near(ax, y, z, { x: 0.055, y: M.y - 0.03, z: M.z + 0.06 }, 0.032); dx -= s * 0.0062 * jaw;
    const nose = ss(0.017, 0.006, ax) * ss(eye + 0.012, eye - 0.008, y) * ss(N.y - 0.016, N.y - 0.004, y) * ss(N.z + 0.045, N.z + 0.02, z); dz -= 0.0085 * nose * (0.7 + 0.3 * ss(eye - 0.01, N.y, y));
    const tip = near(x, y, z, N, 0.014); dy -= 0.005 * tip; dz -= 0.0035 * tip; dx += x * 0.07 * tip; const wing = near(ax, y, z, { x: 0.016, y: N.y + 0.004, z: N.z + 0.018 }, 0.009); dx += s * 0.0016 * wing; dy -= 0.002 * wing;
    const chin = near(x, y, z, { x: 0, y: M.y - 0.036, z: M.z + 0.004 }, 0.018); dz -= 0.0025 * chin; dy -= 0.004 * chin;
    const lip = near(x * 0.55, y, z, M, 0.012); dy += (M.y - y) * 0.3 * lip;
    const brow = near(ax, y, z, { x: 0.028, y: eye + 0.017, z: face.LEye.z - 0.012 }, 0.014); dz -= 0.0038 * brow; dy -= 0.0026 * brow; const lid = near(ax, y, z, { x: Math.abs(face.LEye.x), y: eye + 0.0075, z: face.LEye.z - 0.011 }, 0.0085); dy -= 0.0033 * lid;
    const ear = near(ax, y, z, { x: 0.08, y: eye - 0.022, z: J[3].z }, 0.022); dx += s * 0.0075 * ear;
    p.pos[i * 3] += dx * h; p.pos[i * 3 + 1] += dy * h; p.pos[i * 3 + 2] += dz * h;
  } }
  // hair: neat (the owner, 27 Dec: "less messy hair the first was good") but his own: swept up and back off a high forehead, fullest over the
  // forelock, close at the sides. Along the ray from the middle of the head, so the painted line stays where it is.
  { const p = prims.get('head'); for (let i = 0; i < P.length / 3; i++) { const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2], a = hairAt(x, y, z, face); if (a.th > 66) continue;
    const grows = a.line > 900 ? 1 : mix(ss(a.line + 5, a.line - 7, a.th), 1, ss(46, 64, a.ph)), top = ss(64, 34, a.th), fore = Math.exp(-((a.ph / 34) ** 2)) * ss(58, 36, a.th) * ss(2, 24, a.th);
    const k = grows * (0.0085 * top + 0.0055 * fore + (soft(x * 60 + 7, z * 22) - 0.5) * 0.003 * top);
    p.pos[i * 3] += (x / a.l) * k; p.pos[i * 3 + 1] += ((y - a.cy) / a.l) * k; p.pos[i * 3 + 2] += ((z - a.cz) / a.l) * k; } }
  // the trouser legs (their own islands in the picture) hang wide from the knee
  const b = prims.get('body'); for (let i = 0; i < b.pos.length / 3; i++) { const u = b.uv[i * 2], v = b.uv[i * 2 + 1]; if (v > 0.47 || (u > 0.32 && u < 0.69)) continue; const x = b.pos[i * 3], y = b.pos[i * 3 + 1], z = b.pos[i * 3 + 2], L = x < 0 ? 8 : 10, A = x < 0 ? 12 : 13, t = clamp((J[L].y - y) / (J[L].y - J[A].y)), cx = mix(J[L].x, J[A].x, t), cz = mix(J[L].z, J[A].z, t), k = 1 + 0.05 * ss(0.05, 0.3, t) + 0.2 * ss(0.3, 1, t); b.pos[i * 3] = cx + (x - cx) * mix(k, 1, 0.35); b.pos[i * 3 + 2] = cz + (z - cz) * k; }
}

function bleed(d, isl, n, painted, rounds = 8) { let edge = []; const done = Uint8Array.from(isl, (i) => (i >= 0 ? 1 : 0)); for (let t = 0; t < n * n; t++) if (painted[t]) edge.push(t); for (let r = 0; r < rounds; r++) { const next = []; for (const t of edge) for (const q of [t - 1, t + 1, t - n, t + n]) { if (q < 0 || q >= n * n || done[q]) continue; done[q] = 1; next.push(q); for (let c = 0; c < 3; c++) d[q * 4 + c] = d[t * 4 + c]; } edge = next; } }

export function paintLosFiesta(pictures, prims, uvPos, { face, jointPos, eyes }) {
  const eyeY = face.LEye.y, mouthY = face.MBottomLip.y + 0.006, nose = face.MNose, L = LOOK;
  { // ---- head
    const n = pictures.head.width, d = pictures.head.data, H = raster(prims.get('head'), uvPos.head, n), painted = new Uint8Array(n * n);
    const sizes = new Map(); for (const v of H.isl) if (v >= 0) sizes.set(v, (sizes.get(v) ?? 0) + 1); const skinIsland = [...sizes].sort((p, q) => q[1] - p[1])[0][0]; // the face and scalp: the biggest piece of the picture
    if (eyes?.width === n) for (let y = Math.round(0.84 * n); y < n; y++) for (let x = Math.round(0.2 * n); x < 0.352 * n; x++) { const i = (y * n + x) * 4; for (let c = 0; c < 3; c++) d[i + c] = eyes.data[i + c]; } // brown eyes
    // the bare forehead's own colour, for the skin that takes the place of the source's low hairline
    const brow0 = [0, 0, 0, 0]; for (let t = 0; t < n * n; t += 7) { if (H.isl[t] !== skinIsland) continue; const y = H.P[t * 3 + 1], ax = Math.abs(H.P[t * 3]), i = t * 4; if (ax < 0.03 && y > eyeY + 0.03 && y < eyeY + 0.048 && 0.3 * d[i] + 0.59 * d[i + 1] + 0.11 * d[i + 2] > 120) { brow0[0] += d[i]; brow0[1] += d[i + 1]; brow0[2] += d[i + 2]; brow0[3]++; } }
    for (let c = 0; c < 3; c++) brow0[c] /= brow0[3] || 1;
    for (let t = 0; t < n * n; t++) {
      if (H.isl[t] < 0) continue; const px = t % n, py = (t / n) | 0; if (H.isl[t] !== skinIsland) continue; // mouth and eyes are islands of their own
      const x = H.P[t * 3], y = H.P[t * 3 + 1], z = H.P[t * 3 + 2], ax = Math.abs(x), i = t * 4, lum = 0.3 * d[i] + 0.59 * d[i + 1] + 0.11 * d[i + 2], g = noise(px, py), g2 = soft(px / 3, py / 3), g3 = soft(px / 1.7, py / 6);
      const redness = d[i] / (d[i + 2] + 1); let hairy = ss(108, 74, lum) * Math.max(ss(eyeY + 0.026, eyeY + 0.036, y), ss(face.LEye.z + 0.035, face.LEye.z + 0.062, z)) * (1 - ss(1.2, 0.8, Math.hypot((z - face.LEye.z - 0.092) / 0.019, (y - eyeY + 0.022) / 0.034)));
      { // LOSFIESTA2: his hairline. Past the line the source's hair gives way to forehead; a few fine hairs thin out over the first fingers' width
        const A = hairAt(x, y, z, face), gone = A.line > 900 ? 0 : ss(A.line - 5, A.line + 5, A.th + (g2 - 0.5) * 9 + (soft(px / 25, py / 25) - 0.5) * 7) * ss(62 + (g2 - 0.5) * 8, 44, A.ph) * ss(eyeY + 0.022, eyeY + 0.036, y);
        if (gone > 0) { const wisp = ss(A.line + 16, A.line + 1, A.th) * (soft(px / 1.3, py / 9) > 0.55 ? 0.55 : 0.1), sh = 0.86 + 0.06 * soft(px / 40, py / 40) - 0.08 * ss(A.line + 14, A.line, A.th) - 0.1 * ss(40, 62, A.ph);
          const bare = ss(0.25, 0.75, Math.max(hairy, ss(150, 110, lum)));      // only where the source is hair or its shadow
          for (let c = 0; c < 3; c++) d[i + c] = mix(d[i + c], mix(brow0[c] * sh, L.hair[c] * 1.3, wisp), gone * bare); hairy *= 1 - gone; } }
      for (let c = 0; c < 3; c++) d[i + c] = clamp(d[i + c] * mix(L.skin[c], 1, hairy), 0, 255);
      if (redness > 1.5 && !hairy) { d[i] *= 0.965; d[i + 1] *= 1.01; } // the source is pink; he is not
      if (hairy > 0) { // brown on top, grey coming in over the ears
        const grey = ss(eyeY + 0.085, eyeY + 0.01, y) * 0.62 + 0.1, k = 0.3 + (lum / 62) * 0.5, sil = g3 > 0.56 ? grey : grey * 0.4;
        for (let c = 0; c < 3; c++) d[i + c] = clamp(mix(d[i + c], mix(L.hair[c], [150, 146, 140][c], sil) * k, hairy * 0.85), 0, 255);
      }
      const edge = ss(face.MBottomLip.z + 0.085, face.MBottomLip.z + 0.045, z), front = edge > 0;
      { // LOSFIESTA2: a short full beard, grey on the chin and jaw, running up to the sideburns; the moustache below stays darker
        const side = ss(face.MBottomLip.z + 0.165, face.MBottomLip.z + 0.12, z), topY = eyeY - 0.079 + clamp(ax - 0.024, 0, 0.05) * 0.72;
        const lipless = ss(0.75, 1.2, Math.hypot(x / 0.029, (y - mouthY + 0.001) / 0.0088)), under = ss(mouthY - 0.098, mouthY - 0.062, y), notEar = ss(0.95, 1.35, Math.hypot((z - face.LEye.z - 0.092) / 0.019, (y - eyeY + 0.022) / 0.034)) * ss(face.LEye.z + 0.082, face.LEye.z + 0.07, z);
        const b = ss(topY + 0.01, topY - 0.007, y + (g2 - 0.5) * 0.006) * under * lipless * side * notEar * (1 - hairy);
        if (b > 0) { const chin = Math.exp(-((ax / 0.03) ** 2) - (((y - mouthY + 0.032) / 0.02) ** 2)), jaw = ss(mouthY - 0.01, mouthY - 0.04, y);
          const cover = (0.36 + 0.24 * chin + 0.12 * jaw) * (0.6 + 0.8 * g) * (0.85 + 0.3 * g3), white = 0.3 + 0.34 * chin + 0.12 * jaw + (soft(px / 14, py / 14) - 0.5) * 0.2;
          const col = noise(px + 31, py + 17) < white ? [182, 176, 168] : [70, 58, 50];
          for (let c = 0; c < 3; c++) d[i + c] = mix(d[i + c] * (1 - 0.1 * b), col[c], clamp(b * cover, 0, 0.9)); } }
      if (front && hairy < 0.5) {
        // moustache: full, a little ragged, turned down past the corners of the mouth; bare under the nose's middle
        const my = y + ax * ax * 11 - mouthY - 0.0125, mou = ss(1.2, 0.72, Math.hypot(ax / 0.031, my / 0.0056) + (g2 - 0.5) * 0.55) * (1 - 0.35 * ss(0.0035, 0.001, ax));
        const drop = ss(1.2, 0.7, Math.hypot((ax - 0.0285) / 0.0042, (y - mouthY + 0.002) / 0.012) + (g2 - 0.5) * 0.4) * 0.7;
        const m = Math.max(mou, drop) * (0.72 + 0.28 * g3); if (m > 0) { const k = 0.75 + 0.5 * g; for (let c = 0; c < 3; c++) d[i + c] = mix(d[i + c], (g3 > 0.74 ? [150, 144, 136] : [58, 45, 37])[c] * k, m * 0.86); }
        // three days of stubble, greyer on the chin
        const lipless = ss(0.7, 1.15, Math.hypot(x / 0.03, (y - mouthY) / 0.0095)), st = ss(eyeY - 0.055, eyeY - 0.085, y) * ss(mouthY - 0.115, mouthY - 0.06, y) * lipless * (1 - mou), chin = Math.exp(-((ax / 0.024) ** 2) - (((y - mouthY + 0.03) / 0.014) ** 2));
        const dot = ss(0.5, 0.85, noise(px >> 1, py >> 1)) * (0.36 + 0.3 * chin) + 0.1 + 0.1 * chin; if (st > 0) { const col = g2 > 0.6 ? [128, 118, 110] : [74, 60, 52]; for (let c = 0; c < 3; c++) d[i + c] = mix(d[i + c], col[c], st * dot * edge * 0.25); }
        // brows: dark, straight, heavier toward the nose
        const ex = Math.abs(ax - face.REye.x * Math.sign(face.REye.x)), brow = ss(1.15, 0.7, Math.hypot((ax - 0.034) / 0.0235, (y - eyeY - 0.0205 + Math.abs(ax - 0.04) * 0.2) / 0.0044) + (g2 - 0.5) * 0.4); if (brow > 0) for (let c = 0; c < 3; c++) d[i + c] = mix(d[i + c], [52, 41, 35][c] * (0.8 + 0.4 * g), brow * 0.82);
        // tired eyes, hollow cheeks
        const bag = Math.exp(-(((ax - Math.abs(face.LEye.x)) / 0.017) ** 2) - (((y - eyeY + 0.0125) / 0.006) ** 2)) * 0.36, hollow = Math.exp(-(((ax - 0.05) / 0.013) ** 2) - (((y - mouthY - 0.012) / 0.022) ** 2)) * 0.3, sh = 1 - (bag + hollow) * edge; d[i] *= mix(sh, 1, 0.15); d[i + 1] *= sh; d[i + 2] *= sh;
      }
      if (front && hairy < 0.5) { // LOSFIESTA2: the lines of his face: across the forehead, from the nose to the corners of the mouth, by the eyes
        let ln = 0; for (const [k, y0] of [[0, 0.03], [1, 0.039], [2, 0.048], [3, 0.057]]) { const yy = eyeY + y0 + 0.0012 * Math.sin(x * 70 + k * 2.1) - ax * ax * 1.3; ln = Math.max(ln, Math.exp(-(((y - yy) / 0.0011) ** 2)) * ss(0.05, 0.036, ax) * (0.75 + 0.25 * Math.sin(x * 240 + k))); }
        const t2 = clamp((ax - 0.017) / 0.017), fy = mix(nose.y + 0.003, mouthY - 0.006, t2), fold = Math.exp(-(((y - fy - 0.004 * Math.sin(t2 * 3.14)) / 0.0026) ** 2)) * ss(0.014, 0.019, ax) * ss(0.04, 0.034, ax);
        const crow = Math.exp(-(((ax - Math.abs(face.LEye.x) - 0.021) / 0.006) ** 2)) * Math.max(0, Math.sin((y - eyeY) * 900)) * ss(0.012, 0.004, Math.abs(y - eyeY)) * 0.5;
        const k = 1 - (0.11 * ln + 0.22 * fold + 0.12 * crow) * edge; d[i] *= mix(k, 1, 0.2); d[i + 1] *= k; d[i + 2] *= k;
      }
      painted[t] = 1;
    }
    bleed(d, H.isl, n, painted);
  }
  { // ---- the track suit
    const n = pictures.body.width, d = pictures.body.data, was = Uint8Array.from(d), B = raster(prims.get('body'), uvPos.body, n), painted = new Uint8Array(n * n), U = n / 700;
    /** middle of the source's own white stripe on a sleeve or a leg, row by row (it follows the cut of the cloth) */
    const line = (x0, x1, y0, y1) => { const o = []; for (let y = 0; y < n; y++) { let s = 0, c = 0; const yy = y / U; if (yy >= y0 && yy < y1) for (let x = Math.round(x0 * U); x < x1 * U; x++) { const i = (y * n + x) * 4, sat = Math.max(was[i], was[i + 1], was[i + 2]) - Math.min(was[i], was[i + 1], was[i + 2]); if (sat < 45 && was[i] > 120) { s += x; c++; } } o.push(c ? s / c : -1); }
      let last = o.find((v) => v >= 0) ?? ((x0 + x1) / 2) * U; const f = o.map((v) => (v >= 0 ? (last = v) : last)); return f.map((_, y) => { let s = 0, c = 0; for (let k = -12; k <= 12; k++) if (f[y + k] !== undefined) { s += f[y + k]; c++; } return s / c; }); };
    const arm = [line(80, 130, 305, 548), line(570, 620, 305, 548)], leg = [line(85, 115, 0, 280), line(590, 620, 0, 280)];
    /** three cream stripes, each split by a thin brown thread: q across the band, -1..1 */
    const band = (q) => { const a = Math.abs(q); if (a > 1) return 0; const c = Math.min(Math.abs(q), Math.abs(a - 0.7)), w = 0.215; return c < w ? (c < 0.03 ? 0.35 : 1) : 0; };
    const put = (i, col, k) => { for (let c = 0; c < 3; c++) d[i + c] = clamp(col[c] * k, 0, 255); };
    for (let t = 0; t < n * n; t++) {
      if (B.isl[t] < 0) continue; const i = t * 4, r = was[i], g = was[i + 1], b = was[i + 2], lum = 0.3 * r + 0.59 * g + 0.11 * b, sat = Math.max(r, g, b) - Math.min(r, g, b), px = (t % n) / U, py = ((t / n) | 0) / U, x = B.P[t * 3], y = B.P[t * 3 + 1];
      const rib = 1 + 0.05 * Math.sin((t % n) * 1.6) + (noise(t % n, (t / n) | 0) - 0.5) * 0.09 + (soft(px / 9, py / 14) - 0.5) * 0.08; painted[t] = 1;
      if (py < 302 && (px < 215 || px > 485)) { const s = px < 350 ? 0 : 1, q = (px * U - leg[s][(t / n) | 0]) / (13 * U), a = py > 300 ? 0 : band(q), k = clamp(0.55 + (Math.min(lum, 70) / 52) * 0.42, 0.5, 1.2) * rib; put(i, [0, 1, 2].map((c) => mix(L.cloth[c], L.stripe[c], a)), k); continue; }
      if (B.bone[t] >= 12 || (B.bone[t] >= 8 && y < 0.1)) continue; // the trainers stay white
      const sleeve = py > 300 && py < 595 && (px < 215 || px > 485), torso = px >= 215 && px <= 485;
      if ((!sleeve && !torso) || (sleeve && r > 150 && sat >= 60 && r > g * 1.18 && r < g * 2)) { d[i] = r * 0.94; d[i + 1] = g * 1.0; continue; } // hands and shoes stay the photograph's
      if (sleeve && r > 150 && g > 85) { if (sat < 60 || !(r > g * 1.25)) { /* the old stripe */ } else continue; } // skin past the cuff
      const zip = torso && px > 338 && px < 358 && py > 383 && sat < 70 && lum > 70, tee = torso && ((px > 336 && px < 362 && py > 338 && py < 392 && sat < 90 && lum > 62) || (py > 588 && px > 325 && px < 375 && sat < 80 && lum > 100)), pocket = torso && py > 450 && py < 530 && (px < 295 && px > 278 || px > 415 && px < 425) && sat < 70 && lum > 80;
      if (zip || pocket) { put(i, [186, 184, 180], lum / 190); continue; } if (tee) { put(i, L.tee, lum / 205); continue; }
      const fold = sat > 45 ? r / 142 : 0.95; let a = 0, k = clamp(0.35 + 0.65 * fold, 0.45, 1.4) * rib;
      if (sleeve && py < 552) a = band((px * U - arm[px < 350 ? 0 : 1][(t / n) | 0]) / (15 * U));
      if (torso && py > 300 && py < 342 && (px < 322 || px > 377)) a = band((py - 321) / 14);
      put(i, [0, 1, 2].map((c) => mix(L.cloth[c], L.stripe[c], a)), k);
      // a small stitched zigzag on his right breast: our own mark, three crossing peaks
      if (torso && py > 385 && py < 425) { const u = px - 303, v = py - 404, w = 5.6, tri = Math.abs((((u + 14) / w) % 2 + 2) % 2 - 1) * 8 - 4; if (Math.abs(u) < 14 && Math.abs(v - tri) < 1.25) put(i, [232, 222, 206], 0.95 + 0.1 * noise(t % n, py)); }
    }
    bleed(d, B.isl, n, painted);
  }
}
