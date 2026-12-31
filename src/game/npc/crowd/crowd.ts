/**
 * CROWD: the regulars who ask for change, and COYOTTO with the people outside it (docs/swarm/tasks/CROWD.md). Lazy chunk, loaded only
 * with `CROWD_ON` (npc/loader.ts). Everybody here is an ordinary pedestrian: hurt, frightened and run over like anyone, with the same
 * consequences; nothing to take from them and nothing earned. They are placed (`Pedestrian.regular`) inside the tier's people limit,
 * in place of strangers further off, and are never put down or taken away where the player is looking.
 */
import * as THREE from 'three';
import type { Vec2 } from '@/core/Math2';
import { hyp } from '@/core/Math2';
import type { EventBus } from '@/core/Events';
import { Rng } from '@/core/Rng';
import type { Pedestrian } from '@/entities/Pedestrian';
import { NAMED, type Named } from '@/entities/models/rocketNamed';
import { rocketCount, rocketOptions, rocketTemplate } from '@/entities/models/rocketPeople';
import { registerSpec } from '@/textures/painters/ped';
import { groundAt } from '@/world/Ground';
import type { JobHost } from '../jobs';
import type { CameoHost } from '../mcbibbims';
import { headingTo } from '../places';
import type { NpcProps, Prop, PropKind } from '../props';
import { COUPLES, COYOTTO, CROWD, DAY_PEOPLE, DOG_COUPLE, DOORMAN, REGULARS, busyNight, crowdSize, outNow, type Person, type Regular } from './crowdData';
import { buildFront } from './crowdFront';
import { COYOTTO2_ON, addShutter, buildCoyotto } from './coyottoFront';
import { coyottoOpenAt } from '@/world/interiors/coyotto/config';
import { DOOR_OPEN_LINES } from '../coyottoInLines';

/** COYOTTOIN: Coyotto can be walked into. Hosted and desktop builds; `VITE_COYOTTOIN=0` leaves the door shut. */
export const COYOTTOIN_ON: boolean = import.meta.env.VITE_HOSTED === '1' && import.meta.env.VITE_COYOTTOIN !== '0';
import { frontLamps, type NightLampSpot } from '@/render/NightLights';
import { BAR_TALK, DAY_TALK, DOOR_LINES, DOOR_SORE, OBJECT_LINES, PASSER_LINES, REGULAR_LINES } from './crowdLines';

export interface Wallet { spend(n: number): boolean; giveItem(id: string): void; itemCount(id: string): number }
export interface CrowdOptions {
  host: CameoHost;
  events?: EventBus;
  scene?: THREE.Object3D;
  props?: NpcProps | null;
  /** the most outside the bar on this tier: 14, or 6 on phones */
  most: number;
  /** the pad list (default `navigator.getGamepads`) */
  pads?: () => ReadonlyArray<{ buttons: ReadonlyArray<{ pressed: boolean }> } | null>;
  /** wall clock in ms (default `performance.now`), to tell that the game has stood still */
  now?: () => number;
}

export type Role = 'regular' | 'bar' | 'door' | 'day';
export interface Actor {
  key: string; role: Role; name: string; ped: Pedestrian; who: Person;
  /** where they belong, and the way they face there */
  post: { x: number; z: number }; face: number;
  state: 'arriving' | 'there' | 'leaving' | 'gone';
  props: Prop[];
  regular?: Regular;
  /** the spot outside the bar (index into SPOTS) */
  spot?: number;
  partner?: Actor | null;
  t: number;
}

/** ms without a running frame after which the game counts as stopped (a menu, a map, a shop) */
const STILL_MS = 400;
const SPAWN = 85, DROP = 115, TALK_REACH = 2.6, HEAR = 11, BODY_WAIT = 10;
const WALK = 1.15;
/** the tier that gets no more than this outside the bar is a phone */
const PHONE_MOST = 6;
/** Where people stand outside the bar: [along the front from its middle, out from the wall], in threes and pairs. */
const GROUPS: ReadonlyArray<ReadonlyArray<readonly [number, number]>> = [
  [[-2.9, 1.25], [-2.2, 1.85], [-1.6, 1.15]],
  [[2.35, 1.35], [3.15, 1.3], [2.75, 2.15]],
  [[-5.6, 1.2], [-4.95, 1.2]],
  [[5.3, 1.45], [5.95, 1.45]],
  [[-0.95, 2.5], [-0.3, 2.95], [0.45, 2.45]],
  [[-7.6, 1.3], [-7.0, 1.9], [-6.6, 1.0]],
];
/** the groups of two that stand side by side facing the street, hands held */
const PAIR_GROUPS = [2, 3];
const SPOTS: ReadonlyArray<{ group: number; u: number; d: number }> = GROUPS.flatMap((g, group) => g.map(([u, d]) => ({ group, u, d })));
const HOLD = 0.21;
/** the three in front of the door (GROUPS): two of them dance */
const DANCE_GROUP = 4;
const FRONT_POWER = 0.32;
export const padAmount = (held: number): 1 | 5 | 20 => (held < 0.45 ? 1 : held < 1.2 ? 5 : 20);

