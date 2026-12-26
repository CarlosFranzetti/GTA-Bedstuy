/** What each card turns into: the game's own builders, nothing drawn here by hand. */
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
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
import { LandmarkLayer } from '@/world/landmarks/layer';
import { LANDMARKS } from '@/world/landmarks/landmarks';
import { buildRealCloud, buildRealTrunk, realPartsFor, realScaleForDbh, treeMaterials } from '@/world/props/treeReal';
import { buildGeometries, signalRig, LIT, DARK } from '@/world/roadnet/propsReal';
import { CLUTTER_MODELS } from '@/world/props/clutter';
import anton from '../../../../public/fonts/Anton-Regular.woff2?inline';
import barlow from '../../../../public/fonts/BarlowCondensed-Bold.woff2?inline';
import type { VehicleType } from '@/world/types';

/** v: car type, cast id, landmark row ids joined by commas, or prop name; back: look at a place from behind */
export interface ModelRef { t: 'car' | 'cast' | 'street' | 'place' | 'prop' | 'file'; v: string; back?: boolean }
export interface Pick { label: string; options: string[]; value: number }
export interface Model {
  object: THREE.Object3D; centre: THREE.Vector3; radius: number;
  /** camera direction for the first view */
  from?: [number, number, number];
  /** which light: 'sheet' is the cast sheet's (people), 'street' the game's noon and night (places, props); none is the showroom */
  light?: 'sheet' | 'street';
  /** 1 fits the whole model in; less comes closer */
  fill?: number;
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
  return { object, centre: new THREE.Vector3(0, 0.9, 0), radius: 1.05, from: [-0.35, 0.12, -1], light: 'sheet', setNight: (night) => lib.setNight(night) };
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

// ---------------------------------------------------------------- places: the game's own landmark builders, no city round them
let fonts: Promise<unknown> | null = null;
const signFonts = (): Promise<unknown> => (fonts ??= Promise.all([new FontFace('Anton', `url(${anton})`), new FontFace('Barlow Condensed', `url(${barlow})`, { weight: '700' })].map(async (f) => document.fonts.add(await f.load()))).catch(() => {}));

async function place(ref: ModelRef, _picked: number[], renderer: THREE.WebGLRenderer): Promise<Model> {
  const lib = await materials(renderer);
  await signFonts();
  const rows = ref.v.split(',').map((id) => {
    const row = LANDMARKS.find((r) => r.id === id);
    if (!row) throw Error(`no place ${id}`);
    return row.entrances ? { ...row, entrances: row.entrances.slice(0, 1) } : row; // one subway stair, not one on every corner
  });
  const layer = new LandmarkLayer({ materials: lib, tier: 'high', rows, ranges: { near: 1e6, far: 0 } });
  layer.settle(0, 0, 0);
  const object = layer.root;
  const s = rows[0].site, side = ref.back ? -1 : 1;
  const flat = s.poly ? 0.75 : 0.36;
  // the site runs INTO the block along (nx, nz): the street is the other way
  const from: [number, number, number] = [-s.nx * side + s.fx * 0.45, ref.back ? 0.85 : flat, -s.nz * side + s.fz * 0.45];
  return { object, ...frame(object), from, fill: 1, light: 'street', setNight: (night) => lib.setNight(night), dispose: () => layer.dispose() };
}

// ---------------------------------------------------------------- street props
const SPECIES: Array<[string, string, number]> = [['plane', 'London plane', 1], ['locust', 'Honey locust', 2], ['broadleaf', 'Oak, linden or maple', 0], ['pear', 'Pear', 3], ['conifer', 'Dawn redwood', 9]];
const SIZES: Array<[string, number]> = [['Young', 6], ['Grown', 15], ['Old', 27]];
async function prop(ref: ModelRef, picked: number[], renderer: THREE.WebGLRenderer): Promise<Model> {
  const lib = await materials(renderer);
  const object = new THREE.Group(), own: Array<{ dispose(): void }> = [];
  const mesh = (g: THREE.BufferGeometry, m: THREE.Material): THREE.Mesh => { own.push(g); const x = new THREE.Mesh(g, m); object.add(x); return x; };
  const inst = (g: THREE.BufferGeometry, m: THREE.Material, list: THREE.Matrix4[]): THREE.InstancedMesh => {
    own.push(g);
    const x = new THREE.InstancedMesh(g, m, list.length); list.forEach((mm, i) => x.setMatrixAt(i, mm)); x.computeBoundingSphere(); x.computeBoundingBox(); object.add(x); return x;
  };
  let picks: Pick[] | undefined, night: ((n: boolean) => void) | undefined;
  const sp = SPECIES.findIndex(([id]) => id === ref.v);
  if (sp >= 0 || ref.v === 'trees') {
    const kind = ref.v === 'trees' ? picked[0] ?? 0 : sp, at = ref.v === 'trees' ? 1 : 0, size = picked[at] ?? 1, one = picked[at + 1] ?? 0;
    const mats = treeMaterials(lib, false), scale = realScaleForDbh(SIZES[size][1]);
    const parts = realPartsFor(SPECIES[kind][2], scale, [0.13, 0.47, 0.81][one], false);
    const base = new THREE.Matrix4().makeScale(scale, scale, scale);
    inst(buildRealTrunk(false), mats.trunk, [new THREE.Matrix4().makeScale(...parts.trunk).premultiply(base)]);
    inst(buildRealCloud(false), mats.leaves, parts.clouds.map(([x, y, z, r, sq]) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion(), new THREE.Vector3(r, r * sq, r)).premultiply(base)));
    picks = [{ label: 'Size', options: SIZES.map(([n]) => n), value: size }, { label: 'Tree', options: ['First', 'Second', 'Third'], value: one }];
    if (ref.v === 'trees') picks.unshift({ label: 'Kind', options: SPECIES.map(([, n]) => n), value: kind });
  } else if (ref.v === 'hydrant' || ref.v === 'bin' || ref.v === 'lamp') {
    const geo = buildGeometries('high');
    if (ref.v === 'hydrant') mesh(geo.hydrant, lib.get('hydrant'));
    else if (ref.v === 'bin') mesh(geo.trash, lib.get('trash'));
    else {
      mesh(geo.lamp, lib.get('metalDark'));
      const head = new THREE.MeshStandardMaterial({ color: '#3b3b3b', roughness: 0.5, metalness: 0.2, emissive: '#ffd9a0', emissiveIntensity: 0 });
      own.push(head); mesh(geo.lampHead, head);
      night = (n) => { head.emissiveIntensity = n ? 3 : 0; };
    }
  } else if (ref.v === 'signal') {
    const solid: THREE.BufferGeometry[] = [];
    const lamps = signalRig({ x: 0, z: 0, out: { x: 0, z: -1 }, roadSide: { x: 1, z: 0 }, reach: 4.2, cluster: '', group: 0 }, solid);
    for (const g of solid) mesh(g, lib.get('metalDark'));
    const phase = picked[0] ?? 0, glass = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }); own.push(glass);
    const x = inst(new THREE.CircleGeometry(1, 14), glass, lamps);
    x.userData.lamp = true;
    lamps.forEach((_, i) => x.setColorAt(i, i === phase ? LIT[(['red', 'yellow', 'green'] as const)[phase]] : i < 3 ? DARK[(['red', 'yellow', 'green'] as const)[i]] : i === 3 ? (phase === 2 ? DARK.hand : LIT.hand) : (phase === 2 ? LIT.walk : DARK.walk)));
    picks = [{ label: 'Light', options: ['Red', 'Yellow', 'Green'], value: phase }];
  } else {
    const paint = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, metalness: 0.12 }); own.push(paint);
    const one = picked[0] ?? 0, rng = new Rng(11 + one * 5);
    const make = ref.v === 'mailbox' ? CLUTTER_MODELS.mailbox() : ref.v === 'newsbox' ? CLUTTER_MODELS.newsbox(rng) : CLUTTER_MODELS.bikeRack(rng, 2);
    for (const g of make) mesh(g, paint);
    if (ref.v !== 'mailbox') picks = [{ label: 'Colours', options: ['First', 'Second', 'Third'], value: one }];
  }
  const f = frame(object);
  return { object, ...f, picks, fill: 1.2, from: ref.v === 'signal' ? [-0.3, 0.1, -1] : [-0.6, 0.25, -0.75], light: 'street', setNight: (n) => { lib.setNight(n); night?.(n); }, dispose: () => { for (const x of own) x.dispose(); } };
}

