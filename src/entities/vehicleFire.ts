/**
 * CARFIRE: what happens to a wrecked car (owner, 15 Dec: "Smoke, fire and an explosion").
 *
 * The rules live here and draw nothing: `CarFireSim` watches the cars, asks a `FireFx` to show smoke, flames and the blast
 * (the drawing is `src/render/fx/vehicleFireView.ts`), and, when a burning car blows up, pushes and hurts what is near it
 * through the game's own combat and physics. Everything here is plain numbers, so the tests run it with a stub `FireFx`.
 *
 *   health lost    what happens
 *   0.75 and over  SMOKING: grey wisps from the engine bay, darker and thicker as the car gets worse
 *   0.95 and over  BURNING: flames from the bonnet gaps and under the car, a black column, a flicker light (nearest car only);
 *                  after a fuse of 5 to 8 seconds (seeded per car) it EXPLODES, once
 *   exploded       a fireball, debris, a scorch mark; the car becomes a burnt shell (`Vehicle.setBurnt`) that stays until
 *                  it is streamed out. The blast shoves cars and people, hurts adults by distance (a blast force through
 *                  `Combat.hurt`, so blood, knock-downs and the street's reaction come with it), hurts the player (more on
 *                  foot beside it than inside another car), sets cars within IGNITE_R on fire, and is a serious crime if
 *                  the player is near.
 *
 * Lead's line (rule 5): children and teenagers are never hurt. A blast shoves them and they run; they take no damage.
 */
import type { EventBus } from '@/core/Events';
import type { Vec2 } from '@/core/Math2';
import { forwardFromHeading, perpRight } from '@/core/Math2';
import type { Vehicle } from '@/entities/Vehicle';

export type FireTier = 'phone' | 'low' | 'medium' | 'high';

/** Health lost at which a car starts to smoke and to burn (the stage names in carDamage.ts: `damageStage`). */
export const SMOKE_AT = 0.75;
export const BURN_AT = 0.95;
/** Seconds a burning car burns before it blows: 5 to 8, seeded per car. */
export const FUSE_MIN = 5;
export const FUSE_SPAN = 3;
/** Seconds a burnt shell keeps a thin trickle of smoke. */
export const SHELL_SMOKE_SECONDS = 25;
/** Cars farther than this from the camera focus are not simulated or drawn (m). */
export const FIRE_RANGE = 130;

/** Blast reach (m): people hurt inside HARM_R; people and cars shoved inside PUSH_R; cars set alight inside IGNITE_R. */
export const HARM_R = 10;
export const PUSH_R = 18;
export const IGNITE_R = 6;
/** Most health a blast takes from an adult standing at the car (the person's own `DAMAGE.blast` is 60), and from the player on foot. */
export const PERSON_DAMAGE = 70;
export const PLAYER_DAMAGE = 55;
/** Share of the player's blast damage when he sits in some other car, and when he sits in the car that blows. */
export const PLAYER_IN_OTHER_CAR = 0.4;
export const PLAYER_IN_THIS_CAR = 0.8;
/** The player this close (m) is seen to have done it: the police are told. */
export const CRIME_RANGE = 90;

/** Hard caps on what lives at once, by tier. `rate` scales how many particles each burning car makes per second. */
export const FIRE_CAPS: Record<FireTier, { smoke: number; fire: number; debris: number; scorch: number; rate: number; light: boolean }> = {
  phone: { smoke: 56, fire: 48, debris: 6, scorch: 2, rate: 0.5, light: false },
  low: { smoke: 110, fire: 90, debris: 10, scorch: 4, rate: 0.7, light: false },
  medium: { smoke: 200, fire: 160, debris: 18, scorch: 8, rate: 1, light: true },
  high: { smoke: 320, fire: 240, debris: 28, scorch: 12, rate: 1.2, light: true },
};

const sstep = (a: number, b: number, x: number): number => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const hash01 = (s: string): number => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } h ^= h >>> 15; h = Math.imul(h, 2246822519); h ^= h >>> 13; return (h >>> 0) / 4294967296; };

export type BurnStage = 'none' | 'smoking' | 'burning' | 'burnt';

/** The stage a car's health puts it in (a burnt shell stays burnt). */
export function burnStageOf(damage: number, burnt: boolean): BurnStage {
  if (burnt) return 'burnt';
  if (damage >= BURN_AT) return 'burning';
  if (damage >= SMOKE_AT) return 'smoking';
  return 'none';
}
/** 0 at the first wisp, 1 at the point it catches fire: wisps get darker and thicker with it. */
export function smokeLevel(damage: number): number { return sstep(SMOKE_AT, BURN_AT, damage); }
/** Seconds a car burns before it blows. */
export function fuseOf(id: string): number { return FUSE_MIN + FUSE_SPAN * hash01(`${id}:fuse`); }
/** 1 at the centre of the blast to 0 at `radius` (smooth). */
export function falloff(dist: number, radius: number): number { const t = Math.min(1, Math.max(0, dist / radius)); return (1 - t) * (1 - t); }
/** Health taken from an adult `dist` metres from the blast. */
export function personDamage(dist: number): number { return dist >= HARM_R ? 0 : Math.round(PERSON_DAMAGE * falloff(dist, HARM_R)); }
/** Speed (m/s) a person or car is shoved away at `dist` metres. */
export function pushSpeed(dist: number, top: number): number { return dist >= PUSH_R ? 0 : top * falloff(dist, PUSH_R); }

