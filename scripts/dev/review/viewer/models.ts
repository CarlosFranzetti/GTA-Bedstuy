/** What each card turns into: the game's own builders, nothing drawn here by hand. */
import * as THREE from 'three';
import { Rng } from '@/core/Rng';
import { MaterialLibrary } from '@/textures/MaterialLibrary';
import { loadTexturePacks } from '@/textures/packs';
import { setTextureTier } from '@/textures/texTier';
import { buildCarModel } from '@/entities/models/carModel';
import { lookFor, PALETTES } from '@/entities/models/carLook';
import { VEHICLE_SPECS } from '@/entities/Vehicle';
import { buildPerson, parseShape, registerShape } from '@/entities/models/pedMesh';
import { setPeopleMode } from '@/textures/painters/pedMode';
import { registerSpec, type PedSpec } from '@/textures/painters/ped';
import { composeSpec } from '@/textures/painters/pedWardrobe';
import { castSpec, outfitOf } from '@/game/story/cast/specs';
import { castMember } from '@/game/story/cast/cast';
import { OUTFIT_KEYS, type CastId } from '@/game/story/cast/types';
import { assignVoice } from '@/audio/voice/peds/assign';
import type { VehicleType } from '@/world/types';

export interface ModelRef { t: 'car' | 'cast' | 'street'; v: string }
export interface Pick { label: string; options: string[]; value: number }
export interface Model {
  object: THREE.Object3D; centre: THREE.Vector3; radius: number;
  /** camera direction for the first view */
  from?: [number, number, number];
  picks?: Pick[];
  /** the deck card whose clips this one speaks with, or none */
  voice?: { card?: string; rate?: number; about?: string; none?: string };
  setNight?(night: boolean): void;
  dispose?(): void;
}

setTextureTier(matchMedia('(pointer: coarse)').matches ? 'medium' : 'high'); // 'phone' and 'low' empty the canvases the texture view reads

let lib: Promise<MaterialLibrary> | null = null;
function materials(renderer: THREE.WebGLRenderer): Promise<MaterialLibrary> {
  return (lib ??= (async () => {
    const m = new MaterialLibrary(new Rng(7), undefined, { maxAnisotropy: Math.min(8, renderer.capabilities.getMaxAnisotropy()) });
    m.carPaintDetail();
    await loadTexturePacks(m).catch(() => 0);
    return m;
  })());
}

/** centre and radius of what is visible */
function frame(object: THREE.Object3D): { centre: THREE.Vector3; radius: number } {
  object.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(object), size = box.getSize(new THREE.Vector3());
  return { centre: box.getCenter(new THREE.Vector3()), radius: Math.max(0.4, size.length() / 2) };
}

async function car(ref: ModelRef, picked: number[], renderer: THREE.WebGLRenderer): Promise<Model> {
  const lib = await materials(renderer);
  const type = ref.v as VehicleType, paints = PALETTES[type];
  const own = paints.findIndex((p) => p.color.toLowerCase() === VEHICLE_SPECS[type].color.toLowerCase());
  const value = picked[0] ?? Math.max(0, own), color = paints[value].color;
  const spec = { ...VEHICLE_SPECS[type], color };
  const m = buildCarModel(type, spec, lib, 1, undefined, false, lookFor(type, color, 1), 1);
  const object = new THREE.Group(); object.add(m.group);
  return {
    object, ...frame(object),
    picks: paints.length > 1 ? [{ label: 'Paint', options: paints.map((p) => p.name), value }] : undefined,
    setNight: (night) => { lib.setNight(night); for (const x of [...m.headlights, ...m.taillights]) (x.material as THREE.MeshStandardMaterial).emissiveIntensity = night ? 1.6 : 0; },
  };
}

let shapes: Promise<void> | null = null;
/** the people's body shapes, packed by build.mjs: 4 bytes of index length, a JSON index [name, length], then the files */
function loadShapes(): Promise<void> {
  return (shapes ??= (async () => {
    const r = await fetch('viewer-people.bin'); if (!r.ok) throw Error(`people ${r.status}`);
    const buf = await r.arrayBuffer(), n = new DataView(buf).getUint32(0, true);
    const index = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))) as Array<[string, number]>;
    let at = 4 + n;
    for (const [, len] of index) { registerShape(await parseShape(buf.slice(at, at + len))); at += len; }
    setPeopleMode('skin');
  })().catch((e) => { shapes = null; throw e; }));
}

