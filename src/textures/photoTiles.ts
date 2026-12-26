/**
 * PHOTOTEX: surface tiles made from small patches of the owner's own street photos (docs/swarm/tasks/PHOTOTEX.md, docs/CREDITS.md;
 * built by scripts/dev/phototex/make.py). Hosted and native builds only: the single file holds none of the pictures.
 *
 * WALLS join the facade sheet's material (facadeSheet.ts) through a second texture array that the same shader samples, so a cell
 * of buildings still draws its masonry in one call. `photoWall(lib, key)` gives a marker material: geometry built with it gets
 * `aLayer` = PHOTO_BASE + slot (facade.ts flush, landmarks/batch.ts), and UVs in the facade convention (metres / 3). A slot, and
 * its two files, are only made for a key that is asked for. Phone: 256 px, colour only; low: 256 px; medium and high: 512 px.
 *
 * GROUND tiles are not wall layers: `photoGround(key)` gives plain textures and the tile's size in metres.
 */
import * as THREE from 'three';
import meta from '@/assets/textures/photo/meta.json';
import { textureTier, wantsReliefMaps } from './texTier';
import { dropDataAfterUpload, dropsCpu } from './cpuCopies';
import type { MaterialLibrary } from './MaterialLibrary';

export type PhotoKey = keyof typeof meta;
export interface PhotoTile {
  /** size of one tile in metres */
  w: number; h: number;
  /** full range of the height picture in metres */
  depth: number;
  /** roughness of the face; `mortarRough` is added in the low parts (joints) */
  rough: number; mortarRough: number;
  /** mean sRGB colour (the fallback before the picture has loaded) */
  mean: number[];
  /** where the surface belongs */
  use: string;
  ground: boolean;
}
export const PHOTO_TILES = meta as Record<PhotoKey, PhotoTile>;
export const PHOTO_KEYS = Object.keys(meta) as PhotoKey[];
/** first `aLayer` of the photo array: the facade sheet's own layers come first (SHEET_LAYERS.length, pinned by a test) */
export const PHOTO_BASE = 7;
export const PHOTO_MAX = 16;
/** the facade UV convention: one UV unit is 3 m (world/buildings/facade.ts TILE) */
const UV_METRES = 3;

const HOSTED = (import.meta as { env?: Record<string, string> }).env?.VITE_HOSTED === '1';
/** compiled out of the single-file build (the ternary folds to {}), so no picture is ever inlined into it */
const FILES: Record<string, string> = HOSTED
  ? (import.meta.glob('@/assets/textures/photo/*.jpg', { eager: true, query: '?url', import: 'default' }) as Record<string, string>)
  : {};
export function photoUrl(key: PhotoKey, kind: 'c' | 'h'): string | null {
  const end = `/photo/${key}_${kind}.jpg`;
  for (const [path, url] of Object.entries(FILES)) if (path.endsWith(end)) return url;
  return null;
}

/** side of a wall layer in pixels by tier */
export function photoSide(q = textureTier()): number { return q === 'phone' || q === 'low' ? 256 : 512; }

const blank = (srgb: boolean, rgba: number[]): THREE.DataArrayTexture => {
  const t = new THREE.DataArrayTexture(new Uint8Array(rgba), 1, 1, 1);
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.needsUpdate = true;
  return t;
};

/** Shared by every facade sheet shader (lotTone.ts patchLotToneSheet): changing `.value` reaches the compiled program. */
export const photoUniforms = {
  tPtMap: { value: blank(true, [128, 128, 128, 255]) },
  tPtNR: { value: blank(false, [128, 128, 230, 255]) },
  uPtRep: { value: Array.from({ length: PHOTO_MAX }, () => new THREE.Vector2(1, 1)) },
  uPtRough: { value: new Array<number>(PHOTO_MAX).fill(0.9) },
};

const slots: PhotoKey[] = [];
let timer: ReturnType<typeof setTimeout> | null = null;
let generation = 0;
export const photoSlots = (): readonly PhotoKey[] => slots;

/** The slot of a wall key (asked for the first time: a new layer, built a moment later). */
export function photoSlot(key: PhotoKey): number {
  let i = slots.indexOf(key);
  if (i >= 0) return i;
  if (slots.length >= PHOTO_MAX) throw new Error(`photoTiles: more than ${PHOTO_MAX} wall keys`);
  const t = PHOTO_TILES[key];
  i = slots.push(key) - 1;
  photoUniforms.uPtRep.value[i].set(UV_METRES / t.w, UV_METRES / t.h);
  photoUniforms.uPtRough.value[i] = t.rough;
  if (timer === null && typeof setTimeout === 'function' && typeof document !== 'undefined') timer = setTimeout(() => { timer = null; void buildPhotoArrays(); }, 30);
  return i;
}

