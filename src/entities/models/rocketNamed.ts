/**
 * RP-NAMED: our own people on the realistic bodies. One function, `personFor`, turns one of our specs (sex, age, build, skin, outfit, hair, hat,
 * seed) into a body from the set plus a look for it; named people have a FIXED body, skin, hair and hat in `NAMED`, so they are the same person in
 * every picture and only their clothes' colours follow the outfit. `enableRocketNamed` hangs it on `personSwap` (pedMesh), which every builder of
 * our own people goes through: the player, Pedro and the story cast, officers, shopkeepers, room people, children and elders in the crowd.
 * Someone the set cannot show without changing who they are keeps our body (`personFor` returns null): teenagers, the Hasidic neighbours.
 * Loaded by dynamic import behind `?rocket=1` only. Clothes are tinted pictures with no lettering; an officer is a plain dark uniform.
 */
import { CAMEO_ON, FRIENDS_ON } from './cameoOn';
import { cameoLooks, wearOutfit, type NightPicture } from './cameoOutfit';
import * as THREE from 'three';
import { PED_SPECS, type PedSpec } from '@/textures/painters/ped';
import { lstar } from '@/textures/painters/pedMix';
import { bodyBuildOf } from './pedBodyTypes';
import { accessoryIdsFor, hatIdFor, type AccessoryId, type HatId } from './pedPieces';
import { PedLod } from './pedBodyHi';
import { personSwap } from './pedMesh';
import { pedVariantIndex } from '@/textures/painters/ped';
import { getPlayerLook } from '@/textures/painters/pedRoster';
import type { PedModel } from './pedBody';
import { buildRocketPerson, rocketCount, rocketOptions, rocketTemplate, type RocketTemplate } from './rocketPeople';
import { lookFor, loadCastLooks, metaOf, type CastEntry, type RocketLook } from './rocketLooks';
import { buildKey, buildShapeOf, dressRocket, SOURCE_BMI, type RocketDress } from './rocketBuild';
import { BentHands, bindJoints, sourceOf } from './rocketDress';
import { ROCKET_HATS } from './rocketHats';
import { wearUniform } from './rocketUniform';
import { RocketHands, type HandShapes } from './rocketHands';
import type { RocketEntry } from './rocketFormat';

/** A fixed person. `skin` and `hair` are hex colours; absent means the picture's own. `hat: null` means never add one. */
export interface Named { body: string; skin?: string; hair?: string; hat?: HatId | null; acc?: AccessoryId[]; /** 0 new to 1 faded and rubbed */ wear?: number; note: string }

/**
 * THE CAST. Keys are a spec's `seed ?? id`. One body each. Every one is an invented adult and none is meant to resemble a real person (except
 * `cameo-mcbibbims`, a cameo) or a game's character. Where the set has no face of a person's heritage the note says so.
 */
