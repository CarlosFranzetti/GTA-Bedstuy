/**
 * MCBIBBIMS: a regular of the street, a cameo (docs/swarm/tasks/MCBIBBIMS.md, MCBIBBIMS3.md). A promoter for an after hours, "Afterloft", 4 to 10 a.m.
 * About 9 p.m. to 4 a.m. he hands out flyers by the record shop and the club, in black; 4 to 10 a.m. he hosts, in light yellow, outside an existing blank door near the
 * record shop with a painted sign over it (a front only, nothing opens). One small paid errand through the ordinary street jobs. He cannot be hurt, robbed or pulled
 * into anything: `Pedestrian.dodge` is set on him, and all anything can do is make him step aside. Captions only, never a voice.
 * Loaded only with `MCBIBBIMS_ON` (index.ts): with the switch off nothing of this file is in the page.
 */
import * as THREE from 'three';
import type { Vec2 } from '@/core/Math2';
import { hyp } from '@/core/Math2';
import type { Pedestrian } from '@/entities/Pedestrian';
import type { Body2D, IVehicle, VehicleSpec } from '@/world/types';
import { NAMED } from '@/entities/models/rocketNamed';
import { rocketCount, rocketOptions, rocketTemplate } from '@/entities/models/rocketPeople';
import { MCBIBBIMS_NIGHT_SPEC, MCBIBBIMS_SEED, mcbibbimsVariant } from '@/textures/painters/pedCameo';
import { groundAt } from '@/world/Ground';
import type { MissionDef } from '@/game/missions/types';
import type { JobHost } from './jobs';
import { headingTo } from './places';
import type { NpcProps, Prop } from './props';
import { paintFlyer, paintSign, showFlyer, SIGN_H, SIGN_W } from './mcbibbimsFlyer';

export type Shift = 'promo' | 'host';
/** 21:00 to 04:00 flyers, 04:00 to 10:00 the door, nowhere to be seen the rest of the day. */
export function mcbibbimsShift(hour: number): Shift | null {
  const h = ((hour % 24) + 24) % 24;
  return h >= 21 || h < 4 ? 'promo' : h < 10 ? 'host' : null;
}
/** the errand is only offered while there is time to do it */
const offerHours = (h: number): boolean => h >= 21 || h < 2.5;

export const FLYER_ITEM = 'afterloft-flyer';
export const WHO = 'McBibbims';
/** everything he says, captions only */
export const MCBIBBIMS_LINES = {
  give: ['Afterloft. Four in the morning till ten. Take one, I printed too many.', 'Doors at four. Not four-ish. Four.', 'You look like somebody who is still going to be awake.', 'The guest list is a napkin. You are on the napkin.'],
  call: ['Flyer? It doubles as a coaster.', 'If you are going home at two, you are going home early.', 'Sunglasses are not required. At sunrise they are recommended.'],
  door: ['Morning. Or goodnight. We do not argue about it here.', 'Breakfast people to the left. Last night people, also to the left. It is one door.', 'Watch the step. The sun is on it.', 'Somebody asked me what time it is. I said no.', 'If you are here for bagels, wrong line. Stay anyway.', 'Sunglasses on, chin up, inside voice until ten.'],
  doorGive: ['Take one for next week. You will not remember today.'],
  dodge: ['Easy. This coat is the whole budget.', 'Not before coffee. Not after it either.'],
  errand: ['Three spots, paint side out. Before four, or it is just litter.'],
  done: ['All up, all straight. Straighter than the line at five.'],
} as const;