/** an open-licence model from its own file beside the page (open-models.mjs), sent only when asked for */
async function file(ref: ModelRef): Promise<Model> {
  const r = await fetch(`open-${ref.v}.glb`); if (!r.ok) throw Error(`open-${ref.v} ${r.status}`);
  const loader = new GLTFLoader();
  // pictures through <img>: the page may show a blob picture, but not every browser lets it fetch one
  loader.register((parser) => { parser.textureLoader = new THREE.TextureLoader(parser.options.manager) as never; return { name: 'plain-pictures' }; });
  const gltf = await loader.parseAsync(await r.arrayBuffer(), '');
  const object = new THREE.Group(); object.add(gltf.scene);
  const size = new THREE.Box3().setFromObject(object).getSize(new THREE.Vector3());
  if (size.x > size.z) gltf.scene.rotation.y = Math.PI / 2;
  return { object, ...frame(object), dispose: () => object.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh) return; m.geometry.dispose(); for (const x of Array.isArray(m.material) ? m.material : [m.material]) { (x as THREE.MeshStandardMaterial).map?.dispose(); x.dispose(); } }) };
}

export const MODELS: Record<ModelRef['t'], (ref: ModelRef, picked: number[], renderer: THREE.WebGLRenderer) => Promise<Model>> = { car, cast, street, place, prop, file };
