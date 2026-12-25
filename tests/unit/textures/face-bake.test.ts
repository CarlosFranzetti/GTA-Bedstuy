import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { clearPeople, dressLod, jointFor, parseShape, registerShape, shapeFor, topHemY, type MhShape } from '@/entities/models/pedMesh';
import { bodyTypeOf } from '@/entities/models/pedBodyTypes';
import { PED_SPECS } from '@/textures/painters/ped';
import { SK_TILES, bakeSkin, type BakeInput } from '@/textures/painters/pedSkinPaint';
import { decodeFaceBake, faceBake, faceBakeDebug, sampleFace, setFaceBake, type FaceBake, type FaceMeta } from '@/textures/painters/pedFaceBake';
import meta from '@/assets/faces/faces.json';

// FACES6: the faces' picture layer (src/assets/faces, made by scripts/face-bake.mjs): the loader, the fallback to the painted face, and the join of face and neck.
type Fs = { readFileSync(p: URL): { buffer: ArrayBufferLike; byteOffset: number; byteLength: number }; readdirSync(p: URL): string[] };
const nodeFs = async (): Promise<Fs> => (await import(/* @vite-ignore */ 'node:' + 'fs')) as unknown as Fs;
const DIR = new URL('../../../src/assets/models/people/', import.meta.url), FACES = new URL('../../../src/assets/faces/', import.meta.url);
const g = globalThis as unknown as Record<string, unknown>;
let last: { data: Uint8ClampedArray; w: number } | null = null;
const shapes: MhShape[] = [];
let real: FaceBake, lite: FaceBake;

function bake(id: string, size = 256): Uint8ClampedArray {
  const v = PED_SPECS.findIndex((s) => s.id === id), spec = PED_SPECS[v], s = shapes.find((x) => x.name === shapeFor(spec))!;
  const L = dressLod(s, spec, s.lods.hi, true), bt = bodyTypeOf(spec), R: Record<string, number[]> = {};
  for (const [k, p] of Object.entries(s.rig)) R[k] = jointFor(k, p, bt);
  const input: BakeInput = { position: L.faceDelta ? L.position.map((x, i) => x - L.faceDelta![i]) : L.position,
    normal: L.normal, uv: L.uv, index: L.index, joints: L.joints, weights: L.weights, landmarks: s.landmarks, rig: R, headRings: s.headRings as number[][], topHem: topHemY(s, spec), spec, shape: s.name };
  bakeSkin(input, size);
  return last!.data.slice();
}
const hash = (a: Uint8ClampedArray): number => { let h = 2166136261 >>> 0; for (let i = 0; i < a.length; i++) { h ^= a[i]; h = Math.imul(h, 16777619); } return h >>> 0; };

beforeAll(async () => {
  g.ImageData = class { constructor(public data: Uint8ClampedArray, public width: number, public height: number) {} };
  g.document = { createElement: () => ({ width: 0, height: 0, getContext: () => ({ putImageData: (d: { data: Uint8ClampedArray; width: number }) => { last = { data: d.data, w: d.width }; } }) }) };
  clearPeople();
  const fs = await nodeFs();
  for (const f of fs.readdirSync(DIR).filter((n) => n.endsWith('.glb')).sort()) {
    const b = fs.readFileSync(new URL(f, DIR));
    const s = await parseShape(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer);
    shapes.push(s); registerShape(s);
  }
  const sharp = (await import(/* @vite-ignore */ 'sharp')).default;
  const read = async (name: string): Promise<FaceBake> => {
    const b = fs.readFileSync(new URL(name, FACES));
    const { data, info } = await sharp(new Uint8Array(b.buffer as ArrayBuffer, b.byteOffset, b.byteLength)).removeAlpha().raw().toBuffer({ resolveWithObject: true });
    return decodeFaceBake(meta as unknown as FaceMeta, data, info.width, info.height, 3);
  };
  real = await read('faces.jpg'); lite = await read('faces-lite.jpg');
}, 60000);
afterAll(() => { setFaceBake(null); faceBakeDebug.on = true; delete g.document; delete g.ImageData; clearPeople(); });

