/**
 * The shader of the people painter: for one texel of the body (its 3D position, normal and the weights of head / torso / arms /
 * legs) decide what is there: the face and head, the neck, a hand, a sleeve, the top, the trousers, the shoe. Layers blend with
 * soft edges (skin, shoe, trousers, top) so a hem or a neckline is one clean line across the seams of the unwrap.
 */
import { Px, sst, type Look, type Tex, makeLook } from './pedPaintShared';
import { paintHead, hijabCloth } from './pedPaintFace';
import { bareNeck, paintBody } from './pedPaintBody';
import type { BakeInput } from './pedSkinPaint';
import { rgb } from './pedPaintShared';

export interface Shader { K: Look; shade(x: number, y: number, z: number, nx: number, ny: number, nz: number, wh: number, wt: number, wa: number, wl: number, q: number, o: Px): void }

export function makeShader(b: BakeInput): Shader {
  const K = makeLook(b), lm = K.lm;
  // the hand: where its tip is and which way its width runs (so knuckles, finger gaps and nails land on the right axis)
  {
    let minY = 9, x0 = 9, x1 = -9, z0 = 9, z1 = -9;
    for (let v = 0; v < b.position.length / 3; v++) {
      let wa = 0; for (let k = 0; k < 4; k++) { const j = b.joints[v * 4 + k]; if (j >= 4 && j <= 7) wa += b.weights[v * 4 + k]; }
      const y = b.position[v * 3 + 1];
      if (wa > 0.5 && y < K.wrY - 0.02) { if (y < minY) minY = y; if (y < K.wrY - 0.05) { x0 = Math.min(x0, b.position[v * 3]); x1 = Math.max(x1, b.position[v * 3]); z0 = Math.min(z0, b.position[v * 3 + 2]); z1 = Math.max(z1, b.position[v * 3 + 2]); } }
    }
    if (minY < 9) K.handTipY = minY;
    K.handAxis = (x1 - x0) > (z1 - z0) ? 0 : 1;
  }
  const B = new Px();
  const T: Tex = { x: 0, y: 0, z: 0, nx: 0, ny: 1, nz: 0, wh: 0, wt: 0, wa: 0, wl: 0, q: 0 };
  const shade: Shader['shade'] = (x, y, z, nx, ny, nz, wh, wt, wa, wl, q, o) => {
    const l = Math.hypot(nx, ny, nz) || 1;
    T.x = x; T.y = y; T.z = z; T.nx = nx / l; T.ny = ny / l; T.nz = nz / l; T.wh = wh; T.wt = wt; T.wa = wa; T.wl = wl; T.q = q;
    // NAPE: not the top of a high shoulder under cloth: on strong builds it stands higher than the chin, follows the head by 0.6, and was painted as face skin beside the collar
    if (((y > lm.chinY - 0.012 && wh > 0.55) || (y > lm.chinY + 0.012 && Math.abs(x) < 0.16)) && !(wh < 0.8 && bareNeck(K, T) < 1)) { paintHead(K, T, o); if ((globalThis as any).__dbg) o.set([255, 0, 0]); return; }
    // BODY7: the armhole of a vest or a sleeveless top is a clean line set by place, not by bone weight (the weights run piecewise over big triangles: a torn edge at the shoulder)
    if (K.k === 'vest' || K.k === 'apron' || K.top.sleeves === 'none') { const m = sst(K.shY - 0.1, K.shY - 0.045, y); if (m > 0) T.wa = wa + (Math.min(1, Math.max(0, 0.5 + (Math.abs(x) - K.shX * 0.93) / 0.05)) - wa) * m; }
    if (b.seatY !== undefined && wa < 0.5 && y < K.hipY + 0.2) { T.wl = y >= b.seatY ? 0 : 1; T.seat = y >= b.seatY ? sst(b.seatY, b.seatY + 0.075, y) : undefined; } else T.seat = undefined;      // BODY8
    // BODY9: and the edge itself is soft over a texel or two: a yes or no per texel showed as saw teeth
    const cut = (K.k === 'vest' || K.k === 'apron' || K.top.sleeves === 'none') && Math.abs(T.wa - 0.5) < 0.12 && T.wl < 0.5 ? sst(0.38, 0.62, T.wa) : -1;
    if (cut >= 0) { T.wa = 0; paintBody(K, T, o); T.wa = 1; paintBody(K, T, B); o.mixP(B, cut); } else
    paintBody(K, T, o);
    // FACES: the join of face and neck is positional, a wide soft band under the jaw (the old one followed the bone weights, which are piecewise linear over big triangles and
    // left a ragged lighter patch at the ear, cheek and jaw). The weights only nudge the band; the face painter is skin-tone compatible with the neck's.
    if (y > lm.chinY - 0.05 && y > K.shY + 0.06) { const m = sst(lm.chinY - 0.05, lm.chinY + 0.012, y) * (0.6 + 0.4 * sst(0.0, 0.3, wh)) * bareNeck(K, T); if (m > 0) { paintHead(K, T, B); o.mixP(B, m); } }
  };
  void sst; void hijabCloth; void rgb;
  return { K, shade };
}

//** find the texel of each eye centre and the metres-per-texel round it (standard head metres), so the eye is painted in map space */
export function locateEyes(K: Look, size: number, cover: Uint8Array, pos: Float32Array, w: Float32Array): void {
  K.size = size; K.eyes = [null, null];
  const lm = K.lm, best = [1e9, 1e9], bq = [-1, -1];
  for (let q = 0; q < size * size; q++) {
    if (!cover[q] || w[q * 4] < 0.5) continue;
    const y = pos[q * 3 + 1]; if (Math.abs(y - lm.eyeY) > 0.02) continue;
    const x = pos[q * 3], z = pos[q * 3 + 2], fz = (K.zc - z) / Math.max(0.05, K.rzH); if (fz < 0.5) continue;
    const side = x < 0 ? 0 : 1, dx = Math.abs(x) - lm.eyeX, dy = y - lm.eyeY, d = dx * dx + dy * dy;
    if (d < best[side]) { best[side] = d; bq[side] = q; }
  }
  for (let side = 0; side < 2; side++) {
    const q = bq[side]; if (q < 0 || best[side] > 0.012 * 0.012) continue;
    const cx = q % size, cy = (q / size) | 0, at = (px: number, py: number): number => (py * size + px) * 3;
    if (cx < 5 || cy < 5 || cx > size - 6 || cy > size - 6) continue;
    const xr = Math.abs(pos[at(cx + 4, cy)]), xl = Math.abs(pos[at(cx - 4, cy)]), yu = pos[at(cx, cy - 4) + 1], yd = pos[at(cx, cy + 4) + 1];
    const dxm = (xr - xl) / 8, dym = (yu - yd) / 8;
    const sx = Math.min(0.0012, Math.max(0.00025, Math.abs(dxm) / K.wsx)), sy = Math.min(0.0016, Math.max(0.0003, Math.abs(dym) / K.hs));
    K.eyes[side] = { cx, cy, dirx: dxm >= 0 ? 1 : -1, sx, sy };
  }
}
