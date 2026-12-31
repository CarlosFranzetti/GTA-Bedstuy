/**
 * Full game saves: 3 manual slots + an autosave, versioned (v3), migrating v2 (no story block) and the old position-only v1 key.
 * Pure (no DOM, no three.js). Every storage access is try/catch; when localStorage is blocked or full the saves live in
 * memory for the session and `storageOk` is false so the UI can offer Export / Import (JSON file) instead.
 *
 * main.ts supplies a `SaveParts` object (get/set for each piece of live state) and a `SaveHost` (new game); this module
 * never touches game objects directly, so it is unit-testable with fakes.
 */
import type { Inventory } from '@/game/Inventory';
import type { RecordDef } from '@/game/records';
import { splitWithdrawn } from '@/game/recordsWithdrawn';
import { Hands, type SavedHands } from '@/game/combat/items';

/**
 * v3 adds `story` (StoryState: branch flags, fork choices, heard news). v2 saves load unchanged (story absent: the mission
 * save's embedded block, if any, still restores it). The slot key prefix keeps its 'v2' so existing slots are not orphaned.
 */
export const SAVE_VERSION = 3;
/** Grid-map slots keep the original prefix, so every save made before the real map became the main map still loads on `?map=grid`. */
export const SAVE_PREFIX = 'gta-bedstuy.save.v2.';
/** The real-street map has its own slots (22 Nov 2026): a position and a mission state on one map mean nothing on the other. */
export const REAL_SAVE_PREFIX = 'gta-bedstuy.save.v2.real.';
export type SaveMap = 'grid' | 'real';
export const savePrefix = (map: SaveMap): string => (map === 'real' ? REAL_SAVE_PREFIX : SAVE_PREFIX);
/** Clock hour a player carried over from the other map starts at (the fresh-game hour, LightingConfig.startHour). */
export const CARRY_OVER_HOUR = 17.5;
export const LEGACY_SAVE_KEY = 'gta-bedstuy.save.v1';
export const EXPORT_FORMAT = 'gta-bedstuy-save';
export const AUTOSAVE_INTERVAL_MS = 60_000;
export const SLOT_IDS = ['auto', 'slot1', 'slot2', 'slot3'] as const;
export type SlotId = (typeof SLOT_IDS)[number];
export const SLOT_LABEL: Record<SlotId, string> = { auto: 'Autosave', slot1: 'Slot 1', slot2: 'Slot 2', slot3: 'Slot 3' };
export const MANUAL_SLOTS: readonly SlotId[] = ['slot1', 'slot2', 'slot3'];

/** The player's appearance. PEOPLE10 owns the meaning of the fields; the save only carries them. `seed` drives the roll. */
export interface PlayerLook { seed: number; ethnicity?: string; [k: string]: unknown }

/** `map` says which map the pose is on (`?map=real` is the real Brooklyn net); absent means the grid (every save before it existed). */
export interface SavePose { x: number; z: number; heading: number; inCar: boolean; vehicleType?: string; map?: 'grid' | 'real'; /** REVIEW9: the one-off car at the wheel (`VehicleSpec.body`, e.g. 'italo') */ car?: string }

/**
 * The pose to apply on map `here`: a pose saved on the other map goes home on foot (its metres mean nothing here); otherwise the
 * position is clamped to `bounds` grown by `slack` m. `home` is where a new player appears on this map.
 */
export function poseOnMap(pose: SavePose, here: 'grid' | 'real', home: { x: number; z: number; heading: number }, bounds: { minX: number; maxX: number; minZ: number; maxZ: number }, slack = 25): SavePose {
  if ((pose.map ?? 'grid') !== here) return { x: home.x, z: home.z, heading: home.heading, inCar: false, map: here };
  const c = (v: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, v));
  return { ...pose, x: c(pose.x, bounds.minX - slack, bounds.maxX + slack), z: c(pose.z, bounds.minZ - slack, bounds.maxZ + slack), map: here };
}

export interface SaveInventory { records: RecordDef[]; items: Record<string, number>; flags: string[] }

