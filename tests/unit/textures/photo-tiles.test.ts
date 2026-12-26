/** PHOTOTEX: the surface tiles from the owner's own photos: sizes, seams, no metadata, no whole photo in the tree, and how they join the facade sheet. */
// @ts-ignore node types are not installed in this repo; vitest runs in node
import { readFileSync, readdirSync, statSync } from 'node:fs';
// @ts-ignore
import { join, resolve } from 'node:path';
// @ts-ignore
import { createRequire } from 'node:module';
import { afterEach, describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { Rng } from '@/core/Rng';
import { MaterialLibrary } from '@/textures/MaterialLibrary';
import { SHEET_LAYERS } from '@/textures/facadeSheet';
import { PHOTO_BASE, PHOTO_KEYS, PHOTO_MAX, PHOTO_TILES, heightToNR, photoSlot, photoSlots, photoUniforms, photoWall, resetPhotoSlots } from '@/textures/photoTiles';
import { toneFor } from '@/world/buildings/colourway';
import { patchLotToneSheet } from '@/textures/lotTone';

// @ts-ignore
const HERE: string = __dirname;
const ROOT: string = resolve(HERE, '../../..');
const fake = (w: number, h: number): HTMLCanvasElement => {
  const ctx = new Proxy({}, { get: (_t, p) => (p === 'measureText' ? () => ({ width: 10 }) : () => undefined), set: () => true });
  return { width: w, height: h, getContext: () => ctx } as unknown as HTMLCanvasElement;
};
const library = (): MaterialLibrary => new MaterialLibrary(new Rng(3), fake);
const DIR = join(ROOT, 'src/assets/textures/photo');

/** marker bytes of a JPEG up to the image data, and the frame size */
function jpeg(path: string): { markers: number[]; w: number; h: number } {
  const b: any = readFileSync(path);
  expect(b.readUInt16BE(0)).toBe(0xffd8);
  const markers: number[] = [];
  let at = 2, w = 0, h = 0;
  while (at + 4 <= b.length && b[at] === 0xff) {
    const m = b[at + 1];
    markers.push(m);
    if (m >= 0xc0 && m <= 0xc3) { h = b.readUInt16BE(at + 5); w = b.readUInt16BE(at + 7); }
    if (m === 0xda) break;
    at += 2 + b.readUInt16BE(at + 2);
  }
  return { markers, w, h };
}

describe('photo tile files', () => {
  const files: string[] = readdirSync(DIR).filter((f: string) => f.endsWith('.jpg'));
  it('has a colour and a height picture of 512 x 512 for every key, and nothing else', () => {
    expect(files.sort()).toEqual(PHOTO_KEYS.flatMap((k) => [`${k}_c.jpg`, `${k}_h.jpg`]).sort());
    for (const f of files) { const j = jpeg(join(DIR, f)); expect([f, j.w, j.h]).toEqual([f, 512, 512]); }
  });
  it('carries no metadata: no EXIF, XMP, IPTC or comment segment', () => {
    for (const f of files) {
      const bad = jpeg(join(DIR, f)).markers.filter((m) => (m >= 0xe1 && m <= 0xef) || m === 0xfe);
      expect([f, bad]).toEqual([f, []]);
    }
  });
  it('stays under the download budget of 3 MB', () => {
    expect(files.reduce((s: number, f: string) => s + statSync(join(DIR, f)).size, 0)).toBeLessThan(3_000_000);
  });
  it('holds no photo of the phone camera sizes anywhere in the tree', () => {
    const big: string[] = [];
    const walk = (d: string): void => {
      for (const e of (readdirSync as (p: string, o: object) => unknown)(d, { withFileTypes: true }) as { name: string; isDirectory(): boolean }[]) {
        const p = join(d, e.name);
        if (e.isDirectory()) { if (!['node_modules', '.git', '.claude', 'dist', 'cache'].includes(e.name)) walk(p); }
        else if (/\.jpe?g$/i.test(e.name)) {
          const { w, h } = jpeg(p), [a, b] = [Math.max(w, h), Math.min(w, h)];
          if (a === 2576 && (b === 1932 || b === 1188)) big.push(p);
        }
      }
    };
    for (const d of ['src', 'public', 'docs', 'scripts', 'tests']) walk(join(ROOT, d));
    expect(big).toEqual([]);
  });
  it('wraps without a seam: the step across the edge is like a step inside the tile', async () => {
    // @ts-ignore
    const sharp = createRequire(import.meta.url)('sharp') as (p: string) => { greyscale(): { raw(): { toBuffer(): Promise<Uint8Array> } } };
    for (const f of files) {
      const px = await sharp(join(DIR, f)).greyscale().raw().toBuffer();
      const N = 512;
      for (const across of [true, false]) {
        const step = (i: number): number => {
          let s = 0;
          for (let k = 0; k < N; k++) {
            const a = across ? k * N + i : i * N + k, b = across ? k * N + ((i + 1) % N) : ((i + 1) % N) * N + k;
            s += Math.abs(px[a] - px[b]);
          }
          return s / N;
        };
        const inside = Array.from({ length: N - 1 }, (_, i) => step(i)).sort((a, b) => a - b);
        // the wrap step may be a joint like others inside, never rougher than all but the worst few lines
        expect([f, across, step(N - 1) <= inside[Math.floor(inside.length * 0.99)] + 2]).toEqual([f, across, true]);
      }
    }
  });
  it('gives each tile a true size and a place', () => {
    for (const k of PHOTO_KEYS) {
      const t = PHOTO_TILES[k];
      expect(t.w).toBeGreaterThan(2); expect(t.w).toBeLessThan(4);
      expect(t.h).toBeGreaterThan(2); expect(t.h).toBeLessThan(4);
      expect(t.use.length).toBeGreaterThan(10);
      if (k.startsWith('brick')) { expect(t.w / 0.203).toBeCloseTo(12, 1); expect(t.h / 0.068).toBeCloseTo(36, 1); }
    }
  });
});

describe('photo walls in the facade sheet', () => {
  afterEach(() => resetPhotoSlots());
  const walls = PHOTO_KEYS.filter((k) => !PHOTO_TILES[k].ground);

  it('starts the photo layers after the sheet\'s own, with room for every wall tile', () => {
    expect(PHOTO_BASE).toBe(SHEET_LAYERS.length);
    expect(walls.length).toBeLessThanOrEqual(PHOTO_MAX);
  });
  it('gives a key one slot, and its repeat in facade UV units (3 m)', () => {
    expect(photoSlot('brickOldRed')).toBe(0);
    expect(photoSlot('stuccoCream')).toBe(1);
    expect(photoSlot('brickOldRed')).toBe(0);
    expect(photoSlots()).toEqual(['brickOldRed', 'stuccoCream']);
    expect(photoUniforms.uPtRep.value[0].x).toBeCloseTo(3 / PHOTO_TILES.brickOldRed.w);
  });
  it('is drawn by the sheet\'s own material (no new draw call), and takes no lot tone', () => {
    const lib = library();
    const m = photoWall(lib, 'brickDeepRed', true);
    expect(m.userData.sheetMat).toBe(lib.facadeSheetMaterial());
    expect(m.userData.sheetLayer).toBeGreaterThanOrEqual(PHOTO_BASE);
    expect(photoWall(lib, 'brickDeepRed', true)).toBe(m);
    expect(toneFor(m.name, {} as never, true, false)).toBeNull();
  });
  it('falls back to the plain brick without the pictures (single file)', () => {
    const lib = library();
    expect(photoWall(lib, 'brickDeepRed', false)).toBe(lib.get('brickRed', 0));
    expect(photoSlots()).toEqual([]);
  });
  it('samples the second array in the sheet shader', () => {
    const m = new THREE.MeshStandardMaterial();
    patchLotToneSheet(m, { stoneLayer: 2, corniceLayer: 5, layerCount: 7, relief: true, uniforms: { map: new THREE.Texture(), relief: new THREE.Texture(), rep: [], normalScale: [], rough: [] } });
    const shader = { uniforms: {} as Record<string, unknown>, vertexShader: '#include <common>\n#include <begin_vertex>', fragmentShader: '#include <common>\n#include <map_fragment>\n#include <roughnessmap_fragment>\n#include <normal_fragment_maps>' };
    (m.onBeforeCompile as (s: unknown, r: unknown) => void)(shader, null);
    expect(shader.uniforms.tPtMap).toBe(photoUniforms.tPtMap);
    expect(shader.fragmentShader).toContain('texture( tPtMap');
    expect(shader.fragmentShader).toContain('texture( tPtNR');
  });
  it('packs a flat height picture as a flat normal and the face roughness', () => {
    const side = 8, h = new Uint8Array(side * side * 4).fill(230);
    const out = heightToNR(h, side, { w: 2.4, h: 2.4, depth: 0.008, rough: 0.6, mortarRough: 0.3 });
    expect([out[0], out[1], out[2]]).toEqual([128, 128, 153]);
  });
});