const at = new THREE.Vector3();
function shoulder(p: Pedestrian): number {
  const arm = p.object3D.getObjectByName('armL');
  if (!arm) return 1.4;
  p.object3D.updateWorldMatrix(true, true);
  return arm.getWorldPosition(at).y - p.object3D.getWorldPosition(new THREE.Vector3()).y;
}
/** Hands that meet between two heights: the shorter one bends the elbow up to it, the taller one reaches that much forward. */
function holdPose(side: 0 | 1, me: Pedestrian, other: Pedestrian): { side: 0 | 1; x: number; z: number; elbow: number } {
  const d = Math.max(-0.12, Math.min(0.12, shoulder(other) - shoulder(me))), bend = Math.acos(1 - Math.abs(d) / 0.28);
  return { side, x: d < 0 ? Math.asin((0.28 * Math.sin(bend)) / 0.58) : 0, z: side ? HOLD : -HOLD, elbow: d > 0 ? bend : 0.05 };
}

export class Crowd {
  readonly actors = new Map<string, Actor>();
  /** for tests and the report */
  readonly tally = { gave: 0, given: 0, talked: 0, passers: 0, objected: 0, left: 0, arrived: 0 };
  missions: JobHost | null = null;
  wallet: Wallet | null = null;
  front: ReturnType<typeof buildFront> | null = null;
  /** COYOTTOIN: the bar's inside, once it is on the door list */
  private inside: typeof import('@/world/interiors/coyotto/install') | null = null;
  /** the regular the give buttons belong to */
  offering: Actor | null = null;
  private panel: HTMLElement | null = null;
  private readonly rng = new Rng(Rng.hash('crowd'));
  private readonly sore = new Set<string>();
  /** regulars and day people who were driven off, until their hours end */
  private readonly off = new Set<string>();
  private readonly variants = new Map<string, number>();
  private readonly offs: Array<() => void> = [];
  private readonly onKey: ((e: KeyboardEvent) => void) | null = null;
  private clock = 0;
  private acc = 0;
  private player: Vec2 = { x: 0, z: 0 };
  private hour = 12;
  private day = 0;
  private lastHour = -1;
  private nextSpeak = 3;
  private nextChurn = 25;
  private nextPasser = 4;
  private reply: { at: number; a: Actor; line: string } | null = null;
  private panelUntil = 0;
  private talkSeq = 0;
  private passSeq = 0;
  private waited = new Map<string, number>();
  private lamp: NightLampSpot | null = null;
  /** seconds the pad's B has been held with the buttons up; -1: not held */
  private padHeld = -1;
  /** the pad's B must be seen up before it counts: the press that closes a menu is not a gift */
  private padLatched = false;
  private liveAt = 0;
  private dancers: Actor[] = [];
  private readonly fetched = new Set<string>();
  private dogDir = 1;
  private camera: THREE.Camera | null = null;
  private readonly frustum = new THREE.Frustum();
  private readonly sphere = new THREE.Sphere(new THREE.Vector3(), 1.2);
  private readonly proj = new THREE.Matrix4();

  constructor(private readonly o: CrowdOptions) {
    if (o.events) this.offs.push(o.events.on('pedHit', (e) => this.onHit(e.id)));
    if (typeof window !== 'undefined') {
      this.onKey = (e) => this.key(e.code);
      window.addEventListener('keydown', this.onKey);
    }
  }

  connect(missions: JobHost, wallet?: unknown): void {
    this.missions = missions;
    const w = wallet as Partial<Wallet> | undefined;
    this.wallet = w?.spend && w.giveItem && w.itemCount ? (w as Wallet) : null;
  }

  /** how many times the player has given this regular something (kept with the save) */
  gifts(key: string): number { return this.wallet?.itemCount(`crowd-gave:${key}`) ?? 0; }

  private now(): number { return this.o.now ? this.o.now() : typeof performance !== 'undefined' ? performance.now() : 0; }

  /** 1, 2, 3 give while the buttons are up, and only while the game is running: the pause menu stops the frames, not this listener. */
  key(code: string): void {
    const i = ['Digit1', 'Digit2', 'Digit3'].indexOf(code);
    if (i >= 0 && this.offering && this.now() - this.liveAt < STILL_MS) this.give(([1, 5, 20] as const)[i]);
  }

  // ------------------------------------------------------------------ the frame

  update(dt: number, s: { pos: Vec2; hour: number; day?: number; blocked?: boolean }): void {
    this.clock += dt; this.player = s.pos; this.hour = ((s.hour % 24) + 24) % 24;
    // the host's count of days when it sends one; else midnights seen
    if (s.day !== undefined) this.day = s.day; else if (this.lastHour >= 0 && this.hour < this.lastHour - 12) this.day++;
    this.lastHour = this.hour;
    if (dt > 0) {
      const t = this.now();
      if (t - this.liveAt >= STILL_MS) { this.padHeld = -1; this.padLatched = true; }
      this.liveAt = t;
    }
    this.stepPad(dt);
    this.stepDance();
    if (this.reply && this.clock >= this.reply.at) { const r = this.reply; this.reply = null; if (this.actors.get(r.a.key) === r.a && r.a.state === 'there') { this.say(r.a.name, r.line); r.a.ped.react('laugh', null, 0.3); } }
    if (this.offering && (this.clock > this.panelUntil || this.offering.state !== 'there' || this.dist(this.offering.ped.body.pos) > 3.8)) this.close();
    this.acc += dt;
    if (this.acc < 0.25) return;
    const step = this.acc; this.acc = 0;
    this.stepFront();
    this.stepRegulars(step);
    this.stepDay(step);
    this.stepBar(step);
    for (const a of [...this.actors.values()]) this.stepActor(a, step);
    if (this.actors.size) this.makeRoom(0);
    this.releaseDress();
    this.chatter();
    this.passers();
  }

  private dist(p: Vec2): number { return hyp(p.x - this.player.x, p.z - this.player.z); }

