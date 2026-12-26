/**
 * RP-LOOKS: many looks from each realistic body. Every garment, the hair and the skin of a Rocketbox person are recoloured in the shader:
 * the picture divided by the mean colour of that garment gives the folds, stitching, pores and wear; the person's own colour goes under it.
 * One program for everybody, shared pictures and masks, a few numbers per person, no extra draw call.
 *
 * MASK (docs/swarm/tasks/RP-LOOKS.md): one RGB picture a texture, a class at each corner of the colour cube (`CLASSES`).
 * Colours come from our own wardrobe: a look is read from a `PedSpec`, which already went through the outfit and palette rules.
 */
import * as THREE from 'three';
import type { PedSpec } from '@/textures/painters/ped';
import { lstar, hsv, mute } from '@/textures/painters/pedMix';
import { bodyBuildOf, type PersonBuild } from './pedBodyTypes';
import { accessoryIdsFor, hatIdFor, type AccessoryId, type HatId } from './pedPieces';

export type V3 = [number, number, number];
/** in shader order; the bits are the mask's r, g, b */
export const CLASSES = ['skin', 'hair', 'top', 'layer', 'bottom', 'shoes', 'accent'] as const;
export type LookClass = typeof CLASSES[number];
export const MASK_RGB: Record<LookClass | 'keep', V3> = { keep: [0, 0, 0], skin: [1, 0, 0], hair: [1, 1, 0], top: [1, 0, 1], layer: [1, 1, 1], bottom: [0, 0, 1], shoes: [0, 1, 1], accent: [0, 1, 0] };

/** what each body's garments are made of: denim keeps to washes a denim picture can carry, leather and canvas shoes to theirs */
export type Cloth = 'denim' | 'twill' | 'shirt' | 'knit' | 'wool' | 'leather' | 'sneaker' | 'stripe';
export interface BodyMeta { /** came with something on the head */ ownHat?: boolean; /** fair and red hair never suit this face */ darkHair?: boolean;
  ref: Partial<Record<LookClass | 'headSkin', V3>>;
  cloth: Partial<Record<LookClass, Cloth>>;
  /** lightest and darkest skin (L*) this face carries without looking wrong */ skinL: [number, number];
  /** lightest hair (L*) the hair picture carries before its noise shows */ hairL?: number;
  /** hair stands off the skull (bob, ponytail): the piece fitter presses it down under a hat */ bigHair?: boolean;
}
const META: Record<string, Omit<BodyMeta, 'ref'>> = {
  Male_Adult_01: { cloth: { top: 'stripe', bottom: 'twill', shoes: 'sneaker' }, skinL: [30, 74], hairL: 56, bigHair: true },
  Female_Adult_01: { cloth: { top: 'shirt', bottom: 'denim', shoes: 'leather' }, skinL: [36, 76], bigHair: true },
  Male_Adult_08: { cloth: { top: 'shirt', bottom: 'twill', shoes: 'leather' }, skinL: [26, 74] },
  Female_Adult_05: { cloth: { layer: 'wool', top: 'shirt', bottom: 'denim', shoes: 'leather' }, skinL: [32, 74], hairL: 40, bigHair: true },
  Male_Adult_05: { cloth: { layer: 'twill', top: 'knit', bottom: 'twill', shoes: 'leather' }, skinL: [32, 74] },
  Female_Adult_03: { darkHair: true, cloth: { top: 'shirt', bottom: 'twill', shoes: 'leather' }, skinL: [28, 74], hairL: 36, bigHair: true },
  Male_Adult_12: { darkHair: true, cloth: { layer: 'denim', top: 'knit', bottom: 'denim', shoes: 'sneaker' }, skinL: [15, 58], hairL: 46 },
};

// ---------------------------------------------------------------- colour helpers
const toLin = (x: number): number => (x <= 0.04045 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4));
export const lin = (hex: string): V3 => { const n = parseInt(hex.replace('#', ''), 16) || 0; return [toLin(((n >> 16) & 255) / 255), toLin(((n >> 8) & 255) / 255), toLin((n & 255) / 255)]; };
const lum = (c: V3): number => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
const mix3 = (a: V3, b: V3, t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const h32 = (s: string): number => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } h ^= h >>> 15; h = Math.imul(h, 2246822507); h ^= h >>> 13; return h >>> 0; };
/** a stable number in [0,1) for a person and a purpose */
const roll = (seed: string, what: string): number => h32(`${seed}|${what}`) / 4294967296;
const pickOf = <T>(a: readonly T[], r: number): T => a[Math.min(a.length - 1, Math.floor(r * a.length))];

