import { playerDaze } from './playerDaze';
import { newRoomLens, roomCam, stepRoomCamera, type RoomCamSpec, type RoomLens } from './RoomCamera';
import { CAMERA_NEAR, CAMERA_FAR } from '@/render/DepthRange';
import * as THREE from 'three';
import { angleDiff, clamp, wrapAngle, type Vec2 } from './Math2';
import { LOOK_BACK_KEY, type Input } from './Input';
import type { IWorld2D } from '@/world/types';
import { CameraViews, CLASSIC_FIRST, ROOM_DIST_SCALE, type CameraStyle } from './CameraViews';
import { FOOT_BOX, ROOF_MARGIN_CAR, ROOF_MARGIN_FOOT, CLEAR_IN, boxExit, lensGlare, raiseAmount, slackFollow, smoothstep, type BodyBox } from './CameraClearance';

export type CameraMode = 'foot' | 'vehicle';

/** The part of World2D the camera needs. `raycastStatic` (World2D) is preferred; plain `raycast` is the fallback. */
export type CameraWorld = Pick<IWorld2D, 'raycast'> & {
  raycastStatic?(from: Vec2, dir: Vec2, maxDist: number): { dist: number } | null;
};

/** Optional per-frame context for `ThirdPersonCamera.update`. */
export interface CameraContext {
  /** Static geometry to keep the camera out of (defaults to `camera.world`). */
  world?: CameraWorld | null;
  /** The vehicle being driven: its `speed` widens the view and its `shakeRequested` is consumed (read, then zeroed). */
  vehicle?: { readonly id?: string; readonly speed: number; readonly lateralSpeed?: number; shakeRequested?: number; readonly spec?: { readonly length: number; readonly height: number; readonly width?: number; readonly camDist?: number; readonly camHeight?: number } } | null;
  /** Speed in m/s when no vehicle object is at hand. */
  speed?: number;
  /** Id of a body the lens should not shy from (the car the player is walking to). */
  ignoreId?: string | null;
}

/** Held keys of the classic style: a first-person look on foot, and a look to either side (raw codes: not part of the binding table). */
export const LOOK_FIRST_KEY = 'KeyT';
export const LOOK_LEFT_KEY = 'BracketLeft';
export const LOOK_RIGHT_KEY = 'BracketRight';
/**
 * The classic style (CAMERA seat; every number and who chose it is in docs/swarm/tasks/CAMERA.md). Own judgement, by convention of an
 * early-2000s open-world third-person camera: a fixed far rig behind and well above the body, a lazy follow of the direction of movement
 * on foot, a soft yaw lag behind the car, no shoulder, no roll, no idle drift.
 */
export const CAM_CLASSIC = {
  /** car rig at the middle distance; near and far scale it (CameraViews.CLASSIC_VEHICLE_VIEWS) */
  vehicle: { distance: 6.2, height: 2.7, look: 1.2, fov: 64, fovTop: 70 },
  /** extra pull-back (m) at top speed */
  speedDistance: 1.6,
  /** on foot: seconds of no look input before the view goes back behind; the lazy follow of movement: rate (1/s) at full pace, share at 90 degrees off, share running toward the lens */
  footReturnDelay: 2.0,
  footFollowRate: 3.4,
  footFollowSide: 0.4,
  /** speed (m/s) above which the body counts as moving (follow the heading); below it the view stays put */
  footMoveSpeed: 0.6,
  /** on foot: rate (1/s) of the return behind the body after a look, when standing still */
  footSettleRate: 1.6,
  /** pitch limits on foot and in a car (rad) */
  pitchFoot: { min: -0.05, max: 0.8 },
  pitchVehicle: { min: -0.05, max: 0.5 },
  /** pitch eases back to the rig's own after this many seconds without vertical look, at this rate (1/s) */
  pitchDelay: 1.0,
  pitchRate: 2.5,
  /** car: seconds before a mouse/stick look returns behind, ramp seconds, spring frequency (rad/s) of the soft lag in yaw */
  carReturnDelay: 1.0,
  carReturnRamp: 1.0,
  carYawOmega: 5.0,
  /** look behind / look to a side: spring frequency (rad/s): ~95 % of the way in 3/omega (0.07 s) */
  lookOmega: 45,
  /** the character fades out as the lens comes within this horizontal range of the head: fully visible at far, gone at near (m) */
  fadeNear: 0.6,
  fadeFar: 2.0,
} as const;

/**
 * FEEL (24 Dec): the classic camera's aim view on foot, Off unless Settings says otherwise (`aimView`). Own judgement, no source: while a gun
 * is up the rig comes in over the shoulder and the screen centre runs along the height shots fly at (`chest`), exact at `range` metres.
 * `aimYaw` turns the shot itself to the point under the reticle.
 */
export const CAM_AIM = {
  distance: 2.8, height: 1.75, shoulder: 0.45, fov: 50, chest: 1.3, range: 12,
  /** seconds in, seconds out, and seconds it stays after the button is let go (so tapping shots does not pump the view) */
  in: 0.2, out: 0.3, linger: 0.45,
  /** mouse up and down raises and lowers the lens inside these limits (rad); the reticle stays on the line of fire, which is flat */
  pitch: { min: -0.1, max: 0.25 },
  /** how far (m) the lens rises as a wall behind pushes it in, and its height once it is over the head */
  wallRise: 0.3, overHead: 2.05,
} as const;
/** A gun's kick in the view: an upward tilt only (rad at amount 1) and its decay (1/s). It never touches `yaw`, `pitch` or `aimYaw`. */
export const KICK_TILT = 0.016;
const KICK_DECAY = 13;
/** Landing: the lens sinks this far (m, at strength 1) and comes back; the low point is 1/DIP_RATE s after the feet touch. */
export const DIP_DEPTH = 0.075;
const DIP_RATE = 14;

const MOUSE_SENS = 0.0025;
/** Pitch limits per mode (radians above the horizon). */
const PITCH_FOOT = { min: -0.12, max: 0.85 };
const PITCH_VEH = { min: -0.05, max: 0.6 };
/** First person / bumper views look freely up and down. */
const PITCH_FIRST = { min: -1.15, max: 1.15 };
/** Distance (m) below which the rig counts as first person: the look target blends from the pivot to straight ahead. */
const FIRST_BLEND_DIST = 1.2;
const DEFAULT_PITCH = 0;
/**
 * Seconds a view the player chose with the mouse, stick or a touch drag is left alone before the camera starts back to its place
 * behind the body (owner, 12 Nov: hold for two seconds, then return, slowly at first and gathering pace).
 */
export const RECENTRE_DELAY = 2.0;
/** Seconds over which the return gathers pace once it starts (the spring's stiffness ramps from zero to full). */
export const RECENTRE_RAMP = 1.4;
/** Natural frequency (rad/s) of the critically damped yaw spring at full pace: ~95 % of the way back in 3/omega. */
const YAW_OMEGA = 4.6;
/** On foot the return is gentler: the body turns on the spot and a fast swing would be dizzying. */
const YAW_OMEGA_FOOT = 3.2;
/**
 * On foot the keys move the player relative to the view, so a camera that chases the body turns "left" into a circle and "back"
 * into a spin. While the player is moving the return is therefore scaled by how far ahead of the view they are heading: full pace
 * straight ahead, about a third when walking sideways (a wide arc), nothing when running towards the lens.
 */
