/**
 * Accessories as separate low-poly pieces: glasses and sunglasses, over-ear headphones, earbuds, a backpack, a tote, a messenger bag, a
 * shopping bag in hand, a handbag, a cane, a scarf and a chain (no pendant, no lettering). Bags hug the dressed body of the body type they are
 * on (their straps follow the shoulder ridge), the hand pieces take the wrist of the shifted rig.
 */
import { necklineY } from '@/textures/painters/pedPaintBody';
import { BONE, MeshBuilder, NEUTRAL, SWATCH, rnd, add, blend, clearAny, clearUnder, cross, done, followSkin, relax, hexLin, lieOn, lerp, loftY, mul, norm, one, outerX, ribbon, ringDist, ringPoint, sstep, sub, surfPt, topY, tube, type Ctx, type Piece, type V3, type Wfn } from './pedPiecesKit';

export const ACCESSORY_IDS = ['glasses', 'sunglasses', 'headphones', 'earbuds', 'backpack', 'tote', 'messenger', 'shoppingBag', 'handbag', 'cane', 'scarf', 'chain', 'collar'] as const;
export type AccessoryId = typeof ACCESSORY_IDS[number];
export const ACC_HEAD: readonly string[] = ['glasses', 'sunglasses', 'headphones', 'earbuds'];

const GEAR = SWATCH.gear;
const headW = one(BONE.head), torsoW = one(BONE.torso);
const front = (be: number): number => Math.max(0, Math.cos(be));

/** the width direction of a ribbon: perpendicular to the path and to the outward normal */
const widthsAlong = (pts: V3[], normals: V3[]): V3[] => pts.map((_p, i) => { const T = norm(sub(pts[Math.min(pts.length - 1, i + 1)], pts[Math.max(0, i - 1)])); return norm(cross(T, normals[i])); });

function glasses(ctx: Ctx, mb: MeshBuilder, sun: boolean): void {
  const lm = ctx.lm, tint = hexLin(ctx.spec.face.glasses ?? '#1a1a1a', 1), y = lm.eyeY + 0.001, ex = Math.max(0.03, lm.eyeX);
  const cameo = (ctx.spec.seed ?? ctx.spec.id).startsWith('cameo-');      // MCBIBBIMS: thick rounded-square dark frames with filled lenses
  const w = cameo ? 0.030 : sun ? 0.027 : 0.024, h = cameo ? 0.022 : sun ? 0.021 : 0.018, t = cameo ? 0.0065 : 0.0045, e = cameo ? 0.5 : 1;
  const sq = (v: number): number => Math.sign(v) * Math.pow(Math.abs(v), e);
  const t0 = ctx.head.hit([0, y, ctx.C[2]], [0, 0, -1], 0.4), zf = ctx.C[2] - (isFinite(t0) ? t0 : 0.1) - 0.002;
  const n = cameo ? 12 : 8;
  for (const sx of [-1, 1]) {
    const cx = sx * ex, outer: V3[] = [], inner: V3[] = [];
    for (let j = 0; j < n; j++) { const a = (j / n) * Math.PI * 2; outer.push([cx + w * sq(Math.sin(a)), y + h * sq(Math.cos(a)), zf]); inner.push([cx + (w - t) * sq(Math.sin(a)), y + (h - t) * sq(Math.cos(a)), zf - 0.0004]); }
    if (!cameo) mb.grid([outer, inner], { rect: NEUTRAL, wrap: true, flip: true, W: headW, tint, uv: () => [0.5, 0.5] });
    else tube(mb, [...outer, outer[0]].map((p): V3 => [p[0], p[1], p[2] - 0.001]), () => [0.0042, 0.0034], 4, { rect: NEUTRAL, W: headW, tint, uv: () => [0.5, 0.5], ref: [0, 0, 1] });
    if (sun) { const ctr: V3[] = inner.map(() => [cx, y, zf - 0.0004]); mb.grid([inner, ctr], { rect: NEUTRAL, wrap: true, flip: true, W: headW, tint: [0.03, 0.03, 0.035], uv: () => [0.5, 0.5] }); }
    if (cameo) mb.grid([inner, inner.map((): V3 => [cx, y, zf - 0.0004])], { rect: NEUTRAL, wrap: true, W: headW, tint: [0.03, 0.03, 0.035], uv: () => [0.5, 0.5] });
    // the temple arm back to the ear
    const ear = ctx.head.hit([0, y, ctx.C[2] + 0.02], [sx, 0, 0], 0.3), xe = sx * ((isFinite(ear) ? ear : 0.085) + 0.004);
    tube(mb, [[cx + sx * w, y + 0.002, zf], [xe * 0.97, y + 0.002, zf + 0.035], [xe, y, ctx.C[2] + 0.025]], () => [0.0022, 0.0016], 3, { rect: NEUTRAL, W: headW, tint, uv: () => [0.5, 0.5], capEnd: true });
  }
  tube(mb, [[-ex + w, y + 0.006, zf], [0, y + 0.008, zf - 0.002], [ex - w, y + 0.006, zf]], () => [0.0024, 0.0018], 3, { rect: NEUTRAL, W: headW, tint, uv: () => [0.5, 0.5] });
}

