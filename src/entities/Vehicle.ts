import { hyp } from '@/core/Math2';
import { packSize } from '@/entities/carSize';
import { lensGlareFactor } from '@/core/CameraClearance';
import * as THREE from 'three';
import { buildCarModel, styleFor, warmCarModel, warmCarCaches, wheelRadiusFor, type CarModel } from '@/entities/models/carModel';
import { PARKED_KEEP_DAMAGE, type ShellCar } from '@/entities/parkedBuild';
import { lookFor } from '@/entities/models/carLook';
import { CarDamage, localImpact, recordImpact, type DamageImpact } from '@/entities/models/carDamage';
import { plateText } from '@/textures/painters/vehicle';
import type { VehicleSources } from '@/entities/models/gltf/VehicleSource';
import {
  angleDiff, applyPose, clamp, dot, forwardFromHeading, headingFromVec, perpRight, wrapAngle, type Vec2,
} from '@/core/Math2';
import type { EventBus } from '@/core/Events';
import { HandlingModel, handlingFor, type HandlingClass } from '@/entities/handling';
import { groundAt } from '@/world/Ground';
import { YIELD_PREFIX } from '@/physics/World2D';
import type {
  Body2D, Contact, IMaterialLibrary, IVehicle, VehicleInput, VehicleSpec, VehicleType,
} from '@/world/types';

/** Sizes as they were before CARSIZE (29 Nov): the base the pack-size factors in carSize.ts are applied to. */
const TODAY_SPECS: Record<VehicleType, VehicleSpec> = {
  // accel is the launch acceleration; the thrust curve a = accel * (throttle - (v/maxSpeed)^2) makes
  // 0 -> 0.93*maxSpeed take ~6 s for the sedan (= 0-100 km/h) and ~12 s for the box truck.
  sedan: { type: 'sedan', name: 'Sedan', length: 4.82, width: 1.83, height: 1.44, maxSpeed: 30, accel: 8, brakeDecel: 14, maxSteer: 0.6, color: '#8a8f98', mass: 1550, grip: 1.0, steerRate: 1.0, enginePitch: 1.0 },
  suv: { type: 'suv', name: 'SUV', length: 4.95, width: 1.93, height: 1.74, maxSpeed: 27, accel: 7, brakeDecel: 14, maxSteer: 0.6, color: '#2c3e50', mass: 2100, grip: 0.95, steerRate: 0.92, enginePitch: 0.9 },
  // ROSTER: sizes follow the real class, see the style comments in models/carBodies.ts (box truck: Isuzu NPR 16 ft box, bus: 40 ft transit bus)
  boxtruck: { type: 'boxtruck', name: 'Box truck', length: 7, width: 2.44, height: 3.3, maxSpeed: 20, accel: 2.7, brakeDecel: 12, maxSteer: 0.6, color: '#e8e8e8', mass: 3500, grip: 0.9, steerRate: 0.8, enginePitch: 0.7, camDist: 2.5, camHeight: 0.8 },
  cargovan: { type: 'cargovan', name: 'Cargo van', length: 5.7, width: 2.03, height: 2.62, maxSpeed: 25, accel: 5, brakeDecel: 12, maxSteer: 0.6, color: '#ecf0f1', mass: 2400, grip: 0.9, steerRate: 0.88, enginePitch: 0.82, camDist: 2.0, camHeight: 0.7 },
  hatch: { type: 'hatch', name: 'Hatchback', length: 4.06, width: 1.7, height: 1.52, maxSpeed: 29, accel: 7, brakeDecel: 14, maxSteer: 0.6, color: '#d6322a', mass: 1150, grip: 1.04, steerRate: 1.12, enginePitch: 1.3 },
  beater: { type: 'beater', name: 'Old sedan', length: 4.83, width: 1.77, height: 1.37, maxSpeed: 26, accel: 5, brakeDecel: 11, maxSteer: 0.6, color: '#8c7a5a', mass: 1400, grip: 0.9, steerRate: 0.95, enginePitch: 0.92 },
  bus: { type: 'bus', name: 'Bus', length: 12.5, width: 2.59, height: 3.2, maxSpeed: 17, accel: 1.6, brakeDecel: 9, maxSteer: 0.5, color: '#f0f0ec', mass: 12000, grip: 0.88, steerRate: 0.6, enginePitch: 0.55, camDist: 5.0, camHeight: 1.0 },
  cop: { type: 'cop', name: 'Police car', length: 5.04, width: 1.91, height: 1.48, maxSpeed: 33, accel: 9, brakeDecel: 14, maxSteer: 0.6, color: '#f2f2f2', mass: 1850, grip: 1.04, enginePitch: 0.9 },
  cab: { type: 'cab', name: 'Taxi', length: 5.39, width: 1.99, height: 1.44, maxSpeed: 30, accel: 8, brakeDecel: 14, maxSteer: 0.6, color: '#e0b01e', mass: 1700, grip: 0.97, steerRate: 0.92, enginePitch: 0.85 },
  // CARS12 new types. Sizes: published specs (see the style comments in models/carBodies.ts). Feel: mass kg, grip x, steer-rate x, engine pitch x.
  pickup: { type: 'pickup', name: 'Pickup', length: 5.6, width: 2.0, height: 1.9, maxSpeed: 29, accel: 6.5, brakeDecel: 13, maxSteer: 0.52, color: '#34495e', mass: 2400, grip: 0.93, steerRate: 0.85, enginePitch: 0.78, camDist: 0.6, camHeight: 0.35 },
  crossover: { type: 'crossover', name: 'Crossover', length: 4.6, width: 1.85, height: 1.66, maxSpeed: 29, accel: 7, brakeDecel: 14, maxSteer: 0.58, color: '#a9b0b8', mass: 1600, grip: 1.0, steerRate: 1.0, enginePitch: 1.0 },
  minivan: { type: 'minivan', name: 'Minivan', length: 5.175, width: 1.994, height: 1.77, maxSpeed: 27, accel: 6, brakeDecel: 13, maxSteer: 0.56, color: '#c9ccd0', mass: 2050, grip: 0.95, steerRate: 0.9, enginePitch: 0.88, camDist: 0.8, camHeight: 0.3 },
  luxury: { type: 'luxury', name: 'Luxury sedan', length: 4.963, width: 1.868, height: 1.48, maxSpeed: 36, accel: 10, brakeDecel: 15, maxSteer: 0.6, color: '#1b1d22', mass: 1850, grip: 1.12, steerRate: 1.05, enginePitch: 1.12 },
  towncar: { type: 'towncar', name: 'Town car', length: 5.47, width: 1.99, height: 1.5, maxSpeed: 29, accel: 6.5, brakeDecel: 13, maxSteer: 0.56, color: '#101114', mass: 2000, grip: 0.92, steerRate: 0.85, enginePitch: 0.8 },
  pony: { type: 'pony', name: 'Muscle car', length: 4.783, width: 1.915, height: 1.382, maxSpeed: 38, accel: 11, brakeDecel: 15, maxSteer: 0.6, color: '#c8283a', mass: 1750, grip: 1.1, steerRate: 1.12, enginePitch: 1.25 },
  garbage: { type: 'garbage', name: 'Garbage truck', length: 9.2, width: 2.5, height: 3.6, maxSpeed: 15, accel: 1.8, brakeDecel: 9, maxSteer: 0.45, color: '#eef1ec', mass: 14000, grip: 0.9, steerRate: 0.7, enginePitch: 0.6, camDist: 4.0, camHeight: 1.0 },
  ambulance: { type: 'ambulance', name: 'Ambulance', length: 5.7, width: 2.03, height: 2.62, maxSpeed: 31, accel: 6, brakeDecel: 13, maxSteer: 0.56, color: '#f4f4f4', mass: 3100, grip: 0.95, steerRate: 0.9, enginePitch: 0.95, camDist: 2.0, camHeight: 0.7 },
  dollarvan: { type: 'dollarvan', name: 'Dollar van', length: 5.7, width: 2.03, height: 2.62, maxSpeed: 25, accel: 4.5, brakeDecel: 12, maxSteer: 0.56, color: '#e8eaea', mass: 2900, grip: 0.9, steerRate: 0.88, enginePitch: 0.82, camDist: 2.0, camHeight: 0.7 },
  // CARS14 (sources and numbers in the style comments in models/carBodies.ts). Sim top speed is about half the real one, as for the older types;
  // accel is solved so the full-throttle launch to 0.93 x maxSpeed takes 1.3 x the real 0-100 km/h time (electric: flat torque, exponent 3).
  // Drivetrain/torqueBias/electric: see VehicleSpec. Real 0-100 (s): exotic 2.9, evsedan 3.1, muscle 3.8, coupe911 4.2, jdmcoupe 4.4, wedgetruck 4.5, hothatch 5.4.
  coupe911: { type: 'coupe911', name: 'Sports coupe', length: 4.78, width: 1.852, height: 1.28, maxSpeed: 40.5, accel: 12.3, brakeDecel: 16, maxSteer: 0.6, color: '#c9ccd0', mass: 1520, grip: 1.16, steerRate: 1.2, enginePitch: 1.2, drivetrain: 'rwd', torqueBias: 0.8 },
  exotic: { type: 'exotic', name: 'Supercar', length: 4.52, width: 1.933, height: 1.165, maxSpeed: 45, accel: 19.8, brakeDecel: 19, maxSteer: 0.58, color: '#f2c200', mass: 1500, grip: 1.28, steerRate: 1.2, enginePitch: 1.4, drivetrain: 'awd', torqueBias: 0.65 },
  jdmcoupe: { type: 'jdmcoupe', name: 'Tuner coupe', length: 4.38, width: 1.865, height: 1.29, maxSpeed: 37.5, accel: 10.9, brakeDecel: 15, maxSteer: 0.6, color: '#2e6bd1', mass: 1500, grip: 1.06, steerRate: 1.15, enginePitch: 1.35, drivetrain: 'rwd', torqueBias: 1 },
  hothatch: { type: 'hothatch', name: 'Hot hatch', length: 4.2, width: 1.89, height: 1.46, maxSpeed: 38, accel: 9.0, brakeDecel: 14.5, maxSteer: 0.64, color: '#d6322a', mass: 1430, grip: 1.09, steerRate: 1.28, enginePitch: 1.3, drivetrain: 'fwd', torqueBias: 0 },
  muscle: { type: 'muscle', name: 'Muscle coupe', length: 5.016, width: 1.923, height: 1.453, maxSpeed: 39.5, accel: 14.1, brakeDecel: 15, maxSteer: 0.55, color: '#e0621a', mass: 2000, grip: 0.97, steerRate: 0.86, enginePitch: 0.8, drivetrain: 'rwd', torqueBias: 1 },
  wedgetruck: { type: 'wedgetruck', name: 'Wedge pickup', length: 5.683, width: 2.03, height: 1.79, maxSpeed: 25, accel: 5.8, brakeDecel: 12, maxSteer: 0.5, color: '#b8bcc2', mass: 3000, grip: 0.84, steerRate: 0.72, enginePitch: 0.9, camDist: 0.8, camHeight: 0.4, drivetrain: 'awd', torqueBias: 0.5, electric: true },
  evsedan: { type: 'evsedan', name: 'Electric sedan', length: 4.72, width: 1.85, height: 1.43, maxSpeed: 36, accel: 12.0, brakeDecel: 15, maxSteer: 0.6, color: '#e8e8ea', mass: 1840, grip: 1.12, steerRate: 1.05, enginePitch: 1.0, drivetrain: 'awd', torqueBias: 0.5, electric: true },
  // CARS2 (era Brooklyn street types; sizes follow the real class, see the style comments in models/carBodies.ts). Same sim-scale numbers as the older types.
  wagon: { type: 'wagon', name: 'Station wagon', length: 4.85, width: 1.83, height: 1.5, maxSpeed: 28, accel: 6.8, brakeDecel: 13.5, maxSteer: 0.6, color: '#7a8f9a', mass: 1650, grip: 0.98, steerRate: 0.95, enginePitch: 0.95 },
  bigsuv: { type: 'bigsuv', name: 'Big SUV', length: 5.35, width: 2.05, height: 1.92, maxSpeed: 26, accel: 6, brakeDecel: 13, maxSteer: 0.55, color: '#1f2b3a', mass: 2650, grip: 0.9, steerRate: 0.85, enginePitch: 0.8, camDist: 0.45, camHeight: 0.25 },
  minitruck: { type: 'minitruck', name: 'Small pickup', length: 4.75, width: 1.7, height: 1.6, maxSpeed: 27, accel: 6, brakeDecel: 13, maxSteer: 0.62, color: '#c2452d', mass: 1300, grip: 0.96, steerRate: 1.02, enginePitch: 1.1 },
  panelvan: { type: 'panelvan', name: 'Panel van', length: 5.3, width: 2.0, height: 2.1, maxSpeed: 25, accel: 5, brakeDecel: 12, maxSteer: 0.58, color: '#e9e9e4', mass: 2300, grip: 0.9, steerRate: 0.88, enginePitch: 0.85, camDist: 1.0, camHeight: 0.5 },
  taxivan: { type: 'taxivan', name: 'Taxi minivan', length: 5.175, width: 1.994, height: 1.77, maxSpeed: 26, accel: 5.8, brakeDecel: 13, maxSteer: 0.56, color: '#e0b01e', mass: 2150, grip: 0.95, steerRate: 0.9, enginePitch: 0.88, camDist: 0.8, camHeight: 0.3 },
  limo: { type: 'limo', name: 'Stretch limo', length: 7.8, width: 2.0, height: 1.5, maxSpeed: 27, accel: 5, brakeDecel: 11.5, maxSteer: 0.42, color: '#0e0f12', mass: 3100, grip: 0.86, steerRate: 0.62, enginePitch: 0.75, camDist: 3.0, camHeight: 0.7 },
  classic: { type: 'classic', name: 'Classic sedan', length: 5.7, width: 2.0, height: 1.38, maxSpeed: 30, accel: 7.2, brakeDecel: 11, maxSteer: 0.55, color: '#a8863a', mass: 2150, grip: 0.86, steerRate: 0.8, enginePitch: 0.72 },
  donk: { type: 'donk', name: 'Donk', length: 5.7, width: 2.0, height: 1.52, maxSpeed: 29, accel: 7, brakeDecel: 11, maxSteer: 0.52, color: '#7a2a8a', mass: 2250, grip: 0.82, steerRate: 0.76, enginePitch: 0.7 },
  copsuv: { type: 'copsuv', name: 'Police SUV', length: 5.05, width: 2.0, height: 1.78, maxSpeed: 34, accel: 8.5, brakeDecel: 14.5, maxSteer: 0.6, color: '#f2f2f2', mass: 2400, grip: 1.0, steerRate: 0.95, enginePitch: 0.9 },
  convertible: { type: 'convertible', name: 'Convertible', length: 4.55, width: 1.83, height: 1.3, maxSpeed: 33, accel: 9, brakeDecel: 14.5, maxSteer: 0.6, color: '#c8283a', mass: 1450, grip: 1.06, steerRate: 1.12, enginePitch: 1.15 },
  stepvan: { type: 'stepvan', name: 'Step van', length: 6.4, width: 2.15, height: 2.7, maxSpeed: 20, accel: 3.2, brakeDecel: 11, maxSteer: 0.5, color: '#f2f0e8', mass: 4200, grip: 0.88, steerRate: 0.72, enginePitch: 0.65, camDist: 3.0, camHeight: 0.8 },
  icecream: { type: 'icecream', name: 'Ice-cream truck', length: 5.6, width: 2.1, height: 2.7, maxSpeed: 20, accel: 3.6, brakeDecel: 11, maxSteer: 0.52, color: '#f4efe0', mass: 3300, grip: 0.9, steerRate: 0.78, enginePitch: 0.7, camDist: 2.2, camHeight: 0.7 },
  // CARS4 (not in traffic; see docs/swarm/tasks/CARS4.md). Invented types; sizes are plausible, not copied.
  hearse: { type: 'hearse', name: 'Hearse', length: 5.9, width: 2.0, height: 1.55, maxSpeed: 28, accel: 6.5, brakeDecel: 12.5, maxSteer: 0.5, color: '#0e0f12', mass: 2300, grip: 0.9, steerRate: 0.78, enginePitch: 0.75, camDist: 3.0, camHeight: 0.7 },
  livery: { type: 'livery', name: 'Livery sedan', length: 5.39, width: 1.99, height: 1.44, maxSpeed: 30, accel: 7, brakeDecel: 13.5, maxSteer: 0.58, color: '#101114', mass: 1850, grip: 0.95, steerRate: 0.88, enginePitch: 0.82 },
  schoolbus: { type: 'schoolbus', name: 'School bus', length: 12, width: 2.5, height: 3.2, maxSpeed: 17, accel: 1.8, brakeDecel: 9, maxSteer: 0.5, color: '#e8a710', mass: 10500, grip: 0.88, steerRate: 0.6, enginePitch: 0.55, camDist: 5.0, camHeight: 1.0 },
  towtruck: { type: 'towtruck', name: 'Tow truck', length: 6.6, width: 2.3, height: 3.15, maxSpeed: 22, accel: 3.5, brakeDecel: 11.5, maxSteer: 0.55, color: '#e8e8e4', mass: 5200, grip: 0.9, steerRate: 0.75, enginePitch: 0.68, camDist: 3.0, camHeight: 0.8 },
  flatbed: { type: 'flatbed', name: 'Flatbed truck', length: 7, width: 2.4, height: 2.5, maxSpeed: 21, accel: 3.2, brakeDecel: 11, maxSteer: 0.55, color: '#a8262a', mass: 4800, grip: 0.9, steerRate: 0.75, enginePitch: 0.68, camDist: 3.0, camHeight: 0.8 },
  foodtruck: { type: 'foodtruck', name: 'Food truck', length: 6, width: 2.2, height: 2.9, maxSpeed: 20, accel: 3.2, brakeDecel: 11, maxSteer: 0.52, color: '#2c8a7a', mass: 4000, grip: 0.9, steerRate: 0.76, enginePitch: 0.7, camDist: 2.6, camHeight: 0.8 },
  sweeper: { type: 'sweeper', name: 'Street sweeper', length: 6.8, width: 2.5, height: 3, maxSpeed: 12, accel: 1.6, brakeDecel: 9, maxSteer: 0.5, color: '#e0b01e', mass: 11000, grip: 0.9, steerRate: 0.65, enginePitch: 0.6, camDist: 3.6, camHeight: 0.9 },
  bucket: { type: 'bucket', name: 'Bucket truck', length: 7.4, width: 2.5, height: 3.4, maxSpeed: 19, accel: 2.6, brakeDecel: 10, maxSteer: 0.5, color: '#e8e8e4', mass: 8500, grip: 0.9, steerRate: 0.7, enginePitch: 0.62, camDist: 3.6, camHeight: 0.9 },
};