/**
 * Skin as people have it: measured-looking tones on one curve from very pale to very dark. Darker skin turns from pink to red-brown, and loses saturation again at the
 * dark end; the undertone (cool, neutral, olive or golden) moves it a little sideways. Hex colours are as a camera sees them in open shade.
 */
export const SKIN_TONES = ['#cfa184', '#c89a7c', '#c09172', '#b98a6c', '#a6795d', '#8f674f', '#7a5541', '#654536', '#51392d', '#412e26', '#332520'] as const;
/** the nearest tones of a spec's own skin colour, moved into the range the face can carry */
export function skinTone(hex: string, range: [number, number], seed: string): string {
  const L = Math.min(range[1], Math.max(range[0], lstar(hex) + (roll(seed, 'skinL') - 0.5) * 5));
  const T = SKIN_TONES.map((t) => [lstar(t), t] as const);
  let i = 0; while (i < T.length - 2 && T[i + 1][0] > L) i++;
  const t = Math.min(1, Math.max(0, (T[i][0] - L) / (T[i][0] - T[i + 1][0] || 1)));
  const a = rgb(T[i][1]), b = rgb(T[i + 1][1]), u = roll(seed, 'under') - 0.5;
  const c: V3 = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  return hexOf([c[0] * (1 + u * 0.05), c[1] * (1 - u * 0.03), c[2] * (1 - u * 0.12)]);
}
const rgb = (h: string): V3 => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const hexOf = (c: V3): string => `#${c.map((x) => Math.max(0, Math.min(255, Math.round(x))).toString(16).padStart(2, '0')).join('')}`;

const DENIM = ['#3a4a60', '#2c3646', '#5f7288', '#7c8c9c', '#23262c', '#55585e', '#4a5a6c', '#1c1d21'];
const LEATHER = ['#1d1a18', '#2e221b', '#4a3524', '#6a5138', '#3a2c28', '#141416'];
const SNEAKER = ['#cfccc4', '#1d1d20', '#8c8c8c', '#b8b2a4', '#3a4254', '#6a5a48', '#d8d6d0'];
/** what the wardrobe asked for, as cloth looks in daylight through the game's film curve: a flat swatch comes out louder on a photographed fold than on our painted one */
function street(c: string, keep: boolean): string {
  const [r, g, b] = rgb(c), y = 0.3 * r + 0.59 * g + 0.11 * b, k = keep ? 0.85 : 0.6, v = keep ? 0.9 : y > 150 ? 0.84 : 0.9;
  return hexOf([(y + (r - y) * k) * v, (y + (g - y) * k) * v, (y + (b - y) * k) * v]);
}

/** the colour a garment picture can take: what the wardrobe asked for, moved to what that cloth comes in */
function clothColour(asked: string, cloth: Cloth | undefined, seed: string, cls: string): string {
  const want = street(asked, roll(seed, 'accent') < 0.12 && (cls === 'top' || cls === 'layer'));
  if (cloth === 'denim') {
    const h = hsv(want), L = lstar(want), best = DENIM.map((c, i) => [Math.abs(lstar(c) - L) + (h[1] < 0.12 && hsv(c)[1] > 0.2 ? 8 : 0) + roll(seed, cls + i) * 14, c] as const).sort((a, b) => a[0] - b[0]);
    return best[0][1];
  }
  if (cloth === 'leather') { const L = lstar(want); return L < 45 ? want : pickOf(LEATHER, roll(seed, cls)); }
  if (cloth === 'sneaker') return roll(seed, cls + 's') < 0.45 ? pickOf(SNEAKER, roll(seed, cls)) : want;
  return want;
}

export interface RocketLook {
  seed: string;
  /** hex colours by class (absent: the picture's own) */ colour: Partial<Record<LookClass, string>>;
  /** 0 new to 1 worn: colours fade toward grey and the knees and elbows lighten */ wear: number;
  hat: HatId | null; accessories: AccessoryId[]; hatColour: string; gearColour: string; trimColour: string;
  build: PersonBuild; age: 'teen' | 'adult' | 'old' | 'kid';
}
const HAIR_YOUNG = ['#120e0c', '#1a1310', '#241812', '#33221a', '#171212'], HAIR_LIGHT = ['#4a3322', '#5e4430', '#7a5c3c', '#96774e', '#3a271c', '#6a3a22'], HAIR_GREY = ['#6e6a66', '#8c8884', '#aaa6a0', '#4c4844', '#c4c0ba'];