/**
 * Height picture (RGBA bytes, top row first) to the sheet's packed normal + roughness layer (R, G normal; B roughness), flipped so
 * that row 0 is v = 0 as in the sheet. Wraps at the edges, so the relief is as seamless as the tile.
 */
export function heightToNR(height: ArrayLike<number>, side: number, t: Pick<PhotoTile, 'w' | 'h' | 'depth' | 'rough' | 'mortarRough'>, out = new Uint8Array(side * side * 4)): Uint8Array {
  const at = (x: number, row: number): number => height[(((row + side) % side) * side + ((x + side) % side)) * 4] / 255;
  const du = (2 * t.w) / side, dv = (2 * t.h) / side;
  for (let j = 0; j < side; j++) {
    const row = side - 1 - j; // j counts up in v
    for (let x = 0; x < side; x++) {
      const nx = -((at(x + 1, row) - at(x - 1, row)) * t.depth) / du;
      const ny = -((at(x, row - 1) - at(x, row + 1)) * t.depth) / dv;
      const l = Math.hypot(nx, ny, 1);
      const k = (j * side + x) * 4;
      out[k] = Math.round((nx / l) * 127.5 + 127.5);
      out[k + 1] = Math.round((ny / l) * 127.5 + 127.5);
      out[k + 2] = Math.round(Math.min(1, t.rough + t.mortarRough * Math.min(1, Math.max(0, (0.7 - at(x, row)) / 0.5))) * 255);
      out[k + 3] = 255;
    }
  }
  return out;
}

async function load(url: string): Promise<HTMLImageElement> {
  const img = new Image();
  img.src = url;
  await img.decode();
  return img;
}

function pixels(img: CanvasImageSource, side: number, flip: boolean): Uint8ClampedArray {
  const c = document.createElement('canvas'); c.width = side; c.height = side;
  const ctx = c.getContext('2d', { willReadFrequently: true })!;
  ctx.imageSmoothingQuality = 'high';
  if (flip) ctx.setTransform(1, 0, 0, -1, 0, side);
  ctx.drawImage(img, 0, 0, side, side);
  const data = ctx.getImageData(0, 0, side, side).data;
  c.width = 1; c.height = 1;
  return data;
}

function arrayTexture(data: Uint8Array, side: number, n: number, srgb: boolean): THREE.DataArrayTexture {
  const t = new THREE.DataArrayTexture(data, side, side, n);
  t.format = THREE.RGBAFormat;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.magFilter = THREE.LinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 8;
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.needsUpdate = true;
  return t;
}

/** Makes the two arrays for the slots asked for so far: mean colours first, then the pictures as they arrive. */
export async function buildPhotoArrays(): Promise<void> {
  const mine = ++generation;
  const keys = [...slots];
  if (!keys.length) return;
  const side = photoSide(), relief = wantsReliefMaps(), layer = side * side * 4;
  const colour = new Uint8Array(layer * keys.length), nr = relief ? new Uint8Array(layer * keys.length) : null;
  keys.forEach((k, i) => {
    const m = PHOTO_TILES[k].mean;
    for (let o = i * layer; o < (i + 1) * layer; o += 4) { colour[o] = m[0]; colour[o + 1] = m[1]; colour[o + 2] = m[2]; colour[o + 3] = 255; }
    if (nr) for (let o = i * layer; o < (i + 1) * layer; o += 4) { nr[o] = 128; nr[o + 1] = 128; nr[o + 2] = Math.round(PHOTO_TILES[k].rough * 255); nr[o + 3] = 255; }
  });
  const swap = (u: { value: THREE.DataArrayTexture }, data: Uint8Array, srgb: boolean): void => {
    u.value.dispose();
    u.value = arrayTexture(data, side, keys.length, srgb);
    if (dropsCpu('sheet')) dropDataAfterUpload(u.value); // (no way back without a reload: ContextGuard asks for one)
  };
  // the mean colours at once: until the pictures have decoded a new slot would be drawn grey (the 1 px stand-in)
  if ((photoUniforms.tPtMap.value.image.depth ?? 0) < keys.length) { swap(photoUniforms.tPtMap, colour.slice(), true); if (nr) swap(photoUniforms.tPtNR, nr.slice(), false); }
  await Promise.all(keys.map(async (k, i) => {
    try {
      const c = photoUrl(k, 'c'), h = photoUrl(k, 'h');
      if (c) colour.set(pixels(await load(c), side, true), i * layer);
      if (h && nr) heightToNR(pixels(await load(h), side, false), side, PHOTO_TILES[k], nr.subarray(i * layer, (i + 1) * layer));
    } catch (e) { console.warn(`photoTiles: ${k} did not load`, e); }
  }));
  if (mine !== generation) return; // a later request rebuilds with more layers
  swap(photoUniforms.tPtMap, colour, true);
  if (nr) swap(photoUniforms.tPtNR, nr, false);
}

