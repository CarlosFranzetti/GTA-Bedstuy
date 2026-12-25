#!/usr/bin/env node
/**
 * FACES6: resample the HEAD part of MakeHuman's CC0 system skins into our head tile (unwrapUVs in people-pipeline.mjs, SK_TILES.head in
 * pedSkinPaint.ts) through the shared base mesh, and turn each into a DETAIL layer: per channel the ratio to that skin's own mean colour, so it
 * multiplies onto any person's skin colour (light and dark already in the picture, small hue shifts for lips, lids and ears, no colour cast).
 *
 *   node scripts/face-bake.mjs <makehuman_system_assets.zip> [--debug <dir>] [--tile 256] [--lite 128]
 *
 * Source: MakeHuman "system assets" pack, CC0 1.0 (docs/CREDITS.md). The zip is NOT in the repository; only the head, ears and the top of the neck
 * of each skin picture are read out, and only as this derived layer. Nothing is executed from the zip: entries are read as bytes (`unzip -p`).
 *
 * Output (src/assets/faces/):
 *   faces.jpg        atlas of COLS x ROWS tiles (hosted and native builds), tile = 256 px, the head tile of the reference shape (REF)
 *   faces-lite.jpg   the same at 128 px a tile (the single-file build)
 *   faces.json       { tile, cols, rows, sources: [{ id, age, group, sex }], warpN, warpStep, shapes: { name: base64 int8 (warpN * warpN * 2) } }
 * The warp of a shape says, for a texel of THAT shape's head tile, where the same spot of the head lies in the reference tile (the shapes'
 * cylinder unwraps differ by 2 to 8 texels on the face): dx, dy in steps of warpStep texels of a 256 px tile, on a warpN x warpN grid.
 */
import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { MeshoptSimplifier } from 'meshoptimizer';
import { loadSources, buildShape, unwrapUVs, vertexNormals, SHAPES, TILES, ATLAS } from './people-pipeline.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const OUT = join(HERE, '..', 'src', 'assets', 'faces');
const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const ZIP = args[0];
const TILE = Number(opt('--tile', 256)), LITE = Number(opt('--lite', 128)), DEBUG = opt('--debug', null);
export const REF = 'mx_x';
export const WARP_N = Number(process.env.WARP_N ?? 33), WARP_STEP = 0.25;
/** v = 128 + LOG_K * log2(ratio): 128 is "this skin's own colour" */
export const LOG_K = 80;
const SS = 3;                                   // supersampling of the resample

const SKINS = [
  ['young', 'african', 'female', 'young_african_female/young_darkskinned_female_diffuse.png'],
  ['young', 'african', 'male', 'young_african_male/young_darkskinned_male_diffuse.png'],
  ['middleage', 'african', 'female', 'middleage_african_female/middleage_darkskinned_female_diffuse.png'],
  ['middleage', 'african', 'male', 'middleage_african_male/middleage_darkskinned_male_diffuse.png'],
  ['old', 'african', 'female', 'old_african_female/old_darkskinned_female_diffuse.png'],
  ['old', 'african', 'male', 'old_african_male/old_darkskinned_male_diffuse.png'],
  ['young', 'asian', 'female', 'young_asian_female/young_lightskinned_female_diffuse3.png'],
  ['young', 'asian', 'male', 'young_asian_male/young_lightskinned_male_diffuse3.png'],
  ['middleage', 'asian', 'female', 'middleage_asian_female/middleage_lightskinned_female_diffuse2.png'],
  ['middleage', 'asian', 'male', 'middleage_asian_male/middleage_lightskinned_male_diffuse2.png'],
  ['old', 'asian', 'female', 'old_asian_female/old_lightskinned_female_diffuse2.png'],
  ['old', 'asian', 'male', 'old_asian_male/old_lightskinned_male_diffuse2.png'],
  ['young', 'caucasian', 'female', 'young_caucasian_female/young_lightskinned_female_diffuse.png'],
  ['young', 'caucasian', 'female', 'young_caucasian_female2/young_lightskinned_female_diffuse2.png'],
  ['young', 'caucasian', 'male', 'young_caucasian_male/young_lightskinned_male_diffuse.png'],
  ['young', 'caucasian', 'male', 'young_caucasian_male2/young_lightskinned_male_diffuse2.png'],
  ['middleage', 'caucasian', 'female', 'middleage_caucasian_female/middleage_lightskinned_female_diffuse.png'],
  ['middleage', 'caucasian', 'male', 'middleage_caucasian_male/middleage_lightskinned_male_diffuse.png'],
  ['old', 'caucasian', 'female', 'old_caucasian_female/old_lightskinned_female_diffuse.png'],
  ['old', 'caucasian', 'male', 'old_caucasian_male/old_lightskinned_male_diffuse.png'],
];
export const COLS = 5, ROWS = 4;

