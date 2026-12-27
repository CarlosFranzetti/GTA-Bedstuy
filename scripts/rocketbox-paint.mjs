// RP-CAST: the pictures of a Rocketbox person. One atlas (body, head, opacity) and a garment mask made from UV islands, bone weights, height and colour.
// Settings per person in rocketbox-cast.json: waist (share of the height), bare (parts that may be skin), top / layer / keep / hat / hair (sample
// colours), flat (a print to flatten). PREVIEW=<dir> writes a small front and back view, colour beside mask.
import { writeFileSync } from 'node:fs';
export const REGION = { keep: 0, skin: 1, hair: 2, top: 3, layer: 4, bottom: 5, shoes: 6, hat: 7 };
/** heights (px) of the parts in the 256 px column right of the head; opacity takes what the others leave */
export const SLOT = { helmet: 256, tools: 384, glasses: 128, opacity: 768 };
const NAMES = Object.keys(REGION), SHOW = [[40, 40, 40], [240, 170, 130], [120, 60, 20], [60, 140, 255], [250, 200, 40], [60, 180, 80], [200, 60, 200], [230, 50, 50]];
const LIN = Float32Array.from({ length: 256 }, (_, i) => { const x = i / 255; return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; });
const enc = (x) => { x = Math.min(1, Math.max(0, x)); return Math.round(255 * (x <= 0.0031308 ? x * 12.92 : 1.055 * x ** (1 / 2.4) - 0.055)); };
const lab = (r, g, b) => { const f = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116), x = f((0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.9505), y = f(0.2126 * r + 0.7152 * g + 0.0722 * b), z = f((0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.089); return [116 * y - 16, 500 * (x - y), 200 * (y - z)]; };
const hex = (h) => lab(...[1, 3, 5].map((i) => LIN[parseInt(h.slice(i, i + 2), 16)]));
const dist = (a, b, kl = 0.55) => Math.hypot((a[0] - b[0]) * kl, a[1] - b[1], a[2] - b[2]);
const median = (list) => { const m = [0, 1, 2].map((c) => { const s = list.map((e) => e[c]).sort((a, b) => a - b); return s[s.length >> 1] ?? 0; }); return m; };

/** per texel of an n x n picture: position, bone shares and UV island of the triangle over it */
export function raster(p, pos, n) {
  const cnt = pos.length / 3, par = new Map(), key = (i) => `${p.uv[i * 2].toFixed(4)},${p.uv[i * 2 + 1].toFixed(4)}`, find = (a) => { while (par.get(a) !== a) { par.set(a, par.get(par.get(a))); a = par.get(a); } return a; };
  const ks = []; for (let i = 0; i < cnt; i++) { const k = key(i); ks.push(k); if (!par.has(k)) par.set(k, k); }
  for (let i = 0; i < cnt; i += 3) { par.set(find(ks[i]), find(ks[i + 1])); par.set(find(ks[i + 1]), find(ks[i + 2])); }
  const num = new Map(), isl = new Int16Array(n * n).fill(-1), P = new Float32Array(n * n * 3), bone = new Uint8Array(n * n), fing = new Set();
  for (let i = 0; i < cnt; i += 3) {
    const r = find(ks[i]); if (!num.has(r)) num.set(r, num.size); const id = num.get(r);
    if (p.fi[i] || p.fi[i + 1] || p.fi[i + 2]) fing.add(id);
    const x = [0, 1, 2].map((c) => p.uv[(i + c) * 2] * n - 0.5), y = [0, 1, 2].map((c) => p.uv[(i + c) * 2 + 1] * n - 0.5), D = (x[1] - x[0]) * (y[2] - y[0]) - (x[2] - x[0]) * (y[1] - y[0]);
    if (Math.abs(D) < 1e-9) continue;
    for (let yy = Math.max(0, Math.floor(Math.min(...y))); yy <= Math.min(n - 1, Math.ceil(Math.max(...y))); yy++) for (let xx = Math.max(0, Math.floor(Math.min(...x))); xx <= Math.min(n - 1, Math.ceil(Math.max(...x))); xx++) {
      const b1 = ((xx - x[0]) * (y[2] - y[0]) - (x[2] - x[0]) * (yy - y[0])) / D, b2 = ((x[1] - x[0]) * (yy - y[0]) - (xx - x[0]) * (y[1] - y[0])) / D, b0 = 1 - b1 - b2;
      if (b0 < -0.02 || b1 < -0.02 || b2 < -0.02) continue;
      const t = yy * n + xx, big = b0 > b1 && b0 > b2 ? 0 : b1 > b2 ? 1 : 2; isl[t] = id; bone[t] = p.ji[(i + big) * 4];
      for (let c = 0; c < 3; c++) P[t * 3 + c] = b0 * pos[i * 3 + c] + b1 * pos[i * 3 + 3 + c] + b2 * pos[i * 3 + 6 + c];
    }
  }
  return { isl, P, bone, fing, n, islands: num.size };
}
const smooth = (reg, isl, n, rounds) => { for (let r = 0; r < rounds; r++) { const o = reg.slice(); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const t = y * n + x; if (isl[t] < 0) continue; const h = new Uint8Array(8); for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= n || Y >= n) continue; const q = Y * n + X; if (isl[q] === isl[t]) h[o[q]]++; } let b = o[t]; for (let k = 0; k < 8; k++) if (h[k] > h[b]) b = k; reg[t] = b; } } };
const gutter = (reg, isl, n) => { const done = Uint8Array.from(isl, (i) => (i >= 0 ? 1 : 0)); let edge = []; for (let t = 0; t < n * n; t++) if (done[t]) edge.push(t); while (edge.length) { const next = []; for (const t of edge) { const x = t % n, y = (t / n) | 0; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= n || Y >= n) continue; const q = Y * n + X; if (!done[q]) { done[q] = 1; reg[q] = reg[t]; next.push(q); } } } edge = next; } };