const walls = new WeakMap<MaterialLibrary, Map<PhotoKey, THREE.Material>>();

/**
 * The wall material of a photo tile. In the single-file build (and any build without the pictures) the library's plain red brick
 * is returned instead, so a caller needs no build check of its own.
 */
export function photoWall(lib: MaterialLibrary, key: PhotoKey, hosted = HOSTED): THREE.Material {
  if (!hosted) return lib.get('brickRed', 0);
  let byKey = walls.get(lib);
  if (!byKey) walls.set(lib, (byKey = new Map()));
  let m = byKey.get(key);
  if (!m) {
    const t = PHOTO_TILES[key];
    const mat = new THREE.MeshStandardMaterial({ color: new THREE.Color().setRGB(t.mean[0] / 255, t.mean[1] / 255, t.mean[2] / 255, THREE.SRGBColorSpace), roughness: t.rough });
    mat.name = `photo:${key}`;
    mat.vertexColors = true;
    mat.userData.sheetLayer = PHOTO_BASE + photoSlot(key);
    Object.defineProperty(mat.userData, 'sheetMat', { get: () => lib.facadeSheetMaterial(), enumerable: false, configurable: true });
    byKey.set(key, (m = mat));
  }
  return m;
}

export interface PhotoGround { map: THREE.Texture; normalMap: THREE.Texture | null; roughnessMap: THREE.Texture | null; w: number; h: number }
const grounds = new Map<PhotoKey, PhotoGround>();

/** A ground tile as three textures (repeat wrapping; set `repeat` to your UVs: one tile is `w` x `h` metres). Null without the pictures. */
export function photoGround(key: PhotoKey): PhotoGround | null {
  const have = grounds.get(key);
  if (have) return have;
  const curl = photoUrl(key, 'c'), hurl = photoUrl(key, 'h');
  if (!curl || typeof document === 'undefined') return null;
  const t = PHOTO_TILES[key], side = textureTier() === 'phone' ? 256 : 512;
  const make = (srgb: boolean): THREE.Texture => {
    const c = document.createElement('canvas'); c.width = side; c.height = side;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = srgb ? `rgb(${t.mean.join(',')})` : '#8080ff';
    ctx.fillRect(0, 0, side, side);
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.anisotropy = 8;
    tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    return tex;
  };
  const relief = wantsReliefMaps();
  const out: PhotoGround = { map: make(true), normalMap: relief ? make(false) : null, roughnessMap: relief ? make(false) : null, w: t.w, h: t.h };
  grounds.set(key, out);
  const draw = (tex: THREE.Texture, put: (ctx: CanvasRenderingContext2D) => void): void => {
    put((tex.image as HTMLCanvasElement).getContext('2d')!);
    tex.needsUpdate = true;
  };
  void (async () => {
    const img = await load(curl);
    draw(out.map, (ctx) => ctx.drawImage(img, 0, 0, side, side));
    if (!relief || !hurl) return;
    const nr = heightToNR(pixels(await load(hurl), side, false), side, t); // packed bottom row first
    const split = (tex: THREE.Texture, rough: boolean): void => draw(tex, (ctx) => {
      const im = ctx.createImageData(side, side);
      for (let j = 0; j < side; j++) for (let x = 0; x < side; x++) {
        const s = ((side - 1 - j) * side + x) * 4, d = (j * side + x) * 4;
        const nx = nr[s] / 127.5 - 1, ny = nr[s + 1] / 127.5 - 1;
        im.data[d] = rough ? nr[s + 2] : nr[s];
        im.data[d + 1] = rough ? nr[s + 2] : nr[s + 1];
        im.data[d + 2] = rough ? nr[s + 2] : Math.round(Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny)) * 127.5 + 127.5);
        im.data[d + 3] = 255;
      }
      ctx.putImageData(im, 0, 0);
    });
    split(out.normalMap!, false);
    split(out.roughnessMap!, true);
  })().catch((e) => console.warn(`photoTiles: ${key} did not load`, e));
  return out;
}

/** Tests. */
export function resetPhotoSlots(): void { slots.length = 0; if (timer !== null) { clearTimeout(timer); timer = null; } generation++; }
