/**
 * FRIENDS1: two more regulars, both cameos (docs/swarm/tasks/FRIENDS1.md): Los Fiesta, a DJ and rave kid, and Berserker Berkshire, who
 * photographs things and on some days pulls a cart of screens. Handled as McBibbims is (mcbibbims.ts): `Pedestrian.dodge` is set, so nobody
 * can hurt, frighten or run them over; they are put down and taken away only where the player is not looking. Captions only.
 * Loaded only with `FRIENDS_ON` (loader.ts): with the switch off nothing of this file is in the page.
 */
import * as THREE from 'three';
import type { Vec2 } from '@/core/Math2';
import { hyp } from '@/core/Math2';
import type { Pedestrian } from '@/entities/Pedestrian';
import type { HumanModel } from '@/entities/models/humanModel';
import { NAMED } from '@/entities/models/rocketNamed';
import { rocketCount, rocketOptions, rocketTemplate } from '@/entities/models/rocketPeople';
import { BERSERKER_SPEC, friendVariant, LOS_SPEC } from '@/textures/painters/pedFriends';
import type { PedSpec } from '@/textures/painters/ped';
import { groundAt } from '@/world/Ground';
import type { Body2D } from '@/world/types';
import type { JobHost } from './jobs';
import type { CameoHost, Door } from './mcbibbims';
import { headingTo } from './places';
import { Cart, HANDLE_Y } from './friendsCart';
import { ShootJob, type ShootHost } from './friendsShoot';
import type { Bag } from './mcbibbims';
import { FriendsInside } from './friendsInside';
import { ItaloCar } from './friendsCar';
import { roomGuests } from '@/world/interiors/guests';
import { lookDay, lookKey, losLook, losSpec, type LosLook } from './friendsLooks';
import { biteAt, dropProp, FOLDED, handsTo, karate, KARATE, kataAt, KATA_LENGTH, tacoProp, bagProp, TACO_HAND, type KarateMove } from './friendsMoves';
import { DropOff, SHOUT } from './friendsDropOff';
import { ARCADE_DOOR } from '@/world/interiors/arcade/install';
import { TRUCK } from './tacoSpot';
import { DROP_CUT_ID } from './dropCut';
import { installDropSceneB } from './dropSceneB';
import { installDropSceneA } from './dropSceneA';
import { installDropSceneC } from './dropSceneC';

// ---------------------------------------------------------------- who is where, when

/** A place a friend can be at. 'club' (at the decks) and 'shop' (at a crate) are rooms: friendsInside.ts draws him there. */
export type Where = 'walk' | 'coyotto' | 'door' | 'cart' | 'led' | 'club' | 'shop' | 'stoop' | 'arcade' | 'taco';
const clock24 = (hour: number): number => ((hour % 24) + 24) % 24;
/** his nights at the decks, by the day they start on: Monday (so a new game has one), Friday, Saturday */
export const clubNight = (day: number): boolean => [0, 4, 5].includes(((Math.floor(day) % 7) + 7) % 7);
/**
 * Los: the door at Afterloft 5 to 8, about the neighbourhood 8 to 20 (in the record shop 13 to 15), outside COYOTTO 20 to 2, nowhere
 * 2 to 5. On his club nights he is at the decks from 22 to 2 instead. `day` is the day of that hour (0 Monday).
 * FRIENDS4: he also loiters: by a stoop 10 to 11, outside the arcade 15 to 16, by the taco truck (it opens at 18) 18 to 19:30.
 */
export function losWhere(hour: number, day = 0): Where | null {
  const h = clock24(hour);
  if (h >= 22 || h < 2) return clubNight(h < 2 ? day - 1 : day) ? 'club' : 'coyotto';
  if (h >= 20) return 'coyotto';
  if (h >= 10 && h < 11) return 'stoop';
  if (h >= 15 && h < 16) return 'arcade';
  if (h >= 18 && h < 19.5) return 'taco';
  return h < 5 ? null : h < 8 ? 'door' : h >= 13 && h < 15 ? 'shop' : 'walk';
}
/** the days the cart comes out, by the game's count of days (0 Monday, the first day): Monday, Wednesday, Saturday */
export const cartDay = (day: number): boolean => [0, 2, 5].includes(((Math.floor(day) % 7) + 7) % 7);
/** Berserker: the cart 10 to 17 on its days, else about from 9 to 20, outside COYOTTO 20 to 1, nowhere otherwise. */
export function berserkerWhere(hour: number, day: number): Where | null {
  const h = clock24(hour);
  if (h >= 20 || h < 1) return 'coyotto';
  if (h < 9) return null;
  return h >= 10 && h < 17 && cartDay(day) ? 'cart' : 'walk';
}

// ---------------------------------------------------------------- what they say

