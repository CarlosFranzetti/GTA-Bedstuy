// CLOTHESOPT: a study, not shipped code. Ways to give the realistic (Rocketbox) people other clothes on the baked close level:
//   headOn   one person's head on another's clothed body        split    top of one, trousers (and shoes) of another
//   garment  a shell made from the body's own triangles (jacket, hoodie, coat, long shirt), coloured from the photograph's own folds
// Everything comes out as ONE indexed mesh and ONE picture (one draw). Positions are in the BASE body's space, so its skeleton drives it.
import * as THREE from 'three';

export interface Geo { pos: number[]; nor: number[]; uv: number[]; si: number[]; sw: number[]; index: number[] }
type V3 = [number, number, number];
export interface Person {
  name: string; height: number; skin: number[]; geo: Geo;
  /** joints in body space by our bone names */ J: Record<string, V3>;
  /** body, head, opacity picture, 1024 x 1792 */ pic: HTMLCanvasElement;
  /** garment regions, 512 x 896, region x 36 in the red byte */ mask: ImageData;
}
export interface Made { geo: Geo; pic: HTMLCanvasElement }
export const REGION = { keep: 0, skin: 1, hair: 2, top: 3, layer: 4, bottom: 5, shoes: 6, hat: 7 } as const;
const AW = 1024, AH = 1792;
const clamp = (x: number, a = 0, b = 1): number => Math.min(b, Math.max(a, x));
const ss = (a: number, b: number, x: number): number => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };

export const fromBuffer = (g: THREE.BufferGeometry): Geo => {
  const get = (n: string): number[] => { const a = g.getAttribute(n), out: number[] = []; for (let i = 0; i < a.count; i++) for (let c = 0; c < a.itemSize; c++) out.push(a.getComponent(i, c)); return out; };
  return { pos: get('position'), nor: get('normal'), uv: get('uv'), si: get('skinIndex'), sw: get('skinWeight'), index: Array.from(g.getIndex()!.array as ArrayLike<number>) };
};
export const toBuffer = (s: Geo): THREE.BufferGeometry => {
  const g = new THREE.BufferGeometry(), n = s.pos.length / 3;
  g.setAttribute('position', new THREE.BufferAttribute(Float32Array.from(s.pos), 3)); g.setAttribute('normal', new THREE.BufferAttribute(Float32Array.from(s.nor), 3));
  g.setAttribute('uv', new THREE.BufferAttribute(Float32Array.from(s.uv), 2)); g.setAttribute('skinIndex', new THREE.BufferAttribute(Uint16Array.from(s.si), 4));
  g.setAttribute('skinWeight', new THREE.BufferAttribute(Float32Array.from(s.sw), 4)); g.setAttribute('aPiece', new THREE.BufferAttribute(new Uint8Array(n * 4), 4, true));
  g.setIndex(n > 65535 ? s.index : new THREE.BufferAttribute(Uint16Array.from(s.index), 1)); g.computeBoundingSphere(); return g;
};

const empty = (): Geo => ({ pos: [], nor: [], uv: [], si: [], sw: [], index: [] });
type Vert = number[];      // 3 pos, 3 nor, 2 uv, 4 si, 4 sw
const vert = (g: Geo, i: number): Vert => [...g.pos.slice(i * 3, i * 3 + 3), ...g.nor.slice(i * 3, i * 3 + 3), ...g.uv.slice(i * 2, i * 2 + 2), ...g.si.slice(i * 4, i * 4 + 4), ...g.sw.slice(i * 4, i * 4 + 4)];
const push = (g: Geo, v: Vert): number => { g.pos.push(v[0], v[1], v[2]); g.nor.push(v[3], v[4], v[5]); g.uv.push(v[6], v[7]); g.si.push(v[8], v[9], v[10], v[11]); g.sw.push(v[12], v[13], v[14], v[15]); return g.pos.length / 3 - 1; };
/** appends the triangles of `src` that `keep` says yes to, with `move` applied to each vertex once */
function take(out: Geo, src: Geo, keep: (t: [number, number, number]) => boolean, move: (v: Vert, i: number) => Vert = (v) => v): Map<number, number> {
  const map = new Map<number, number>();
  for (let t = 0; t < src.index.length; t += 3) {
    const tri = [src.index[t], src.index[t + 1], src.index[t + 2]] as [number, number, number];
    if (!keep(tri)) continue;
    for (const i of tri) { let j = map.get(i); if (j === undefined) { j = push(out, move(vert(src, i), i)); map.set(i, j); } out.index.push(j); }
  }
  return map;
}
export const partOf = (g: Geo, i: number): 'body' | 'head' | 'opacity' => (g.uv[i * 2 + 1] * AH < 1024 ? 'body' : g.uv[i * 2] * AW < 768 ? 'head' : 'opacity');
const key = (x: number, y: number, z: number): string => `${x.toFixed(3)},${y.toFixed(3)},${z.toFixed(3)}`;
/** vertices of the ring where the head meets the body */
export function neckRing(g: Geo): number[] {
  const use = new Map<string, { i: number; h: boolean; b: boolean }>();
  for (let t = 0; t < g.index.length; t += 3) {
    const part = partOf(g, g.index[t]);
    for (let c = 0; c < 3; c++) { const i = g.index[t + c], k = key(g.pos[i * 3], g.pos[i * 3 + 1], g.pos[i * 3 + 2]); let e = use.get(k); if (!e) use.set(k, (e = { i, h: false, b: false })); if (part === 'head') e.h = true; if (part === 'body') e.b = true; }
  }
  return [...use.values()].filter((e) => e.h && e.b).map((e) => e.i);
}
/** a closed ring as a function of the angle round its own middle */
function ringFn(pts: V3[]): { c: V3; at: (a: number) => V3; angle: (x: number, z: number) => number } {
  const c = [0, 1, 2].map((k) => (Math.min(...pts.map((p) => p[k])) + Math.max(...pts.map((p) => p[k]))) / 2) as V3;
  const angle = (x: number, z: number): number => Math.atan2(x - c[0], z - c[2]);
  const s = pts.map((p) => ({ a: angle(p[0], p[2]), p })).sort((a, b) => a.a - b.a);
  const at = (a: number): V3 => {
    let i = s.findIndex((e) => e.a >= a); if (i < 0) i = 0;
    const q = s[i], p = s[(i + s.length - 1) % s.length], span = ((q.a - p.a) + Math.PI * 4) % (Math.PI * 2) || 1, t = clamp((((a - p.a) + Math.PI * 4) % (Math.PI * 2)) / span);
    return [p.p[0] + (q.p[0] - p.p[0]) * t, p.p[1] + (q.p[1] - p.p[1]) * t, p.p[2] + (q.p[2] - p.p[2]) * t];
  };
  return { c, at, angle };
}
const pointsOf = (g: Geo, ids: number[], scale = 1): V3[] => ids.map((i) => [g.pos[i * 3] * scale, g.pos[i * 3 + 1] * scale, g.pos[i * 3 + 2] * scale]);

