/**
 * STOPS2 (24 Dec): new people without the stop, for a player who starts at once.
 *
 * PICFIX made the looks while the title screen is up (`pedPrewarm.ts`). A player who presses Space straight away still met the
 * first person of every new look in play: one frame that paints a map and builds three levels of body and clothes (the 13 worst
 * frames of a 740 m drive, `docs/swarm/tasks/PICFIX.md` section 2). This is the cure for that player:
 *
 * 1. `defer` (given to `pedMesh.setLookDefer` while it is on): when the street picks a civilian whose look is not made yet, the look
 *    goes into a queue and the newcomer is built as somebody who exists already (same group, sex and age first; then sex and age;
 *    then age). That is what the wardrobe does at its cap, so nothing new is seen: no pop, the person keeps that look for life.
 *    The random draws are the ones made before: the pick happens first, in `buildMhPedModel`, and a stand-in of the same age
 *    takes the same draws afterwards. If nobody of that age exists yet, the nearest age stands in (adult for elder, teen for child,
 *    then anybody): the draws that follow come from that newcomer's own stream, so nobody else changes. Only a person who is not a
 *    civilian, or a street with nobody made, is built at once (the first child of a session cost 0.8 s in one frame of the probe).
 * 2. `step(budgetMs)`, once a frame during play: works on the queued look for about that long (`lookSteps`: the map in slices of
 *    a thousand texels, then one detail level per slice). With an empty queue and room in the wardrobe it thinks of a new person
 *    from a random stream of its own (no simulation stream is read), so the wardrobe fills in the first minutes of play.
 *
 * The longest single slice is one detail level of clothes and hair (not cut here: that code belongs to the garment seats).
 * Memory: the number of looks is the wardrobe's cap as before. With `upload` set the finished map is sent to the graphics card at once,
 * so on the phone tier its canvas is emptied then (as after any upload) and no canvas waits for a first wearer.
 */
import { Rng } from '@/core/Rng';
import type { IMaterialLibrary } from '@/world/types';
import { PED_SPECS } from '@/textures/painters/ped';
import { forgeHold, lookMap, lookReady, lookSteps, peopleReady, pickStreetLook, setLookDefer } from '@/entities/models/pedMesh';
import { torsoBandsSteps } from '@/entities/models/pedProportions';
import { pedPhone } from '@/entities/models/pedBodyHi';
import { wardrobeLooks, wardrobeRoom } from '@/textures/painters/pedWardrobe';

export interface PeopleForgeOptions {
  now?: () => number;
  /** the slices of one look (tests); default `lookSteps` */
  steps?: (variant: number) => Generator<void, void, void>;
  ready?: (variant: number) => boolean;
  /** looks that may stand in, ascending (tests); default the street's own looks that are ready */
  made?: () => number[];
  /** thinks of a new person and returns the look (tests); default the street's pick from the forge's own stream */
  think?: (rng: Rng) => number;
  room?: () => number;
  peopleReady?: () => boolean;
  /**
   * Called with the painted map of each look the forge finishes: give it `(t) => renderer.initTexture(t)` so the map goes to the
   * graphics card then, not in the frame of its first wearer (and on the phone tier its canvas is emptied at once, as after any upload).
   */
  upload?: (map: import('three').Texture) => void;
  /** group, sex, age and role of a look (tests); default from PED_SPECS */
  who?: (variant: number) => { group: string; sex: string; age: string; role: string } | null;
}

/** default work per frame in play (ms), and in the opening scene where nobody steers */
export const FORGE_BUDGET_MS = 1.5;
export const FORGE_BUDGET_SCENE_MS = 3;

export class PeopleForge {
  /** looks finished by the forge */
  built = 0;
  /** newcomers who were given a stand-in */
  deferred = 0;
  /** newcomers built at once because nobody could stand in */
  direct = 0;
  /** longest single slice so far (ms) */
  worstSliceMs = 0;
  private readonly rng = new Rng('people-forge');
  private readonly queue: number[] = [];
  private job: Generator<void, void, void> | null = null;
  private jobLook = -1;
  private misses = 0;
  private thinkDone = false;
  private readonly now: () => number;
  private readonly stepsOf: (variant: number) => Generator<void, void, void>;
  private readonly ready: (variant: number) => boolean;
  private readonly made: () => number[];
  private readonly think: (rng: Rng) => number;
  private readonly room: () => number;
  private readonly pplReady: () => boolean;
  private readonly who: NonNullable<PeopleForgeOptions['who']>;
  private on = false;