export function footFollow(off: number): number { return clamp(0.35 + 0.65 * Math.cos(off), 0, 1); }
const SMOOTH_VEH = 10;   // exponential smoothing rate of distance/height/shoulder, 1/s
const SMOOTH_FOOT = 5.5; // slower on foot
const SPEED_SMOOTH = 2.5;
const MIN_CAM_Y = 0.4;
/** Pivot offsets: the camera orbits a point `look` m above the ground at the car's roof centre / the player's head. */
export const CAM_FOOT = { distance: 3.2, height: 1.55, look: 1.4, fov: 64, shoulder: 0.35 };
// LOOK lane's measured values (21 Nov): lower and closer, a narrower lens; the pull-back and the pivot lag below carry the sense of speed.
// car rig: the lower 4.1 m / 1.45 m rig tried on 21 Nov sat at roof height and the roof hid the road; back to the shipped rig
export const CAM_VEHICLE = { distance: 4.6, height: 1.7, look: 1.3, fov: 70, fovTop: 82 };
/** CARSIZE: a chase lens is never nearer the car's centre than half its length plus this (the close chase and its look-back swing stay outside the body; 0.58 m is what the old 4.82 m sedan had) */
const CLOSE_CLEAR = 0.58;
// CARSIZE: left at the old reference sedan on purpose, so the pack-size cars (a sedan is now 5.37 m) get a longer pull-back: 0.77 m instead of 0.22 m
const SEDAN = { length: 4.6, height: 1.45, width: 1.9 };
/** Extra pull-back (m) at top speed, so the road ahead opens up. */
const SPEED_DISTANCE = 0.9;
const SPEED_FULL = 30;
/** Look-back: spring rate of the 0..1 blend (snap ~0.35 s) and the key that drives it. */
const LOOKBACK_OMEGA = 11;
/** Reversing: the rig flips to the look-back side (camera ahead of the car, watching the way it is going) above this speed (m/s), and flips back below the exit speed. */
const REVERSE_ENTER = 1.5;
const REVERSE_EXIT = 0.5;
/** Metres kept between the lens and another car, or a pedestrian, when the rig is trimmed to clear it. */
const CAR_MARGIN = 0.6;
const PED_MARGIN = 0.45;
/** Half width (m) of the lens "sphere": the view line is cast three times, centre and this far to each side, so a corner cannot slip past. */
const LENS_RADIUS = 0.35;
/** Classic: a body whose top is this far (m) below the lens does not trim the view. */
const LENS_CLEAR_OVER = 0.5;
/** A ray that reports a hit closer than this started inside the body (a car pressed into a wall, a player against one). */
const INSIDE_EPS = 0.02;
/** Hysteresis on the trimmed reach: it only recovers once the free distance exceeds it by this much (m). */
const REACH_DEAD = 0.05;
/** Slack band (m) of the pivot while the view is trimmed: physics jitter inside it does not move the lens. Scaled by the blocked amount. */
const SLACK_BAND = 0.1;
const BLOCK_RATE = 6;
/** On foot: a side swap needs the other side this much freer (m), is held this long (s), and is undone after the original side has been free this long (s). */
const SLIDE_GAIN = 0.8;
const SLIDE_HOLD = 1;
const SLIDE_RELEASE = 0.8;
const FAR = 1e3;
/** Idle cinematic: seconds of stillness, ramp-in/out rates, drift speed, zoom-out factor. */
export const IDLE_CINEMATIC_AFTER = 8;
const CINE_IN = 0.45;     // 1/s (~2.2 s ramp)
const CINE_OUT = 3.5;     // 1/s
const CINE_DRIFT = 0.1;   // rad/s of slow orbit
const CINE_ZOOM = 0.28;   // +28 % distance
const MOVE_EPS = 0.25;    // m/s of target movement that counts as "not stationary"
/** Roll with lateral acceleration (rad per m/s^2), capped. */
const ROLL_PER_G = 0.0035;
const ROLL_MAX = 0.05;
const ROLL_SMOOTH = 5;
const SHAKE_TIME = 0.4;
const SHAKE_MAX = 1;
const SHAKE_POS = 0.22; // metres at amplitude 1
const SHAKE_ROLL = 0.025; // radians at amplitude 1
/** Keep the lens this far off a wall, and never closer than this to the target (horizontally). */
const WALL_MARGIN = 0.35;
const MIN_HORIZ = 0.9;
/** The lens may come in this close (horizontally) when it is raised over the body; tilt makes up for it. */
const MIN_REACH = 0.3;
const WALL_OUT_RATE = 3;
const FALLBACK_RAY_STEPS = 4;
/** Mission letterbox: bar height as a share of the viewport and the slide rate. */
const LETTERBOX_SHARE = 0.12;
const LETTERBOX_RATE = 5;
/** Rate (1/s) at which the pivot jump from getting in / out of a car (door -> car centre) is absorbed, and the largest jump absorbed (m). */
const PIVOT_SETTLE = 5;
/** Touch look: drag deltas arrive in bursts per pointer event; they are released through a dt-correct low-pass (rate 1/s) so the view glides. */
const TOUCH_LOOK_RATE = 26;
/** Rate (1/s) at which the lens is pulled in when a wall is behind it (it used to snap in a single frame). */
const WALL_IN_RATE = 14;
/** The lens never moves in faster than this (m/s) when something comes between it and the body: it glides in, it does not pop. */
const WALL_IN_MAX = 16;
/** ... and during a blend (getting in or out, a view change) the view is already moving: the pull-in is slower so it does not add a pop to it. */
const WALL_IN_MAX_BLEND = 7;
/** Rates (1/s) at which the lens rises over a roof and comes back down. */
const LIFT_UP = 9;
const LIFT_DOWN = 4;
/** Pivot spring (rad/s): the lens follows the body through a critically damped spring, so it lags a little at speed and settles when the body stops. */
const PIVOT_OMEGA_FOOT = 20;
const PIVOT_OMEGA_CAR = 60;
/** A pivot further than this from its target (a teleport, a respawn) snaps. */
const PIVOT_SNAP = 6;
/**
 * Getting in or out of a car is one blend of the whole rig (distance, height, lens, shoulder and the pivot's door-to-centre offset) on one
 * smoothstep, MODE_BLEND seconds long; a view change between chase-family views is VIEW_BLEND. A change to or from first person, the
 * hood or the cinematic view is a clean cut (every parameter at once, the pivot included), never a blend: a blend would fly the lens
 * through the car body and turn the view down onto the roof.
 */
const MODE_BLEND = 0.6;
const VIEW_BLEND = 0.25;
/** After a mode cut the yaw and the pivot follow the target exactly for this long (s): the render pose of the first frame is half way between the two bodies. */
const MODE_CUT_HOLD = 0.1;
/** Car cam: the view swings out of a corner (rad per rad/s of turn rate) and looks into a slide (share of the slip angle), and settles. */
const SWING_RATE = 0.16;
const SWING_SLIP = 0.5;
const SWING_MAX = 0.45;
const SWING_OMEGA = 5;
/** Roll on foot with turn rate x speed (rad per unit), capped. */
const ROLL_FOOT_PER = 0.0012;
const ROLL_FOOT_MAX = 0.02;

/** Exact step of a critically damped spring on `x` (distance from rest) with velocity `v`. */
export function dampStep(x: number, v: number, omega: number, dt: number): { x: number; v: number } {
  const e = Math.exp(-omega * dt);
  const t = (v + omega * x) * dt;
  return { v: (v - omega * t) * e, x: (x + t) * e };
}

/** Field of view (deg) for a car speed in m/s: 70 at rest widening to 82 at SPEED_FULL, either direction. */
export function vehicleFov(speed: number): number {
  return CAM_VEHICLE.fov + (CAM_VEHICLE.fovTop - CAM_VEHICLE.fov) * clamp(Math.abs(speed) / SPEED_FULL, 0, 1);
}

/** Extra shoulder offset (m) at full aim bias. */
export const AIM_SHOULDER = 0.32;
/** The shoulder offset aiming adds: the same side as the current one (the right when there is none), none in first person or a car. */
export function aimShoulder(side: number, bias: number, first = false): number {
  if (first || bias <= 0) return 0;
  return AIM_SHOULDER * Math.min(1, bias) * (side < 0 ? -1 : 1);
}

export class ThirdPersonCamera {
  readonly camera: THREE.PerspectiveCamera;
  /** Heading (radians, clockwise from north) the camera looks toward. Walk "forward" = this. Never includes look-back or cinematic offsets. */
  yaw = 0;
  /** While true the camera never returns behind the body on its own (aiming, a cutscene). */
  holdView = false;
  /**
   * 0..1: how far the on-foot camera slides over the shoulder for aiming (the action button held with a pistol or a throwable in
   * hand). The extra shoulder offset (AIM_SHOULDER m) goes the same way as the current shoulder and is smoothed with the rest of the rig.
   * Set it each frame: `cam.aimBias = combat.aimBias`.
   */
  aimBias = 0;
  pitch = DEFAULT_PITCH;
  /** Classic style: come in over the shoulder while a gun is aimed on foot (Settings, "Aim view"; `loadAimView`). */
  aimView = false;
  private aimT = 0;
  private aimLinger = 0;
  private aimAmt = 0;
  private prevReachD = 0;
  private kick = 0;
  private dip = 0;
  private dipT = 0;
  /** Static world used for wall avoidance when `update` is not handed one. */
  world: CameraWorld | null = null;