export const VEHICLE_SPECS: Record<VehicleType, VehicleSpec> = (() => {
  const out = {} as Record<VehicleType, VehicleSpec>;
  for (const k of Object.keys(TODAY_SPECS) as VehicleType[]) {
    const sp = TODAY_SPECS[k];
    const d = packSize(k, { L: sp.length, W: sp.width, H: sp.height });
    out[k] = { ...sp, length: d.L, width: d.W, height: d.H };
  }
  return out;
})();
/** The pre-CARSIZE sizes (for sheets and tests that compare old and new). */
export const OLD_VEHICLE_SPECS: Readonly<Record<VehicleType, VehicleSpec>> = TODAY_SPECS;

// ---- longitudinal
const REVERSE_MAX = 8;
const REVERSE_ACCEL_FRAC = 0.55;
/** Engine braking when coasting (m/s^2), fading out below 2 m/s. */
const ENGINE_BRAKE = 1.6;
/** Brake pedal ramp (1/s): pressing takes ~0.13 s, releasing ~0.07 s. */
const BRAKE_APPLY = 7.5;
const BRAKE_RELEASE = 14;
/** Opposite-direction throttle brakes at this pedal fraction before reversing. */
const OPPOSE_BRAKE = 0.8;
const HANDBRAKE_DECEL_FRAC = 0.2;
// ---- steering
/** Full-lock sweeps per second at standstill; divided by (1 + speed/STEER_SPEED_REF) so high speed steers lazily. */
const STEER_RATE = 3.4;
const STEER_SPEED_REF = 18;
const STEER_RETURN_MULT = 1.6;
const STEER_SPEED_SHRINK = 0.7;
const YAW_ACCEL = 7; // rad/s^2
/**
 * Calm low-speed handling (playtest: a 2 s A/D hold at 15 km/h turned the SUV ~90 deg and 25 km/h ~130 deg).
 * The comfortable yaw rate (rad/s) a held steering key may produce: LOW_YAW_CAP up to LOW_YAW_SPEED, rising smoothly
 * to HIGH_YAW_CAP at HIGH_YAW_SPEED (above that the tyre-grip limit is tighter anyway). The steer angle is shrunk
 * to atan(cap * wheelbase / v), so full lock is only available below ~2 m/s (7 km/h) and falls off smoothly with speed.
 * The handbrake bypasses it: sliding is deliberate.
 */