// ---------------------------------------------------------------- pictures
const canvas = (w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d', { willReadFrequently: true })!]; };
const lin = (v: number): number => (v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4));
const srgb = (v: number): number => (v <= 0.0031308 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - 0.055);
export const regionAt = (m: ImageData, x: number, y: number): number => Math.round(m.data[((y >> 1) * m.width + (x >> 1)) * 4] / 36);
/** mean linear colour of the skin on a person's body picture (mostly the hands): what the eye compares; their index entry where there is too little */
export function handSkin(p: Person): number[] {
  const d = p.pic.getContext('2d', { willReadFrequently: true })!.getImageData(0, 0, 1024, 1024).data, sum = [0, 0, 0]; let n = 0;
  for (let y = 0; y < 1024; y += 2) for (let x = 0; x < 1024; x += 2) if (regionAt(p.mask, x, y) === REGION.skin) { const o = (y * 1024 + x) * 4; for (let i = 0; i < 3; i++) sum[i] += lin(d[o + i] / 255); n++; }
  return n < 200 ? p.skin : sum.map((v) => v / n);
}
/** multiplies the skin pixels of a body square so they match another person's skin (linear ratio of the two means) */
function retone(c: CanvasRenderingContext2D, x0: number, mask: ImageData, from: number[], to: number[]): void {
  const img = c.getImageData(x0, 0, 1024, 1024), d = img.data, k = [0, 1, 2].map((i) => to[i] / Math.max(1e-4, from[i]));
  for (let y = 0; y < 1024; y++) for (let x = 0; x < 1024; x++) {
    if (regionAt(mask, x, y) !== REGION.skin) continue;
    const o = (y * 1024 + x) * 4; for (let i = 0; i < 3; i++) d[o + i] = clamp(srgb(lin(d[o + i] / 255) * k[i])) * 255;
  }
  c.putImageData(img, x0, 0);
}
/** mean linear colour of one garment region on a person's body picture */
export function meanOf(p: Person, region: number): number[] | null {
  const d = p.pic.getContext('2d', { willReadFrequently: true })!.getImageData(0, 0, 1024, 1024).data, sum = [0, 0, 0]; let n = 0;
  for (let y = 0; y < 1024; y += 2) for (let x = 0; x < 1024; x += 2) if (regionAt(p.mask, x, y) === region) { const o = (y * 1024 + x) * 4; for (let i = 0; i < 3; i++) sum[i] += lin(d[o + i] / 255); n++; }
  return n < 200 ? null : sum.map((v) => v / n);
}
/** recolours some regions of a body square to one linear colour, keeping each pixel's light and shade: hides another garment's hem or cuff */
function repaint(c: CanvasRenderingContext2D, x0: number, mask: ImageData, regions: number[], to: number[] | null): void {
  if (!to) return;
  const img = c.getImageData(x0, 0, 1024, 1024), d = img.data, L = (o: number): number => 0.2126 * lin(d[o] / 255) + 0.7152 * lin(d[o + 1] / 255) + 0.0722 * lin(d[o + 2] / 255);
  const sum = new Array(8).fill(0), n = new Array(8).fill(0);
  for (let y = 0; y < 1024; y++) for (let x = 0; x < 1024; x++) { const r = regionAt(mask, x, y); sum[r] += L((y * 1024 + x) * 4); n[r]++; }
  for (let y = 0; y < 1024; y++) for (let x = 0; x < 1024; x++) { const r = regionAt(mask, x, y); if (!regions.includes(r)) continue; const o = (y * 1024 + x) * 4, k = clamp(Math.pow(L(o) / Math.max(0.005, sum[r] / n[r]), 0.5), 0.6, 1.4); for (let i = 0; i < 3; i++) d[o + i] = clamp(srgb(to[i] * k)) * 255; }
  c.putImageData(img, x0, 0);
}
/** the photograph's folds in another colour: each garment pixel keeps its light and shade, takes `colour`; other places (skin, belt) become cloth too */
function clothSquare(c: CanvasRenderingContext2D, x0: number, p: Person, colour: string, grain: number): void {
  c.drawImage(p.pic, 0, 0, 1024, 1024, x0, 0, 1024, 1024);
  const img = c.getImageData(x0, 0, 1024, 1024), d = img.data, to = [1, 3, 5].map((i) => lin(parseInt(colour.slice(i, i + 2), 16) / 255));
  const lum = (o: number): number => 0.2126 * lin(d[o] / 255) + 0.7152 * lin(d[o + 1] / 255) + 0.0722 * lin(d[o + 2] / 255);
  const sum = new Array(8).fill(0), n = new Array(8).fill(0);
  for (let y = 0; y < 1024; y += 2) for (let x = 0; x < 1024; x += 2) { const r = regionAt(p.mask, x, y), l = lum((y * 1024 + x) * 4); sum[r] += l; n[r]++; }
  const mean = sum.map((s, r) => Math.max(0.01, s / Math.max(1, n[r])));
  let seed = 7; const rnd = (): number => ((seed = (seed * 48271) % 2147483647) / 2147483647);
  for (let y = 0; y < 1024; y++) for (let x = 0; x < 1024; x++) {
    const o = (y * 1024 + x) * 4, r = regionAt(p.mask, x, y), cloth = r === REGION.top || r === REGION.layer || r === REGION.bottom;
    const shade = cloth ? Math.pow(lum(o) / mean[r], 0.75) : 1, k = clamp(shade, 0.35, 1.9) * (1 + (rnd() - 0.5) * grain);
    for (let i = 0; i < 3; i++) d[o + i] = clamp(srgb(to[i] * k)) * 255;
  }
  c.putImageData(img, x0, 0);
}