export interface SaveData {
  v: typeof SAVE_VERSION;
  /** epoch ms */
  savedAt: number;
  pose: SavePose;
  /** time of day 0..24 */
  hour: number;
  /** game day counter, 0 = Monday */
  day?: number;
  cash?: number;
  inventory?: SaveInventory;
  /** MissionSystem.serialize() */
  missions?: unknown;
  /** Phone.serialize() */
  phone?: unknown;
  /** StoryState.serialize(): flags, fork choices, heard news (v3). */
  story?: unknown;
  wanted?: number;
  /** POLICE2: how many times the player has been busted. Absent in older saves: zero. */
  busts?: number;
  weather?: string;
  radioStation?: string;
  playerLook?: PlayerLook | null;
  /** What is in the player's hands: bottles, bricks, the pistol and its rounds, and the item held (combat/items). Absent in older saves: empty hands. */
  hands?: SavedHands;
  /** street name at save time, for the slot list */
  street?: string;
}

export interface SlotInfo {
  id: SlotId;
  label: string;
  empty: boolean;
  corrupt: boolean;
  savedAt: number;
  day: number;
  hour: number;
  cash: number;
  street: string;
}

const finite = (n: unknown): n is number => typeof n === 'number' && Number.isFinite(n);
const isObj = (o: unknown): o is Record<string, unknown> => typeof o === 'object' && o !== null && !Array.isArray(o);

/** "3:05pm" from a 0..24 hour. */
export function formatClock(hour: number): string {
  const total = Math.round((((hour % 24) + 24) % 24) * 60) % 1440;
  const h = Math.floor(total / 60), m = total % 60;
  return `${h % 12 === 0 ? 12 : h % 12}:${String(m).padStart(2, '0')}${h >= 12 ? 'pm' : 'am'}`;
}
const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const;
export const formatDay = (day: number): string => `Day ${day + 1} ${WEEKDAYS[((Math.floor(day) % 7) + 7) % 7]}`;
export function formatStamp(ms: number): string {
  if (!finite(ms) || ms <= 0) return '';
  try { return new Date(ms).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }); } catch { return ''; }
}

function cleanLook(o: unknown): PlayerLook | null {
  if (!isObj(o) || !finite(o.seed)) return null;
  return { ...(o as PlayerLook), seed: o.seed };
}

/** A story block that is not the exact StoryState shape is dropped (the save still loads, without branch state). */
function cleanStory(o: unknown): { v: 1; flags: string[]; choices: Record<string, string>; seenNews: string[] } | undefined {
  if (!isObj(o) || o.v !== 1 || !Array.isArray(o.flags) || !isObj(o.choices) || !Array.isArray(o.seenNews)) return undefined;
  const str = (x: unknown): x is string => typeof x === 'string' && x.length > 0 && x.length <= 80;
  const flags = o.flags.filter(str).slice(0, 200);
  const seenNews = o.seenNews.filter(str).slice(0, 200);
  const choices: Record<string, string> = {};
  for (const [k, v] of Object.entries(o.choices)) if (str(k) && str(v)) choices[k] = v;
  return { v: 1, flags, choices, seenNews };
}

/** A hands block that is not the expected shape is dropped; counts are clamped to what the game allows (COMBAT2: the new weapons too; an older save has fists and a pistol at most). */
function cleanHands(o: unknown): SavedHands | undefined {
  if (!isObj(o)) return undefined;
  const h = new Hands();
  h.restore(o);
  return h.serialize();
}

/**
 * One owned record from a save, which may be a file somebody else made: the sleeve is drawn from these fields. Text must be text, numbers
 * numbers; a wrong optional field is dropped and a wrong number gets a plain default, so no old save loses a record over it.
 */
function cleanRecord(r: unknown): RecordDef | null {
  const str = (v: unknown): v is string => typeof v === 'string' && v.length <= 400;
  if (!isObj(r) || !str(r.id) || !r.id || !str(r.title) || !str(r.artist)) return null;
  const out: Record<string, unknown> = { ...r };
  if (!str(r.genre)) out.genre = 'house';
  if (!finite(r.price) || r.price < 0) out.price = 0;
  if (!finite(r.bpm) || r.bpm <= 0) out.bpm = 120;
  if (!Array.isArray(r.colors) || r.colors.length < 2 || !r.colors.every(str)) out.colors = ['#3a3a3a', '#d9c9a3'];
  if (r.year !== undefined && !finite(r.year)) delete out.year;
  for (const k of ['ref', 'rarity', 'label', 'cat', 'sleeve']) if (r[k] !== undefined && !str(r[k])) delete out[k];
  return out as unknown as RecordDef;
}

/** An import larger than this is not a save (a real one is a few hundred kB at most). */
const MAX_IMPORT_CHARS = 2_000_000;

