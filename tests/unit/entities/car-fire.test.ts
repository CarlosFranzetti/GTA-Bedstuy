/** CARFIRE: stages at the right health, one explosion, damage by distance, minors never hurt, particle caps per tier. */
import { describe, it, expect, vi, beforeAll } from 'vitest';
import * as THREE from 'three';
import { Vehicle, VEHICLE_SPECS } from '@/entities/Vehicle';
import { EventBus } from '@/core/Events';
import type { IMaterialLibrary } from '@/world/types';
import {
  BURN_AT, CarFireSim, FIRE_CAPS, FUSE_MIN, FUSE_SPAN, HARM_R, IGNITE_R, PERSON_DAMAGE, PUSH_R, SMOKE_AT, burnStageOf, falloff, fuseOf, personDamage, pushSpeed, smokeLevel,
  type BlastVictim, type FireFx, type FireTier,
} from '@/entities/vehicleFire';
import { damageStage } from '@/entities/models/carDamage';
import { VehicleFireView } from '@/render/fx/vehicleFireView';
import { boomLevel, BOOM_PEAK } from '@/audio/boom';
import { HeatModel } from '@/game/police/heat';

const mat = () => new THREE.MeshStandardMaterial();
const mats: IMaterialLibrary = { get: () => mat(), awning: () => mat(), sign: () => mat(), carPaint: () => mat(), setNight: () => {} };
const car = (id: string, x: number, z: number, events = new EventBus()) => new Vehicle(id, VEHICLE_SPECS.sedan, { x, z }, 0, mats, events);

class StubFx implements FireFx {
  smokes = 0; flames = 0; blasts = 0; lights = 0; noLights = 0;
  smoke(): void { this.smokes++; }
  flame(): void { this.flames++; }
  blast(): void { this.blasts++; }
  light(): void { this.lights++; }
  noLight(): void { this.noLights++; }
}
const person = (id: string, x: number, z: number, minor = false): BlastVictim & { fled: number } => {
  const p = { id, body: { pos: { x, z }, vel: { x: 0, z: 0 } }, isMinor: minor, fled: 0, flee() { p.fled++; } };
  return p;
};
function world(tier: FireTier = 'medium') {
  const events = new EventBus(), fx = new StubFx();
  const cars: Vehicle[] = [], peds: BlastVictim[] = [];
  const hurt = vi.fn();
  const vitals = { hurt: vi.fn((d: number) => (d > 0 ? 'down' : 'ignored')) };
  const pl = { body: { pos: { x: 60, z: 60 }, vel: { x: 0, z: 0 } }, inVehicle: false, vehicle: null as Vehicle | null };
  const crimes: string[] = [], booms: number[] = [];
  events.on('crime', (c) => crimes.push(c.type));
  events.on('explosion', (e) => booms.push(e.dist));
  const sim = new CarFireSim({ events, fx, tier, vehicles: () => cars, peds: () => peds, hurt, player: pl, vitals });
  return { events, fx, cars, peds, hurt, vitals, pl, crimes, booms, sim };
}
const run = (sim: CarFireSim, secs: number, at = { x: 0, z: 0 }) => { for (let t = 0; t < secs; t += 1 / 30) sim.update(1 / 30, at); };