export const NAMED: Readonly<Record<string, Named>> = {
  'cast-pedro': { body: 'Male_Adult_04', note: 'Colombian DJ, early thirties: short curls and beard, brown skin as photographed' },
  'cast-lana': { body: 'Female_Adult_01', acc: [], note: 'fair hair as photographed, her outfit colours; the hair is long and tied back, not the platinum bob of the old body' },
  'cast-adele': { body: 'East_Female_02', acc: ['glasses'], note: 'Filipino-American nurse: glasses; the face is an East Asian woman of the set, as photographed' },
  'cast-stavros': { body: 'Business_Male_07', skin: '#c89472', note: 'promoter: big, bald, blazer and tie' },
  'cast-akira': { body: 'East_Male_01', acc: ['glasses'], note: 'Japanese-American: glasses; face as photographed' },
  'cast-clem': { body: 'Elder_Male_02', hat: null, note: 'sixty-one: an aged body with a deep face, the grey is in the picture, bareheaded' },
  'cast-kyle': { body: 'Male_Adult_20', skin: '#d8a888', note: 'money at the bar' },
  'cast-margo': { body: 'Female_Party_02', note: 'bartender, natural hair' },
  'cast-remy': { body: 'Male_Adult_12', acc: ['headphones'], note: 'sound engineer, deep skin as photographed, headphones' },
  'cast-hollis': { body: 'Male_Adult_17', note: 'sixty-six, his own dark cap; no brown elder in the set' },
  odette: { body: 'Elder_Female_02', acc: ['glasses'], note: 'record shop owner, 71: an aged body, the grey is in the picture, glasses; no locs on a woman in the set' },
  dj: { body: 'Male_Adult_18', note: 'resident DJ, deep skin as photographed, hood up' },
  mohammed: { body: 'Wood_Male_01', note: 'bodega owner, Bangladeshi-born: work shirt, his own cap' },
  // a cameo, only with CAMEO_ON (cameoOn.ts); his files are outside public/: see vite.config.ts
  ...(CAMEO_ON ? { 'cameo-mcbibbims': { body: 'McBibbims_Male', hat: null, acc: [], note: 'MCBIBBIMS: a cameo; hat, glasses and coat are part of the baked body (scripts/rocketbox-mcbibbims.mjs)' } } : {}),
  // FRIENDS1: two more cameos, only with FRIENDS_ON; their files are in cameo/ too
  ...(FRIENDS_ON ? {
    'cameo-losfiesta': { body: 'LosFiesta_Male', hat: null, acc: [], note: 'a cameo; clothes are part of the baked body (scripts/rocketbox-losfiesta.mjs)' },
    'cameo-berserker': { body: 'Berserker_Male', hat: null, acc: [], note: 'a cameo; clothes are part of the baked body (scripts/rocketbox-berserker.mjs)' },
  } : {}),
};

/**
 * The player who is not one of the cast has one body per background, the same in every outfit (the shop's clothes change the colours only).
 */
export const PLAYER_BODY: Readonly<Record<string, string>> = {
  ba: 'Male_Adult_12', ca: 'Sports_Male_03', la: 'Male_Adult_04', wh: 'Male_Adult_20', ea: 'Male_Adult_10', sa: 'Male_Adult_17', me: 'Male_Adult_17', mx: 'Business_Male_05',
};

/** bodies an officer may wear: a shirt, jacket or tunic with trousers and a plain head. The uniform itself is rocketUniform.ts. */
export const OFFICER_BODIES: readonly string[] = ['Male_Adult_08', 'Male_Adult_12', 'Medical_Female_01'];
export const UNIFORM = '#1a2238', UNIFORM_LEG = '#161c2e', UNIFORM_SHOE = '#101012';

/** what the picker needs to know of a body; `RocketEntry` of the index carries all of it */
export type Body = Pick<RocketEntry, 'name' | 'height' | 'sex' | 'age' | 'build' | 'tone' | 'tags'>;
const TONE_L: Record<string, number> = { deep: 32, brown: 45, tan: 58, light: 68 };
const h32 = (s: string): number => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } h ^= h >>> 15; h = Math.imul(h, 2246822507); h ^= h >>> 13; return h >>> 0; };
const roll = (s: string): number => h32(s) / 4294967296;

/** a named person's own clothes colour: a flat swatch comes out loud on a photographed fold, so a little grey and a little darker */
function calm(hex: string): string {
  const n = parseInt(hex.slice(1), 16) || 0, r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255, y = 0.3 * r + 0.59 * g + 0.11 * b;
  return `#${[r, g, b].map((v) => Math.round((y + (v - y) * 0.82) * 0.92).toString(16).padStart(2, '0')).join('')}`;
}

/** bodies kept for named people and never dealt to strangers, so nobody on the street is Pedro's double */
const RESERVED = new Set(['Male_Adult_12', 'Female_Adult_01', 'Elder_Female_02', 'Elder_Male_02', 'East_Male_01', 'East_Female_02', ...(CAMEO_ON ? ['McBibbims_Male'] : []), ...(FRIENDS_ON ? ['LosFiesta_Male', 'Berserker_Male'] : [])]);
/** clothes that say a job or a faith: only for someone whose spec says the same */
const ONLY: Record<string, (s: PedSpec) => boolean> = {
  cameo: () => false, dressed: () => false, hasidic: () => false, cook: () => false, medic: (s) => s.top.kind === 'uniform' && s.role !== 'cop', hardhat: () => false, toolbelt: () => false,
  hijab: (s) => s.hat === 'hijab', kufi: (s) => s.hat === 'kufi' || s.hat === 'skullcap' as PedSpec['hat'], party: (s) => s.bottom.kind === 'skirt' && (s.age ?? 'adult') === 'adult',
};