export const FRIEND_LINES = {
  los: [
    'Found a record with no label. Best thing I own.',
    'Played four hours last night. The last ten people got the good stuff.',
    'I sleep on Tuesdays. All of it, in one go.',
    'Bring me the B-side. Nobody checks the B-side.',
    'I am making an arcade game. So far the menu is excellent.',
    'The hard part of a game is the sound a coin makes. I did forty.',
    'My set starts when it starts. That is the schedule.',
    'Drink water. That is the whole flyer.',
    // FRIENDS4: thirty more, in his own dry way: music, the block, his car, his dog Lalila
    'The first record of the night is for me. The rest are negotiations.',
    'I own two copies of one record. One is for looking at.',
    'A good transition is a door nobody saw you open.',
    'Somebody asked what genre it was. I said Thursday.',
    'The needle is new. The dust is original.',
    'I do not take requests. I take hints.',
    'Seven minutes is a short track. People have lost patience.',
    'My record bag weighs what a small dog weighs. I checked, with the dog.',
    'Vinyl sounds warmer. It is also heavier, which nobody puts on the sleeve.',
    'I played an empty room once. Best crowd I ever had.',
    'If the booth has a fan, the night is already good.',
    'I label nothing. It keeps me honest and slow.',
    'This block has three delis and one opinion about each.',
    'The stoop is the office. Hours are when I sit down.',
    'Throop is one way. So are most of my plans.',
    'The taco truck opens at six. I open at six and a minute.',
    'Somebody painted the shutter again. Better than the last one.',
    'The arcade smells like carpet and hope.',
    'I have lived here long enough to give wrong directions with confidence.',
    'The bike lane is a new colour. The bikes have not noticed.',
    'My car is older than the mixes in it. Both still start.',
    'The plates say ITALO. The engine says maybe.',
    'I park it where I can see it. Then I look at it.',
    'It has a tape deck. I have one tape. It is enough.',
    'A small car fits anywhere. I still circle the block twice.',
    'Lalila decides the walk. I hold the other end.',
    'Lalila met every dog on this street. She kept notes.',
    'The grey on her nose is older than the grey on my head. Not by much.',
    'She sits when she likes the record. She has sat twice.',
    'I asked Lalila about the new mix. She looked at the door.',
  ],
  berserker: [
    'This cable is the good one. Do not look at it too long.',
    'Two batteries charged, one lying about it.',
    'That screen shows this screen. The client loved it.',
    'If it flickers, it is art. If it stops, it is the battery.',
    'I photograph the monitor that shows the photograph. Somebody has to.',
    'My dub techno has one chord. It is a very good chord.',
    'Tape fixes it. Black tape fixes it quietly.',
    'The delay on this track is longer than my lunch.',
  ],
  dodge: {
    los: ['Easy. These are my only good ears.', 'Not the hands. I need them at ten.'],
    berserker: ['Careful. Everything here is borrowed.', 'Mind the screens. I counted them.'],
  },
} as const;

// ---------------------------------------------------------------- places

export const PATH_SPEED = 1.35, CART_SPEED = 1.0;
/** the walking round: east Throop's pavement past the record shop, across Kosciuszko, up to DeKalb, a little east along it and back */
export const WALK_ROUND: ReadonlyArray<readonly [number, number]> = [[9.3, 66], [9.3, 9], [9.3, -9], [9.3, -68], [11, -73.4], [34, -73.4], [11, -73.4], [9.3, -68], [9.3, -9], [9.3, 9]];
/** the cart's round: the straight block of Throop between Kosciuszko and the next cross street, two lanes and a wide turn at each end */
export const CART_ROUND = { x0: 8.5, x1: 9.9, z0: 16, z1: 62 } as const;
/** where the round crosses Kosciuszko: they wait at the kerb while a car is coming */
const CROSSING = { x: 9.3, z0: -8, z1: 8 } as const;
/** FRIENDS3: the job takes him over the next cross street south too */
const CROSSINGS = [CROSSING, { x: 9.3, z0: 75.5, z1: 89.5 }] as const;
/** outside COYOTTO's front (crowd/crowdData.ts `COYOTTO`), a step out from the groups of its crowd and clear of its doorman, turned to each other */
export const COYOTTO_POSTS = { los: { x: 8.4, z: 143.3 }, berserker: { x: 8.3, z: 142.2 } } as const;
/** by the Afterloft door, metres along the street from the record shop's door and out from it (McBibbims stands at 5.95) */
const SUNRISE = { along: 8.3, out: 1.6 } as const;
/** a place that is a room: nothing of his is put on the street for it */
const indoors = (w: Where | null): boolean => w === 'club' || w === 'shop';
/** FRIENDS4: where he loiters, and what he looks at from there: by a stoop on east Throop, outside the arcade, a step from the taco truck's window */
export const LOITER: Record<'stoop' | 'arcade' | 'taco', { at: Vec2; face: Vec2 }> = {
  stoop: { at: { x: 10.7, z: 34 }, face: { x: 5, z: 34 } },
  arcade: { at: { x: ARCADE_DOOR.x + ARCADE_DOOR.outX * 1.7, z: ARCADE_DOOR.z + 2.2 }, face: { x: ARCADE_DOOR.x + 8, z: ARCADE_DOOR.z + 2.2 } },
  taco: { at: { x: 7.75, z: TRUCK.z + 2.7 }, face: { x: TRUCK.x + 1.2, z: TRUCK.z + 1.2 } },
};
const loiters = (w: Where | null): w is 'stoop' | 'arcade' | 'taco' => w === 'stoop' || w === 'arcade' || w === 'taco';
const SPAWN = 90, DROP = 120, TALK = 2.6, STEP = 0.5;
/** the cart's two bodies stay at least this far from him: past touching (0.6) and past people's personal space (0.75) */
const KEEP = 0.8;

/** points every half metre along a closed round, each moved sideways off anything solid (a pole, a tree, a stoop) */
export function clearRound(corners: ReadonlyArray<readonly [number, number]>, solid: CameoHost['solidAt'], r = 0.35, closed = true): Vec2[] {
  const out: Vec2[] = [];
  for (let c = 0; c < corners.length - (closed ? 0 : 1); c++) {
    const [ax, az] = corners[c], [bx, bz] = corners[(c + 1) % corners.length];
    const len = hyp(bx - ax, bz - az), n = Math.max(1, Math.round(len / STEP)), nx = -(bz - az) / len, nz = (bx - ax) / len;
    for (let i = 0; i < n; i++) {
      const x = ax + (bx - ax) * (i / n), z = az + (bz - az) * (i / n);
      let p = { x, z };
      for (const o of [0, 0.3, -0.3, 0.6, -0.6, 0.9, -0.9, 1.2, -1.2]) {
        const q = { x: x + nx * o, z: z + nz * o };
        if (!solid(q, r)) { p = q; break; }
      }
      out.push(p);
    }
  }
  // an open way ends on its last corner
  if (!closed) { const [x, z] = corners[corners.length - 1]; out.push({ x, z }); }
  return out;
}

/** the racetrack as corners: up one lane, a half circle, down the other, a half circle */
export function cartCorners(): Array<readonly [number, number]> {
  const { x0, x1, z0, z1 } = CART_ROUND, mid = (x0 + x1) / 2, r = (x1 - x0) / 2, out: Array<readonly [number, number]> = [];
  out.push([x1, z0]);
  for (let k = 0; k <= 6; k++) { const a = (k / 6) * Math.PI; out.push([mid + Math.cos(a) * r, z1 + Math.sin(a) * r]); }
  out.push([x0, z0]);
  for (let k = 1; k < 6; k++) { const a = Math.PI + (k / 6) * Math.PI; out.push([mid + Math.cos(a) * r, z0 + Math.sin(a) * r]); }
  return out;
}