/** the head triangles of a shape's FULL surface in its own head tile (texels of a 256 px tile), with the base mesh's vertex ids */
function headLayout(src, name) {
  const b = buildShape(src, MeshoptSimplifier, name), body = b.body;
  const u = unwrapUVs({ positions: body.positions, w12: body.w12, indices: body.indices }, body.landmarks, b.lods.hi.shared);
  const H = TILES.head, nT = body.indices.length / 3, tri = [];
  const nrm = vertexNormals(body.positions, body.indices);
  for (let t = 0; t < nT; t++) {
    if (u.regions[t] !== 'head') continue;
    const c = [];
    for (let k = 0; k < 3; k++) { const o = u.indices[t * 3 + k]; c.push((u.uv[o * 2] * ATLAS - H.x) * (256 / H.w), ((1 - u.uv[o * 2 + 1]) * ATLAS - H.y) * (256 / H.h)); }
    tri.push({ t, c, v: [body.indices[t * 3], body.indices[t * 3 + 1], body.indices[t * 3 + 2]] });
  }
  return { tri, P: body.positions, N: nrm, lm: body.landmarks };
}

/** rasterise head triangles into an n x n tile; `attr(tr)` gives 3 corners x m numbers; the surface nearest the front owns a texel (as the painter's rasteriser does) */
function raster(L, n, m, attr) {
  const out = new Float32Array(n * n * m).fill(NaN), depth = new Float32Array(n * n).fill(1e9), f = n / 256;
  for (const tr of L.tri) {
    const a = attr(tr); if (!a) continue;
    const [ax, ay, bx, by, cx, cy] = tr.c.map((q) => q * f);
    const den = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy);
    if (Math.abs(den) < 1e-9) continue;
    const [ia, ib, ic] = tr.v;
    const pen = (L.N[ia * 3 + 2] + L.N[ib * 3 + 2] + L.N[ic * 3 + 2]) / 3 > 0.15 && L.P[ia * 3 + 2] < 0.02 ? 1 : 0;
    const x0 = Math.max(0, Math.floor(Math.min(ax, bx, cx) - 1)), x1 = Math.min(n - 1, Math.ceil(Math.max(ax, bx, cx) + 1));
    const y0 = Math.max(0, Math.floor(Math.min(ay, by, cy) - 1)), y1 = Math.min(n - 1, Math.ceil(Math.max(ay, by, cy) + 1));
    for (let py = y0; py <= y1; py++) for (let px = x0; px <= x1; px++) {
      const sx = px + 0.5, sy = py + 0.5;
      const l1 = ((by - cy) * (sx - cx) + (cx - bx) * (sy - cy)) / den, l2 = ((cy - ay) * (sx - cx) + (ax - cx) * (sy - cy)) / den, l3 = 1 - l1 - l2;
      if (l1 < -0.04 || l2 < -0.04 || l3 < -0.04) continue;
      const q = py * n + px, zz = L.P[ia * 3 + 2] * l1 + L.P[ib * 3 + 2] * l2 + L.P[ic * 3 + 2] * l3 + pen;
      if (zz > depth[q] + 0.0006) continue;
      depth[q] = zz;
      for (let k = 0; k < m; k++) out[q * m + k] = a[k] * l1 + a[m + k] * l2 + a[2 * m + k] * l3;
    }
  }
  return out;
}
/** grow the covered texels outward into the empty ones (mean of covered neighbours), `passes` times */
function grow(map, n, m, passes) {
  for (let p = 0; p < passes; p++) {
    const add = [];
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const q = y * n + x; if (!Number.isNaN(map[q * m])) continue;
      const acc = new Float64Array(m); let c = 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const xx = x + dx, yy = y + dy; if (xx < 0 || yy < 0 || xx >= n || yy >= n) continue;
        const o = yy * n + xx; if (Number.isNaN(map[o * m])) continue;
        for (let k = 0; k < m; k++) acc[k] += map[o * m + k]; c++;
      }
      if (c) add.push([q, acc, c]);
    }
    if (!add.length) break;
    for (const [q, acc, c] of add) for (let k = 0; k < m; k++) map[q * m + k] = acc[k] / c;
  }
  return map;
}