  /** The camera style. Modern (the default of the class) is the over-the-shoulder rig and is unchanged; Settings picks classic through `setStyle`. */
  private styleNow: CameraStyle = 'modern';
  private styleCut = false;
  private modeCutT = 0;
  private prevLookFirst = false;
  private pitchIdle = 99;
  private needReturn = true;
  private sideAmt = 0; private sideVel = 0;
  private fade = 1;
  private idle = 99;       // seconds since mouse/stick look input (a camera nobody has turned follows at full pace from the start)
  private still = 0;       // seconds with no input and a stationary target
  private yawVel = 0;
  private distance = CAM_FOOT.distance;
  private height = CAM_FOOT.height;
  private lookY = CAM_FOOT.look;
  private shoulder = CAM_FOOT.shoulder;
  private speedN = 0;
  private shake = 0;
  private clock = 0;
  /** 0..1: the lens is pressed against / inside another car; the host dims the sun flare and bloom by this. */
  flareSuppress = 0;
  private reversing = false;
  private backBlend = 0;   // 0 = behind, 1 = in front looking back
  private backVel = 0;
  private cineBlend = 0;
  private spX = 0; private spZ = 0; private svX = 0; private svZ = 0;
  /** Rig blend in progress (see MODE_BLEND): progress 0..1, length (s), the rig values it started from, and the pivot offset it started with. */
  private blendOn = false;
  private blendT = 1;
  private blendDur = MODE_BLEND;
  private bf = { distance: CAM_FOOT.distance, height: CAM_FOOT.height, lookY: CAM_FOOT.look, forward: 0, shoulder: CAM_FOOT.shoulder, fov: CAM_FOOT.fov as number };
  private off0X = 0; private off0Z = 0;
  private seenSerial = 0;
  private prevCutClass = false;
  private snapped = false;
  private liftS = 0;
  private swing = 0; private swingVel = 0;
  private cineYaw = 0;
  private roll = 0;
  private headingRate = 0;
  private prevHeading = 0;
  private prevX = 0;
  private prevZ = 0;
  /** Trimmed horizontal reach of the lens (m), smoothed: fast in, slow out, with a dead band. */
  private reach = FAR;
  private initReach = false;
  private heldStatic = FAR;
  private blockAmt = 0;
  private slkX = 0;
  private slkZ = 0;
  /** On foot: the shoulder side was swapped because the preferred side is walled in. */
  private slide = false;
  private slideTimer = 0;
  private slideFree = 0;
  private lbTarget = false;
  private lbHold = 0;
  private lbAmount = 0;
  private lbEl: HTMLElement | null = null;
  private lbShown = -1;
  private readonly pos = new THREE.Vector3();
  private readonly look = new THREE.Vector3();
  private readonly rayDir: Vec2 = { x: 0, z: 0 };
  private readonly rayFrom: Vec2 = { x: 0, z: 0 };
  private initialised = false;
  private lastMode: CameraMode | null = null;
  private pendDX = 0;
  private pendDY = 0;
  private offX = 0;
  private offZ = 0;
  private readonly tgt: Vec2 = { x: 0, z: 0 };
  private fovNow: number = CAM_FOOT.fov;
  private forward = 0;
  private firstAmt = 0;
  /** Selectable views (V cycle, double-tap swap, B shoulder); main.ts feeds it key edges via `views.handleKeys`. */
  readonly views = new CameraViews();
  private cineDist = 0; private cineHeight = 0; private cineLook = 0; private cineFov = 0; private cineShotYaw = 0;
  /** Degrees added to the on-foot and vehicle field of view (Menu > Advanced graphics > Field of view). */
  fovOffset = 0;

  constructor(aspect = 16 / 9) {
    this.camera = new THREE.PerspectiveCamera(CAM_FOOT.fov, aspect, CAMERA_NEAR, CAMERA_FAR);
  }

  setAspect(aspect: number): void {
    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();
  }

  get style(): CameraStyle { return this.styleNow; }
  /** Switch between the classic and the modern camera. The next update is a clean cut. */
  setStyle(style: CameraStyle): void {
    if (style === this.styleNow) return;
    this.styleNow = style;
    this.views.setStyle(style);
    this.styleCut = true;
    this.backBlend = 0; this.backVel = 0; this.sideAmt = 0; this.sideVel = 0; this.cineBlend = 0; this.cineYaw = 0;
    this.needReturn = true; this.pitchIdle = 99;
    this.blendOn = false; this.blendT = 1;
  }
  /** 1 = the character is drawn normally, 0 = fully faded out because the lens is very close to the head (classic style on foot only). */
  get bodyFade(): number { return this.fade; }
  /** Current shake amplitude 0..1 (decays to 0 over 0.4 s). */
  get shakeAmount(): number { return this.shake; }
  /** 0 = normal view, 1 = fully swung round to look back. */
  get lookBackAmount(): number { return this.backBlend; }
  /** 0..1 strength of the idle cinematic drift (0 = off). */
  get cinematicAmount(): number { return this.cineBlend; }
  /** Seconds the player has been still and hands-off. */
  get idleSeconds(): number { return this.still; }
  /** Current roll in radians (lateral g). */
  get rollAngle(): number { return this.roll; }
  /** 0..1 how far the letterbox bars have slid in. */
  get letterboxAmount(): number { return this.lbAmount; }
  get letterboxOn(): boolean { return this.lbTarget; }
  /** 0..1: how far into first person the rig is. The host hides the player's head (on foot) once this passes ~0.85. */
  get firstPersonAmount(): number { return this.firstAmt; }
  /** True when the last update was a clean cut (first frame, a view change to or from first person, hood or cinematic, a director cut). */
  get snappedThisFrame(): boolean { return this.snapped; }
  /** Id of the active view for the current mode ('chase', 'first', 'hood', 'cinematic' ...). */
  get viewId(): string { return this.views.id(this.lastMode ?? 'foot'); }

  /** Kick the camera: amplitude 0..1; stronger hits replace weaker ones in progress. */
  addShake(amount: number): void {
    this.shake = Math.min(SHAKE_MAX, Math.max(this.shake, amount));
  }
  /** 0..1: how far the classic aim view has come in. */
  get aimAmount(): number { return this.aimAmt; }
  /** Current upward tilt of the gun kick (rad) and drop of the landing dip (m): for tests. */
  get kickTilt(): number { return this.kick; }
  get dipDrop(): number { const u = this.dipT * DIP_RATE; return this.dip * u * Math.exp(1 - u); }

  /** A gun went off: tilt the view up a touch (amount 0..1). Picture only; the aim does not move. */
  addKick(amount: number): void { this.kick = Math.max(this.kick, KICK_TILT * clamp(amount, 0, 1)); }

  /** Feet back on the ground (strength 0..1): the lens sinks a few centimetres and comes back. */
  addDip(strength: number): void {
    const d = DIP_DEPTH * clamp(strength, 0, 1);
    if (d <= this.dipDrop) return;
    this.dip = d; this.dipT = 0;
  }

  /**
   * The heading a shot from `from` must take to land under the reticle. The aim view looks past the shoulder, so the screen centre and a shot
   * along `yaw` would run side by side; this turns the shot to whatever the centre of the screen is on. Exactly `yaw` when the aim view is off.
   */
  aimYaw(from: Vec2, world: CameraWorld | null = this.world, range = 60): number {
    if (this.aimAmt <= 0 || !world || this.backBlend > 0.01 || Math.abs(this.sideAmt) > 0.01) return this.yaw;
    const dir = { x: Math.sin(this.yaw), z: -Math.cos(this.yaw) };
    const side = (this.pos.x - from.x) * -dir.z + (this.pos.z - from.z) * dir.x;
    const hit = world.raycast({ x: from.x - dir.z * side, z: from.z + dir.x * side }, dir, range, 'player');
    return wrapAngle(this.yaw + Math.atan2(side, Math.max(1.5, hit ? hit.dist : range)));
  }

  /**
   * Cinematic bars. `holdSeconds` > 0 switches them off again by themselves after that long (main.ts: `cam.setLetterbox(true, 2.5)`
   * on mission:started). The bars are the camera's own two fixed divs, created on first use, pointer-transparent.
   */
  setLetterbox(on: boolean, holdSeconds = 0): void {
    this.lbTarget = on;
    this.lbHold = on && holdSeconds > 0 ? holdSeconds : 0;
    if (on) this.ensureBars();
  }

  /** Optional: host the bars inside a given overlay instead of document.body. */
  attachLetterbox(parent: HTMLElement): void {
    this.lbEl?.remove();
    this.lbEl = null;
    this.ensureBars(parent);
  }

  private ensureBars(parent?: HTMLElement): void {
    if (this.lbEl || typeof document === 'undefined') return;
    const host = parent ?? document.body;
    if (!host) return;
    const root = document.createElement('div');
    root.className = 'cam-letterbox';
    root.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:40;overflow:hidden;';
    for (const top of [true, false]) {
      const bar = document.createElement('div');
      bar.style.cssText = `position:absolute;left:0;right:0;${top ? 'top' : 'bottom'}:0;height:${LETTERBOX_SHARE * 100}%;background:#000;transform:translateY(${top ? '-100%' : '100%'});will-change:transform;`;
      root.appendChild(bar);
    }
    host.appendChild(root);
    this.lbEl = root;
    this.lbShown = -1;
  }