describe('stages', () => {
  it('trigger at the right health', () => {
    expect(burnStageOf(0.5, false)).toBe('none');
    expect(burnStageOf(SMOKE_AT - 0.001, false)).toBe('none');
    expect(burnStageOf(SMOKE_AT, false)).toBe('smoking');
    expect(burnStageOf(BURN_AT - 0.001, false)).toBe('smoking');
    expect(burnStageOf(BURN_AT, false)).toBe('burning');
    expect(burnStageOf(0.3, true)).toBe('burnt');
    // the same thresholds as the stage names in carDamage.ts
    expect(damageStage(SMOKE_AT)).toBe('smoking');
    expect(damageStage(BURN_AT)).toBe('burning');
  });
  it('smoke gets thicker with damage and the fuse is 5 to 8 s', () => {
    expect(smokeLevel(SMOKE_AT)).toBe(0); expect(smokeLevel(BURN_AT)).toBe(1);
    expect(smokeLevel(0.85)).toBeGreaterThan(0.2); expect(smokeLevel(0.85)).toBeLessThan(0.8);
    for (let i = 0; i < 50; i++) { const f = fuseOf(`c${i}`); expect(f).toBeGreaterThanOrEqual(FUSE_MIN); expect(f).toBeLessThanOrEqual(FUSE_MIN + FUSE_SPAN); }
  });
  it('a healthy car makes nothing; a smoking car smokes; a burning car flames and blows after its fuse', () => {
    const w = world();
    const v = car('a', 0, 0); w.cars.push(v);
    run(w.sim, 3); expect(w.fx.smokes + w.fx.flames).toBe(0);
    v.damage = 0.85; run(w.sim, 3);
    expect(w.fx.smokes).toBeGreaterThan(5); expect(w.fx.flames).toBe(0); expect(v.burnt).toBe(false);
    v.damage = 0.96; const s0 = w.fx.smokes; run(w.sim, 3);
    expect(w.fx.flames).toBeGreaterThan(20); expect(w.fx.smokes).toBeGreaterThan(s0); expect(w.fx.lights).toBeGreaterThan(0);
    expect(w.sim.explosions).toBe(0);
    run(w.sim, FUSE_MIN + FUSE_SPAN);
    expect(w.sim.explosions).toBe(1); expect(v.burnt).toBe(true); expect(v.damage).toBe(1);
  });
  it('no flicker light on phone and low', () => {
    for (const tier of ['phone', 'low'] as const) {
      const w = world(tier); const v = car('a', 0, 0); v.damage = 0.97; w.cars.push(v); run(w.sim, 2);
      expect(w.fx.lights).toBe(0); expect(FIRE_CAPS[tier].light).toBe(false);
    }
    expect(FIRE_CAPS.medium.light && FIRE_CAPS.high.light).toBe(true);
  });
  it('cars out of range are left alone', () => {
    const w = world(); const v = car('far', 400, 0); v.damage = 0.97; w.cars.push(v); run(w.sim, 12);
    expect(w.sim.explosions).toBe(0); expect(w.fx.flames).toBe(0);
  });
});