const LOW_YAW_CAP = 0.5;
const HIGH_YAW_CAP = 1.0;
const LOW_YAW_SPEED = 4;
const HIGH_YAW_SPEED = 16;
// ---- tyres (m/s^2 of lateral acceleration the front / rear axle can hold)
const MU_FRONT = 10.5;
const MU_REAR = 11.5;
/** Lateral velocity is bled at K_LAT * vLat, capped by the rear grip. */
const K_LAT = 12;
const HANDBRAKE_REAR_FRAC = 0.22;
const HANDBRAKE_YAW_BOOST = 1.5;
const OVERSTEER_SPEED_FRAC = 0.7;
const OVERSTEER_REAR_FRAC = 0.62;
// ---- parked cars (driver null)
// CARS14 drivetrain feel (only for specs that set `drivetrain`; the older types are untouched)
const DT_REAR_LOSS = 0.5;      // rear lateral grip lost at full drive demand with all torque on the rear axle
const DT_ROTATE = 0.55;        // extra yaw (fraction) a rear-driven car gets under power while turning
const DT_FRONT_LOSS = 0.45;    // front grip lost at full drive demand with all torque on the front axle (understeer)
const DT_LIFTOFF = 0.8;        // rear grip factor when a rear-biased car lifts off while turned in at speed
const ELECTRIC_EXP = 3;        // electric torque curve: a = A * (thr - (v/vmax)^3), flat until near top speed
const PARKED_FRICTION = 3.0;
const PARKED_DRAG = 0.35;
/** A parked car slower than this snaps to rest (static friction), so a walking player cannot shove it. */
const PARKED_STICK = 0.35;
// ---- wedge detection (player-driven cars only)
/** Throttle held at least this hard, slower than WEDGE_SPEED, with a contact this recent counts as pushing into something. */
const WEDGE_THROTTLE = 0.3;
const WEDGE_SPEED = 0.5;
const WEDGE_CONTACT_AGE = 0.12;
/** After this long wedged the car is eased away from the contact. */
const WEDGE_AFTER = 0.8;
/** The push-out: a gentle velocity along the contact normal (m/s), reverse assist and a small turn away over UNSTICK_TIME. */
const UNSTICK_SPEED = 1.8;
const UNSTICK_TIME = 0.9;
const UNSTICK_THROTTLE = 0.7;
const UNSTICK_YAW = 0.22;
/** `blockedSeconds` keeps counting while throttle is held and slower than this, and drops to 0 after this long free of contact. */
const BLOCKED_MAX_SPEED = 3;
const BLOCKED_FREE_AFTER = 2.5;
// ---- small static props (poles, hydrants, trees, bollards): the car slides off them instead of stopping dead
/** Props this small (circle radius, m) deflect the car sideways. */
const PROP_MAX_R = 0.5;
/** Sideways speed (m/s) a contact with such a prop gives the car, and the nose turn (rad/s) away from it. */
const PROP_SLIDE_SPEED = 1.6;
const PROP_SLIDE_YAW = 0.9;
/** Above this speed (m/s) the normal wall response is left alone (a real crash). */
const PROP_SLIDE_MAX_SPEED = 12;
/** Wall friction is scaled by this against a prop, so a glancing hit keeps its speed. */
const PROP_FRICTION_SCALE = 0.25;
// ---- impacts
const IMPACT_MIN = 0.5;
const WALL_FRICTION = 0.35;
const WALL_ALIGN = 0.18;
/** Share of the physical yaw impulse a collision gives (arcade: spins read, nothing pirouettes), its cap (rad/s) and decay (1/s, tyres grip the spin out). */
const IMPACT_YAW_SCALE = 0.4;
const IMPACT_YAW_MAX = 2.4;
const IMPACT_YAW_DECAY = 2.6;
/** Closing speed below which a touch gives no spin (a scrape, a nudge). */
const IMPACT_YAW_MIN_CLOSING = 2.5;
/** Impacts below this closing speed (m/s) cost nothing: pressing the throttle into a wall must not wreck the car. */
const DAMAGE_FREE_CLOSING = 2;
const DAMAGE_DIVISOR = 34;
const SHAKE_MIN_CLOSING = 2;
const SHAKE_FULL_CLOSING = 14;
const SCRAPE_WINDOW = 0.15;
const SCRAPE_DAMAGE = 0.05;
/** a repeat inside the scrape window only counts as a new hit above lastHitImpulse * SCRAPE_ESCALATE + SCRAPE_ESCALATE_ADD */
const SCRAPE_ESCALATE = 1.5;
const SCRAPE_ESCALATE_ADD = 1;
const SHAKE_DECAY = 5; // 1/s, only when nobody consumes it
// ---- chassis visuals
const BOUNCE_K = 150;
const BOUNCE_C = 11;
const BOUNCE_MAX = 0.06;
const MAX_STEP = 1 / 30;
const SIREN_FLIPS_PER_SEC = 8; // lightbar swaps colours 8 times/s = a 4 Hz red/blue cycle
const RED = 0xff1010;
const BLUE = 0x1030ff;
const WHITE = 0xfff4e0;

const NEUTRAL: VehicleInput = { throttle: 0, steer: 0, brake: false, handbrake: false, horn: false };

const HEAD_ON = 4.0;
const TAIL_ON = 1.5;
const TAIL_BRAKE = 3.0;
const DAMAGE_VISUAL = 0.5;
const HOOD_LIFT = 0.12;
/** DOORS: above this speed (m/s) no door stays open. */
const DOOR_SHUT_SPEED = 2.5;

function hash01(x: number, y: number, z: number, seed: number): number {
  let h = Math.imul(Math.round(x * 100), 73856093) ^ Math.imul(Math.round(y * 100), 19349663) ^ Math.imul(Math.round(z * 100), 83492791) ^ seed;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

function seedOf(id: string): number {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619);
  return h | 0;
}

export class Vehicle implements IVehicle, ShellCar {
  /**
   * PARKED: while true, a new car is made as a SHELL: everything but its model (see `buildModelStep`, `dropModel`). Set by
   * `TrafficSystem.spawnParked` round each far parked car it makes; false at every other moment.
   */
  static deferModel = false;
  /** SPIKES: with `deferModel`, the shell does not fill the type's caches either (a moving car spawned out of sight: `TrafficSystem.spawnTraffic` builds it in slices over the next steps). */
  static deferBare = false;
  /** Optional real car models (GLB) per type; see src/assets/models/README.md. Set once at boot. */
  static sources: VehicleSources = {};
  /** Speed-dependent steering cap for player-driven cars (see LOW_YAW_CAP). Off only for before/after measurements. */
  static calmSteering = true;
  /**
   * Road surface grip, 1 = dry asphalt, lower when wet or icy (the weather system sets it, e.g. `Vehicle.roadGrip = 0.7`).
   * It multiplies the tyre grip of every car (front and rear lateral grip, and the braking force), so wet roads brake longer and
   * slide earlier without touching any per-type number. Engine thrust is unchanged.
   */
  static roadGrip = 1;
  /**
   * CARS3 handling profile (src/entities/handling.ts): slip-angle tyres, load transfer, drive layout, handbrake, gearbox feel.
   * `playerHandling` gives it to the player's car. `aiHandling` is THE SWITCH for traffic and police: false (default) keeps the
   * old kinematic model they are tuned against (tests/unit/entities/ai-trajectory.test.ts pins it); set true to give them the new one.
   */
  static playerHandling = true;
  static aiHandling = false;
  /** Suspension kicks when the player's car rolls over a kerb (needs `setGround`, see src/world/Ground.ts). */
  static kerbBob = true;
  /** Wedge push-out for the player's car (see updateWedge). Off only for tests that assert a car held against an obstacle rests. */
  static wedgeAssist = true;
  readonly spec: VehicleSpec;
  readonly body: Body2D;
  readonly object3D: THREE.Group;
  damage = 0;
  private _driver: 'player' | 'traffic' | 'cop' | null = null;
  /** Who drives. PARKED: a shell that gets a driver gets its model at once. */
  get driver(): 'player' | 'traffic' | 'cop' | null { return this._driver; }
  set driver(d: 'player' | 'traffic' | 'cop' | null) { if (d !== null && !this.built) this.buildModelNow(); this._driver = d; }
  /** SPIKES: a traffic driver for a car that is still a shell. Only for a car spawned out of sight whose model the caller builds over the next steps (`buildModelStep`); a driven car is never let go again. */
  driveAsShell(): void { this._driver = 'traffic'; }
  siren = false;
  /** Tyre grip multiplier (1 = dry asphalt). Lower it for wet / ice: understeer and easier drifts. */
  grip = 1;
  /** per-type tyre grip (VehicleSpec.grip) */
  private readonly tyreMu: number;
  /**
   * Impact strength 0..1 asked of the camera. ThirdPersonCamera consumes (reads and zeroes) it for the
   * player's vehicle; for every other vehicle it decays on its own so it never goes stale.
   */
  shakeRequested = 0;
  /** State at the END of the previous step (captured at the start of update()), for render interpolation. */
  readonly prevPos: Vec2;
  prevHeading: number;

  private _headlights = false;
  private braking = false;
  private paintDamaged = false;
  private model!: CarModel;
  /** PARKED: false while the car is a shell (`model` is then unset and must not be read) */
  private built = false;
  private buildStage = 0;
  /** wraps the model: carries body roll / pitch / suspension bounce so the model's own transforms stay untouched */
  private readonly chassis = new THREE.Group();
  private input: VehicleInput = { ...NEUTRAL };
  private prevHorn = false;
  private time = 0;
  /** Parked and fully at rest: update() returns early until something moves it, changes its driver or damages it. */
  private settled = false;
  private settleCount = 0;
  private setX = 0;
  private setZ = 0;
  private setH = 0;
  private setDamage = 0;
  private steerNorm = 0;
  private steerAngle = 0;
  private yawRate = 0;
  private brakePressure = 0;
  private rearGrip = MU_REAR;
  /** CARS3: made on first use of the handling profile */
  private hm: HandlingModel | null = null;
  /** CARS3: class row for the chassis springs (roll, pitch, stiffness) */
  private readonly vis: HandlingClass;
  private kerbF = 0; private kerbR = 0; private kerbInit = false;
  /** CARS14: 0..1 how hard the engine is pulling this step (throttle minus the speed term) */
  private driveLoad = 0;
  private wheelRoll = 0;
  private wheelRadius = 0.34;
  private slipAmt = 0;
  private lastHitTime = -10;
  private lastHitImpulse = 0;
  // wedge detection
  private lastContactTime = -10;
  private staticContact: Body2D | null = null;
  private staticContactTime = -10;
  /** unit vector pointing away from the thing last touched */
  private contactAway: Vec2 = { x: 0, z: 0 };
  /** lateral offset (m, + = right of the car) of the last contact point */
  private contactLat = 0;
  private wedgeTimer = 0;
  private wedgeGap = 0;
  private unstickLeft = 0;
  private unstickSign = 1;
  private unstickCount = 0;
  private lastUnstickTime = -10;
  private throttleIdle = 0;
  private _blockedSeconds = 0;
  private readonly ownMaterials: THREE.Material[] = [];
  // chassis springs (rad / m and their velocities)
  private roll = 0; private rollV = 0;
  private pitch = 0; private pitchV = 0;
  private bounce = 0; private bounceV = 0;
  private aLongF = 0; private aLatF = 0;
  /** yaw rate (rad/s, + = nose to the right) a collision gave the car; bleeds off at IMPACT_YAW_DECAY, whatever the driver does */
  private impactYaw = 0;
  // dents
  private readonly seed: number;
  /** carDamage.ts: where the car was hit (car-local) and the rig that bends its meshes from that list */
  readonly impacts: DamageImpact[] = [];
  private dmgRig: CarDamage | null = null;
  private dmgSig = -1;
  private hitLocal: Vec2 = { x: 0, z: -1 };