  private paintBars(): void {
    if (!this.lbEl || Math.abs(this.lbAmount - this.lbShown) < 0.002) return;
    this.lbShown = this.lbAmount;
    const off = (1 - this.lbAmount) * 100;
    const [top, bottom] = [this.lbEl.children[0] as HTMLElement | undefined, this.lbEl.children[1] as HTMLElement | undefined];
    if (top) top.style.transform = `translateY(${-off}%)`;
    if (bottom) bottom.style.transform = `translateY(${off}%)`;
    this.lbEl.style.visibility = this.lbAmount > 0.001 ? 'visible' : 'hidden';
  }

  update(dt: number, targetPos: Vec2, targetHeading: number, mode: CameraMode, input: Input, ctx?: CameraContext): void {
    // INSIDE1: in a room with its own camera the outdoor rig is not run; leaving it starts the rig afresh (a cut, behind the player)
    this.views.indoors = !!roomCam.current && mode === 'foot';
    if (roomCam.current && mode === 'foot') { this.updateRoom(roomCam.current, dt, targetPos, targetHeading, input); return; }
    if (this.roomLens) { this.roomLens = null; this.initialised = false; this.lastMode = null; this.initReach = false; this.offX = 0; this.offZ = 0; this.blendOn = false; this.blendT = 1; this.liftS = 0; this.pitch = DEFAULT_PITCH; }
    const veh = ctx?.vehicle ?? null;
    const vehicleMode = mode === 'vehicle';
    const first = !this.initialised;
    const cl = this.styleNow === 'classic';
    const styleCut = this.styleCut; this.styleCut = false;
    // classic: a held key looks through the character's eyes (a cut in, a cut out)
    const lookFirst = cl && !vehicleMode && input.isDown(LOOK_FIRST_KEY);
    const vrig = lookFirst ? CLASSIC_FIRST : this.views.rig(mode);
    // A change of mode or of view starts either a clean cut (to or from first person, the hood, the cinematic view) or one blend.
    const cutClass = vrig.first || (vehicleMode && vrig.cinematic);
    const modeChanged = this.lastMode !== null && mode !== this.lastMode;
    const viewChanged = this.views.serial !== this.seenSerial || lookFirst !== this.prevLookFirst;
    this.prevLookFirst = lookFirst;
    this.seenSerial = this.views.serial;
    let cutNow = first;
    // The pivot differs between modes (the player's door spot vs the car's centre): carry the jump as an offset that the blend takes out,
    // so getting in or out glides the view instead of popping it by a metre or two.
    // CARENTRY (owner, 27 Nov: "the camera cuts"): getting in or out is ONE CUT in both styles, never a blend. The pivot, the rig, the yaw
    // (behind the car going in, behind the player coming out), the pitch and the wall reach all start at their goals on this frame, so the
    // lens never flies through the car, the character or a wall between the two views. Look-behind and side looks are dropped.
    const modeCut = modeChanged && !first;
    if (modeCut) {
      this.offX = 0; this.offZ = 0;
      this.idle = 0; this.yawVel = 0; this.pitchIdle = 0;
      this.backBlend = 0; this.backVel = 0; this.sideAmt = 0; this.sideVel = 0; this.cineBlend = 0; this.cineYaw = 0;
      // going in: behind the car. Coming out: the yaw stays where it was (behind the way the car pointed) so "walk forward" keeps its meaning
      // for a player who steps out holding W, and the usual two-second rule returns it behind the player (CAMFIX)
      if (vehicleMode) this.yaw = wrapAngle(targetHeading);
      this.modeCutT = MODE_CUT_HOLD;
    } else if (this.modeCutT > 0) this.modeCutT = Math.max(0, this.modeCutT - dt);
    if (styleCut && !first) {
      cutNow = true;
      this.offX = 0; this.offZ = 0; this.blendOn = false; this.blendT = 1;
    } else if (!first && (modeChanged || viewChanged)) {
      if (modeChanged || cutClass || this.prevCutClass) {
        cutNow = true;
        this.offX = 0; this.offZ = 0; this.blendOn = false; this.blendT = 1;
      } else {
        this.blendOn = true; this.blendT = 0; this.blendDur = modeChanged ? MODE_BLEND : VIEW_BLEND;
        this.bf = { distance: this.distance, height: this.height, lookY: this.lookY, forward: this.forward, shoulder: this.shoulder, fov: this.fovNow };
        this.off0X = this.offX; this.off0Z = this.offZ;
      }
    }
    this.lastMode = mode;
    this.prevCutClass = cutClass;
    if (this.blendOn) this.blendT = Math.min(1, this.blendT + dt / this.blendDur);
    const blendFrame = this.blendOn; // true on every frame of a blend, the last one included
    const bs = this.blendT * this.blendT * (3 - 2 * this.blendT);
    if (blendFrame) {
      this.offX = this.off0X * (1 - bs); this.offZ = this.off0Z * (1 - bs);
      if (this.blendT >= 1) this.blendOn = false;
    } else if (this.offX !== 0 || this.offZ !== 0) {
      const decay = Math.exp(-PIVOT_SETTLE * dt);
      this.offX *= decay; this.offZ *= decay;
      if (Math.abs(this.offX) < 1e-3 && Math.abs(this.offZ) < 1e-3) { this.offX = 0; this.offZ = 0; }
    }
    const rawTarget = targetPos;
    // The pivot follows the target through a slack band that only opens while the view is trimmed by something behind it:
    // a car jammed against a wall jitters by centimetres every physics step, and the lens must not shiver with it.
    {
      const ux = targetPos.x + this.offX, uz = targetPos.z + this.offZ;
      const oldKX = this.slkX, oldKZ = this.slkZ;
      if (first) { this.slkX = ux; this.slkZ = uz; }
      else {
        const band = SLACK_BAND * this.blockAmt;
        this.slkX = slackFollow(this.slkX, ux, band);
        this.slkZ = slackFollow(this.slkZ, uz, band);
      }
      // critically damped pivot: a little lag behind a moving body, no shiver, settles when it stops
      if (cutNow && !first && !modeChanged && dt > 1e-6 && Math.hypot(this.slkX - oldKX, this.slkZ - oldKZ) / dt < 60) {
        // a view cut puts the pivot where it would be in steady motion (2u/omega behind the target, moving at u) so the lens does not
        // start from rest and lag in over the next few frames (not on a mode change: the followed body jumps there, so that is no velocity)
        const om = vehicleMode ? PIVOT_OMEGA_CAR : PIVOT_OMEGA_FOOT;
        const ux = (this.slkX - oldKX) / dt, uz = (this.slkZ - oldKZ) / dt;
        this.spX = this.slkX - 2 * ux / om; this.spZ = this.slkZ - 2 * uz / om; this.svX = ux; this.svZ = uz;
      }
      else if (first || cutNow || this.modeCutT > 0 || Math.hypot(this.spX - this.slkX, this.spZ - this.slkZ) > PIVOT_SNAP) { this.spX = this.slkX; this.spZ = this.slkZ; this.svX = 0; this.svZ = 0; }
      else {
        const om = vehicleMode ? PIVOT_OMEGA_CAR : PIVOT_OMEGA_FOOT;
        // The target moved from oldK to slk during this step: treat it as moving at that constant velocity u. In the frame that
        // rests at the spring's equilibrium (2u/omega behind the target) the update is the exact critically damped step, so
        // the result does not depend on how the same motion is cut into frames.
        // a jump (not a motion: over 60 m/s) keeps the old reading, a step in the target at the start of the frame
        const mv = Math.hypot(this.slkX - oldKX, this.slkZ - oldKZ) / dt;
        const k2 = dt > 1e-6 && mv < 60 ? 2 / om / dt : 0;
        const ax = (this.slkX - oldKX) * k2, az = (this.slkZ - oldKZ) * k2; // 2u/omega
        const ux2 = ax * om / 2, uz2 = az * om / 2; // u
        const sx = dampStep(this.spX - (k2 ? oldKX : this.slkX) + ax, this.svX - ux2, om, dt), sz = dampStep(this.spZ - (k2 ? oldKZ : this.slkZ) + az, this.svZ - uz2, om, dt);
        this.spX = this.slkX + sx.x - ax; this.svX = sx.v + ux2; this.spZ = this.slkZ + sz.x - az; this.svZ = sz.v + uz2;
      }
      this.tgt.x = this.spX; this.tgt.z = this.spZ;
    }
    targetPos = this.tgt;
    if (first) { this.prevHeading = targetHeading; this.prevX = targetPos.x; this.prevZ = targetPos.z; }
    const safeDt = Math.max(dt, 1e-5);

    // ---- input activity -------------------------------------------------------------------------------------
    // touch drags are smoothed (total rotation unchanged); mouse and pad deltas stay 1:1
    let ldx = input.mouseDX, ldy = input.mouseDY;
    if ((input as { mode?: string }).mode === 'touch') {
      this.pendDX += ldx; this.pendDY += ldy;
      const take = Math.abs(this.pendDX) + Math.abs(this.pendDY) < 0.4 ? 1 : 1 - Math.exp(-TOUCH_LOOK_RATE * dt);
      ldx = this.pendDX * take; ldy = this.pendDY * take;
      this.pendDX -= ldx; this.pendDY -= ldy;
    }
    const lookInput = ldx !== 0 || ldy !== 0;
    const moveSpeed = Math.hypot(rawTarget.x - this.prevX, rawTarget.z - this.prevZ) / safeDt;
    const lookBackHeld = input.isDown(LOOK_BACK_KEY);
    const anyInput = lookInput || lookBackHeld || (typeof input.anyInput === 'function' && input.anyInput());
    if (lookInput) {
      this.yaw += ldx * MOUSE_SENS;
      this.pitch += ldy * MOUSE_SENS;
      this.idle = 0;
      this.yawVel = 0;
      if (ldx !== 0) this.needReturn = true;
    } else {
      this.idle += dt;
    }
    this.pitchIdle = ldy !== 0 ? 0 : this.pitchIdle + dt;
    if (cl && (first || styleCut || modeCut)) {
      this.pitch = vehicleMode ? 0 : (vrig.pitch ?? 0);
      if (!vehicleMode && !modeCut) this.yaw = targetHeading; // a new game or a switch starts behind the body
    } else if (modeCut) this.pitch = DEFAULT_PITCH;
    else if (cl && viewChanged && !vehicleMode && vrig.first && !lookFirst) this.pitch = 0; // V into first person: look level, not down at the chase pitch
    this.views.tick(dt, mode);
    const snap = cutNow || this.views.cutThisFrame;
    this.snapped = snap;
    if (snap || this.modeCutT > 0) this.initReach = false; // the wall reach of the old rig means nothing to the new one
    const lim = vrig.first ? PITCH_FIRST : cl ? (vehicleMode ? CAM_CLASSIC.pitchVehicle : CAM_CLASSIC.pitchFoot) : vehicleMode ? PITCH_VEH : PITCH_FOOT;
    this.pitch = clamp(this.pitch, lim.min, lim.max);
    if (anyInput || moveSpeed > MOVE_EPS) this.still = 0; else this.still += dt;

    // ---- yaw: back behind the body ---------------------------------------------------------------------------
    // A view chosen by hand is held for RECENTRE_DELAY, then a critically damped spring takes it back behind the car or the
    // player. The spring's stiffness ramps up from zero, so the return starts slowly and gathers pace; while nobody touches
    // the look controls it stays at full pace and the camera simply follows the body round corners.
    // just after a mode cut the followed pose is still the half-interpolated one of the frame the player got in or out: keep the cut's yaw exact
    if (this.modeCutT > 0 && vehicleMode && !lookInput) { this.yaw = wrapAngle(targetHeading); this.yawVel = 0; }
    const off = angleDiff(targetHeading, this.yaw); // yaw - heading, short arc
    if (cl) this.classicYaw(dt, targetHeading, off, vehicleMode, moveSpeed, vrig.first, vrig.pitch ?? 0);
    const follow = vehicleMode || moveSpeed <= MOVE_EPS ? 1 : footFollow(off);
    if (cl) { /* classic yaw and pitch are handled above */ }
    else if (!this.holdView && !(vrig.first && !vehicleMode) && follow > 0 && this.idle > RECENTRE_DELAY) {
      const u = Math.min(1, (this.idle - RECENTRE_DELAY) / RECENTRE_RAMP);
      const pace = u * u * (3 - 2 * u);
      const omega = (vehicleMode ? YAW_OMEGA : YAW_OMEGA_FOOT) * Math.max(0.04, pace) * follow;
      const st = dampStep(off, this.yawVel, omega, dt);
      this.yaw = wrapAngle(targetHeading + st.x);
      this.yawVel = st.v;
      // pitch eases back to the default chase angle at the same pace
      this.pitch += (DEFAULT_PITCH - this.pitch) * (1 - Math.exp(-omega * 0.6 * dt));
    } else {
      this.yawVel = 0;
    }
    this.yaw = wrapAngle(this.yaw);

    // ---- look-back (spring on a 0..1 blend, no overshoot past 1) -------------------------------------------
    {
      const vs = vehicleMode ? (veh ? veh.speed : ctx?.speed ?? 0) : 0;
      if (!vehicleMode || cl) this.reversing = false; // classic: the view stays behind the car when reversing
      else if (!this.reversing && vs < -REVERSE_ENTER) this.reversing = true;
      else if (this.reversing && vs > -REVERSE_EXIT) this.reversing = false;
      const backWant = lookBackHeld || this.reversing ? 1 : 0;
      const st = dampStep(this.backBlend - backWant, this.backVel, cl ? CAM_CLASSIC.lookOmega : LOOKBACK_OMEGA, dt);
      this.backBlend = clamp(backWant + st.x, 0, 1);
      this.backVel = st.v;
      if (cl) {
        const sideWant = lookBackHeld || vrig.first ? 0 : (input.isDown(LOOK_RIGHT_KEY) ? 1 : 0) - (input.isDown(LOOK_LEFT_KEY) ? 1 : 0);
        const ss = dampStep(this.sideAmt - sideWant, this.sideVel, CAM_CLASSIC.lookOmega, dt);
        this.sideAmt = clamp(sideWant + ss.x, -1, 1);
        this.sideVel = ss.v;
      }
    }

    // ---- car: swing out of a corner and look into a slide (added to the view, never to `yaw`) ----------------------------------
    {
      let want = 0;
      if (vehicleMode && veh && !vrig.first && !cl) {
        const sp = veh.speed, lat = veh.lateralSpeed ?? 0;
        const slip = Math.abs(sp) > 1 ? Math.atan2(lat, Math.abs(sp)) * (sp < 0 ? -1 : 1) : 0;
        const live = clamp((Math.abs(sp) - 2) / 4, 0, 1);
        want = clamp((SWING_SLIP * slip - SWING_RATE * this.headingRate) * live, -SWING_MAX, SWING_MAX);
      }
      const st = dampStep(this.swing - want, this.swingVel, SWING_OMEGA, dt);
      this.swing = want + st.x; this.swingVel = st.v;
    }

    // ---- idle cinematic ------------------------------------------------------------------------------------
    if (this.still >= IDLE_CINEMATIC_AFTER && !cl) {
      this.cineBlend = Math.min(1, this.cineBlend + CINE_IN * dt);
      this.cineYaw = wrapAngle(this.cineYaw + CINE_DRIFT * this.cineBlend * dt);
    } else {
      this.cineBlend = Math.max(0, this.cineBlend - CINE_OUT * dt);
      this.cineYaw -= this.cineYaw * (1 - Math.exp(-CINE_OUT * dt)); // unwind the drift smoothly
      if (this.cineBlend === 0 && Math.abs(this.cineYaw) < 1e-4) this.cineYaw = 0;
    }

    // ---- impacts: consume the vehicle's request, decay linearly over SHAKE_TIME ----------------------------
    if (veh && veh.shakeRequested !== undefined && veh.shakeRequested > 0) {
      this.addShake(veh.shakeRequested);
      veh.shakeRequested = 0;
    }
    this.clock += dt;
    this.shake = Math.max(0, this.shake - (SHAKE_MAX / SHAKE_TIME) * dt);

    // ---- speed, rig distance/height/fov --------------------------------------------------------------------
    const smooth = vehicleMode ? SMOOTH_VEH : SMOOTH_FOOT;
    const k = snap ? 1 : 1 - Math.exp(-smooth * dt);
    const kSpeed = first ? 1 : 1 - Math.exp(-SPEED_SMOOTH * dt);
    const speed = vehicleMode ? Math.abs(veh ? veh.speed : ctx?.speed ?? 0) : 0;
    this.speedN += (clamp(speed / SPEED_FULL, 0, 1) - this.speedN) * kSpeed;

    // Bigger vehicles (box truck, van) scale the rig so the road ahead shows over their roof; a sedan (4.6 x 1.4) is unchanged.
    const extraLen = vehicleMode && veh?.spec ? Math.max(0, veh.spec.length - SEDAN.length) : 0;
    const extraH = vehicleMode && veh?.spec ? Math.max(0, veh.spec.height - SEDAN.height) : 0;
    const cine = vrig.cinematic && vehicleMode ? this.views.director.shot : null;
    const CV = cl ? CAM_CLASSIC.vehicle : CAM_VEHICLE;
    const sedanRig = vehicleMode
      ? { distance: CV.distance + extraLen + (veh?.spec?.camDist ?? 0), height: CV.height + extraH * 1.15 + (veh?.spec?.camHeight ?? 0), look: CV.look + 0.9 * extraH }
      : CAM_FOOT;
    const vlen = veh?.spec?.length ?? SEDAN.length;
    const vh = veh?.spec?.height ?? SEDAN.height;
    const rig = vehicleMode
      ? vrig.first
        ? { distance: 0, height: vh * 0.55 + 0.25, look: vh * 0.55 + 0.25, forward: vrig.forwardShare * vlen }
        : cine
          ? { distance: cine.distance, height: cine.height, look: cine.look, forward: 0 }
          : { distance: Math.max(sedanRig.distance * vrig.distScale, vlen / 2 + CLOSE_CLEAR), height: sedanRig.height * vrig.heightScale, look: sedanRig.look, forward: 0 }
      : { distance: vrig.distance, height: vrig.height, look: vrig.look, forward: 0 };
    const wantDistance = (rig.distance + (vehicleMode && !vrig.first && !cine ? (cl ? CAM_CLASSIC.speedDistance : SPEED_DISTANCE) * this.speedN : 0)) * (1 + CINE_ZOOM * this.cineBlend);
    // a cut puts every value at its goal; a blend runs from the values it started with to the goal on one smoothstep; otherwise they follow the goal
    const bf = this.bf;
    const mix = (cur: number, from: number, want: number): number => snap ? want : blendFrame ? from + (want - from) * bs : cur + (want - cur) * k;
    this.distance = mix(this.distance, bf.distance, wantDistance);
    this.height = mix(this.height, bf.height, rig.height);
    this.lookY = mix(this.lookY, bf.lookY, rig.look);
    this.forward = mix(this.forward, bf.forward, rig.forward);
    const side = vehicleMode ? 0 : vrig.shoulder * this.views.side * (this.slide ? -1 : 1);
    this.shoulder = mix(this.shoulder, bf.shoulder, side + aimShoulder(side, this.aimBias, vrig.first || vehicleMode || cl));
    this.cineShotYaw = cine ? cine.yaw : 0;

    const fov = vehicleMode
      ? (cine ? cine.fov : CV.fov + (CV.fovTop - CV.fov) * this.speedN + vrig.fov) + this.fovOffset
      : vrig.fov + this.fovOffset;
    this.fovNow = mix(this.fovNow, bf.fov, fov);
    // ---- classic aim view (FEEL): laid over the finished rig, so with it off, or once it has gone out, nothing below differs
    if (!this.aimView || !cl || vehicleMode || vrig.first || modeCut || styleCut || first) { this.aimT = 0; this.aimLinger = 0; }
    else {
      const up = this.holdView && this.aimBias > 0;
      this.aimLinger = up ? CAM_AIM.linger : Math.max(0, this.aimLinger - dt);
      this.aimT = clamp(this.aimT + (this.aimLinger > 0 ? dt / CAM_AIM.in : -dt / CAM_AIM.out), 0, 1);
    }
    const am = this.aimAmt = smoothstep(0, 1, this.aimT);
    const fovShown = this.fovNow + (CAM_AIM.fov + this.fovOffset - this.fovNow) * am;
    if (Math.abs(fovShown - this.camera.fov) > 0.01) {
      this.camera.fov = fovShown;
      this.camera.updateProjectionMatrix();
    }
    this.firstAmt = clamp(1 - this.distance / FIRST_BLEND_DIST, 0, 1);

    // ---- roll with lateral acceleration (speed x yaw rate), car only ---------------------------------------
    if (!first && dt > 0) {
      const rate = angleDiff(this.prevHeading, targetHeading) / dt;
      this.headingRate += (rate - this.headingRate) * (1 - Math.exp(-12 * dt));
    }
    const lat = vehicleMode ? (veh ? veh.speed : ctx?.speed ?? 0) * this.headingRate : 0;
    const wantRoll = cl ? 0 : vehicleMode ? clamp(lat * ROLL_PER_G, -ROLL_MAX, ROLL_MAX) : first ? 0 : clamp(Math.min(moveSpeed, 7) * this.headingRate * ROLL_FOOT_PER, -ROLL_FOOT_MAX, ROLL_FOOT_MAX);
    this.roll += (wantRoll - this.roll) * (first ? 1 : 1 - Math.exp(-ROLL_SMOOTH * dt));
    this.prevHeading = targetHeading;
    this.prevX = rawTarget.x; this.prevZ = rawTarget.z;

    // ---- rig placement: the pivot rides rigidly on the target; only the rig parameters are smoothed --------
    const viewYaw = this.yaw + Math.PI * this.backBlend + this.sideAmt * (Math.PI / 2) * (1 - this.backBlend) + this.cineYaw + this.cineShotYaw + this.swing * (1 - this.backBlend);
    const bx = Math.sin(viewYaw), bz = -Math.cos(viewYaw);
    const shoulderNow = this.shoulder + (CAM_AIM.shoulder * this.views.side - this.shoulder) * am;
    const sx = -bz * shoulderNow, sz = bx * shoulderNow;
    const horizRig = this.distance * Math.cos(this.pitch);
    const horiz = horizRig + (CAM_AIM.distance - horizRig) * am;
    const lensRig = this.height + this.distance * Math.sin(this.pitch);
    const lensAim = CAM_AIM.height + CAM_AIM.distance * Math.sin(clamp(this.pitch - (vrig.pitch ?? 0), CAM_AIM.pitch.min, CAM_AIM.pitch.max));
    this.look.set(targetPos.x + sx, this.lookY, targetPos.z + sz);
    this.pos.set(
      targetPos.x + sx + bx * (this.forward - horiz),
      Math.max(MIN_CAM_Y, lensRig + (lensAim - lensRig) * am),
      targetPos.z + sz + bz * (this.forward - horiz),
    );
    if (this.firstAmt > 0) {
      // first person / bumper: look straight along the view (pitch up/down), blended in as the lens reaches the pivot
      const w = this.firstAmt * this.firstAmt * (3 - 2 * this.firstAmt);
      const cp = Math.cos(this.pitch), sp = Math.sin(this.pitch);
      this.look.x += (this.pos.x + bx * cp * 10 - this.look.x) * w;
      this.look.y += (this.pos.y - sp * 10 - this.look.y) * w;
      this.look.z += (this.pos.z + bz * cp * 10 - this.look.z) * w;
    }
    this.initialised = true;

    const world = ctx?.world ?? this.world;
    let dynBlocked = 0;
    if (world && this.firstAmt < 0.5) {
      const dxp = this.pos.x - targetPos.x, dzp = this.pos.z - targetPos.z;
      const d = Math.hypot(dxp, dzp);
      if (d >= MIN_HORIZ) {
        const ux = dxp / d, uz = dzp / d;
        const box: BodyBox = vehicleMode
          ? { halfL: vlen / 2, halfW: (veh?.spec?.width ?? SEDAN.width) / 2, top: vh }
          : FOOT_BOX;
        // free distance along the view line: static walls (with the inside-collider hold) and other bodies
        const stat = this.staticLimit(world, targetPos, this.pos.x, this.pos.z, true);
        const dyn = this.dynamicLimit(world, targetPos, this.pos.x, this.pos.z, veh?.id ?? ctx?.ignoreId ?? undefined, this.styleNow === 'classic');
        // on foot, walled in behind: swap to the shoulder side that is free (undone once the first side is free again)
        if (!vehicleMode && Math.abs(vrig.shoulder) > 0.1) this.updateSlide(world, targetPos, stat, d, dt);
        else { this.slide = false; this.slideTimer = 0; this.slideFree = 0; }
        const limitNow = Math.min(stat, dyn, d + 0.5);
        // slack above the real distance is dead weight: a wall that appears must start pulling the lens in on this frame
        if (this.reach > d + 0.05) this.reach = d + 0.05;
        // the aim view going out: the rig itself lengthens, which is not a wall letting go, so an untrimmed lens keeps up with it
        else if (am > 0 && d > this.prevReachD && this.reach >= this.prevReachD - REACH_DEAD) this.reach = Math.max(this.reach, Math.min(limitNow, d));
        this.prevReachD = d;
        if (first || !this.initReach) this.reach = limitNow;
        else if (limitNow < this.reach) this.reach += Math.max((limitNow - this.reach) * (1 - Math.exp(-WALL_IN_RATE * dt)), -(blendFrame ? WALL_IN_MAX_BLEND : WALL_IN_MAX) * dt);
        else if (limitNow - this.reach > REACH_DEAD) this.reach += (limitNow - this.reach) * (1 - Math.exp(-WALL_OUT_RATE * dt));
        this.initReach = true;
        let h = Math.max(MIN_REACH, Math.min(d, this.reach));
        // the aim view swings the lens sideways fast: it may use part of the wall margin while it eases in, never the wall
        if (am > 0) h = Math.min(h, stat + Math.min(0.15, stat));
        if (h < d) {
          const sc = h / d;
          this.pos.x = targetPos.x + dxp * sc;
          this.pos.z = targetPos.z + dzp * sc;
          // Classic: the lens comes in along its own line to the look point, so a wall behind does not leave it hanging high and looking down
          if (this.styleNow === 'classic') {
            const yRig = this.lookY + (this.pos.y - this.lookY) * sc;
            this.pos.y = yRig + (this.pos.y + CAM_AIM.wallRise * (1 - sc) - yRig) * am;
          }
        }
        this.blockAmt += ((d - h > 0.05 ? 1 : 0) - this.blockAmt) * (1 - Math.exp(-BLOCK_RATE * dt));
        dynBlocked = dyn < d - 0.05 ? 1 : 0;
        // Too little room behind: do not come closer than the body's own box. Rise over the roof and tilt down onto it instead
        // (the look target stays on the body), and never lower than the roof while the lens is within reach of the box.
        const rb = boxExit(ux, uz, targetHeading, box);
        const trimmed = smoothstep(0, 0.15, d - h);
        const near = 1 - smoothstep(rb + CLEAR_IN, rb + CLEAR_IN + 0.25, h);
        const f = Math.max(raiseAmount(h, rb) * trimmed, near);
        let lift = 0;
        if (f > 0) {
          const roofRig = box.top + (vehicleMode ? ROOF_MARGIN_CAR : ROOF_MARGIN_FOOT);
          const roofY = roofRig + (CAM_AIM.overHead - roofRig) * am;
          if (this.pos.y < roofY) lift = (roofY - this.pos.y) * f;
        }
        // the rise over the roof is eased (fast up, slower down): the lens must not jump when the box it clears changes (getting in or out)
        const lr = first || snap ? 1 : 1 - Math.exp(-(lift > this.liftS ? LIFT_UP : LIFT_DOWN) * dt);
        this.liftS += (lift - this.liftS) * lr;
        this.pos.y += this.liftS;
      }
    } else {
      this.liftS = 0;
      this.blockAmt += (0 - this.blockAmt) * (1 - Math.exp(-BLOCK_RATE * dt));
      this.reach = FAR;
      this.initReach = false;
      this.slide = false;
    }
    // classic: the character fades when the lens is very close to the head (the lens never goes through the body: this hides the last stretch)
    if (cl && !vehicleMode) {
      const dl = Math.hypot(this.pos.x - this.look.x, this.pos.z - this.look.z); // horizontal: the classic lens is high, so only a wall behind brings it near
      this.fade = smoothstep(CAM_CLASSIC.fadeNear, CAM_CLASSIC.fadeFar, dl);
    } else this.fade = 1;
    this.flareSuppress += (dynBlocked - this.flareSuppress) * (1 - Math.exp(-8 * dt));
    lensGlare.x = this.pos.x; lensGlare.y = this.pos.y; lensGlare.z = this.pos.z; lensGlare.active = true;

    if (am > 0) {
      // look straight along the view, tilted so the screen centre meets the height shots fly at
      const back = (targetPos.x - this.pos.x) * bx + (targetPos.z - this.pos.z) * bz;
      const eRig = Math.atan2(this.look.y - this.pos.y, Math.max(0.05, Math.hypot(this.look.x - this.pos.x, this.look.z - this.pos.z)));
      const eAim = Math.atan2(CAM_AIM.chest - this.pos.y, CAM_AIM.range + back);
      const e = eRig + (eAim - eRig) * am, ce = Math.cos(e);
      this.look.set(this.pos.x + bx * ce * 10, this.pos.y + Math.sin(e) * 10, this.pos.z + bz * ce * 10);
    }
    this.camera.position.copy(this.pos);
    this.camera.lookAt(this.look);
    if (this.dip > 0) {
      this.dipT += dt;
      if (vehicleMode || this.dipT * DIP_RATE > 9) this.dip = 0;
      else this.camera.position.y -= this.dipDrop;
    }
    if (this.kick > 0) {
      if (vehicleMode) this.kick = 0;
      this.camera.rotateX(this.kick);
      this.kick *= Math.exp(-KICK_DECAY * dt);
      if (this.kick < 1e-5) this.kick = 0;
    }
    if (this.roll !== 0) this.camera.rotateZ(-this.roll);

    if (this.shake > 0) {
      const a = this.shake * this.shake * (3 - 2 * this.shake); // ease so the tail is gentle
      const t = this.clock;
      this.camera.translateX((Math.sin(t * 61) + 0.6 * Math.sin(t * 107)) * SHAKE_POS * a);
      this.camera.translateY((Math.sin(t * 73 + 1.3) + 0.6 * Math.sin(t * 131)) * SHAKE_POS * a);
      this.camera.rotateZ(Math.sin(t * 83 + 0.4) * SHAKE_ROLL * a);
    }

    // ---- letterbox bars --------------------------------------------------------------------------------------
    if (this.lbHold > 0) { this.lbHold -= dt; if (this.lbHold <= 0) { this.lbHold = 0; this.lbTarget = false; } }
    const lbGoal = this.lbTarget ? 1 : 0;
    this.lbAmount += (lbGoal - this.lbAmount) * (1 - Math.exp(-LETTERBOX_RATE * dt));
    if (Math.abs(lbGoal - this.lbAmount) < 0.002) this.lbAmount = lbGoal;
    this.paintBars();
  }

