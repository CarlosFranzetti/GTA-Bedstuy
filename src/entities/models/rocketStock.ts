/**
 * RP-LITE: the realistic people on a budget. Only a few bodies are held at once (by tier); the rest are fetched one at a time while
 * playing, in place of one that nobody wears any more. Until a body of the right sex is there, or when a download fails, the person
 * is one of our own. A rocket run that ended without the page being left properly (killed for memory, a crash) keeps the next start
 * on our own people. Behind `?rocket=1` only (rocketSwitch.ts); no line for main.ts.
 */
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import type { Rng } from '@/core/Rng';
import { forgetNamed, pinnedBodies } from './rocketNamed';
import { loadOutfit } from './cameoOutfit';
import { adoptRocket, byNameOnly, isApart, isDressed, readBakedHands, rocketCount, rocketHooks, rocketOptions, rocketPick, rocketWarmGroup, rocketTemplate, rocketTemplates, unlistRocket, type RocketEntry, type RocketTemplate } from './rocketPeople';
import type { PedModel } from './pedBody';
import type { HumanModel } from './humanModel';
import type { Quality } from '@/render/Shadows';

export interface StockTier {
  /** bodies held at once, besides the pinned ones */
  bodies: number;
  /** HASIDIC: how many of the neighbours' own-dress bodies of each sex may be held, on top, each fetched when one is first dealt */
  dressed: number;
  /** how many of the officers' three bodies are pinned */
  officers: number;
  /** width the pictures of the crowd's bodies are brought down to (0: as they come); the pinned bodies keep theirs */
  picture: number;
  /** folder under the site's /rocket/ */
  dir: '' | 'low/';
  /** where the mid and far levels start, metres (on phone the close level is never shown: PedLod caps it at none) */
  mid: number; far: number;
  /** seconds between two changes of body */
  rotate: number;
  /** meshes outside the view are skipped */
  cull: boolean;
}
export const STOCK: Record<Quality, StockTier> = {
  phone: { bodies: 8, dressed: 1, officers: 3, picture: 0, dir: 'low/', mid: 1, far: 14, rotate: 45, cull: true },
  low: { bodies: 12, dressed: 3, officers: 3, picture: 0, dir: 'low/', mid: 10, far: 28, rotate: 30, cull: true },
  medium: { bodies: 20, dressed: 4, officers: 3, picture: 576, dir: '', mid: 12, far: 40, rotate: 30, cull: false },
  high: { bodies: 24, dressed: 5, officers: 3, picture: 768, dir: '', mid: 12, far: 40, rotate: 30, cull: false },
};

/** which part of the crowd a body serves (rocketPick matches sex and age) */
const group = (e: RocketEntry): string => `${e.sex ?? 'm'}${e.age === 'child' || e.age === 'elder' ? e.age : 'grown'}`;

/**
 * Who comes first: grown women and men in turn, then an old man and a boy from the seventh place, and another old or young one
 * after every two grown ones, so that any cut of the list serves the whole street. The girls' bodies wait: the crowd has no girl.
 */
export function stockOrder(index: readonly RocketEntry[]): RocketEntry[] {
  const of = (g: string): RocketEntry[] => index.filter((e) => !isDressed(e) && group(e) === g);
  const turns = (a: RocketEntry[], b: RocketEntry[]): RocketEntry[] => { const out: RocketEntry[] = []; for (let i = 0; i < Math.max(a.length, b.length); i++) { if (a[i]) out.push(a[i]); if (b[i]) out.push(b[i]); } return out; };
  const grown = turns(of('mgrown'), of('fgrown')), old = of('melder'), boys = of('mchild'), olda = of('felder');
  const rest = [old.shift(), boys.shift(), olda.shift(), ...turns(turns(old, olda), boys)].filter(Boolean) as RocketEntry[];
  const out = grown.splice(0, 6);
  out.push(...rest.splice(0, 2));
  while (grown.length || rest.length) { out.push(...grown.splice(0, 2), ...rest.splice(0, 1)); }
  out.push(...index.filter(isDressed));      // HASIDIC: at the end, asked for by name
  return out;
}