  constructor(
    readonly id: string,
    spec: VehicleSpec,
    pos: Vec2,
    heading: number,
    private materials: IMaterialLibrary,
    private events: EventBus,
  ) {
    this.spec = spec;
    this.seed = seedOf(id);
    this.tyreMu = spec.grip ?? 1;
    this.vis = handlingFor(spec.type);
    this.body = {
      id,
      kind: spec.type === 'cop' ? 'cop' : 'vehicle',
      shape: { kind: 'obb', halfW: spec.width / 2, halfL: spec.length / 2 },
      pos: { x: pos.x, z: pos.z },
      vel: { x: 0, z: 0 },
      heading,
      mass: spec.mass ?? 1400,
      userData: this,
    };
    this.prevPos = { x: pos.x, z: pos.z };
    this.prevHeading = heading;
    this.object3D = new THREE.Group();
    this.object3D.name = `vehicle:${id}`;
    this.object3D.add(this.chassis);
    if (Vehicle.deferModel && !Vehicle.sources[spec.type]) this.makeShell(); else this.buildMesh();
    applyPose(this.object3D, this.body.pos, this.body.heading);
  }

  /** Display name for the HUD / tools: the spec name, refined by the body style the model was built with (Coupe, Taxi). */
  get name(): string {
    const style = ((this.built ? this.model.group.userData : this.object3D.userData) as { carStyle?: string } | undefined)?.carStyle;
    if (style === 'coupe') return 'Coupe';
    if (style === 'cab') return 'Taxi';
    if (style === 'unmarked') return 'Police car';
    if (style === 'dollar') return 'Dollar van';
    return this.spec.name ?? this.spec.type;
  }

  /** Licence plate text of this car (fixed by its id, so it never changes on exit / re-enter or a LOD swap). */
  get plate(): string {
    const v = (this.built ? (this.model.group.userData as { carVariant?: number }).carVariant : undefined) ?? (this.seed >>> 0) % 4;
    return plateText(v);
  }

  /** Forward speed in m/s (negative when reversing), read live from the body so physics nudges are honoured. */
  get speed(): number {
    return dot(this.body.vel, forwardFromHeading(this.body.heading));
  }

  /** Sideways speed in m/s (positive = sliding to the right of the heading). */
  get lateralSpeed(): number {
    return dot(this.body.vel, perpRight(forwardFromHeading(this.body.heading)));
  }

  /** Ground speed in km/h from the live body velocity (forward + sideways, so a slide or a shove still reads). For the HUD. */
  get speedKmh(): number {
    return hyp(this.body.vel.x, this.body.vel.z) * 3.6;
  }

  /**
   * Seconds the player has been pushing the throttle into something that will not give (held throttle, almost no speed,
   * touching a body), kept while the push-out nudges the car free. 0 when moving freely. The HUD shows a hint at 1.5 s.
   */
  get blockedSeconds(): number { return this._blockedSeconds; }

  /** Yaw rate in rad/s (+ = nose turning right), without the collision spin. */
  get yawRateRad(): number { return this.yawRate; }

  /** 0..1 tyre slip (for squeal audio / skid effects): 0 = gripping, 1 = fully sliding. */
  get slip(): number { return this.slipAmt; }

  /** Current front-wheel steer angle in radians (positive = right). Rate limited, so it never jumps. */
  get steering(): number { return this.steerAngle; }

  /** Night lights: head 4.0 / tail 1.5 emissive when on, 0 when off. Brake lights override the tail while braking. */
  get headlights(): boolean { return this._headlights; }
  set headlights(on: boolean) {
    this._headlights = on;
    this.applyLights();
  }

  setInput(input: VehicleInput): void {
    // CARFIRE: a burnt shell goes nowhere: whoever (or whatever) steers it, it only stands on the brake
    this.input = this.burnt ? { throttle: 0, steer: 0, brake: true, handbrake: true, horn: false } : { ...input };
  }

  /** CARFIRE: true once the car has exploded: a dark, glassless, sunk shell that stays until it is streamed out. Set with `setBurnt`. */
  burnt = false;
  /** CARFIRE: how far the shell sits down on its flat tyres (m) */
  private burntSink = 0;

  /**
   * CARFIRE: turn the car into a burnt shell (idempotent): paint and trim charred, glass gone, the body settled on flat tyres,
   * the lamps out, bonnet sprung open, no driving. Cheap: a few cloned materials, no new geometry.
   */
  setBurnt(): void {
    if (this.burnt) return;
    if (!this.built) this.buildModelNow();
    this.burnt = true;
    this.damage = 1;
    this.input = { throttle: 0, steer: 0, brake: true, handbrake: true, horn: false };
    this.burntSink = Math.min(0.1, 0.05 + this.model.wheelRadius * 0.12);
    const char = (m: THREE.Material, k: number): THREE.Material => {
      const c = m.clone() as THREE.MeshStandardMaterial;
      if (c.color) c.color.multiplyScalar(k);
      if ('metalness' in c) { c.metalness = 0.15; c.roughness = 0.95; c.envMapIntensity = 0.2; }
      if (c.emissive) c.emissive.setHex(0x000000);
      c.emissiveMap = null;
      this.ownMaterials.push(c);
      return c;
    };
    const done = new Set<THREE.Material>();
    this.model.group.traverse((o) => {
      const me = o as THREE.Mesh;
      if (!me.isMesh || Array.isArray(me.material)) return;
      if (o.name === 'glass') { o.visible = false; return; }
      if (o.name === 'plate' || done.has(me.material)) return;
      // tyres keep their own near-black, everything else (paint, trim, lamps, cabin) is charred to soot with a rusty hint
      if (o.name === 'tyre' || o.name === 'wheel') return;
      done.add(me.material);
      me.material = char(me.material, o.name === 'trim' ? 0.35 : 0.1);
    });
    this.chassis.position.y = this.bounce - this.burntSink;
    this.checkSettledReset();
  }

  private checkSettledReset(): void { this.settled = false; this.settleCount = 0; }

  /**
   * CARFIRE: a blast pushes the car: `speed` m/s away from (dx, dz) (unit), a spin from its offset, and `hurt` of its health (0..1).
   * Goes through the same velocity and yaw state as any collision, so the physics world sorts out walls and neighbours.
   */
  blastShove(dx: number, dz: number, speed: number, hurt: number): void {
    const b = this.body;
    const k = Math.min(1, 1400 / Math.max(300, b.mass));
    b.vel.x += dx * speed * k; b.vel.z += dz * speed * k;
    const side = (dx * Math.cos(b.heading) + dz * Math.sin(b.heading)) >= 0 ? 1 : -1;
    this.impactYaw = clamp(this.impactYaw + side * Math.min(1.2, speed * 0.1), -IMPACT_YAW_MAX, IMPACT_YAW_MAX);
    if (hurt > 0 && !this.burnt) this.damage = clamp(this.damage + hurt, 0, 1);
    this.settled = false; this.settleCount = 0;
  }

  /** Driver's door: on the left flank, 0.3 m outside the body. */
  doorPos(): Vec2 {
    const right = perpRight(forwardFromHeading(this.body.heading));
    const off = this.spec.width / 2 + 0.3;
    return { x: this.body.pos.x - right.x * off, z: this.body.pos.z - right.z * off };
  }

  /** DOORS: open a front door (side -1 the driver's, +1 the passenger's) to `open` 0..1 of its swing; `direct` moves it there at once (the caller times it). No-op on bodies without doors. */
  setDoor(side: number, open: number, direct = false): void { if (!this.built) this.buildModelNow(); this.model.doors?.set(side, open, direct); }
  /** DOORS: the hinge and swing of a door in car space (x right, z back), or null. */
  doorSwing(side: number): { x: number; z: number; len: number; max: number } | null { if (!this.built) this.buildModelNow(); return this.model.doors?.swing(side) ?? null; }
  /** DOORS: the largest opening a door may reach (a wall or a car in its swing). */
  setDoorLimit(side: number, limit: number): void { if (this.built) this.model.doors?.setLimit(side, limit); }
  /** DOORS: how far a door stands open now, 0..1. */
  doorOpen(side: number): number { return this.built ? this.model.doors?.openOf(side) ?? 0 : 0; }

  /** Allocation-free doorPos() for per-frame prompts. */
  doorPosInto(out: Vec2): Vec2 {
    const h = this.body.heading, off = this.spec.width / 2 + 0.3;
    // right = perpRight(forward) = (cos h, sin h); the door is on the left
    out.x = this.body.pos.x - Math.cos(h) * off;
    out.z = this.body.pos.z - Math.sin(h) * off;
    return out;
  }

  update(dt: number): void {
    if (!(dt > 0)) return;
    const b = this.body;
    this.prevPos.x = b.pos.x; this.prevPos.z = b.pos.z; this.prevHeading = b.heading;
    this.time += dt;
    if (this.settled) {
      if (this.driver === null && !this.siren && b.vel.x === 0 && b.vel.z === 0 && b.pos.x === this.setX && b.pos.z === this.setZ && b.heading === this.setH && this.damage === this.setDamage) return;
      this.settled = false; this.settleCount = 0;
    }
    this.shakeRequested *= Math.exp(-SHAKE_DECAY * dt);
    if (this.shakeRequested < 0.005) this.shakeRequested = 0;

    let rem = dt;
    while (rem > 1e-9) {
      const h = Math.min(rem, MAX_STEP);
      this.integrate(h);
      rem -= h;
    }
    const input = this.driver !== null ? this.input : NEUTRAL;

    // horn on rising edge
    if (input.horn && !this.prevHorn) this.events.emit('horn', { pos: { x: b.pos.x, z: b.pos.z } });
    this.prevHorn = input.horn;

    if (this.driver === 'player' && Vehicle.kerbBob) this.kerbStep();
    this.springs(dt);
    const hm = this.hm;
    const wheelSpeed = hm !== null && this.useProfile() ? this.speed * (1 - 0.9 * hm.lockup) + Math.sign(input.throttle || 1) * hm.wheelspin * 9 : this.speed;
    this.animate(dt, wheelSpeed);
    applyPose(this.object3D, b.pos, b.heading);
    this.checkSettled();
  }