const OTHER_TOP = ['#6b2f33', '#2f4a3c', '#394a63', '#8a7a5c', '#4b4f56', '#a59a86', '#5c4634', '#7a868f', '#25272c', '#c9c3b5', '#5a5f45', '#8f5a3c', '#4a5f7e', '#6a5672', '#9a7b35'], OTHER_LEGS = ['#2a3346', '#1f2024', '#6f6350', '#8d8268', '#4a4d52', '#5f7288', '#4b4a38', '#3b2f28'];

/** the pieces this seat can fit to a photographic head today. Left out: anything that has to blend into skin (painted beards), helmets and caps of office, the cane (held things are RP-MOVE's) */
const HATS_OK: ReadonlySet<string> = new Set(['fitted', 'snapback', 'beanie', 'bucket', 'kufi', 'kippah', 'fedora', 'durag']);      // built but judged not good enough beside photographed cloth: hijab, headscarf, flatCap
const ACC_OK: ReadonlySet<string> = new Set(['glasses', 'sunglasses', 'headphones']);      // the backpack is a plain box: off

/** One person's look on one body: the wardrobe's colours for this spec, laid on the garments the body actually has. Deterministic. */
export function lookFor(meta: Pick<BodyMeta, 'cloth' | 'skinL' | 'hairL' | 'ownHat' | 'darkHair'>, spec: PedSpec, seed = spec.seed ?? spec.id, turn = 0): RocketLook {
  const age = spec.age ?? 'adult', has = (c: LookClass): boolean => !!meta.cloth[c], hatId = hatIdFor(spec), hat = !meta.ownHat && hatId && HATS_OK.has(hatId) ? hatId : null;
  const colour: Partial<Record<LookClass, string>> = {};
  colour.skin = skinTone(spec.skin, meta.skinL, seed);
  // hair: the spec's own if it has one, greyed with age; fair hair only on fair skin
  const skinL = lstar(spec.skin), r = roll(seed, 'hair');
  let hair = skinL < 58 || meta.darkHair ? pickOf(HAIR_YOUNG, r) : r < 0.45 ? pickOf(HAIR_YOUNG, r / 0.45) : pickOf(HAIR_LIGHT, (r - 0.45) / 0.55);
  if (age === 'old') hair = pickOf(HAIR_GREY, r); else if (age === 'adult' && roll(seed, 'greying') < 0.1) hair = HAIR_GREY[3];
  if (lstar(hair) > (meta.hairL ?? 80)) hair = shade(hair, (meta.hairL ?? 80));
  colour.hair = hair;
  // another day's clothes, for someone who would otherwise match a neighbour
  const outer = turn ? pickOf(age === 'old' ? OTHER_TOP.slice(0, 11) : OTHER_TOP, roll(seed, `top${turn}`)) : spec.top.color, legs = turn ? pickOf(OTHER_LEGS, roll(seed, `legs${turn}`)) : spec.bottom.color, under = spec.top.under ?? (lstar(outer) > 45 ? '#3a3f48' : '#b4b0a4');
  if (has('layer')) { colour.layer = clothColour(outer, meta.cloth.layer, seed, 'layer'); colour.top = clothColour(under, meta.cloth.top, seed, 'top'); }
  else colour.top = clothColour(outer, meta.cloth.top, seed, 'top');
  colour.bottom = clothColour(legs, meta.cloth.bottom, seed, 'bottom');
  colour.shoes = clothColour(spec.shoes.color, meta.cloth.shoes, seed, 'shoes');
  // the rules once more on the colours that were really used: a lightness step between top and trousers, one accent
  const over = colour.layer ?? colour.top!;
  if (Math.abs(lstar(over) - lstar(colour.bottom)) < 12) colour.bottom = clothColour(lstar(over) > 40 ? (roll(seed, 'gap') < 0.5 ? '#232b3b' : '#1f1e20') : '#8a7d64', meta.cloth.bottom, seed, 'bottom');
  if (colour.layer && Math.abs(lstar(colour.layer) - lstar(colour.top!)) < 10) colour.top = lstar(colour.layer) > 45 ? '#2c2f36' : '#a8a398';
  if (hsv(over)[1] > 0.35 && hsv(colour.shoes)[1] > 0.35 && lstar(colour.shoes) > 35) colour.shoes = mute(colour.shoes);
  return {
    seed, colour, wear: 0.15 + 0.6 * Math.pow(roll(seed, 'wear'), 1.5), hat, accessories: accessoryIdsFor(spec).filter((a) => ACC_OK.has(a)), hatColour: street(spec.hatColor, false), gearColour: street(spec.gearColor, false), trimColour: spec.hatTrim,
    build: bodyBuildOf(spec), age,
  };
}
function shade(hex: string, L: number): string { let c = hex; for (let i = 0; i < 12 && lstar(c) > L; i++) { const v = rgb(c); c = hexOf([v[0] * 0.92, v[1] * 0.92, v[2] * 0.92]); } return c; }

