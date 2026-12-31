/**
 * AMBULANCE (docs/swarm/tasks/AMBULANCE.md): the volunteer corps's ambulance at its station. It stands at the kerb, the player may take
 * it, the horn key switches its siren and lamps on and off, and it is back at the station (whole again) the next day, put there only
 * when nobody is looking. Traffic never drives it. No jobs here: a later seat reads `driven` and `sirenOn`.
 * Lazy chunk, asked for only by loader.ts.
 */
import * as THREE from 'three';
import '@/entities/models/carMedic';
import { MEDIC_DIMS, MEDIC_PAINT } from '@/entities/models/carMedic';
import { playHorn } from '@/audio/vehicle/nodes';
import { hornFor, SIREN_SPAN } from '@/audio/vehicle/hornModel';
import { VEHICLE_SPECS } from '@/entities/Vehicle';
import { hyp, type Vec2 } from '@/core/Math2';
import type { EventBus } from '@/core/Events';
import type { IVehicle, VehicleSpec } from '@/world/types';
import type { CameoHost } from './mcbibbims';
import { AMBULANCE_SPOT } from './ambulanceSpot';

export { AMBULANCE_SPOT };

export const AMBULANCE_SPEC: VehicleSpec = {
  ...VEHICLE_SPECS.ambulance, name: 'STUY HEIGHTS AMBULANCE', body: 'medic', color: MEDIC_PAINT,
  length: MEDIC_DIMS.L, width: MEDIC_DIMS.W, height: MEDIC_DIMS.H,
  maxSpeed: 29, accel: 5.4, brakeDecel: 12, mass: 4200, maxSteer: 0.58, steerRate: 0.85, enginePitch: 0.8, camDist: 2.8, camHeight: 1.1,
};
export const AMBULANCE_ID = 'veh-ambulance';
export const AMBULANCE_LINE = 'The corps ambulance. The horn button works the siren. Bring it home.';

/** what the siren sounds through (the game's effects bus); null until the sound is unlocked */
export type SirenHost = () => { ctx: BaseAudioContext; dest: AudioNode } | null;

/** a parked stranger this close to the spot is in the way (along the kerb, across it) */
const CLEAR_ALONG = 6.4, CLEAR_ACROSS = 2.2, STEP = 0.5, MOVED = 1.5, HURT = 0.15;

export interface AmbulanceOptions { host: CameoHost; events: EventBus; scene?: THREE.Object3D }

export class Ambulance {
  car: IVehicle | null = null;
  /** driven off or shoved away: it stays where it is until the next day */
  taken = false;
  /** set by main: without it the lamps still flash, in silence */
  sound: SirenHost | null = null;
  onSay: ((who: string, line: string) => void) | null = null;
  private day = 0;
  private acc = STEP;
  private told = false;
  private voice: ReturnType<typeof playHorn> | null = null;
  private voiceFor = 0;
  private readonly off: () => void;
  private camera: THREE.PerspectiveCamera | null = null;
  private unhook: (() => void) | null = null;
  private readonly frustum = new THREE.Frustum();
  private readonly proj = new THREE.Matrix4();
  private readonly sphere = new THREE.Sphere(new THREE.Vector3(), 4.5);

  constructor(private readonly o: AmbulanceOptions) {
    this.off = o.events.on('horn', (e) => {
      const c = this.car;
      if (c && c.driver === 'player' && hyp(e.pos.x - c.body.pos.x, e.pos.z - c.body.pos.z) < 0.5) c.siren = !c.siren;
    });
    const scene = o.scene as THREE.Scene | undefined;
    if (scene?.isScene) {
      const before = scene.onBeforeRender;
      const mine: THREE.Scene['onBeforeRender'] = (...a) => { before.apply(scene, a); const c = a[2] as THREE.PerspectiveCamera; if (c.isPerspectiveCamera) this.camera = c; };
      scene.onBeforeRender = mine;
      this.unhook = () => { if (scene.onBeforeRender === mine) scene.onBeforeRender = before; };
    }
  }

  /** could the player see that spot: in the camera's view and near enough to make out. Walls are not asked about. */
  seen(at: Vec2): boolean {
    if (this.o.host.seen) return this.o.host.seen(at);
    const cam = this.camera;
    if (!cam || hyp(at.x - cam.position.x, at.z - cam.position.z) > 90) return false;
    this.frustum.setFromProjectionMatrix(this.proj.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    this.sphere.center.set(at.x, 1.5, at.z);
    return this.frustum.intersectsSphere(this.sphere);
  }

  /** is the player at its wheel? */
  get driven(): boolean { return this.car?.driver === 'player'; }
  /** are its lamps and siren on? */
  get sirenOn(): boolean { return !!this.car?.siren; }

  update(dt: number, day: number): void {
    const host = this.o.host;
    if (!host.addCar) return;
    let car = this.car;
    if (car && !host.cars?.().includes(car)) car = this.car = null;
    if (car) {
      if (car.driver === 'player') {
        this.taken = true;
        if (!this.told) { this.told = true; this.onSay?.('DISPATCH', AMBULANCE_LINE); }
      } else if (!this.taken && hyp(car.body.pos.x - AMBULANCE_SPOT.x, car.body.pos.z - AMBULANCE_SPOT.z) > MOVED) this.taken = true;
    }
    this.wail(dt);
    this.acc += dt;
    if (this.acc < STEP) return;
    this.acc = 0;
    if (!car) { if (!this.seen(AMBULANCE_SPOT)) this.put(day); return; }
    if (car.driver !== null) return;
    if (day === this.day || !(this.taken || car.damage > HURT)) return;
    if (this.seen(car.body.pos) || this.seen(AMBULANCE_SPOT)) return;   // never a pop
    host.removeCar!(car);
    this.car = null;
    this.put(day);
  }

  /** the siren's voice: one long wail at a time, only while the player drives with it on */
  private wail(dt: number): void {
    const on = this.driven && this.sirenOn;
    this.voiceFor -= dt;
    if (this.voice && (!on || this.voiceFor <= 0 || this.voice.done)) { this.voice.release(); this.voice = null; }
    if (!on || this.voice) return;
    const s = this.sound?.();
    if (!s) return;
    this.voice = playHorn(s.ctx, s.dest, hornFor('ambulance'), s.ctx.currentTime, { mode: 'wail', gain: 0.55 });
    this.voiceFor = SIREN_SPAN - 1;
  }

  private put(day: number): void {
    const s = AMBULANCE_SPOT;
    for (const c of [...(this.o.host.cars?.() ?? [])] as IVehicle[]) {
      if (c.driver !== null) continue;
      if (Math.abs(c.body.pos.z - s.z) < CLEAR_ALONG && Math.abs(c.body.pos.x - s.x) < CLEAR_ACROSS) this.o.host.removeCar!(c);
    }
    const car = this.o.host.addCar!(AMBULANCE_ID, AMBULANCE_SPEC, { x: s.x, z: s.z }, s.h);
    car.object3D.userData.noShell = true;   // one vehicle: it keeps its model
    this.car = car; this.day = day; this.taken = false;
  }

  dispose(): void {
    this.off();
    this.unhook?.();
    this.voice?.release(); this.voice = null;
    if (this.car && this.car.driver !== 'player') this.o.host.removeCar?.(this.car);
    this.car = null;
  }
}
