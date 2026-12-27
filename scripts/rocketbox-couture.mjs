// CROWD2: clothes painted by us over a Rocketbox person's own (entries with `dress` in rocketbox-cast.json). The folds, seams and
// buttons come from the picture (each texel over the mean of its garment); the colour, cloth and print are drawn here. No lettering,
// no logos. Also the two pieces paint cannot make: a wide hat and hoop earrings.
const LIN = Float32Array.from({ length: 256 }, (_, i) => { const x = i / 255; return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; });
const enc = (x) => { x = Math.min(1, Math.max(0, x)); return Math.round(255 * (x <= 0.0031308 ? x * 12.92 : 1.055 * x ** (1 / 2.4) - 0.055)); };
const lin = (h) => [1, 3, 5].map((i) => LIN[parseInt(h.slice(i, i + 2), 16)]);
const luma = (c) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
const noise = (x, y) => { let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const REG = { top: 3, layer: 4, bottom: 5, shoes: 6 };
/** how each cloth answers the light already in the picture: [power of the fold shade, lift of the highlights] */
const CLOTH = { plain: [1, 0], satin: [1.55, 0.6], velvet: [1.35, 0], wool: [0.8, 0], leather: [1.5, 0.35], sequin: [1.2, 0], denim: [1.1, 0] };

/** the print's ink at a texel, or null for the ground colour: small flowers, dots, windowpane or diagonal stripes */
function printAt(p, x, y) {
  const s = p.size ?? 30;
  if (p.kind === 'dots') { const ox = (Math.floor(y / s) & 1) * s / 2, dx = ((x + ox) % s) - s / 2, dy = (y % s) - s / 2; return dx * dx + dy * dy < (s * 0.2) ** 2 ? p.inks[0] : null; }
  if (p.kind === 'stripe') { const t = (((x + (p.slant ?? 0) * y) % s) + s) % s; return t < s * 0.22 ? p.inks[0] : t > s * 0.5 && t < s * 0.58 ? p.inks[1 % p.inks.length] : null; }
  if (p.kind === 'pane') return x % s < 2 || y % s < 2 ? p.inks[0] : null;
  // flowers: one to a cell, jittered, five petals round a centre
  const cx = Math.floor(x / s), cy = Math.floor(y / s);
  for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
    const a = cx + i, b = cy + j, px = (a + 0.2 + 0.6 * noise(a, b)) * s, py = (b + 0.2 + 0.6 * noise(b + 7, a)) * s, d = Math.hypot(x - px, y - py), an = Math.atan2(y - py, x - px) + noise(a + 3, b) * 6, r = s * 0.36 * (0.72 + 0.28 * Math.cos(an * 5));
    if (d < s * 0.09) return p.inks[p.inks.length - 1];
    if (d < r) return p.inks[Math.floor(noise(a, b + 11) * (p.inks.length - 1))];
  }
  return null;
}

/**
 * Paints `paint.atlas` in place and encodes it again. Returns the swatch (atlas px) the pieces take their colour from, when the entry
 * asks for any.
 */