/** What the drawing has to offer. Positions are world metres; `y` is height above the road. */
export interface FireFx {
  /** one smoke puff: `level` 0..1 is how dark and thick (0 = light grey wisp, 1 = black) */
  smoke(x: number, y: number, z: number, level: number, wx: number, wz: number): void;
  /** one flame tongue */
  flame(x: number, y: number, z: number, size: number): void;
  /** the blast at a point: flash, fireball, black smoke, debris, scorch */
  blast(x: number, z: number, size: number): void;
  /** the flicker light, or null when no car burns near (medium and high only; `k` is the flicker 0..1) */
  light(x: number, y: number, z: number, k: number): void;
  noLight(): void;
}

/** What the sim needs of a person: the pedestrians and officers `Combat` can hurt. */
export interface BlastVictim {
  id: string;
  body: { pos: Vec2; vel: Vec2 };
  /** children and teenagers (Pedestrian.isMinor): shoved, never hurt */
  isMinor?: boolean;
  flee?(from: Vec2, seconds: number): void;
}

export interface FireDeps {
  events: EventBus;
  fx: FireFx;
  tier: FireTier;
  vehicles(): Iterable<Vehicle>;
  peds(): Iterable<BlastVictim>;
  /** a blast landed on an adult: `combat.hurt(p, 'blast', 'shot', from, false, damage)` */
  hurt(p: BlastVictim, from: Vec2, damage: number): void;
  player: { body: { pos: Vec2; vel: Vec2 }; inVehicle: boolean; vehicle: Vehicle | null };
  /** the player's health (Combat's own `PlayerVitals`): `hurt(damage)` gives stagger, knock-down or knock-out */
  vitals?: { hurt(damage: number): string };
  /** the blast was felt by the player: a camera shake 0..1 */
  nudge?: (amount: number) => void;
  /** wind as a vector in m/s (the weather); absent = still air */
  wind?: () => Vec2;
}

interface Burn {
  t: number;
  fuse: number;
  boomed: boolean;
  /** seconds since the explosion (shell smoke) */
  since: number;
  acc: { smoke: number; flame: number; col: number };
}

export class CarFireSim {
  private readonly burns = new WeakMap<Vehicle, Burn>();
  /** cars blown up so far (tests, stats) */
  explosions = 0;
  /** cars burning or smoking in range this frame */
  burning = 0;
  smoking = 0;
  private clock = 0;

  constructor(private readonly d: FireDeps) {}

  private burnOf(v: Vehicle): Burn {
    let b = this.burns.get(v);
    if (!b) { b = { t: 0, fuse: fuseOf(v.body.id), boomed: false, since: 0, acc: { smoke: 0, flame: 0, col: 0 } }; this.burns.set(v, b); }
    return b;
  }