function cleanInventory(o: unknown): SaveInventory | undefined {
  if (!isObj(o)) return undefined;
  const records = Array.isArray(o.records) ? o.records.map(cleanRecord).filter((r): r is RecordDef => r !== null).slice(0, 1000) : [];
  const items: Record<string, number> = {};
  if (isObj(o.items)) for (const [k, v] of Object.entries(o.items)) if (finite(v) && v > 0) items[k] = v;
  const flags = Array.isArray(o.flags) ? o.flags.filter((f): f is string => typeof f === 'string') : [];
  return { records, items, flags };
}

/**
 * Validates anything that might be a save (any version) and returns a clean v2 `SaveData`, or null when it is unusable.
 * v1 (the old position-only `{x, z, heading, hour}`) migrates with every other field left undefined, so applying it moves
 * the player and sets the clock and leaves the rest of the live game alone.
 */
export function migrateSave(raw: unknown, now: number = Date.now()): SaveData | null {
  if (!isObj(raw)) return null;
  if (raw.v === SAVE_VERSION || raw.v === 2) {
    const p = raw.pose;
    if (!isObj(p) || !finite(p.x) || !finite(p.z) || !finite(p.heading) || !finite(raw.hour)) return null;
    const out: SaveData = {
      v: SAVE_VERSION,
      savedAt: finite(raw.savedAt) ? raw.savedAt : now,
      pose: { x: p.x, z: p.z, heading: p.heading, inCar: p.inCar === true },
      hour: ((raw.hour % 24) + 24) % 24,
    };
    if (typeof p.vehicleType === 'string') out.pose.vehicleType = p.vehicleType;
    if (typeof p.car === 'string') out.pose.car = p.car.slice(0, 20);
    if (p.map === 'grid' || p.map === 'real') out.pose.map = p.map;
    if (finite(raw.day) && raw.day >= 0) out.day = Math.floor(raw.day);
    if (finite(raw.cash) && raw.cash >= 0) out.cash = Math.round(raw.cash);
    const inv = cleanInventory(raw.inventory);
    if (inv) out.inventory = inv;
    if (raw.missions !== undefined) out.missions = raw.missions;
    if (raw.phone !== undefined) out.phone = raw.phone;
    const story = cleanStory(raw.story);
    if (story) out.story = story;
    if (finite(raw.wanted)) out.wanted = Math.max(0, Math.min(6, Math.round(raw.wanted)));
    if (finite(raw.busts) && raw.busts > 0) out.busts = Math.min(9999, Math.floor(raw.busts));
    if (typeof raw.weather === 'string') out.weather = raw.weather;
    if (typeof raw.radioStation === 'string') out.radioStation = raw.radioStation;
    if (raw.playerLook !== undefined) out.playerLook = cleanLook(raw.playerLook);
    const hands = cleanHands(raw.hands);
    if (hands) out.hands = hands;
    if (typeof raw.street === 'string') out.street = raw.street.slice(0, 80);
    return out;
  }
  // v1: no version field, bare position
  if (raw.v === undefined && finite(raw.x) && finite(raw.z) && finite(raw.heading) && finite(raw.hour)) {
    return { v: SAVE_VERSION, savedAt: now, pose: { x: raw.x, z: raw.z, heading: raw.heading, inCar: false }, hour: ((raw.hour % 24) + 24) % 24 };
  }
  return null;
}

/** The live state, as get/set pairs. main.ts builds this once; everything is optional-safe on the way in. */
export interface SaveParts {
  getPose(): SavePose;
  /** Teleport: on foot at x/z/heading, or into a car of `vehicleType` when inCar. Leave any interior first. */
  setPose(p: SavePose): void;
  getHour(): number; setHour(h: number): void;
  getDay(): number; setDay(d: number): void;
  inventory: Pick<Inventory, 'cash' | 'records' | 'flags' | 'items' | 'reset' | 'add' | 'addRecord' | 'giveItem' | 'setFlag'>;
  /** MissionSystem: `story` is its StoryState (saved as the top-level `story` field). */
  missions: { serialize(): unknown; restore(d: unknown): boolean; story?: { serialize(): unknown; restore(d: unknown): boolean } };
  phone: { serialize(): unknown; restore(d: unknown): boolean };
  getWanted(): number; setWanted(n: number): void;
  /** POLICE2: the bust count (optional so older hosts still work) */
  getBusts?(): number; setBusts?(n: number): void;
  getWeather(): string; setWeather(w: string): void;
  getStation(): string; setStation(name: string): void;
  getLook(): PlayerLook | null; setLook(l: PlayerLook | null): void;
  getStreet(): string;
  /** The combat hands (`combat` itself): saved with the game, put back on load, emptied on New Game. Optional so older hosts still work. */
  hands?: { serialize(): unknown; restore(d: unknown): void; reset(): void };
}