export async function couture(sharp, paint, ctx) {
  const { C, height, wrists } = ctx, D = C.dress, A = paint.atlas, { rb, rh, B, H } = paint.raw;
  const regionAt = (x, y) => rb[(y >> 1) * 512 + (x >> 1)];
  const posAt = (x, y) => { const t = (y >> 1) * 512 + (x >> 1); return B.isl[t] < 0 ? null : [B.P[t * 3], B.P[t * 3 + 1], B.P[t * 3 + 2], B.bone[t]]; };
  const colOf = (i) => [LIN[A[i]], LIN[A[i + 1]], LIN[A[i + 2]]];
  const put = (i, c) => { for (let q = 0; q < 3; q++) A[i + q] = enc(c[q]); };
  // the mean light of each garment, over its own islands only
  const sum = {};
  for (let y = 0; y < 1024; y += 2) for (let x = 0; x < 1024; x += 2) if (B.isl[(y >> 1) * 512 + (x >> 1)] >= 0) { const s = (sum[regionAt(x, y)] ??= [0, 0]); s[0] += luma(colOf((y * 1024 + x) * 4)); s[1]++; }
  const mean = (r) => Math.max(0.004, sum[r] ? sum[r][0] / sum[r][1] : 0.1);
  const zs = {};      // front of the body: the figure faces -z
  for (let y = 0; y < 1024; y += 4) for (let x = 0; x < 1024; x += 4) { const p = posAt(x, y); if (p && (p[3] === 2 || p[3] === 1)) { const k = Math.round(p[1] * 10); const z = (zs[k] ??= [9, -9]); z[0] = Math.min(z[0], p[2]); z[1] = Math.max(z[1], p[2]); } }
  const front = (p) => { const z = zs[Math.round(p[1] * 10)]; return z ? p[2] < (z[0] + z[1]) / 2 : p[2] < 0; };
  const garment = ['top', 'layer', 'bottom', 'shoes'].filter((k) => D[k]);
  for (let y = 0; y < 1024; y++) for (let x = 0; x < 1024; x++) {
    const i = (y * 1024 + x) * 4, r = regionAt(x, y), name = garment.find((k) => REG[k] === r);
    let p = null;
    if (name) {
      const G = D[name], [pow, lift] = CLOTH[G.cloth ?? 'plain'];
      // the picture's own light over the garment's mean: a fold stays a fold under any colour
      const shade = Math.min(2.4, (luma(colOf(i)) / mean(r)) ** (G.fold ?? 0.75));
      let base = lin(G.to);
      if (G.print) { const ink = printAt(G.print, x, y); if (ink) base = lin(ink); }
      let k = shade ** pow;
      if (G.fade) k = 0.75 * k + 0.25;      // washed out: the deep folds come up
      let out = base.map((c) => c * k);
      if (lift && shade > 1.08) out = out.map((c, q) => c + (shade - 1.08) * lift * (0.25 * base[q] + 0.03));
      if (G.cloth === 'wool') out = out.map((c) => c * (0.93 + 0.14 * noise(x >> 2, y >> 2)));
      if (G.cloth === 'sequin') { const n = noise(x >> 2, y >> 2), m = noise((x >> 2) + 99, y >> 2); if (n > 0.88) out = base.map((c, q) => c * 2.6 + (m > 0.72 ? 0.5 : 0.06) + (q === 2 ? 0.04 : 0)); else if (n < 0.18) out = out.map((c) => c * 0.45); }
      put(i, out);
    }
    if (r === 0 || r === 1) continue;
    p = posAt(x, y); if (!p) continue;
    const Y = p[1] / height;
    if (D.belt && Math.abs(Y - D.belt.y) < 0.014 && (r === 3 || r === 4 || r === 5)) put(i, lin(Math.abs(p[0]) < 0.025 && front(p) ? D.belt.buckle : D.belt.to).map((c) => c * (0.85 + 0.3 * noise(x >> 2, y >> 2))));
    if (D.patch && (p[3] === 5 || p[3] === 7)) {      // a mended elbow, on the back of the sleeve, with its stitches
      const w = wrists.find((e) => Math.sign(e.at.x) === Math.sign(p[0])), ex = w.at.x - w.dir.x * 0.235, ey = w.at.y - w.dir.y * 0.235, ez = w.at.z - w.dir.z * 0.235;
      if (D.patch.arms.includes(Math.sign(p[0])) && p[2] > ez) { const d = Math.hypot(p[0] - ex, (p[1] - ey) * 0.8, 0); if (d < 0.045) put(i, lin(D.patch.to).map((c) => c * (d > 0.036 && ((x + y) >> 2) & 1 ? 2.1 : 0.8 + 0.4 * noise(x >> 1, y >> 1)))); }
    }
    if (D.scarf && (r === 3 || r === 4)) {
      const S = D.scarf, neck = Y > S.neck && Math.abs(p[0]) < 0.11, tail = front(p) && Y > S.end && Y <= S.neck && Math.abs(Math.abs(p[0]) - 0.052 - (S.neck - Y) * 0.04) < 0.027;
      if (neck || tail) { const stripe = tail && Y < S.end + 0.05 && ((y >> 3) & 1); const k = 0.8 + 0.35 * noise(x >> 1, y >> 2) - (tail && Math.abs(Math.abs(p[0]) - 0.052 - (S.neck - Y) * 0.04) > 0.021 ? 0.25 : 0); put(i, lin(stripe ? S.stripe : S.to).map((c) => c * k)); }
    }
    if (D.buttons && (r === 3 || r === 4) && front(p) && Math.abs(p[0]) < 0.014 && Y > D.buttons.y[0] && Y < D.buttons.y[1]) { const step = ((p[1] / D.buttons.step) % 1 + 1) % 1; if (Math.abs(p[0]) < 0.009 && step < 0.25) put(i, lin(D.buttons.to)); }
  }
  // dyed hair: the scalp's hair and the loose cards, in the picture's own light
  if (D.hairTo) {
    const to = lin(D.hairTo);
    const dye = (i, m) => { const k = Math.min(1.7, (luma(colOf(i)) / m) ** 0.8); put(i, to.map((c) => c * k)); };
    let s = 0, n = 0;
    for (let y = 0; y < 768; y++) for (let x = 0; x < 768; x++) if (rh[(y >> 1) * 384 + (x >> 1)] === 2 && H.isl[(y >> 1) * 384 + (x >> 1)] >= 0) { s += luma(colOf(((y + 1024) * 1024 + x) * 4)); n++; }
    const m = Math.max(0.006, s / Math.max(1, n));
    for (let y = 0; y < 768; y++) for (let x = 0; x < 768; x++) if (rh[(y >> 1) * 384 + (x >> 1)] === 2) dye(((y + 1024) * 1024 + x) * 4, m);
    const o = paint.slots.opacity;
    if (o) for (let y = o[1]; y < o[1] + o[3]; y++) for (let x = o[0]; x < o[0] + o[2]; x++) { const i = (y * 1024 + x) * 4; if (A[i + 3] > 40) dye(i, m); }
  }
  // the pieces' colours: little squares in a corner of the body picture no triangle reads
  let swatch = null;
  if (D.hat || D.hoops) {
    const S = 24, free = (x0, y0) => { for (let y = y0 - 4; y < y0 + S + 4; y += 2) for (let x = x0 - 4; x < x0 + S * 3 + 4; x += 2) if (x < 0 || y < 0 || x > 1023 || y > 1023 || B.isl[(y >> 1) * 512 + (x >> 1)] >= 0) return false; return true; };
    for (let y = 1024 - S - 4; y >= 0 && !swatch; y -= 8) for (let x = 0; x < 1024 - S * 3 && !swatch; x += 8) if (free(x, y)) swatch = [x, y, S];
    if (!swatch) throw new Error('no free corner for the pieces');
    [D.hat?.to ?? '#222222', D.hat?.band ?? '#8a6a20', D.hoops?.to ?? '#d9b24a'].forEach((h, k) => { for (let y = swatch[1]; y < swatch[1] + S; y++) for (let x = swatch[0] + k * S; x < swatch[0] + (k + 1) * S; x++) put((y * 1024 + x) * 4, lin(h).map((c) => c * (0.92 + 0.16 * noise(x >> 1, y >> 1)))); });
  }
  const src = () => sharp(A, { raw: { width: 1024, height: 1792, channels: 4 } }), q = { quality: D.quality ?? 46, alphaQuality: 60, effort: 6, smartSubsample: true };
  paint.full = await src().webp(q).toBuffer(); paint.low = await src().resize(512, 896).webp({ ...q, quality: (D.quality ?? 46) - 4 }).toBuffer();
  return swatch;
}