/** how badly a body suits a stranger: smaller is better */
function misfit(b: Body, s: PedSpec): number {
  const tags = b.tags ?? [];
  for (const [t, ok] of Object.entries(ONLY)) if (tags.includes(t) && !ok(s)) return Infinity;
  if (s.hat === 'hijab' && !tags.includes('hijab')) return Infinity;      // a covered head stays covered, on a body photographed that way (or our own)
  let d = Math.abs(lstar(s.skin) - (TONE_L[b.tone ?? 'tan'] ?? 55)) / 22;
  const skirt = s.bottom.kind === 'skirt', smart = /blazer|suit|overcoat|dress/.test(`${s.top.kind} ${s.id}`);
  if (skirt !== (tags.includes('skirt') || tags.includes('dress'))) d += skirt ? 0.8 : 1.6;
  if (smart !== (tags.includes('suit') || tags.includes('smart') || tags.includes('office') || tags.includes('blazer'))) d += 0.9;
  if (/hoodie/.test(s.top.kind) && !(tags.includes('hoodie') || tags.includes('hood'))) d += 0.4;
  const big = s.build === 'stocky', heavy = b.build === 'heavy' || b.build === 'stocky';
  if (big !== heavy) d += 0.5;
  return d;
}

/** a spec this dark is only ever given a face photographed brown or deep */
export const DARK_SPEC = 50;
const darkBody = (b: Body): boolean => b.tone === 'brown' || b.tone === 'deep';

/** pieces that draw wrongly on these heads and are left off (none today: glasses have their own thin frames in rocketHats) */
export const BROKEN_PIECES: readonly string[] = [];

export interface Person { body: string; look: RocketLook; officer?: boolean; named?: boolean }

/**
 * One of ours to a body and a look. `bodies` is what is loaded; `seed` is the person (spec.seed for a named one, else any stable string).
 * null: keep our own body.
 */
