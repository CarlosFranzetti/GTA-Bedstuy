/**
 * Photo-based PBR texture packs (CC0, derived from ambientCG; see docs/CREDITS.md) that replace the
 * canvas-painted maps for the big surfaces: masonry, sidewalks, asphalt, roofs. Everything else stays procedural.
 * Vite inlines these imports as data URIs in the single-file build (the claude.ai artifact); the hosted build
 * (VITE_HOSTED=1, see vite.config.ts and docs in README "Deploy on Vercel") emits them as hashed files instead.
 * Larger variants for the hosted build live in ./hosted.ts and swap in through MaterialLibrary.overrideMaps.
 */
import * as THREE from 'three';
import type { MaterialKey } from '@/world/types';
import type { MaterialLibrary } from '@/textures/MaterialLibrary';
import { cc0Entries, grimeUrl } from '@/textures/cc0';
import { patchWallGrime } from '@/textures/groundVariation';
import { acquireScratch, downscaleCanvas, releaseCanvasAfterUpload, releaseScratch, canvasReleased, texSize, textureTier, wantsReliefMaps } from '@/textures/texTier';

import brickRed from '@/assets/textures/brick_red_color.jpg';
import brickWhite from '@/assets/textures/brick_white_color.jpg';
import brickGrey from '@/assets/textures/brick_grey_color.jpg';
import brickN from '@/assets/textures/brick_normal.jpg';
import brickR from '@/assets/textures/brick_rough.jpg';
import brickPaintedR from '@/assets/textures/brick_painted_rough.jpg';
import brownstone from '@/assets/textures/brownstone_color.jpg';
import brownstoneN from '@/assets/textures/brownstone_normal.jpg';
import brownstoneR from '@/assets/textures/brownstone_rough.jpg';
import limestone from '@/assets/textures/limestone_color.jpg';
import limestoneN from '@/assets/textures/limestone_normal.jpg';
import limestoneR from '@/assets/textures/limestone_rough.jpg';
import sidewalk from '@/assets/textures/sidewalk_color.jpg';
import sidewalkN from '@/assets/textures/sidewalk_normal.jpg';
import sidewalkR from '@/assets/textures/sidewalk_rough.jpg';
import dirt from '@/assets/textures/dirt_color.jpg';
import dirtN from '@/assets/textures/dirt_normal.jpg';
import dirtR from '@/assets/textures/dirt_rough.jpg';
import brickTan from '@/assets/textures/brick_tan_color.jpg';
import brickTanN from '@/assets/textures/brick_tan_normal.jpg';
import brickTanR from '@/assets/textures/brick_tan_rough.jpg';
import asphalt from '@/assets/textures/asphalt_color.jpg';
import asphaltWorn from '@/assets/textures/asphalt_worn_color.jpg';
import asphaltN from '@/assets/textures/asphalt_normal.jpg';
import asphaltR from '@/assets/textures/asphalt_rough.jpg';
import asphaltWornR from '@/assets/textures/asphalt_worn_rough.jpg';
import cedar from '@/assets/textures/cedar_color.jpg';
import cedarN from '@/assets/textures/cedar_normal.jpg';
import cedarR from '@/assets/textures/cedar_rough.jpg';
import roof from '@/assets/textures/roof_color.jpg';
import roofN from '@/assets/textures/roof_normal.jpg';
import roofR from '@/assets/textures/roof_rough.jpg';

/**
 * Texture size tier: '1k' is what ships in every build (the built-in sets below: 1024 px colour/normal, 512 px roughness).
 * Larger tiers ('2k', '4k') exist only in the hosted build and load lazily (./hosted.ts).
 */
export type TextureTier = `${number}k`;
export const BASE_TIER: TextureTier = '1k';
/** Numeric rank of a tier ('2k' -> 2); unparsable tiers rank 0. */
export function tierRank(t: string): number {
  const m = /^(\d+)k$/.exec(t);
  return m ? parseInt(m[1], 10) : 0;
}

/**
 * What the quality tiers do to textures. 'standard' (low/medium/high) keeps the shipped 1K sets and whatever
 * anisotropy the MaterialLibrary chose (max 8). 'ultra' (hosted build only, `?q=ultra`) loads the highest tier
 * available (2K when sets exist under src/assets/textures/2k) and raises anisotropy to 16 on every pack texture.
 */
export interface TextureProfile { maxTier: TextureTier; anisotropy: number | null }
export const TEXTURE_PROFILES: Record<'standard' | 'ultra', TextureProfile> = {
  standard: { maxTier: BASE_TIER, anisotropy: null },
  ultra: { maxTier: '2k', anisotropy: 16 },
};