/**
 * The hat and the hoops, weighted wholly to the head and added to the welded vertex list; returns their triangles a level.
 * `head` is every point of the head and hair (our frame, facing -z), `eyeY` the eyes.
 */
export function pieces(w, part, ctx) {
  const { D, face, swatch, head } = ctx, eyeY = face.LEye.y;
  const uv = (k) => [(swatch[0] + swatch[2] * (k + 0.5)) / 1024, (swatch[1] + swatch[2] / 2) / 1792];
  const vert = (p, n, k) => { const j = w.pos.length / 3; w.pos.push(...p); const l = Math.hypot(...n) || 1; w.nor.push(n[0] / l, n[1] / l, n[2] / l); w.uv.push(...uv(k)); w.ji.push(3, 0, 0, 0); w.jw.push(1, 0, 0, 0); w.fi.push(null); return j; };
  const out = { close: [], mid: [], far: [] };
  if (D.hat) {
    // the crown sits round what is there above the brow; the brim dips a little at the front
    const up = head.filter((p) => p[1] > eyeY + 0.045), top = Math.max(...up.map((p) => p[1])) + 0.012;
    const xs = up.map((p) => p[0]), zs = up.map((p) => p[2]), cx = (Math.min(...xs) + Math.max(...xs)) / 2, cz = (Math.min(...zs) + Math.max(...zs)) / 2, rx = (Math.max(...xs) - Math.min(...xs)) / 2 + 0.006, rz = (Math.max(...zs) - Math.min(...zs)) / 2 + 0.006;
    const y0 = eyeY + 0.058, wide = D.hat.wide ?? 0.085;
    // none on the far level: from 28 m the hat is a few pixels, and its triangles are worth more to the hands
    for (const [lv, N] of [['close', 20], ['mid', 12]]) {
      const rings = [      // [out from the crown's ellipse, height, swatch, normal up share]
        [1, wide, y0 - 0.016, 0, 1], [1, 0, y0 + 0.004, 0, 1], [1, 0, y0 + 0.004, 1, 0], [0.99, 0, y0 + 0.026, 1, 0], [0.99, 0, y0 + 0.026, 0, 0], [0.92, 0, top, 0, 0.5], [0.45, 0, top + 0.008, 0, 1], [0.02, 0, top + 0.006, 0, 1]];
      const ids = rings.map(([f, grow, y, k, ny]) => Array.from({ length: N }, (_, i) => {
        const a = (i / N) * Math.PI * 2, sx = Math.sin(a), sz = -Math.cos(a), droop = grow ? (-0.012 * Math.max(0, -sz) + 0.006 * sx * sx) : 0;
        return vert([cx + sx * (rx * f + grow), y + droop, cz + sz * (rz * f + grow)], [sx * (1 - ny), ny + 0.05, sz * (1 - ny)], k);
      }));
      for (let r = 0; r < rings.length - 1; r++) for (let i = 0; i < N; i++) {
        const a = ids[r][i], b = ids[r][(i + 1) % N], c = ids[r + 1][(i + 1) % N], d = ids[r + 1][i];
        out[lv].push(a, c, b, a, d, c);
        if (r === 0) out[lv].push(a, b, c, a, c, d);      // the brim is seen from under as well
      }
    }
  }
  if (D.hoops) {
    const ear = head.filter((p) => Math.abs(p[1] - (eyeY - 0.035)) < 0.012 && Math.abs(p[2] - face.LEye.z - 0.085) < 0.03);
    for (const side of [-1, 1]) {
      const xs = ear.filter((p) => Math.sign(p[0]) === side).map((p) => Math.abs(p[0]));
      const x = side * (D.hoops.x ?? (xs.length ? Math.min(0.095, Math.max(...xs)) + 0.004 : 0.078)), y = eyeY - 0.052 - (D.hoops.r ?? 0.02), z = face.LEye.z + 0.082, R = D.hoops.r ?? 0.02, r = 0.0034;
      for (const [lv, N] of [['close', 12], ['mid', 6]]) {
        const ids = Array.from({ length: N }, (_, i) => { const a = (i / N) * Math.PI * 2, cy = Math.cos(a), cz = Math.sin(a); return [0, 1, 2].map((j) => { const b = (j / 3) * Math.PI * 2, nx = Math.cos(b) * side, rad = Math.sin(b); return vert([x + nx * r, y + cy * (R + rad * r), z + cz * (R + rad * r)], [nx, cy * rad, cz * rad], 2); }); });
        for (let i = 0; i < N; i++) for (let j = 0; j < 3; j++) { const a = ids[i][j], b = ids[(i + 1) % N][j], c = ids[(i + 1) % N][(j + 1) % 3], d = ids[i][(j + 1) % 3]; if (side > 0) out[lv].push(a, b, c, a, c, d); else out[lv].push(a, c, b, a, d, c); }
      }
    }
  }
  out.lean = out.mid;
  return out;
}