function headphones(ctx: Ctx, mb: MeshBuilder): void {
  const ye = ctx.Y(0.45), yt = ctx.lm.crownY + 0.022, z = ctx.C[2], R = (() => { const t = ctx.head.hit([0, ye, z], [1, 0, 0], 0.3); return (isFinite(t) ? t : 0.085) + 0.012; })();
  const tint: V3 = [0.05, 0.05, 0.06], gt = hexLin(ctx.spec.gearColor, 0.35);
  const band: V3[] = [];
  for (let i = 0; i <= 6; i++) { const th = (i / 6) * Math.PI; band.push([-R * Math.cos(th), ye + (yt - ye) * Math.sin(th) * (1 - 0.0) + 0.0, z]); }
  tube(mb, band, (_i, t) => [0.0055, 0.011 + 0.002 * Math.sin(t * Math.PI)], 4, { rect: NEUTRAL, W: headW, tint, uv: () => [0.5, 0.5], capStart: true, capEnd: true, ref: [0, 0, 1] });
  for (const sx of [-1, 1]) {
    const x0 = sx * (R - 0.006), x1 = sx * (R + 0.032);
    tube(mb, [[x0, ye, z], [(x0 + x1) / 2, ye, z], [x1, ye, z]], (i) => (i === 1 ? [0.039, 0.046] : [0.03, 0.037]), 6, { rect: NEUTRAL, W: headW, tint: gt, uv: () => [0.5, 0.5], capStart: true, capEnd: true, ref: [0, 1, 0] });
  }
}

function earbuds(ctx: Ctx, mb: MeshBuilder): void {
  const ye = ctx.Y(0.46), z = ctx.C[2] + 0.004, W = blend(BONE.head, BONE.torso, (p) => sstep(ctx.lm.chinY, ctx.lm.chinY - 0.1, p[1])), white: V3 = [0.9, 0.9, 0.92];
  for (const sx of [-1, 1]) {
    const t = ctx.head.hit([0, ye, z], [sx, 0, 0], 0.3), xs = sx * ((isFinite(t) ? t : 0.085) + 0.006);
    tube(mb, [[xs, ye, z], [xs + sx * 0.011, ye, z]], () => [0.0075, 0.0075], 5, { rect: NEUTRAL, W: headW, tint: white, uv: () => [0.5, 0.5], capEnd: true });
    // the cable down the neck to the chest
    const path: V3[] = [[xs + sx * 0.011, ye, z], [xs + sx * 0.014, ye - 0.05, z + 0.004], ...[0, 1, 2].map((k): V3 => { const y = ctx.lm.chinY - 0.04 - k * 0.07; return ringPoint(ctx, y, sx * (1.0 - k * 0.25) + (sx < 0 ? Math.PI * 2 : 0), 0.007); })];
    tube(mb, path, () => [0.0022, 0.0022], 3, { rect: NEUTRAL, W, tint: white, uv: () => [0.5, 0.5], capEnd: true });
  }
}

