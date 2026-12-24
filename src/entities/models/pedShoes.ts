/**
 * Shoes as proper low-poly forms: sneakers (low and high), work boots, dress shoes, flats and sandals. One lofted foot per shoe (toe to heel,
 * a half superellipse section with a flat sole and a slightly wider sole edge), plus a shaft of rings round the leg for high tops and boots.
 * The skin's own foot is cut away by pedMesh (noFoot); the shoe takes the shoe swatch: u round the section from the middle of the sole, v toe to heel.
 * Each shoe is rigid to its knee bone. About 110 to 150 triangles a shoe (sandals about 170).
 */
import { BONE, MeshBuilder, NEUTRAL, SWATCH, done, hexLin, legAt, lerp, loftY, one, tube, type Ctx, type Piece, type V3 } from './pedPiecesKit';

export const SHOE_IDS = ['sneakerLow', 'sneakerHigh', 'workBoot', 'dressShoe', 'flat', 'sandal', 'runner', 'tallBoot', 'loafer', 'heel', 'slide'] as const;
export type ShoeId = typeof SHOE_IDS[number];

interface Style { len: number; T: number[]; W: number[]; H: number[]; /** sole height and how far the sole edge sticks out */ sh: number; s: number; /** the arch lifted off the ground (dress shoes) and the toe spring */ arch: number; toeUp: number; /** the heel stands this high */ heel?: number; shaft?: { top: number; pad: number; cuff?: number; /** stays outside cut trouser legs (jeans tucked into the boot) */ tuck?: boolean } }
const T5 = [0, 0.14, 0.42, 0.75, 1];
/** shoe length over stature as lofted from the heel line; the measured shoe is about 0.010 longer (heel curve and toe cap): 0.163 to 0.166 of stature (a real shod foot is 0.16 to 0.165); FIT-LEGS, was 0.158 = 0.168 to 0.170 measured */
export const SHOE_LEN = 0.154;
const STYLES: Record<Exclude<ShoeId, 'sandal' | 'slide'>, Style> = {
  sneakerLow: { len: 0.25, T: T5, W: [0.019, 0.039, 0.046, 0.04, 0.034], H: [0.036, 0.068, 0.088, 0.124, 0.148], sh: 0.012, s: 0.006, arch: 0, toeUp: 0.012 },
  sneakerHigh: { len: 0.25, T: T5, W: [0.019, 0.039, 0.046, 0.04, 0.034], H: [0.036, 0.062, 0.078, 0.108, 0.132], sh: 0.012, s: 0.006, arch: 0, toeUp: 0.012, shaft: { top: 0.205, pad: 0.009 } },
  workBoot: { len: 0.25, T: T5, W: [0.022, 0.042, 0.05, 0.045, 0.038], H: [0.05, 0.078, 0.095, 0.122, 0.145], sh: 0.016, s: 0.009, arch: 0.006, toeUp: 0.01, shaft: { top: 0.225, pad: 0.012, cuff: 0.014 } },
  dressShoe: { len: 0.245, T: T5, W: [0.012, 0.035, 0.046, 0.041, 0.034], H: [0.028, 0.056, 0.086, 0.11, 0.138], sh: 0.01, s: 0.002, arch: 0.012, toeUp: 0.014 },
  flat: { len: 0.232, T: T5, W: [0.02, 0.041, 0.05, 0.044, 0.036], H: [0.024, 0.05, 0.082, 0.108, 0.144], sh: 0.006, s: 0.002, arch: 0.004, toeUp: 0.01 },
  // PEOPLE6: a runner (thick wedge sole, low and wide), a tall boot (a shaft to the calf), a loafer (a low dress shoe), a low heel (the heel stands 3 cm up, a pointed toe)
  runner: { len: 0.25, T: T5, W: [0.02, 0.04, 0.047, 0.041, 0.035], H: [0.04, 0.066, 0.08, 0.104, 0.126], sh: 0.022, s: 0.008, arch: 0, toeUp: 0.016 },
  tallBoot: { len: 0.25, T: T5, W: [0.014, 0.034, 0.043, 0.04, 0.035], H: [0.04, 0.062, 0.078, 0.1, 0.128], sh: 0.012, s: 0.004, arch: 0.006, toeUp: 0.012, shaft: { top: 0.34, pad: 0.008, cuff: 0.012, tuck: true } },
  loafer: { len: 0.243, T: T5, W: [0.012, 0.034, 0.044, 0.04, 0.034], H: [0.026, 0.05, 0.08, 0.1, 0.126], sh: 0.01, s: 0.002, arch: 0.008, toeUp: 0.012 },
  heel: { len: 0.235, T: T5, W: [0.008, 0.028, 0.038, 0.036, 0.03], H: [0.024, 0.048, 0.078, 0.1, 0.124], sh: 0.008, s: 0.001, arch: 0.004, toeUp: 0.006, heel: 0.03 },
};

