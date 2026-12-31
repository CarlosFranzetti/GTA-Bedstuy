// LOSFIESTA: the owner himself, at his own wish (27 Dec 2026): "Los Fiesta", a DJ and rave kid. Painted by this code from what his photos show; no photo of him is here or in any picture.
// LOSFIESTA8 (the owner, 31 Dec 19:40): the face of 27 Dec again ("lets go back to the ones above"), with four small changes only: brows 20 percent thicker and a little higher,
// the nose 5 percent longer, a little more hair all round, a bit more grey. LOS_STACHE=0 bakes it without the moustache (he asked for that on 31 Dec 14:00; he chooses).
// LOSFIESTA9 (the owner, 31 Dec 20:10): more grey and more hair; brows 15 percent thicker and 4 percent higher; the moustache some days only, a fifth thicker and
// without the long drop past the corners of the mouth ("not as fu manchu"); a grey baseball cap some days (FRIENDS4).
// LOSFIESTA10 (the owner, 31 Dec 20:30, "were close"): the moustache lower and 24 percent thicker; more hair on top and a full hairline ("not balding"); the face 5 percent wider;
// the lower lip 7 percent bigger; the neck 4 percent longer and 9 percent narrower.
// Look 1: a brown ribbed track suit with cream striping down the arms and legs, a small stitched zigzag, a sage tee, wide trousers, white trainers; brown hair going grey at the sides, moustache, stubble.
import { raster } from './rocketbox-paint.mjs';
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a + (b - a) * t;
const noise = (i, j) => { const s = Math.sin(i * 12.9898 + j * 78.233) * 43758.5453; return s - Math.floor(s); };
const soft = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, f = (t) => t * t * (3 - 2 * t); return mix(mix(noise(i, j), noise(i + 1, j), f(u)), mix(noise(i, j + 1), noise(i + 1, j + 1), f(u)), f(v)); };

export { clamp, ss, mix, noise, soft, bleed };

/** each look is one row: change the colours, bake again */
const STACHE_ENV = process.env.LOS_STACHE !== '0';
// FRIENDS4: his other days are pictures laid over this one (`pictures.looks`, as McBibbims' night): 'clean' is the same head without the moustache,
// 'black' his other outfit (the owner, 31 Dec: a black zip work jacket with a hood, black jeans, a thin chain). No lettering anywhere.
export const BLACK = { cloth: [29, 29, 32], stripe: [29, 29, 32], tee: [46, 46, 49], legs: [26, 28, 35], hair: [56, 42, 33], skin: [1.0, 0.985, 0.93] };
export const LOOK = { cloth: [80, 56, 42], stripe: [222, 205, 178], tee: [106, 117, 104], hair: [56, 42, 33], skin: [1.0, 0.985, 0.93] };