// ---------------------------------------------------------------- the shader
export interface LookUniforms { uRef: { value: THREE.Vector3[] }; uTgt: { value: THREE.Vector3[] }; uLk: { value: THREE.Vector3[] }; uMask: { value: THREE.Texture | null }; uHatC: { value: THREE.Vector3 }; uGearC: { value: THREE.Vector3 }; uTrimC: { value: THREE.Vector3 } }

/** per class: how much of the picture's own colour play survives, the exponent on its light and shade, the roughness */
export function response(cls: LookClass, ref: V3, tgt: V3, cloth?: Cloth): V3 {
  const up = Math.log2(Math.max(0.004, lum(tgt)) / Math.max(0.004, lum(ref)));      // stops the garment is lifted (+) or lowered (-)
  if (cls === 'skin') return [0.82, up < 0 ? 0.92 : 1 - 0.12 * Math.min(3, up), lum(tgt) < 0.1 ? 0.58 : 0.68];
  if (cls === 'hair') return [Math.max(...tgt) - Math.min(...tgt) < 0.25 * Math.max(...tgt) ? 0.08 : 0.5, up > 0 ? 1 / (1 + 0.28 * up) : 1, 0.7];
  const chroma = cloth === 'denim' ? 0.55 : cloth === 'stripe' ? 0.6 : 0.45, g = up > 0 ? 1 / (1 + 0.2 * up) : 1 - 0.03 * Math.max(-4, up) * 0;
  return [chroma, g, cls === 'shoes' ? (cloth === 'leather' ? 0.55 : 0.8) : cloth === 'denim' ? 0.9 : 0.93];
}

const FRAG_HEAD = /* glsl */`
uniform sampler2D uMask; uniform vec3 uRef[7]; uniform vec3 uTgt[7]; uniform vec3 uLk[7]; uniform vec3 uHatC; uniform vec3 uGearC; uniform vec3 uTrimC;
varying vec4 vPiece; varying vec3 vRest; float rkRough = 0.9;
float rkHash(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float rkNoise(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(rkHash(i), rkHash(i + vec3(1,0,0)), f.x), mix(rkHash(i + vec3(0,1,0)), rkHash(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(rkHash(i + vec3(0,0,1)), rkHash(i + vec3(1,0,1)), f.x), mix(rkHash(i + vec3(0,1,1)), rkHash(i + vec3(1,1,1)), f.x), f.y), f.z); }
vec3 rkLook(vec3 tex, vec3 m) {
  vec3 n = 1.0 - m; float w[7];
  w[0] = m.r * n.g * n.b; w[1] = m.r * m.g * n.b; w[2] = m.r * n.g * m.b; w[3] = m.r * m.g * m.b; w[4] = n.r * n.g * m.b; w[5] = n.r * m.g * m.b; w[6] = n.r * m.g * n.b;
  vec3 outc = tex * 0.72 * (n.r * n.g * n.b); rkRough = 0.6 * (n.r * n.g * n.b);
  for (int i = 0; i < 7; i++) {
    vec3 q = tex / uRef[i]; q /= 1.0 + 0.16 * max(0.0, max(q.r, max(q.g, q.b)) - 1.5);      /* a stray pale texel in dark hair is not a light */
    float l = dot(q, vec3(0.2126, 0.7152, 0.0722));
    q = pow(max(mix(vec3(l), q, uLk[i].x), vec3(0.003)), vec3(uLk[i].y));
    vec3 c = uTgt[i] * q; c = c / (1.0 + max(0.0, max(c.r, max(c.g, c.b)) - 0.8));      // highlights of a lifted garment roll off, they do not clip
    outc += w[i] * c; rkRough += w[i] * uLk[i].z;
  }
  return outc;
}
/* a sewn piece has no photograph: weave, slubs and soft folds in rest space keep it from reading as plastic */
vec3 rkPiece(vec4 p, vec3 x) {
  float k = p.a * 4.0; vec3 base = k < 1.5 ? uHatC : k < 2.5 ? uGearC : k < 3.5 ? vec3(0.9) : uTrimC;
  float fold = rkNoise(x * vec3(26.0, 14.0, 26.0)) * 0.6 + rkNoise(x * vec3(70.0, 48.0, 70.0)) * 0.4;
  float weave = rkNoise(x * vec3(900.0, 900.0, 900.0));
  rkRough = k > 2.5 && k < 3.5 ? 0.35 : 0.95;
  return k > 2.5 && k < 3.5 ? base * p.rgb : base * p.rgb * (0.72 + 0.42 * fold) * (0.86 + 0.28 * weave);
}
`;