export function personFor(spec: PedSpec, seed: string, bodies: readonly Body[]): Person | null {
  if (!bodies.length || spec.age === 'teen') return null;                 // no teenage body in the set, and a grown one is not a teenager
  if (spec.group === 'hj' || spec.hair === 'peyot') return null;          // no body in the set carries peyot, the long coat or the wide hat
  const find = (n: string): Body | undefined => bodies.find((b) => b.name === n);
  const fixed = spec.role === 'cop' ? undefined : NAMED[spec.seed ?? spec.id];
  const sex = spec.sex === 'f' ? 'f' : 'm', kid = spec.age === 'kid', old = spec.age === 'old';
  let body: Body | undefined;
  if (spec.role === 'cop') {
    const pool = OFFICER_BODIES.map(find).filter((b): b is Body => !!b);
    body = pool[h32(seed) % Math.max(1, pool.length)];
  } else if (fixed) body = find(fixed.body);
  else if (spec.role === 'player') body = find(PLAYER_BODY[spec.group ?? 'ba'] ?? PLAYER_BODY.ba);
  else {
    const dark = lstar(spec.skin) < DARK_SPEC, grown = (b: Body): boolean => b.age === 'adult' || b.age === 'young';
    const pool = (age: (b: Body) => boolean) => bodies.filter((b) => (b.sex ?? 'm') === sex && age(b) && (!dark || darkBody(b)) && !RESERVED.has(b.name))
      .map((b) => [misfit(b, spec), b] as const).filter(([d]) => d < Infinity).sort((a, b) => a[0] - b[0]);
    let fits = pool(kid ? (b) => b.age === 'child' : old ? (b) => b.age === 'elder' : grown);
    // no brown or deep elder in the set: a grown face with grey hair rather than a light face painted dark
    if (!fits.length && old && dark) fits = pool(grown);
    // the few that suit about as well as the best are all in the draw, so strangers of one kind are not all one body
    const near = fits.filter(([d]) => d <= fits[0][0] + 0.7);
    body = near.length ? near[h32(`${seed}|body`) % near.length][1] : undefined;
  }
  if (!body) return null;
  const meta = metaOf(body.name); if (!meta) return null;
  // one build for the player, whatever is worn; an officer's build follows the body that was drawn, woman or man
  const own = spec.role === 'player' && !fixed ? { ...spec, id: `player-${spec.group}`, seed: `player-${spec.group}` } : spec.role === 'cop' ? { ...spec, sex: body.sex ?? 'm' } as PedSpec : spec;
  const look = lookFor(meta, own, own === spec || spec.role === 'cop' ? seed : own.seed!);
  // clothes: RP-JOIN's rules on the spec's own colours. Skin: the spec's (the shader keeps each face within a few steps of its photograph)
  const colour: RocketLook['colour'] = {
    ...look.colour, skin: fixed ? fixed.skin ?? spec.skin : spec.skin,
    hair: fixed ? fixed.hair : kid || old ? undefined : spec.hairColor,      // tinting hair bleeds onto chins and foreheads: only where asked
  };
  const layered = !!meta.cloth.layer;
  if (fixed) {   // the named are known by their colours: the spec's own, where strangers take RP-JOIN's quieter ones
    const under = spec.top.under;
    Object.assign(colour, { top: calm(layered && under ? under : spec.top.color), layer: layered ? calm(spec.top.color) : undefined, bottom: calm(spec.bottom.color), shoes: calm(spec.shoes.color) });
  }
  if (old && body.age !== 'elder' && !fixed) colour.hair = '#8a8a8e';
  let hat = hatIdFor(spec) as HatId | null, acc = look.accessories;
  if (fixed) { if (fixed.hat !== undefined) hat = fixed.hat; if (fixed.acc) acc = [...new Set([...fixed.acc, ...look.accessories])]; }
  if (spec.role === 'cop') {
    delete colour.skin; delete colour.hair;                                // officers keep the faces they were photographed with: three bodies, two men and a woman
    colour.top = UNIFORM; colour.layer = layered ? UNIFORM : undefined; colour.bottom = UNIFORM_LEG; colour.shoes = UNIFORM_SHOE;
    hat = 'peaked' as HatId; acc = [];
  }
  acc = acc.filter((a) => !BROKEN_PIECES.includes(a));
  if ((meta.ownHat && spec.role !== 'cop') || !hat || !ROCKET_HATS.has(hat) || kid) hat = null;
  if (kid) acc = [];                                                       // our pieces are cut for a grown head and back
  // a cameo's body is dressed at the bake: the build it was made at, no grime, nothing added
  if (body.tags?.includes('cameo')) return { body: body.name, look: { ...look, colour: {} as RocketLook['colour'], wear: 0, hat: null, accessories: [], hatColour: look.hatColour, build: { ...look.build, bmi: SOURCE_BMI.m, muscle: 0, statureM: body.height / 1.015 } }, officer: false, named: true };
  // CROWD2: clothes painted at the bake stay as painted
  if (body.tags?.includes('dressed')) return { body: body.name, look: { ...look, colour: {} as RocketLook['colour'], wear: 0, hat: null, accessories: [], build: { ...look.build, bmi: sex === 'f' ? SOURCE_BMI.f : SOURCE_BMI.m, muscle: 0, statureM: body.height / 1.015 } }, officer: false, named: true };
  // a child's body is its own build: the grown-up offsets are not laid over it
  const build = kid ? { ...look.build, bmi: sex === 'f' ? SOURCE_BMI.f : SOURCE_BMI.m, muscle: 0 } : look.build;
  return { body: body.name, look: { ...look, colour, wear: fixed ? fixed.wear ?? 0.2 : look.wear, hat, accessories: acc, hatColour: spec.role === 'cop' ? UNIFORM : look.hatColour, build }, officer: spec.role === 'cop', named: !!fixed };
}