function backpack(ctx: Ctx, mb: MeshBuilder): void {
  const kid = ctx.spec.build === 'kid' || ctx.spec.age === 'kid', sh = ctx.rig.shoulderL[1], K = kid ? 0.82 : 1;
  const yTop = sh - 0.02, yBot = yTop - 0.36 * K, depth = 0.13 * K, rings = [];
  const ys = [yBot, lerp(yBot, yTop, 0.3), lerp(yBot, yTop, 0.7), yTop];
  for (let i = 0; i < ys.length; i++) {
    const y = ys[i], zb = surfPt(ctx, 0, y, 'back', 0).slice(2)[0] as number;
    const o: V3 = [0, y, 0.5], tL = ctx.torso.hit(o, [-1, 0, 0], 0.6), half = Math.min(0.14 * K, (isFinite(tL) ? tL : 0.2) * 0.7), d = depth * (i === 0 ? 0.8 : 1) * (i === ys.length - 1 ? 0.85 : 1);
    rings.push({ y, rx: half, rz: d / 2, cx: 0, cz: zb + 0.012 + d / 2, e: 3 });
  }
  loftY(mb, rings, ctx.detail === 'hi' ? 8 : 6, { rect: GEAR, capTop: true, capBottom: true, lift: -0.004, liftBottom: 0.0, W: torsoW, uv: (i, j, R, C) => [j / (C - 1), 0.3 + 0.55 * (i / (R - 1))], shade: (i) => 0.82 + 0.18 * (i / (rings.length + 1)) });
  // the front pocket on the back of the pack
  const r1 = rings[1], r2 = rings[2];
  loftY(mb, [{ y: r1.y, rx: r1.rx * 0.78, rz: 0.03, cx: 0, cz: r1.cz + r1.rz * 0.9, e: 3 }, { y: lerp(r1.y, r2.y, 0.85), rx: r2.rx * 0.78, rz: 0.032, cx: 0, cz: r2.cz + r2.rz * 0.92, e: 3 }], 8, { rect: GEAR, capTop: true, capBottom: true, W: torsoW, lift: 0.0, liftBottom: 0.0, shade: () => 0.92, uv: () => [0.5, 0.45] });
  // straps over the shoulders. BODY9: laid on the body by rays fanned round the shoulder, down the chest and back under the arm to the pack (five points a hand apart showed as broken scraps), and it moves as the cloth under it
  const hi = ctx.detail === 'hi';
  for (const sx of [-1, 1]) {
    const x = sx * 0.08 * K, pts: V3[] = [], nrm: V3[] = [], ridge = topY(ctx, x, ctx.C[2] + 0.015, 0), c: V3 = [x, ridge - 0.13 * K, ctx.C[2] + 0.02], fan = hi ? [1.6, 1.25, 0.9, 0.5, 0.1, -0.35, -0.8, -1.2] : [1.5, 0.6, 0, -0.9];
    for (const a of fan) { const d: V3 = [0, Math.cos(a), Math.sin(a)], t = ctx.torso.hit(c, d, 0.5); pts.push(add(c, mul(d, (isFinite(t) ? t : 0.13) + 0.011))); nrm.push(d); }
    const yf = c[1], low = yBot + 0.1 * K;
    for (const [f, be] of hi ? [[0.3, 0.75], [0.62, 1.15], [0.85, 1.65], [1, 2.2]] : [[1, 1.7]]) { const b = sx > 0 ? be : Math.PI * 2 - be; pts.push(ringPoint(ctx, lerp(yf, low, f), b, 0.011)); nrm.push([Math.sin(b), 0, -Math.cos(b)]); }
    const from = mb.pos.length / 3;
    ribbon(mb, pts, widthsAlong(pts, nrm), 0.0145 * K, { rect: GEAR, centre: [0, ridge - 0.14, ctx.C[2]], W: torsoW, shade: 0.7, uvt: [0.5, 0.2] });
    clearUnder(ctx, mb, 0.006, Infinity, from);
    followSkin(ctx, mb, { from });
  }
}