// ---------------------------------------------------------------- A: another body under this head
/** `head`'s head and hair on `body`'s clothes; the result lives in `body`'s space (its skeleton), so draw it scaled by head.height / body.height */
export function headOn(head: Person, body: Person, opts: { matchSkin?: boolean; fitSeam?: boolean } = {}): Made {
  const { matchSkin = true, fitSeam = true } = opts, out = empty(), h = head.geo, b = body.geo, k = body.height / head.height;
  take(out, b, (t) => partOf(b, t[0]) === 'body');
  const hr = neckRing(h), br = neckRing(b);
  const d: V3 = [0, body.J.head[1] - head.J.head[1] * k, body.J.head[2] - head.J.head[2] * k];
  const R = ringFn(pointsOf(h, hr, k).map((p) => [p[0] + d[0], p[1] + d[1], p[2] + d[2]] as V3)), T = ringFn(pointsOf(b, br));
  const weightsAt = br.map((i) => ({ x: b.pos[i * 3], y: b.pos[i * 3 + 1], z: b.pos[i * 3 + 2], i }));
  take(out, h, (t) => partOf(h, t[0]) !== 'body', (v, i) => {
    for (let c = 0; c < 3; c++) v[c] = v[c] * k + d[c];
    if (!fitSeam) return v;
    const a = R.angle(v[0], v[2]), from = R.at(a), w = 1 - ss(0.0, 0.075 * k, v[1] - from[1]);
    if (w <= 0 || partOf(h, i) === 'opacity') return v;
    const to = T.at(T.angle(v[0] - R.c[0] + T.c[0], v[2] - R.c[2] + T.c[2]));
    for (let c = 0; c < 3; c++) v[c] += (to[c] - from[c]) * w;
    if (w > 0.6) { let best = weightsAt[0], bd = 9; for (const q of weightsAt) { const e = (q.x - v[0]) ** 2 + (q.y - v[1]) ** 2 + (q.z - v[2]) ** 2; if (e < bd) { bd = e; best = q; } } for (let c = 0; c < 4; c++) { v[8 + c] = b.si[best.i * 4 + c]; v[12 + c] = b.sw[best.i * 4 + c]; } }
    return v;
  });
  const [pic, x] = canvas(AW, AH);
  x.drawImage(body.pic, 0, 0, 1024, 1024, 0, 0, 1024, 1024); x.drawImage(head.pic, 0, 1024, AW, 768, 0, 1024, AW, 768);
  if (matchSkin) retone(x, 0, body.mask, handSkin(body), handSkin(head));
  return { geo: out, pic };
}