export interface CameoHost {
  add(at: Vec2, variant: string): Pedestrian;
  remove(p: Pedestrian): void;
  peds(): readonly Pedestrian[];
  solidAt(p: Vec2, r: number): boolean;
  /** could the player be looking at him there? Absent: worked out from the camera that draws the scene. */
  seen?(at: Vec2): boolean;
  /** what is on the road, so he can be out of its way before it arrives */
  cars?(): ReadonlyArray<{ body: { pos: Vec2; vel: Vec2 } }>;
  /** CROWD: the tier's people limit now, so placed people take the place of strangers instead of adding to them */
  limit?(): number;
  /** FRIENDS1: something in the way that is not a person (the cart): its body into the world, or out of it */
  solid?(body: Body2D, on: boolean): void;
  /** ITALOCAR: a car of somebody's own, put at a kerb or taken away (never one the crowd's traffic drives) */
  addCar?(id: string, spec: VehicleSpec, at: Vec2, heading: number): IVehicle;
  removeCar?(v: IVehicle): void;
}
export interface Door { x: number; z: number; outX: number; outZ: number }
/** a flyer goes up here: where the player stands, and the face of the wall behind it */
export interface PosterSpot { at: Vec2; wall: Vec2; out: Vec2 }
export interface Bag { itemCount(id: string): number; giveItem(id: string): void }
export interface McBibbimsOptions { host: CameoHost; record: Door; club: Door; props?: NpcProps | null; scene?: THREE.Object3D }
export interface Spots { record: Vec2; club: Vec2; door: Vec2; front: Vec2; recordOut: Vec2; clubOut: Vec2; side: 1 | -1 }

/**
 * THE DOOR: a blank dark red door that is no shop's, in the next building but one along from the record shop on the real map. Metres along
 * the street from the record shop door, measured on a rendered frame (26 Dec): if that block's fronts are ever rebuilt, look again.
 */
export const DOOR_ALONG = 7.05;
const SIGN_Y = 2.34;
/** a poster's size on the wall (the flyer's own five to seven), and the height of its middle */
export const POSTER_W = 0.5, POSTER_H = 0.7, POSTER_Y = 1.55;
const SPAWN = 90, DROP = 120, TALK = 2.6, CALL = 7, BODY_WAIT = 10;
const at = (d: Door, along: number, out: number): Vec2 => ({ x: d.x - d.outZ * along + d.outX * out, z: d.z + d.outX * along + d.outZ * out });

/** Which side of a door has wall behind it and open pavement in front, `off` metres along. */
function sideOf(d: Door, off: number, solid: CameoHost['solidAt']): 1 | -1 {
  for (const s of [1, -1] as const) if (solid(at(d, s * off, -0.5), 0.15) && !solid(at(d, s * off, 1.4), 0.35)) return s;
  return 1;
}

/** The first place along a door's frontage, `from` metres along and then further, with wall behind it and open pavement in front. */
function wallSpot(d: Door, from: number, solid: CameoHost['solidAt'], taken: readonly Vec2[]): PosterSpot | null {
  const out = { x: d.outX, z: d.outZ };
  for (let k = 0; k <= 12; k++) {
    const along = from + Math.sign(from) * k * 0.8, stand = at(d, along, 0.9);
    if (solid(stand, 0.35) || !solid(at(d, along, -0.35), 0.1) || !solid(at(d, along - 0.35, -0.35), 0.1) || !solid(at(d, along + 0.35, -0.35), 0.1)) continue;
    if (taken.some((q) => hyp(q.x - stand.x, q.z - stand.z) < 4)) continue;
    let depth = 0.6;      // walk back from the pavement to the face of the wall
    while (depth > -0.35 && !solid(at(d, along, depth), 0.02)) depth -= 0.02;
    return { at: stand, wall: at(d, along, Math.max(depth, 0) + 0.04), out };
  }
  return null;
}

export class McBibbimsRegular {
  ped: Pedestrian | null = null;
  missions: JobHost | null = null;
  bag: Bag | null = null;
  spots: Spots | null = null;
  sign: THREE.Mesh | null = null;
  /** the errand's three places, and the posters that are up (until ten in the morning) */
  posterSpots: PosterSpot[] = [];
  readonly posters: Array<THREE.Mesh | null> = [null, null, null];
  private posterLook: { geo: THREE.PlaneGeometry; mat: THREE.MeshStandardMaterial } | null = null;
  /** for tests and the report */
  readonly tally = { flyers: 0, dodged: 0, offered: 0, done: 0, failed: 0, withdrawn: 0 };
  job: { id: string; phase: 'offered' | 'active'; failAt: number } | null = null;
  private clock = 0;
  private acc = 0;
  private seq = 0;
  private nextOffer = 6;
  private nextCall = 0;
  private nextHand = 4;
  private nextWords = 0;
  private lineAt = 0;
  private asideUntil = 0;
  private readonly aside: Vec2 = { x: 0, z: 0 };
  private readonly goal: Vec2 = { x: 0, z: 0 };
  private player: Vec2 = { x: 0, z: 0 };
  private hour = 12;
  private night = 0;
  private shift: Shift | null = null;
  /** which outfit the man on the street has on */
  wearing: Shift | null = null;
  private camera: THREE.Camera | null = null;
  private readonly frustum = new THREE.Frustum();
  private readonly sphere = new THREE.Sphere(new THREE.Vector3(), 1.2);
  private readonly proj = new THREE.Matrix4();
  private flyerNight = -1;
  private doneNight = -1;
  private waited = 0;
  private prop: Prop | null = null;
  private unflyer: (() => void) | null = null;