  /** After five consecutive fully-at-rest parked steps the car stops costing CPU (no springs, wheels, pose writes). */
  private checkSettled(): void {
    const b = this.body, E = 1e-4;
    const rest = this.driver === null && b.vel.x === 0 && b.vel.z === 0 && !this.siren && this.shakeRequested === 0 &&
      Math.abs(this.roll) < E && Math.abs(this.pitch) < E && Math.abs(this.bounce) < E &&
      Math.abs(this.rollV) < E && Math.abs(this.pitchV) < E && Math.abs(this.bounceV) < E &&
      Math.abs(this.aLongF) < E && Math.abs(this.aLatF) < E && Math.abs(this.steerNorm) < E && this.yawRate === 0 && this.impactYaw === 0 && !this.braking;
    // STOPS4: a car whose dent is still being built keeps stepping (the work is done a slice a step), then settles
    if (!rest || this.dmgRig?.pending) { this.settleCount = 0; return; }
    if (++this.settleCount < 5) return;
    this.settled = true; this.setX = b.pos.x; this.setZ = b.pos.z; this.setH = b.heading; this.setDamage = this.damage;
  }

  /** Pose the mesh between the previous and current simulation state (alpha 0..1); teleports snap. */
  applyInterpolated(alpha: number): void {
    const b = this.body;
    const a = clamp(alpha, 0, 1);
    const jump = hyp(b.pos.x - this.prevPos.x, b.pos.z - this.prevPos.z) > 8;
    if (jump) { applyPose(this.object3D, b.pos, b.heading); return; }
    const pos = { x: this.prevPos.x + (b.pos.x - this.prevPos.x) * a, z: this.prevPos.z + (b.pos.z - this.prevPos.z) * a };
    applyPose(this.object3D, pos, this.prevHeading + angleDiff(this.prevHeading, b.heading) * a);
  }

  /** The static body (pole, wall) touched within the last 0.25 s, else null. Lets the AI tell a thin pole from a car in its way. */
  recentStaticContact(): Body2D | null {
    return this.time - this.staticContactTime < 0.25 ? this.staticContact : null;
  }

  onContact(contact: Contact, other: Body2D): void {
    if (other.kind === 'static' || other.mass === Infinity) { this.staticContact = other; this.staticContactTime = this.time; }
    if (this.driver === 'player') this.noteContact(contact);
    if (this.driver === 'player' && !YIELD_PREFIX.test(other.id)) this.slideOffProp(contact, other);
    if (contact.impulse < IMPACT_MIN) return;
    // A car sliding along a wall (or a pedestrian pressed against it) re-touches it every frame with a slowly
    // changing impulse: a repeat within SCRAPE_WINDOW is a scrape (5% of the damage, no new impact event) unless
    // it is genuinely harder than the hit that opened the window. lastHitTime is refreshed on every contact, so a
    // continuous press never leaves the window.
    const scrape = this.time - this.lastHitTime < SCRAPE_WINDOW &&
      contact.impulse <= this.lastHitImpulse * SCRAPE_ESCALATE + SCRAPE_ESCALATE_ADD;
    this.lastHitTime = this.time;
    this.lastHitImpulse = scrape ? this.lastHitImpulse : contact.impulse;
    const before = this.damage;
    this.damage = clamp(this.damage + (Math.max(0, contact.impulse - DAMAGE_FREE_CLOSING) / DAMAGE_DIVISOR) * (scrape ? SCRAPE_DAMAGE : 1), 0, 1);
    this.noteDent(contact, other, this.damage - before);
    this.reactToImpact(contact, other, scrape);
    if (scrape) return;
    // Two Vehicles both get onContact for the same contact: only the `a` side reports it.
    if (other.userData instanceof Vehicle && contact.a !== this.body) return;
    this.events.emit('impact', {
      a: contact.a.id, b: contact.b.id, strength: contact.impulse, pos: { x: contact.point.x, z: contact.point.z },
    });
  }

  dispose(): void {
    this.object3D.removeFromParent();
    for (const m of this.ownMaterials) m.dispose();
    this.ownMaterials.length = 0;
    this.dmgRig?.dispose(); // its geometry clones only; originals are shared per type
    this.dmgRig = null;
    // geometries are shared per type (see carModel cache) and must not be disposed here;
    // STOPS6: the details geometry of this car's look is counted, and goes when its last car does (after the dent rig put the original back)
    if (this.built) this.model?.release?.();
  }

  // ------------------------------------------------------------------ dynamics

  private integrate(h: number): void {
    const b = this.body;
    const s = this.spec;
    const driven = this.driver !== null;

    if (!driven) { if (b.driveIn) b.driveIn = 0; this.integrateParked(h); return; }
    const input = this.input;
    b.driveIn = this.driver === 'player' && !input.brake ? input.throttle : 0;
    const unstick = this.driver === 'player' && Vehicle.wedgeAssist ? this.updateWedge(h) : null;
    if (this.useProfile()) { this.integrateProfile(h, unstick); return; }

    const f0 = forwardFromHeading(b.heading);
    const r0 = perpRight(f0);
    let vLong = dot(b.vel, f0);
    const vLong0 = vLong;
    const A = s.accel, vm = s.maxSpeed;
    let thr = clamp(input.throttle, -1, 1);
    if (unstick !== null) thr = unstick; // reverse assist while the push-out runs

    // --- brake pedal (ramped: no instant stop)
    const oppose = !input.brake && thr * vLong < 0 && Math.abs(vLong) > 0.5;
    const pedalTarget = input.brake ? 1 : oppose ? OPPOSE_BRAKE : 0;
    const pr = pedalTarget > this.brakePressure ? BRAKE_APPLY : BRAKE_RELEASE;
    this.brakePressure += (pedalTarget - this.brakePressure) * Math.min(1, pr * h);
    if (this.brakePressure < 0.01 && pedalTarget === 0) this.brakePressure = 0;

    const shed = (amount: number) => {
      const d = Math.min(Math.abs(vLong), amount * h);
      vLong -= Math.sign(vLong) * d;
    };
    if (this.brakePressure > 0) {
      // ABS-like: pedal force is capped by tyre grip and eased off near standstill
      const ease = 0.35 + 0.65 * Math.min(1, Math.abs(vLong) / 2.5);
      shed(s.brakeDecel * Math.min(1, this.grip * this.tyreMu * Vehicle.roadGrip) * this.brakePressure * ease);
    }
    if (input.handbrake) shed(s.brakeDecel * HANDBRAKE_DECEL_FRAC);

    // --- thrust: a = A * (throttle - (v/vmax)^2), so torque falls with speed and drag is built in
    const drive = !input.brake && !oppose && thr !== 0;
    if (drive) {
      const d = Math.sign(thr);
      const u = Math.max(0, d * vLong);
      const vmD = d > 0 ? vm : REVERSE_MAX;
      const AD = d > 0 ? A : A * REVERSE_ACCEL_FRAC;
      const ratio = Math.min(1.5, u / vmD);
      const curve = s.electric ? ratio ** ELECTRIC_EXP : ratio * ratio;
      const demand = Math.abs(thr) - curve;
      vLong += d * AD * demand * h;
      this.driveLoad = d > 0 ? clamp(demand, 0, 1) : 0;
    } else {
      this.driveLoad = 0;
      // coasting: aerodynamic drag + engine braking
      const drag = A * (vLong / vm) * Math.abs(vLong / vm);
      const eb = input.brake ? 0 : ENGINE_BRAKE * Math.min(1, Math.abs(vLong) / 2);
      const total = Math.abs(drag) + eb;
      shed(total);
    }
    vLong = clamp(vLong, -REVERSE_MAX, vm);
    if (!drive && !input.handbrake && Math.abs(vLong) < 0.06) vLong = 0;
    const aLong = (vLong - vLong0) / h;
    const speedAbs = Math.abs(vLong);

    const braking = input.brake || oppose || input.handbrake; // lights follow the driver, not the ramping pedal
    if (braking !== this.braking) { this.braking = braking; this.applyLights(); }

    // --- steering: rate limited, speed sensitive, returns to centre
    const steerIn = clamp(input.steer, -1, 1);
    const returning = Math.abs(steerIn) < Math.abs(this.steerNorm) && steerIn * this.steerNorm >= 0;
    const sRate = (STEER_RATE * (s.steerRate ?? 1) / (1 + speedAbs / STEER_SPEED_REF)) * (returning ? STEER_RETURN_MULT : 1);
    const dSteer = steerIn - this.steerNorm;
    this.steerNorm += clamp(dSteer, -sRate * h, sRate * h);
    const hb = input.handbrake;
    const wheelbase = 0.6 * s.length;
    // CARS14 drivetrain: share of the pull on the rear axle (undefined = the old, neutral behaviour)
    const dtBias = s.drivetrain ? (s.torqueBias ?? (s.drivetrain === 'rwd' ? 1 : s.drivetrain === 'fwd' ? 0 : 0.5)) : null;
    const load = this.driveLoad;
    let lock = s.maxSteer * (1 - STEER_SPEED_SHRINK * Math.min(1, speedAbs / vm));
    // player-driven cars only: the traffic / cop AI is tuned against the raw lock
    if (Vehicle.calmSteering && this.driver === 'player' && !(hb && speedAbs > 3)) {
      const t = clamp((speedAbs - LOW_YAW_SPEED) / (HIGH_YAW_SPEED - LOW_YAW_SPEED), 0, 1);
      const cap = LOW_YAW_CAP + (HIGH_YAW_CAP - LOW_YAW_CAP) * t * t * (3 - 2 * t);
      lock = Math.min(lock, Math.atan((cap * wheelbase) / Math.max(speedAbs, 0.1)));
    }
    this.steerAngle = this.steerNorm * lock;

    // --- yaw: kinematic bicycle, clipped by front grip (understeer), boosted with the handbrake
    const kin = (vLong / wheelbase) * Math.tan(this.steerAngle) * (hb && speedAbs > 3 ? HANDBRAKE_YAW_BOOST : 1);
    let yawMax = ((MU_FRONT * this.grip * this.tyreMu * Vehicle.roadGrip) / Math.max(speedAbs, 2)) * (hb ? 1.6 : 1);
    let kinD = kin;
    if (dtBias !== null) {
      yawMax *= 1 - DT_FRONT_LOSS * (1 - dtBias) * load;   // front-driven: the front tyres share grip with the pull, so it pushes wide
      yawMax *= 1 + DT_ROTATE * dtBias * load * Math.min(1, Math.abs(this.steerNorm) * 1.5); // rear-driven: tail steps out, nose tucks in
      kinD *= 1 + DT_ROTATE * dtBias * load * Math.min(1, Math.abs(this.steerNorm) * 1.5);
    }
    const yawTarget = clamp(kinD, -yawMax, yawMax);
    this.yawRate += clamp(yawTarget - this.yawRate, -YAW_ACCEL * h, YAW_ACCEL * h);
    // while crawling to a stop the car cannot keep rotating on the spot
    if (speedAbs < 0.3) this.yawRate *= Math.max(0, 1 - 10 * h);

    // world velocity (old basis) then re-expressed in the rotated basis
    const vLat0 = dot(b.vel, r0);
    const wx = f0.x * vLong + r0.x * vLat0;
    const wz = f0.z * vLong + r0.z * vLat0;
    b.heading = wrapAngle(b.heading + (this.yawRate + this.impactYaw) * h);
    this.decayImpactYaw(h);
    const f1 = forwardFromHeading(b.heading);
    const r1 = perpRight(f1);
    const vLongN = wx * f1.x + wz * f1.z;
    let vLat = wx * r1.x + wz * r1.z;
    const vLatBefore = vLat;

    // --- rear tyres: lateral grip. Handbrake locks them, high-speed throttle + lock gives power oversteer.
    let rear = MU_REAR * this.grip * this.tyreMu * Vehicle.roadGrip;
    if (hb) rear *= HANDBRAKE_REAR_FRAC;
    else if (speedAbs > OVERSTEER_SPEED_FRAC * vm && thr > 0.6 && Math.abs(this.steerNorm) > 0.6) rear *= OVERSTEER_REAR_FRAC;
    if (dtBias !== null && !hb) {
      rear *= 1 - DT_REAR_LOSS * dtBias * load;
      // lift-off oversteer: a rear-biased car that comes off the throttle mid-corner at speed loses some rear grip
      if (dtBias > 0.55 && thr < 0.1 && speedAbs > 0.4 * vm && Math.abs(this.steerNorm) > 0.4) rear *= DT_LIFTOFF;
    }
    this.rearGrip += (rear - this.rearGrip) * Math.min(1, 14 * h);
    const bleed = Math.min(Math.abs(vLat), Math.min(K_LAT * Math.abs(vLat), this.rearGrip) * h);
    vLat -= Math.sign(vLat) * bleed;

    b.vel.x = f1.x * vLongN + r1.x * vLat;
    b.vel.z = f1.z * vLongN + r1.z * vLat;
    b.pos.x += b.vel.x * h;
    b.pos.z += b.vel.z * h;

    // measured accelerations drive the chassis springs; slip drives squeal
    const aLat = ((this.yawRate + this.impactYaw) * vLongN) * 1; // centripetal, for the body roll (the slip read-out below still uses vLat)
    void vLatBefore;
    const k = Math.min(1, 14 * h);
    this.aLongF += (aLong - this.aLongF) * k;
    this.aLatF += (aLat - this.aLatF) * k;
    const slipNow = clamp((Math.abs(vLat) - 0.7) / 3.5, 0, 1);
    this.slipAmt += (slipNow - this.slipAmt) * Math.min(1, 10 * h);
  }