// ---------------------------------------------------------------- B: top of one, trousers of another
const ARM = (g: Geo, i: number): number => { let a = 0; for (let c = 0; c < 4; c++) { const j = g.si[i * 4 + c]; if (j >= 4 && j <= 7) a += g.sw[i * 4 + c]; } return a; };
/** triangles cut by a flat level; `above` keeps the upper side. Returns the new vertices lying on the cut. */
function clipY(out: Geo, src: Geo, keepTri: (t: number[]) => boolean, yc: number, above: boolean, move: (v: Vert) => Vert, always: (t: number[]) => boolean): number[] {
  const cut: number[] = [], map = new Map<string, number>();
  const put = (v: Vert, id: string): number => { let j = map.get(id); if (j === undefined) { j = push(out, v); map.set(id, j); } return j; };
  for (let t = 0; t < src.index.length; t += 3) {
    const tri = [src.index[t], src.index[t + 1], src.index[t + 2]]; if (!keepTri(tri)) continue;
    const V = tri.map((i) => move(vert(src, i))), whole = always(tri), inside = V.map((v) => whole || (above ? v[1] >= yc : v[1] <= yc));
    if (inside.every(Boolean)) { out.index.push(...tri.map((i, c) => put(V[c], `v${i}`))); continue; }
    if (!inside.some(Boolean)) continue;
    const poly: number[] = [];
    for (let c = 0; c < 3; c++) {
      const d = (c + 1) % 3;
      if (inside[c]) poly.push(put(V[c], `v${tri[c]}`));
      if (inside[c] !== inside[d]) {
        const f = (yc - V[c][1]) / (V[d][1] - V[c][1]), m = V[c].map((x, k) => (k >= 8 && k < 12 ? (f < 0.5 ? x : V[d][k]) : x + (V[d][k] - x) * f));
        if (f >= 0.5) for (let k = 12; k < 16; k++) m[k] = V[d][k]; else for (let k = 12; k < 16; k++) m[k] = V[c][k];
        const id = `e${Math.min(tri[c], tri[d])}_${Math.max(tri[c], tri[d])}`, j = put(m, id); poly.push(j); cut.push(j);
      }
    }
    for (let c = 2; c < poly.length; c++) out.index.push(poly[0], poly[c - 1], poly[c]);
  }
  return cut;
}
/** moves a point of person `q` to where the same part of the body is on person `p` (heights of ankle, knee, hip; the leg's own side) */
function legMap(q: Person, p: Person): (v: Vert) => Vert {
  const ys = (s: Person): number[] => [0, s.J.ankleL[1], s.J.kneeL[1], s.J.legL[1], s.J.torso[1] + 0.2, s.height];
  const a = ys(q), b = ys(p);
  return (v) => {
    let i = 0; while (i < a.length - 2 && v[1] > a[i + 1]) i++;
    const f = (v[1] - a[i]) / (a[i + 1] - a[i] || 1), y = b[i] + (b[i + 1] - b[i]) * f, up = ss(q.J.legL[1] - 0.12, q.J.legL[1] + 0.02, v[1]);
    const side = v[0] < 0 ? 'L' : 'R', chain = v[1] > q.J['knee' + side][1] ? ['leg', 'knee'] : ['knee', 'ankle'];
    const axis = (s: Person, yy: number): V3 => { const A = s.J[chain[0] + side], B = s.J[chain[1] + side], t = clamp((A[1] - yy) / (A[1] - B[1] || 1), -0.2, 1.2); return [A[0] + (B[0] - A[0]) * t, yy, A[2] + (B[2] - A[2]) * t]; };
    const from = axis(q, v[1]), to = axis(p, y);
    v[0] += (to[0] - from[0]) * (1 - up) + (p.J.hips[0] - q.J.hips[0]) * up; v[2] += (to[2] - from[2]) * (1 - up) + (p.J.hips[2] - q.J.hips[2]) * up; v[1] = y;
    return v;
  };
}
/** the outline of a cut as a radius by angle, round the trunk or round one leg */
function outline(g: Geo, ids: number[], side: number): { c: [number, number]; r: (a: number) => number } | null {
  const pts = ids.filter((i) => !side || g.pos[i * 3] * side > 0).map((i) => [g.pos[i * 3], g.pos[i * 3 + 2]]);
  if (pts.length < 6) return null;
  const c: [number, number] = [0, 1].map((k) => (Math.min(...pts.map((p) => p[k])) + Math.max(...pts.map((p) => p[k]))) / 2) as [number, number];
  const N = 24, bins = new Array(N).fill(0);
  for (const p of pts) { const k = Math.floor(((Math.atan2(p[0] - c[0], p[1] - c[1]) / (Math.PI * 2)) + 1) % 1 * N); bins[k] = Math.max(bins[k], Math.hypot(p[0] - c[0], p[1] - c[1])); }
  for (let k = 0; k < N; k++) if (!bins[k]) { let a = 1; while (!bins[(k + N - a) % N] && a < N) a++; let b = 1; while (!bins[(k + b) % N] && b < N) b++; bins[k] = (bins[(k + N - a) % N] * b + bins[(k + b) % N] * a) / (a + b); }
  const r = (a: number): number => { const x = (((a / (Math.PI * 2)) + 1) % 1) * N - 0.5, i = Math.floor(x), f = x - i; return bins[(i + N) % N] * (1 - f) + bins[(i + 1 + N) % N] * f; };
  return { c, r };
}
/** pulls the lower piece's vertices near the cut onto the upper piece's outline (just inside it) */
function fitAt(g: Geo, lower: number[], lowerCut: number[], upper: Geo, upperCut: number[], yc: number, band: number, side: number, inset: number): void {
  const a = outline(g, lowerCut, side), b = outline(upper, upperCut, side); if (!a || !b) return;
  for (const i of lower) {
    const x = g.pos[i * 3], z = g.pos[i * 3 + 2]; if (side && x * side <= 0) continue;
    const w = 1 - ss(0, band, yc - g.pos[i * 3 + 1]); if (w <= 0) continue;
    const ang = Math.atan2(x - a.c[0], z - a.c[1]), rr = Math.hypot(x - a.c[0], z - a.c[1]), k = (b.r(ang) / Math.max(0.02, a.r(ang))) * inset, nr = rr * (1 + (clamp(k, 0.6, 1.6) - 1) * w);
    g.pos[i * 3] = a.c[0] + (b.c[0] - a.c[0]) * w + Math.sin(ang) * nr; g.pos[i * 3 + 2] = a.c[1] + (b.c[1] - a.c[1]) * w + Math.cos(ang) * nr;
  }
}
/** `top` above the belt (and its arms, head), `bottom` below it; `shoes` a third person's feet below the ankle. Space of `top`. */
export function split(top: Person, bottom: Person, waist: number, shoes?: Person): Made {
  const out = empty(), A = top.geo, yc = waist * top.height, ya = 0.075 * top.height;
  const upCut = clipY(out, A, () => true, yc, true, (v) => v, (t) => partOf(A, t[0]) !== 'body' || t.every((i) => ARM(A, i) > 0.5));
  const wide = shoes ? 3 : 2, u = (part: number) => (v: Vert): Vert => { v[6] = (v[6] + part) / wide; return v; };
  for (let i = 0; i < out.uv.length; i += 2) out.uv[i] /= wide;
  const B = bottom.geo, lower = empty(), mapB = legMap(bottom, top), noArm = (g: Geo) => (t: number[]): boolean => partOf(g, t[0]) === 'body' && t.every((i) => ARM(g, i) < 0.3);
  const loCut = clipY(lower, B, noArm(B), yc + 0.02, false, (v) => u(1)(mapB(v)), () => false);
  fitAt(lower, lower.pos.map((_, i) => i).slice(0, lower.pos.length / 3), loCut, out, upCut, yc, 0.14, 0, 0.965);
  let legs = lower;
  if (shoes) {
    const legsOnly = empty(), ankleCut = clipY(legsOnly, lower, () => true, ya, true, (v) => v, () => false);
    const C = shoes.geo, feet = empty(), mapC = legMap(shoes, top), feetCut = clipY(feet, C, noArm(C), ya + 0.015, false, (v) => u(2)(mapC(v)), () => false);
    const all = feet.pos.map((_, i) => i).slice(0, feet.pos.length / 3);
    for (const side of [-1, 1]) fitAt(feet, all, feetCut, legsOnly, ankleCut, ya, 0.06, side, 0.95);
    take(legsOnly, feet, () => true); legs = legsOnly;
  }
  take(out, legs, () => true);
  const [pic, x] = canvas(AW * wide, AH);
  x.drawImage(top.pic, 0, 0); x.drawImage(bottom.pic, 0, 0, 1024, 1024, 1024, 0, 1024, 1024); retone(x, 1024, bottom.mask, handSkin(bottom), handSkin(top));
  repaint(x, 1024, bottom.mask, [REGION.top, REGION.layer], meanOf(bottom, REGION.bottom));
  if (shoes) { x.drawImage(shoes.pic, 0, 0, 1024, 1024, 2048, 0, 1024, 1024); retone(x, 2048, shoes.mask, handSkin(shoes), handSkin(top)); repaint(x, 2048, shoes.mask, [REGION.bottom], meanOf(bottom, REGION.bottom)); }
  return { geo: out, pic };
}