  private roomLens: RoomLens | null = null;
  /** INSIDE1: the room camera (RoomCamera.ts): low and close behind the player, never through a wall, a shelf or the ceiling. */
  private updateRoom(spec: RoomCamSpec, dt: number, target: Vec2, heading: number, input: Input): void {
    const entering = !this.roomLens;
    const lens = this.roomLens ??= newRoomLens();
    if (entering) { this.yaw = heading; this.idle = 99; }
    const dx = input.mouseDX, dy = input.mouseDY;
    if (dx !== 0 || dy !== 0) { this.yaw = wrapAngle(this.yaw + dx * MOUSE_SENS); this.idle = 0; lens.tilt = clamp(lens.tilt + dy * MOUSE_SENS, -0.35, 0.45); }
    else this.idle += dt;
    const s = ROOM_DIST_SCALE[this.views.id('foot')] ?? 1;
    stepRoomCamera(s === 1 ? spec : { ...spec, dist: spec.dist * s }, lens, dt, target.x, target.z, this.yaw, heading, this.idle > 1.2 && !this.holdView, entering);
    if (lens.yawStep !== 0) this.yaw = wrapAngle(this.yaw + lens.yawStep);
    this.pos.set(lens.x, lens.y, lens.z);
    this.look.set(lens.lx, lens.ly, lens.lz);
    const fov = spec.fov + this.fovOffset;
    if (Math.abs(this.camera.fov - fov) > 0.01) { this.camera.fov = fov; this.camera.updateProjectionMatrix(); }
    this.fovNow = fov;
    this.camera.position.copy(this.pos);
    this.camera.lookAt(this.look);
    if (playerDaze.sway) { this.camera.rotateY(playerDaze.sway * 0.5); this.camera.rotateZ(playerDaze.sway); } // CLUB3: dizzy by the speakers
    this.snapped = entering;
    this.firstAmt = 0; this.fade = 1; this.flareSuppress = 0; this.aimAmt = 0; this.roll = 0; this.shake = 0; this.kick = 0; this.dip = 0;
    this.prevX = target.x; this.prevZ = target.z; this.prevHeading = heading;
    lensGlare.x = lens.x; lensGlare.y = lens.y; lensGlare.z = lens.z; lensGlare.active = true;
  }

