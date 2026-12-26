// FACEHUNT: an older face made from a Rocketbox face, in the library's own head picture layout (2048, male and female alike: eyes at
// (881,575) and (1163,575), nose tip (1022,720), mouth (1022,822)). The pictures are worked on before the atlas is painted; the shape
// before the levels are cut. Used only by a cast file entry that has `older` (scripts/rocketbox-facehunt.json). docs/swarm/tasks/FACEHUNT.md.
import { readFileSync, readdirSync } from 'node:fs';

const N = 2048, MID = 1022;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const step = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const ell = (x, y, cx, cy, rx, ry) => Math.hypot((x - cx) / rx, (y - cy) / ry);
const lum = (d, i) => 0.3 * d[i] + 0.59 * d[i + 1] + 0.11 * d[i + 2];
let seed = 1;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

export function findTga(THREE_TGA, dir, avatar, part) {
  const tex = `${dir}/${avatar}/Textures`, f = readdirSync(tex).find((q) => q.endsWith(`_${part}.tga`));
  if (!f) return null;
  const b = readFileSync(`${tex}/${f}`), t = new THREE_TGA().parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.length));
  return { data: Buffer.from(t.data.buffer), width: t.width, height: t.height };
}

/** median colour of the two cheeks */
function cheek(d) {
  const s = [[], [], []];
  for (const cx of [870, 1174]) for (let y = 660; y < 740; y += 3) for (let x = cx - 40; x < cx + 40; x += 3) for (let c = 0; c < 3; c++) s[c].push(d[(y * N + x) * 4 + c]);
  return s.map((a) => a.sort((p, q) => p - q)[a.length >> 1]);
}

const blur = (src, r) => {      // box blur, twice, of a float picture N x N
  let a = src;
  for (let pass = 0; pass < 2; pass++) for (const [dx, dy] of [[1, 0], [0, 1]]) {
    const o = new Float32Array(N * N);
    for (let l = 0; l < N; l++) {
      const at = (k) => a[dx ? l * N + k : k * N + l];
      let s = 0; for (let k = -r; k <= r; k++) s += at(clamp(k, 0, N - 1));
      for (let k = 0; k < N; k++) { o[dx ? l * N + k : k * N + l] = s / (2 * r + 1); s += at(Math.min(N - 1, k + r + 1)) - at(Math.max(0, k - r)); }
    }
    a = o;
  }
  return a;
};

/** places where no line may be drawn: eyes, nostrils, lips */
const open = (x, y) => Math.min(step(0.9, 1.3, ell(x, y, 881, 575, 62, 30)), step(0.9, 1.3, ell(x, y, 1163, 575, 62, 30)), step(0.9, 1.25, ell(x, y, MID, 822, 110, 40)), step(0.9, 1.3, ell(x, y, MID, 742, 60, 18)));

/** one fold: a soft dark line with a faint light ridge below it; fades toward both ends */
function fold(mul, pts, width, depth, mirror = true) {
  const paths = mirror ? [pts, pts.map(([x, y]) => [2 * MID - x, y])] : [pts];
  for (const p of paths) {
    const len = p.slice(1).map((q, i) => Math.hypot(q[0] - p[i][0], q[1] - p[i][1])), total = len.reduce((a, b) => a + b, 0), pad = width * 5;
    const xs = p.map((q) => q[0]), ys = p.map((q) => q[1]);
    for (let y = Math.floor(Math.min(...ys) - pad); y <= Math.max(...ys) + pad; y++) for (let x = Math.floor(Math.min(...xs) - pad); x <= Math.max(...xs) + pad; x++) {
      let best = 1e9, at = 0, below = 1, run = 0;
      for (let i = 0; i < len.length; i++) {
        const [ax, ay] = p[i], bx = p[i + 1][0] - ax, by = p[i + 1][1] - ay, t = clamp(((x - ax) * bx + (y - ay) * by) / (bx * bx + by * by || 1));
        const d = Math.hypot(x - ax - bx * t, y - ay - by * t);
        if (d < best) { best = d; at = (run + len[i] * t) / total; below = y > ay + by * t ? 1 : -1; }
        run += len[i];
      }
      const fade = Math.sin(Math.PI * (0.08 + 0.84 * at)), g = Math.exp(-((best / width) ** 2)), h = below > 0 ? Math.exp(-(((best - width * 2) / width) ** 2)) : 0;
      const i = y * N + x; mul[i] *= 1 - depth * fade * (g - 0.35 * h) * open(x, y);
    }
  }
}