/** his build and face: longer and narrower, hollow under the cheekbones, a long straight nose, thin lips; trousers cut wide */
export function shapeLosFiesta(prims, face, J) {
  const N = { ...face.MNose }, M = { x: 0, y: face.MBottomLip.y + 0.006, z: face.MBottomLip.z }, eye = face.LEye.y, near = (x, y, z, c, r) => Math.exp(-(((x - c.x) ** 2 + (y - c.y) ** 2 + (z - c.z) ** 2) / (r * r)));
  const P = prims.get('head').pos;
  for (const key of ['head', 'opacity']) { const p = prims.get(key); if (!p) continue; for (let i = 0; i < p.pos.length / 3; i++) {
    let h = 0; for (let c = 0; c < 4; c++) if (p.ji[i * 4 + c] === 3) h += p.jw[i * 4 + c]; if (h <= 0) continue;
    const x = p.pos[i * 3], y = p.pos[i * 3 + 1], z = p.pos[i * 3 + 2], s = Math.sign(x) || 1, ax = Math.abs(x); let dx = 0, dy = 0, dz = 0;
    dx -= x * 0.028; dy -= (eye - y) * 0.085 * ss(eye, eye - 0.06, y) * ss(eye - 0.16, eye - 0.12, y);
    const cheek = near(ax, y, z, { x: 0.052, y: M.y + 0.012, z: M.z + 0.04 }, 0.026); dx -= s * 0.0072 * cheek; dz += 0.0022 * cheek;
    const bone = near(ax, y, z, { x: 0.05, y: eye - 0.032, z: M.z + 0.032 }, 0.016); dx += s * 0.002 * bone; dz -= 0.001 * bone;
    const jaw = near(ax, y, z, { x: 0.055, y: M.y - 0.03, z: M.z + 0.06 }, 0.032); dx -= s * 0.0045 * jaw;
    const nose = ss(0.017, 0.006, ax) * ss(eye + 0.012, eye - 0.008, y) * ss(N.y - 0.016, N.y - 0.004, y) * ss(N.z + 0.045, N.z + 0.02, z); dz -= 0.0055 * nose * (0.75 + 0.25 * ss(eye - 0.01, N.y, y));
    const tip = near(x, y, z, N, 0.013); dy -= 0.0058 * tip; dx -= x * 0.1 * tip;
    const chin = near(x, y, z, { x: 0, y: M.y - 0.036, z: M.z + 0.004 }, 0.018); dz -= 0.002 * chin; dy -= 0.0015 * chin;
    const lip = near(x * 0.55, y, z, M, 0.012); dy += (M.y - y) * 0.3 * lip; const low = near(x * 0.5, y, z, { x: 0, y: M.y - 0.0075, z: M.z }, 0.0095); dy -= 0.0009 * low; dz -= 0.0007 * low;
    const brow = near(ax, y, z, { x: 0.028, y: eye + 0.017, z: face.LEye.z - 0.012 }, 0.014); dz -= 0.0026 * brow; dy -= 0.0024 * brow; const lid = near(ax, y, z, { x: Math.abs(face.LEye.x), y: eye + 0.0075, z: face.LEye.z - 0.011 }, 0.0085); dy -= 0.0033 * lid;
    const ear = near(ax, y, z, { x: 0.08, y: eye - 0.022, z: J[3].z }, 0.022); dx += s * 0.004 * ear;
    { const nk = ss(J[3].y - 0.105, J[3].y - 0.07, y) * ss(J[3].y - 0.012, J[3].y - 0.03, y) * ss(0.075, 0.055, ax); dx -= x * 0.09 * nk; dz -= (z - J[3].z - 0.008) * 0.09 * nk; dy += 0.0045 * ss(J[3].y - 0.09, J[3].y - 0.02, y); }
    p.pos[i * 3] += dx * h; p.pos[i * 3 + 1] += dy * h; p.pos[i * 3 + 2] += dz * h;
  } }
  // hair: short and neat (the owner, 27 Dec: "less messy hair the first was good"), only a little lift on top
  { const p = prims.get('head'); for (let i = 0; i < P.length / 3; i++) { const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2], top = ss(eye + 0.062, eye + 0.1, y); if (!top) continue; const k = (soft(x * 95 + 7, z * 80) - 0.45) * 0.006 * top + 0.008 * top, l = Math.hypot(x, y - eye - 0.02, z - J[3].z) || 1; p.pos[i * 3] += (x / l) * k; p.pos[i * 3 + 1] += ((y - eye - 0.02) / l) * k + 0.0095 * top; p.pos[i * 3 + 2] += ((z - J[3].z) / l) * k; } }
  for (const k of Object.keys(face)) face[k].y += 0.0045;      // LOSFIESTA10: the head rode up with the longer neck
  // the trouser legs (their own islands in the picture) hang wide from the knee
  const b = prims.get('body'); for (let i = 0; i < b.pos.length / 3; i++) { const u = b.uv[i * 2], v = b.uv[i * 2 + 1]; if (v > 0.47 || (u > 0.32 && u < 0.69)) continue; const x = b.pos[i * 3], y = b.pos[i * 3 + 1], z = b.pos[i * 3 + 2], L = x < 0 ? 8 : 10, A = x < 0 ? 12 : 13, t = clamp((J[L].y - y) / (J[L].y - J[A].y)), cx = mix(J[L].x, J[A].x, t), cz = mix(J[L].z, J[A].z, t), k = 1 + 0.05 * ss(0.05, 0.3, t) + 0.2 * ss(0.3, 1, t); b.pos[i * 3] = cx + (x - cx) * mix(k, 1, 0.35); b.pos[i * 3 + 2] = cz + (z - cz) * k; }
}