describe('the explosion', () => {
  it('happens once and leaves a burnt, undrivable shell', () => {
    const w = world(); const v = car('a', 0, 0); v.damage = 0.97; w.cars.push(v);
    run(w.sim, 20);
    expect(w.sim.explosions).toBe(1); expect(w.fx.blasts).toBe(1); expect(w.booms.length).toBe(1);
    expect(w.sim.explode(v)).toBe(false);
    run(w.sim, 20); expect(w.fx.blasts).toBe(1);
    v.setInput({ throttle: 1, steer: 0, brake: false, handbrake: false, horn: false });
    for (let i = 0; i < 120; i++) v.update(1 / 60);
    expect(Math.hypot(v.body.vel.x, v.body.vel.z)).toBeLessThan(0.2);
    let glass: boolean | null = null; v.object3D.traverse((o) => { if (o.name === 'glass') glass = o.visible; });
    expect(glass).toBe(false);
  });
  it('hurts adults by distance and only inside HARM_R', () => {
    expect(personDamage(0)).toBe(PERSON_DAMAGE);
    expect(personDamage(3)).toBeGreaterThan(personDamage(6));
    expect(personDamage(HARM_R)).toBe(0);
    expect(falloff(0, 10)).toBe(1); expect(falloff(10, 10)).toBe(0);
    expect(pushSpeed(PUSH_R, 9)).toBe(0); expect(pushSpeed(2, 9)).toBeGreaterThan(pushSpeed(10, 9));
    const w = world(); const v = car('a', 0, 0); w.cars.push(v);
    const near = person('near', 2, 0), mid = person('mid', 7, 0), far = person('far', 30, 0);
    w.peds.push(near, mid, far);
    w.sim.explode(v);
    const hits = w.hurt.mock.calls.map((c) => [(c[0] as BlastVictim).id, c[2] as number]);
    expect(hits.map((h) => h[0])).toEqual(['near', 'mid']);
    expect((hits[0][1] as number)).toBeGreaterThan(hits[1][1] as number);
    expect(far.body.vel.x).toBe(0);
    expect(near.body.vel.x).toBeGreaterThan(mid.body.vel.x); // shoved away from the car
  });
  it('never hurts children or teenagers: they are shoved and run', () => {
    const w = world(); const v = car('a', 0, 0); w.cars.push(v);
    const kid = person('kid', 1.5, 0, true), teen = person('teen', 0, -3, true);
    w.peds.push(kid, teen);
    w.sim.explode(v);
    expect(w.hurt).not.toHaveBeenCalled();
    expect(kid.body.vel.x).toBeGreaterThan(1); expect(teen.body.vel.z).toBeLessThan(-1);
    expect(kid.fled).toBe(1); expect(teen.fled).toBe(1);
  });
  it('hurts the player by distance, less inside another car, and tells the police when he is near', () => {
    const w = world(); const v = car('a', 0, 0); w.cars.push(v);
    w.pl.body.pos.x = 3; w.pl.body.pos.z = 0;
    w.sim.explode(v);
    const onFoot = w.vitals.hurt.mock.calls[0][0] as number;
    expect(onFoot).toBeGreaterThan(20); expect(w.pl.body.vel.x).toBeGreaterThan(1);
    expect(w.crimes).toEqual(['explosion']);
    const w2 = world(); const v2 = car('a', 0, 0); w2.cars.push(v2); w2.pl.body.pos.x = 3; w2.pl.body.pos.z = 0; w2.pl.inVehicle = true; w2.pl.vehicle = car('b', 3, 0);
    w2.sim.explode(v2);
    expect(w2.vitals.hurt.mock.calls[0][0] as number).toBeLessThan(onFoot * 0.5);
    const w3 = world(); const v3 = car('a', 0, 0); w3.cars.push(v3); w3.pl.body.pos.x = 40; w3.pl.body.pos.z = 0;
    w3.sim.explode(v3);
    expect(w3.vitals.hurt).not.toHaveBeenCalled(); // 40 m is outside the blast
    const w4 = world(); const v4 = car('a', 0, 0); w4.cars.push(v4); w4.pl.body.pos.x = 200; w4.pl.body.pos.z = 0;
    w4.sim.explode(v4);
    expect(w4.crimes).toEqual([]); // too far to be seen doing it
  });
  it('shoves nearby cars and sets those inside IGNITE_R on fire, which then blow in turn', () => {
    const w = world(); const v = car('a', 0, 0); const close = car('b', 4, 0), mid = car('c', 12, 0), far = car('d', 40, 0);
    w.cars.push(v, close, mid, far);
    w.sim.explode(v);
    expect(close.body.vel.x).toBeGreaterThan(close.body.vel.x * 0 + 1);
    expect(mid.body.vel.x).toBeGreaterThan(0); expect(mid.body.vel.x).toBeLessThan(close.body.vel.x);
    expect(far.body.vel.x).toBe(0);
    expect(burnStageOf(close.damage, close.burnt)).toBe('burning');
    expect(close.body.pos.x).toBeLessThan(IGNITE_R);
    expect(burnStageOf(mid.damage, mid.burnt)).not.toBe('burning');
    run(w.sim, FUSE_MIN + FUSE_SPAN + 1);
    expect(close.burnt).toBe(true); expect(w.sim.explosions).toBe(2);
  });
  it('is a serious crime for the heat model (a star when seen)', () => {
    const h = new HeatModel();
    const r = h.crime('explosion', true, 0);
    expect(r.stars).toBe(1);
  });
});