function mhUvOfTriangles(src) {
  // per body triangle corner the MakeHuman texture coordinate: found through the quad the triangle was cut from
  const { quads, quadUv, uvs } = src.obj, key = (a, b, c) => [a, b, c].sort((p, q) => p - q).join('_'), map = new Map();
  for (let q = 0; q < quads.length; q += 4) {
    const vs = [quads[q], quads[q + 1], quads[q + 2], quads[q + 3]];
    for (let s = 0; s < 4; s++) { const tri = vs.filter((_, i) => i !== s); if (new Set(tri).size === 3) map.set(key(...tri), q); }
  }
  return (v3) => {
    const q = map.get(key(...v3)); if (q === undefined) return null;
    const out = [];
    for (const v of v3) { let k = 0; while (k < 4 && quads[q + k] !== v) k++; const t = quadUv[q + k]; out.push(uvs[t * 2], uvs[t * 2 + 1]); }
    return out;
  };
}

const b64 = (a) => Buffer.from(a.buffer, a.byteOffset, a.byteLength).toString('base64');

async function main() {
  if (!ZIP) { console.error('usage: node scripts/face-bake.mjs <makehuman_system_assets.zip> [--debug dir]'); process.exit(2); }
  await MeshoptSimplifier.ready;
  const src = loadSources(), uvOf = mhUvOfTriangles(src);
  const ref = headLayout(src, REF);
  // texel of the reference tile -> MakeHuman uv, supersampled
  const nS = TILE * SS;
  const uvMap = grow(raster(ref, nS, 2, (tr) => uvOf(tr.v)), nS, 2, 6 * SS);
  // where the eyes are in the reference tile: the texels whose spot on the head is at the eye landmark
  const posMap = raster(ref, 256, 3, (tr) => tr.v.flatMap((v) => [ref.P[v * 3], ref.P[v * 3 + 1], ref.P[v * 3 + 2]]));
  const eyes = [-1, 1].map((sd) => {
    let sx = 0, sy = 0, c = 0;
    for (let q = 0; q < 256 * 256; q++) { const x = posMap[q * 3], y = posMap[q * 3 + 1]; if (Number.isNaN(x)) continue; if (Math.abs(x - sd * ref.lm.eyeX) < 0.004 && Math.abs(y - ref.lm.eyeY) < 0.003 && posMap[q * 3 + 2] < 0) { sx += q % 256; sy += Math.floor(q / 256); c++; } }
    return [sx / c, sy / c];
  });
  console.log('eyes in the reference tile', eyes.map((e) => e.map((v) => v.toFixed(1)).join(',')).join('  '));
  // the same spot of the head in every other shape's tile: per base vertex the reference tile coordinate of each triangle corner
  const refOf = new Map(ref.tri.map((tr) => [tr.t, tr.c]));
  const shapes = {};
  let worst = 0;
  for (const name of Object.keys(SHAPES)) {
    const N = WARP_N, cell = 256 / (N - 1), w = new Int8Array(N * N * 2);
    if (name !== REF) {
      const L = headLayout(src, name);
      const d = raster(L, 256, 2, (tr) => {
        const rc = refOf.get(tr.t); if (!rc) return null;
        const o = [rc[0] - tr.c[0], rc[1] - tr.c[1], rc[2] - tr.c[2], rc[3] - tr.c[3], rc[4] - tr.c[4], rc[5] - tr.c[5]];
        return o.some((x) => Math.abs(x) > 40) ? null : o;       // a triangle on the other side of the seam at the back of the head
      });
      const node = new Float32Array(N * N * 2).fill(NaN);
      for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
        const xs = [], ys = [], cx = i * cell, cy = j * cell, r = cell * 0.75;
        for (let y = Math.max(0, Math.floor(cy - r)); y <= Math.min(255, Math.ceil(cy + r)); y++) for (let x = Math.max(0, Math.floor(cx - r)); x <= Math.min(255, Math.ceil(cx + r)); x++) {
          const q = y * 256 + x; if (Number.isNaN(d[q * 2])) continue; xs.push(d[q * 2]); ys.push(d[q * 2 + 1]);
        }
        if (xs.length < 6) continue;
        xs.sort((p, q) => p - q); ys.sort((p, q) => p - q);
        node[(j * N + i) * 2] = xs[xs.length >> 1]; node[(j * N + i) * 2 + 1] = ys[ys.length >> 1];
      }
      grow(node, N, 2, N);
      for (let k = 0; k < node.length; k++) { const v = Number.isNaN(node[k]) ? 0 : node[k]; worst = Math.max(worst, Math.abs(v)); w[k] = Math.max(-127, Math.min(127, Math.round(v / WARP_STEP))); }
    }
    shapes[name] = b64(w);
  }
  console.log('warps:', Object.keys(shapes).length, 'shapes, largest shift', worst.toFixed(1), 'texels of a 256 tile');

  // ---- the skins
  const tiles = [];
  for (const [age, group, sex, path] of SKINS) {
    const png = execFileSync('unzip', ['-p', ZIP, `skins/${path}`], { maxBuffer: 64 << 20 });
    const { data, info } = await sharp(png).removeAlpha().raw().toBuffer({ resolveWithObject: true });
    const W = info.width, Hh = info.height, at = (x, y, c) => data[(Math.min(Hh - 1, Math.max(0, y)) * W + Math.min(W - 1, Math.max(0, x))) * 3 + c];
    const lin = new Float32Array(TILE * TILE * 3);
    for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) {
      let n = 0; const acc = [0, 0, 0];
      for (let sy = 0; sy < SS; sy++) for (let sx = 0; sx < SS; sx++) {
        const q = (y * SS + sy) * nS + x * SS + sx, u = uvMap[q * 2], v = uvMap[q * 2 + 1]; if (Number.isNaN(u)) continue;
        const fx = u * W - 0.5, fy = (1 - v) * Hh - 0.5, x0 = Math.floor(fx), y0 = Math.floor(fy), tx = fx - x0, ty = fy - y0;
        for (let c = 0; c < 3; c++) acc[c] += (at(x0, y0, c) * (1 - tx) + at(x0 + 1, y0, c) * tx) * (1 - ty) + (at(x0, y0 + 1, c) * (1 - tx) + at(x0 + 1, y0 + 1, c) * tx) * ty;
        n++;
      }
      for (let c = 0; c < 3; c++) lin[(y * TILE + x) * 3 + c] = n ? acc[c] / n : NaN;
    }
    tiles.push({ id: `${age}_${group}_${sex}${tiles.filter((t) => t.age === age && t.group === group && t.sex === sex).length ? '2' : ''}`, age, group, sex, lin });
    process.stdout.write('.');
  }
  console.log('');
  const enc = tiles.map((t) => detailOf(t, eyes));
  if (DEBUG) {
    mkdirSync(DEBUG, { recursive: true });
    await sharp(atlasOf(tiles.map((t) => Uint8Array.from(t.lin, (v) => (Number.isNaN(v) ? 0 : Math.round(v)))), TILE), { raw: { width: COLS * TILE, height: ROWS * TILE, channels: 3 } }).jpeg({ quality: 88 }).toFile(join(DEBUG, 'heads-raw.jpg'));
    await sharp(atlasOf(enc, TILE), { raw: { width: COLS * TILE, height: ROWS * TILE, channels: 3 } }).png().toFile(join(DEBUG, 'detail.png'));
  }
  mkdirSync(OUT, { recursive: true });
  const full = await sharp(atlasOf(enc, TILE), { raw: { width: COLS * TILE, height: ROWS * TILE, channels: 3 } }).jpeg({ quality: 84, chromaSubsampling: '4:2:0', mozjpeg: true }).toBuffer();
  const lite = await sharp(atlasOf(enc, TILE), { raw: { width: COLS * TILE, height: ROWS * TILE, channels: 3 } }).resize(COLS * LITE, ROWS * LITE, { kernel: 'lanczos3' }).jpeg({ quality: 78, chromaSubsampling: '4:2:0', mozjpeg: true }).toBuffer();
  writeFileSync(join(OUT, 'faces.jpg'), full); writeFileSync(join(OUT, 'faces-lite.jpg'), lite);
  const meta = { tile: TILE, lite: LITE, cols: COLS, rows: ROWS, logK: LOG_K, ref: REF, eyes: eyes.map((e) => e.map((v) => Math.round(v * 10) / 10)), sources: tiles.map(({ id, age, group, sex }) => ({ id, age, group, sex })), warpN: WARP_N, warpStep: WARP_STEP, shapes };
  writeFileSync(join(OUT, 'faces.json'), JSON.stringify(meta) + '\n');
  for (const t of tiles) console.log(t.id.padEnd(28), 'own colour', t.med.map((v) => v.toFixed(0)).join(','), 'contrast', t.sd.toFixed(3), 'gain', t.gain.toFixed(2), 'hair filled', (t.hair * 100).toFixed(1) + '%');
  console.log('faces.jpg', full.length, 'faces-lite.jpg', lite.length, 'faces.json', JSON.stringify(meta).length);
}