/** Snapshot the live game. */
export function captureSave(p: SaveParts, now: number = Date.now()): SaveData {
  const inv = p.inventory;
  return {
    v: SAVE_VERSION, savedAt: now, pose: p.getPose(), hour: p.getHour(), day: p.getDay(), cash: inv.cash,
    inventory: { records: inv.records, items: inv.items(), flags: inv.flags },
    missions: p.missions.serialize(), story: p.missions.story?.serialize(), phone: p.phone.serialize(), wanted: p.getWanted(), busts: p.getBusts?.() || undefined, weather: p.getWeather(),
    radioStation: p.getStation(), playerLook: p.getLook(), street: p.getStreet(), hands: cleanHands(p.hands?.serialize()),
  };
}

/** Restore a save into the live game. Fields the save does not have (migrated v1) are left alone. */
export function applySave(p: SaveParts, s: SaveData): void {
  if (s.playerLook !== undefined) p.setLook(s.playerLook);
  let withdrawnRefund = 0;
  if (s.inventory) {
    const inv = p.inventory;
    inv.reset([]);
    const { kept, refund } = splitWithdrawn(s.inventory.records);
    withdrawnRefund = refund;
    for (const r of kept) inv.addRecord(r);
    for (const [id, n] of Object.entries(s.inventory.items)) inv.giveItem(id, n);
    for (const f of s.inventory.flags) inv.setFlag(f, true);
  }
  if (s.cash !== undefined) { const d = s.cash + withdrawnRefund - p.inventory.cash; if (d !== 0) p.inventory.add(d); }
  else if (withdrawnRefund > 0) p.inventory.add(withdrawnRefund);
  if (s.missions !== undefined) p.missions.restore(s.missions);
  if (s.story !== undefined) p.missions.story?.restore(s.story);
  if (s.phone !== undefined) p.phone.restore(s.phone);
  if (s.day !== undefined) p.setDay(s.day);
  p.setHour(s.hour);
  if (s.weather !== undefined) p.setWeather(s.weather);
  if (s.wanted !== undefined) p.setWanted(s.wanted);
  p.setBusts?.(s.busts ?? 0); // an older save: no busts
  if (s.radioStation) p.setStation(s.radioStation);
  if (s.hands) p.hands?.restore(s.hands); else p.hands?.reset(); // a save from before the hands existed: empty hands
  p.setPose(s.pose);
}

export type SaveStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

function defaultStorage(): SaveStorage | null {
  try { return typeof localStorage === 'undefined' ? null : localStorage; } catch { return null; }
}

/** Slot store: localStorage with an in-memory mirror, so a blocked store degrades to session-only saves. */
export class SaveStore {
  private readonly mem = new Map<string, string>();
  /** false once any read/write failed or no storage exists: saves then live only in memory and the UI says so. */
  storageOk: boolean;

  /** `map` picks the slot set: each map keeps its own slots ('grid' is the original key prefix). */
  constructor(private readonly storage: SaveStorage | null = defaultStorage(), readonly map: SaveMap = 'grid') {
    this.storageOk = storage !== null;
    if (storage) {
      try { storage.getItem(LEGACY_SAVE_KEY); } catch { this.storageOk = false; }
    }
  }

  private read(key: string): string | null {
    if (this.storage) {
      try { const v = this.storage.getItem(key); if (v !== null) return v; } catch { this.storageOk = false; }
    }
    return this.mem.get(key) ?? null;
  }

  private write(key: string, text: string): void {
    this.mem.set(key, text);
    if (!this.storage) return;
    try { this.storage.setItem(key, text); } catch { this.storageOk = false; }
  }

  /** Raw slot content, then validation: 'corrupt' for text that is not a usable save. `map` reads the other map's slot (carry-over). */
  get(id: SlotId, map: SaveMap = this.map): SaveData | 'corrupt' | null {
    const raw = this.read(savePrefix(map) + id);
    if (raw === null || raw === '') return null;
    try { return migrateSave(JSON.parse(raw)) ?? 'corrupt'; } catch { return 'corrupt'; }
  }

  put(id: SlotId, data: SaveData): boolean {
    let text: string;
    try { text = JSON.stringify(data); } catch { return false; }
    this.write(savePrefix(this.map) + id, text);
    return true;
  }