export interface PackEntry {
  key: MaterialKey;
  variant: number;
  color: string;
  normal: string;
  rough: string;
  /** texture repeats per 3 m UV tile (facade convention); = 3 / physical tile size in metres */
  repeat: number;
  normalScale: number;
  /** base roughness multiplier for the roughness map (1 = use the map as-is) and reflection strength */
  roughness?: number;
  envMapIntensity?: number;
  /** albedo multiplier (hex), e.g. the painted-brick set serving cream / blue-grey variants */
  tint?: string;
}

const BASE_PACKS: PackEntry[] = [
  { key: 'brickRed', variant: 0, color: brickRed, normal: brickN, rough: brickR, repeat: 2.75, normalScale: 0.9 , roughness: 1, envMapIntensity: 0.1 },
  { key: 'brickRed', variant: 1, color: brickTan, normal: brickTanN, rough: brickTanR, repeat: 2.75, normalScale: 0.9, roughness: 1, envMapIntensity: 0.1 },
  { key: 'brickRed', variant: 2, color: brickWhite, normal: brickN, rough: brickPaintedR, repeat: 2.75, normalScale: 0.6 , roughness: 1, envMapIntensity: 0.1 },
  { key: 'brickRed', variant: 3, color: brickGrey, normal: brickN, rough: brickPaintedR, repeat: 2.75, normalScale: 0.6 , roughness: 1, envMapIntensity: 0.1 },
  { key: 'brickPainted', variant: 0, color: brickWhite, normal: brickN, rough: brickPaintedR, repeat: 2.75, normalScale: 0.6 , roughness: 1, envMapIntensity: 0.1 },
  { key: 'brickPainted', variant: 1, color: brickGrey, normal: brickN, rough: brickPaintedR, repeat: 2.75, normalScale: 0.6 , roughness: 1, envMapIntensity: 0.1 },
  { key: 'brownstone', variant: 0, color: brownstone, normal: brownstoneN, rough: brownstoneR, repeat: 1.5, normalScale: 1.0 , roughness: 1, envMapIntensity: 0.1 },
  { key: 'limestone', variant: 0, color: limestone, normal: limestoneN, rough: limestoneR, repeat: 1.5, normalScale: 0.7 , roughness: 1, envMapIntensity: 0.1 },
  { key: 'concrete', variant: 0, color: sidewalk, normal: sidewalkN, rough: sidewalkR, repeat: 1, normalScale: 0.8 , roughness: 1, envMapIntensity: 0.12 },
  { key: 'concrete', variant: 1, color: dirt, normal: dirtN, rough: dirtR, repeat: 1.5, normalScale: 0.8, roughness: 1, envMapIntensity: 0.05 },
  { key: 'asphalt', variant: 0, color: asphalt, normal: asphaltN, rough: asphaltR, repeat: 1, normalScale: 0.5 , roughness: 1, envMapIntensity: 0.2 },
  { key: 'asphalt', variant: 1, color: asphaltWorn, normal: asphaltN, rough: asphaltWornR, repeat: 1, normalScale: 0.5 , roughness: 1, envMapIntensity: 0.2 },
  { key: 'asphaltWorn', variant: 0, color: asphaltWorn, normal: asphaltN, rough: asphaltWornR, repeat: 1, normalScale: 0.5 , roughness: 1, envMapIntensity: 0.2 },
  { key: 'asphaltWorn', variant: 1, color: asphaltWorn, normal: asphaltN, rough: asphaltWornR, repeat: 1, normalScale: 0.5 , roughness: 1, envMapIntensity: 0.2 },
  { key: 'waterTank', variant: 0, color: cedar, normal: cedarN, rough: cedarR, repeat: 3, normalScale: 0.7, roughness: 1, envMapIntensity: 0.1 },
  { key: 'roof', variant: 0, color: roof, normal: roofN, rough: roofR, repeat: 1, normalScale: 0.6 , roughness: 1, envMapIntensity: 0.1 },
];

/** The CC0 sets (./cc0.ts) replace the older 1K photo entries for the same key/variant and add the keys that had none (bluestone, roofs, metals). */
export const TEXTURE_PACKS: PackEntry[] = (() => {
  const cc0 = cc0Entries();
  const ids = new Set(cc0.map((e) => `${e.key}:${e.variant}`));
  // concrete variant 0 (the sidewalk) keeps its painted slabs: the ground shader draws slab tone and cracks on the same grid
  return [...BASE_PACKS.filter((e) => !ids.has(`${e.key}:${e.variant}`) && !(e.key === 'concrete' && e.variant === 0)), ...cc0];
})();