describe('faces from pictures (pedFaceBake)', () => {
  it('the loader splits the atlas into one tile per source, with a warp for every shipped shape, and refuses a picture that does not fit', () => {
    expect(real.sources.length).toBe(20); expect(real.tile).toBe(meta.tile); expect(lite.tile).toBe(meta.lite);
    for (const d of real.data) expect(d.length).toBe(real.tile * real.tile * 3);
    for (const s of shapes) expect(real.warps[s.name], s.name).toBeInstanceOf(Int8Array);
    // every group, both sexes, three ages
    for (const grp of ['african', 'asian', 'caucasian']) for (const sex of ['female', 'male']) for (const age of ['young', 'middleage', 'old']) expect(real.sources.some((s) => s.group === grp && s.sex === sex && s.age === age), `${age} ${grp} ${sex}`).toBe(true);
    expect(() => decodeFaceBake(meta as unknown as FaceMeta, new Uint8Array(100 * 100 * 4), 100, 100)).toThrow();
    expect(() => decodeFaceBake(meta as unknown as FaceMeta, new Uint8Array(10), 1280, 1024)).toThrow();
  });

  it('every source is a detail layer round its own skin colour: the cheeks are neutral for all three groups, the scalp carries no hair', () => {
    const out = new Float32Array(3), pick = { a: 0, b: 0, mirror: false, split: 128, wTop: 0, wLow: 0, gain: 1, hue: 1, warp: null };
    real.sources.forEach((s, i) => {
      pick.a = pick.b = i;
      let m = 0, n = 0;
      for (let y = 135; y < 172; y += 3) for (const x of [92, 100, 156, 164]) { sampleFace(real, pick, x, y, out); m += (out[0] + out[1] + out[2]) / 3; n++; }
      expect(m / n, `${s.id} cheeks`).toBeGreaterThan(0.9); expect(m / n, `${s.id} cheeks`).toBeLessThan(1.1);
      sampleFace(real, pick, 128, 20, out);                                    // the top of the head: the picture's own hair is taken out
      expect((out[0] + out[1] + out[2]) / 3, `${s.id} scalp`).toBeGreaterThan(0.85);
    });
  });

  it('without the layer the painted face is unchanged, and switching the layer on and off gives the same two maps again', () => {
    setFaceBake(null);
    const a = hash(bake('wh-cyclist'));
    setFaceBake(real);
    const b = hash(bake('wh-cyclist'));
    expect(b).not.toBe(a);
    faceBakeDebug.on = false; expect(faceBake()).toBeNull();
    expect(hash(bake('wh-cyclist'))).toBe(a);
    faceBakeDebug.on = true;
    expect(hash(bake('wh-cyclist'))).toBe(b);
    setFaceBake(null);
    expect(hash(bake('wh-cyclist'))).toBe(a);
  }, 120000);

  it('only the head changes: the layer leaves every texel outside the head tile and the eye patch as it was', () => {
    setFaceBake(null); const a = bake('ea-nurse');
    setFaceBake(real); const b = bake('ea-nurse');
    const f = 256 / 512, inRect = (r: { x: number; y: number; w: number; h: number }, x: number, y: number): boolean => x >= r.x * f - 12 && x < (r.x + r.w) * f + 12 && y >= r.y * f - 12 && y < (r.y + r.h) * f + 12;      // 12: the charts are padded outward
    let off = 0, on = 0;
    for (let q = 0; q < 256 * 256; q++) { const x = q % 256, y = (q / 256) | 0, d = a[q * 4] !== b[q * 4] || a[q * 4 + 1] !== b[q * 4 + 1] || a[q * 4 + 2] !== b[q * 4 + 2]; if (!d) continue; if (inRect(SK_TILES.head, x, y) || (x >= 128 && y >= 160 && y < 192)) on++; else off++; }
    if (off) { let x0 = 999, x1 = -1, y0 = 999, y1 = -1; for (let q = 0; q < 256 * 256; q++) { const x = q % 256, y = (q / 256) | 0; if ((a[q * 4] !== b[q * 4] || a[q * 4 + 1] !== b[q * 4 + 1]) && !(inRect(SK_TILES.head, x, y) || (x >= 128 && y >= 160 && y < 192))) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } } console.log('outside', off, x0, x1, y0, y1); }
    expect(on).toBeGreaterThan(3000); expect(off).toBe(0);
  }, 120000);

  it('face and neck meet without a seam: along the bottom of the head tile the colour is the neck\'s plain skin, for light and deep skin', () => {
    setFaceBake(real);
    for (const id of ['wh-cyclist', 'ba-work', 'ea-nurse', 'ba-elder', 'la-denim']) {
      const spec = PED_SPECS.find((s) => s.id === id)!, px = bake(id), skin = [1, 3, 5].map((k) => parseInt(spec.skin.slice(k, k + 2), 16));
      // the head tile's last rows are the chin line (the neck tile starts there on the mesh); the front half of the tile, where no hair, beard shell or scarf is painted
      let worst = 0, n = 0;
      const y = 127;
      for (let x = 40; x < 88; x++) {
        const q = (y * 256 + x) * 4; if (px[q + 3] !== 255) continue;
        const lum = (c: number[] | Uint8ClampedArray, o = 0): number => 0.3 * c[o] + 0.59 * c[o + 1] + 0.11 * c[o + 2];
        worst = Math.max(worst, Math.abs(lum(px, q) / lum(skin) - 1)); n++;
      }
      expect(n).toBeGreaterThan(20);
      // the painter's own soft shade under the jaw is there with or without the layer (up to about a fifth); the layer itself adds nothing at the chin line
      setFaceBake(null); const old = bake(id); setFaceBake(real);
      let diff = 0;
      for (let x = 40; x < 88; x++) { const q = (y * 256 + x) * 4; diff = Math.max(diff, Math.abs(px[q] - old[q]), Math.abs(px[q + 1] - old[q + 1]), Math.abs(px[q + 2] - old[q + 2])); }
      expect(diff, `${id}: the layer changes the chin line by ${diff} levels`).toBeLessThanOrEqual(14);
      expect(worst, id).toBeLessThan(0.45);
    }
  }, 240000);

  it('the same person is the same face every time, the small copy paints too, and 12 people get 12 different picture mixes', () => {
    setFaceBake(real);
    const ids = ['ba-hoodie-fade', 'hj-man', 'ba-elder', 'la-site', 'ba-puffer-braids', 'ba-church-man', 'ea-nurse', 'wh-flannel', 'ba-sundress', 'ca-shorts', 'ba-transit', 'wh-cyclist'];
    const seen = new Set<number>();
    for (const id of ids) { const a = bake(id); expect(hash(bake(id)), id).toBe(hash(a)); seen.add(hash(a.subarray(0, 128 * 256 * 4))); for (let i = 0; i < a.length; i++) if (a[i] !== a[i]) throw new Error('NaN'); }
    expect(seen.size).toBe(ids.length);
    setFaceBake(lite);
    const l = bake('wh-cyclist'); setFaceBake(real); const r = bake('wh-cyclist');
    let d = 0; for (let q = 0; q < 128 * 256; q++) d += Math.abs(l[q * 4 + 1] - r[q * 4 + 1]);
    expect(d / (128 * 256)).toBeLessThan(6);                                    // the same face, a little softer
  }, 240000);
});