  constructor(private readonly o: McBibbimsOptions) {}

  connect(missions: JobHost, bag?: Bag): void { this.missions = missions; this.bag = bag ?? null; }

  private place(): Spots {
    if (this.spots) return this.spots;
    const { record: r, club: c, host } = this.o, s = sideOf(r, 3.2, host.solidAt), s2 = sideOf(c, 3.6, host.solidAt);
    this.spots = {
      side: s, record: at(r, s * 3.2, 1.4), door: at(r, DOOR_ALONG - 1.1, 1.15), front: at(r, DOOR_ALONG, 0.09), recordOut: { x: r.outX, z: r.outZ },
      club: at(c, s2 * 3.6, 1.4), clubOut: { x: c.outX, z: c.outZ },
    };
    this.paintFront(this.spots.front, this.spots.recordOut);
    return this.spots;
  }

  /** The sign over the door (a front only: nothing opens): one quad, painted, alight from four to ten. */
  private paintFront(p: Vec2, out: Vec2): void {
    if (!this.o.scene) return;
    const tex = (lit: boolean): THREE.Texture | null => {
      if (typeof document === 'undefined') return null;
      const cv = document.createElement('canvas'); cv.width = SIGN_W; cv.height = SIGN_H;
      const c = cv.getContext('2d'); if (!c) return null;
      const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
      const paint = (): void => { paintSign(c, lit); t.needsUpdate = true; };
      paint(); void document.fonts?.ready.then(paint);
      return t;
    };
    const mat = new THREE.MeshStandardMaterial({ map: tex(false), emissiveMap: tex(true), emissive: '#ffffff', emissiveIntensity: 0, roughness: 0.85 });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.6), mat);
    mesh.name = 'afterloftSign';
    mesh.position.set(p.x, groundAt(p.x + out.x, p.z + out.z) + SIGN_Y + 0.3, p.z);
    mesh.rotation.y = Math.atan2(out.x, out.z);
    this.o.scene.add(mesh);
    this.sign = mesh;
  }

  /** where he belongs at this hour */
  private post(shift: Shift, hour: number): { at: Vec2; out: Vec2 } {
    const s = this.place();
    if (shift === 'host') return { at: s.door, out: s.recordOut };
    const h = ((hour % 24) + 24) % 24;
    return h < 2 ? { at: s.club, out: s.clubOut } : { at: s.record, out: s.recordOut };
  }

  /** Once a frame after the missions (NpcLife.host). */
  update(dt: number, s: { pos: Vec2; hour: number; blocked: boolean }): void {
    this.clock += dt; this.player = s.pos; this.hour = ((s.hour % 24) + 24) % 24;
    this.lookOut();
    this.acc += dt;
    if (this.acc < 0.25) return;
    const step = this.acc; this.acc = 0;
    const shift = mcbibbimsShift(this.hour);
    if (shift === 'promo' && this.shift !== 'promo') this.night++;
    this.shift = shift;
    if (this.ped && !this.o.host.peds().includes(this.ped)) this.gone();
    const near = hyp(this.o.record.x - s.pos.x, this.o.record.z - s.pos.z) < DROP + 60;
    if (near) this.place();
    if (this.sign) (this.sign.material as THREE.MeshStandardMaterial).emissiveIntensity = shift === 'host' ? 1.1 : 0;
    this.errand();
    if (!shift) this.takeDownPosters();      // ten in the morning
    if (!shift) { if (this.ped && hyp(this.ped.body.pos.x - s.pos.x, this.ped.body.pos.z - s.pos.z) > 25 && !this.seen(this.ped.body.pos) && this.job?.phase !== 'active') this.remove(); return; }
    if (!near && !this.ped) return;
    const post = this.post(shift, this.hour);
    const p = this.ped;
    // never a pop: he turns up (and so changes) only where nobody is looking, or too far off to tell
    if (!p) {
      const far = hyp(post.at.x - s.pos.x, post.at.z - s.pos.z);
      if (far < SPAWN && !(this.changed && this.seen(post.at)) && this.bodyReady(step)) { this.changed = false; this.spawn(post); }
      return;
    }
    if (this.wearing !== shift) {      // four o'clock (or nine at night) with the old clothes still on
      if (!this.seen(p.body.pos)) { this.remove(); this.changed = true; return; }
      this.walkOff(p); return;
    }
    const d = hyp(p.body.pos.x - s.pos.x, p.body.pos.z - s.pos.z), off = hyp(p.body.pos.x - post.at.x, p.body.pos.z - post.at.z);
    if (this.job?.phase !== 'active' && (d > DROP || (off > 15 && d > 30))) { this.remove(); return; }
    this.stand(off > 15 ? null : post);
    if (this.clock >= this.nextHand) this.handOut(p);
    if (d < CALL && this.clock >= this.nextCall && this.clock >= this.nextWords && this.job?.phase !== 'active') {
      this.nextCall = this.clock + 30; p.react('wave', s.pos);
      this.say(shift === 'host' ? MCBIBBIMS_LINES.door : MCBIBBIMS_LINES.call);
    }
  }

  /** The realistic body is fetched by name before he is put down; on phones and "Classic" there is nothing to wait for. */
  private bodyReady(dt: number): boolean {
    const want = rocketOptions.want, name = NAMED[MCBIBBIMS_SEED]?.body;
    if (!want || !name) return true;
    for (let i = 0; i < rocketCount(); i++) if (rocketTemplate(i)?.entry.name === name) return true;
    want(name);
    return (this.waited += dt) > BODY_WAIT;
  }

  /** He is between outfits: gone from where the player saw him, to come back unseen. */
  private changed = false;

  /** Away from the player along the street, until he is out of view and can be taken off it. */
  private walkOff(p: Pedestrian): void {
    const sc = p.script;
    if (!sc) return;
    const out = this.post(this.wearing ?? 'promo', this.hour).out, ax = -out.z, az = out.x;
    const k = (p.body.pos.x - this.player.x) * ax + (p.body.pos.z - this.player.z) * az >= 0 ? 6 : -6;
    const to = { x: p.body.pos.x + ax * k, z: p.body.pos.z + az * k };
    if (this.o.host.solidAt(to, 0.3)) return;      // a corner or a wall: he waits for the player to look away
    sc.x = to.x; sc.z = to.z; sc.speed = 1.4; sc.face = headingTo(ax * k, az * k);
  }

  /** Is he (or the spot) somewhere the player could see: inside the camera's view and near enough to make out. Walls are not asked about. */
  private seen(at: Vec2): boolean {
    if (this.o.host.seen) return this.o.host.seen(at);
    const cam = this.camera;
    if (!cam || hyp(at.x - this.player.x, at.z - this.player.z) > 80) return false;
    this.frustum.setFromProjectionMatrix(this.proj.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    this.sphere.center.set(at.x, groundAt(at.x, at.z) + 1, at.z);
    return this.frustum.intersectsSphere(this.sphere);
  }

  private spawn(post: { at: Vec2; out: Vec2 }): void {
    const shift = this.shift ?? 'promo', night = shift === 'promo';
    mcbibbimsVariant(night);
    const p = this.o.host.add(post.at, night ? MCBIBBIMS_NIGHT_SPEC.id : MCBIBBIMS_SEED);
    this.wearing = shift;
    // the camera that draws him is the one that has to look away before he changes
    p.object3D?.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) m.onBeforeRender = (_r, _s, camera) => { this.camera = camera; }; });
    const face = headingTo(post.out.x, post.out.z);
    p.holdAt(post.at.x, post.at.z, face);
    p.script = { x: post.at.x, z: post.at.z, speed: 1.4, face };
    p.dodge = (from) => this.dodge(from);
    this.goal.x = post.at.x; this.goal.z = post.at.z;
    this.ped = p; this.waited = 0;
    this.o.props?.usePicture(paintFlyer);
    this.prop = this.o.props?.add('flyers', p, 1) ?? null;
  }

  private gone(): void { if (this.prop) this.o.props?.remove(this.prop); this.prop = null; this.ped = null; }
  private remove(): void { const p = this.ped; this.gone(); if (p) { p.dodge = null; p.script = null; this.o.host.remove(p); } }

  /** Hold the spot (or the side step), turned to the player when they are close and to the street otherwise. */
  private stand(post: { at: Vec2; out: Vec2 } | null): void {
    const p = this.ped!, sc = p.script;
    if (!sc) return;
    if (post) { this.goal.x = post.at.x; this.goal.z = post.at.z; }
    const to = this.clock < this.asideUntil ? this.aside : this.goal;
    sc.x = to.x; sc.z = to.z; sc.speed = this.clock < this.asideUntil ? Math.max(sc.speed, 3.2) : 1.4;
    const dx = this.player.x - p.body.pos.x, dz = this.player.z - p.body.pos.z;
    sc.face = hyp(dx, dz) < 4.5 ? headingTo(dx, dz) : post ? headingTo(post.out.x, post.out.z) : sc.face;
  }

  /** A car that will pass within two metres of him in the next second: he is off its line before it gets there. */
  private lookOut(): void {
    const p = this.ped;
    if (!p) return;
    for (const v of this.o.host.cars?.() ?? []) {
      const { pos, vel } = v.body, s2 = vel.x * vel.x + vel.z * vel.z;
      if (s2 < 6) continue;
      const rx = p.body.pos.x - pos.x, rz = p.body.pos.z - pos.z, t = (rx * vel.x + rz * vel.z) / s2;
      if (t <= 0 || t > 1.1 || hyp(rx - vel.x * t, rz - vel.z * t) > 1.9) continue;
      this.dodge(pos, vel);
    }
  }

  /** Whatever was coming at him (a fist, a brick, a shot, a car, a blast): a step to the side, a shrug, a line. */
  private dodge(from: Vec2, going?: Vec2): void {
    const p = this.ped;
    if (!p) return;
    const out = this.spots && this.post(this.shift ?? 'promo', this.hour).out;
    const ax = p.body.pos.x - from.x, az = p.body.pos.z - from.z;
    if (this.clock >= this.asideUntil) {
      this.tally.dodged++;
      const alx = out ? -out.z : 1, alz = out ? out.x : 0, k = ax * alx + az * alz >= 0 ? 0.9 : -0.9;
      this.aside.x = this.goal.x + alx * k; this.aside.z = this.goal.z + alz * k;
      if (going) {      // a car: sideways off its line, away from where it will pass, and never into a wall
        const l = hyp(going.x, going.z) || 1, nx = -going.z / l, nz = going.x / l, near = ax * nx + az * nz >= 0 ? 1 : -1;
        for (const side of [near, -near]) {
          this.aside.x = p.body.pos.x + nx * side * 2.2; this.aside.z = p.body.pos.z + nz * side * 2.2;
          if (!this.o.host.solidAt(this.aside, 0.3)) break;
        }
      }
    }
    this.asideUntil = this.clock + 2.5;
    if (p.script) { p.script.x = this.aside.x; p.script.z = this.aside.z; p.script.speed = going ? 4.5 : 3.2; p.script.face = headingTo(-ax, -az); }
    p.react('nod', null);
    if (this.clock >= this.lineAt) { this.lineAt = this.clock + 6; this.say(MCBIBBIMS_LINES.dodge); }
  }

  /** A flyer held out to whoever is walking past. */
  private handOut(p: Pedestrian): void {
    this.nextHand = this.clock + 6;
    for (const q of this.o.host.peds()) {
      if (q === p || q.state !== 'walking' || q.isMinor || q.npcInside || hyp(q.body.pos.x - p.body.pos.x, q.body.pos.z - p.body.pos.z) > 4.5) continue;
      p.react('point', q.body.pos);
      if (!q.currentReaction) q.react('nod', p.body.pos, 0.5);
      return;
    }
  }

  /** His lines go out as captions in the mission bar, never over a running mission's own. */
  private say(pool: readonly string[]): string {
    const line = pool[(this.seq++) % pool.length];
    this.nextWords = this.clock + 4;
    if (this.missions && !this.missions.isActive) this.missions.say(WHO, line);
    return line;
  }

  private takeFlyer(): void {
    this.tally.flyers++; this.flyerNight = this.night;
    if (this.bag && this.bag.itemCount(FLYER_ITEM) === 0) this.bag.giveItem(FLYER_ITEM);
    this.unflyer = showFlyer();
  }

  /** The action key near him: the first time each night he hands the player a flyer, after that he just talks. */
  talk(pos: Vec2, heading: number): boolean {
    const p = this.ped;
    if (!p) return false;
    const dx = p.body.pos.x - pos.x, dz = p.body.pos.z - pos.z, d = hyp(dx, dz);
    const ang = Math.abs(((headingTo(dx, dz) - heading + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
    if (d > TALK || (d > 0.8 && ang > 1.25)) return false;
    p.react('point', pos);
    const host = this.shift === 'host';
    if (this.flyerNight !== this.night) { this.takeFlyer(); this.say(host ? MCBIBBIMS_LINES.doorGive : MCBIBBIMS_LINES.give); }
    else this.say(host ? MCBIBBIMS_LINES.door : MCBIBBIMS_LINES.give);
    return true;
  }

  // ------------------------------------------------------------------ the errand

  private errand(): void {
    const m = this.missions, j = this.job;
    if (!m) return;
    if (!j) {
      const p = this.ped;
      if (!p || this.shift !== 'promo' || !offerHours(this.hour) || this.doneNight === this.night || this.clock < this.nextOffer || m.isActive || m.isFailed) return;
      const d = hyp(p.body.pos.x - this.player.x, p.body.pos.z - this.player.z);
      if (d < 3.2 || d > 40) return; // never dropped on top of the player: the ring would not be live
      const def = this.errandDef();
      if (m.addStreetJob(def)) { this.job = { id: def.id, phase: 'offered', failAt: 0 }; this.tally.offered++; }
      return;
    }
    const st = m.statusOf(j.id);
    m.spotsOf?.(j.id)?.forEach((up, i) => { if (up) this.putUp(i); });
    if (st === 'complete') this.posterSpots.forEach((_, i) => this.putUp(i));      // the last one ends the job in the same frame
    const late = this.hour >= 4.05 && this.hour < 21;
    if (st === 'complete') { this.tally.done++; this.doneNight = this.night; this.say(MCBIBBIMS_LINES.done); this.end(30); return; }
    if (st === 'active') {
      if (late) { this.withdraw(); return; } // a retry after four
      if (j.phase !== 'active') { j.phase = 'active'; j.failAt = 0; this.takeFlyer(); }
      j.failAt = 0;
      return;
    }
    if (st === 'failed') { if (!j.failAt) { j.failAt = this.clock + 5; this.tally.failed++; } else if (this.clock > j.failAt) this.end(60); return; }
    if (st === null) { this.job = null; return; }
    // on offer
    const gone = !this.ped || hyp(this.ped.body.pos.x - this.player.x, this.ped.body.pos.z - this.player.z) > DROP;
    if (j.phase === 'active' || gone || this.shift !== 'promo' || this.hour >= 3.5 && this.hour < 21) this.withdraw(); // given up, a load, too late
  }

  private withdraw(): void { this.tally.withdrawn++; this.end(20); }
  private end(wait: number): void { if (this.job) this.missions?.removeStreetJob(this.job.id); this.job = null; this.nextOffer = this.clock + wait; }

  /** By the record shop, by the club, and further along the record shop's block: each on a wall (the plain place if none is found). */
  private findSpots(side: 1 | -1): PosterSpot[] {
    const { record: r, club: c, host } = this.o, list: PosterSpot[] = [];
    for (const [door, from] of [[r, -side * 3.4], [c, -side * 3.4], [r, -side * 9]] as const) {
      const taken = list.map((q) => q.at);
      list.push(wallSpot(door, from, host.solidAt, taken) ?? wallSpot(door, -from, host.solidAt, taken)
        ?? { at: at(door, from, 0.9), wall: at(door, from, 0.09), out: { x: door.outX, z: door.outZ } });
    }
    return list;
  }

  /** The flyer itself, pasted on the wall behind spot `i`. */
  private putUp(i: number): void {
    const q = this.posterSpots[i];
    if (!q || this.posters[i] || !this.o.scene) return;
    if (!this.posterLook) {
      let map: THREE.Texture | null = null;
      if (typeof document !== 'undefined') {
        const cv = document.createElement('canvas'); cv.width = 250; cv.height = 350;
        const c = cv.getContext('2d');
        if (c) { map = new THREE.CanvasTexture(cv); map.colorSpace = THREE.SRGBColorSpace; const t = map, paint = (): void => { paintFlyer(c, cv.width, cv.height); t.needsUpdate = true; }; paint(); void document.fonts?.ready.then(paint); }
      }
      // a little light of its own so the paper still reads under a night sky
      const mat = new THREE.MeshStandardMaterial({ map, emissiveMap: map, emissive: '#ffffff', emissiveIntensity: 0.12, roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
      this.posterLook = { geo: new THREE.PlaneGeometry(POSTER_W, POSTER_H), mat };
    }
    const mesh = new THREE.Mesh(this.posterLook.geo, this.posterLook.mat);
    mesh.name = 'afterloftPoster';
    mesh.position.set(q.wall.x, groundAt(q.at.x, q.at.z) + POSTER_Y, q.wall.z);
    mesh.rotation.set(0, Math.atan2(q.out.x, q.out.z), (i - 1) * 0.035);      // pasted by hand
    this.o.scene.add(mesh);
    this.posters[i] = mesh;
  }

  private takeDownPosters(): void {
    for (let i = 0; i < this.posters.length; i++) { this.posters[i]?.removeFromParent(); this.posters[i] = null; }
  }

  private errandDef(): MissionDef {
    const s = this.place(), here = this.ped!.body.pos, from: Vec2 = { x: here.x, z: here.z };
    this.posterSpots = this.findSpots(s.side);
    const points = this.posterSpots.map((q) => q.at);
    return {
      id: `street:mcbibbims:flyers:${this.seq++}`, tag: 'side', title: 'Doors at Four', giverPoi: 'street', giver: from, triggerRadius: 2.4,
      street: { prompt: 'Help with the flyers' }, blurb: 'A stack of flyers, a roll of tape and a deadline with a sunrise on it.', deadlineHour: 4,
      objectives: [
        { kind: 'pickUp', at: from, radius: 5, presence: 'onFoot', items: ['a stack of flyers'], text: 'Take the stack', doneMessage: 'One stack of flyers. One is already stuck to you.' },
        { kind: 'spots', points, radius: 2, presence: 'onFoot', prompt: 'Put up a flyer', item: 'flyer up', text: 'Put up three flyers before 4 a.m.', say: [{ who: WHO, text: MCBIBBIMS_LINES.errand[0] }] },
      ],
      failJoke: { clockUp: 'Four o\'clock. The doors are open and the flyers are still in your hand.' },
      reward: { cash: 40, message: 'Three flyers up before four. $40, and your name goes on the napkin.' },
    };
  }

  dispose(): void {
    if (this.job) this.withdraw();
    this.remove();
    this.unflyer?.();
    this.takeDownPosters();
    if (this.posterLook) { this.posterLook.mat.map?.dispose(); this.posterLook.mat.dispose(); this.posterLook.geo.dispose(); this.posterLook = null; }
    if (this.sign) {
      const m = this.sign.material as THREE.MeshStandardMaterial;
      m.map?.dispose(); m.emissiveMap?.dispose(); m.dispose(); this.sign.geometry.dispose(); this.sign.removeFromParent(); this.sign = null;
    }
  }
}