/** the side bag: a rounded box hanging at the side of the body, at the outside of the arm */
function sideBag(ctx: Ctx, mb: MeshBuilder, o: { sx: -1 | 1; yTop: number; h: number; hw: number; d: number; strap: boolean; handles: boolean; z?: number; bone?: number }): void {
  const sh = ctx.rig.shoulderL[1], x0 = outerX(ctx, o.yTop - o.h, o.yTop, o.sx), cx = x0 + o.sx * (o.d / 2 + 0.014), cz = (o.z ?? ctx.C[2]) + 0.0;
  const rings = [0, 0.5, 1].map((t, i) => ({ y: o.yTop - o.h + t * o.h, rx: o.d / 2 * (i === 1 ? 1.08 : 1), rz: o.hw * (i === 0 ? 0.92 : 1), cx, cz, e: 3.2 }));
  const W = one(o.bone ?? BONE.torso);
  loftY(mb, rings, ctx.detail === 'hi' ? 8 : 6, { rect: GEAR, capTop: true, capBottom: true, lift: -0.002, W, uv: (i, j, R, C) => [j / (C - 1), 0.3 + 0.5 * (i / (R - 1))], shade: (i) => 0.84 + 0.16 * (i / 4) });
  if (o.handles || o.strap) {
    const ridge = topY(ctx, o.sx * 0.1, ctx.C[2], 0.016);      // 23 Nov: the rebuilt shoulder is rounder; the handles ride 4 mm higher and the bend stands 1 cm further out
    for (const dz of o.handles ? [-1, 1] : [0]) {
      const a: V3 = [cx, o.yTop - 0.005, cz + dz * o.hw * 0.55], b: V3 = [x0 + o.sx * 0.022, lerp(o.yTop, ridge, 0.55), cz + dz * 0.02], c: V3 = [o.sx * 0.1, ridge, ctx.C[2] + dz * 0.012];
      // BODY8: at the close level the strap bends over the round of the shoulder (it was one straight bar into the neck)
      const sx15 = o.sx * 0.15, y15 = topY(ctx, sx15, ctx.C[2] + dz * 0.014, 0.014), over: V3[] = ctx.detail === 'hi' && y15 > ridge - 0.08 && y15 < ridge + 0.005 ? [[sx15, y15, ctx.C[2] + dz * 0.014]] : [];
      tube(mb, [a, b, ...over, c], () => [o.strap ? 0.011 : 0.0055, 0.0045], 3, { rect: GEAR, W: torsoW, tint: [0.7, 0.7, 0.7], uv: () => [0.5, 0.2], capEnd: true, capStart: true });
    }
  }
  void sh;
}