/** Defaults for user photo packs (docs/PHOTO-TEXTURES.md), keyed by material. Unknown keys get repeat 1.5. */
const USER_DEFAULTS: Partial<Record<MaterialKey, { repeat: number; normalScale: number; roughness: number; envMapIntensity: number }>> = {
  brickRed: { repeat: 2.75, normalScale: 0.9, roughness: 1, envMapIntensity: 0.1 },
  brickPainted: { repeat: 2.75, normalScale: 0.6, roughness: 1, envMapIntensity: 0.1 },
  brownstone: { repeat: 1.5, normalScale: 1, roughness: 1, envMapIntensity: 0.1 },
  limestone: { repeat: 1.5, normalScale: 0.7, roughness: 1, envMapIntensity: 0.1 },
  concrete: { repeat: 1, normalScale: 0.8, roughness: 1, envMapIntensity: 0.12 },
  asphalt: { repeat: 1, normalScale: 0.5, roughness: 1, envMapIntensity: 0.2 },
  asphaltWorn: { repeat: 1, normalScale: 0.5, roughness: 1, envMapIntensity: 0.2 },
  roof: { repeat: 1, normalScale: 0.6, roughness: 1, envMapIntensity: 0.1 },
  rollGate: { repeat: 1, normalScale: 0.8, roughness: 0.9, envMapIntensity: 0.3 },
  cornice: { repeat: 1, normalScale: 0.8, roughness: 1, envMapIntensity: 0.1 },
};

/** Default repeat / normal strength for a material key when a pack file set has no built-in entry. */
export function packDefaults(key: string): { repeat: number; normalScale: number; roughness: number; envMapIntensity: number } {
  return USER_DEFAULTS[key as MaterialKey] ?? { repeat: 1.5, normalScale: 0.8, roughness: 1, envMapIntensity: 0.1 };
}

/** Parse a user texture file path like ".../brownstone.0_color.jpg" into its key, variant and map kind. */
export function parseUserTextureName(path: string): { key: string; variant: number; kind: 'color' | 'normal' | 'rough' } | null {
  const m = /([A-Za-z]+)(?:\.(\d+))?_(color|normal|rough)\.(?:jpe?g|png|webp)$/.exec(path);
  if (!m) return null;
  return { key: m[1], variant: m[2] ? parseInt(m[2], 10) : 0, kind: m[3] as 'color' | 'normal' | 'rough' };
}

/** Group user texture files (path -> url) into pack entries; a set needs at least a colour map. */
export function userPackEntries(files: Record<string, string>): PackEntry[] {
  const sets = new Map<string, Partial<Record<'color' | 'normal' | 'rough', string>> & { key: string; variant: number }>();
  for (const [path, url] of Object.entries(files)) {
    const p = parseUserTextureName(path);
    if (!p) continue;
    const id = `${p.key}:${p.variant}`;
    const set = sets.get(id) ?? { key: p.key, variant: p.variant };
    set[p.kind] = url;
    sets.set(id, set);
  }
  const out: PackEntry[] = [];
  for (const s of sets.values()) {
    if (!s.color) continue;
    const d = packDefaults(s.key);
    out.push({ key: s.key as MaterialKey, variant: s.variant, color: s.color, normal: s.normal ?? '', rough: s.rough ?? '', ...d });
  }
  return out;
}