export type Fetch1 = (entry: RocketEntry) => Promise<boolean>;

/** The bookkeeping, with the fetching and freeing handed in (tests run it without a browser). */
export class RocketStock {
  /** not held, next to fetch at the front */
  private readonly waiting: RocketEntry[];
  /** held and on the list, oldest first */
  private readonly held: RocketEntry[] = [];
  /** off the list, still worn */
  private leaving: { entry: RocketEntry; template: RocketTemplate | null } | null = null;
  private readonly worn: Array<{ group: THREE.Object3D; name: string; seen: boolean; /** looks it has had since it was built */ looks: number; since: number }> = [];
  private now = 0;
  private readonly fails = new Map<string, number>();
  private busy = 0;
  private lastSwap = 0;
  /** RP-FINAL: the player's, officers' and named people's bodies: fetched first, held for good, on top of the tier's number */
  private readonly pinned = new Set<string>();
  freed = 0;
  failed = 0;

  constructor(readonly tier: StockTier, order: readonly RocketEntry[], private readonly fetch1: Fetch1,
    private readonly unlist: (name: string) => RocketTemplate | null = unlistRocket, private readonly free: (t: RocketTemplate) => void = freeTemplate) {
    this.waiting = [...order];
  }

  get size(): number { return this.held.length + (this.leaving ? 1 : 0); }
  /** held bodies that may be changed for others */
  private get loose(): number { return this.held.filter((e) => !this.pinned.has(e.name) && !isApart(e)).length + (this.leaving ? 1 : 0); }
  /** HASIDIC: one more of the own-dress bodies, if the tier holds more; they are kept once here */
  wantDressed(female = false): void { if (!this.busy) void this.moreDressed(female, this.tier.dressed); }
  private async moreDressed(female: boolean, most: number): Promise<void> {
    const mine = (e: RocketEntry): boolean => isDressed(e) && (e.sex === 'f') === female;
    if (this.held.filter(mine).length >= most) return;
    const e = this.waiting.find(mine);
    if (e) await this.next(undefined, e.name);
  }
  /** two men and two women of the neighbours before the opening crowd is built (one of each on a phone), so they are met from the start */
  async firstDressed(): Promise<void> {
    for (let n = 1; n <= Math.min(2, this.tier.dressed); n++) for (const female of [false, true]) await this.moreDressed(female, n);
  }
  /** pinned bodies are held or on their way */
  private get pinnedHeld(): number { return this.held.filter((e) => this.pinned.has(e.name)).length; }
  isPinned(name: string): boolean { return this.pinned.has(name); }
  pin(names: readonly string[]): void {
    for (const n of names) this.pinned.add(n);
    // to the front, in the order asked
    for (const n of [...names].reverse()) { const i = this.waiting.findIndex((e) => e.name === n); if (i > 0) this.waiting.unshift(...this.waiting.splice(i, 1)); }
  }
  /** somebody needs this body by name: it is pinned, and fetched as soon as nothing else is on the way */
  want(name: string): void {
    if (this.pinned.has(name)) return;
    this.pin([name]);
    if (!this.busy && this.waiting.some((e) => e.name === name)) void this.next(undefined, name);
  }
  /** bodies whose files are on their way: neither `waiting` nor `held` */
  private readonly coming = new Map<string, RocketEntry>();
  /** a by-name body is no longer needed: it is let go once nobody wears it */
  unwant(name: string): void {
    const e = this.waiting.find((x) => x.name === name) ?? this.held.find((x) => x.name === name) ?? this.coming.get(name);
    if (e && byNameOnly(e)) this.pinned.delete(name);
  }
  /** fetches every pinned body, one at a time */
  async fillPinned(): Promise<void> {
    for (let e = this.missingPin(); e; e = this.missingPin()) await this.next(undefined, e.name);
  }
  private missingPin(): RocketEntry | undefined { return this.waiting.find((e) => this.pinned.has(e.name)); }
  get names(): string[] { return this.held.map((e) => e.name); }
  get people(): number { return this.worn.length; }
  get target(): number { return Math.min(this.tier.bodies + this.pinnedHeld, this.held.length + this.waiting.length + (this.leaving ? 1 : 0)); }