  /**
   * Classic yaw and pitch. In a car: the view is locked behind the heading through a critically damped spring (the soft lag: it trails in
   * a turn and catches up); a mouse or stick look is held CAM_CLASSIC.carReturnDelay and then returns the same way. On foot: after the
   * look input has been quiet for footReturnDelay the view swings round behind the direction of movement, lazily (first order, rate
   * footFollowRate at full pace; slower to the side, none when running toward the lens); standing still it stays put unless it was
   * turned by a look, in which case it settles back behind. Integrated in fixed sub-steps so the result does not depend on the frame rate.
   */
  private classicYaw(dt: number, heading: number, off: number, vehicleMode: boolean, moveSpeed: number, first: boolean, restPitch: number): void {
    const C = CAM_CLASSIC;
    // pitch: back to the rig's own after a pause in vertical look
    if (this.pitchIdle > C.pitchDelay && !this.holdView && !first) {
      const want = vehicleMode ? 0 : restPitch;
      this.pitch += (want - this.pitch) * (1 - Math.exp(-C.pitchRate * dt));
    }
    if (this.holdView || (first && !vehicleMode)) { this.yawVel = 0; return; }
    if (vehicleMode) {
      if (this.idle > C.carReturnDelay) {
        const u = Math.min(1, (this.idle - C.carReturnDelay) / C.carReturnRamp);
        const pace = u * u * (3 - 2 * u);
        const st = dampStep(off, this.yawVel, C.carYawOmega * Math.max(0.04, pace), dt);
        this.yaw = wrapAngle(heading + st.x);
        this.yawVel = st.v;
      } else this.yawVel = 0;
      return;
    }
    this.yawVel = 0;
    if (this.idle <= C.footReturnDelay) return;
    let o = off;
    if (moveSpeed > C.footMoveSpeed) {
      const n = Math.max(1, Math.ceil(dt / 0.004)), h = dt / n;
      for (let i = 0; i < n; i++) {
        // share of full pace: 1 straight ahead, footFollowSide at 90 degrees, 0 from about 130 degrees (running toward the lens)
        const f = clamp(C.footFollowSide + (1 - C.footFollowSide) * Math.cos(o), 0, 1);
        o *= Math.exp(-C.footFollowRate * f * h);
      }
    } else if (this.needReturn) o *= Math.exp(-C.footSettleRate * dt);
    else return;
    if (Math.abs(o) < 0.02) this.needReturn = false;
    this.yaw = wrapAngle(heading + o);
  }

