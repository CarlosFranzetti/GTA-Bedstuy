// BERSERKER: "Berserker Berkshire", a friend of the owner's (27 Dec 2026), a photo-shoot technician who pulls his cart of screens about. Painted by this code from what his photos show; no photo is here.
// Look 1: a grey-brown waffle hoodie with the sleeves pushed up, black trousers, turquoise trainers; short black hair greying at the sides, full short beard.
import { raster } from './rocketbox-paint.mjs';
import { clamp, ss, mix, noise, soft, bleed } from './rocketbox-losfiesta.mjs';
export const LOOK = { hoodie: [74, 66, 57], trousers: [27, 27, 29], shoe: [54, 156, 148], skin: [0.93, 0.93, 0.86], hair: [30, 26, 25] };

export function shapeBerserker(prims, face) {
  const M = { y: face.MBottomLip.y + 0.006, z: face.MBottomLip.z }, eye = face.LEye.y, N = face.MNose, near = (x, y, z, c, r) => Math.exp(-(((x - c.x) ** 2 + (y - c.y) ** 2 + (z - c.z) ** 2) / (r * r)));
  for (const key of ['head', 'opacity']) { const p = prims.get(key); if (!p) continue; for (let i = 0; i < p.pos.length / 3; i++) {
    let h = 0; for (let c = 0; c < 4; c++) if (p.ji[i * 4 + c] === 3) h += p.jw[i * 4 + c]; if (h <= 0) continue;
    const x = p.pos[i * 3], y = p.pos[i * 3 + 1], z = p.pos[i * 3 + 2], s = Math.sign(x) || 1, ax = Math.abs(x); let dx = 0, dy = 0, dz = 0;
    const jaw = near(ax, y, z, { x: 0.05, y: M.y - 0.026, z: M.z + 0.05 }, 0.032); dx += s * 0.0035 * jaw; const under = near(ax, y, z, { x: 0, y: M.y - 0.052, z: M.z + 0.03 }, 0.03); dy -= 0.0035 * under;
    const cheek = near(ax, y, z, { x: 0.046, y: M.y + 0.024, z: M.z + 0.03 }, 0.022); dx += s * 0.002 * cheek; dz -= 0.0012 * cheek;
    const nose = ss(0.018, 0.006, ax) * ss(eye + 0.012, eye - 0.008, y) * ss(N.y - 0.016, N.y - 0.004, y) * ss(N.z + 0.045, N.z + 0.02, z); dz -= 0.003 * nose; const tip = near(x, y, z, N, 0.014); dx += x * 0.09 * tip; dy -= 0.0015 * tip;
    const lid = near(ax, y, z, { x: Math.abs(face.LEye.x), y: eye + 0.0075, z: face.LEye.z - 0.011 }, 0.0085); dy -= 0.0022 * lid; const crown = ss(eye + 0.07, eye + 0.1, y); dy -= 0.004 * crown;
    p.pos[i * 3] += dx * h; p.pos[i * 3 + 1] += dy * h; p.pos[i * 3 + 2] += dz * h;
  } }
}