  /** Is that spot somewhere the player could see: inside the camera's view and near enough to make out. */
  private seen(at: Vec2): boolean {
    if (this.o.host.seen) return this.o.host.seen(at);
    const cam = this.camera;
    if (!cam || this.dist(at) > 70) return false;
    this.frustum.setFromProjectionMatrix(this.proj.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    this.sphere.center.set(at.x, groundAt(at.x, at.z) + 1, at.z);
    return this.frustum.intersectsSphere(this.sphere);
  }

  /** The front goes up once the building behind it is there to hang it on. */
  private stepFront(): void {
    const C = COYOTTO;
    if (this.front) {
      const h = this.hour; this.front.setNight(h >= 19 || h < 6 ? 1 : h >= 17 ? (h - 17) / 2 : 0);
      if (this.inside) { const sh = this.front.group.getObjectByName('coyotto-shutter'); if (sh) sh.visible = !coyottoOpenAt(h); } // COYOTTOIN: shut outside its hours
      return;
    }
    if (this.dist(C) > 170) return;
    // walk from the pavement into the building, at three places along the front: the nearest face found carries it
    let depth = Infinity;
    for (const u of [-2.8, 0, 2.8]) {
      for (let k = 0; k <= 8; k += 0.05) if (this.o.host.solidAt({ x: C.x - C.outX * k - C.outZ * u, z: C.z - C.outZ * k + C.outX * u }, 0.02)) { depth = Math.min(depth, k); break; }
    }
    if (!Number.isFinite(depth) || depth < 0.6) return;
    const wall = { x: C.x - C.outX * (depth - 0.04), z: C.z - C.outZ * (depth - 0.04) };
    this.front = (COYOTTO2_ON ? buildCoyotto : buildFront)(wall, { x: C.outX, z: C.outZ });
    this.o.scene?.add(this.front.group);
    // COYOTTOIN: the door now leads in (hosted and desktop builds; `VITE_COYOTTOIN=0` leaves it shut as it was)
    if (COYOTTOIN_ON) void import('@/world/interiors/coyotto/install').then((m) => { if (this.front) { m.installCoyottoIn({ x: wall.x, z: wall.z, outX: C.outX, outZ: C.outZ }); this.inside = m; if (COYOTTO2_ON) addShutter(this.front.group); } }).catch((e) => console.warn('coyotto: the inside did not load', e));
    // the bulbs and the neon on the people in front, faces and pavement; phones keep their few lamps for the street
    if (this.o.most > PHONE_MOST) frontLamps.push(this.lamp = { pos: this.at(0, 2.3), height: 3.3, power: FRONT_POWER });
  }

  /** B on a pad (nothing else uses it on foot): a tap gives $1, held a moment $5, held longer $20, on letting go. */
  private stepPad(dt: number): void {
    let down = false;
    if (this.offering) {
      let pads: ReturnType<NonNullable<CrowdOptions['pads']>> = [];
      try { pads = this.o.pads ? this.o.pads() : (typeof navigator !== 'undefined' && navigator.getGamepads ? navigator.getGamepads() : []); } catch { /* no pads */ }
      down = Array.from(pads).some((p) => !!p?.buttons?.[1]?.pressed);
      this.showPad(Array.from(pads).some((p) => !!p), down ? this.padHeld : -1);
    }
    if (this.padLatched) { if (!down) this.padLatched = false; return; }
    if (down) { this.padHeld = this.padHeld < 0 ? 0 : this.padHeld + dt; return; }
    if (this.padHeld >= 0 && this.offering) this.give(padAmount(this.padHeld));
    this.padHeld = -1;
  }

  /** the line under the buttons while a pad is there, and which amount letting go would give */
  private showPad(connected: boolean, held: number): void {
    const el = this.panel;
    if (!el) return;
    let line = el.querySelector<HTMLElement>('.crowd-pad');
    if (!line) { line = document.createElement('span'); line.className = 'crowd-pad'; line.style.cssText = 'margin-left:6px;opacity:.85'; el.append(line); }
    line.style.display = connected ? '' : 'none';
    line.textContent = 'B: tap $1, hold $5, hold longer $20';
    el.querySelectorAll('button').forEach((b, i) => { b.style.outline = held >= 0 && [1, 5, 20][i] === padAmount(held) ? '2px solid #ffd77a' : ''; });
  }

  /** the pair by the door on a busy night: a little sway and both forearms up, every frame */
  private stepDance(): void {
    this.dancers.forEach((a, i) => {
      if (a.state !== 'there' || !a.ped.script || this.actors.get(a.key) !== a) return;
      const t = this.clock * 3.4 + i * Math.PI, s = Math.sin(t);
      a.ped.script.face = a.face + s * 0.3;
      a.ped.armPose = { side: 0, x: 0.3 + s * 0.22, z: -0.2, elbow: 1.35 + Math.cos(t) * 0.3, other: { x: 0.3 - s * 0.22, z: 0.2, elbow: 1.35 - Math.cos(t) * 0.3 } };
      a.ped.gesturing = false;
    });
  }

  /** a point `u` along the front (to the viewer's right) and `d` out from its wall */
  private at(u: number, d: number): Vec2 {
    const C = COYOTTO, w = this.front ? this.front.group.position : { x: C.x - C.outX * 2.4, z: C.z - C.outZ * 2.4 };
    return { x: w.x + C.outZ * u + C.outX * d, z: w.z - C.outX * u + C.outZ * d };
  }

  // ------------------------------------------------------------------ putting people down and taking them away

  /** The set body for this person: the first of theirs already loaded and not on somebody else here. False: wait, it is being fetched. */
  private bodyFor(who: Person, insist: boolean, dt: number): boolean {
    const want = rocketOptions.want;
    if (!want) return true;
    const loaded = new Set<string>();
    for (let i = 0; i < rocketCount(); i++) loaded.add(rocketTemplate(i)!.entry.name);
    const named = NAMED as Record<string, Named>, seed = who.spec.seed!;
    const taken = new Set([...this.actors.values()].map((a) => named[a.who.spec.seed!]?.body));
    const as = (body: string): Named => ({ body, hat: who.spec.hat === 'fedora' ? 'fedora' : null, ...(who.worn ? { wear: 0.95 } : {}), note: 'CROWD' });
    // CROWD2: their own clothes first, fetched when asked for; never on phones
    const own = who.dress && this.o.most > PHONE_MOST && (!who.dress.weekend || busyNight(this.night())) && !taken.has(who.dress.body) ? who.dress.body : null;
    if (own) {
      if (loaded.has(own)) { named[seed] = as(own); return true; }
      want(own); this.fetched.add(own);
      const w = (this.waited.get(own) ?? 0) + dt;
      this.waited.set(own, w);
      if (w <= BODY_WAIT) return false;
    }
    const body = who.bodies.find((b) => loaded.has(b) && !taken.has(b));
    if (body) { named[seed] = as(body); return true; }
    delete named[seed];                               // somebody the stock can spare, drawn from what is loaded
    if (!insist) return true;
    want(who.bodies[0]);
    const w = (this.waited.get(seed) ?? 0) + dt;
    this.waited.set(seed, w);
    if (w <= BODY_WAIT) return false;
    return true;
  }

  /** the weekday of tonight: after midnight it is still last evening's */
  private night(): number { return this.hour < 3 ? (this.day + 6) % 7 : this.day % 7; }

  /** painted clothes are let go once nobody has them on and the bar is well behind */
  private releaseDress(): void {
    if (!this.fetched.size || this.dist(COYOTTO) <= DROP) return;
    const named = NAMED as Record<string, Named>;
    const on = new Set([...this.actors.values()].map((a) => named[a.who.spec.seed!]?.body));
    for (const b of this.fetched) if (!on.has(b)) { rocketOptions.unwant?.(b); this.fetched.delete(b); this.waited.delete(b); }
  }

  private variant(who: Person): string {
    if (!this.variants.has(who.id)) this.variants.set(who.id, registerSpec(who.spec));
    return who.spec.id;
  }

  /** room inside the tier's limit: strangers out of view go, the farthest first, until there is room for `spare` more */
  private makeRoom(spare: number): void {
    const limit = this.o.host.limit?.();
    if (!limit) return;
    for (let k = 0; k < 3 && this.o.host.peds().length + spare > limit; k++) {
      let best: Pedestrian | null = null, far = 12;
      for (const p of this.o.host.peds()) {
        const d = this.dist(p.body.pos);
        // one of a pair or a group may be taken out of it only well away; a leader is free once the others have gone
        // somebody cast for a street job is waited for: not the one to take away
        if (p.regular || p.npcOnJob || !(p.isFree || (d > 60 && p.groupLeader && p.state === 'walking'))) continue;
        if (d > far && !this.seen(p.body.pos)) { far = d; best = p; }
      }
      if (!best) return;
      if (best.groupLeader) best.npcLeaveGroup();
      this.o.host.remove(best);
    }
  }

  private spawn(key: string, role: Role, who: Person, from: Vec2, post: Vec2, face: number): Actor {
    this.makeRoom(1);
    const p = this.o.host.add(from, this.variant(who));
    p.regular = true;
    p.object3D.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) m.onBeforeRender = (_r, _s, camera) => { this.camera = camera; }; });
    const there = hyp(from.x - post.x, from.z - post.z) < 0.3;
    p.holdAt(from.x, from.z, there ? face : headingTo(post.x - from.x, post.z - from.z));
    p.script = { x: post.x, z: post.z, speed: WALK, face };
    const a: Actor = { key, role, who, name: who.name, ped: p, post, face, state: there ? 'there' : 'arriving', props: [], partner: null, t: this.rng.range(0, 8) };
    this.actors.set(key, a);
    this.tally.arrived++;
    return a;
  }

  private carry(a: Actor, kind: PropKind, at: Prop['at'] = null): void {
    const pr = this.o.props?.add(kind, at ? null : a.ped, this.rng.int(0, 999), at);
    if (pr) a.props.push(pr);
  }
  private drop(a: Actor): void { for (const p of a.props) this.o.props?.remove(p); a.props.length = 0; a.ped.armPose = null; a.ped.gesturing = false; }
  private remove(a: Actor): void {
    this.drop(a);
    if (a.partner) a.partner.partner = null;
    if (this.offering === a) this.close();
    this.actors.delete(a.key);
    a.ped.script = null; a.ped.regular = false;
    if (this.o.host.peds().includes(a.ped)) this.o.host.remove(a.ped);
  }

  /** Walk off along the street; taken off it once nobody can see. */
  private leave(a: Actor): void {
    if (a.state === 'leaving' || a.state === 'gone') return;
    this.drop(a);
    if (a.partner) { const q = a.partner; a.partner = null; q.partner = null; this.leave(q); }
    a.ped.settle(false);
    a.state = 'leaving'; this.tally.left++;
    const p = a.ped.body.pos, away = p.z >= this.player.z ? 1 : -1;
    const to = a.role === 'bar' || a.role === 'door' ? { x: this.at(0, 2.2).x, z: p.z + away * 26 } : { x: p.x + away * 14, z: p.z };
    if (a.ped.script) { a.ped.script.x = to.x; a.ped.script.z = to.z; a.ped.script.speed = WALK; a.ped.script.face = null; }
  }

  private stepActor(a: Actor, dt: number): void {
    const p = a.ped;
    if (!this.o.host.peds().includes(p)) { this.drop(a); this.actors.delete(a.key); return; }
    a.t += dt;
    const d = this.dist(p.body.pos);
    if (d > DROP) { this.remove(a); return; }
    // thrown off their spot: a knock or a fright ends their day here; anything gentler, they walk back
    if (!p.isHeld) {
      if (a.state !== 'gone' && (p.state === 'down' || p.state === 'fleeing')) { this.drop(a); a.state = 'gone'; if (a.role !== 'bar') this.off.add(a.key); }
      if (a.state === 'gone') { if (p.state !== 'down' && (d > 45 || !this.seen(p.body.pos))) this.remove(a); return; }
      if (!p.special && p.state === 'walking') { p.holdAt(p.body.pos.x, p.body.pos.z, p.body.heading); p.script = { x: a.post.x, z: a.post.z, speed: WALK, face: a.face }; a.state = 'arriving'; }
      return;
    }
    if (a.state === 'leaving') { if (d > 34 || !this.seen(p.body.pos)) this.remove(a); return; }
    if (a.state === 'arriving' && hyp(p.body.pos.x - a.post.x, p.body.pos.z - a.post.z) < 0.5) a.state = 'there';
  }

  // ------------------------------------------------------------------ the regulars

  private stepRegulars(dt: number): void {
    for (const r of REGULARS) {
      const key = r.key, a = this.actors.get(key), on = outNow(r.hours, this.hour);
      if (!on) { this.off.delete(key); if (a && a.state !== 'leaving') { if (!this.seen(a.ped.body.pos)) this.remove(a); else this.leave(a); } continue; }
      const face = headingTo(r.out.x, r.out.z);
      if (!a) {
        if (this.off.has(key) || this.dist(r.at) > SPAWN || (this.dist(r.at) < 45 && this.seen(r.at))) continue;
        if (!this.bodyFor(r.who, true, dt)) continue;
        const n = this.spawn(key, 'regular', r.who, r.at, r.at, face);
        n.regular = r;
        if (r.cup) this.carry(n, 'cup');
        const right = { x: Math.cos(face), z: Math.sin(face) }, fwd = { x: r.out.x, z: r.out.z };
        const beside = (side: number, ahead: number): NonNullable<Prop['at']> => { const x = r.at.x + right.x * side + fwd.x * ahead, z = r.at.z + right.z * side + fwd.z * ahead; return { x, y: groundAt(x, z), z, spin: face }; };
        if (r.stance === 'sit') this.carry(n, 'crate', beside(0, -0.06));
        if (r.card) this.carry(n, 'card', beside(-0.55, 0.22));
        if (r.stance === 'sit') n.ped.settle(true);
        continue;
      }
      if (a.state !== 'there' || !a.ped.script) continue;
      if (r.stance === 'sit') a.ped.settle(true);
      if (r.stance === 'walk') {
        // up and down the kerb line beside the stopped cars, never off the pavement
        const sc = a.ped.script, span = r.reach ?? 4, end = Math.floor(a.t / 14) % 2 === 0 ? -span : span;
        sc.x = r.at.x + end; sc.z = r.at.z; sc.speed = 0.75; sc.face = face;
        a.post = { x: sc.x, z: sc.z };
      } else a.ped.script.face = this.dist(a.ped.body.pos) < 4 ? headingTo(this.player.x - a.ped.body.pos.x, this.player.z - a.ped.body.pos.z) : face;
    }
  }

  /** passers-by: most walk on, some give, now and then a chat */
  private passers(): void {
    if (this.clock < this.nextPasser) return;
    this.nextPasser = this.clock + 3;
    for (const a of this.actors.values()) {
      const r = a.regular;
      if (!r || a.state !== 'there') continue;
      const L = REGULAR_LINES[r.key], here = a.ped.body.pos;
      const q = this.o.host.peds().find((p) => p.isFree && p.state === 'walking' && !p.isMinor && !p.currentReaction && hyp(p.body.pos.x - here.x, p.body.pos.z - here.z) < 3.5);
      if (!q) continue;
      const roll = this.rng.next(), near = this.dist(here) < HEAR && !this.offering;
      if (roll < 0.25) {
        this.tally.passers++;
        q.react('point', here); a.ped.react('nod', q.body.pos, 0.8);
        if (near) { this.say('Passer-by', PASSER_LINES[this.passSeq++ % PASSER_LINES.length]); this.reply = { at: this.clock + 2.2, a, line: L.thanks }; }
      } else if (roll < 0.4) {
        a.ped.react('wave', q.body.pos); q.react('nod', here, 0.6);
        if (near) this.say(a.name, L.chat[this.talkSeq++ % L.chat.length]);
      } else if (roll < 0.75) {
        a.ped.react('nod', q.body.pos); q.react('glance', here, 0.3);
        if (near) this.say(a.name, L.pass[this.talkSeq++ % L.pass.length]);
      }
      this.nextPasser = this.clock + 9;
      return;
    }
  }

  // ------------------------------------------------------------------ out by day

  private stepDay(dt: number): void {
    for (const d of DAY_PEOPLE) {
      const who = CROWD[d.who], key = `day-${who.id}`, a = this.actors.get(key), on = outNow(d.hours, this.hour);
      if (!on) { this.off.delete(key); if (a) { if (!this.seen(a.ped.body.pos)) this.remove(a); else this.leave(a); } continue; }
      if (a || this.off.has(key) || this.actors.has(`bar-${who.id}`) || this.dist(d.at) > SPAWN || (this.dist(d.at) < 45 && this.seen(d.at))) continue;
      if (!this.bodyFor(who, true, dt)) continue;
      const n = this.spawn(key, 'day', who, d.at, d.at, headingTo(d.out.x, d.out.z));
      this.carry(n, 'phone');
    }
    this.stepCouple(dt);
  }

  /** two with a dog, side by side and hand in hand, up and down Throop */
  private stepCouple(dt: number): void {
    const D = DOG_COUPLE, [i, j] = D.who, k1 = `day-${CROWD[i].id}`, k2 = `day-${CROWD[j].id}`;
    let a = this.actors.get(k1), b = this.actors.get(k2);
    if (!outNow(D.hours, this.hour)) { this.off.delete(k1); for (const x of [a, b]) if (x) { if (!this.seen(x.ped.body.pos)) this.remove(x); else this.leave(x); } return; }
    const start = { x: D.x, z: D.z0 };
    if (!a && !b) {
      if (this.off.has(k1) || this.off.has(k2) || this.dist(start) > SPAWN || (this.dist(start) < 45 && this.seen(start))) return;
      const one = this.bodyFor(CROWD[i], true, dt), two = this.bodyFor(CROWD[j], true, dt);
      if (!one || !two) return;
      a = this.spawn(k1, 'day', CROWD[i], start, start, Math.PI);
      b = this.spawn(k2, 'day', CROWD[j], { x: start.x + 0.64, z: start.z }, { x: start.x + 0.64, z: start.z }, Math.PI);
      a.partner = b; b.partner = a;
      this.carry(a, 'dog');
      this.dogDir = 1;
      return;
    }
    if (!a?.ped.script || !b?.ped.script || a.partner !== b || a.state === 'gone' || a.state === 'leaving') return;
    const p = a.ped.body.pos;
    if (this.dogDir > 0 && p.z > D.z1 - 0.5) this.dogDir = -1; else if (this.dogDir < 0 && p.z < D.z0 + 0.5) this.dogDir = 1;
    const h = a.ped.body.heading, right = { x: Math.cos(h), z: Math.sin(h) };
    const sa = a.ped.script, sb = b.ped.script;
    sa.x = D.x; sa.z = this.dogDir > 0 ? D.z1 : D.z0; sa.speed = 0.85; sa.face = null;
    // the other keeps to the dog walker's left, the lead being in the right hand
    sb.x = p.x - right.x * 0.64 + Math.sin(h) * 0.5; sb.z = p.z - right.z * 0.64 - Math.cos(h) * 0.5; sb.speed = 1.05; sb.face = h;
    a.post = { x: sa.x, z: sa.z }; b.post = { x: sb.x, z: sb.z };
    const together = hyp(b.ped.body.pos.x - p.x, b.ped.body.pos.z - p.z) < 0.85;
    a.ped.armPose = together ? holdPose(0, a.ped, b.ped) : null;
    b.ped.armPose = together ? holdPose(1, b.ped, a.ped) : null;
  }

  // ------------------------------------------------------------------ outside the bar

  /** how many belong outside now */
  wanted(): number {
    // never more than three quarters of the people the tier has on the streets at this hour (six at the least)
    const limit = this.o.host.limit?.() ?? this.o.most * 2;
    return crowdSize(this.hour, this.day % 7, Math.min(this.o.most, Math.max(6, Math.round(limit * 0.75))));
  }

  private stepBar(dt: number): void {
    const want = this.wanted(), here = [...this.actors.values()].filter((a) => (a.role === 'bar' || a.role === 'door') && a.state !== 'leaving' && a.state !== 'gone');
    const d = this.dist(COYOTTO);
    if (want === 0) { for (const a of here) { if (!this.seen(a.ped.body.pos)) this.remove(a); else this.leave(a); } return; }
    if (!this.front || d > SPAWN) return;
    const doorSpot = this.at(1.05, 0.75), street = headingTo(COYOTTO.outX, COYOTTO.outZ);
    if (!this.actors.has('door') && !this.off.has('door') && !(d < 40 && this.seen(doorSpot))) {
      if (this.bodyFor(DOORMAN, false, dt)) this.spawn('door', 'door', DOORMAN, doorSpot, doorSpot, street);
    }
    // fill quickly while nobody is looking; while somebody is, one at a time, walking up the street
    const room = want - here.length;
    if (room > 0) {
      const watching = d < 60 && this.seen(this.at(0, 1.5));
      for (let n = 0; n < (watching ? 1 : Math.min(2, room)); n++) this.arrive(watching, dt);
    }
    // somebody calls it a night, somebody else turns up
    if (this.clock >= this.nextChurn && here.length >= want - 1) {
      this.nextChurn = this.clock + this.rng.range(25, 50);
      const bar = here.filter((a) => a.role === 'bar' && a.state === 'there');
      if (bar.length > 4) this.leave(this.rng.pick(bar));
    }
    // two who came on their own, side by side in the middle group, dance on a busy night
    const pair = busyNight(this.night()) ? here.filter((a) => a.state === 'there' && a.spot !== undefined && SPOTS[a.spot].group === DANCE_GROUP).slice(0, 2) : [];
    this.dancers = pair.length === 2 ? pair : [];
    for (const a of here) if (!this.dancers.includes(a)) this.stance(a);
  }

  private free(spot: number): boolean { for (const a of this.actors.values()) if (a.spot === spot && a.state !== 'leaving' && a.state !== 'gone') return false; return true; }

  private arrive(watching: boolean, dt: number): void {
    // couples come together to a place for two
    for (let c = 0; c < COUPLES.length; c++) {
      const [i, j] = COUPLES[c], g = c < PAIR_GROUPS.length ? PAIR_GROUPS[c] : -1;
      const spots = SPOTS.map((s, k) => [s, k] as const).filter(([s]) => s.group === g).map(([, k]) => k);
      if (spots.length < 2 || !spots.every((k) => this.free(k)) || this.here(CROWD[i]) || this.here(CROWD[j])) continue;
      if (!this.bodyFor(CROWD[i], false, dt)) return;
      // both bodies settled before either is put down, so the second is not dealt while still being fetched
      if (!this.bodyFor(CROWD[j], false, dt)) return;
      const a = this.place(CROWD[i], spots[0], watching, 0);
      this.bodyFor(CROWD[j], false, dt);
      const b = this.place(CROWD[j], spots[1], watching, 0.64);
      a.partner = b; b.partner = a;
      return;
    }
    const who = CROWD.find((p, i) => !this.here(p) && !COUPLES.some((c) => c.includes(i)));
    // on a busy night the two places in front of the door are taken first: that is where the dancing is
    const door = busyNight(this.night()) && SPOTS.filter((s, k) => s.group === DANCE_GROUP && !this.free(k)).length < 2 ? SPOTS.findIndex((s, k) => s.group === DANCE_GROUP && this.free(k)) : -1;
    const spot = door >= 0 ? door : SPOTS.findIndex((s, k) => !PAIR_GROUPS.includes(s.group) && this.free(k));
    if (!who || spot < 0 || !this.bodyFor(who, false, dt)) return;
    this.place(who, spot, watching, 0);
  }

  private here(p: Person): boolean { return this.actors.has(`bar-${p.id}`) || this.actors.has(`day-${p.id}`); }

  private place(who: Person, spot: number, watching: boolean, beside: number): Actor {
    const s = SPOTS[spot], post = this.at(s.u, s.d);
    let from = post;
    if (watching) {
      // from whichever end of the street is out of view, or the far one
      const ends = [this.at(-24 - beside, 2), this.at(24 + beside, 2)];
      from = ends.find((e) => !this.seen(e)) ?? (this.dist(ends[0]) > this.dist(ends[1]) ? ends[0] : ends[1]);
    }
    const g = GROUPS[s.group], mid = g.reduce((m, [u, d]) => [m[0] + u / g.length, m[1] + d / g.length], [0, 0]);
    const centre = this.at(mid[0], mid[1]);
    const face = PAIR_GROUPS.includes(s.group) ? headingTo(COYOTTO.outX, COYOTTO.outZ) : headingTo(centre.x - post.x, centre.z - post.z);
    const a = this.spawn(`bar-${who.id}`, 'bar', who, from, post, face);
    a.spot = spot;
    // outside the bar it is always evening: no sun to throw a shadow worth a second drawing of everybody (the budget at the bar)
    a.ped.object3D.traverse((o) => { if ((o as THREE.Mesh).isMesh) o.castShadow = false; });
    return a;
  }

  /** what hands and heads do while standing there */
  private stance(a: Actor): void {
    if (a.state !== 'there') { a.ped.armPose = null; return; }
    const p = a.ped, i = CROWD.indexOf(a.who);
    const q = a.partner;
    if (q && q.state === 'there') {
      const right = { x: Math.cos(a.face), z: Math.sin(a.face) };
      const side = (q.post.x - a.post.x) * right.x + (q.post.z - a.post.z) * right.z > 0 ? 1 : 0;
      p.armPose = holdPose(side, p, q.ped);
      p.gesturing = false;
      return;
    }
    if (a.role === 'door') { p.armPose = null; return; }
    // two smoke, one looks at a phone, the rest talk in turns
    if (i === 7 || i === 13) {
      if (!a.props.length) this.carry(a, 'cig');
      p.armPose = a.t % 9 < 2 ? { side: 1, x: 0.45, z: -0.12, elbow: 2.35 } : null;
      p.gesturing = a.t % 9 >= 4;
    } else if (i === 11) { if (!a.props.length) this.carry(a, 'phone'); p.settle(false, a.t % 30 < 14); p.gesturing = a.t % 30 >= 14; }
    else p.gesturing = (Math.floor(a.t / 6) + i) % 3 !== 0;
  }

  // ------------------------------------------------------------------ talk

  private say(who: string, text: string): void { if (this.missions && !this.missions.isActive) this.missions.say(who, text); }

  /** STREET2: somebody is speaking to the player: no overheard talk on top of it */
  hush(seconds: number): void { this.nextSpeak = Math.max(this.nextSpeak, this.clock + seconds); this.reply = null; }

  /** friends' talk, for whoever stands near enough to hear */
  private chatter(): void {
    if (this.clock < this.nextSpeak || this.reply || this.offering) return;
    const near = [...this.actors.values()].filter((a) => (a.role === 'bar' || a.role === 'day') && a.state === 'there' && this.dist(a.ped.body.pos) < HEAR);
    const dog = [...this.actors.values()].filter((a) => a.role === 'day' && a.partner && a.state !== 'gone' && this.dist(a.ped.body.pos) < HEAR);
    if (dog.length === 2) near.push(...dog.filter((a) => !near.includes(a)));
    if (near.length < 2) return;
    this.nextSpeak = this.clock + this.rng.range(6, 11);
    const a = this.rng.pick(near);
    const others = near.filter((b) => b !== a).sort((x, y) => hyp(x.ped.body.pos.x - a.ped.body.pos.x, x.ped.body.pos.z - a.ped.body.pos.z) - hyp(y.ped.body.pos.x - a.ped.body.pos.x, y.ped.body.pos.z - a.ped.body.pos.z));
    const pool = a.role === 'day' ? DAY_TALK : BAR_TALK;
    const [first, second] = pool[this.talkSeq++ % pool.length];
    this.tally.talked++;
    this.say(a.name, first);
    a.ped.react('nod', others[0].ped.body.pos);
    this.reply = { at: this.clock + 3, a: others[0], line: second };
  }

  /** The action key: a regular, the doorman or somebody outside the bar. */
  talk(pos: Vec2, heading: number): boolean {
    let best: Actor | null = null, bd = TALK_REACH;
    for (const a of this.actors.values()) {
      if (a.state === 'gone' || a.state === 'leaving' || a.ped.state === 'down') continue;
      const dx = a.ped.body.pos.x - pos.x, dz = a.ped.body.pos.z - pos.z, d = hyp(dx, dz);
      const ang = Math.abs(((headingTo(dx, dz) - heading + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
      if (d < bd && (d < 0.8 || ang < 1.25)) { bd = d; best = a; }
    }
    if (!best) return false;
    this.reply = null;
    this.nextSpeak = this.clock + 8;
    best.ped.react('nod', pos);
    if (best.regular) {
      const L = REGULAR_LINES[best.regular.key];
      const again = this.offering === best;
      this.say(best.name, again ? L.chat[this.talkSeq++ % L.chat.length] : this.sore.has(best.key) ? L.sore : this.gifts(best.key) > 0 ? L.back : L.hello);
      this.open(best);
    } else if (best.role === 'door') { const lines = this.inside ? DOOR_OPEN_LINES : DOOR_LINES; this.say(best.name, this.sore.has('door') ? DOOR_SORE : lines[this.talkSeq++ % lines.length]); }
    else {
      const pool = best.role === 'day' ? DAY_TALK : BAR_TALK;
      this.say(best.name, this.sore.has(best.key) ? OBJECT_LINES[1] : pool[this.talkSeq++ % pool.length][0]);
    }
    return true;
  }

  /** Give the regular in front of the player something. False with nothing open or nothing to give. */
  give(n: 1 | 5 | 20): boolean {
    const a = this.offering;
    if (!a?.regular) return false;
    const L = REGULAR_LINES[a.regular.key];
    this.close();
    if (!this.wallet?.spend(n)) { this.say(a.name, L.short); return false; }
    this.wallet.giveItem(`crowd-gave:${a.key}`);
    this.sore.delete(a.key);
    this.tally.gave++; this.tally.given += n;
    a.ped.react('nod', this.player);
    this.say(a.name, L.gave[n === 1 ? 0 : n === 5 ? 1 : 2]);
    return true;
  }

  private open(a: Actor): void {
    this.offering = a; this.panelUntil = this.clock + 9;
    if (typeof document === 'undefined' || this.panel) return;
    const el = document.createElement('div');
    el.className = 'crowd-give';
    el.style.cssText = 'position:fixed;left:50%;bottom:19%;transform:translateX(-50%);z-index:30;display:flex;gap:8px;align-items:center;padding:8px 12px;background:rgba(14,12,10,.82);border:1px solid rgba(240,226,190,.35);border-radius:8px;font:600 17px "Barlow Condensed",sans-serif;color:#f2e8d0;pointer-events:auto;user-select:none';
    el.append('Give');
    ([1, 5, 20] as const).forEach((n, i) => {
      const b = document.createElement('button');
      b.textContent = `${i + 1}  $${n}`;
      b.style.cssText = 'font:inherit;color:inherit;background:#3b2f22;border:1px solid #b5813f;border-radius:5px;padding:6px 14px;min-width:64px;cursor:pointer';
      b.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); this.give(n); });
      el.append(b);
    });
    document.body.append(el);
    this.panel = el;
  }
  private close(): void { this.offering = null; this.panel?.remove(); this.panel = null; }

  // ------------------------------------------------------------------ harm

  /** One of them was hit: they remember, and people nearby say so. Police, stars and blows are the game's own, as for anyone. */
  private onHit(id: string): void {
    const a = [...this.actors.values()].find((x) => x.ped.id === id);
    if (!a) return;
    this.sore.add(a.key);
    if (this.offering === a) this.close();
    this.reply = null;
    const at = a.ped.body.pos;
    let n = 0, said = false;
    for (const p of this.o.host.peds()) {
      if (n >= 3 || p === a.ped || p.isMinor || p.state === 'down' || hyp(p.body.pos.x - at.x, p.body.pos.z - at.z) > 12) continue;
      p.react(n === 0 ? 'shout' : 'point', this.player, n * 0.3); n++;
      if (!said) { said = true; this.tally.objected++; this.say('Neighbour', OBJECT_LINES[this.talkSeq++ % OBJECT_LINES.length]); }
    }
  }

  dispose(): void {
    for (const f of this.offs) f();
    this.offs.length = 0;
    if (this.onKey) window.removeEventListener('keydown', this.onKey);
    for (const a of [...this.actors.values()]) this.remove(a);
    this.close();
    if (this.lamp) frontLamps.splice(frontLamps.indexOf(this.lamp), 1);
    this.lamp = null;
    this.front?.dispose(); this.front = null; this.inside?.removeCoyottoIn(); this.inside = null;
  }
}