  /**
   * Horizontal distance (m) from `target` toward the lens at (lx, lz) that stays clear of static walls, a wall margin short of the
   * first one. Three rays (centre and one lens radius to each side) so a corner cannot slip between them. A centre ray that starts
   * inside a collider (the car pressed into a wall, physics jitter across a face) reports nothing new: the last good value is held.
   */
  private staticLimit(world: CameraWorld, target: Vec2, lx: number, lz: number, remember: boolean): number {
    const dx = lx - target.x, dz = lz - target.z;
    const d = Math.hypot(dx, dz);
    if (d < 1e-3) return FAR;
    const px = -dz / d, pz = dx / d;
    let best = FAR;
    let inside = false;
    for (let i = 0; i < 3; i++) {
      const a = (i - 1) * LENS_RADIUS;
      const ex = dx + px * a, ez = dz + pz * a;
      const len = Math.hypot(ex, ez);
      this.rayDir.x = ex / len; this.rayDir.z = ez / len;
      const hit = this.firstStaticHit(world, target, len + WALL_MARGIN);
      if (hit === null) continue;
      if (i === 1 && hit < INSIDE_EPS) inside = true;
      best = Math.min(best, hit * (d / len) - WALL_MARGIN);
    }
    best = Math.max(0, best);
    if (!remember) return best;
    if (inside) return this.heldStatic === FAR ? 0 : this.heldStatic;
    this.heldStatic = best;
    return best;
  }

