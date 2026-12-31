/**
 * ITALOCAR: Los Fiesta's car in the world (docs/swarm/tasks/ITALOCAR.md). One car, never two. It stands at the kerb near where he is:
 * by The Wax Museum while he is in there, on Kosciuszko by the club on his nights at the decks, otherwise on Throop by Coyotto. It moves,
 * and is made good again, only where the player is not looking. The player may drive it off; it is back on the next day. Nobody else
 * ever drives it (traffic only drives what it spawned itself). Part of the friends' chunk: no car with `VITE_FRIENDS=0`.
 */
import { ITALO_DIMS, ITALO_PAINT, italoReady, loadItaloMesh } from '@/entities/models/carItalo';
import { VEHICLE_SPECS } from '@/entities/Vehicle';
import type { Vec2 } from '@/core/Math2';
import { hyp } from '@/core/Math2';
import type { IVehicle, VehicleSpec } from '@/world/types';
import type { CameoHost } from './mcbibbims';
import type { Where } from './friends';

export const ITALO_SPEC: VehicleSpec = {
  ...VEHICLE_SPECS.beater, name: 'ITALO', body: 'italo', color: ITALO_PAINT,
  length: ITALO_DIMS.L, width: ITALO_DIMS.W, height: ITALO_DIMS.H,
  maxSpeed: 29, accel: 6.2, brakeDecel: 12.5, mass: 1100, grip: 0.98, steerRate: 1.05, enginePitch: 1.15,
};
export const ITALO_ID = 'veh-italo';
export const ITALO_LINE = "Los Fiesta's ride. Bring it back in one piece.";

export type ItaloPlace = 'coyotto' | 'wax' | 'club';
/** at the kerb, real map. Heading 0 is north to south (-z), Throop's one way. */
export const ITALO_SPOTS: Readonly<Record<ItaloPlace, { x: number; z: number; h: number }>> = {
  coyotto: { x: 5.1, z: 145, h: 0 },
  wax: { x: 5.1, z: 31, h: 0 },
  club: { x: 66, z: -3.5, h: Math.PI / 2 },   // Kosciuszko is narrower than Throop
};
/** where the car waits for what Los is doing */
export const italoPlace = (los: Where | null): ItaloPlace => (los === 'shop' ? 'wax' : los === 'club' ? 'club' : 'coyotto');

/** a parked stranger this close to the spot's centre is in the way (along the kerb, across it) */
const CLEAR_ALONG = 4.9, CLEAR_ACROSS = 1.9, STEP = 0.5, MOVED = 1.5, HURT = 0.15;

export interface ItaloOptions { host: CameoHost; seen(at: Vec2): boolean; say(who: string, line: string): boolean }

export class ItaloCar {
  car: IVehicle | null = null;
  /** the spot it stands at, or was last put at */
  place: ItaloPlace = 'coyotto';
  /** driven off or shoved out of its spot: it stays there until the next day */
  taken = false;
  private day = 0;
  private acc = STEP;
  private told = false;

  constructor(private readonly o: ItaloOptions) {}

  update(dt: number, los: Where | null, day: number): void {
    const host = this.o.host;
    if (!host.addCar) return;
    if (!italoReady()) { void loadItaloMesh(); return; }               // the body is fetched once; no car until it is here
    let car = this.car;
    if (car && !host.cars?.().includes(car)) car = this.car = null;       // the tier thinned the parked cars
    if (car) {
      if (car.driver === 'player') {
        this.taken = true;
        if (!this.told) this.told = this.o.say('ITALO', ITALO_LINE);
      } else if (!this.taken) {
        const s = ITALO_SPOTS[this.place];
        if (hyp(car.body.pos.x - s.x, car.body.pos.z - s.z) > MOVED) this.taken = true;
      }
    }
    this.acc += dt;
    if (this.acc < STEP) return;
    this.acc = 0;
    const want = italoPlace(los), spot = ITALO_SPOTS[want];
    if (!car) { if (!this.o.seen(spot)) this.put(want, day); return; }
    if (car.driver !== null) return;
    const out = this.taken || car.damage > HURT;
    if (out ? day === this.day : want === this.place) return;
    if (this.o.seen(car.body.pos) || this.o.seen(spot)) return;          // never a pop
    host.removeCar!(car);
    this.car = null;
    this.put(want, day);
  }

  /** REVIEW9: a save made at the wheel is loaded: the car goes to where it was saved (the caller then gets in). False when it cannot be made yet. */
  bring(x: number, z: number, heading: number, day: number): boolean {
    const host = this.o.host;
    if (!host.addCar) return false;
    if (!italoReady()) { void loadItaloMesh(); return false; }
    if (this.car?.driver === 'player') return false;
    if (this.car && host.cars?.().includes(this.car)) host.removeCar?.(this.car);
    this.put(this.place, day, { x, z, h: heading });
    this.taken = true;                                                   // it is not at a spot of its own: home the next day
    return true;
  }

  private put(place: ItaloPlace, day: number, s: { x: number; z: number; h: number } = ITALO_SPOTS[place]): void {
    // make room at the kerb: a parked stranger there goes (nobody sees: the caller asked)
    for (const c of [...(this.o.host.cars?.() ?? [])] as IVehicle[]) {
      if (c.driver !== null) continue;
      const dx = c.body.pos.x - s.x, dz = c.body.pos.z - s.z;
      const along = dx * Math.sin(s.h) - dz * Math.cos(s.h), across = dx * Math.cos(s.h) + dz * Math.sin(s.h);
      if (Math.abs(along) < CLEAR_ALONG && Math.abs(across) < CLEAR_ACROSS) this.o.host.removeCar!(c);
    }
    const car = this.o.host.addCar!(ITALO_ID, ITALO_SPEC, { x: s.x, z: s.z }, s.h);
    car.object3D.userData.noShell = true;                                // one car: it keeps its model
    this.car = car; this.place = place; this.day = day; this.taken = false;
  }

  dispose(): void {
    if (this.car && this.car.driver !== 'player') this.o.host.removeCar?.(this.car);
    this.car = null;
  }
}