  constructor(private readonly materials: IMaterialLibrary | null, private readonly o: PeopleForgeOptions = {}) {
    const m = materials as IMaterialLibrary;
    this.now = o.now ?? ((): number => performance.now());
    this.stepsOf = o.steps ?? (function* (v): Generator<void, void, void> { yield* lookSteps(m, v); yield; yield* torsoBandsSteps(v); });      // SPIKES: and the torso bands the first animated frame of a look needs
    this.ready = o.ready ?? ((v): boolean => lookReady(m, v));
    // only people of the street (the wardrobe's own list): never the player's look or a story character's, whose maps are made too
    this.made = o.made ?? ((): number[] => wardrobeLooks().filter((v) => lookReady(m, v)).sort((x, y) => x - y));
    this.think = o.think ?? pickStreetLook;
    this.room = o.room ?? ((): number => wardrobeRoom(pedPhone()));
    this.pplReady = o.peopleReady ?? peopleReady;
    this.who = o.who ?? ((v) => { const s = PED_SPECS[v]; return s ? { group: s.group ?? '', sex: s.sex ?? '', age: s.age ?? 'adult', role: s.role } : null; });
  }

  /** Looks waiting or being made. */
  get pending(): number { return this.queue.length + (this.job ? 1 : 0); }
  get enabled(): boolean { return this.on; }

  /** Turns the stand-ins on (play) or off (title, tests, sheets: every look is built when asked for, as before). */
  enable(on: boolean): void {
    if (on === this.on) return;
    this.on = on;
    setLookDefer(on ? (_m, v): number => this.defer(v) : null);
  }

  /** The look to build now for a street pick of `variant`: itself when it is made, else somebody who exists; queues what is missing. */
  defer(variant: number): number {
    if (this.ready(variant)) return variant;
    const w = this.who(variant);
    if (!w || w.role !== 'civilian') { this.direct++; return variant; }
    const made = this.made();
    const same: number[] = [], sexAge: number[] = [], age: number[] = [], near: number[] = [], any: number[] = [];
    const minor = (a: string): boolean => a === 'kid' || a === 'teen';
    for (const v of made) {
      const o = this.who(v);
      if (!o || o.role !== 'civilian') continue;
      any.push(v);
      if (minor(o.age) === minor(w.age)) near.push(v);
      if (o.age !== w.age) continue;
      age.push(v);
      if (o.sex === w.sex) { sexAge.push(v); if (o.group === w.group) same.push(v); }
    }
    const pool = same.length ? same : sexAge.length ? sexAge : age.length ? age : near.length ? near : any;
    if (!pool.length) { this.direct++; return variant; }
    this.want(variant);
    this.deferred++;
    return pool[variant % pool.length];
  }

  /** Queues a look to be made (once). */
  want(variant: number): void {
    if (variant === this.jobLook || this.queue.includes(variant) || this.ready(variant)) return;
    this.queue.push(variant);
  }

  /** Works for about `budgetMs`. Call once a frame while the game runs. Returns the milliseconds it took. */
  step(budgetMs = FORGE_BUDGET_MS): number {
    if (!this.pplReady() || forgeHold.on) return 0;
    const t0 = this.now();
    let t = t0;
    for (;;) {
      if (!this.job && !this.nextJob()) break;
      let done = false;
      try { done = this.job!.next().done === true; } catch { done = true; } // a failed bake must never stop the game: the look is built on demand like any other
      const t1 = this.now();
      if (t1 - t > this.worstSliceMs) this.worstSliceMs = t1 - t;
      t = t1;
      if (done) {
        const look = this.jobLook;
        this.job = null; this.jobLook = -1; this.built++;
        if (this.o.upload && this.materials) { try { const map = lookMap(this.materials, look); if (map) this.o.upload(map); } catch { /* uploaded at first sight instead */ } }
      }
      if (t - t0 >= budgetMs) break;
    }
    return t - t0;
  }

  private nextJob(): boolean {
    while (this.queue.length) {
      const v = this.queue.shift()!;
      if (this.ready(v)) continue; // the street built it at once meanwhile
      this.job = this.stepsOf(v); this.jobLook = v;
      return true;
    }
    // nothing asked for: think of a new person while the wardrobe has room (one pick in five is a named person who may exist: try again next frame)
    if (this.thinkDone || this.room() <= 0) { this.thinkDone = true; return false; }
    const v = this.think(this.rng);
    if (this.ready(v)) { if (++this.misses > 60) this.thinkDone = true; return false; }
    this.misses = 0;
    this.job = this.stepsOf(v); this.jobLook = v;
    return true;
  }

  dispose(): void { this.enable(false); this.queue.length = 0; this.job = null; this.jobLook = -1; }
}