// ---------------------------------------------------------------- C: a garment made from the body's own triangles
export interface Garment {
  colour: string; thick: number; /** hem height as a part of body height; under 0.45 the coat is hung below the hips */ hem: number;
  sleeve: 'long' | 'short'; /** half width of the front opening at the hem and at the neck, metres; 0 = shut */ open: [number, number];
  collar: number; hood?: boolean; grain?: number; zip?: string;
}
export function garment(p: Person, G: Garment): Made {
  const out = empty(), S = p.geo, H = p.height, J = p.J;
  const hemY = Math.max(G.hem, 0.5) * H, neckY = J.armL[1] + 0.055 * (H / 1.75), cx = 0;
  const wristY = J.elbowL[1] - 0.235 * (H / 1.75), sleeveY = G.sleeve === 'long' ? wristY : J.armL[1] - 0.2 * (H / 1.75);
  // smooth normals by place, so the shell does not split at picture seams
  const sum = new Map<string, V3>(), K = (i: number): string => key(S.pos[i * 3], S.pos[i * 3 + 1], S.pos[i * 3 + 2]);
  for (let i = 0; i < S.pos.length / 3; i++) { const k = K(i), n = sum.get(k) ?? [0, 0, 0]; n[0] += S.nor[i * 3]; n[1] += S.nor[i * 3 + 1]; n[2] += S.nor[i * 3 + 2]; sum.set(k, n); }
  const smooth = (i: number): V3 => { const n = sum.get(K(i))!, l = Math.hypot(n[0], n[1], n[2]) || 1; return [n[0] / l, n[1] / l, n[2] / l]; };
  const half = (y: number): number => G.open[0] + (G.open[1] - G.open[0]) * Math.pow(clamp((y - hemY) / (neckY - hemY)), 1.3);
  const covered = (i: number): boolean => {
    const y = S.pos[i * 3 + 1];
    if (partOf(S, i) !== 'body') return false;
    if (ARM(S, i) > 0.5) return y >= sleeveY;
    let trunk = 0; for (let c = 0; c < 4; c++) if (S.si[i * 4 + c] <= 2 || (S.si[i * 4 + c] >= 4 && S.si[i * 4 + c] <= 7)) trunk += S.sw[i * 4 + c];
    let leg = 0; for (let c = 0; c < 4; c++) if (S.si[i * 4 + c] >= 8) leg += S.sw[i * 4 + c];
    return y >= hemY && y <= neckY && (trunk > 0.5 || leg <= 0.5);
  };
  const inOpening = (t: number[]): boolean => {
    if (!G.open[1]) return false;
    const x = (S.pos[t[0] * 3] + S.pos[t[1] * 3] + S.pos[t[2] * 3]) / 3, y = (S.pos[t[0] * 3 + 1] + S.pos[t[1] * 3 + 1] + S.pos[t[2] * 3 + 1]) / 3;
    return S.nor[t[0] * 3 + 2] + S.nor[t[1] * 3 + 2] + S.nor[t[2] * 3 + 2] < -0.3 && Math.abs(x - cx) < half(y);
  };
  const shellTri = (t: number[]): boolean => t.every(covered) && !inOpening(t);
  // the body under it: what the shell hides for certain (not at the openings) is dropped
  const edge = new Set<string>();
  for (let t = 0; t < S.index.length; t += 3) { const tri = [S.index[t], S.index[t + 1], S.index[t + 2]]; if (!shellTri(tri)) for (const i of tri) edge.add(K(i)); }
  take(out, S, (t) => !(shellTri(t) && t.every((i) => !edge.has(K(i)))), (v) => { v[6] /= 2; return v; });
  const first = out.index.length;
  const shell = empty();
  take(shell, S, shellTri, (v, i) => {
    const n = smooth(i), y = v[1], arm = ARM(S, i);
    const t = G.thick * (arm > 0.5 ? 0.8 + 0.5 * ss(J.elbowL[1], sleeveY, y) : 1 + 0.35 * ss(J.torso[1] + 0.15, hemY, y));
    for (let c = 0; c < 3; c++) { v[c] += n[c] * t; v[3 + c] = n[c]; }
    v[6] = v[6] / 2 + 0.5; return v;
  });
  take(out, shell, () => true);
  // the open edges of the shell, for hem, cuffs, collar, hood
  const P = (i: number): V3 => [out.pos[i * 3], out.pos[i * 3 + 1], out.pos[i * 3 + 2]], Q = (i: number): string => key(out.pos[i * 3], out.pos[i * 3 + 1], out.pos[i * 3 + 2]);
  const dir = new Set<string>();
  for (let t = first; t < out.index.length; t += 3) for (let c = 0; c < 3; c++) dir.add(`${Q(out.index[t + c])}>${Q(out.index[t + ((c + 1) % 3)])}`);
  const loose: Array<[number, number]> = [];
  for (let t = first; t < out.index.length; t += 3) for (let c = 0; c < 3; c++) { const a = out.index[t + c], b = out.index[t + ((c + 1) % 3)]; if (!dir.has(`${Q(b)}>${Q(a)}`)) loose.push([a, b]); }
  const strip = (edges: Array<[number, number]>, rows: number, step: (p: V3, row: number, v: Vert) => Vert): void => {
    const made = new Map<string, number>();
    const at = (i: number, r: number): number => { if (!r) return i; const id = `${Q(i)}:${r}`; let j = made.get(id); if (j === undefined) { j = push(out, step(P(i), r, vert(out, i))); made.set(id, j); } return j; };
    for (const [a, b] of edges) for (let r = 1; r <= rows; r++) { const a0 = at(a, r - 1), b0 = at(b, r - 1), a1 = at(a, r), b1 = at(b, r); out.index.push(b0, a0, a1, b0, a1, b1, a0, b0, a1, b0, b1, a1); }
  };
  { // clean lines: the opening's edge to its curve, the hem to its height (every copy of a place moves together)
    const front = new Set<string>(), low = new Set<string>();
    for (const e of loose) for (const i of e) { const p = P(i); if (ARM(out, i) > 0.5) continue; if (p[1] < hemY + 0.075) low.add(Q(i)); else if (G.open[1] && p[2] < J.head[2] - 0.03 && p[1] < neckY - 0.02 && Math.abs(p[0]) < G.open[1] + 0.07) front.add(Q(i)); }
    const moves: Array<[number, number, number]> = [];
    for (let t = first; t < out.index.length; t++) { const i = out.index[t], k = Q(i), p = P(i); if (low.has(k)) moves.push([i, 1, hemY]); else if (front.has(k)) moves.push([i, 0, (Math.sign(p[0]) || 1) * half(p[1])]); }
    for (const [i, c, to] of moves) out.pos[i * 3 + c] = to;
  }
  const mid = (e: [number, number]): V3 => { const a = P(e[0]), b = P(e[1]); return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2]; };
  const neckEdges = loose.filter((e) => { const m = mid(e); return m[1] > J.armL[1] - 0.05 && Math.abs(m[0]) < 0.12; });
  const hemEdges = loose.filter((e) => { const m = mid(e); return m[1] < hemY + 0.08 && Math.abs(m[0]) < 0.3 && ARM(out, e[0]) < 0.5 && Math.abs(P(e[0])[1] - P(e[1])[1]) < 0.05; });
  if (G.hem < 0.5) {      // a coat: the hem hung down to its height, the sides following each leg
    const bottom = G.hem * H, rows = 5;
    strip(hemEdges, rows, (p, r, v) => {
      const t = r / rows, side = p[0] < 0 ? 8 : 10, flare = 1 + 0.1 * t;
      v[0] = p[0] * flare; v[1] = p[1] + (bottom - p[1]) * t; v[2] = p[2] + (p[2] - J.hips[2]) * 0.14 * t;
      const lw = clamp(t * 1.3) * ss(0.01, 0.12, Math.abs(p[0])) * (v[1] < J.kneeL[1] ? 1 : 0.85);
      v[6] = (1024 + 256 + Math.atan2(p[0], p[2] - J.hips[2]) * 80) / 2048; v[7] = (1040 + 480 * t) / AH;
      v[8] = 1; v[9] = side; v[10] = 0; v[11] = 0; v[12] = 1 - lw; v[13] = lw; v[14] = 0; v[15] = 0; return v;
    });
  } else strip(hemEdges, 1, (_p, _r, v) => { v[0] *= 1.035; v[1] -= 0.028; v[2] += v[5] * 0.006; return v; });
  if (G.collar) strip(neckEdges.filter((e) => mid(e)[2] > J.head[2] - 0.035 && Math.abs(P(e[0])[1] - P(e[1])[1]) < 0.03), 2, (p, r, v) => {
    const out2 = Math.hypot(p[0], p[2] - J.head[2]) || 1;
    v[0] = p[0] + (p[0] / out2) * (r === 1 ? 0.004 : G.collar * 0.6); v[2] = p[2] + ((p[2] - J.head[2]) / out2) * (r === 1 ? 0.004 : G.collar * 0.6); v[1] = p[1] + (r === 1 ? G.collar * 0.7 : G.collar * 0.35); return v;
  });
  if (G.hood) {
    const back = neckEdges.filter((e) => mid(e)[2] > J.head[2] - 0.01);
    strip(back, 4, (p, r, v) => {
      const k = [[0.022, 0.015], [0.05, -0.01], [0.05, -0.065], [0.014, -0.11]][r - 1];
      v[6] = (1024 + 256 + p[0] * 900) / 2048; v[7] = (1040 + r * 60) / AH;
      v[0] = p[0] * [1.15, 1.2, 1, 0.4][r - 1]; v[1] = p[1] + k[1]; v[2] = p[2] + k[0]; v[3] = 0; v[4] = 0.3; v[5] = 0.95; return v;
    });
  }
  const [pic, x] = canvas(AW * 2, AH);
  x.drawImage(p.pic, 0, 0); clothSquare(x, 1024, p, G.colour, G.grain ?? 0.12);
  { const c = [1, 3, 5].map((i) => parseInt(G.colour.slice(i, i + 2), 16)); let seed = 11; const rnd = (): number => ((seed = (seed * 48271) % 2147483647) / 2147483647);
    const img = x.createImageData(512, 512); for (let y = 0; y < 512; y++) for (let xx = 0; xx < 512; xx++) { const o = (y * 512 + xx) * 4, k = 0.86 + 0.06 * Math.sin(xx / 11 + 3 * Math.sin(y / 90)) + (rnd() - 0.5) * (G.grain ?? 0.12); for (let i = 0; i < 3; i++) img.data[o + i] = c[i] * k; img.data[o + 3] = 255; }
    x.putImageData(img, 1024, 1024); }
  if (G.zip && G.open[1]) {      // the metal edge of the opening: its vertices take a small patch of zip colour
    x.fillStyle = G.zip; x.fillRect(1024 + 800, 1100, 32, 32);
    const front = loose.filter((e) => { const m = mid(e); return m[2] < J.head[2] - 0.05 && m[1] > hemY + 0.01 && m[1] < neckY - 0.03 && Math.abs(m[0]) < G.open[1] + 0.06; });
    strip(front, 1, (p, _r, v) => { v[0] = p[0] - Math.sign(p[0]) * 0.008; v[2] -= 0.002; v[6] = (1024 + 816) / 2048; v[7] = 1116 / AH; return v; });
  }
  return { geo: out, pic };
}