  remove(id: SlotId): void {
    const key = savePrefix(this.map) + id;
    this.mem.delete(key);
    if (this.storage) { try { this.storage.removeItem(key); } catch { this.storageOk = false; } }
  }

  /** The v1 position-only save, migrated, or null. It predates the real map, so only the grid map reads it. */
  legacy(force = false): SaveData | null {
    if (this.map !== 'grid' && !force) return null;
    const raw = this.read(LEGACY_SAVE_KEY);
    if (!raw) return null;
    try { return migrateSave(JSON.parse(raw)); } catch { return null; }
  }
}

function infoOf(id: SlotId, v: SaveData | 'corrupt' | null): SlotInfo {
  const base = { id, label: SLOT_LABEL[id], empty: true, corrupt: false, savedAt: 0, day: 0, hour: 0, cash: 0, street: '' };
  if (v === null) return base;
  if (v === 'corrupt') return { ...base, empty: false, corrupt: true };
  return { ...base, empty: false, savedAt: v.savedAt, day: v.day ?? 0, hour: v.hour, cash: v.cash ?? 0, street: v.street ?? '' };
}

export interface SaveHost {
  /** Start over: reset inventory, missions, phone, clock, weather, wanted, roll a new player look, spawn at the start. */
  newGame(): void;
  /** Called after any successful load / new game (close menus, snap camera, toast). */
  afterApply?(kind: 'load' | 'new', slot?: SlotId): void;
}

/**
 * What the UI talks to. `parts` is optional at construction (`bind` later) because the manager is built before the world
 * exists in some boots; save / load do nothing and return false until it is bound.
 */
export class SaveManager {
  private parts: SaveParts | null = null;
  private lastAuto = -Infinity;
  /** The look loaded from the last save (or null): PEOPLE10 reads this at boot, before the player exists. */
  playerLook: PlayerLook | null = null;
  private readonly listeners = new Set<() => void>();

  constructor(readonly store: SaveStore = new SaveStore(), readonly host: SaveHost = { newGame: () => undefined }) {}

  bind(parts: SaveParts, host?: SaveHost): void { this.parts = parts; if (host) (this as { host: SaveHost }).host = host; }
  get bound(): boolean { return this.parts !== null; }
  get storageOk(): boolean { return this.store.storageOk; }
  onChange(fn: () => void): () => void { this.listeners.add(fn); return () => { this.listeners.delete(fn); }; }
  private changed(): void { for (const fn of [...this.listeners]) { try { fn(); } catch { /* listener bug must not break saving */ } } }

  /** Metadata for the slot list: autosave first, then the manual slots. */
  slots(): SlotInfo[] { return SLOT_IDS.map((id) => infoOf(id, this.store.get(id))); }
  slot(id: SlotId): SlotInfo { return infoOf(id, this.store.get(id)); }

  /** Manual save. Returns false when not bound or the snapshot fails. */
  save(id: SlotId, now: number = Date.now()): boolean {
    if (!this.parts) return false;
    try {
      const ok = this.store.put(id, captureSave(this.parts, now));
      if (ok) this.changed();
      return ok;
    } catch { return false; }
  }

  /** Throttled autosave (60 s). `canSave` false (inside a room, mid-fade, menu open) skips it. */
  autosave(now: number = Date.now(), canSave = true, force = false): boolean {
    if (!this.parts || !canSave) return false;
    if (!force && now - this.lastAuto < AUTOSAVE_INTERVAL_MS) return false;
    this.lastAuto = now;
    return this.save('auto', now);
  }

  /** Restores a slot into the live game. */
  load(id: SlotId): boolean {
    const s = this.store.get(id);
    return this.loadData(s === 'corrupt' ? null : s, id);
  }

  loadData(s: SaveData | null, slot?: SlotId): boolean {
    if (!s || !this.parts) return false;
    try {
      applySave(this.parts, s);
      if (s.playerLook !== undefined) this.playerLook = s.playerLook;
      this.host.afterApply?.('load', slot);
      this.changed();
      return true;
    } catch { return false; }
  }

  newGame(): void {
    try { this.host.newGame(); } catch { /* host failure leaves the old game running */ return; }
    try { this.parts?.hands?.reset(); } catch { /* the hands are a nicety */ }
    this.lastAuto = -Infinity;
    this.host.afterApply?.('new');
    this.changed();
  }

  delete(id: SlotId): void { this.store.remove(id); this.changed(); }