export function paintBerserker(pictures, prims, uvPos, { face, eyes }) {
  const eyeY = face.LEye.y, mouthY = face.MBottomLip.y + 0.006, L = LOOK;
  {
    const n = pictures.head.width, d = pictures.head.data, H = raster(prims.get('head'), uvPos.head, n), painted = new Uint8Array(n * n);
    const sizes = new Map(); for (const v of H.isl) if (v >= 0) sizes.set(v, (sizes.get(v) ?? 0) + 1); const skinIsland = [...sizes].sort((p, q) => q[1] - p[1])[0][0]; // the face and scalp: the biggest piece of the picture
    if (eyes?.width === n) for (let y = Math.round(0.84 * n); y < n; y++) for (let x = Math.round(0.2 * n); x < 0.352 * n; x++) { const i = (y * n + x) * 4; for (let c = 0; c < 3; c++) d[i + c] = eyes.data[i + c]; }
    for (let t = 0; t < n * n; t++) {
      if (H.isl[t] < 0) continue; const px = t % n, py = (t / n) | 0; if (H.isl[t] !== skinIsland) continue; // mouth and eyes are islands of their own
      const x = H.P[t * 3], y = H.P[t * 3 + 1], z = H.P[t * 3 + 2], ax = Math.abs(x), i = t * 4, lum = 0.3 * d[i] + 0.59 * d[i + 1] + 0.11 * d[i + 2], g = noise(px, py), g2 = soft(px / 3, py / 3), g3 = soft(px / 1.6, py / 5), E = face.LEye.z;
      const ear = 1 - ss(1.25, 0.85, Math.hypot((z - E - 0.092) / 0.019, (y - eyeY + 0.022) / 0.034)), top = ss(eyeY + 0.073 - ax * ax * 4, eyeY + 0.08 - ax * ax * 4, y + (g2 - 0.5) * 0.007), side = ss(E + 0.045, E + 0.06, z + (g2 - 0.5) * 0.008) * ss(eyeY - 0.012, eyeY + 0.004, y), back = ss(E + 0.12, E + 0.135, z) * ss(eyeY - 0.06, eyeY - 0.04, y), hair = Math.max(top, side, back) * ear;
      for (let c = 0; c < 3; c++) d[i + c] = clamp(d[i + c] * mix(L.skin[c], 1, hair), 0, 255);
      if (hair > 0) { const low = ss(eyeY + 0.075, eyeY + 0.0, y), grey = g3 > 0.6 ? 0.1 + 0.42 * low : 0.06 * low, k = 0.7 + 0.5 * g3 + (Math.min(lum, 110) / 110) * 0.35, a = hair * mix(1, 0.8, low); for (let c = 0; c < 3; c++) d[i + c] = clamp(mix(d[i + c], mix(L.hair[c], [138, 136, 134][c], grey) * k, a), 0, 255); }
      const edge = ss(face.MBottomLip.z + 0.1, face.MBottomLip.z + 0.07, z);
      if (hair < 0.5) {
        // the beard: short, dense on lip, chin and jaw, thinner up the cheek; pepper with a good deal of salt low down
        const line = mouthY + 0.004 + ss(0.028, 0.07, ax) * 0.024, up = ss(line + 0.014, line - 0.006, y), neck = ss(mouthY - 0.098, mouthY - 0.07, y), lips = ss(0.75, 1.1, Math.hypot(x / 0.029, (y - mouthY) / 0.0095)), soul = 1 - 0.45 * ss(1, 0.5, Math.hypot((ax - 0.014) / 0.008, (y - mouthY + 0.013) / 0.006));
        const lip = ss(1.25, 0.8, Math.hypot(ax / 0.034, (y + ax * ax * 9 - mouthY - 0.0135) / 0.0085)), burn = ss(E + 0.05, E + 0.062, z) * ss(eyeY + 0.01, eyeY - 0.01, y) * ear;
        const b = Math.max(up * neck * lips * soul, lip * lips, burn * neck) * ear * (z < E + 0.13 ? 1 : 0), dot = clamp(0.36 + 0.75 * (noise(px >> 1, py >> 1) - 0.32) + 0.25 * (g2 - 0.5), 0.1, 0.92);
        if (b > 0) { const salt = noise((px >> 1) + 5, (py >> 1) + 9) > (y < mouthY - 0.018 ? 0.62 : 0.84), col = salt ? [140, 134, 128] : [44, 36, 33]; for (let c = 0; c < 3; c++) d[i + c] = mix(d[i + c], col[c], b * dot); }
        if (edge > 0) { const brow = ss(1.15, 0.7, Math.hypot((ax - 0.034) / 0.0225, (y - eyeY - 0.0205 + Math.abs(ax - 0.032) * 0.2) / 0.0046) + (g2 - 0.5) * 0.4) * edge; if (brow > 0) for (let c = 0; c < 3; c++) d[i + c] = mix(d[i + c], [38, 31, 28][c] * (0.8 + 0.4 * g), brow * 0.8);
          const bag = Math.exp(-(((ax - Math.abs(face.LEye.x)) / 0.017) ** 2) - (((y - eyeY + 0.0125) / 0.006) ** 2)) * 0.17 * edge; for (let c = 0; c < 3; c++) d[i + c] *= 1 - bag * (c ? 1 : 0.7); }
      }
      painted[t] = 1;
    }
    bleed(d, H.isl, n, painted);
  }
  if (pictures.opacity) { const o = pictures.opacity.data; for (let i = 0; i < o.length; i += 4) for (let c = 0; c < 3; c++) o[i + c] *= [0.42, 0.44, 0.5][c]; } // the hair pieces go black with the rest
  const n = pictures.body.width, d = pictures.body.data, B = raster(prims.get('body'), uvPos.body, n), painted = new Uint8Array(n * n), U = n / 700;
  for (let t = 0; t < n * n; t++) {
    if (B.isl[t] < 0) continue; const i = t * 4, r = d[i], g = d[i + 1], b = d[i + 2], lum = 0.3 * r + 0.59 * g + 0.11 * b, px = (t % n) / U, py = ((t / n) | 0) / U, bone = B.bone[t], grain = 1 + (noise(t % n, (t / n) | 0) - 0.5) * 0.1; painted[t] = 1;
    const put = (col, k) => { for (let c = 0; c < 3; c++) d[i + c] = clamp(col[c] * k, 0, 255); };
    if (py < 318 && (px < 212 || px > 488) && (bone >= 8 || bone === 1)) { put(L.trousers, (0.72 + (lum / 48) * 0.42) * grain); continue; }
    if (bone >= 12 || (bone >= 8 && B.P[t * 3 + 1] < 0.1)) { const light = lum > 100; if (light) put([226, 222, 212], lum / 170); else put(L.shoe, clamp(0.72 + lum / 95, 0.7, 1.2) * grain); continue; }
    if (lum > 95 && r > g * 1.15 && (px < 215 || px > 485)) { d[i] = r * 0.93; d[i + 1] = g * 0.95; d[i + 2] = b * 0.88; continue; } // forearms and hands
    const wx = Math.abs(((px / 3.1) % 1) - 0.5) * 2, wy = Math.abs(((py / 3.1) % 1) - 0.5) * 2, waffle = 1 - 0.2 * ss(0.62, 0.95, Math.max(wx, wy)) + 0.05; // the knit's little squares
    put(L.hoodie, clamp(0.5 + (Math.min(lum, 70) / 44) * 0.55, 0.42, 1.5) * waffle * grain);
  }
  bleed(d, B.isl, n, painted);
}