function messenger(ctx: Ctx, mb: MeshBuilder): void {
  const hy = ctx.lm.hemY, sx = 1 as const, sh = ctx.rig.shoulderL[1];
  const x0 = outerX(ctx, hy - 0.1, hy + 0.2, sx), cx = x0 + 0.05, cz = ctx.C[2] + 0.03, W: Wfn = blend(BONE.hips, BONE.torso, (p) => sstep(hy - 0.1, hy + 0.2, p[1]));
  const rings = [[hy - 0.1, 0.045, 0.125], [hy + 0.04, 0.052, 0.135], [hy + 0.2, 0.046, 0.125]].map(([y, rx, rz]) => ({ y, rx, rz, cx, cz, e: 3.2 }));
  loftY(mb, rings, ctx.detail === 'hi' ? 8 : 6, { rect: GEAR, capTop: true, capBottom: true, lift: -0.003, W, uv: (i, j, R, C) => [j / (C - 1), 0.3 + 0.5 * (i / (R - 1))], shade: (i) => 0.84 + 0.16 * (i / 4) });
  // the cross-body strap: from the bag over the chest to the far shoulder and down the back
  const ridge = topY(ctx, -0.085, ctx.C[2] + 0.01, 0.012), a = hy + 0.2;
  // BODY8: down the back it follows the body in short steps and runs on round the side to the bag (it was four points: a straight bar that ended in the middle of the back)
  const hi = ctx.detail === 'hi', edgeX = Math.abs(outerX(ctx, a - 0.02, a + 0.04, sx, true)), nb = 5;
  const fp: V3[] = [[cx - 0.03, a - 0.012, cz - 0.1], ...[[edgeX * 0.72, a + 0.03], [lerp(edgeX * 0.72, -0.07, 0.36), lerp(a + 0.03, ridge - 0.05, 0.36)], [lerp(edgeX * 0.72, -0.07, 0.72), lerp(a + 0.03, ridge - 0.05, 0.72)], [-0.07, ridge - 0.05]].map(([x, y]) => surfPt(ctx, x, y, 'front', 0.02))];      // BODY8: from the bag (the front half began in the middle of the chest)
  const bp: V3[] = Array.from({ length: nb }, (_, i) => { const t = i / (nb - 1); return surfPt(ctx, lerp(-0.09, edgeX * 0.78, t), lerp(ridge - 0.04, a + 0.03, t) - 0.02 * Math.sin(Math.PI * t), 'back', hi ? 0.014 : 0.018); });
  bp.push([cx - 0.03, a - 0.012, cz + 0.1]);
  // BODY7: the strap goes over the shoulder on three points that lie on it (one point left the ends buried in the shoulder's slope)
  const over = [-0.045, 0.005, 0.05].map((dz): V3 => [-0.085, topY(ctx, -0.085, ctx.C[2] + dz, 0.012), ctx.C[2] + dz]);
  const pts = [...fp, ...over, ...bp], nrm: V3[] = [...fp.map((_p, i): V3 => (i < 1 ? [0.5, 0, -0.86] : [0, 0, -1])), [0, 0.7, -0.7], [0, 1, 0], [0, 0.7, 0.7], ...bp.map((_p, i): V3 => (i >= bp.length - 2 ? [0.5, 0, 0.86] : [0, 0, 1]))];
  const from = mb.pos.length / 3;
  ribbon(mb, pts, widthsAlong(pts, nrm), 0.014, { rect: GEAR, centre: [0, hy + 0.3, ctx.C[2]], W: blend(BONE.torso, BONE.hips, (p) => sstep(sh - 0.2, hy, p[1])), shade: 0.72, uvt: [0.5, 0.2] });
  followSkin(ctx, mb, { from: from + 2, to: mb.pos.length / 3 - 2, end: BONE.hips });      // BODY9: the ends stay with the bag
}

function shoppingBag(ctx: Ctx, mb: MeshBuilder): void {
  const w = ctx.rig.wristL, W = one(BONE.elbowL), wy = w[1], wx = w[0], wz = w[2];
  const hip = Math.abs(outerX(ctx, wy - 0.4, wy - 0.05, -1, true)), cxb = -Math.max(Math.abs(wx), hip + 0.062), rings = [[wy - 0.36, 0.045, 0.1], [wy - 0.22, 0.056, 0.115], [wy - 0.09, 0.052, 0.11]].map(([y, rx, rz]) => ({ y, rx, rz, cx: cxb, cz: wz - 0.012, e: 4 }));
  loftY(mb, rings, ctx.detail === 'hi' ? 8 : 6, { rect: GEAR, capBottom: true, capTop: true, liftBottom: 0, lift: -0.004, W, uv: (i, j, R, C) => [j / (C - 1), 0.35 + 0.5 * (i / (R - 1))], shade: (i) => 0.86 + 0.14 * (i / 4) });
  const arch: V3[] = [0, 1, 2, 3, 4].map((k) => { const a = (k / 4) * Math.PI; return [cxb, wy - 0.09 + 0.1 * Math.sin(a) + 0.0, wz - 0.012 - 0.06 * Math.cos(a)]; });
  tube(mb, arch, () => [0.0055, 0.0055], 3, { rect: GEAR, W, tint: [0.8, 0.8, 0.8], uv: () => [0.5, 0.25], capStart: true, capEnd: true });
}