/**
 * d = the head picture, RGBA, changed in place. older: { lines 0..1, donor, forehead 0..1, grey 0..1, beard, spots 0..1, lips 0..1 }
 * donors: detail = an older face whose pores and creases are laid over (luminance only, so the colour stays the person's own),
 * wrinkle = [normal, wrinkle normal] of the library's one wrinkle map (Female_Adult_01's forehead).
 */
export function ageHead(d, age, donors) {
  seed = 7;
  const mul = new Float32Array(N * N).fill(1), k = age.lines ?? 0.6;
  if (donors.detail && k) {
    const L = new Float32Array(N * N); for (let i = 0; i < N * N; i++) L[i] = lum(donors.detail.data, i * 4) + 1;
    const B = blur(L, 14), maleBeard = !!age.donorBeard;
    for (let y = 340; y < 1000; y++) for (let x = 650; x < 1400; x++) {
      const i = y * N + x;
      let w = 1 - step(0.75, 1, ell(x, y, MID, 640, 270, 330));
      if (maleBeard) w *= 1 - step(690, 750, y);      // the donor's beard is not skin
      w *= open(x, y) * step(0.8, 1.2, Math.min(ell(x, y, 881, 515, 90, 22), ell(x, y, 1163, 515, 90, 22)));
      if (w > 0) mul[i] *= 1 + (clamp(L[i] / B[i], 0.8, 1.15) - 1) * k * 1.1 * w;
    }
  }
  if (donors.wrinkle && age.forehead) {
    const [n0, n1] = donors.wrinkle;
    for (let y = 300; y < 520; y++) for (let x = 780; x < 1270; x++) {
      const i = (y * N + x) * 4, s = (p) => 0.6 * (p.data[i + 1] / 127.5 - 1) + 0.8 * (p.data[i + 2] / 127.5 - 1);
      const w = (1 - step(0.7, 1, ell(x, y, MID, 420, 235, 95)));
      mul[y * N + x] *= 1 + clamp(s(n1) - s(n0), -0.5, 0.3) * age.forehead * 0.55 * w;
    }
  }
  if (k) {
    fold(mul, [[952, 712], [925, 748], [908, 800], [908, 850]], 8, 0.2 * k);          // nose to mouth
    fold(mul, [[922, 838], [912, 872], [912, 905]], 6, 0.14 * k);                     // mouth corner down
    fold(mul, [[838, 600], [866, 620], [900, 622], [932, 604]], 6, 0.17 * k);         // under the eye
    fold(mul, [[842, 556], [876, 545], [916, 553]], 4, 0.14 * k);                     // the lid's crease
    fold(mul, [[828, 578], [800, 566], [782, 552]], 3.5, 0.2 * k);                    // crow's feet
    fold(mul, [[828, 586], [798, 588], [776, 590]], 3.5, 0.18 * k);
    fold(mul, [[832, 594], [806, 610], [790, 628]], 3.5, 0.15 * k);
    fold(mul, [[1002, 500], [999, 522], [1001, 545]], 4, 0.14 * k);                   // between the brows
    fold(mul, [[890, 1128], [960, 1148], [1022, 1152]], 5, 0.1 * k);                  // neck
    fold(mul, [[910, 1190], [980, 1204], [1022, 1206]], 5, 0.08 * k);
    for (const cx of [881, 1163]) for (let y = 590; y < 660; y++) for (let x = cx - 80; x < cx + 80; x++) mul[y * N + x] *= 1 - 0.07 * k * (1 - step(0.4, 1, ell(x, y, cx, 614, 72, 24))) * open(x, y);
  }
  for (let n = 0; n < 90 * (age.spots ?? 0); n++) {
    const cx = 790 + rnd() * 465, cy = rnd() < 0.3 ? 390 + rnd() * 100 : 600 + rnd() * 150, r = 2.5 + rnd() * 4.5, a = 0.06 + rnd() * 0.11;
    for (let y = Math.floor(cy - r); y <= cy + r; y++) for (let x = Math.floor(cx - r); x <= cx + r; x++) mul[y * N + x] *= 1 - a * (1 - step(0.3, 1, Math.hypot(x - cx, y - cy) / r)) * open(x, y);
  }
  for (let i = 0; i < N * N; i++) if (mul[i] !== 1) for (let c = 0; c < 3; c++) d[i * 4 + c] = clamp(d[i * 4 + c] * mul[i] ** (c === 0 ? 0.85 : c === 1 ? 1 : 1.08), 0, 255);
  const skin = cheek(d);
  if (age.lips) {      // thinner, paler lips: the outer band goes over to the skin around it, the rest loses colour
    for (let y = 780; y < 870; y++) for (let x = 915; x < 1130; x++) {
      const i = (y * N + x) * 4, r = ell(x, y, MID, 824, 92, 30), outer = step(0.45, 1.05, ell(x, y, MID, 824, 96, 24)) * (1 - step(1.1, 1.45, r)), inner = 1 - step(0.6, 1.2, r);
      const l = lum(d, i), sl = 0.3 * skin[0] + 0.59 * skin[1] + 0.11 * skin[2];
      for (let c = 0; c < 3; c++) { let v = d[i + c]; v += (skin[c] * clamp(l / sl, 0.85, 1.05) - v) * age.lips * 0.7 * outer; v += (l * skin[c] / sl - v) * age.lips * 0.4 * inner; d[i + c] = clamp(v, 0, 255); }
    }
  }
  if (age.grey) greyPicture(d, age.grey, (x, y, i) => {
    const sl = 0.3 * skin[0] + 0.59 * skin[1] + 0.11 * skin[2], l = lum(d, i), dark = (1 - step(0.45, 0.72, l / sl)) * step(3, 8, l);
    if (!dark) return 0;
    if (y > 1450) return x > 620 ? dark : 0;   // the hair pieces at the foot of the picture (not the mouth, teeth and eye at the left)
    const brow = 1 - step(0.7, 1.1, Math.min(ell(x, y, 878, 515, 100, 24), ell(x, y, 1166, 515, 100, 24)));
    const beard = age.beard ? 1 - step(0.8, 1.15, ell(x, y, MID, 1010, 190, 95)) : 0;
    const face = ell(x, y, MID, 690, y > 690 ? 430 : 320, 330), ears = Math.min(ell(x, y, 545, 800, 80, 150), ell(x, y, 1500, 800, 80, 150));
    const scalp = step(0.9, 1.05, face) * step(0.85, 1.25, ears) * (1 - step(850, 940, y));
    return Math.max(brow * dark * 0.5, beard * dark * 0.7, scalp * dark);
  }, age.white);
  return d;
}