/** Photos you converted with scripts/photo-to-pbr.py (src/assets/textures/user/). Override the built-in packs. */
const USER_FILES = import.meta.glob('@/assets/textures/user/*.{jpg,jpeg,png,webp}', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
export const USER_PACKS: PackEntry[] = userPackEntries(USER_FILES);

/** Entry that is actually applied for a key/variant: user photos win over the built-in sets. */
export function effectivePackEntries(builtIn: PackEntry[] = TEXTURE_PACKS, user: PackEntry[] = USER_PACKS): Map<string, PackEntry> {
  const byId = new Map<string, PackEntry>();
  for (const e of [...builtIn, ...user]) byId.set(`${e.key}:${e.variant}`, e);
  return byId;
}

/** Every texture created by loadTexturePacks, so a later quality step can retune them (anisotropy) without a reload. */
const PACK_TEXTURES = new Set<THREE.Texture>();

/** Set anisotropy on every pack texture loaded so far (and on `extra`); no-op for values below 1. Re-uploads the textures. */
export function setPackAnisotropy(n: number, extra: Iterable<THREE.Texture> = []): number {
  if (!(n >= 1)) return 0;
  let count = 0;
  for (const t of [...PACK_TEXTURES, ...extra]) {
    if (t.anisotropy === n) continue;
    t.anisotropy = n;
    if (!canvasReleased(t)) t.needsUpdate = true; // a texture whose source was freed after upload must not be uploaded again
    count++;
  }
  return count;
}

/**
 * Phone tier: a photo map wider than `texSize` allows (1024 -> 512) is redrawn at the smaller size on a pooled scratch canvas
 * and replaced by a canvas texture that frees its pixels after upload; the full-size decoded image is released at once.
 */
export function shrinkPhotoTexture(t: THREE.Texture, q = textureTier(), kind: 'surface' | 'ground' = 'surface'): THREE.Texture {
  const im = t.image as (CanvasImageSource & { width: number; height: number; close?: () => void }) | undefined;
  if (q !== 'phone' || !im || !(im.width > 0) || typeof document === 'undefined') return t;
  const w = texSize(im.width, kind, q), h = texSize(im.height, kind, q);
  if (w >= im.width && h >= im.height) return t;
  const make = (cw: number, ch: number): HTMLCanvasElement => { const c = document.createElement('canvas'); c.width = cw; c.height = ch; return c; };
  const src = acquireScratch(make, im.width, im.height);
  const sctx = src.getContext('2d');
  if (!sctx) { releaseScratch(src); return t; }
  sctx.drawImage(im, 0, 0);
  const out = new THREE.CanvasTexture(downscaleCanvas(src, make, w, h));
  releaseScratch(src);
  out.wrapS = t.wrapS; out.wrapT = t.wrapT; out.colorSpace = t.colorSpace; out.anisotropy = t.anisotropy;
  releaseCanvasAfterUpload(out, true);
  t.dispose();
  if (typeof im.close === 'function') im.close();
  return out;
}

/** Photo sets of surfaces the player sees from above and close: the phone tier shrinks them less (texTier 'ground'). */
const GROUND_KEYS: ReadonlySet<string> = new Set(['sidewalk', 'asphalt', 'asphaltWorn', 'concrete', 'dirt', 'bluestone']);

/** Load every pack and hand the maps to the material library. Resolves to the number of entries applied. */
export async function loadTexturePacks(materials: MaterialLibrary, maxAnisotropy = 8, loader = new THREE.TextureLoader()): Promise<number> {
  const cache = new Map<string, Promise<THREE.Texture>>();
  const load = (url: string, srgb: boolean, kind: 'surface' | 'ground' = 'surface') => {
    let p = cache.get(url + srgb);
    if (!p) {
      p = loader.loadAsync(url).then((t0) => {
        t0.wrapS = t0.wrapT = THREE.RepeatWrapping;
        t0.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
        const t = shrinkPhotoTexture(t0, undefined, kind);
        t.wrapS = t.wrapT = THREE.RepeatWrapping;
        t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
        t.anisotropy = maxAnisotropy;
        if (!canvasReleased(t)) t.needsUpdate = true;
        PACK_TEXTURES.add(t);
        return t;
      });
      cache.set(url + srgb, p);
    }
    return p;
  };
  const byId = effectivePackEntries(); // user photos win
  const relief = wantsReliefMaps(); // phone: normal and roughness maps are neither requested nor kept (the files are never fetched)
  let n = 0;
  await Promise.all([...byId.values()].map(async (e) => {
    const [map, normalMap, roughnessMap] = await Promise.all([e.color ? load(e.color, true, GROUND_KEYS.has(e.key) ? 'ground' : 'surface') : undefined, e.normal && relief ? load(e.normal, false) : undefined, e.rough && relief ? load(e.rough, false) : undefined]);
    materials.overrideMaps(e.key, e.variant, { map, normalMap, roughnessMap, repeat: { x: e.repeat, y: e.repeat }, normalScale: e.normalScale });
    const m = materials.get(e.key, e.variant) as THREE.MeshStandardMaterial;
    if (e.roughness !== undefined) m.roughness = e.roughness;
    if (!relief && m.roughness >= 0.99) m.roughness = 0.85; // no roughness map on this tier: the same flat value TierDetail.FLAT_ROUGHNESS uses
    if (e.envMapIntensity !== undefined) m.envMapIntensity = e.envMapIntensity;
    if (e.tint) m.color.set(e.tint);
    m.needsUpdate = true;
    n++;
  }));
  // grime multiply on wall bases (masonry only), on top of the photo maps, the vertex AO and the hour grade
  const gu = grimeUrl();
  if (gu) {
    const grime = await load(gu, false).catch(() => null);
    if (grime) {
      for (const [k, v] of [['brickRed', 0], ['brickRed', 1], ['brickRed', 2], ['brickRed', 3], ['brickPainted', 0], ['brickPainted', 1], ['brownstone', 0], ['brownstone', 1], ['limestone', 0], ['stoop', 0]] as const) {
        patchWallGrime(materials.get(k, v) as THREE.MeshStandardMaterial, grime);
      }
    }
  }
  materials.finalizeFacadeSheet?.(); // optional: test doubles of the library have no sheet
  return n;
}