  /** Horizontal distance (m) toward the lens that stays clear of other cars and pedestrians (the body being followed is skipped). */
  private dynamicLimit(world: CameraWorld, target: Vec2, lx: number, lz: number, selfId: string | undefined, overTop = false): number {
    const dx = lx - target.x, dz = lz - target.z;
    const d = Math.hypot(dx, dz);
    if (d < 1e-3) return FAR;
    const px = -dz / d, pz = dx / d;
    let best = FAR;
    for (let i = 0; i < 3; i++) {
      const a = (i - 1) * LENS_RADIUS;
      const ex = dx + px * a, ez = dz + pz * a;
      const len = Math.hypot(ex, ez);
      this.rayDir.x = ex / len; this.rayDir.z = ez / len;
      const reachLen = len + CAR_MARGIN;
      let h = world.raycast(target, this.rayDir, reachLen, selfId) as { dist: number; point: Vec2; body: { id: string; kind: string } } | null;
      // a ray that starts inside a body (our own car, the player's capsule) hits it at 0: look past it
      let off = 0;
      if (h && h.dist < INSIDE_EPS && h.body.kind !== 'static') {
        h = world.raycast(target, this.rayDir, reachLen, h.body.id) as typeof h;
        // VAULTCAM: the ray had to skip a body it starts in (the player's own capsule, back in the world after a vault) and with it the one car the
        // caller wants ignored: the retry ignores only the first, so the vaulted car popped in and pulled the lens in over the roof (0.6 m in a few frames).
        // Cast again from just past that car; the capsule is behind the new start, so it cannot be hit twice.
        if (h && selfId !== undefined && h.body.id === selfId) {
          const rf = this.rayFrom;
          rf.x = h.point.x + this.rayDir.x * 0.02; rf.z = h.point.z + this.rayDir.z * 0.02;
          off = h.dist + 0.02;
          h = world.raycast(rf, this.rayDir, Math.max(0.01, reachLen - off), selfId) as typeof h;
        }
      }
      if (!h) continue;
      const k = h.body.kind;
      if (k !== 'vehicle' && k !== 'cop' && k !== 'ped') continue;
      if (overTop) {
        // classic: the lens is high. A car or a person lower than the lens cannot be where the lens is, so they do not trim the view
        // (a ray that grazes a car's corner would otherwise make the lens shuffle in and out as the body walks along the car)
        const bd = h.body as { height?: number; userData?: { spec?: { height?: number } } };
        const top = bd.userData?.spec?.height ?? bd.height ?? (k === 'ped' ? 1.8 : 1.5);
        if (this.pos.y > top + LENS_CLEAR_OVER) continue;
      }
      best = Math.min(best, (h.dist + off) * (d / len) - (k === 'ped' ? PED_MARGIN : CAR_MARGIN));
    }
    return Math.max(0, best);
  }

  /** On foot with a wall behind: swap the shoulder side when the other side is clearly freer; swap back once the first side is free again. */
  private updateSlide(world: CameraWorld, target: Vec2, curLimit: number, d: number, dt: number): void {
    this.slideTimer = Math.max(0, this.slideTimer - dt);
    const blocked = curLimit < d - 0.5;
    if (!blocked && !this.slide) { this.slideFree = 0; return; }
    // the same lens on the mirrored shoulder: pos - 2 * (shoulder offset), measured from the (unshifted) pivot
    const sx = this.look.x - target.x, sz = this.look.z - target.z;
    const alt = this.staticLimit(world, target, this.pos.x - 2 * sx, this.pos.z - 2 * sz, false);
    if (blocked && alt > curLimit + SLIDE_GAIN && this.slideTimer <= 0) {
      this.slide = !this.slide; this.slideTimer = SLIDE_HOLD; this.slideFree = 0;
    } else if (this.slide && !blocked && alt >= d - 0.05) {
      this.slideFree += dt;
      if (this.slideFree > SLIDE_RELEASE && this.slideTimer <= 0) { this.slide = false; this.slideFree = 0; }
    } else this.slideFree = 0;
  }

  /** Distance along `rayDir` to the first STATIC body within maxDist, or null. Vehicles and peds are ignored. */
  private firstStaticHit(world: CameraWorld, from: Vec2, maxDist: number): number | null {
    if (world.raycastStatic) {
      const h = world.raycastStatic(from, this.rayDir, maxDist);
      return h ? h.dist : null;
    }
    // generic worlds: step past dynamic hits and keep looking
    const f = this.rayFrom;
    f.x = from.x; f.z = from.z;
    let travelled = 0;
    for (let i = 0; i < FALLBACK_RAY_STEPS; i++) {
      const remaining = maxDist - travelled;
      if (remaining <= 0) return null;
      const h = world.raycast(f, this.rayDir, remaining);
      if (!h) return null;
      if (h.body.kind === 'static') return travelled + h.dist;
      // a ray that starts inside a body reports nothing, so hop over the body's whole extent
      const sh = h.body.shape;
      const extent = sh.kind === 'circle' ? sh.r * 2 : sh.kind === 'obb' ? Math.hypot(sh.halfW, sh.halfL) * 2 : 1;
      const adv = h.dist + extent;
      f.x += this.rayDir.x * adv; f.z += this.rayDir.z * adv;
      travelled += adv;
    }
    return null;
  }
}