  /** True when this car runs the CARS3 handling profile (see `Vehicle.playerHandling` / `aiHandling`). */
  useProfile(): boolean {
    if (this.driver === 'player') return Vehicle.playerHandling;
    if (this.driver === 'traffic' || this.driver === 'cop') return Vehicle.aiHandling;
    return false;
  }

  /** The handling model of this car (made on demand); tests and the HUD read steering, slip and load numbers from it. */
  get handling(): HandlingModel { return (this.hm ??= new HandlingModel(this.spec)); }

  /** CARS3 dynamics: see handling.ts. The body keeps its world velocity; the model works in the car's own axes. */
  private integrateProfile(h: number, unstick: number | null): void {
    const b = this.body;
    const hm = this.handling;
    const input = this.input;
    const f0 = forwardFromHeading(b.heading);
    const r0 = perpRight(f0);
    const st = { u: dot(b.vel, f0), v: dot(b.vel, r0), r: this.yawRate };
    const thr = unstick !== null ? unstick : input.throttle;
    hm.step(h, st, { throttle: thr, steer: input.steer, brake: input.brake, handbrake: input.handbrake }, { grip: this.grip, roadGrip: Vehicle.roadGrip, calm: Vehicle.calmSteering });
    const oppose = !input.brake && thr * st.u < 0 && Math.abs(st.u) > 0.5;
    const braking = input.brake || oppose || input.handbrake;
    if (braking !== this.braking) { this.braking = braking; this.applyLights(); }
    this.yawRate = st.r;
    b.heading = wrapAngle(b.heading + (st.r + this.impactYaw) * h);
    this.decayImpactYaw(h);
    const f1 = forwardFromHeading(b.heading);
    const r1 = perpRight(f1);
    b.vel.x = f1.x * st.u + r1.x * st.v;
    b.vel.z = f1.z * st.u + r1.z * st.v;
    b.pos.x += b.vel.x * h;
    b.pos.z += b.vel.z * h;
    this.steerNorm = hm.steerNorm;
    this.steerAngle = hm.delta;
    this.brakePressure = hm.brakeP;
    this.driveLoad = hm.driveLoad;
    this.aLongF = hm.aLong;
    this.aLatF = hm.aLat;
    this.slipAmt = hm.slip;
  }

  /** Kerb strikes: the ground height under each axle changes (sidewalk 0.15 m above the road), the body bobs and the nose lifts or drops. */
  private kerbStep(): void {
    const b = this.body;
    const f = forwardFromHeading(b.heading);
    const half = this.spec.length * 0.3;
    const hf = groundAt(b.pos.x + f.x * half, b.pos.z + f.z * half);
    const hr = groundAt(b.pos.x - f.x * half, b.pos.z - f.z * half);
    if (!this.kerbInit) { this.kerbF = hf; this.kerbR = hr; this.kerbInit = true; return; }
    const df = hf - this.kerbF, dr = hr - this.kerbR;
    this.kerbF = hf; this.kerbR = hr;
    if (df === 0 && dr === 0) return;
    const v = Math.min(14, Math.abs(this.speed)) / 8;
    const soft = 1 / (1 + this.vis.springK / 60);
    this.bounceV += (df + dr) * 3.2 * v * (0.6 + soft);
    this.pitchV += (df - dr) * 4.2 * v * (0.6 + soft);
  }

  /** True for a thin static prop (pole, hydrant, tree, bollard) that a car should slide off. */
  private static isSmallProp(other: Body2D): boolean {
    return (other.kind === 'static' || other.mass === Infinity) && other.shape.kind === 'circle' && other.shape.r <= PROP_MAX_R;
  }

  /**
   * A player-driven car touching a small static prop at low speed is deflected sideways (away from the side of the
   * car the prop is on) and its nose is turned off it, so it rolls round the prop instead of pinning against it.
   */
  private slideOffProp(contact: Contact, other: Body2D): void {
    if (!Vehicle.isSmallProp(other)) return;
    const b = this.body;
    if (hyp(b.vel.x, b.vel.z) > PROP_SLIDE_MAX_SPEED) return;
    const sgn = contact.a === b ? 1 : -1;
    const nx = contact.normal.x * sgn, nz = contact.normal.z * sgn; // toward the prop
    const f = forwardFromHeading(b.heading);
    const r = perpRight(f);
    const lat = (other.pos.x - b.pos.x) * r.x + (other.pos.z - b.pos.z) * r.z; // + = prop on the right
    const side = Math.abs(lat) > 0.05 ? (lat > 0 ? -1 : 1) : (this.unstickCount++ % 2 === 0 ? 1 : -1);
    // tangent to the contact, on the chosen side of the car
    let tx = -nz, tz = nx;
    if (tx * r.x + tz * r.z > 0 === side < 0) { tx = -tx; tz = -tz; }
    const have = b.vel.x * tx + b.vel.z * tz;
    if (have < PROP_SLIDE_SPEED) { b.vel.x += tx * (PROP_SLIDE_SPEED - have); b.vel.z += tz * (PROP_SLIDE_SPEED - have); }
    const into = nx * f.x + nz * f.z > 0; // prop is ahead: turn the nose away from it
    b.heading = wrapAngle(b.heading + side * (into ? 1 : -1) * PROP_SLIDE_YAW * (1 / 60));
  }

  /** Remember what the car touched and from which side (for the wedge push-out). */
  private noteContact(contact: Contact): void {
    const b = this.body;
    const sgn = contact.a === b ? 1 : -1;
    this.lastContactTime = this.time;
    this.contactAway.x = -contact.normal.x * sgn;
    this.contactAway.z = -contact.normal.z * sgn;
    const r = perpRight(forwardFromHeading(b.heading));
    this.contactLat = (contact.point.x - b.pos.x) * r.x + (contact.point.z - b.pos.z) * r.z;
  }