function atlasOf(list, n) {
  const out = new Uint8Array(COLS * n * ROWS * n * 3);
  list.forEach((px, i) => { const ox = (i % COLS) * n, oy = Math.floor(i / COLS) * n; for (let y = 0; y < n; y++) out.set(px.subarray(y * n * 3, (y + 1) * n * 3), ((oy + y) * COLS * n + ox) * 3); });
  return out;
}

/** solve the texels where mask > 0 from their surroundings (plain diffusion), then blend by the mask */
function inpaint(L, n, mask) {
  const idx = []; for (let q = 0; q < n * n; q++) if (mask[q] > 0.01) idx.push(q);
  if (!idx.length) return;
  for (let c = 0; c < 3; c++) {
    const v = new Float32Array(n * n); for (let q = 0; q < n * n; q++) v[q] = L[q * 3 + c];
    const hard = new Uint8Array(n * n); for (const q of idx) if (mask[q] > 0.6) hard[q] = 1;
    // coarse to fine: start the unknowns from a wide average of the known texels round them, then relax
    for (let it = 0; it < 400; it++) for (const q of idx) { if (!hard[q]) continue; const x = q % n, y = (q / n) | 0; v[q] = (v[y * n + Math.max(0, x - 1)] + v[y * n + Math.min(n - 1, x + 1)] + v[Math.max(0, y - 1) * n + x] + v[Math.min(n - 1, y + 1) * n + x]) / 4; }
    for (const q of idx) L[q * 3 + c] += (v[q] - L[q * 3 + c]) * Math.min(1, mask[q] / 0.6);
  }
}
const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/**
 * The detail layer of one skin: per channel log2 of the ratio to the skin's own colour. The "own colour" is the median over the cheeks and the forehead
 * (reference tile: front of the face at x = 128, the eye line near 0.435 of the height, the mouth near 0.745).
 *  - colour cast: gone with the ratio. A dark picture's hue ratios are noisy (few levels in the blue channel), so its hue shifts are scaled back by how dark it is;
 *  - the eye opening and the lash lines of the picture are filled in from the skin round them (our own eye geometry and lids sit there);
 *  - the picture's own hair (scalp, temples, nape) is filled in with skin: the game paints each person's hairline and scalp itself;
 *  - contrast is brought toward one level for all skins, so every group gets the same strength of form.
 */