function cane(ctx: Ctx, mb: MeshBuilder): void {
  const w = ctx.rig.wristR, hand: V3 = [w[0] - 0.003, w[1] - 0.012, w[2] - 0.02], W: Wfn = blend(BONE.elbowR, BONE.rig, (p) => sstep(hand[1] - 0.05, 0.25, 1 - p[1] + 0.0) * 0 + sstep(hand[1] - 0.08, 0.4, hand[1] - p[1]));
  const wood: V3 = [0.2, 0.1, 0.04];
  tube(mb, [hand, [hand[0], 0.38, hand[2] - 0.05], [hand[0], 0.0, hand[2] - 0.1]].map((p) => clearAny(ctx, p as V3, 0.014)), (_i, t) => [0.0105 - 0.002 * t, 0.0105 - 0.002 * t], 5, { rect: NEUTRAL, W, tint: wood, uv: () => [0.5, 0.5], capEnd: true });
  // the crook: a short curved handle above the hand
  const hook: V3[] = [0, 1, 2, 3, 4].map((k) => { const a = (k / 4) * Math.PI * 0.9; return clearAny(ctx, [hand[0], hand[1] + 0.045 * Math.sin(a), hand[2] + 0.045 - 0.045 * Math.cos(a)], 0.014); });
  tube(mb, hook, (_i, t) => [0.0125 - 0.003 * t, 0.0125 - 0.003 * t], 5, { rect: NEUTRAL, W: one(BONE.elbowR), tint: wood, uv: () => [0.5, 0.5], capEnd: true });
}

function scarf(ctx: Ctx, mb: MeshBuilder): void {
  // PEOPLE8: this is the "orange bib" of the grey hoodie (not a collar): three rows made a flat cone on the chest and the tail was a 4 cm wide, 22 cm long strip. Now a soft round wrap (a 7 cm roll, rounded
  // in section) with a short narrow tail on one side.
  const y0 = ctx.lm.chinY - 0.064, y1 = ctx.lm.chinY - 0.012, hi = ctx.detail === 'hi', cols = hi ? 14 : 9, P: V3[][] = [];
  const prof: Array<[number, number]> = hi ? [[0, 0.012], [0.22, 0.024], [0.5, 0.03], [0.78, 0.024], [1, 0.012]] : [[0, 0.012], [0.5, 0.03], [1, 0.012]];
  const top: V3[] = []; for (let j = 0; j < cols; j++) { const be = (j / cols) * Math.PI * 2; top.push(ringPoint(ctx, y1 + 0.012 * (1 - front(be)), be, 0.012)); }
  for (const [t, off] of prof) {
    const row: V3[] = [];
    for (let j = 0; j < cols; j++) {
      const be = (j / cols) * Math.PI * 2, q = ringPoint(ctx, lerp(y0, y1, t) + 0.012 * (1 - front(be)) /* BODY8: higher at the back, over the collar */, be, off + 0.004 * Math.sin(be * 2 + t * 3) + 0.008 * (1 - front(be)) * t);
      // a wrap hangs from the neck: the shoulder slope below must not drag it out into a bib, so it never stands more than 3.5 cm further from the neck axis than the ring at its top
      const tx = top[j][0] - ctx.C[0], tz = top[j][2] - ctx.C[2], qx = q[0] - ctx.C[0], qz = q[2] - ctx.C[2], rt = Math.hypot(tx, tz) + 0.028 + 0.012 * (1 - t), rq = Math.hypot(qx, qz), k = rq > rt ? rt / rq : 1;
      row.push(lieOn(ctx, q, rq > rt ? rt : 9, 0.004 + off * 0.6)); void k;
    }
    P.push(row);
  }
  // its own colour from the person (the gear swatch carries the bag's colour, which made a blue block on a hoodie)
  const tint = hexLin(['#8a2a3a', '#2f3a58', '#c8a04a', '#4a5a3a', '#d8d4cc', '#6a4a6a', '#8a5a2a'][Math.floor(rnd(ctx.spec.id, 17) * 7)]);
  mb.grid(P, { rect: NEUTRAL, tint, wrap: true, center: [0, lerp(y0, y1, 0.5), ctx.C[2]], W: torsoW, uv: () => [0.5, 0.5], shade: (i, j) => 0.8 + 0.2 * (i / 2) + 0.05 * Math.sin(j * 1.7) });
  // a short tail hanging down the chest beside the middle
  const tx = 0.045, pts = [0, 1, 2].map((k) => surfPt(ctx, tx + 0.004 * k, y0 + 0.012 - 0.06 * k, 'front', 0.03 - 0.004 * k)), nrm = pts.map((): V3 => [0, 0, -1]);
  ribbon(mb, pts, widthsAlong(pts, nrm), 0.014, { rect: NEUTRAL, tint, centre: [0, y0 - 0.1, ctx.C[2] + 0.2], W: torsoW, shade: 0.9, uvt: [0.5, 0.5] });
  // BODY9: over the collar's ring, and moving as the neck and shoulders under it (it followed the chest alone: the neck and the cloth came through when the head turned)
  clearUnder(ctx, mb, 0.008, Infinity, 0, 6, 0.012);
  followSkin(ctx, mb);
}