  update(dt: number, focus: Vec2): void {
    if (!(dt > 0)) return;
    dt = Math.min(dt, 0.1);
    this.clock += dt;
    const caps = FIRE_CAPS[this.d.tier], fx = this.d.fx;
    const w = this.d.wind?.() ?? { x: 0, z: 0 };
    let nearest: Vehicle | null = null, nd = Infinity;
    this.burning = 0; this.smoking = 0;
    const blow: Vehicle[] = [];
    for (const v of this.d.vehicles()) {
      const stage = burnStageOf(v.damage, v.burnt);
      if (stage === 'none') continue;
      const p = v.body.pos;
      const dist = Math.hypot(p.x - focus.x, p.z - focus.z);
      if (dist > FIRE_RANGE) continue;
      const b = this.burnOf(v);
      const f = forwardFromHeading(v.body.heading), r = perpRight(f);
      const L = v.spec.length, W = v.spec.width, H = v.spec.height;
      // the engine bay: a third of the length ahead of the middle, lifted a little as the bonnet springs
      const nose = { x: p.x + f.x * L * 0.3, z: p.z + f.z * L * 0.3 };
      if (stage === 'smoking') {
        this.smoking++;
        const lvl = smokeLevel(v.damage);
        b.acc.smoke += dt * (3 + 9 * lvl) * caps.rate;
        while (b.acc.smoke >= 1) { b.acc.smoke -= 1; const j = (Math.random() - 0.5) * W * 0.5; fx.smoke(nose.x + r.x * j, H * 0.55, nose.z + r.z * j, lvl * 0.55, w.x, w.z); }
      } else if (stage === 'burning') {
        this.burning++;
        b.t += dt;
        const k = Math.min(1, b.t / 1.5); // flames build over the first moments
        b.acc.flame += dt * 34 * k * caps.rate;
        while (b.acc.flame >= 1) {
          b.acc.flame -= 1;
          const under = Math.random() < 0.3;
          const a = under ? (Math.random() - 0.5) * L * 0.8 : L * (0.12 + 0.3 * Math.random());
          const j = (Math.random() - 0.5) * W * 0.7;
          fx.flame(p.x + f.x * a + r.x * j, under ? 0.15 : H * 0.5, p.z + f.z * a + r.z * j, 0.55 + 0.5 * Math.random());
        }
        b.acc.smoke += dt * 13 * k * caps.rate;
        while (b.acc.smoke >= 1) { b.acc.smoke -= 1; const j = (Math.random() - 0.5) * W * 0.5; fx.smoke(nose.x + r.x * j, H * 0.6, nose.z + r.z * j, 1, w.x, w.z); }
        if (dist < nd) { nd = dist; nearest = v; }
        if (b.t >= b.fuse && !b.boomed) blow.push(v);
      } else { // burnt: a thin trickle for a while
        b.since += dt;
        if (b.since < SHELL_SMOKE_SECONDS) {
          b.acc.smoke += dt * 2.2 * (1 - b.since / SHELL_SMOKE_SECONDS) * caps.rate;
          while (b.acc.smoke >= 1) { b.acc.smoke -= 1; fx.smoke(p.x + (Math.random() - 0.5) * W * 0.5, H * 0.7, p.z + (Math.random() - 0.5) * L * 0.4, 0.8, w.x, w.z); }
        }
      }
    }
    if (nearest && caps.light) {
      const p = nearest.body.pos;
      const flick = 0.55 + 0.45 * Math.sin(this.clock * 23) * Math.sin(this.clock * 9.3 + 1.7);
      fx.light(p.x, nearest.spec.height * 0.8, p.z, Math.max(0.2, flick));
    } else fx.noLight();
    for (const v of blow) this.explode(v);
  }

  /** Blow a car up now (also for a mission or a test). Once only: a car that has exploded does not explode again. */
  explode(v: Vehicle): boolean {
    const b = this.burnOf(v);
    if (b.boomed || v.burnt) return false;
    b.boomed = true;
    this.explosions++;
    const c = { x: v.body.pos.x, z: v.body.pos.z };
    const size = Math.max(3.4, v.spec.length * 0.8);
    v.setBurnt();
    this.d.fx.blast(c.x, c.z, size);
    // --- people
    const pl = this.d.player, pp = pl.body.pos;
    for (const p of this.d.peds()) {
      const dx = p.body.pos.x - c.x, dz = p.body.pos.z - c.z, dist = Math.hypot(dx, dz);
      if (dist >= PUSH_R) continue;
      const m = Math.hypot(dx, dz) || 1;
      const sp = pushSpeed(dist, 7.5);
      p.body.vel.x += (dx / m) * sp; p.body.vel.z += (dz / m) * sp;
      if (p.isMinor) { p.flee?.(c, 8); continue; } // pushed and scared, never hurt
      const dmg = personDamage(dist);
      if (dmg > 0) this.d.hurt(p, c, dmg);
      else p.flee?.(c, 7);
    }
    // --- the player
    const pd = Math.hypot(pp.x - c.x, pp.z - c.z);
    if (pd < PUSH_R) {
      const dx = pp.x - c.x, dz = pp.z - c.z, m = pd || 1;
      const inThis = pl.inVehicle && pl.vehicle === v;
      if (!pl.inVehicle) { const sp = pushSpeed(pd, 7.5); pl.body.vel.x += (dx / m) * sp; pl.body.vel.z += (dz / m) * sp; }
      const share = inThis ? PLAYER_IN_THIS_CAR : pl.inVehicle ? PLAYER_IN_OTHER_CAR : 1;
      const dmg = inThis ? PLAYER_DAMAGE * share : PLAYER_DAMAGE * falloff(pd, HARM_R) * share;
      if (dmg > 0.5) this.d.vitals?.hurt(Math.round(dmg));
      this.d.nudge?.(Math.min(1, 0.25 + 0.75 * falloff(pd, PUSH_R * 1.6)));
    }
    // --- the cars
    for (const o of this.d.vehicles()) {
      if (o === v) continue;
      const dx = o.body.pos.x - c.x, dz = o.body.pos.z - c.z, dist = Math.hypot(dx, dz);
      if (dist >= PUSH_R) continue;
      const m = dist || 1;
      o.blastShove(dx / m, dz / m, pushSpeed(dist, 9), 0.12 * falloff(dist, PUSH_R));
      if (dist < IGNITE_R && !o.burnt && o.damage < BURN_AT) o.damage = BURN_AT + 0.01; // set alight: its own fuse starts
    }
    // --- the street: sound, and the police if the player is near
    this.d.events.emit('explosion', { pos: c, dist: pd });
    if (pd <= CRIME_RANGE) this.d.events.emit('crime', { type: 'explosion', pos: c });
    return true;
  }
}