for (const k of Object.keys(STYLES) as Array<keyof typeof STYLES>) (STYLES[k] as Style & { fine?: boolean }).fine = true;
/** which shoe a person wears, from the swatch spec and the outfit */
export function shoeIdFor(spec: Ctx['spec']): ShoeId {
  if (spec.shoes.kind) return spec.shoes.kind;
  const c = spec.shoes.color.toLowerCase(), dark = /^#[0-3][0-9a-f][0-3][0-9a-f][0-3][0-9a-f]$/.test(c), brown = /^#[5-9][0-9a-f][2-6][0-9a-f][0-3][0-9a-f]$/.test(c);
  const formal = ['jacket', 'uniform', 'cardigan', 'blouse', 'dress'].includes(spec.top.kind);
  const hash = (() => { let h = 2166136261; for (let i = 0; i < spec.id.length; i++) { h ^= spec.id.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0) / 4294967296; })();
  if (spec.shoes.high) return brown || spec.top.kind === 'vest' || spec.top.kind === 'puffer' && brown ? 'workBoot' : 'sneakerHigh';
  if (spec.bottom.kind === 'shorts' && hash < 0.35 && spec.sex !== 'm') return 'sandal';
  if (spec.top.kind === 'dress' && hash < 0.4) return 'sandal';
  if (spec.sex === 'f' && formal && !/^#f/i.test(c)) return 'flat';
  if (dark && formal && spec.sex !== 'f') return 'dressShoe';
  if (spec.role === 'cop' || (dark && spec.top.kind === 'uniform')) return 'dressShoe';
  if (brown && !spec.shoes.high) return 'workBoot';
  return 'sneakerLow';
}

/** the cross-section of a shoe as a ring (flat sole, a sole edge that sticks out, a wall, a rounded shoulder, the top): points (x, y, u) */
function section(w: number, h: number, sh: number, s: number): Array<[number, number, number]> {
  const half: Array<[number, number, number]> = [[w + s, 0, 0.05], [w + s, sh, 0.1], [w * 0.97, sh + (h - sh) * 0.45, 0.2], [w * 0.62, h * 0.95, 0.33]];
  return [[0, 0, 0], ...half, [0, h, 0.5], ...half.slice().reverse().map(([x, y, u]) => [-x, y, 1 - u] as [number, number, number])];
}
function foot(ctx: Ctx, mb: MeshBuilder, side: 'L' | 'R', st: Style, o: { rect: typeof SWATCH.shoe; tint?: V3 }): void {
  // CLOTHES: a shoe is 0.158 of the person's stature long (the foot is 0.154: ANSUR II, docs/reference/gta5-characters.md), whatever the build, for a child as for a man;
  // before, the length was a fixed 0.25 m in front of the ankle with the scale floored at 0.85, so a 1.78 m man had a 31 to 35 cm shoe and a child a clown's
  const a = ctx.ankle[side], sc = Math.min(1.15, Math.max(0.8, ctx.lm.crownY / 1.78)), scH = Math.max(0.92, sc), W = one(side === 'L' ? BONE.kneeL : BONE.kneeR);
  const zHeel = a.cz + a.rz + 0.012, zToe = zHeel - SHOE_LEN * ctx.lm.crownY * (st.len / 0.25), P: V3[][] = [], U: number[][] = [];
  const stations = ctx.detail === 'hi' ? ((st as Style & { fine?: boolean }).fine ? [0, 0.14, 0.3, 0.42, 0.58, 0.75, 1] : st.T) : [0, 0.3, 0.45, 0.62, 0.82, 1];
  const prof = (arr: number[], t: number): number => { for (let i = 1; i < st.T.length; i++) if (t <= st.T[i]) return lerp(arr[i - 1], arr[i], (t - st.T[i - 1]) / (st.T[i] - st.T[i - 1] || 1)); return arr[arr.length - 1]; };
  for (const t of stations) {
    let z = zToe + t * (zHeel - zToe), zHemF = ctx.skin.tube ? ctx.skin.tube.cz - ctx.skin.tube.rz : -9, w = Math.max(prof(st.W, t) * sc, t >= 0.99 ? Math.min(a.rx + 0.006, prof(st.W, t) * sc * 1.25) : 0), h = prof(st.H, t) * scH;
    if (z >= zHemF - 0.035) h = Math.max(h, 0.09);      // under a trouser hem the instep (the tongue) reaches 9 cm from the ankle forward of the hem's front edge, however the body's width moves it (hem + 4 mm is the rule, pedround5)
    // BODY8: behind a trouser leg the heel ends just under the hem (it stood 5 cm up outside the cloth as a pointed fin)
    if (ctx.skin.tube && !st.shaft?.tuck && z > ctx.skin.tube.cz) h = Math.min(h, ctx.skin.tube.yHem + 0.014);
    const lift = st.toeUp * sc * Math.pow(1 - Math.min(1, t / 0.25), 2) + st.arch * sc * Math.sin(Math.PI * Math.min(1, Math.max(0, (t - 0.2) / 0.55))) + (st.heel ?? 0) * sc * Math.min(1, Math.max(0, (t - 0.3) / 0.6)) ** 2;
    const sec = section(w, h, st.sh * sc, st.s * sc);
    P.push(sec.map(([x, y]) => [a.cx + x, lift + y, z] as V3)); U.push(sec.map((p) => p[2]));
  }
  const first = P[0], last = P[P.length - 1], cy = (r: V3[]): number => r.reduce((acc, p) => acc + p[1], 0) / r.length;
  P.unshift(first.map(() => [a.cx, cy(first) * 0.9, first[0][2] - 0.007] as V3)); U.unshift(U[0]);
  // BODY8: the heel is a rounded wall (its last ring closes to an upright line, not to a point: the pyramid of sole-coloured wedges at every heel)
  const lu = U[U.length - 1];
  if (ctx.detail === 'hi' && o.rect === SWATCH.shoe) { P.push(last.map(([x, y]) => [a.cx + (x - a.cx) * 0.68, y, last[0][2] + 0.007] as V3)); U.push(lu); }
  P.push(last.map(([, y]) => [a.cx, y, last[0][2] + (ctx.detail === 'hi' ? 0.011 : 0.009)] as V3)); U.push(lu);
  const n = P.length;
  mb.grid(P, { rect: o.rect, wrap: true, tint: o.tint, center: [a.cx, 0.04, (zToe + zHeel) / 2], W, uv: (i, j, R, C) => [U[i][j % U[i].length], 1 - Math.min(1, Math.max(0, (i - 1) / (n - 3)))], shade: (_i, j) => (j <= 1 || j >= 9 ? 0.8 : 1) });
}

function shaft(ctx: Ctx, mb: MeshBuilder, side: 'L' | 'R', st: Style): void {
  if (!st.shaft) return;
  if (ctx.skin.tube && !st.shaft.tuck) return;      // under cut trousers a high top's shaft is hidden anyway (and would poke through the cuff)
  const y0 = ctx.skin.tube ? 0.112 : 0.1, y1 = st.shaft.top, rings = [0, 0.55, 1].map((t, i, arr) => {
    const y = lerp(y0, y1, t), l = legAt(ctx, side, Math.max(y, ctx.lm.ankleY + 0.03)), pad = st.shaft!.pad + (i === arr.length - 1 ? st.shaft!.cuff ?? 0.004 : 0);
    return { y, rx: l.rx + pad, rz: l.rz + pad, cx: l.cx, cz: l.cz, e: 2.2 };
  });
  loftY(mb, rings, ctx.detail === 'hi' ? 8 : 6, { rect: SWATCH.shoe, W: one(side === 'L' ? BONE.kneeL : BONE.kneeR), uv: (i, j, R, C) => [0.5 + 0.3 * Math.sin((j / (C - 1)) * Math.PI * 2) * 0, 0.9 - 0.05 * i], shade: (i) => (i === rings.length - 1 && st.shaft!.cuff ? 0.75 : 0.95) });
}

function sandal(ctx: Ctx, mb: MeshBuilder, side: 'L' | 'R'): void {
  const st: Style = { len: 0.2, T: T5, W: [0.016, 0.036, 0.042, 0.04, 0.034], H: [0.014, 0.03, 0.042, 0.066, 0.1], sh: 0.001, s: 0, arch: 0, toeUp: 0.004 };
  const hand = { x: 256, y: 256, w: 128, h: 64 };
  foot(ctx, mb, side, st, { rect: hand });
  // sole slab
  const a = ctx.ankle[side], W = one(side === 'L' ? BONE.kneeL : BONE.kneeR), sc = 1, zHeel = a.cz + a.rz + 0.02, zToe = a.cz - 0.205 * sc, widths = [0.018, 0.04, 0.046, 0.042, 0.036];
  const rings = [0, 0.2, 0.5, 0.8, 1].map((t, i) => ({ y: 0.0045 + (i === 0 ? 0.002 : 0), rx: widths[i] + 0.004, rz: (zHeel - zToe) / 10, cx: a.cx, cz: zToe + t * (zHeel - zToe), e: 2 }));
  void rings;
  const P: V3[][] = [0, 2, 4].map((i) => { const t = i / 4, z = zToe + t * (zHeel - zToe), w = widths[i] + 0.004; return [0, 1, 2, 3, 4, 5].map((j) => { const k = (j / 6) * Math.PI * 2; return [a.cx + w * Math.sin(k), (j === 0 || j === 1 || j === 5) ? 0.0 : 0.011, z] as V3; }); });
  mb.grid(P, { rect: SWATCH.shoe, wrap: true, center: [a.cx, 0.006, (zToe + zHeel) / 2], W, uv: (i, j, R, C) => [(j / (C - 1)) * 0.12, 1 - i / 2], shade: () => 0.8 });
  // two straps over the instep
  const strap = (t: number, k: number): void => {
    const z = zToe + t * (zHeel - zToe), w = widths[Math.round(t * 4)], h = 0.012 + k;
    tube(mb, [[a.cx - w - 0.002, 0.008, z], [a.cx - w * 0.7, h + 0.012, z], [a.cx, h + 0.02, z], [a.cx + w * 0.7, h + 0.012, z], [a.cx + w + 0.002, 0.008, z]], () => [0.0055, 0.0032], 3, { rect: SWATCH.shoe, W, uv: () => [0.5, 0.5], capStart: true, capEnd: true });
  };
  strap(0.3, 0.0); strap(0.6, 0.012);
}

/** a slide: a thick flat sole and one wide band over the instep; a sock (spec.shoes.sock) covers the foot, else the bare foot shows */
function slide(ctx: Ctx, mb: MeshBuilder, side: 'L' | 'R'): void {
  const st: Style = { len: 0.2, T: T5, W: [0.016, 0.036, 0.042, 0.04, 0.034], H: [0.016, 0.034, 0.046, 0.07, 0.1], sh: 0.001, s: 0, arch: 0, toeUp: 0.004 };
  const sock = ctx.spec.shoes.sock;
  if (sock) foot(ctx, mb, side, st, { rect: NEUTRAL, tint: hexLin(sock) }); else foot(ctx, mb, side, st, { rect: { x: 256, y: 256, w: 128, h: 64 } });
  const a = ctx.ankle[side], W = one(side === 'L' ? BONE.kneeL : BONE.kneeR), sc = 1, zHeel = a.cz + a.rz + 0.02, zToe = a.cz - 0.205 * sc;
  const widths = [0.018, 0.04, 0.046, 0.042, 0.036], P: V3[][] = [0, 2, 4].map((i) => { const t = i / 4, z = zToe + t * (zHeel - zToe), w = widths[i] + 0.006; return [0, 1, 2, 3, 4, 5].map((j) => { const k = (j / 6) * Math.PI * 2; return [a.cx + w * Math.sin(k), (j === 0 || j === 1 || j === 5) ? 0.0 : 0.016, z] as V3; }); });
  mb.grid(P, { rect: SWATCH.shoe, wrap: true, center: [a.cx, 0.008, (zToe + zHeel) / 2], W, uv: (i, j, R, C) => [(j / (C - 1)) * 0.12, 1 - i / 2], shade: () => 0.85 });
  const z = zToe + 0.36 * (zHeel - zToe), w = widths[2], h = 0.045;
  const band: V3[] = [[a.cx - w - 0.004, 0.012, z], [a.cx - w * 0.7, h * 0.8, z], [a.cx, h, z], [a.cx + w * 0.7, h * 0.8, z], [a.cx + w + 0.004, 0.012, z]];
  tube(mb, band, () => [0.014, 0.004], 3, { rect: SWATCH.shoe, W, uv: () => [0.5, 0.5], capStart: true, capEnd: true });
}
export function buildShoes(id: ShoeId, ctx: Ctx): Piece[] {
  const out: Piece[] = [];
  for (const side of ['L', 'R'] as const) {
    const mb = new MeshBuilder(one(side === 'L' ? BONE.kneeL : BONE.kneeR));
    if (id === 'sandal') sandal(ctx, mb, side);
    else if (id === 'slide') slide(ctx, mb, side);
    else { const st = STYLES[id]; foot(ctx, mb, side, st, { rect: SWATCH.shoe }); shaft(ctx, mb, side, st); }
    out.push(done(`shoe:${id}:${side}`, 'shoe', mb));
  }
  return out;
}