function bleed(d, isl, n, painted, rounds = 8) { let edge = []; const done = Uint8Array.from(isl, (i) => (i >= 0 ? 1 : 0)); for (let t = 0; t < n * n; t++) if (painted[t]) edge.push(t); for (let r = 0; r < rounds; r++) { const next = []; for (const t of edge) for (const q of [t - 1, t + 1, t - n, t + n]) { if (q < 0 || q >= n * n || done[q]) continue; done[q] = 1; next.push(q); for (let c = 0; c < 3; c++) d[q * 4 + c] = d[t * 4 + c]; } edge = next; } }

export function paintLosFiesta(pictures, prims, uvPos, { face, jointPos, eyes }) {
  const eyeY = face.LEye.y, mouthY = face.MBottomLip.y + 0.006, nose = face.MNose, L = LOOK;
  const cleanHead = Uint8Array.from(pictures.head.data), headRaster = raster(prims.get('head'), uvPos.head, pictures.head.width);
  for (const [d, STACHE] of STACHE_ENV ? [[pictures.head.data, true], [cleanHead, false]] : [[pictures.head.data, false]]) { // ---- head (FRIENDS4: twice, with and without the moustache)
    const n = pictures.head.width, H = headRaster, painted = new Uint8Array(n * n);
    const sizes = new Map(); for (const v of H.isl) if (v >= 0) sizes.set(v, (sizes.get(v) ?? 0) + 1); const skinIsland = [...sizes].sort((p, q) => q[1] - p[1])[0][0]; // the face and scalp: the biggest piece of the picture
    if (eyes?.width === n) for (let y = Math.round(0.84 * n); y < n; y++) for (let x = Math.round(0.2 * n); x < 0.352 * n; x++) { const i = (y * n + x) * 4; for (let c = 0; c < 3; c++) d[i + c] = eyes.data[i + c]; } // brown eyes
    const cheek0 = [0, 0, 0, 0]; for (let t = 0; t < n * n; t += 5) { if (H.isl[t] !== skinIsland) continue; const y = H.P[t * 3 + 1], ax = Math.abs(H.P[t * 3]), z = H.P[t * 3 + 2], i = t * 4; if (ax > 0.03 && ax < 0.045 && y > mouthY + 0.02 && y < mouthY + 0.04 && z < face.MBottomLip.z + 0.05) { cheek0[0] += d[i]; cheek0[1] += d[i + 1]; cheek0[2] += d[i + 2]; cheek0[3]++; } }
    for (let c = 0; c < 3; c++) cheek0[c] /= cheek0[3] || 1;
    for (let t = 0; t < n * n; t++) {
      if (H.isl[t] < 0) continue; const px = t % n, py = (t / n) | 0; if (H.isl[t] !== skinIsland) continue; // mouth and eyes are islands of their own
      const x = H.P[t * 3], y = H.P[t * 3 + 1], z = H.P[t * 3 + 2], ax = Math.abs(x), i = t * 4, lum = 0.3 * d[i] + 0.59 * d[i + 1] + 0.11 * d[i + 2], g = noise(px, py), g2 = soft(px / 3, py / 3), g3 = soft(px / 1.7, py / 6);
      const redness = d[i] / (d[i + 2] + 1), hairy = ss(108, 74, lum) * Math.max(ss(eyeY + 0.026, eyeY + 0.036, y), ss(face.LEye.z + 0.035, face.LEye.z + 0.062, z)) * (1 - ss(1.2, 0.8, Math.hypot((z - face.LEye.z - 0.092) / 0.019, (y - eyeY + 0.022) / 0.034)));
      { const down = ss(eyeY + 0.0605, eyeY + 0.069, y + (g2 - 0.5) * 0.007 + (soft(px / 30, py / 30) - 0.5) * 0.005 - Math.max(0, ax - 0.034) * 0.12) * ss(face.LEye.z + 0.05, face.LEye.z + 0.02, z) * (1 - hairy); if (down > 0.02) { const k2 = (0.27 + 0.2 * g3) * (0.8 + 0.4 * g); for (let c = 0; c < 3; c++) d[i + c] = mix(d[i + c], L.hair[c] * k2, down * 0.9); } }      // LOSFIESTA10: a fuller hairline
      for (let c = 0; c < 3; c++) d[i + c] = clamp(d[i + c] * mix(L.skin[c], 1, hairy), 0, 255);
      if (redness > 1.5 && !hairy) { d[i] *= 0.965; d[i + 1] *= 1.01; } // the source is pink; he is not
      if (hairy > 0) { // brown on top, grey coming in over the ears
        const grey = ss(eyeY + 0.09, eyeY + 0.0, y) * 0.6 + 0.14, k = 0.3 + (lum / 62) * 0.5, sil = g3 > 0.56 ? grey : grey * 0.4;
        for (let c = 0; c < 3; c++) d[i + c] = clamp(mix(d[i + c], mix(L.hair[c], [150, 146, 140][c], sil) * k, hairy * 0.85), 0, 255);
      }
      const edge = ss(face.MBottomLip.z + 0.085, face.MBottomLip.z + 0.045, z), front = edge > 0;
      if (front && hairy < 0.5) {
        // moustache: full, a little ragged, turned down past the corners of the mouth; bare under the nose's middle
        const my = y + ax * ax * 11 - mouthY - 0.0112, mou = ss(1.2, 0.72, Math.hypot(ax / 0.031, my / 0.0083) + (g2 - 0.5) * 0.55) * (1 - 0.35 * ss(0.0035, 0.001, ax));
        const drop = ss(1.2, 0.7, Math.hypot((ax - 0.0285) / 0.0042, (y - mouthY + 0.002) / 0.012) + (g2 - 0.5) * 0.4) * 0.14;
        const m = STACHE ? Math.max(mou, drop) * (0.72 + 0.28 * g3) : 0; if (!STACHE) { const lipTop = ss(1.45, 0.8, Math.hypot(ax / 0.036, my / 0.0085)) * ss(mouthY + 0.0035, mouthY + 0.0075, y) * ss(170, 120, lum); if (lipTop > 0) for (let c = 0; c < 3; c++) d[i + c] = mix(d[i + c], cheek0[c] * (0.94 + 0.06 * g2), lipTop); } if (m > 0) { const k = 0.75 + 0.5 * g; for (let c = 0; c < 3; c++) d[i + c] = mix(d[i + c], [62, 47, 38][c] * k, m * 0.82); }
        // three days of stubble, greyer on the chin
        const lipless = ss(0.7, 1.15, Math.hypot(x / 0.03, (y - mouthY) / 0.0095)), st = ss(eyeY - 0.055, eyeY - 0.085, y) * ss(mouthY - 0.115, mouthY - 0.06, y) * lipless * (1 - mou), chin = Math.exp(-((ax / 0.024) ** 2) - (((y - mouthY + 0.03) / 0.014) ** 2));
        const dot = ss(0.5, 0.85, noise(px >> 1, py >> 1)) * (0.36 + 0.3 * chin) + 0.1 + 0.1 * chin; if (st > 0) { const col = g2 > 0.6 ? [128, 118, 110] : [74, 60, 52]; for (let c = 0; c < 3; c++) d[i + c] = mix(d[i + c], col[c], st * dot * edge); }
        // brows: dark, straight, heavier toward the nose
        const ex = Math.abs(ax - face.REye.x * Math.sign(face.REye.x)), brow = ss(1.15, 0.7, Math.hypot((ax - 0.034) / 0.0225, (y - eyeY - 0.0215 + Math.abs(ax - 0.028) * 0.14) / 0.0049) + (g2 - 0.5) * 0.4); if (brow > 0) for (let c = 0; c < 3; c++) d[i + c] = mix(d[i + c], [70, 56, 47][c] * (0.8 + 0.4 * g), brow * 0.6);
        // tired eyes, hollow cheeks
        const bag = Math.exp(-(((ax - Math.abs(face.LEye.x)) / 0.017) ** 2) - (((y - eyeY + 0.0125) / 0.006) ** 2)) * 0.26, hollow = Math.exp(-(((ax - 0.05) / 0.013) ** 2) - (((y - mouthY - 0.012) / 0.022) ** 2)) * 0.24, sh = 1 - (bag + hollow) * edge; d[i] *= mix(sh, 1, 0.15); d[i + 1] *= sh; d[i + 2] *= sh;
      }
      painted[t] = 1;
    }
    bleed(d, H.isl, n, painted);
  }
  const blackBody = Uint8Array.from(pictures.body.data), bodyWas = Uint8Array.from(pictures.body.data), bodyRaster = raster(prims.get('body'), uvPos.body, pictures.body.width), J = jointPos;
  for (const [d, L, dark] of [[pictures.body.data, LOOK, false], [blackBody, BLACK, true]]) { // ---- the track suit, then the black outfit
    const n = pictures.body.width, was = bodyWas, B = bodyRaster, painted = new Uint8Array(n * n), U = n / 700;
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
      if (py < 302 && (px < 215 || px > 485)) { const s = px < 350 ? 0 : 1, q = (px * U - leg[s][(t / n) | 0]) / (13 * U), a = py > 300 || dark ? 0 : band(q), twill = dark ? 0.9 + 0.2 * noise(((t % n) + ((t / n) | 0)) >> 1, 7) + (Math.abs(q) < 0.12 ? 0.22 : 0) : 1, k = clamp(0.55 + (Math.min(lum, 70) / 52) * 0.42, 0.5, 1.2) * (dark ? twill : rib); put(i, [0, 1, 2].map((c) => mix((L.legs ?? L.cloth)[c], L.stripe[c], a)), k); continue; }
      if (B.bone[t] >= 12 || (B.bone[t] >= 8 && y < 0.1)) continue; // the trainers stay white
      const sleeve = py > 300 && py < 595 && (px < 215 || px > 485), torso = px >= 215 && px <= 485;
      if ((!sleeve && !torso) || (sleeve && r > 150 && sat >= 60 && r > g * 1.18 && r < g * 2)) { d[i] = r * 0.94; d[i + 1] = g * 1.0; continue; } // hands and shoes stay the photograph's
      if (sleeve && r > 150 && g > 85) { if (sat < 60 || !(r > g * 1.25)) { /* the old stripe */ } else continue; } // skin past the cuff
      const zip = torso && px > 338 && px < 358 && py > 383 && sat < 70 && lum > 70, tee = torso && ((px > 336 && px < 362 && py > 338 && py < 392 && sat < 90 && lum > 62) || (py > 588 && px > 325 && px < 375 && sat < 80 && lum > 100)), pocket = torso && py > 450 && py < 530 && (px < 295 && px > 278 || px > 415 && px < 425) && sat < 70 && lum > 80;
      if (zip || pocket) { put(i, [186, 184, 180], lum / 190); continue; } if (tee) { const ch = dark && py < 392 ? Math.abs(py - 374 + 0.085 * (px - 349) ** 2) : 9; if (ch < 1.0) put(i, [196, 192, 182], 0.85 + 0.3 * noise(t % n, 3)); else put(i, L.tee, lum / 205); continue; }
      const fold = sat > 45 ? r / 142 : 0.95; let a = 0, k = clamp(0.35 + 0.65 * fold, 0.45, 1.4) * (dark ? 0.94 + (rib - 1) * 0.5 : rib);
      if (dark && torso && J?.[3]) { const z = B.P[t * 3 + 2], back = ss(J[3].z + 0.005, J[3].z + 0.03, z), rr = Math.hypot(x / 0.125, (y - J[3].y + 0.115) / 0.1); k *= 1 + back * (0.55 * Math.exp(-(((rr - 1) / 0.09) ** 2)) - 0.2 * ss(1, 0.8, rr)); const seam = Math.abs(py - 452) < 1.1 || Math.abs(py - 566) < 1.1; if (seam) k *= 1.3; }
      if (sleeve && py < 552) a = band((px * U - arm[px < 350 ? 0 : 1][(t / n) | 0]) / (15 * U));
      if (torso && py > 300 && py < 342 && (px < 322 || px > 377)) a = band((py - 321) / 14);
      put(i, [0, 1, 2].map((c) => mix(L.cloth[c], L.stripe[c], a)), k);
      // a small stitched zigzag on his right breast: our own mark, three crossing peaks
      if (!dark && torso && py > 385 && py < 425) { const u = px - 303, v = py - 404, w = 5.6, tri = Math.abs((((u + 14) / w) % 2 + 2) % 2 - 1) * 8 - 4; if (Math.abs(u) < 14 && Math.abs(v - tri) < 1.25) put(i, [232, 222, 206], 0.95 + 0.1 * noise(t % n, py)); }
    }
    bleed(d, B.isl, n, painted);
  }
  pictures.looks = { ...(STACHE_ENV ? { clean: { head: { ...pictures.head, data: cleanHead } } } : {}), black: { body: { ...pictures.body, data: blackBody } } };
}