// ---------------------------------------------------------------- the arm that pulls

const S = new THREE.Vector3(), E = new THREE.Vector3(), H = new THREE.Vector3(), A = new THREE.Vector3(), B = new THREE.Vector3(), P = new THREE.Vector3(), EL = new THREE.Vector3();
const goal = new THREE.Vector3(), bend = new THREE.Vector3(), PQ = new THREE.Quaternion(), IQ = new THREE.Quaternion(), DQ = new THREE.Quaternion();
const BARE_HAND = new THREE.Vector3(0, -0.28, 0);
/** turns `o` so that the direction `from` becomes `to` (both in the world; both are used up) */
function aim(o: THREE.Object3D, from: THREE.Vector3, to: THREE.Vector3): void {
  DQ.setFromUnitVectors(from.normalize(), to.normalize());
  o.parent!.getWorldQuaternion(PQ);
  o.quaternion.premultiply(IQ.copy(PQ).invert().multiply(DQ).multiply(PQ));
  o.updateMatrixWorld(true);
}
/** puts a hand (1 the right) on a point of the world, the elbow pointing `way` */
export function holdHand(m: HumanModel, side: 0 | 1, at: THREE.Vector3, way: THREE.Vector3): void {
  const hands = m.group.userData.hands as { holdL?: THREE.Vector3; holdR?: THREE.Vector3 } | undefined;
  // a figure with no skinned hands: the end of its forearm
  const hand = (side ? hands?.holdR : hands?.holdL) ?? BARE_HAND, arm = m.arms[side], el = m.elbows[side];
  arm.updateWorldMatrix(true, true);
  arm.getWorldPosition(S); el.getWorldPosition(E); el.localToWorld(H.copy(hand));
  const u = S.distanceTo(E), f = E.distanceTo(H), d = Math.min(S.distanceTo(at), (u + f) * 0.99);
  A.copy(at).sub(S).normalize();
  const along = (u * u - f * f + d * d) / (2 * d), off = Math.sqrt(Math.max(0, u * u - along * along));
  P.copy(way).addScaledVector(A, -way.dot(A)).normalize();
  B.copy(A).multiplyScalar(along).addScaledVector(P, off);
  EL.copy(B).add(S);
  aim(arm, E.sub(S), B);
  el.getWorldPosition(E); el.localToWorld(H.copy(hand));
  aim(el, H.sub(E), A.copy(at).sub(EL));
}

// ---------------------------------------------------------------- the two

export interface FriendsOptions { host: CameoHost; record: Door; scene?: THREE.Object3D; /** the phone tier: no cart */ lite?: boolean; /** the other cameo's door is there to stand by (MCBIBBIMS_ON); without it, sunrise is spent elsewhere */ sunrise?: boolean }
type Name = 'los' | 'berserker';

export class Friend {
  ped: Pedestrian | null = null;
  /** what the man on the street is doing now; `want` is what the hour asks */
  doing: Where | null = null;
  want: Where | null = null;
  /** the round he is on (walking and the cart), and the next point of it */
  path: Vec2[] = [];
  next = 0;
  asideUntil = 0;
  readonly aside: Vec2 = { x: 0, z: 0 };
  lineAt = 0;
  seq = 0;
  dodgeSeq = 0;
  stuck = 0;
  /** led by another system (a job): stopped by it, and at the end of the way it was given */
  halted = false;
  arrived = false;
  /** wanted with the cart whatever the hour or day */
  booked = false;
  /** how fast he goes while led */
  pace = CART_SPEED;
  readonly from: Vec2 = { x: 0, z: 0 };
  /** FRIENDS4: seconds into the shadow-boxing idle (below 0: not in it), a move held on request, and what is in his hand */
  kataT = -1;
  held: KarateMove | null = null;
  prop: THREE.Object3D | null = null;
  constructor(readonly key: Name, readonly who: string, public spec: PedSpec, readonly lead: number) {}
}

export class Friends {
  readonly los = new Friend('los', 'Los', LOS_SPEC, 0);
  readonly berserker = new Friend('berserker', 'Berserker', BERSERKER_SPEC, 0.5);
  cart: Cart | null = null;
  missions: JobHost | null = null;
  readonly tally = { talked: 0, dodged: 0, shouts: 0, katas: 0, bought: 0 };
  /** FRIENDS4: the look of his day; the bit with the cart; the day he last bought a record, and the day he sells one back */
  look: LosLook = losLook(0);
  readonly dropOff: DropOff;
  boughtDay = -1;
  private shoutAt = 30;
  private shoutLeft = 0;
  private nextKata = 35;
  private seed = 0x2f6e2b1;
  /** our own even dice (never Math.random: a test replays it) */
  readonly rnd = (): number => { this.seed = (Math.imul(this.seed, 1664525) + 1013904223) >>> 0; return this.seed / 4294967296; };
  private bodies: Body2D[] = [];
  private clock = 0;
  private acc = 0;
  private hour = 12;
  private day = 0;
  private lastHour = -1;
  private player: Vec2 = { x: 0, z: 0 };
  /** CUTPREP: on foot, out of doors, not wanted, and time running: a cutscene may take the screen */
  calm = false;
  camera: THREE.PerspectiveCamera | null = null;
  /** the game's renderer, seen as the street is drawn: for the job's one picture */
  renderer: THREE.WebGLRenderer | null = null;
  /** FRIENDS3: "Golden Hour" (friendsShoot.ts), once the host hands over missions that can run it */
  shoot: ShootJob | null = null;
  private readonly frustum = new THREE.Frustum();
  private readonly sphere = new THREE.Sphere(new THREE.Vector3(), 1.4);
  private readonly proj = new THREE.Matrix4();
  private unhook: (() => void) | null = null;
  private unstage: (() => void) | null = null;
  private readonly tmp: Vec2 = { x: 0, z: 0 };
  private readonly inside: FriendsInside;
  /** ITALOCAR: Los's car (friendsCar.ts) */
  readonly italo: ItaloCar;