  /** A person built from a held body; `group` leaves the scene when the pedestrian is disposed. */
  wore(group: THREE.Object3D): void { this.worn.push({ group, name: String(group.userData.rocket), seen: !!group.parent, looks: 0, since: this.now }); }

  /** Fetches the next waiting body; a failure puts it at the back, three failures drop it. */
  private async next(sexLike?: RocketEntry, name?: string): Promise<void> {
    let i = name ? this.waiting.findIndex((e) => e.name === name) : sexLike ? this.waiting.findIndex((e) => !isApart(e) && group(e) === group(sexLike)) : -1;
    if (name && i < 0) return;
    if (i < 0) i = this.waiting.findIndex((e) => !isApart(e));      // a cameo's, a painted or an own-dress body only when asked for by name
    if (i < 0) return;
    const [e] = this.waiting.splice(i, 1);
    if (!e) return;
    this.busy++;
    this.coming.set(e.name, e);
    let ok = false;
    try { ok = await this.fetch1(e); } catch (err) { console.warn('rocket person failed', e.name, err); }
    this.busy--;
    this.coming.delete(e.name);
    if (ok) { this.held.push(e); return; }
    this.failed++;
    const n = (this.fails.get(e.name) ?? 0) + 1;
    this.fails.set(e.name, n);
    if (n < 3) this.waiting.push(e);
  }

  /** The first fill, two files at a time so that the decoding never piles up. */
  async fill(): Promise<void> {
    const one = async (): Promise<void> => { while (this.loose + this.busy < this.tier.bodies && this.waiting.some((e) => !isApart(e))) await this.next(); };
    await Promise.all([one(), one()]);
  }

  /** Every couple of seconds: forget the people who are gone, free a body nobody wears, and change one body now and then. */
  step(now: number): void {
    this.now = now;
    for (let i = this.worn.length - 1; i >= 0; i--) {
      const w = this.worn[i];
      w.looks++;
      // gone when it has left the scene; also when it was never found in it at two looks running (built and dropped between two looks)
      if (w.group.parent) w.seen = true;
      else if (w.seen || w.looks >= 2) this.worn.splice(i, 1);
    }
    const L = this.leaving;
    if (L && !this.worn.some((w) => w.name === L.entry.name)) {
      this.leaving = null; this.freed++;
      if (L.template) this.free(L.template);
      this.waiting.push(L.entry);
    }
    const spare = this.leaving ? -1 : this.held.findIndex((x) => byNameOnly(x) && !this.pinned.has(x.name));
    if (spare >= 0) { const [e] = this.held.splice(spare, 1); this.leaving = { entry: e, template: this.unlist(e.name) }; }
    if (this.busy) return;
    const pin = this.missingPin();
    if (pin) { void this.next(undefined, pin.name); return; }
    if (this.loose < this.tier.bodies && this.waiting.length) {
      // a gap: the freed body went to the back, so the front is one that has not been about for a while
      void this.next(L?.entry);
    } else if (!this.leaving && this.waiting.length && now - this.lastSwap >= this.tier.rotate) {
      // the oldest one held that is not pinned and that nobody has had on for long (a shopkeeper would hold the change up for as long
      // as the shop stands); its place goes to another of the same kind where there is one
      const at = this.held.findIndex((x) => !this.pinned.has(x.name) && !isDressed(x) && !this.worn.some((w) => w.name === x.name && now - w.since > this.tier.rotate * 3));
      if (at < 0) return;
      this.lastSwap = now;
      const [e] = this.held.splice(at, 1);
      this.leaving = { entry: e, template: this.unlist(e.name) };
    }
  }
}