// ---------------------------------------------------------------- the model

/** dressed once per body, colours, build and kit, and kept: there are only so many named people, officers and room people */
const dressed = new Map<string, { d: RocketDress; hands: Array<Array<BentHands | null>>; /** the geometry is this entry's alone */ own?: boolean }>();
export const namedStats = (): { dressed: number } => ({ dressed: dressed.size });

/** The realistic person for `spec`, ready and dressed, or null to keep our own. */
export function buildNamed(spec: PedSpec, seed: string, variant: number): PedModel | null {
  const templates: RocketTemplate[] = [];
  for (let i = 0; i < rocketCount(); i++) templates.push(rocketTemplate(i)!);
  const fixed = spec.role === 'cop' ? undefined : NAMED[spec.seed ?? spec.id]?.body;
  if (fixed && !templates.some((t) => t.entry.name === fixed)) rocketOptions.want?.(fixed);
  const who = personFor(spec, seed, templates.map((t) => t.entry as unknown as Body));
  if (!who) return null;
  const which = templates.findIndex((t) => t.entry.name === who.body), t = templates[which];
  const m = buildRocketPerson(which); if (!m) return null;
  const src = sourceOf(t as never), L = who.look;
  const key = `${who.officer ? 'officer|' : ''}${who.body}|${Object.values(L.colour).join(',')}|${buildKey(buildShapeOf(L))}|${L.hat}|${L.accessories.join('+')}|${L.wear.toFixed(2)}`;
  let made = dressed.get(key);
  if (!made) {
    let d = dressRocket(src, L, spec);
    if (who.officer) d = { ...d, ...wearUniform(src, d, (t.entry as unknown as CastEntry).mean, Math.max(0, Math.sqrt(L.build.bmi / (t.female ? SOURCE_BMI.f : SOURCE_BMI.m)) - 1)) };
    made = { d, own: who.officer, hands: d.levels.map((level, i) => level.meshes.map((x, k) => { const h = t.levels[i][k].hands; return h ? new BentHands(x.geometry, h) : null; })) };
    dressed.set(key, made);
  }
  const { d } = made, lod = m.group.getObjectByName('pedLod') as PedLod, handy: Array<{ mesh: THREE.Mesh; shapes: HandShapes }> = [];
  const skinned: THREE.SkinnedMesh[] = [];
  lod.levels.forEach((level, i) => {
    let k = 0;
    level.object.traverse((o) => {
      const mesh = o as THREE.SkinnedMesh; if (!mesh.isSkinnedMesh) return;
      mesh.geometry = d.levels[i].meshes[k].geometry; mesh.material = d.levels[i].meshes[k].material; skinned.push(mesh);
      const h = made!.hands[i][k]; if (h) handy.push({ mesh, shapes: h });
      k++;
    });
  });
  // MCBIBBIMS5: a cameo has one mesh and two outfits; the spec says which (an id ending in "-night")
  if (CAMEO_ON && t.entry.name === 'McBibbims_Male') wearOutfit((t.entry as { night?: NightPicture }).night, new Set(skinned.map((x) => x.material as THREE.MeshStandardMaterial)), spec.id.endsWith('-night'));
  // joints go where the build put them, and the skin is bound at that rest
  bindJoints([m.rig, m.hips, m.torso, m.head, m.arms[0], m.elbows[0], m.arms[1], m.elbows[1], m.legs[0], m.knees[0], m.legs[1], m.knees[1], m.ankles![0], m.ankles![1]], d.joints, src.joints, skinned[0].skeleton);
  cameoLooks[t.entry.name]?.(spec, t.entry, skinned, m, handy.map((h) => h.shapes));      // FRIENDS4: a friend's look of the day
  const g = m.group, stature = (L.build.statureM * 1.015) / t.entry.height;
  g.scale.setScalar(Math.min(1.1, Math.max(0.9, stature)));
  const half = t.halfWidth, fat = Math.max(0, Math.sqrt(L.build.bmi / (t.female ? SOURCE_BMI.f : SOURCE_BMI.m)) - 1);
  g.userData.halfWidth = (y: number): number => half(y / g.scale.y) * g.scale.x * (1 + fat);
  g.userData.splay = Math.max(0.02, d.splay);
  g.userData.hands = new RocketHands(handy, t.holdL, t.holdR, t.handScale, t.holds ?? null);
  g.userData.pedVariant = spec.id; g.userData.look = L;
  m.spec = { ...spec, gear: 'none' }; m.variant = variant; m.triangles = d.triangles;
  rocketOptions.worn?.(g);
  return m;
}