  /**
   * Wedge detection for the player's car. Holding the throttle (> WEDGE_AFTER s) into a body at under WEDGE_SPEED
   * eases the car away from the contact: a gentle velocity along the contact normal, a reverse-assist throttle and a
   * small turn so the next try clears the obstacle. Returns the throttle override while that runs, else null.
   */
  private updateWedge(h: number): number | null {
    const b = this.body;
    const input = this.input;
    const held = Math.abs(input.throttle) > WEDGE_THROTTLE && !input.brake;
    const vAbs = hyp(b.vel.x, b.vel.z);
    const touching = this.time - this.lastContactTime < WEDGE_CONTACT_AGE;
    // blockedSeconds (HUD hint): throttle held, crawling, and recently in contact
    if (!held) {
      this.throttleIdle += h;
      if (this.throttleIdle > 0.4) this._blockedSeconds = 0;
    } else {
      this.throttleIdle = 0;
      if ((vAbs > BLOCKED_MAX_SPEED && this.time - this.lastUnstickTime > 3) || this.time - this.lastContactTime > BLOCKED_FREE_AFTER) this._blockedSeconds = 0;
      else if ((touching && vAbs < BLOCKED_MAX_SPEED) || this._blockedSeconds > 0) this._blockedSeconds += h;
    }
    if (this.unstickLeft > 0) {
      this.unstickLeft = Math.max(0, this.unstickLeft - h);
      b.heading = wrapAngle(b.heading + this.unstickSign * (UNSTICK_YAW / UNSTICK_TIME) * h);
      const f = forwardFromHeading(b.heading);
      return dot(this.contactAway, f) >= 0 ? UNSTICK_THROTTLE : -UNSTICK_THROTTLE;
    }
    if (held && vAbs < WEDGE_SPEED && Math.abs(this.speed) < WEDGE_SPEED) {
      if (touching) { this.wedgeTimer += h; this.wedgeGap = 0; }
      else if ((this.wedgeGap += h) > 0.3) this.wedgeTimer = 0;
    } else { this.wedgeTimer = 0; this.wedgeGap = 0; }
    if (this.wedgeTimer < WEDGE_AFTER) return null;
    // wedged: push out. Turn the nose away from the side that is touching (alternate sides when it is dead centre).
    this.wedgeTimer = 0; this.wedgeGap = 0;
    this.unstickLeft = UNSTICK_TIME;
    this.unstickCount++;
    this.lastUnstickTime = this.time;
    const f = forwardFromHeading(b.heading);
    const into = dot(this.contactAway, f) < 0; // contact is ahead: back away, nose turns away from the touching side
    const lat = this.contactLat;
    this.unstickSign = Math.abs(lat) > 0.25 ? (lat > 0 ? -1 : 1) * (into ? 1 : -1) : (this.unstickCount % 2 === 0 ? 1 : -1);
    b.vel.x += this.contactAway.x * UNSTICK_SPEED;
    b.vel.z += this.contactAway.z * UNSTICK_SPEED;
    return dot(this.contactAway, f) >= 0 ? UNSTICK_THROTTLE : -UNSTICK_THROTTLE;
  }

  private integrateParked(h: number): void {
    const b = this.body;
    // relax controls and chassis; friction (not a hard zero) slows a nudged car
    this.steerNorm *= Math.max(0, 1 - 6 * h);
    this.steerAngle = this.steerNorm * this.spec.maxSteer;
    this.yawRate = 0;
    this.brakePressure = 0;
    this.slipAmt *= Math.max(0, 1 - 8 * h);
    this.aLongF *= Math.max(0, 1 - 8 * h);
    this.aLatF *= Math.max(0, 1 - 8 * h);
    if (this.braking) { this.braking = false; this.applyLights(); }
    const sp = hyp(b.vel.x, b.vel.z);
    if (sp > 0) {
      const ns = sp - (PARKED_FRICTION + PARKED_DRAG * sp) * h;
      if (ns < PARKED_STICK) { b.vel.x = 0; b.vel.z = 0; }
      else { const q = ns / sp; b.vel.x *= q; b.vel.z *= q; }
    }
    b.pos.x += b.vel.x * h;
    b.pos.z += b.vel.z * h;
    if (this.impactYaw !== 0) { b.heading = wrapAngle(b.heading + this.impactYaw * h); this.decayImpactYaw(h); }
  }

  private decayImpactYaw(h: number): void {
    this.impactYaw *= Math.max(0, 1 - IMPACT_YAW_DECAY * h);
    if (Math.abs(this.impactYaw) < 0.01) this.impactYaw = 0;
  }

  /**
   * A collision spins the car by the torque of the push at the contact point: the impulse the other body gave (closing speed times the
   * pair's reduced mass) acting at a lever arm from the centre, over the car's yaw inertia, scaled down for the arcade feel.
   * Nose hits dead centre give nothing; a corner hit or a glancing blow swings the car round, away from what it hit.
   */
  private spinFromImpact(contact: Contact, other: Body2D, closing: number): void {
    if (closing < IMPACT_YAW_MIN_CLOSING) return;
    if (this.driver === 'traffic' || this.driver === 'cop') return; // the AI drivers are tuned against cars that do not swing round on a bump
    const b = this.body;
    const sgn = contact.a === b ? 1 : -1;
    const nx = contact.normal.x * sgn, nz = contact.normal.z * sgn; // toward the other body
    const inv = (m: number) => (m > 0 && m < Infinity ? 1 / m : 0);
    const total = inv(b.mass) + inv(other.mass);
    if (total === 0) return;
    const J = (1.1 * closing) / total; // impulse magnitude, kg m/s
    // The lever: where the push acts across the car. World2D reports one contact vertex, which is a coin toss for two flat noses meeting
    // square-on, so against another body use half the centre offset across the normal (0 for centred hits, real for offset ones).
    let rx = contact.point.x - b.pos.x, rz = contact.point.z - b.pos.z;
    if (other.shape.kind !== 'circle') {
      const off = 0.5 * ((other.pos.x - b.pos.x) * nz - (other.pos.z - b.pos.z) * nx);
      rx = nz * off; rz = -nx * off; // a vector across the normal of length |off|: rx*nz - rz*nx = off
    }
    const I = b.mass * (this.spec.length * this.spec.length + this.spec.width * this.spec.width) / 12;
    // the push on this car points away from the other body: F = -n * J; torque = r.x F.z - r.z F.x
    const dw = (-J * (rx * nz - rz * nx)) / I * IMPACT_YAW_SCALE;
    // Flat walls (segments, building polygons) already turn the car along the wall in reactToImpact; the spin is for cars and props.
    if ((other.kind === 'static' || other.mass === Infinity) && other.shape.kind !== 'circle') return;
    this.impactYaw = clamp(this.impactYaw + dw, -IMPACT_YAW_MAX, IMPACT_YAW_MAX);
  }

  /** Wall scrub, alignment with the wall, camera shake and suspension kick. */
  private reactToImpact(contact: Contact, other: Body2D, scrape = false): void {
    const b = this.body;
    const sgn = contact.a === b ? 1 : -1;
    const nx = contact.normal.x * sgn, nz = contact.normal.z * sgn; // points toward `other`
    const closing = contact.impulse;
    const isStatic = other.kind === 'static' || other.mass === Infinity;

    if (isStatic && !YIELD_PREFIX.test(other.id)) { // a hydrant or bollard is bowled through: World2D already took its speed
      // World2D removed the normal component; scrub the tangential one by Coulomb wall friction
      const vn = b.vel.x * nx + b.vel.z * nz;
      let tx = b.vel.x - nx * vn, tz = b.vel.z - nz * vn;
      const st = hyp(tx, tz);
      if (st > 1e-4) {
        const keep = Math.max(0, st - WALL_FRICTION * (Vehicle.isSmallProp(other) ? PROP_FRICTION_SCALE : 1) * closing) / st;
        tx *= keep; tz *= keep;
        b.vel.x = tx + nx * Math.min(0, vn);
        b.vel.z = tz + nz * Math.min(0, vn);
        // a glancing hit swings the car round to run along the wall
        const stNew = st * keep;
        if (stNew > 2) {
          const f = forwardFromHeading(b.heading);
          const want = headingFromVec({ x: tx, z: tz }) + (tx * f.x + tz * f.z < 0 ? Math.PI : 0);
          b.heading = wrapAngle(b.heading + clamp(angleDiff(b.heading, want) * WALL_ALIGN, -0.15, 0.15));
        }
      }
    }

    // camera shake: only meaningful hits against something heavy
    if (closing > SHAKE_MIN_CLOSING && (isStatic || other.mass >= 300)) {
      const sh = clamp((closing - SHAKE_MIN_CLOSING) / (SHAKE_FULL_CLOSING - SHAKE_MIN_CLOSING), 0.1, 1);
      this.shakeRequested = Math.max(this.shakeRequested, sh);
    }

    // suspension kick: the body bounces down then rebounds; nose dips towards the hit
    const kick = clamp(closing * 0.12, 0, 1.6);
    this.bounceV -= kick;
    const f = forwardFromHeading(b.heading);
    this.pitchV += clamp(closing * 0.05, 0, 0.5) * (nx * f.x + nz * f.z > 0 ? -1 : 1);
    // and the body rolls away from a hit on the flank (a nose hit mostly pitches)
    if (!scrape) this.rollV += clamp(closing * 0.045, 0, 0.45) * (nx * perpRight(f).x + nz * perpRight(f).z > 0 ? -1 : 1) * Math.min(1, 0.4 + Math.abs(nx * perpRight(f).x + nz * perpRight(f).z));
    // only a fresh hit spins the car: a car held against something re-touches it every step and must come to rest
    if (!scrape) this.spinFromImpact(contact, other, closing);

    // remember where it hurt (car-local) for dent weighting
    const dx = contact.point.x - b.pos.x, dz = contact.point.z - b.pos.z;
    const r = perpRight(f);
    this.hitLocal = { x: dx * r.x + dz * r.z, z: -(dx * f.x + dz * f.z) }; // x right, z back (three local axes)
  }

  // ------------------------------------------------------------------ mesh

  private buildMesh(): void {
    const ud = this.object3D.userData;
    this.model = Vehicle.sources[this.spec.type]?.instantiate(this.spec) ?? buildCarModel(this.spec.type, this.spec, this.materials, (this.seed >>> 0) % 4, undefined, false, lookFor(this.spec.type, this.spec.color, this.seed), this.seed >>> 0);
    this.wheelRadius = this.model.wheelRadius;
    this.ownMaterials.push(...this.model.ownMaterials);
    this.chassis.add(this.model.group);
    const again = ud.carShell === true; // PARKED: a shell that gets its model (the first build of an ordinary car skips all of this)
    this.built = true;
    this.buildStage = 0;
    if (again) {
      ud.carShell = false; ud.wantModel = false;
      ud.modelGen = ((ud.modelGen as number | undefined) ?? 0) + 1; // CarLod binds the lamps again
      // the state a model shows that the shell carried as numbers: wheels, hood and dents (rebuilt from `impacts`, same seed), shadow flags
      for (const p of this.model.wheels) p.rotation.x = this.wheelRoll;
      for (const p of this.model.steerPivots) p.rotation.y = -this.steerAngle;
      if (typeof ud.shadowProxied === 'boolean') applyCarShadowRule(this.model.group, ud.shadowProxied);
      this.dmgSig = -1;
      if (this.damage > 0 || this.impacts.length > 0) { this.updateDamageVisual(); this.settled = false; this.settleCount = 0; }
    }
    this.applyLights();
  }

  // ------------------------------------------------------------------ PARKED: a car without its model (docs/swarm/tasks/PARKED.md)

  /** PARKED: true when the full model exists; false for a shell (a far parked car that holds only its data). */
  get modelBuilt(): boolean { return this.built; }