/** Everything a body holds in memory, on the card and off it. */
export function freeTemplate(t: RocketTemplate): void {
  const materials = new Set<THREE.Material>();
  for (const level of t.levels) for (const p of level) { p.hands?.dispose(); p.geometry.dispose(); materials.add(p.material); }
  for (const m of materials) {
    const map = (m as THREE.MeshStandardMaterial).map;
    if (map) { (map.image as { close?: () => void } | null)?.close?.(); map.dispose(); }
    m.dispose();
  }
}

/** A body's picture brought down to `width`, before it first goes to the card. The full one is closed. */
export async function shrinkPicture(map: THREE.Texture, width: number): Promise<void> {
  const full = map.image as (ImageBitmap & { close?: () => void }) | null;
  if (!width || !full?.width || full.width <= width || typeof createImageBitmap !== 'function') return;
  map.image = await createImageBitmap(full, { resizeWidth: width, resizeHeight: Math.round((full.height * width) / full.width), resizeQuality: 'high' });
  full.close?.();
  map.dispose();      // the card's copy, if there is one, has the old size
  map.needsUpdate = true;
}

/** Estimate of what one body holds: pictures on the card (mipmaps counted) and geometry arrays. */
export function templateBytes(t: RocketTemplate): { picture: number; geometry: number } {
  const maps = new Set<THREE.Texture>(), arrays = new Set<ArrayBufferLike>();
  let picture = 0, geometry = 0;
  for (const level of t.levels) for (const p of level) {
    const map = (p.material as THREE.MeshStandardMaterial).map;
    if (map) maps.add(map);
    for (const a of [...Object.values(p.geometry.attributes), p.geometry.index]) {
      const arr = (a as THREE.BufferAttribute | null)?.array ?? (a as unknown as THREE.InterleavedBufferAttribute | null)?.data?.array;
      if (arr && !arrays.has(arr.buffer)) { arrays.add(arr.buffer); geometry += arr.byteLength; }
    }
  }
  for (const m of maps) { const i = m.image as { width?: number; height?: number } | null; picture += (i?.width ?? 0) * (i?.height ?? 0) * 4 * (4 / 3); }
  return { picture, geometry };
}

/** Distances and culling of one new person, for this tier. */
export function fitPerson(model: PedModel, tier: StockTier): void {
  const lod = model.group.getObjectByName('pedLod') as THREE.LOD | undefined;
  if (!lod) return;
  if (lod.levels[1]) lod.levels[1].distance = tier.mid;
  if (lod.levels[2]) lod.levels[2].distance = tier.far;
  if (!tier.cull) return;
  lod.traverse((o) => {
    const m = o as THREE.SkinnedMesh;
    if (!m.isSkinnedMesh) return;
    m.frustumCulled = true;
    // generous and fixed (standing, or lying flat after a knock-down): measuring a skin every frame would cost more than it saves
    m.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.9, 0), 2.2);
  });
}

// ------------------------------------------------------------------ the guard against a page that dies

export const GUARD_KEY = 'gtabs.rocket.running';
export const GUARD_LINE = 'Realistic people are off: the page closed by itself last time. Reload to try them again.';
type Store = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

/**
 * True when the realistic people may start. False, once, when the last run that had them never left the page properly: a page killed
 * for memory fires no `pagehide`. A tab put in the background counts as left (a phone may drop it there for no fault of ours).
 */