  constructor(private readonly o: FriendsOptions) {
    this.inside = new FriendsInside(this, (b, on) => o.host.solid?.(b, on));
    this.italo = new ItaloCar({ host: o.host, seen: (at) => this.seen(at), say: (who, line) => { const can = !!this.missions && !this.missions.isActive; if (can) this.say(who, line); return can; } });
    roomGuests.current = this.inside;
    this.dropOff = new DropOff(this, this.rnd);
    // CUTDROP: the cutscene "Drop Off" joins the game's scenes while the two are in the build (never on the phone tier: no cart there)
    // CUTPREP: only the picked version (dropCut.ts)
    if (!o.lite) this.unstage = (DROP_CUT_ID === 'dropoff-a' ? installDropSceneA : DROP_CUT_ID === 'dropoff-b' ? installDropSceneB : installDropSceneC)(this);
    // the camera that draws the street: nobody is put down or taken away in front of it
    const scene = o.scene as THREE.Scene | undefined;
    if (scene?.isScene) {
      const before = scene.onBeforeRender;
      const mine: THREE.Scene['onBeforeRender'] = (...a) => { before.apply(scene, a); const c = a[2] as THREE.PerspectiveCamera; if (c.isPerspectiveCamera && !(a[3] as unknown as { texture?: { isPhoto?: boolean } } | null)?.texture?.isPhoto) { this.camera = c; this.renderer = a[0]; } };
      scene.onBeforeRender = mine;
      this.unhook = () => { if (scene.onBeforeRender === mine) scene.onBeforeRender = before; };
    }
  }

  connect(missions: JobHost, bag?: Bag): void {
    this.missions = missions;
    this.shoot?.dispose();
    this.shoot = typeof (missions as Partial<ShootHost>).start === 'function' && !this.o.lite ? new ShootJob(this, missions as ShootHost, bag ?? null) : null;
  }
  get host(): CameoHost { return this.o.host; }
  get scene(): THREE.Object3D | undefined { return this.o.scene; }

  get all(): readonly Friend[] { return [this.los, this.berserker]; }
  /** where the player is (a room's own world coordinates when in one) */
  get playerPos(): Vec2 { return this.player; }

  // ---- for a job that takes Berserker and the cart somewhere (FRIENDS3). Not on the phone tier: there is no cart there.

  /** wants him out with the cart, whatever the hour: he still only turns up where nobody is looking */
  book(): void { this.berserker.booked = true; }
  /** takes him along `way` (points on the pavement, in order; each leg is walked straight, moved off anything solid). False until he is there with the cart. */
  goTo(way: Vec2 | readonly Vec2[]): boolean {
    const f = this.berserker, p = f.ped;
    if (!p || !this.cart) return false;
    const list = Array.isArray(way) ? way as readonly Vec2[] : [way as Vec2];
    const corners = [p.body.pos, ...list].map((q) => [q.x, q.z] as const);
    f.path = clearRound(corners, this.o.host.solidAt, 0.42, false);
    f.next = 0; f.doing = 'led'; f.booked = true; f.halted = false; f.arrived = false;
    return true;
  }
  /** stand where you are (true), or carry on (false) */
  halt(on: boolean): void { this.berserker.halted = on; }
  get arrived(): boolean { return this.berserker.arrived; }
  /** back to his own day: he goes, or changes, when nobody is looking */
  release(): void {
    const f = this.berserker;
    f.booked = false; f.halted = false; f.arrived = false; f.pace = CART_SPEED;
    if (f.doing === 'led' && f.ped) this.join(f, 'cart');      // round the block with it until the hour says otherwise
  }

  // ---- CUTDROP: a cutscene takes the two over (friendsScene.ts). `update` is not called while a scene plays, so nothing here fights it.

  /** One of them put at a mark for a scene, whatever the hour (anybody of his already out is taken away: the scene opens on a cut). Null while his body loads. */
  stageTake(key: Name, at: Vec2, heading: number, cart: boolean): Pedestrian | null {
    const f = this[key];
    if (f.ped) this.remove(f);
    if (key === 'los' && !this.inside.model) f.spec = losSpec(this.look);
    if (!this.bodyReady(f)) return null;
    friendVariant(f.spec);
    const p = this.o.host.add(at, f.spec.id);
    p.holdAt(at.x, at.z, heading);
    p.script = { x: at.x, z: at.z, speed: PATH_SPEED, face: heading };
    p.dodge = () => { /* a scene: nothing reaches him */ };
    f.ped = p; f.doing = 'led'; f.halted = true; f.arrived = false; f.path = [{ x: at.x, z: at.z }]; f.next = 0; f.asideUntil = 0; f.kataT = -1; f.held = null;
    if (cart && !this.o.lite) this.takeCart(p, heading);
    return p;
  }
  /** the cart follows his hand (a scene's own step) */
  stageTow(): void { this.towCart(); }
  /** the scene is over: both are taken away, and turn up again in their own day where nobody is looking */
  stageEnd(): void { for (const f of this.all) { f.booked = false; f.halted = false; f.pace = CART_SPEED; this.remove(f); } }
  /** are both bodies there to be put down (asks for them if not) */
  stageReady(): boolean {
    // not before the street life that owns them has run once: a scene started while the game was still being put together killed the page (31 Dec)
    if (this.clock <= 0 || !this.missions) return false;
    const a = this.bodyReady(this.los), b = this.bodyReady(this.berserker); return a && b;
  }