  private makeShell(): void {
    const ud = this.object3D.userData, variant = (this.seed >>> 0) % 4, look = lookFor(this.spec.type, this.spec.color, this.seed), seed = this.seed >>> 0;
    const st = styleFor(this.spec.type, this.spec.color, variant, look.unmarked);
    ud.carShell = true;
    // what CarLod reads off a model to pick the far proxy (coupe and cab have their own): the same style and the same far builder
    ud.carStyle = st;
    ud.buildLodModel = (): CarModel => buildCarModel(this.spec.type, this.spec, this.materials, variant, st, true, look, seed);
    this.wheelRadius = wheelRadiusFor(this.spec.type);
    // the caches a built car leaves (parts and wheels of the type, the skin texture of the style, the wear of the paint key) are
    // filled now, as when every car was built at the start: none of that is left for a frame in play
    if (!Vehicle.deferBare) warmCarCaches(this.spec.type, this.spec, this.materials, variant, look, seed);
    this.applyLights();
  }

  /** PARKED: true when a shell must get its model now: the renderer asked (it could not draw it as a far proxy, or the camera is close), or it is too damaged for a far proxy. */
  wantsModelNow(): boolean { return !this.built && (this.object3D.userData.wantModel === true || this.damage > PARKED_KEEP_DAMAGE); }

  /** PARKED: one slice of building a shell's model (0 body parts and details geometry, 1 paint, 2 assembly). True when the model is there. */
  buildModelStep(): boolean {
    if (this.built) return true;
    const st = this.buildStage++;
    if (st < 2) { warmCarModel(this.spec.type, this.spec, this.materials, (this.seed >>> 0) % 4, lookFor(this.spec.type, this.spec.color, this.seed), this.seed >>> 0, st as 0 | 1); return false; }
    this.buildMesh();
    return true;
  }

  /** PARKED: the whole model of a shell at once (a driver, a door, a fire, or the builder was outrun). */
  buildModelNow(): void { if (!this.built) this.buildMesh(); }

  /** PARKED: may this car be a shell now? Not while driven, moving, burnt, with a door open or a dent being built, nor when it is too damaged to be drawn as a far proxy. */
  canDropModel(): boolean {
    const b = this.body;
    return this.built && this._driver === null && !this.burnt && !this.siren && this.damage <= PARKED_KEEP_DAMAGE && b.vel.x === 0 && b.vel.z === 0 &&
      !Vehicle.sources[this.spec.type] && this.object3D.userData.noShell !== true && !this.dmgRig?.pending && !(this.model.doors?.anyOpen());
  }

  /**
   * PARKED: lets the model go; the car keeps its body, damage, impacts and lights state. Shared geometry and the paint are given
   * back through `CarModel.release` (STOPS6). The model's own materials are NOT disposed: disposing the last user of a shader
   * program hands the program back and the next car would compile it again in play; the collector takes them. The dent rig's
   * clones (geometry and its own materials) are disposed, as `dispose` does.
   */
  dropModel(): boolean {
    if (!this.canDropModel()) return false;
    const ud = this.object3D.userData, m = this.model;
    const st = (m.group.userData as { carStyle?: string }).carStyle, far = (m.group.userData as { buildLodModel?: () => CarModel }).buildLodModel;
    this.dmgRig?.dispose();
    this.dmgRig = null; this.dmgSig = -1;
    for (const mat of this.ownMaterials) if (!m.ownMaterials.includes(mat)) mat.dispose();
    this.ownMaterials.length = 0;
    this.chassis.remove(m.group);
    m.release?.();
    this.model = undefined as unknown as CarModel;
    this.built = false; this.buildStage = 0;
    ud.carShell = true; ud.wantModel = false; ud.carStyle = st; ud.buildLodModel = far;
    ud.modelGen = ((ud.modelGen as number | undefined) ?? 0) + 1;
    this.applyLights();
    return true;
  }

  /** 0..1: lamps dim when the camera's lens is within a metre of the body (CameraClearance.lensGlare). */
  private glare = 1;

  private applyLights(): void {
    const on = this._headlights;
    const head = (on ? HEAD_ON : 0) * this.glare;
    const tail = (this.braking ? TAIL_BRAKE : on ? TAIL_ON : 0) * this.glare;
    // PARKED: a shell has no lamp materials; CarLod reads the levels of its far lamps here
    if (!this.built) { const ud = this.object3D.userData; ud.lampHead = head; ud.lampTail = tail; return; }
    const m = this.model;
    if (!m) return;
    for (const l of m.headlights) (l.material as THREE.MeshStandardMaterial).emissiveIntensity = head;
    for (const l of m.taillights) (l.material as THREE.MeshStandardMaterial).emissiveIntensity = tail;
  }

  /** Spring-damped body roll / pitch / bounce driven by the measured accelerations. */
  private springs(dt: number): void {
    const vs = this.vis;
    const rollT = clamp(-this.aLatF * vs.rollGain, -vs.rollMax, vs.rollMax);
    const pitchT = clamp(this.aLongF * vs.pitchGain, -vs.pitchMax, vs.pitchMax);
    let rem = dt;
    while (rem > 1e-9) {
      const h = Math.min(rem, 1 / 120);
      rem -= h;
      this.rollV += (-vs.springK * (this.roll - rollT) - vs.springC * this.rollV) * h;
      this.roll += this.rollV * h;
      this.pitchV += (-vs.springK * (this.pitch - pitchT) - vs.springC * this.pitchV) * h;
      this.pitch += this.pitchV * h;
      this.bounceV += (-BOUNCE_K * this.bounce - BOUNCE_C * this.bounceV) * h;
      this.bounce += this.bounceV * h;
    }
    this.bounce = clamp(this.bounce, -BOUNCE_MAX, BOUNCE_MAX);
    this.roll = clamp(this.roll, -vs.rollMax * 1.35, vs.rollMax * 1.35);
    this.pitch = clamp(this.pitch, -vs.pitchMax * 1.5, vs.pitchMax * 1.5);
    this.chassis.rotation.set(this.pitch, 0, this.roll);
    this.chassis.position.y = this.bounce - this.burntSink;
  }

  /** Records where a hit landed for the dents (carDamage.ts). Reads the contact only; nothing here touches the physics. */
  private noteDent(contact: Contact, other: Body2D, added: number): void {
    if (added <= 0) return;
    const b = this.body, sgn = contact.a === b ? 1 : -1;
    const f = forwardFromHeading(b.heading), r = perpRight(f);
    recordImpact(this.impacts, localImpact(contact.point.x - b.pos.x, contact.point.z - b.pos.z, contact.normal.x * sgn, contact.normal.z * sgn, f, r, this.spec, added));
    void other;
  }

  private updateDents(): void {
    // health set from outside with no recorded hit (a scripted wreck, a loaded save): a front dent stands in for the history
    const list = this.impacts.length > 0 || this.damage < 0.3 ? this.impacts : [{ x: 0.2, y: 0.55, z: -this.spec.length / 2, dx: 0, dy: 0, dz: 1, e: this.damage }];
    const dent = list.length > 0 && this.damage >= 0.02;
    if (!dent) {
      if (this.dmgRig && this.dmgSig !== 0) { this.dmgRig.apply([], 0); this.dmgSig = 0; }
      if (this.damage < 0.02 && this.impacts.length > 0) this.impacts.length = 0; // repaired
      return;
    }
    if (!this.dmgRig) this.dmgRig = new CarDamage(this.model, this.spec, this.seed, this.ownMaterials);
    const sig = list.length * 1000 + Math.round(this.damage * 50) + (list === this.impacts ? 0 : 7);
    // STOPS4: the rebuild is asked for here and done a slice a step (all parts of the car change together, a few steps later)
    if (sig !== this.dmgSig) { this.dmgSig = sig; this.dmgRig.request(list, this.damage); }
    this.dmgRig.step();
  }

  private updateDamageVisual(): void {
    const m = this.model;
    const wrecked = this.damage > DAMAGE_VISUAL;
    if (m.hood) {
      const t = wrecked ? HOOD_LIFT * Math.min(1, (this.damage - DAMAGE_VISUAL) * 3) : 0;
      m.hood.rotation.x = t;
    }
    this.updateDents(); // dents, scuffed paint (darker still when wrecked), cracks and dead lamps: carDamage.ts
    this.paintDamaged = wrecked;
  }

  private animate(dt: number, speed: number): void {
    this.wheelRoll -= (speed * dt) / this.wheelRadius;
    if (!this.built) return; // PARKED: a shell that is pushed keeps its numbers; there is nothing to pose
    for (const p of this.model.wheels) p.rotation.x = this.wheelRoll;
    for (const p of this.model.steerPivots) p.rotation.y = -this.steerAngle;

    this.updateDamageVisual();
    const doors = this.model.doors;
    if (doors) {
      // a car that drives off (or any car not being entered or left) never carries an open door: it shuts at once
      if (doors.anyOpen() && Math.abs(this.speed) > DOOR_SHUT_SPEED) doors.shutAll();
      doors.update(dt);
    }

    const g = lensGlareFactor(this.body.pos.x, this.body.pos.z, this.body.heading, this.spec.length, this.spec.width, this.spec.height);
    if (Math.abs(g - this.glare) > 0.01 || (g !== this.glare && (g === 0 || g === 1))) { this.glare = g; this.applyLights(); }

    const bar = this.model.lightbar;
    if (bar) {
      const a = bar.red.material as THREE.MeshStandardMaterial;
      const b = bar.blue.material as THREE.MeshStandardMaterial;
      const ems = this.spec.type === 'ambulance' && !this.spec.body && (this.driver !== null || Math.abs(this.speed) > 0.5); // the parody ambulance runs red/white lights while it is driven
      if (this.siren || ems) {
        const phase = Math.floor(this.time * SIREN_FLIPS_PER_SEC) % 2 === 0;
        const c2 = this.spec.type === 'ambulance' ? WHITE : BLUE; // AMBULANCE: an ambulance's siren flashes red and white
        a.emissive.setHex(phase ? RED : c2);
        b.emissive.setHex(phase ? c2 : RED);
        a.emissiveIntensity = b.emissiveIntensity = 2 * this.glare;
      } else {
        a.emissive.setHex(0x000000);
        b.emissive.setHex(0x000000);
        a.emissiveIntensity = b.emissiveIntensity = 0;
      }
    }
  }
}

/** PARKED: `applyCarShadowFlags` of src/render/CarLod.ts for a model built after the flags were set on the (then empty) car. Keep the two alike. */
const SHADOW_NAMES = new Set(['body', 'hood', 'cargo', 'trim']);
function applyCarShadowRule(root: THREE.Object3D, proxied: boolean): void {
  root.traverse((o) => {
    if (!(o as THREE.Mesh).isMesh) return;
    o.castShadow = !proxied && SHADOW_NAMES.has(o.name);
    o.receiveShadow = false;
  });
}