export function armGuard(store: Store | null, win: Pick<Window, 'addEventListener'> | null, doc: Pick<Document, 'addEventListener' | 'visibilityState'> | null): boolean {
  if (!store) return true;
  try {
    if (store.getItem(GUARD_KEY)) { store.removeItem(GUARD_KEY); return false; }
    store.setItem(GUARD_KEY, '1');
  } catch { return true; }
  const set = (on: boolean): void => { try { if (on) store.setItem(GUARD_KEY, '1'); else store.removeItem(GUARD_KEY); } catch { /* private window */ } };
  win?.addEventListener('pagehide', () => set(false));
  win?.addEventListener('pageshow', () => set(true));
  doc?.addEventListener('visibilitychange', () => set(doc.visibilityState === 'visible'));
  return true;
}

function sayLine(text: string): void {
  if (typeof document === 'undefined') return;
  const el = document.createElement('div');
  el.setAttribute('data-rocket-note', '');
  el.textContent = text;
  el.style.cssText = 'position:fixed;z-index:99998;left:50%;transform:translateX(-50%);bottom:max(10px,env(safe-area-inset-bottom,0px));max-width:92vw;padding:8px 12px;background:rgba(0,0,0,.82);color:#fff;font:13px/1.35 system-ui,sans-serif;border-radius:6px;text-align:center';
  el.addEventListener('click', () => el.remove());
  document.body.appendChild(el);
  // its time starts when the game is up: on a slow machine the loading card alone takes longer than the line is shown
  const goWhenSeen = (): void => { if ((window as unknown as { __gtaReady?: boolean }).__gtaReady) setTimeout(() => el.remove(), 30_000); else setTimeout(goWhenSeen, 1000); };
  goWhenSeen();
}

// ------------------------------------------------------------------ in the page

/** how long the loading card waits for the first bodies; what is not there by then arrives while playing */
const BOOT_WAIT_MS = 10_000;
/** and how long for the pinned ones: the player is not built without their body unless the network is very bad */
const PIN_WAIT_MS = 30_000;

let running: RocketStock | null = null;
let dressStep: ((ms: number) => number) | null = null;
/** the next slice of a waiting person's build and hat: rocketSwitch hands this to the game loop. Returns how many still wait. */
export const stepStock = (ms: number): number => dressStep?.(ms) ?? 0;
export const rocketStock = (): RocketStock | null => running;

/** The line `?debug=mem` shows. */
export function stockLine(s: RocketStock, built?: { kept: number; bytes: number }, masks?: { picture: number }): string {
  let picture = 0, geometry = 0;
  for (let i = 0; i < rocketCount(); i++) { const b = templateBytes(rocketTemplate(i)!); picture += b.picture; geometry += b.geometry; }
  return `${built ? `builds ${(built.bytes / 1048576).toFixed(1)} MB (${built.kept})  ` : ''}rocket ${s.size}/${s.target} bodies  ${s.people} people  pictures ~${(picture / 1048576).toFixed(0)} MB  masks ~${((masks?.picture ?? 0) / 1048576).toFixed(1)} MB  geo ${(geometry / 1048576).toFixed(1)} MB  freed ${s.freed}  failed ${s.failed}`;
}

/**
 * Starts the stock and puts its pick on `ped.rocket`. Returns the bodies ready when it gave up waiting or finished; 0 and our own
 * people when the guard trips or the list cannot be fetched.
 */