// ---------------------------------------------------------------- D: a CC0 garment modelled for another figure (MakeHuman's), pushed onto this one
/** `obj` is in MakeHuman's units (decimetres, facing +z, arms held out and down). Bends the sleeves down, sizes it by shoulders, neck and hem, pushes it outside the skin, takes skin weights from the nearest skin. */
export function fitted(p: Person, obj: string, texture: CanvasImageSource, hem = 0.53): Made {
  const V: V3[] = [], T: Array<[number, number]> = [], faces: Array<Array<[number, number]>> = [];
  for (const l of obj.split('\n')) {
    const a = l.trim().split(/\s+/);
    if (a[0] === 'v') V.push([+a[1] / 10, +a[2] / 10, +a[3] / 10]); else if (a[0] === 'vt') T.push([+a[1], +a[2]]);
    else if (a[0] === 'f') faces.push(a.slice(1).map((s) => { const [v, t] = s.split('/'); return [+v - 1, +t - 1]; }));
  }
  const ys = V.map((v) => v[1]), top = Math.max(...ys), low = Math.min(...ys), maxX = Math.max(...V.map((v) => v[0]));
  const cuff = V.filter((v) => v[0] > maxX - 0.02), mean = (s: V3[], i: number): number => s.reduce((a, v) => a + v[i], 0) / s.length;
  const sx = 0.17, sy = top - 0.09, sz = mean(V.filter((v) => Math.abs(v[1] - sy) < 0.03 && Math.abs(v[0]) < 0.12), 2);
  const cx = mean(cuff, 0), cy = mean(cuff, 1), from = Math.atan2(cx - sx, sy - cy), length = Math.hypot(cx - sx, sy - cy), long = length > 0.35;
  const J = p.J, H = p.height, neckY = J.armL[1] + 0.075, shY = J.armL[1], hemY = hem * H, half = Math.abs(J.armR[0] - J.armL[0]) / 2;
  const armLen = shY - (J.elbowL[1] - 0.235 * (H / 1.75)), armK = long ? armLen / length : 1;
  const place = (v: V3): V3 => {
    const side = Math.sign(v[0]) || 1, ax = Math.abs(v[0]), arm = ss(sx - 0.02, sx + 0.05, ax);
    // torso
    const ty = v[1] > sy ? shY + ((v[1] - sy) / (top - sy)) * (neckY - shY) : hemY + ((v[1] - low) / (sy - low)) * (shY - hemY);
    const tx = v[0] * (half / sx), tz = J.armL[2] + (v[2] - sz);
    if (arm <= 0) return [-tx, ty, -tz + 2 * J.armL[2]];
    // sleeve: turned about the shoulder to hang as this person's arm does
    const dx = ax - sx, dy = v[1] - sy, along = -dy * Math.cos(from) + dx * Math.sin(from), across = dx * Math.cos(from) + dy * Math.sin(from);
    const a = 0.07, y = shY - along * armK * Math.cos(a) + across * Math.sin(a), x = side * (half + along * armK * Math.sin(a) + across * Math.cos(a));
    return [-(tx + (x - tx) * arm), ty + (y - ty) * arm, -tz + 2 * J.armL[2]];
  };
  const S = p.geo, body: number[] = []; for (let i = 0; i < S.pos.length / 3; i++) if (partOf(S, i) === 'body') body.push(i);
  const nearest = (q: V3): number => { let best = body[0], bd = 9; for (const i of body) { const d = (S.pos[i * 3] - q[0]) ** 2 + (S.pos[i * 3 + 1] - q[1]) ** 2 + (S.pos[i * 3 + 2] - q[2]) ** 2; if (d < bd) { bd = d; best = i; } } return best; };
  const out = empty(), placed = V.map(place), near: number[] = [], seen = new Map<string, number>();
  for (let k = 0; k < placed.length; k++) {
    const q = placed[k], i = nearest(q); near.push(i);
    const n = [S.nor[i * 3], S.nor[i * 3 + 1], S.nor[i * 3 + 2]], d = (q[0] - S.pos[i * 3]) * n[0] + (q[1] - S.pos[i * 3 + 1]) * n[1] + (q[2] - S.pos[i * 3 + 2]) * n[2];
    if (d < 0.012) for (let c = 0; c < 3; c++) q[c] += n[c] * (0.012 - d);
  }
  const tris: Array<Array<[number, number]>> = []; for (const f of faces) for (let c = 2; c < f.length; c++) tris.push([f[0], f[c - 1], f[c]]);
  const nor = V.map(() => [0, 0, 0]);
  for (const t of tris) { const [a, b, c] = t.map((e) => placed[e[0]]), u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], w = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; for (const e of t) for (let k = 0; k < 3; k++) nor[e[0]][k] += n[k]; }
  // the body, without what the garment surely hides
  const covered = (i: number): boolean => { const y = S.pos[i * 3 + 1]; if (partOf(S, i) !== 'body') return false; if (ARM(S, i) > 0.5) return long && y > shY - armLen + 0.06 && y < shY - 0.02; return y > hemY + 0.05 && y < shY - 0.04; };
  take(out, S, (t) => !t.every(covered), (v) => { v[6] /= 2; return v; });
  const both: number[] = [];
  for (const t of tris) for (const [vi, ti] of t) {
    const id = `${vi}/${ti}`; let j = seen.get(id);
    if (j === undefined) {
      const i = near[vi], n = nor[vi], l = Math.hypot(n[0], n[1], n[2]) || 1;
      j = push(out, [...placed[vi], n[0] / l, n[1] / l, n[2] / l, 0.5 + (((T[ti][0] % 1) + 1) % 1) * 1022 / 2048 + 1 / 2048, (1 - (((T[ti][1] % 1) + 1) % 1)) * 1022 / AH + 1 / AH, ...S.si.slice(i * 4, i * 4 + 4), ...S.sw.slice(i * 4, i * 4 + 4)]);
      seen.set(id, j);
    }
    both.push(j);
  }
  for (let k = 0; k < both.length; k += 3) out.index.push(both[k], both[k + 1], both[k + 2], both[k], both[k + 2], both[k + 1]);
  const [pic, x] = canvas(AW * 2, AH); x.drawImage(p.pic, 0, 0); x.drawImage(texture, 1024, 0, 1024, 1024);
  return { geo: out, pic };
}