/** collar shapes by garment style: stand height, how far it flares out, the half angle of the front opening (rad), the points / lapels hanging down the chest (length, 0 = none), fur */
const COLLARS: Record<string, { h: number; flare: number; gap: number; pt: number; fur?: boolean }> = {
  shirt: { h: 0.02, flare: 0.012, gap: 0.3, pt: 0.05 }, shirtdress: { h: 0.02, flare: 0.012, gap: 0.3, pt: 0.05 }, workshirt: { h: 0.02, flare: 0.012, gap: 0.3, pt: 0.05 }, polo: { h: 0.016, flare: 0.008, gap: 0.2, pt: 0.032 },
  denim: { h: 0.022, flare: 0.012, gap: 0.3, pt: 0.05 }, blazer: { h: 0.026, flare: 0.022, gap: 0.5, pt: 0.14 }, overcoat: { h: 0.034, flare: 0.026, gap: 0.55, pt: 0.17 }, trench: { h: 0.04, flare: 0.03, gap: 0.55, pt: 0.17 },
  bomber: { h: 0.03, flare: 0.002, gap: 0.12, pt: 0 }, track: { h: 0.034, flare: 0.002, gap: 0.14, pt: 0 }, boiler: { h: 0.024, flare: 0.012, gap: 0.3, pt: 0.04 }, sweater: { h: 0.014, flare: 0.002, gap: 0, pt: 0 },
  parka: { h: 0.05, flare: 0.012, gap: 0.12, pt: 0, fur: true },
};
/** the stand of a shirt, polo, jacket or coat collar (a band round the neck open at the front) with its points or lapels; takes the colour of the garment (or of the shirt under an open one) */
function collar(ctx: Ctx, mb: MeshBuilder): void {
  const t = ctx.spec.top, c = COLLARS[t.style ?? ''] ?? COLLARS.shirt;
  if (!c) return;
  // PEOPLE7: the collar samples the garment's own fabric swatch (painted from the top, so it always matches the cloth) instead of the neutral texel, which came out skin-coloured on some people; only a fur hood trim is tinted
  const tint: V3 = c.fur ? hexLin('#e8e4dc') : [1, 1, 1], rectC = c.fur ? NEUTRAL : SWATCH.torso;
  // BODY7: the stand of the collar is the neckline ring (pedMesh.neckCollar): this piece used to draw a second, flat one that lay out over the shoulders and tore at the nape. Left here: points, lapels, fur
  const y0 = c.fur ? ctx.lm.chinY - 0.066 : necklineY({ shY: ctx.rig.shoulderL[1], hs: (ctx.lm.crownY - ctx.lm.chinY) / 0.2285, kind: t.kind, style: t.style, neck: t.neck, open: !!t.open && !!t.under }, 0.02, -0.12), cols = ctx.detail === 'hi' ? 14 : 9, A = Math.PI - c.gap;
  const P: V3[][] = [];
  const rows: Array<[number, number]> = c.fur ? [[0, 0.012], [0.45, 0.034], [1, 0.03]] : [];
  const lim = c.fur ? ringDist(ctx, y0 + c.h, Math.PI) + 0.04 : 0;
  for (const [u, off] of rows) {
    const row: V3[] = [];
    for (let j = 0; j < cols; j++) { const be = c.gap + (j / (cols - 1)) * (2 * A); row.push(lieOn(ctx, ringPoint(ctx, y0 + u * c.h, be, off + 0.004 * Math.sin(be * 5)), lim, 0.02)); }
    P.push(row);
  }
  if (P.length) mb.grid(P, { rect: rectC, tint, center: [0, y0, ctx.C[2]], W: torsoW, uv: () => [0.5, 0.5], shade: (i, j) => (c.fur ? 0.9 + 0.1 * Math.sin(j * 2.1) : 0.92 + 0.08 * i) });
  if (c.pt > 0) {
    // points / lapels: a ribbon from the corner of the opening down and out over the chest
    for (const sd of [-1, 1] as const) {
      const n = c.pt > 0.1 ? 4 : 2, pts: V3[] = [];
      for (let k = 0; k <= n; k++) { const f = k / n; pts.push(surfPt(ctx, sd * (0.016 + 0.03 * f * (c.pt > 0.1 ? 1.3 : 1)), y0 + 0.012 - c.pt * f, 'front', 0.012 + 0.004 * f)); }
      const nrm = pts.map((): V3 => [0, 0.3, -1]);
      ribbon(mb, pts, widthsAlong(pts, nrm), c.pt > 0.1 ? 0.017 : 0.012, { rect: rectC, centre: [0, y0 - 0.1, ctx.C[2] + 0.2], W: torsoW, tint, shade: 0.96, uvt: [0.5, 0.5] });
    }
  }
  followSkin(ctx, mb);      // BODY9: points, lapels and fur move with the cloth they lie on
}

