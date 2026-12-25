/**
 * PARKED (25 Dec): a parked car far from the player holds only its data (a "shell": body, spec, seed, damage, lights state);
 * its full model is built when the player comes near and let go when they leave. See docs/swarm/tasks/PARKED.md.
 *
 * This file holds the switch, the distances and the builder that decides, once a simulation step, which shell gets a slice of
 * building and which far model is let go. It knows nothing of three.js: `Vehicle` implements `ShellCar`.
 */
import { tierConfig } from '@/render/QualityTier';
import { carPaintConfigured, carPaintTier } from '@/render/CarPaintFx';

let forced: boolean | null = null;
let fromUrl: boolean | null = null;

/** SPIKES: a moving car spawned out of sight is made as a shell and built in slices (off with `?movingshell=0`, and whenever the parked builder is off). */
let movingFromUrl: boolean | null = null;
export function movingShellOn(): boolean {
  if (!parkedBuildOn()) return false;
  if (movingFromUrl === null) {
    movingFromUrl = true;
    try { if (typeof location !== 'undefined' && location.search && new URLSearchParams(location.search).get('movingshell') === '0') movingFromUrl = false; } catch { /* no page: on */ }
  }
  return movingFromUrl;
}
/** True unless the page was opened with `?parkedbuild=0` (or `?lod=0`: without far proxies a shell has nothing to be drawn as). */
export function parkedBuildOn(): boolean {
  if (forced !== null) return forced;
  if (fromUrl === null) {
    fromUrl = true;
    try {
      const s = typeof location !== 'undefined' && location.search ? new URLSearchParams(location.search) : null;
      if (s && (s.get('parkedbuild') === '0' || s.get('lod') === '0')) fromUrl = false;
    } catch { /* no page: on */ }
  }
  return fromUrl;
}
/** Tests and tools: force the switch (null gives it back to the URL). */
export function setParkedBuild(on: boolean | null): void { forced = on; }

/** metres beyond the tier's near distance (where a far car turns into its full model) at which a shell starts to be built */
export const PARKED_LEAD = 50;
/** metres beyond the build ring at which a built parked car is let go */
export const PARKED_HYST = 30;
/** a shell this close to the near distance is built whole at once instead of a slice a step (the builder was outrun) */
export const PARKED_URGENT = 12;
/** damage above which a car is drawn whole at any distance (CarLod's `maxDamage`): such a car is never a shell */
export const PARKED_KEEP_DAMAGE = 0.15;
/** steps after the start in which nothing is let go (the boot compile and the shader warm-up see the cars built at the start) */
export const PARKED_GRACE_STEPS = 600;
/** most models let go in one step */
export const PARKED_DROPS_A_STEP = 2;

/** The distance from the camera inside which a car is drawn as its full model on the current tier (40 m when no tier is set: tests). */
export function parkedNearDist(): number {
  return carPaintConfigured() ? tierConfig(carPaintTier()).carNearDist : 40;
}

/** What the builder needs of a car. */
export interface ShellCar {
  readonly body: { pos: { x: number; z: number } };
  readonly modelBuilt: boolean;
  /** true when the model must be there now (the renderer could not draw the shell, or it is too damaged for a far proxy) */
  wantsModelNow(): boolean;
  /** one slice of the build; true when the model is complete */
  buildModelStep(): boolean;
  buildModelNow(): void;
  /** lets the model go if the car may be a shell now; true when it did */
  dropModel(): boolean;
}

const isShellCar = (c: unknown): c is ShellCar => typeof (c as ShellCar).buildModelStep === 'function';

/** steps a car wanted by the camera keeps its model when the player is far away (ten seconds of play) */
export const PARKED_WANTED_STEPS = 600;

export interface ParkedStats {
  /** models completed, models let go */
  built: number; dropped: number;
  /** models built whole in one step because they were needed at once */
  late: number;
  /** build slices run, the longest one (ms) and which stage it was (0 parts and details, 1 paint, 2 assembly, 3 a whole car) */
  slices: number; worstMs: number; worstStage: number;
  /** longest slice of each stage (ms) */
  stageMs: [number, number, number, number];
  /** as of the last step: cars without and with a model */
  shells: number; models: number;
}

export class ParkedBuilder {
  readonly stats: ParkedStats = { built: 0, dropped: 0, late: 0, slices: 0, worstMs: 0, worstStage: -1, stageMs: [0, 0, 0, 0], shells: 0, models: 0 };
  private step = 0;
  private stage = new WeakMap<ShellCar, number>();
  /** a car a camera away from the player asked for (free camera, a cutscene) keeps its model until this step, or it would be dropped and built whole again every step */
  private keep = new WeakMap<ShellCar, number>();
  constructor(private readonly now: () => number = (): number => (typeof performance !== 'undefined' ? performance.now() : 0)) {}

  /** Call once a simulation step with every car of the street and the player's place. `near` as `parkedNearDist()`. */
  update(cars: readonly unknown[], px: number, pz: number, near: number = parkedNearDist()): void {
    const s = this.stats;
    this.step++;
    const build = near + PARKED_LEAD, drop = build + PARKED_HYST, urgent = near + PARKED_URGENT;
    const build2 = build * build, drop2 = drop * drop;
    let best: ShellCar | null = null, bestD = Infinity, drops = 0, shells = 0, models = 0;
    for (let i = 0; i < cars.length; i++) {
      const c = cars[i];
      if (!isShellCar(c)) continue;
      const dx = c.body.pos.x - px, dz = c.body.pos.z - pz, d2 = dx * dx + dz * dz;
      if (!c.modelBuilt) {
        shells++;
        if (c.wantsModelNow()) { this.timed(3, () => c.buildModelNow()); s.late++; s.built++; shells--; models++; this.keep.set(c, this.step + PARKED_WANTED_STEPS); continue; }
        if (d2 < build2 && d2 < bestD) { best = c; bestD = d2; }
      } else {
        models++;
        if (d2 > drop2 && drops < PARKED_DROPS_A_STEP && this.step > PARKED_GRACE_STEPS && this.step > (this.keep.get(c) ?? 0) && c.dropModel()) { drops++; s.dropped++; models--; shells++; }
      }
    }
    if (best) {
      if (bestD < urgent * urgent) { this.timed(3, () => best!.buildModelNow()); s.late++; s.built++; shells--; models++; }
      else {
        const st = this.stage.get(best) ?? 0;
        let done = false;
        this.timed(Math.min(2, st), () => { done = best!.buildModelStep(); });
        if (done) { this.stage.delete(best); s.built++; shells--; models++; } else this.stage.set(best, st + 1);
      }
    }
    s.shells = shells; s.models = models;
  }

  private timed(stage: number, f: () => void): void {
    const s = this.stats, t0 = this.now();
    f();
    const ms = this.now() - t0;
    s.slices++;
    if (ms > s.stageMs[stage]) s.stageMs[stage] = ms;
    if (ms > s.worstMs) { s.worstMs = ms; s.worstStage = stage; }
  }
}