  /** Once a frame after the missions (NpcLife.host). */
  update(dt: number, s: { pos: Vec2; hour: number; day?: number; inVehicle?: boolean; stars?: number; blocked?: boolean }): void {
    this.clock += dt; this.player = s.pos; this.hour = clock24(s.hour);
    this.calm = dt > 0 && !s.inVehicle && !s.blocked && !s.stars;
    if (s.day !== undefined) this.day = s.day; else if (this.lastHour >= 0 && this.hour < this.lastHour - 12) this.day++;
    this.lastHour = this.hour;
    const los = losWhere(this.hour, this.day);
    this.los.want = los === 'door' && this.o.sunrise === false ? null : los;
    // FRIENDS4: the look of the day; a man already out keeps yesterday's until nobody is looking (keep())
    this.look = losLook(lookDay(this.hour, this.day));
    if (!this.los.ped && !this.inside.model) this.los.spec = losSpec(this.look);
    let b = berserkerWhere(this.hour, this.day);
    if (b === 'cart' && this.o.lite) b = 'walk';
    this.berserker.want = this.berserker.booked && !this.o.lite ? 'cart' : b;
    this.italo.update(dt, los, this.day);
    this.lookOut();
    this.shoot?.update(dt, s, this.day);
    for (const f of this.all) if (f.ped) this.move(f, dt);
    if (!this.o.lite) this.dropOff.update(dt, this.day);
    this.shout();
    this.kata(dt);
    this.towCart();
    this.acc += dt;
    if (this.acc < 0.25) return;
    const step = this.acc; this.acc = 0;
    for (const f of this.all) this.keep(f, step);
  }