  /**
   * Boot save: the newest of autosave and the manual slots; the v1 key only when there is nothing else. Null on a fresh
   * install. Sets `playerLook` so PEOPLE10 can read it before the player is built.
   */
  bootSave(): SaveData | null {
    let best: SaveData | null = null;
    this.copyOldRealSaves();
    for (const id of SLOT_IDS) {
      const s = this.store.get(id);
      if (s && s !== 'corrupt' && (!best || s.savedAt > best.savedAt)) best = s;
    }
    best ??= this.store.legacy();
    this.carried = null;
    if (!best && this.store.map === 'real') best = this.carryOverFromGrid();
    if (best?.playerLook !== undefined) this.playerLook = best.playerLook;
    return best;
  }

  /**
   * Before 22 Nov the real map (`?map=real`) saved into the shared slots with `pose.map = 'real'`. The first time the real map boots with no slots of
   * its own, those saves are COPIED into its slots (the grid slots are left as they were), so nobody who tried the real map loses their game.
   */
  private copyOldRealSaves(): void {
    if (this.store.map !== 'real') return;
    if (SLOT_IDS.some((id) => this.store.get(id) !== null)) return;
    for (const id of SLOT_IDS) {
      const g = this.store.get(id, 'grid');
      if (g && g !== 'corrupt' && g.pose.map === 'real') this.store.put(id, g);
    }
  }

  /**
   * A player who arrives on the real map with only grid saves starts fresh: new place, new clock, empty missions and story,
   * but keeps the cash, the records, the held items and the look of the newest grid save. Never touches the grid slots.
   * The pose is a grid pose, so `poseOnMap` puts the player at home on foot (never in a wall).
   */
  private carryOverFromGrid(): SaveData | null {
    let src: SaveData | null = null;
    for (const id of SLOT_IDS) {
      const s = this.store.get(id, 'grid');
      if (s && s !== 'corrupt' && (!src || s.savedAt > src.savedAt)) src = s;
    }
    src ??= this.store.legacy(true);
    if (!src) return null;
    const out: SaveData = { v: SAVE_VERSION, savedAt: src.savedAt, pose: { x: 0, z: 0, heading: 0, inCar: false, map: 'grid' }, hour: CARRY_OVER_HOUR };
    if (src.cash !== undefined) out.cash = src.cash;
    if (src.inventory) out.inventory = { records: src.inventory.records, items: src.inventory.items, flags: [] };
    if (src.playerLook !== undefined) out.playerLook = src.playerLook;
    if (src.radioStation) out.radioStation = src.radioStation;
    this.carried = out;
    return out;
  }

  /** Set by `bootSave` when it returned a carry-over from the grid map (see `applyCarryOver`). */
  private carried: SaveData | null = null;
  get hasCarryOver(): boolean { return this.carried !== null; }

  /**
   * Call once after `bind`: puts the carried-over cash, records and items into the live game and writes the first real-map
   * autosave, so the carry-over happens once. Returns whether anything was applied.
   */
  applyCarryOver(now: number = Date.now()): boolean {
    const c = this.carried;
    if (!c || !this.parts) return false;
    this.carried = null;
    const ok = this.loadData(c);
    if (ok) this.autosave(now, true, true);
    return ok;
  }

  /** JSON text for a download. Null for an empty or corrupt slot. */
  exportSlot(id: SlotId): string | null {
    const s = this.store.get(id);
    if (!s || s === 'corrupt') return null;
    return JSON.stringify({ format: EXPORT_FORMAT, v: SAVE_VERSION, exportedAt: Date.now(), slot: id, data: s }, null, 1);
  }

  /** Parses an exported file (or a bare save) without storing it. Null when it is not a usable save. */
  parseImport(text: string): SaveData | null {
    if (text.length > MAX_IMPORT_CHARS) return null;
    try {
      const o = JSON.parse(text) as unknown;
      if (isObj(o) && o.format === EXPORT_FORMAT) return migrateSave(o.data);
      return migrateSave(o);
    } catch { return null; }
  }

  /** Stores an imported save into a manual slot. */
  importInto(id: SlotId, text: string): boolean {
    const s = this.parseImport(text);
    if (!s || !this.store.put(id, s)) return false;
    this.changed();
    return true;
  }
}

/** Download file name for an export: gta-bedstuy-slot1-day3.json */
export function exportFileName(info: SlotInfo): string {
  return `gta-bedstuy-${info.id}-day${info.day + 1}.json`;
}