function chain(ctx: Ctx, mb: MeshBuilder): void {
  // NAPE: from collar to collar over the chest, its ends under the collar ring: it ran on level round the back and came through the cloth of the shoulders in gold dashes
  const path: V3[] = [], n = ctx.detail === 'hi' ? 10 : 7, y0 = ctx.lm.chinY - 0.05, neck = ringDist(ctx, ctx.lm.chinY - 0.01, Math.PI / 2) + 0.012;
  for (let k = 0; k <= n; k++) { const b = (2 * k / n - 1) * 1.5; path.push(lieOn(ctx, ringPoint(ctx, y0 + 0.022 * (1 - front(b)) - 0.12 * Math.pow(front(b), 1.5), b, 0.009), neck - 0.006 + 0.1 * front(b), 0.006)); }
  tube(mb, path, () => [0.0035, 0.0035], 3, { rect: NEUTRAL, W: torsoW, tint: [0.95, 0.6, 0.12], uv: () => [0.5, 0.5] });
}

const BUILD: Record<AccessoryId, (ctx: Ctx, mb: MeshBuilder) => void> = {
  glasses: (c, m) => glasses(c, m, false), sunglasses: (c, m) => glasses(c, m, true), headphones, earbuds, backpack, scarf, chain, cane, collar,
  tote: (c, m) => sideBag(c, m, { sx: -1, yTop: c.lm.hemY + 0.12, h: 0.36, hw: 0.15, d: 0.06, strap: false, handles: true }),
  handbag: (c, m) => sideBag(c, m, { sx: 1, yTop: c.lm.hemY + 0.06, h: 0.2, hw: 0.1, d: 0.07, strap: true, handles: false, z: c.C[2] + 0.02 }),
  messenger, shoppingBag,
};
const BONE_OF: Record<AccessoryId, 'accessory' | 'bag'> = { glasses: 'accessory', sunglasses: 'accessory', headphones: 'accessory', earbuds: 'accessory', backpack: 'bag', tote: 'bag', messenger: 'bag', shoppingBag: 'bag', handbag: 'bag', cane: 'accessory', scarf: 'accessory', chain: 'accessory', collar: 'accessory' };
export function buildAccessory(id: AccessoryId, ctx: Ctx): Piece {
  const mb = new MeshBuilder(torsoW);
  BUILD[id](ctx, mb);
  const lifted = relax(ctx, mb);
  return done('acc:' + id, BONE_OF[id], mb, lifted);
}
void clearAny;