export async function startRocketStock(quality: Quality, ped: { rocket: ((rng: Rng, id: string) => HumanModel | string | null) | null }, base = `${import.meta.env.BASE_URL ?? '/'}rocket/`, scene?: THREE.Object3D): Promise<number> {
  let store: Storage | null = null;
  try { store = window.localStorage; } catch { /* storage refused: no guard */ }
  if (!armGuard(store, typeof window === 'undefined' ? null : window, typeof document === 'undefined' ? null : document)) {
    (window as unknown as { __gtaRocket?: () => string }).__gtaRocket = () => 'rocket off: last run did not close properly';
    sayLine(GUARD_LINE);
    return 0;
  }
  const tier = STOCK[quality], dir = base + tier.dir;
  const res = await fetch(`${dir}index.json`);
  if (!res.ok) return 0;
  const order = stockOrder((await res.json()) as RocketEntry[]);
  const looks = await import('./rocketLooks').catch(() => null), dress = looks ? await import('./rocketDress').catch(() => null) : null;
  const loader = new GLTFLoader();
  loader.setMeshoptDecoder(MeshoptDecoder);
  const renderer = (): THREE.WebGLRenderer | undefined => (window as unknown as { __gtaDebug?: { renderer?: THREE.WebGLRenderer } }).__gtaDebug?.renderer;
  let joined = false;
  // the named path's builds first: they hold shares of the bent geometry, which is only let go when nobody holds one
  const release = (t: RocketTemplate): void => { forgetNamed(t.entry.name); dress?.forgetBody(t.entry.name); looks?.forgetLook(t.entry.name); freeTemplate(t); };
  const stock = new RocketStock(tier, order, async (e) => {
    // colours, build and hat (RP-LOOKS): the mask first, so that the body is never on the list without it
    if (looks && !looks.metaOf(e.name)) await looks.loadCastLooks([e], dir).catch((err) => console.warn('rocket looks failed', e.name, err));
    const gltf = await loader.loadAsync(dir + e.file);
    const hands = await readBakedHands(gltf);
    await loadOutfit(e as never, dir);      // MCBIBBIMS5: a cameo's second outfit
    await new Promise((r) => setTimeout(r, 0));
    if (!adoptRocket(e, gltf.scene, hands)) return false;
    // the picture goes to the card now, not in the frame somebody first wears it
    const map = (rocketTemplate(rocketCount() - 1)?.levels[0][0]?.material as THREE.MeshStandardMaterial | undefined)?.map;
    if (map && !stock.isPinned(e.name)) await shrinkPicture(map, tier.picture);
    if (map) renderer()?.initTexture(map);
    if (dress && !joined && looks?.metaOf(e.name)) { dress.joinRocketLooks(rocketHooks, rocketTemplates()); joined = true; }
    return true;
  }, unlistRocket, release);
  dressStep = dress?.stepRocketLooks ?? null;
  running = stock;
  // CLUB2: the club's floor on these bodies too, except on a phone
  if (quality !== 'phone' && looks) (await import('./rocketClub').catch(() => null))?.enableClubFolk(stock);
  const builds = dress ? await import('./rocketBuild') : null;
  (window as unknown as { __gtaRocket?: () => string }).__gtaRocket = () => stockLine(stock, builds?.rocketBuildStats(), looks?.maskBytes());
  ped.rocket = (rng, id) => {
    const m = rocketPick(rng, id);
    if (m && typeof m !== 'string') { fitPerson(m, tier); stock.wore(m.group); }
    return m;
  };
  setInterval(() => stock.step(performance.now() / 1000), 2000);
  const pins = pinnedBodies(tier.officers);
  stock.pin(pins.all);
  rocketOptions.reserved = new Set([pins.player, 'Male_Adult_04']);
  rocketOptions.worn = (group) => stock.wore(group);
  rocketOptions.want = (name) => stock.want(name);
  rocketOptions.unwant = (name) => stock.unwant(name);
  rocketOptions.wantDressed = (female) => stock.wantDressed(female);
  const wait = (ms: number): Promise<unknown> => new Promise((r) => setTimeout(r, ms));
  await Promise.race([stock.fillPinned(), wait(PIN_WAIT_MS)]);
  await Promise.race([stock.fill().then(() => stock.firstDressed()), wait(BOOT_WAIT_MS)]);
  // one hidden person, so that the look shader is compiled behind the loading card and not in front of the first arrival
  if (scene && looks && rocketCount()) {
    rocketOptions.warmLook = (m) => looks.lookMaterial(m as THREE.MeshStandardMaterial, null);
    scene.add(rocketWarmGroup(1));
  }
  return rocketCount();
}