  /** Is that spot somewhere the player could see: inside the camera's view and near enough to make out. Walls are not asked about. */
  seen(at: Vec2): boolean {
    if (this.o.host.seen) return this.o.host.seen(at);
    const cam = this.camera;
    if (!cam || hyp(at.x - this.player.x, at.z - this.player.z) > 80) return false;
    this.frustum.setFromProjectionMatrix(this.proj.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    this.sphere.center.set(at.x, groundAt(at.x, at.z) + 1, at.z);
    return this.frustum.intersectsSphere(this.sphere);
  }

  private dist(p: Vec2): number { return hyp(p.x - this.player.x, p.z - this.player.z); }

  /** where a standing post is, and what he faces there */
  private post(f: Friend, where: Where): { at: Vec2; face: Vec2 } {
    if (where === 'coyotto') return { at: COYOTTO_POSTS[f.key], face: COYOTTO_POSTS[f.key === 'los' ? 'berserker' : 'los'] };
    if (loiters(where)) return LOITER[where];
    const d = this.o.record, at = { x: d.x - d.outZ * SUNRISE.along + d.outX * SUNRISE.out, z: d.z + d.outX * SUNRISE.along + d.outZ * SUNRISE.out };
    return { at, face: { x: at.x + d.outX, z: at.z + d.outZ } };
  }

  private round(where: Where): Vec2[] {
    const solid = this.o.host.solidAt;
    return where === 'cart' ? clearRound(cartCorners(), solid, 0.42) : clearRound(WALK_ROUND, solid);
  }

  /** where the round would have him by now, so he turns up somewhere new each time */
  private along(f: Friend, path: readonly Vec2[], where: Where): number {
    const speed = where === 'cart' ? CART_SPEED : PATH_SPEED;
    return Math.floor((this.clock * speed) / STEP + f.lead * path.length) % path.length;
  }

  private keep(f: Friend, dt: number): void {
    if (f.ped && !this.o.host.peds().includes(f.ped)) this.gone(f);
    const p = f.ped;
    if (!p) {
      if (indoors(f.want)) this.inside.preload(this.player);
      else if (f.want) this.arrive(f, f.want, dt);
      return;
    }
    const d = this.dist(p.body.pos);
    if (f.doing === 'led') return;      // the job has him: it lets him go
    if (d > DROP) { this.remove(f); return; }
    // FRIENDS4: dressed for another day: he changes where nobody is looking
    if (f.key === 'los' && f.spec !== losSpec(this.look) && !this.seen(p.body.pos)) { this.remove(f); return; }
    if (f.want === f.doing) return;
    // never a pop: he goes, or takes up something else, only where nobody is looking
    if (!this.seen(p.body.pos) && !(f.doing === 'cart' && this.cart && this.seen(this.cart.axle))) { this.remove(f); return; }
    if (f.doing === 'cart') return;      // the cart goes on until it is out of sight
    if (f.want === 'walk') { this.join(f, 'walk'); return; }      // from a door: he just sets off
    if (indoors(f.want)) return;      // due in a room: he carries on until nobody is looking
    if (f.doing !== 'walk' && f.want) { f.doing = 'walk'; this.join(f, 'walk'); }      // standing and wanted elsewhere: a stroll until unseen
  }

  /** takes up a round from the nearest point of it */
  private join(f: Friend, where: Where): void {
    const p = f.ped!;
    f.path = this.round(where);
    let best = 0;
    for (let i = 1; i < f.path.length; i++) if (hyp(f.path[i].x - p.body.pos.x, f.path[i].z - p.body.pos.z) < hyp(f.path[best].x - p.body.pos.x, f.path[best].z - p.body.pos.z)) best = i;
    f.next = best; f.doing = where;
  }

  /** The realistic body is fetched by name before he is put down, and waited for as long as it takes; on phones and "Classic" there is nothing to wait for. */
  bodyReady(f: Friend): boolean {
    const want = rocketOptions.want, name = NAMED[f.spec.seed!]?.body;
    if (!want || !name) return true;
    for (let i = 0; i < rocketCount(); i++) if (rocketTemplate(i)?.entry.name === name) return true;
    want(name);
    return false; // himself or not yet: never our old body in his place, however slow the line is (the lead, 27 Dec)
  }

  private arrive(f: Friend, where: Where, dt: number): void {
    let at: Vec2, face: number, path: Vec2[] = [], next = 0;
    if (where === 'walk' || where === 'cart') {
      // cheap first: is the round anywhere near (the colliders under it are only there when it is)
      const z = where === 'cart' ? (CART_ROUND.z0 + CART_ROUND.z1) / 2 : 0;
      if (this.dist({ x: 9, z }) > SPAWN + 60) return;
      path = this.round(where); next = this.along(f, path, where);
      at = path[next];
      const q = path[(next + 2) % path.length];
      face = headingTo(q.x - at.x, q.z - at.z);
      next = (next + 1) % path.length;
    } else {
      const post = this.post(f, where);
      at = post.at; face = headingTo(post.face.x - at.x, post.face.z - at.z);
    }
    const d = this.dist(at);
    if (d > SPAWN || d < 6 || this.seen(at)) return;
    const back = { x: -Math.sin(face), z: Math.cos(face) };
    if (where === 'cart' && this.seen({ x: at.x + back.x * 1.4, z: at.z + back.z * 1.4 })) return;
    if (!this.bodyReady(f)) return;
    this.makeRoom();
    friendVariant(f.spec);
    const p = this.o.host.add(at, f.spec.id);
    p.holdAt(at.x, at.z, face);
    p.script = { x: at.x, z: at.z, speed: PATH_SPEED, face };
    p.dodge = (from) => this.dodge(f, from);
    f.ped = p; f.doing = where; f.path = path; f.next = next; f.asideUntil = 0; f.stuck = 0;
    f.from.x = at.x; f.from.z = at.z;
    if (where === 'cart') this.takeCart(p, face);
    if (f.key === 'los') { f.kataT = -1; p.afterPose = (m) => this.losPose(p, m); }
  }

  /** inside the tier's people limit: the farthest stranger out of view makes way */
  private makeRoom(): void {
    const limit = this.o.host.limit?.();
    if (!limit || this.o.host.peds().length < limit) return;
    let best: Pedestrian | null = null, far = 15;
    for (const p of this.o.host.peds()) {
      const d = this.dist(p.body.pos);
      if (p.regular || p.npcOnJob || !p.isFree || d <= far || this.seen(p.body.pos)) continue;
      far = d; best = p;
    }
    if (best) this.o.host.remove(best);
  }

  private gone(f: Friend): void { f.ped = null; f.doing = null; f.kataT = -1; dropProp(f.prop); f.prop = null; if (f.key === 'berserker') this.dropCart(); }
  private remove(f: Friend): void {
    const p = f.ped;
    this.gone(f);
    if (p) { p.dodge = null; p.script = null; p.afterPose = null; this.o.host.remove(p); }
  }

  private takeCart(p: Pedestrian, face: number): void {
    const back = { x: -Math.sin(face), z: Math.cos(face) };
    this.cart = new Cart(this.handleOf(p), back);
    this.o.scene?.add(this.cart.group);
    // in the way like a thing, not a wall of the map: too heavy to shove, and it only moves as he does
    this.bodies = [0, 1].map((i) => ({ id: `berserker-cart-${i}`, kind: 'ped' as const, shape: { kind: 'circle' as const, r: 0.3 }, pos: { x: 0, z: 0 }, vel: { x: 0, z: 0 }, heading: 0, mass: 1e9 }));
    this.towCart();
    for (const b of this.bodies) this.o.host.solid?.(b, true);
    p.afterPose = (m) => {
      const h = p.body.heading, c = Math.cos(h), s = Math.sin(h);
      goal.set(this.cart!.handle.x, groundAt(p.body.pos.x, p.body.pos.z) + HANDLE_Y, this.cart!.handle.z);
      bend.set(c * 0.6 - s * 0.8, 0, s * 0.6 + c * 0.8);      // the elbow out to the right and back
      holdHand(m, 1, goal, bend);
    };
  }

  /** the handle is by his right hip, a little behind */
  private handleOf(p: Pedestrian): Vec2 {
    const h = p.body.heading, c = Math.cos(h), s = Math.sin(h);
    this.tmp.x = p.body.pos.x + c * 0.2 - s * 0.32;
    this.tmp.z = p.body.pos.z + s * 0.2 + c * 0.32;
    return this.tmp;
  }

  private towCart(): void {
    const c = this.cart, p = this.berserker.ped;
    if (!c || !p) return;
    const h = this.handleOf(p);
    c.tow(h.x, h.z, groundAt(c.axle.x, c.axle.z));
    this.bodies.forEach((b, i) => {
      c.point(0.5 + i * 0.5, b.pos); b.vel.x = 0; b.vel.z = 0;
      // never on the man who pulls it, or the two would push each other down the street
      const dx = b.pos.x - p.body.pos.x, dz = b.pos.z - p.body.pos.z, d = hyp(dx, dz) || 1;
      if (d < KEEP) { b.pos.x = p.body.pos.x + (dx / d) * KEEP; b.pos.z = p.body.pos.z + (dz / d) * KEEP; }
    });
  }

  private dropCart(): void {
    for (const b of this.bodies) this.o.host.solid?.(b, false);
    this.bodies = [];
    this.cart?.dispose(); this.cart = null;
  }

  /** every frame: the next point of the round, or the post */
  private move(f: Friend, dt: number): void {
    const p = f.ped!, sc = p.script;
    if (!sc) return;
    const pos = p.body.pos, dp = this.dist(pos);
    if (this.clock < f.asideUntil) {
      sc.x = f.aside.x; sc.z = f.aside.z; sc.face = dp < 4.5 ? headingTo(this.player.x - pos.x, this.player.z - pos.z) : sc.face;
      return;
    }
    if (f.doing === 'led') {
      while (f.next < f.path.length - 1 && hyp(f.path[f.next].x - pos.x, f.path[f.next].z - pos.z) < 0.6) f.next++;
      const to = f.path[f.next];
      if (f.next === f.path.length - 1 && hyp(to.x - pos.x, to.z - pos.z) < 0.3) f.arrived = true;
      const stop = f.arrived || f.halted || this.inTheWay(f, to) || this.mustWait(pos, to);
      sc.x = stop ? pos.x : to.x; sc.z = stop ? pos.z : to.z; sc.speed = f.pace;
      // standing, he does not turn about: the cart hangs from his hand, and its screens would swing round with him
      sc.face = stop ? sc.face : headingTo(to.x - pos.x, to.z - pos.z);
      return;
    }
    if (f.doing === 'walk' || f.doing === 'cart') {
      for (let k = 0; k < 4 && hyp(f.path[f.next].x - pos.x, f.path[f.next].z - pos.z) < 0.6; k++) f.next = (f.next + 1) % f.path.length;
      const to = f.path[f.next];
      const wait = this.inTheWay(f, to) || this.mustWait(pos, to);
      sc.x = wait ? pos.x : to.x; sc.z = wait ? pos.z : to.z;
      sc.speed = f.doing === 'cart' ? CART_SPEED : PATH_SPEED;
      sc.face = wait && dp < 4.5 ? headingTo(this.player.x - pos.x, this.player.z - pos.z) : headingTo(to.x - pos.x, to.z - pos.z);
      // caught on something the round did not know of: on past it
      if (!wait) {
        f.stuck += dt;
        if (f.stuck > 2) { if (hyp(pos.x - f.from.x, pos.z - f.from.z) < 0.4) f.next = (f.next + 4) % f.path.length; f.stuck = 0; f.from.x = pos.x; f.from.z = pos.z; }
      }
      return;
    }
    const post = this.post(f, f.doing!);
    sc.x = post.at.x; sc.z = post.at.z; sc.speed = PATH_SPEED;
    sc.face = dp < 3.5 ? headingTo(this.player.x - pos.x, this.player.z - pos.z) : headingTo(post.face.x - post.at.x, post.face.z - post.at.z);
  }

  /** the player right in front of him: he waits for them to go by (nothing of his ever closes on anybody) */
  private inTheWay(f: Friend, to: Vec2): boolean {
    const p = f.ped!.body.pos, dx = this.player.x - p.x, dz = this.player.z - p.z, d = hyp(dx, dz);
    if (d < 1.3 && dx * (to.x - p.x) + dz * (to.z - p.z) > 0) return true;
    // and stops dead while somebody stands against the cart
    return (f.doing === 'cart' || f.doing === 'led') && !!this.cart && hyp(this.player.x - (this.cart.handle.x + this.cart.axle.x) / 2, this.player.z - (this.cart.handle.z + this.cart.axle.z) / 2) < 1.0;
  }

  /** at the kerb of a cross street, while a car is on its way */
  private mustWait(pos: Vec2, to: Vec2): boolean {
    for (const c0 of CROSSINGS) {
      const atKerb = (pos.z >= c0.z1 - 0.5 && pos.z < c0.z1 + 1.5 && to.z < pos.z) || (pos.z <= c0.z0 + 0.5 && pos.z > c0.z0 - 1.5 && to.z > pos.z);
      if (!atKerb || Math.abs(pos.x - c0.x) > 3) continue;
      for (const v of this.o.host.cars?.() ?? []) {
        const { pos: c, vel } = v.body, dx = c0.x - c.x, dz = (c0.z0 + c0.z1) / 2 - c.z;
        if (vel.x * vel.x + vel.z * vel.z > 2 && hyp(dx, dz) < 18 && dx * vel.x + dz * vel.z > 0) return true;
      }
    }
    return false;
  }

  /** A car that will pass within two metres in the next second: he is off its line before it gets there. */
  private lookOut(): void {
    for (const f of this.all) {
      const p = f.ped;
      if (!p) continue;
      for (const v of this.o.host.cars?.() ?? []) {
        const { pos, vel } = v.body, s2 = vel.x * vel.x + vel.z * vel.z;
        if (s2 < 6) continue;
        const rx = p.body.pos.x - pos.x, rz = p.body.pos.z - pos.z, t = (rx * vel.x + rz * vel.z) / s2;
        if (t <= 0 || t > 1.1 || hyp(rx - vel.x * t, rz - vel.z * t) > 1.5) continue;
        this.dodge(f, pos, vel);
      }
    }
  }

  /** Whatever was coming at him: a step to the side and a line. With the cart in hand he only stops, unless it is a car. */
  private dodge(f: Friend, from: Vec2, going?: Vec2): void {
    const p = f.ped;
    if (!p) return;
    const ax = p.body.pos.x - from.x, az = p.body.pos.z - from.z;
    if (this.clock >= f.asideUntil) {
      this.tally.dodged++;
      const l = hyp(going?.x ?? ax, going?.z ?? az) || 1, nx = -(going?.z ?? az) / l, nz = (going?.x ?? ax) / l, side = going && ax * nx + az * nz < 0 ? -1 : 1;
      f.aside.x = p.body.pos.x; f.aside.z = p.body.pos.z;
      if (going || (f.doing !== 'cart' && f.doing !== 'led')) {
        const far = going ? 2.2 : 0.9;
        // out of a car's way only ever away from it: a wall there means he stands (they cannot be run over anyway)
        for (const k of going ? [side] : [side, -side]) {
          const q = { x: p.body.pos.x + nx * k * far, z: p.body.pos.z + nz * k * far };
          if (!this.o.host.solidAt(q, 0.3)) { f.aside.x = q.x; f.aside.z = q.z; break; }
        }
      }
    }
    f.asideUntil = this.clock + 2.2;
    if (p.script) { p.script.x = f.aside.x; p.script.z = f.aside.z; p.script.speed = going ? 4.5 : 3.2; p.script.face = headingTo(-ax, -az); }
    p.react('nod', null);
    if (this.clock >= f.lineAt) { f.lineAt = this.clock + 6; this.say(f.who, FRIEND_LINES.dodge[f.key][f.dodgeSeq++ % 2]); }
  }

  private say(who: string, line: string): void {
    if (this.missions && !this.missions.isActive) this.missions.say(who, line);
  }
  /** a line of theirs on screen whatever runs (the carry job's own lines) */
  caption(who: string, line: string): void { this.missions?.say(who, line); }

  // ---------------------------------------------------------------- FRIENDS4

  /** Berserker, led somewhere and no longer wanted there: taken away if nobody can see him or the cart. True when he is gone. */
  sendOff(): boolean {
    const f = this.berserker, p = f.ped;
    if (!p) return true;
    if (this.seen(p.body.pos) || (this.cart && this.seen(this.cart.axle))) return false;
    f.booked = false; f.halted = false; this.remove(f);
    return true;
  }

  /** His shout, walking and pulling the cart alike: once, or two or three times in a row. Nothing explains it and nobody answers it. */
  private shout(): void {
    const f = this.berserker, p = f.ped;
    if (!p || this.clock < this.shoutAt || this.dropOff.busy || !(f.doing === 'walk' || f.doing === 'cart')) return;
    if (this.shoutLeft <= 0) this.shoutLeft = 1 + Math.floor(this.rnd() * 3);
    if (this.dist(p.body.pos) < 40 && this.missions && !this.missions.isActive && this.clock >= f.asideUntil) {
      this.missions.say(f.who, SHOUT.text); p.react('shout', null); this.tally.shouts++;
    }
    this.shoutLeft--;
    this.shoutAt = this.clock + (this.shoutLeft > 0 ? 1.3 : 45 + this.rnd() * 75);
  }

  /** has Los hold a karate move where he stands (null: as he was). For a fight to call; the idle uses the same poses. */
  karate(move: KarateMove | null): void { this.los.held = move; }
  /** starts the shadow-boxing idle now (true if he is standing somewhere to do it) */
  startKata(): boolean {
    const f = this.los;
    if (!f.ped || f.kataT >= 0 || !(f.doing === 'coyotto' || f.doing === 'door' || f.doing === 'stoop' || f.doing === 'arcade')) return false;
    f.kataT = 0; this.tally.katas++;
    return true;
  }
  /** the rare idle: only standing at a post, the player a good way off and nobody else within five metres */
  private kata(dt: number): void {
    const f = this.los, p = f.ped;
    if (!p) return;
    const d = this.dist(p.body.pos);
    if (f.kataT >= 0) { f.kataT += dt; if (f.kataT >= KATA_LENGTH || d < 6) f.kataT = -1; return; }
    if (this.clock < this.nextKata) return;
    this.nextKata = this.clock + 8;
    if (d < 9 || d > 45 || this.rnd() > 0.12) return;
    for (const q of this.o.host.peds()) if (q !== p && hyp(q.body.pos.x - p.body.pos.x, q.body.pos.z - p.body.pos.z) < 5) return;
    if (this.startKata()) this.nextKata = this.clock + 60;
  }

  /** after the frame's own pose: what his hands are doing where he stands */
  private losPose(p: Pedestrian, m: HumanModel): void {
    const f = this.los, at = p.body.pos, h = p.body.heading, y = groundAt(at.x, at.z);
    const still = hyp(p.body.vel.x, p.body.vel.z) < 0.2 && this.clock >= f.asideUntil;
    const eating = f.doing === 'taco' && still;
    if (!eating && f.prop) { dropProp(f.prop); f.prop = null; }
    if (!still) return;
    if (f.held) { karate(m, holdHand, at, y, h, KARATE[f.held], 1); return; }
    if (f.kataT >= 0) { const k = kataAt(f.kataT); karate(m, holdHand, at, y, h, k.move, k.weight); return; }
    if (eating) {
      if (!f.prop) { f.prop = tacoProp(); const hold = (m.group.userData.hands as { holdR?: THREE.Vector3 } | undefined)?.holdR; f.prop.position.copy(hold ?? BARE_HAND); m.elbows[1].add(f.prop); }
      const b = biteAt(this.clock), lo = TACO_HAND.low, hi = TACO_HAND.high;
      m.head.rotation.x += 0.16 * b;
      m.group.updateMatrixWorld(true);
      handsTo(m, holdHand, at, y, h, [[-0.27, 0.84, -0.02], [lo[0] + (hi[0] - lo[0]) * b, lo[1] + (hi[1] - lo[1]) * b, lo[2] + (hi[2] - lo[2]) * b]]);
      return;
    }
    // thumbs in his pockets while he waits for nobody; hands out when somebody comes up to talk
    if ((f.doing === 'coyotto' || f.doing === 'arcade' || f.doing === 'stoop') && this.dist(at) > 3.5) { m.group.updateMatrixWorld(true); handsTo(m, holdHand, at, y, h, FOLDED, 1, -0.25); }
  }

  /** FRIENDS4: he bought a record today (friendsInside.ts); three days on, one of his turns up in the shop's sold-back crate */
  bought(): void { this.boughtDay = this.day; this.tally.bought++; }
  /** one record a day */
  get hasBought(): boolean { return this.boughtDay === this.day; }
  /** which of his records is in the "Los sold these back" crate today (an index for the shop's own list), or null */
  soldBack(day = this.day): number | null { return this.boughtDay >= 0 && day >= this.boughtDay + 3 ? (this.boughtDay * 7 + 3) % 97 : null; }

  /** The action key near one of them: he has a word. */
  talk(pos: Vec2, heading: number): boolean {
    if (this.shoot?.talkStranger(pos)) return true;
    // both can be in reach (their posts are a metre apart): the nearer one answers
    let near: Friend | null = null, best = TALK;
    for (const f of this.all) {
      const p = f.ped;
      if (!p) continue;
      const dx = p.body.pos.x - pos.x, dz = p.body.pos.z - pos.z, d = hyp(dx, dz);
      const ang = Math.abs(((headingTo(dx, dz) - heading + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
      if (d > best || (d > 0.8 && ang > 1.25)) continue;
      near = f; best = d;
    }
    const f = near, p = f?.ped;
    if (f && p) {
      this.tally.talked++;
      p.react('nod', pos);
      // a word stops him for a moment
      if (this.clock >= f.asideUntil) { f.aside.x = p.body.pos.x; f.aside.z = p.body.pos.z; }
      f.asideUntil = this.clock + 3;
      if (f.key === 'berserker' && this.shoot?.talk()) return true;
      const lines = FRIEND_LINES[f.key];
      this.say(f.who, lines[f.seq++ % lines.length]);
      return true;
    }
    return false;
  }

  dispose(): void {
    this.shoot?.dispose(); this.shoot = null;
    this.dropOff.dispose();
    this.inside.leave();
    this.italo.dispose();
    if (roomGuests.current === this.inside) roomGuests.current = null;
    for (const f of this.all) this.remove(f);
    this.dropCart();
    this.unhook?.(); this.unhook = null;
    this.unstage?.(); this.unstage = null;
    this.camera = null;
  }
}