/** our own builders' person, swapped for the realistic one when there is one for them */
function swap(own: PedModel, opts: { variant?: number | string; heightScale?: number }, seed: string): PedModel {
  const spec = PED_SPECS[own.variant] ?? own.spec;
  // the crowd's grown-ups are dealt by rocketPeople.ts itself; an unasked-for adult civilian here is its own choice to keep ours
  if (opts.variant === undefined && spec.role === 'civilian' && (spec.age ?? 'adult') === 'adult') return own;
  // officers are all one spec: each one asked for is dealt a body of their own
  const m = buildNamed(spec, spec.role === 'cop' ? seed : spec.seed ?? (opts.variant === undefined ? seed : spec.id), own.variant);
  if (!m) return own;
  own.group.traverse((o) => (o as THREE.SkinnedMesh).skeleton?.dispose());      // geometry and material are the shared cache's
  if (opts.heightScale !== undefined) (m.group.getObjectByName('pedLod') as PedLod).exempt = true;      // the player
  return m;
}

/** as `swap`, but before anything of our own is built, when the caller says who it wants: nothing is made to be thrown away */
function early(opts: { variant?: number | string; heightScale?: number }, seed: string): PedModel | null {
  if (opts.variant === undefined) return null;
  const variant = typeof opts.variant === 'string' ? pedVariantIndex(opts.variant) : ((Math.floor(opts.variant) % PED_SPECS.length) + PED_SPECS.length) % PED_SPECS.length;
  const spec = PED_SPECS[variant];
  const m = spec ? buildNamed(spec, spec.seed ?? spec.id, variant) : null;
  if (m && opts.heightScale !== undefined) (m.group.getObjectByName('pedLod') as PedLod).exempt = true;      // the player
  return m;
}

/** The player's body and Pedro's, then those of the other people who must never be without theirs (officers, shopkeepers). */
export function pinnedBodies(officers: number): { player: string; all: string[] } {
  const look = getPlayerLook(), spec = PED_SPECS[pedVariantIndex('player')];
  const player = NAMED[spec?.seed ?? spec?.id ?? '']?.body ?? PLAYER_BODY[look.group] ?? PLAYER_BODY.ba;
  return { player, all: [...new Set([player, NAMED['cast-pedro'].body, ...OFFICER_BODIES.slice(0, officers), NAMED.odette.body, NAMED.dj.body, NAMED.mohammed.body])] };
}

/** a body is being let go (nobody wears it): so are the builds kept for named people and officers */
export function forgetNamed(name: string): void {
  for (const [k, v] of dressed) {
    if (!k.startsWith(`${name}|`)) continue;
    v.d.release();
    if (v.own) for (const l of v.d.levels) l.meshes[0].geometry.dispose();      // an officer's kit is joined into a copy of their own
    for (const level of v.hands) for (const h of level) h?.dispose();
    dressed.delete(k);
  }
}

/** Call once after `maybeEnableRocket` has loaded the people, and before the player is made. */
export async function enableRocketNamed(base?: string): Promise<number> {
  const entries: CastEntry[] = [];
  for (let i = 0; i < rocketCount(); i++) entries.push(rocketTemplate(i)!.entry as unknown as CastEntry);
  if (!entries.length) return 0;
  const n = await loadCastLooks(entries, base);
  personSwap.fn = n ? swap : null;
  personSwap.early = n ? early : null;
  return n;
}
/** tests */
export function resetRocketNamed(): void { dressed.clear(); personSwap.fn = null; personSwap.early = null; }