/** hair going grey: each strand keeps its own light and dark, lifted and without colour. where(x, y, i) = how much of a texel is hair */
export function greyPicture(d, amount, where, white = 0) {   // white 0..1: from iron grey toward white
  const w = Math.round(d.length / 4 / N) === N ? N : Math.round(Math.sqrt(d.length / 4));
  for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4, m = where(x, y, i);
    if (m <= 0.01) continue;
    const l = lum(d, i), hash = (u, v) => { const h = Math.sin(u * 12.9898 + v * 78.233) * 43758.5453; return h - Math.floor(h); };
    const fine = hash(x >> 1, y >> 2), fx = x / 23, fy = y / 31, ix = Math.floor(fx), iy = Math.floor(fy), tx = fx - ix, ty = fy - iy;      // salt and pepper: whole locks differ
    const patch = (hash(ix, iy) * (1 - tx) + hash(ix + 1, iy) * tx) * (1 - ty) + (hash(ix, iy + 1) * (1 - tx) + hash(ix + 1, iy + 1) * tx) * ty;
    const g = clamp(48 + 85 * white + l * 1.7 + (fine - 0.5) * 26, 0, 205 + 30 * white), a = m * clamp(amount * (0.35 + 0.45 * white + patch * (1.1 - 0.7 * white)));
    for (let c = 0; c < 3; c++) d[i + c] = d[i + c] + (g * (c === 0 ? 1.01 : c === 2 ? 0.985 : 1) - d[i + c]) * a;
  }
}