function detailOf(t, eyes) {
  const n = TILE, f = n / 256, lin = t.lin, out = new Uint8Array(n * n * 3), L = new Float32Array(n * n * 3);
  const core = (X, Y) => { const dx = Math.abs(X - 128); return (Y > 128 && Y < 178 && dx > 16 && dx < 44) || (Y > 66 && Y < 92 && dx < 34); };
  const med = [0, 1, 2].map((c) => {
    const xs = [];
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (core(x / f, y / f)) { const v = lin[(y * n + x) * 3 + c]; if (!Number.isNaN(v)) xs.push(v); }
    xs.sort((p, q) => p - q); return xs[xs.length >> 1];
  });
  t.med = med;
  const hueK = 0.45 + 0.55 * sstep(18, 90, med[2]);
  for (let q = 0; q < n * n; q++) {
    let m = 0;
    for (let c = 0; c < 3; c++) { const v = lin[q * 3 + c]; L[q * 3 + c] = Number.isNaN(v) ? 0 : Math.log2((v + 3) / (med[c] + 3)); m += L[q * 3 + c] / 3; }
    for (let c = 0; c < 3; c++) L[q * 3 + c] = m + (L[q * 3 + c] - m) * hueK;
  }
  // eyes
  const mask = new Float32Array(n * n);
  for (const [ex, ey] of eyes) for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const d = Math.hypot((x / f - ex) / 24, (y / f - ey) / 10);
    if (d < 1.25) mask[y * n + x] = Math.max(mask[y * n + x], sstep(1.25, 0.85, d));
  }
  // and the picture's eyebrows: every person gets their own, in their own hair colour
  for (const [ex, ey] of eyes) for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const d = Math.hypot((x / f - ex) / 29, (y / f - (ey - 13.5)) / 7.5);
    if (d < 1.25) mask[y * n + x] = Math.max(mask[y * n + x], sstep(1.25, 0.85, d));
  }
  inpaint(L, n, mask);
  // the lips: the pictures' lips are small, saturated and glossy; at street distance that reads as a pout. Keep their form, halve the gloss and ease the colour.
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const d = Math.hypot((x / f - 128) / 36, (y / f - 193) / 24), k = sstep(1.2, 0.7, d); if (k <= 0) continue;      // down to the fold under the lower lip
    const q = y * n + x, m = (L[q * 3] + L[q * 3 + 1] + L[q * 3 + 2]) / 3, m2 = m * (1 - (m > 0 ? 0.65 : 0.5) * k);
    for (let c = 0; c < 3; c++) L[q * 3 + c] = m2 + (L[q * 3 + c] - m) * (1 - 0.5 * k);
  }
  // the picture's hair: dark, away from the middle of the face and not the ears
  mask.fill(0);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const X = x / f, Y = y / f, dx = Math.abs(X - 128), q = y * n + x;
    const ear = sstep(88, 94, dx) * sstep(122, 114, dx) * sstep(104, 112, Y) * sstep(160, 152, Y);
    const zone = Math.max(sstep(86, 66, Y), sstep(74, 90, dx) * sstep(182, 162, Y), sstep(112, 120, dx)) * (1 - ear);
    const lum = (L[q * 3] + L[q * 3 + 1] + L[q * 3 + 2]) / 3;
    mask[q] = zone * sstep(-0.08, -0.26, lum);
  }
  // widen and soften the mask so the fringe of each curl goes too, then put the skin's own colour there
  for (let pass = 0; pass < 3; pass++) { const m2 = mask.slice(); for (let y = 1; y < n - 1; y++) for (let x = 1; x < n - 1; x++) { let mx = 0, sm = 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const v = m2[(y + dy) * n + x + dx]; mx = Math.max(mx, v); sm += v / 9; } mask[y * n + x] = pass < 2 ? Math.max(m2[y * n + x], mx * 0.92) : sm; } }
  t.hair = mask.reduce((a, b) => a + b, 0) / (n * n);
  for (let q = 0; q < n * n; q++) for (let c = 0; c < 3; c++) L[q * 3 + c] *= 1 - Math.min(1, mask[q] * 1.15);
  // round the eyes the fine lines go soft (the lids are squeezed in our unwrap and carried by the eye patch: a crow's foot there came out as a fan of streaks); the socket's light and dark stay
  {
    const B = L.slice(), T2 = new Float32Array(n * n * 3), R = Math.max(1, Math.round(3 * f));
    for (let pass = 0; pass < 2; pass++) {
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) for (let c = 0; c < 3; c++) { let a = 0, k = 0; for (let d = -R; d <= R; d++) { const xx = x + d; if (xx < 0 || xx >= n) continue; a += B[(y * n + xx) * 3 + c]; k++; } T2[(y * n + x) * 3 + c] = a / k; }
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) for (let c = 0; c < 3; c++) { let a = 0, k = 0; for (let d = -R; d <= R; d++) { const yy = y + d; if (yy < 0 || yy >= n) continue; a += T2[(yy * n + x) * 3 + c]; k++; } B[(y * n + x) * 3 + c] = a / k; }
    }
    // (and between the brows: the pictures' frown lines, mixed and mirrored, read as a scowl on everyone who got them)
    for (const [ex, ey, rx, ry] of [...eyes.map((e) => [e[0], e[1], 40, 20]), [128, eyes[0][1] - 9, 20, 17]]) for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const d = Math.hypot((x / f - ex) / rx, (y / f - ey) / ry), k = sstep(1.15, 0.7, d); if (k <= 0) continue;
      const q = (y * n + x) * 3; for (let c = 0; c < 3; c++) { const v = B[q + c]; L[q + c] += ((v < 0 ? v * 0.7 : v) - L[q + c]) * k; }      // and the socket's dark is eased: with our own lids and lashes on top it read as tired, bruised eyes
    }
  }
  // one contrast for all
  let s1 = 0, s2 = 0, c0 = 0;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const X = x / f, Y = y / f; if (Math.abs(X - 128) > 60 || Y < 70 || Y > 215) continue; const q = y * n + x, l = (L[q * 3] + L[q * 3 + 1] + L[q * 3 + 2]) / 3; s1 += l; s2 += l * l; c0++; }
  const sd = Math.sqrt(Math.max(1e-6, s2 / c0 - (s1 / c0) ** 2)), gain = Math.sqrt(Math.min(1.5, Math.max(0.6, 0.2 / sd)));
  t.sd = sd; t.gain = gain;
  for (let q = 0; q < n * n * 3; q++) out[q] = Math.max(0, Math.min(255, Math.round(128 + LOG_K * L[q] * gain)));
  return out;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) await main();