export async function atlasAndMask(sharp, tga, prims, uvPos, ctx) {
  const { C, height, face, name } = ctx, tags = C.tags ?? [], has = (...t) => t.some((x) => tags.includes(x));
  const get = (t, w, h, alpha) => { const s = sharp(t.data, { raw: { width: t.width, height: t.height, channels: 4 } }); return (alpha ? s : s.removeAlpha()).resize(w, h, { fit: 'fill' }).raw().toBuffer(); };
  const body = await get(tga.body, 1024, 1024), head = await get(tga.head, 768, 768);
  const smallB = await sharp(body, { raw: { width: 1024, height: 1024, channels: 3 } }).resize(512, 512).raw().toBuffer(), smallH = await sharp(head, { raw: { width: 768, height: 768, channels: 3 } }).resize(384, 384).raw().toBuffer();
  const col = (img, t) => [LIN[img[t * 3]], LIN[img[t * 3 + 1]], LIN[img[t * 3 + 2]]];
  // head
  const H = raster(prims.get('head'), uvPos.head, 384), rh = new Uint8Array(384 * 384), eyeY = face.LEye.y, D = (t, q) => Math.hypot(H.P[t * 3] - q.x, H.P[t * 3 + 1] - q.y, H.P[t * 3 + 2] - q.z);
  const cheek = [], crown = [], L = new Array(384 * 384), stat = new Map();
  for (let t = 0; t < rh.length; t++) { if (H.isl[t] < 0) continue; L[t] = lab(...col(smallH, t)); const e = Math.min(D(t, face.LEye), D(t, face.REye)), s = stat.get(H.isl[t]) ?? { n: 0, e: 0, m: 0 }; s.n++; s.e = Math.max(s.e, e); s.m = Math.max(s.m, D(t, face.MBottomLip)); stat.set(H.isl[t], s); }
  const inner = (t) => { const s = stat.get(H.isl[t]), x = (t % 384) / 384, y = ((t / 384) | 0) / 384; return s.e < 0.024 || (x < 0.23 && y > 0.6 && D(t, face.MBottomLip) < 0.09 && s.m < 0.1); };
  for (let t = 0; t < rh.length; t++) if (L[t] && !inner(t)) { const dn = D(t, face.MNose), y = H.P[t * 3 + 1]; if (dn > 0.022 && dn < 0.05 && y > face.MNose.y - 0.01 && y < eyeY - 0.012) cheek.push(L[t]); if (y > eyeY + 0.085) crown.push(L[t]); }
  const skinL = median(cheek), hats = (C.hat ?? []).map(hex), hairL = C.hair ? C.hair.map(hex) : has('bald') || hats.length || C.hatAbove ? [[Math.min(skinL[0] * 0.45, 26), 3, 5]] : [median(crown)];
  for (let t = 0; t < rh.length; t++) {
    if (!L[t]) continue; if (inner(t)) { rh[t] = 0; continue; }
    const x = H.P[t * 3], y = H.P[t * 3 + 1], z = H.P[t * 3 + 2], front = z < face.LEye.z + 0.035, e = Math.min(D(t, face.LEye), D(t, face.REye));
    if (e < 0.0185 || (D(t, face.MNose) < 0.024 && y > face.MNose.y - 0.012) || D(t, face.MBottomLip) < 0.016) { rh[t] = 1; continue; }
    let ds = dist(L[t], skinL, 0.75), dh = Math.min(...hairL.map((h) => dist(L[t], h, 0.75)));
    if (front && Math.abs(x) < 0.055 && y < eyeY + 0.05 && y > face.MNose.y) ds *= 0.6;            // the open face
    if (y < face.MBottomLip.y - 0.05) ds *= has('beard') || has('locs') ? 0.6 : 0.4;                // neck and chest
    if (y > eyeY + 0.075 && !hats.length && !has('bald')) dh *= 0.45;                              // scalp
    const dt = C.hatAbove && y > eyeY + C.hatAbove ? (ds < 9 && y < eyeY + C.hatAbove + 0.02 ? 1e9 : 0) : hats.length && y > eyeY - (has('hijab', 'hood') ? 9 : -0.02) ? Math.min(...hats.map((h) => dist(L[t], h, 0.5))) : 1e9;
    if (has('hijab')) { rh[t] = Math.hypot(x, (y - face.MNose.y - 0.008) * 0.82) < 0.062 && z < face.LEye.z + 0.05 && ds < 30 && ds < dt ? 1 : 7; continue; }
    if (!has('beard') && y < face.MNose.y && front) dh = 1e8;
    rh[t] = dt === 0 || (dt < ds && dt < dh) ? 7 : dh < ds ? 2 : 1;
  }
  if (C.headTop) { const T = C.headTop.map(hex); for (let t = 0; t < rh.length; t++) if (L[t] && H.P[t * 3 + 1] < face.MBottomLip.y - 0.05 && Math.min(...T.map((h) => dist(L[t], h, 0.4))) < dist(L[t], skinL, 0.4)) rh[t] = 3; }
  smooth(rh, H.isl, 384, 2);
  // body; a hand is what lies past the wrist along the forearm of the unposed shape
  const wr = ctx.wrists, beyond = (t, m = -0.012) => { const b = B.bone[t]; if (b !== 5 && b !== 7) return false; const q = wr.find((e) => Math.sign(e.at.x) === Math.sign(B.P[t * 3])); return (B.P[t * 3] - q.at.x) * q.dir.x + (B.P[t * 3 + 1] - q.at.y) * q.dir.y + (B.P[t * 3 + 2] - q.at.z) * q.dir.z > m; };
  const B = raster(prims.get('body'), uvPos.body, 512), rb = new Uint8Array(512 * 512), LB = new Array(512 * 512), hand = [];
  for (let t = 0; t < rb.length; t++) if (B.isl[t] >= 0) { LB[t] = lab(...col(smallB, t)); if (beyond(t, 0.02)) hand.push(LB[t]); }
  const handL = median(hand), P = (k) => (C[k] ?? []).map(hex), T = P('top'), Y = P('layer'), K = P('keep'), bare = new Set(C.bare ?? []), near = (c, list) => (list.length ? Math.min(...list.map((h) => dist(c, h, 0.6))) : 1e9);
  const votes = new Map();
  for (let t = 0; t < rb.length; t++) {
    const c = LB[t]; if (!c) continue; const y = B.P[t * 3 + 1] / height, b = B.bone[t], sk = dist(c, handL, 0.35), part = b === 4 || b === 5 || b === 6 || b === 7 ? 'arm' : b >= 12 ? 'foot' : b >= 8 ? 'leg' : 'chest';
    let r;
    if (beyond(t) && sk < 34) r = 1;
    else if (bare.has(part) && sk < (C.bareTol ?? 15) && (part !== 'chest' || y > 0.68)) r = 1;
    else if (part === 'foot' && bare.has('foot') && sk < 13) r = 1;
    else if (part === 'foot' && y < (C.boot ?? 0.075)) r = 6;
    else if (C.boot && y < C.boot) r = 6;
    else if (y > 0.875 && b === 3) r = 7;
    else { const low = y < C.waist && part !== 'arm'; r = low ? 5 : 3; if (!(low && !C.lowLayer) && Y.length) r = near(c, Y) < near(c, T) ? 4 : 3; }
    if (K.length && r > 1 && near(c, K) < (C.keepTol ?? 12) && (!C.keepY || (y > C.keepY[0] && y < C.keepY[1]))) r = 0;
    rb[t] = r; if (r === 3 || r === 4 || r === 5) { const v = votes.get(B.isl[t]) ?? [0, 0]; v[r === 5 ? 1 : 0]++; votes.set(B.isl[t], v); }
  }
  for (let t = 0; t < rb.length; t++) { const v = votes.get(B.isl[t]); if (!v || rb[t] < 3 || rb[t] > 5) continue; const f = v[1] / (v[0] + v[1]); if (f > 0.78 && rb[t] !== 5) rb[t] = 5; else if (f < 0.22 && rb[t] === 5) rb[t] = Y.length ? (near(LB[t], Y) < near(LB[t], T) ? 4 : 3) : 3; }
  smooth(rb, B.isl, 512, 2);
  // prints: a shirt with lettering or numbers becomes plain cloth: every texel over the mean of its own ink, borders filled from outside, times one colour
  for (const f of C.flat ?? []) {
    const inks = f.inks.map(hex), n = 1024, on = new Uint8Array(n * n), ink = new Int8Array(n * n).fill(-1), sum = inks.map(() => [0, 0]), sh = new Float32Array(n * n), LU = (t) => 0.2126 * LIN[body[t * 3]] + 0.7152 * LIN[body[t * 3 + 1]] + 0.0722 * LIN[body[t * 3 + 2]];
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const t = y * n + x, q = (y >> 1) * 512 + (x >> 1); if ((f.region !== 'any' && rb[q] !== REGION[f.region ?? 'top']) || B.isl[q] < 0) continue; if (f.leg && !(B.bone[q] >= 8)) continue; const Yh = B.P[q * 3 + 1] / height; if (f.y && (Yh < f.y[0] || Yh > f.y[1])) continue; if (f.x && (B.P[q * 3] < f.x[0] || B.P[q * 3] > f.x[1])) continue; if (f.arm && !(B.bone[q] >= 4 && B.bone[q] <= 7)) continue; if (f.front && B.P[q * 3 + 2] > 0) continue; on[t] = 1; const c = lab(...col(body, t)); let b = 0, bd = 1e9; inks.forEach((h, k) => { const d = dist(c, h, 0.8); if (d < bd) { bd = d; b = k; } }); ink[t] = b; sum[b][0] += LU(t); sum[b][1]++; }
    const mean = sum.map((s) => s[0] / Math.max(1, s[1])); let hole = [];
    for (let t = 0; t < n * n; t++) if (on[t]) { let border = false; for (const d of [-3, -2, -1, 1, 2, 3, -n, n, -2 * n, 2 * n, -3 * n, 3 * n]) if (on[t + d] && ink[t + d] !== ink[t]) { border = true; break; } sh[t] = border ? -1 : Math.min(1.6, (LU(t) / mean[ink[t]]) ** (f.soft?.[ink[t]] ?? 0.8)); if (border) hole.push(t); }
    for (let r = 0; r < 40 && hole.length; r++) { const nx = [], set = []; for (const t of hole) { let s = 0, m = 0; for (const d of [-1, 1, -n, n, -n - 1, -n + 1, n - 1, n + 1]) if (on[t + d] && sh[t + d] >= 0) { s += sh[t + d]; m++; } if (m) set.push([t, s / m]); else nx.push(t); } for (const [t, s] of set) sh[t] = s; hole = nx; }
    const to = [1, 3, 5].map((i) => LIN[parseInt(f.to.slice(i, i + 2), 16)]); let sd = 7;
    for (let t = 0; t < n * n; t++) if (on[t]) { sd = (sd * 16807) % 2147483647; const g = Math.max(0.15, sh[t]) * (1 + ((sd % 1000) / 1000 - 0.5) * 0.05); for (let c = 0; c < 3; c++) body[t * 3 + c] = enc(to[c] * g); }
    if (f.leg) {      // the seams too: the old stripes live on in the texels just off the islands, and the filter reads them
      let edge = []; const done = Uint8Array.from(on); for (let t = 0; t < n * n; t++) if (on[t]) edge.push(t);
      for (let r = 0; r < 6; r++) { const next = []; for (const t of edge) for (const d of [-1, 1, -n, n]) { const q = t + d; if (q < 0 || q >= n * n || done[q] || B.isl[((q / n) >> 1) * 512 + ((q % n) >> 1)] >= 0) continue; done[q] = 1; for (let c = 0; c < 3; c++) body[q * 3 + c] = body[t * 3 + c]; next.push(q); } edge = next; }
    }
  }
  // means, linear
  const mean = {}, add = (img, reg, isl, k) => { for (let t = 0; t < reg.length; t++) if (isl[t] >= 0) { const m = (mean[NAMES[reg[t]]] ??= [0, 0, 0, 0]), c = col(img, t); for (let q = 0; q < 3; q++) m[q] += c[q] * k; m[3] += k; } };
  const smallB2 = C.flat ? await sharp(body, { raw: { width: 1024, height: 1024, channels: 3 } }).resize(512, 512).raw().toBuffer() : smallB;
  add(smallB2, rb, B.isl, 1); add(smallH, rh, H.isl, 0.1);
  const fs = [0, 0, 0, 0]; for (let t = 0; t < rh.length; t++) if (rh[t] === 1 && H.isl[t] >= 0 && H.P[t * 3 + 1] > face.MBottomLip.y && D(t, face.MNose) < 0.09) { const c = col(smallH, t); for (let q = 0; q < 3; q++) fs[q] += c[q]; fs[3]++; }
  const skin = fs.slice(0, 3).map((x) => +(x / fs[3]).toFixed(4)); for (const k in mean) { const m = mean[k]; mean[k] = m.slice(0, 3).map((x) => +(x / m[3]).toFixed(4)); } delete mean.keep;
  if (process.env.PREVIEW) await preview(sharp, prims, uvPos, { body: smallB2, head: smallH, rb, rh }, height, `${process.env.PREVIEW}/${name}.png`);
  gutter(rb, B.isl, 512); gutter(rh, H.isl, 384);
  // atlas
  const W = 1024, HH = 1792, A = Buffer.alloc(W * HH * 4, 255), put = (img, ch, ox, oy, w, h) => { for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const s = (y * w + x) * ch, d = ((y + oy) * W + x + ox) * 4; A[d] = img[s]; A[d + 1] = img[s + 1]; A[d + 2] = img[s + 2]; A[d + 3] = ch === 4 ? img[s + 3] : 255; } };
  put(body, 3, 0, 0, 1024, 1024); put(head, 3, 0, 1024, 768, 768);
  // HASIDIC2: texels the game is to draw a pattern on carry a lower (still opaque) alpha
  for (const [key, w, oy] of [['body', 1024, 0], ['head', 768, 1024]]) if (tga.marks?.[key]) { const m = tga.marks[key], a = await sharp(Buffer.from(m.data), { raw: { width: m.n, height: m.n, channels: 1 } }).resize(w, w, { kernel: 'nearest' }).extractChannel(0).raw().toBuffer(); for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) A[((y + oy) * W + x) * 4 + 3] = a[y * w + x]; }
  const slots = {}; let at = 0;
  for (const k of Object.keys(SLOT)) if (tga[k]) { const h = k === 'opacity' ? 768 - at : SLOT[k]; slots[k] = [768, 1024 + at, 256, h]; const img = await get(tga[k], 256, h, true);
    // a lace fringe breaks into grey speckles at the alpha cut: made solid cloth down to a straight hem ([x0, y0, x1, hem, end] in the slot)
    for (const [x0, y0, x1, hem, end] of (k === 'opacity' && C.hem) || []) for (let y = y0; y < end; y++) for (let x = x0; x < x1; x++) img[(y * 256 + x) * 4 + 3] = y < hem ? 255 : 0;
    // a lock of loose hair lying across the face: cut out of its card (metres: half width, from and to about the eyes, and how far in front of them; lashes are not that far out)
    if (k === 'opacity' && C.lock) {      // every triangle for itself: cards share their picture, so a texel is cut if any card shows it there
      const p = prims.get(k), uv = p.uv, P = uvPos[k];
      for (let i = 0; i < P.length / 3; i += 3) {
        const x = [0, 1, 2].map((c) => uv[(i + c) * 2] * 256 - 0.5), y = [0, 1, 2].map((c) => uv[(i + c) * 2 + 1] * h - 0.5), D = (x[1] - x[0]) * (y[2] - y[0]) - (x[2] - x[0]) * (y[1] - y[0]); if (Math.abs(D) < 1e-9) continue;
        for (let yy = Math.max(0, Math.floor(Math.min(...y))); yy <= Math.min(h - 1, Math.ceil(Math.max(...y))); yy++) for (let xx = Math.max(0, Math.floor(Math.min(...x))); xx <= Math.min(255, Math.ceil(Math.max(...x))); xx++) {
          const b1 = ((xx - x[0]) * (y[2] - y[0]) - (x[2] - x[0]) * (yy - y[0])) / D, b2 = ((x[1] - x[0]) * (yy - y[0]) - (xx - x[0]) * (y[1] - y[0])) / D, b0 = 1 - b1 - b2; if (b0 < -0.02 || b1 < -0.02 || b2 < -0.02) continue;
          const at = [0, 1, 2].map((c) => b0 * P[i * 3 + c] + b1 * P[i * 3 + 3 + c] + b2 * P[i * 3 + 6 + c]), up = at[1] - face.LEye.y;
          if (C.lock.some(([wide, y0, y1, ahead]) => Math.abs(at[0]) < wide && up > y0 && up < y1 && at[2] < face.LEye.z - ahead)) img[(yy * 256 + xx) * 4 + 3] = 0;
        }
      }
    }
    put(img, 4, 768, 1024 + at, 256, h); at += h; }
  const slotReg = (y) => { for (const [k, r] of Object.entries(slots)) if (y >= r[1] - 1024 && y < r[1] - 1024 + r[3]) return k === 'opacity' ? (has('hijab') ? 7 : 2) : k === 'helmet' ? 7 : 0; return 0; };
  const src = () => sharp(A, { raw: { width: W, height: HH, channels: 4 } }), q = { quality: 80, alphaQuality: 70, effort: 6, smartSubsample: true };
  const M = Buffer.alloc(512 * 896); for (let y = 0; y < 896; y++) for (let x = 0; x < 512; x++) M[y * 512 + x] = 36 * (y < 512 ? rb[y * 512 + x] : x < 384 ? rh[(y - 512) * 384 + x] : slotReg((y - 512) * 2));
  if (C.keepAll) for (let i = 0; i < M.length; i++) if (M[i] === 72 || M[i] === 252) M[i] = 0;      // a dressed cameo (MCBIBBIMS): no hair or hat tint; the game asks no colour of the rest
  const m1 = () => sharp(M, { raw: { width: 512, height: 896, channels: 1 } }), png = { compressionLevel: 9, palette: false };
  return { atlas: A, full: await src().webp(q).toBuffer(), low: await src().resize(512, 896).webp({ ...q, quality: 74 }).toBuffer(), mask: await m1().toColourspace('b-w').png(png).toBuffer(), maskLow: await m1().resize(256, 448, { kernel: 'nearest' }).toColourspace('b-w').png(png).toBuffer(), skin, mean, slots, raw: { rb, rh, B, H } };
}