/** skin of `d` (a body or head picture) moved from one cheek colour to another; other colours are left alone */
export function retone(d, from, to) {
  for (let i = 0; i < d.length; i += 4) {
    const t = from[0] + from[1] + from[2], s = d[i] + d[i + 1] + d[i + 2] + 1;
    const off = Math.hypot(d[i] / s - from[0] / t, d[i + 1] / s - from[1] / t), m = (1 - step(0.035, 0.07, off)) * step(0.35, 0.55, s / t);
    if (m > 0) for (let c = 0; c < 3; c++) d[i + c] = clamp(d[i + c] * (1 + (to[c] / from[c] - 1) * m), 0, 255);
  }
}
export { cheek };

/** the older shape, in metres, on the figure as the bake holds it (soles at 0, facing -z). Only what the head bone carries moves. */
export function ageShape(prims, face, k) {
  if (!k) return;
  const mouth = { x: 0, y: face.MBottomLip.y + 0.006, z: face.MBottomLip.z }, nose = face.MNose, eyes = [face.LEye, face.REye];
  const near = (x, y, z, c, r) => Math.exp(-(((x - c.x) ** 2 + (y - c.y) ** 2 + (z - c.z) ** 2) / (r * r)));
  for (const p of prims.values()) for (let i = 0; i < p.pos.length / 3; i++) {
    let h = 0; for (let c = 0; c < 4; c++) if (p.ji[i * 4 + c] === 3) h += p.jw[i * 4 + c];
    if (h <= 0) continue;
    const x = p.pos[i * 3], y = p.pos[i * 3 + 1], z = p.pos[i * 3 + 2], sx = Math.sign(x);
    let dx = 0, dy = 0, dz = 0;
    const lip = near(x * 0.6, y, z, mouth, 0.013); dy += (mouth.y - y) * 0.3 * lip; dz += 0.0016 * lip;                     // thinner lips
    for (const s of [-1, 1]) {
      const jowl = near(x, y, z, { x: s * 0.042, y: mouth.y - 0.026, z: mouth.z + 0.028 }, 0.022);                           // softer jaw
      dy -= 0.0065 * jowl; dx += s * 0.0028 * jowl; dz -= 0.0012 * jowl;
      const mouthSide = near(x, y, z, { x: s * 0.024, y: mouth.y - 0.004, z: mouth.z + 0.006 }, 0.011); dy -= 0.0022 * mouthSide;   // corners down
    }
    const under = near(x, y, z, { x: 0, y: mouth.y - 0.052, z: mouth.z + 0.03 }, 0.032); dy -= 0.005 * under;              // fuller under the chin
    for (const e of eyes) {
      const lid = near(x, y, z, { x: e.x, y: e.y + 0.0085, z: e.z - 0.011 }, 0.0085); dy -= 0.0019 * lid; dz -= 0.0004 * lid; // heavier upper lid
      const bag = near(x, y, z, { x: e.x, y: e.y - 0.014, z: e.z - 0.008 }, 0.008); dz -= 0.0009 * bag;                       // a little under the eye
    }
    const tip = near(x, y, z, nose, 0.014); dy -= 0.0018 * tip; dx += sx * Math.min(Math.abs(x), 0.012) * 0.07 * tip;         // the nose a touch longer and wider
    p.pos[i * 3] = x + dx * k * h; p.pos[i * 3 + 1] = y + dy * k * h; p.pos[i * 3 + 2] = z + dz * k * h;
  }
}