describe('particle caps per tier', () => {
  beforeAll(() => {
    const ctx = { createRadialGradient: () => ({ addColorStop() {} }), fillRect() {}, beginPath() {}, arc() {}, fill() {} };
    (globalThis as unknown as { document: unknown }).document = { createElement: () => ({ width: 0, height: 0, getContext: () => ctx }) };
  });
  it('never holds more than the tier allows, and draws in at most four calls', () => {
    for (const tier of ['phone', 'low', 'medium', 'high'] as const) {
      const view = new VehicleFireView(new THREE.Group(), tier);
      const cap = FIRE_CAPS[tier];
      for (let car = 0; car < 3; car++) for (let i = 0; i < 400; i++) { view.smoke(car * 5, 1, 0, 1, 0, 0); view.flame(car * 5, 1, 0, 0.8); }
      for (let i = 0; i < 6; i++) view.blast(i * 4, 0, 4);
      view.update(0.016);
      const c = view.counts();
      expect(c.smoke).toBeLessThanOrEqual(cap.smoke); expect(c.fire).toBeLessThanOrEqual(cap.fire);
      expect(c.debris).toBeLessThanOrEqual(cap.debris); expect(c.scorch).toBeLessThanOrEqual(cap.scorch);
      expect(c.smoke).toBeGreaterThan(0); expect(c.fire).toBeGreaterThan(0);
      expect(view.drawCalls()).toBeLessThanOrEqual(4);
      view.dispose();
    }
    expect(FIRE_CAPS.phone.smoke + FIRE_CAPS.phone.fire).toBeLessThan(FIRE_CAPS.high.smoke + FIRE_CAPS.high.fire);
  });
  it('three burning cars through the real sim and view stay inside the caps (tris and draws reported)', () => {
    for (const tier of ['phone', 'low'] as const) {
      const events = new EventBus(), view = new VehicleFireView(new THREE.Group(), tier);
      const cars = [car('a', 0, 0, events), car('b', 12, 0, events), car('c', -12, 4, events)];
      for (const c of cars) c.damage = 0.97;
      const sim = new CarFireSim({ events, fx: view, tier, vehicles: () => cars, peds: () => [], hurt: () => {}, player: { body: { pos: { x: 500, z: 0 }, vel: { x: 0, z: 0 } }, inVehicle: false, vehicle: null } });
      let maxFire = 0, maxSmoke = 0, maxDraws = 0;
      for (let t = 0; t < 4.5; t += 1 / 30) { sim.update(1 / 30, { x: 0, z: 0 }); view.update(1 / 30); const c = view.counts(); maxFire = Math.max(maxFire, c.fire); maxSmoke = Math.max(maxSmoke, c.smoke); maxDraws = Math.max(maxDraws, view.drawCalls()); }
      const cap = FIRE_CAPS[tier];
      expect(sim.burning).toBe(3);
      expect(maxFire).toBeLessThanOrEqual(cap.fire); expect(maxSmoke).toBeLessThanOrEqual(cap.smoke); expect(maxDraws).toBeLessThanOrEqual(3);
      // quads are two triangles each; debris are 12; scorch 2
      const tris = (maxFire + maxSmoke) * 2;
      console.log(`CARFIRE ${tier}: 3 cars burning: fire ${maxFire}/${cap.fire}, smoke ${maxSmoke}/${cap.smoke}, draws ${maxDraws}, particle triangles ${tris}`);
      view.dispose();
    }
  });
  it('particles die: after enough seconds nothing is left but the scorch mark', () => {
    const view = new VehicleFireView(new THREE.Group(), 'medium');
    view.blast(0, 0, 4); for (let i = 0; i < 20; i++) view.smoke(0, 1, 0, 1, 0, 0);
    for (let t = 0; t < 12; t += 0.05) view.update(0.05);
    const c = view.counts();
    expect(c.smoke + c.fire + c.debris).toBe(0); expect(c.scorch).toBe(1);
    for (let t = 0; t < 95; t += 0.1) view.update(0.1);
    expect(view.counts().scorch).toBe(0);
  });
});

describe('the boom', () => {
  it('stays under its peak and falls with distance', () => {
    expect(boomLevel(0)).toBeCloseTo(BOOM_PEAK, 5);
    expect(boomLevel(60)).toBeLessThan(boomLevel(10));
    expect(boomLevel(400)).toBe(0);
  });
});