async function preview(sharp, prims, uvPos, im, height, file) {
  const w = 190, h = 330, k = (h - 6) / height, out = Buffer.alloc(w * 4 * h * 3, 205), lx = [-0.35, 0.5, -0.79];
  [[1, 'c'], [1, 'm'], [-1, 'c'], [-1, 'm']].forEach(([dir, mode], v) => {
    const zb = new Float32Array(w * h).fill(1e9);
    for (const key of ['body', 'head']) { const p = prims.get(key), P = uvPos[key], n = key === 'body' ? 512 : 384, img = im[key], reg = key === 'body' ? im.rb : im.rh;
      for (let i = 0; i < P.length / 3; i += 3) {
        const x = [0, 1, 2].map((c) => w / 2 - dir * P[(i + c) * 3] * k), y = [0, 1, 2].map((c) => h - 3 - P[(i + c) * 3 + 1] * k), z = [0, 1, 2].map((c) => P[(i + c) * 3 + 2] * dir), DD = (x[1] - x[0]) * (y[2] - y[0]) - (x[2] - x[0]) * (y[1] - y[0]); if (Math.abs(DD) < 1e-9) continue;
        const nl = 0.55 + 0.45 * Math.max(0, p.nor[i * 3] * lx[0] * dir + p.nor[i * 3 + 1] * lx[1] + p.nor[i * 3 + 2] * lx[2] * dir);
        for (let yy = Math.max(0, Math.floor(Math.min(...y))); yy <= Math.min(h - 1, Math.max(...y)); yy++) for (let xx = Math.max(0, Math.floor(Math.min(...x))); xx <= Math.min(w - 1, Math.max(...x)); xx++) {
          const b1 = ((xx - x[0]) * (y[2] - y[0]) - (x[2] - x[0]) * (yy - y[0])) / DD, b2 = ((x[1] - x[0]) * (yy - y[0]) - (xx - x[0]) * (y[1] - y[0])) / DD, b0 = 1 - b1 - b2; if (b0 < 0 || b1 < 0 || b2 < 0) continue;
          const Z = b0 * z[0] + b1 * z[1] + b2 * z[2]; if (Z >= zb[yy * w + xx]) continue; zb[yy * w + xx] = Z;
          const U = (q) => Math.min(n - 1, Math.max(0, Math.floor((b0 * p.uv[i * 2 + q] + b1 * p.uv[i * 2 + 2 + q] + b2 * p.uv[i * 2 + 4 + q]) * n))), t = U(1) * n + U(0), c = mode === 'c' ? [img[t * 3], img[t * 3 + 1], img[t * 3 + 2]] : SHOW[reg[t]], d = (yy * w * 4 + v * w + xx) * 3;
          for (let q = 0; q < 3; q++) out[d + q] = c[q] * nl;
        } } }
  });
  writeFileSync(file, await sharp(out, { raw: { width: w * 4, height: h, channels: 3 } }).png().toBuffer());
}