let program = 0;
/** Turns a material into a look material (once); the uniforms are its own, the program and the textures are shared by everybody. */
export function lookMaterial(src: THREE.MeshStandardMaterial, mask: THREE.Texture | null): THREE.MeshStandardMaterial {
  const m = src.clone(); m.map = src.map; m.envMapIntensity = src.envMapIntensity; m.vertexColors = false;
  const v = (): THREE.Vector3[] => CLASSES.map(() => new THREE.Vector3(1, 1, 1));
  const u: LookUniforms = { uRef: { value: v() }, uTgt: { value: v() }, uLk: { value: v().map(() => new THREE.Vector3(1, 1, 0.9)) }, uMask: { value: mask }, uHatC: { value: new THREE.Vector3(0.05, 0.05, 0.05) }, uGearC: { value: new THREE.Vector3(0.05, 0.05, 0.05) }, uTrimC: { value: new THREE.Vector3(0.05, 0.05, 0.05) } };
  m.userData.look = u; program++;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aPiece; varying vec4 vPiece; varying vec3 vRest;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvPiece = aPiece; vRest = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${FRAG_HEAD}`)
      .replace('#include <map_fragment>', 'if (vPiece.a > 0.12) { diffuseColor.rgb = rkPiece(vPiece, vRest); } else { vec4 rkT = texture2D(map, vMapUv); diffuseColor.a *= rkT.a; diffuseColor.rgb = rkLook(rkT.rgb, texture2D(uMask, vMapUv).rgb); }')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = rkRough;');
  };
  m.customProgramCacheKey = () => 'rocket-look-1';
  return m;
}
export const lookMaterialsMade = (): number => program;

/** Writes one person's colours into a look material. `part` says which picture it holds: the head's skin has its own mean colour. */
export function setLook(m: THREE.MeshStandardMaterial, meta: BodyMeta, look: RocketLook, part: 'head' | 'body' | 'all' = 'all'): void {
  const u = m.userData.look as LookUniforms;
  CLASSES.forEach((c, i) => {
    const ref = (c === 'skin' && part === 'head' ? meta.ref.headSkin : undefined) ?? meta.ref[c] ?? [0.2, 0.2, 0.2];
    const want = meta.ref[c] || c === 'skin' ? look.colour[c] : undefined;      // a garment without a mean colour keeps its picture
    let tgt = want ? lin(want) : ref;
    if (want && c !== 'skin' && c !== 'hair' && c !== 'shoes') { const l = lum(tgt), w = look.wear; tgt = mix3(tgt, [l + 0.02, l + 0.02, l + 0.018], 0.25 * w); }      // washed many times
    // hair reads darker than a flat swatch of the same colour because the strands shade each other: the swatch is the light on the strands
    if (c === 'hair') tgt = mix3(tgt, [0, 0, 0], 0.12);
    const k = want ? response(c, ref, tgt, meta.cloth[c]) : [1, 1, 0.9] as V3;
    u.uRef.value[i].set(Math.max(0.003, ref[0]), Math.max(0.003, ref[1]), Math.max(0.003, ref[2])); u.uTgt.value[i].set(...tgt); u.uLk.value[i].set(...k);
  });
  u.uHatC.value.set(...lin(look.hatColour)); u.uGearC.value.set(...lin(look.gearColour)); u.uTrimC.value.set(...lin(look.trimColour));
}

// ---------------------------------------------------------------- loading
const metas = new Map<string, BodyMeta>(), masks = new Map<string, THREE.Texture>();
/** Loads means and masks for the named bodies. A body without either still works: it keeps its own colours (`metaOf` returns null). */
export async function loadLooks(names: readonly string[], files: readonly string[], base = `${import.meta.env.BASE_URL ?? '/'}rocketlooks/`): Promise<number> {
  const res = await fetch(`${base}looks.json`); if (!res.ok) return 0;
  const refs = (await res.json()) as Record<string, BodyMeta['ref']>, tl = new THREE.TextureLoader();
  await Promise.all(names.map(async (n, i) => {
    if (!refs[n]) return;
    registerLook(n, refs[n], META[n]);
    for (const part of ['body', 'head'] as const) {
      const t = await tl.loadAsync(`${base}${files[i].replace(/\.glb$/, '')}-${part}.png`);
      t.flipY = false; t.colorSpace = THREE.NoColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; masks.set(`${n}:${part}`, t);
    }
  }));
  return metas.size;
}
/** for bodies whose data comes from somewhere else (RP-CAST's own files) */
/** one entry of RP-CAST's index, version 2 (docs/swarm/tasks/RP-CAST.md): the masks and mean colours come with the person */
export interface CastEntry { name: string; v?: number; mask?: string; tone?: string; tags?: string[]; skin?: number[]; mean?: Record<string, number[]> }
const TONE: Record<string, [number, number]> = { deep: [26, 50], brown: [30, 60], tan: [38, 72], light: [50, 78] };
export async function loadCastLooks(entries: readonly CastEntry[], base = `${import.meta.env.BASE_URL ?? '/'}rocket/`, material = 'person'): Promise<number> {
  let n = 0;
  for (const e of entries) {
    if (e.v !== 2 || !e.mask || !e.mean) continue;
    const img = await new THREE.ImageLoader().loadAsync(base + e.mask), c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
    const x = c.getContext('2d', { willReadFrequently: true })!; x.drawImage(img, 0, 0); registerCast(e, x.getImageData(0, 0, c.width, c.height).data, c.width, c.height, 4, material); c.width = c.height = 0; n++;
  }
  return n;
}
/** the same from pixels already read */
export function registerCast(e: CastEntry, grey: ArrayLike<number>, w: number, h: number, stride = 1, material = 'person'): void {
  const ref: BodyMeta['ref'] = {}, m = e.mean ?? {}; for (const [i, r] of ['skin', 'hair', 'top', 'layer', 'bottom', 'shoes', 'hat'].entries()) { const v = r === 'skin' ? e.skin ?? m.skin : m[r]; if (v) ref[REGIONS[i + 1] as LookClass] = [v[0], v[1], v[2]]; }
  // uniforms keep the clothes they came in: only skin and hair change on a cook, a medic or an officer
  if (e.tags?.some((t) => ['cook', 'medic', 'police', 'fire', 'uniform'].includes(t))) for (const k of ['top', 'layer', 'bottom'] as const) delete ref[k];
  registerLook(e.name, ref); const meta = metas.get(e.name)!; meta.ownHat = !!m.hat; meta.skinL = TONE[e.tone ?? 'tan'] ?? TONE.tan; registerMask(e.name, material, cubeMask(grey, w, h, stride));
}
export function registerLook(name: string, ref: BodyMeta['ref'], about?: Omit<BodyMeta, 'ref'>): void {
  const cloth: BodyMeta['cloth'] = {}; for (const c of CLASSES) if (ref[c] && c !== 'skin' && c !== 'hair') cloth[c] = c === 'shoes' ? 'leather' : 'twill';
  metas.set(name, { ref, cloth, skinL: [28, 74], ...about });
}
/** RP-CAST's masks are one grey number a region (value = region x 36: keep skin hair top layer bottom shoes hat); this turns them into the cube form, which can be filtered smoothly */
export const REGIONS: ReadonlyArray<LookClass | 'keep'> = ['keep', 'skin', 'hair', 'top', 'layer', 'bottom', 'shoes', 'accent'];
export function cubeMask(grey: ArrayLike<number>, w: number, h: number, stride = 1): THREE.DataTexture {
  const d = new Uint8Array(w * h * 4);
  for (let i = 0; i < w * h; i++) { const c = MASK_RGB[REGIONS[Math.min(7, Math.round(grey[i * stride] / 36))]]; d[i * 4] = c[0] * 255; d[i * 4 + 1] = c[1] * 255; d[i * 4 + 2] = c[2] * 255; d[i * 4 + 3] = 255; }
  const t = new THREE.DataTexture(d, w, h, THREE.RGBAFormat); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.flipY = false; t.needsUpdate = true; return t;
}
export const registerMask = (name: string, part: string, t: THREE.Texture): void => { masks.set(`${name}:${part}`, t); };
/** RP-LITE: the body is being let go: its mask leaves the card (it is read again if the body comes back) */
export function forgetLook(name: string): void { for (const [k, t] of masks) if (k.startsWith(`${name}:`)) { t.dispose(); masks.delete(k); } metas.delete(name); }
export const metaOf = (name: string): BodyMeta | null => metas.get(name) ?? null;
export const maskOf = (name: string, part: string): THREE.Texture | null => masks.get(`${name}:${part}`) ?? null;

// ---------------------------------------------------------------- no two alike in view
export interface Seen { body: string; over: V3; legs: V3; hat: string | null; x: number; z: number; key: object }
/** what the eye remembers of a person across the street: the body, and the rough colours of the outer garment and the trousers, and what is on the head */
export function signature(look: RocketLook): string {
  const q = (h: string | undefined): string => { if (!h) return '-'; const [hue, s] = hsv(h); return `${Math.round(lstar(h) / 14)}${s < 0.15 ? 'n' : Math.round(hue / 45)}`; };
  return `${q(look.colour.layer ?? look.colour.top)}/${q(look.colour.bottom)}/${look.hat ?? '-'}`;
}
const cieLab = (h = '#808080'): V3 => { const f = rgb(h).map((v) => Math.pow(v / 255, 2.2)), k = Math.cbrt, X = k((0.4124 * f[0] + 0.3576 * f[1] + 0.1805 * f[2]) / 0.95), Y = k(0.2126 * f[0] + 0.7152 * f[1] + 0.0722 * f[2]), Z = k((0.0193 * f[0] + 0.1192 * f[1] + 0.9505 * f[2]) / 1.089); return [116 * Y - 16, 500 * (X - Y), 200 * (Y - Z)]; };
/** Keeps who is about and chooses a body and look unlike anyone within `radius`. The same body may stand in one view only in clearly different clothes and never within `close`. */
export class LookPicker {
  private seen: Seen[] = [];
  constructor(readonly radius = 45, readonly close = 14) {}
  add(key: object, body: string, look: RocketLook, x: number, z: number): void { this.remove(key); this.seen.push({ key, body, over: cieLab(look.colour.layer ?? look.colour.top), legs: cieLab(look.colour.bottom), hat: look.hat, x, z }); }
  move(key: object, x: number, z: number): void { const s = this.seen.find((e) => e.key === key); if (s) { s.x = x; s.z = z; } }
  remove(key: object): void { const i = this.seen.findIndex((e) => e.key === key); if (i >= 0) this.seen.splice(i, 1); }
  get size(): number { return this.seen.length; }
  /** how much a candidate looks like someone near: 0 nobody */
  clash(body: string, look: RocketLook, x: number, z: number): number {
    let c = 0; const a = cieLab(look.colour.layer ?? look.colour.top), b = cieLab(look.colour.bottom), h = look.hat, like = (p: V3, q: V3): number => Math.max(0, 1 - Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) / 24);
    for (const s of this.seen) {
      const d = Math.hypot(s.x - x, s.z - z); if (d > this.radius) continue;
      const same = 1.5 * like(a, s.over) + 0.7 * like(b, s.legs) + (h && h === s.hat ? 0.6 : 0) + (s.body === body ? 3 * like(a, s.over) * like(b, s.legs) : 0), near = 1 - 0.6 * (d / this.radius);
      c += near * (s.body === body ? 1 + (d < this.close ? 3 : 0) + same * 3 : same * 0.35);
    }
    return c;
  }
  /** the least alike of the candidates; the first that clashes with nobody wins, so the crowd's own draw is kept when it can be */
  choose<T extends { body: string; look: RocketLook }>(candidates: readonly T[], x: number, z: number): T {
    let best = candidates[0], bc = Infinity;
    for (const c of candidates) { const k = this.clash(c.body, c.look, x, z); if (k < bc) { bc = k; best = c; } if (k < 1e-6) break; }
    return best;
  }
}