/** the neck of the tee under the hood: closes the gap round his neck */
export function berserkerKit(w, part, { jointPos }) {
  const J = jointPos[3], first = w.pos.length / 3, N = 20; let dark = part.body[0], best = 1e9; for (const j of new Set(part.body)) { if (![8, 10].includes(w.ji[j * 4])) continue; const e = Math.abs(w.pos[j * 3 + 1] - 0.7) + Math.abs(w.pos[j * 3]) * 0.1; if (e < best) { best = e; dark = j; } }
  for (let k = 0; k <= N; k++) { const a = (k / N) * 2 * Math.PI; for (const [r, y] of [[0.046, -0.045], [0.108, -0.1]]) { w.pos.push(Math.sin(a) * r, J.y + y - Math.cos(a) * -0.012, J.z + 0.022 - Math.cos(a) * r * 0.95); w.nor.push(0, 1, 0); w.uv.push(w.uv[dark * 2], w.uv[dark * 2 + 1]); w.ji.push(2, 0, 0, 0); w.jw.push(1, 0, 0, 0); w.fi.push(null); } }
  const out = []; for (let k = 0; k < N; k++) { const a = first + k * 2; out.push(a, a + 1, a + 2, a + 1, a + 3, a + 2, a, a + 2, a + 1, a + 1, a + 2, a + 3); } return { close: out, mid: out, lean: [], far: [] };
}