async function person(spec: PedSpec, seed: number, renderer: THREE.WebGLRenderer): Promise<Omit<Model, 'picks' | 'voice'>> {
  const lib = await materials(renderer);
  await loadShapes();
  const m = buildPerson(lib, new Rng(seed), { variant: registerSpec(spec) });
  const splay = (m.group.userData.splay as number | undefined) ?? 0;
  m.arms[0].rotation.z = -splay; m.arms[1].rotation.z = splay;
  const lod = m.group.getObjectByName('pedLod') as THREE.LOD | undefined;
  if (lod) { lod.update = () => {}; const top = Math.max(0, lod.levels.findIndex((l) => l.object.name === 'body')); lod.levels.forEach((l, k) => { l.object.visible = k === top; }); }
  const object = new THREE.Group(); object.add(m.group);
  object.updateMatrixWorld(true);
  return { object, centre: new THREE.Vector3(0, 0.9, 0), radius: 1.05, from: [-0.35, 0.12, -1], setNight: (night) => lib.setNight(night) };
}

const WEAR: Record<string, string> = { day: 'Day clothes', night: 'Night clothes', gig: 'Gig clothes' };
/** the ten story characters, in the order of the cast sheet (cards person:1 to person:10) */
async function cast(ref: ModelRef, picked: number[], renderer: THREE.WebGLRenderer): Promise<Model> {
  const id = ref.v as CastId, m = castMember(id)!;
  const keys = OUTFIT_KEYS.filter((k) => outfitOf(m, k).key === k);
  const value = picked[0] ?? 0;
  const base = await person(castSpec(id, keys[value]), 3 + Object.keys(WEAR).length, renderer);
  return {
    ...base,
    picks: [{ label: 'Outfit', options: keys.map((k) => `${m.outfits[k]!.label} (${WEAR[k] ?? k})`), value }],
    voice: { none: `${m.full}. No voice yet: this character's lines are text only.` },
  };
}

/** eight passers-by as the game would mix them; each gets the street voice its sex and age would give it */
const STREET = [
  ['Young woman', 'f', 'teen', 'la'], ['Young man', 'm', 'teen', 'ba'], ['Woman', 'f', 'adult', 'ba'], ['Man', 'm', 'adult', 'wh'],
  ['Woman', 'f', 'adult', 'sa'], ['Man', 'm', 'adult', 'me'], ['Older woman', 'f', 'old', 'wh'], ['Older man', 'm', 'old', 'ba'],
] as const;
async function street(_ref: ModelRef, picked: number[], renderer: THREE.WebGLRenderer): Promise<Model> {
  const who = picked[0] ?? 0, look = picked[1] ?? 0;
  const [, sex, age, group] = STREET[who];
  const seed = 1009 + who * 97 + look * 7919;
  const spec = { ...composeSpec(seed, { group, sex, age }), id: `viewer-street-${who}-${look}` };
  const base = await person(spec, seed, renderer);
  const v = assignVoice({ seed: 1009 + who * 97, gender: sex, age: age === 'teen' ? 'young' : age === 'old' ? 'elder' : 'adult' });
  const n = Number(v.group.id.slice(1)) + 1;
  return {
    ...base,
    picks: [{ label: 'Person', options: STREET.map(([name], i) => `${i + 1}. ${name}`), value: who }, { label: 'Clothes', options: ['Look 1', 'Look 2', 'Look 3', 'Look 4'], value: look }],
    voice: { card: `street:${v.group.id}`, rate: v.rateMul, about: `Street voice ${n} of 12, given by sex and age.` },
  };
}

export const MODELS: Record<ModelRef['t'], (ref: ModelRef, picked: number[], renderer: THREE.WebGLRenderer) => Promise<Model>> = { car, cast, street };
