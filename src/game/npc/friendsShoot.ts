/**
 * FRIENDS3: "Golden Hour", Berserker's side job (docs/swarm/tasks/FRIENDS3-SHOOT.md). On a cart day, 13:00 to 17:00, he pitches it
 * (talk), and a second word takes it. It runs as an ordinary street job: fetch the battery, walk him and the cart to the wall past
 * what is in the way, stand on the tape cross, hold still. The picture on the cart's screens is a real frame of the player
 * (friendsPhoto.ts). Sunset (19:30) ends it. Nothing is saved but the story flag and the print; a load or a new page drops the job.
 * Only reached through friends.ts, so it goes wherever that file goes (`FRIENDS_ON`, hosted and native, never on phones: no cart).
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Vec2 } from '@/core/Math2';
import { hyp } from '@/core/Math2';
import type { Pedestrian } from '@/entities/Pedestrian';
import { groundAt } from '@/world/Ground';
import type { MissionDef, MissionSignal, ObjectiveDef, SubLine } from '@/game/missions/types';
import type { Friends } from './friends';
import type { JobHost } from './jobs';
import type { Bag } from './mcbibbims';
import { headingTo } from './places';
import { holdUpPrint, showPrint, takePicture, type Shot } from './friendsPhoto';
import { bagItems } from '@/ui/bagItems';

export const SHOOT_WHO = 'Berserker';
export const SUNSET = 19.5;
export const SHOOT_FLAG = 'golden.shot';
export const PRINT_ITEM = 'golden-print';
export const PRINT_KEY = 'gta-bedstuy.golden-print';
export const offerOpen = (hour: number): boolean => hour >= 13 && hour < 17;
const PULL_SPEED = 1.3, WAIT_AT = 40, STOP_SHORT = 2.4;

/** where he waits for the battery: his own block, at its south end */
export const START: Vec2 = { x: 9.3, z: 58 };
/** the counter of The Fresh New New York Deli: the pavement outside its Throop front, at the Kosciuszko corner */
export const DELI: Vec2 = { x: -9.6, z: 13 };
/**
 * The two walls. `way` is walked from START, on the pavement; its last straight leg runs north so the cart's screens face east, to the
 * wall. `cross` is the tape, `lens` where the camera is held from (the cart's side), `at` the marker.
 */
export const WALLS = {
  first: { way: [START, { x: 8.5, z: 60 }, { x: 8.5, z: 65 }, { x: 9.3, z: 72 }, { x: 9.3, z: 92 }, { x: 9.5, z: 143.5 }, { x: 9.2, z: 144.2 }, { x: 8.5, z: 144.5 }, { x: 7.8, z: 144.2 }, { x: 7.5, z: 143.5 }, { x: 7.5, z: 138.5 }], at: { x: 8.6, z: 139.5 }, cross: { x: 10.0, z: 139.5 }, lens: { x: 8.05, z: 139.5 }, obstacles: [['bags', 69], ['barrier', 97], ['person', 117]] },
  again: { way: [START, { x: 7.5, z: 48 }, { x: 7.5, z: 10.4 }], at: { x: 8.6, z: 11.4 }, cross: { x: 10.0, z: 11.4 }, lens: { x: 8.05, z: 11.4 }, obstacles: [['bags', 38]] },
} as const;

export const SHOOT_LINES = {
  pitch: 'Shoot up Throop, on brick, before the sun goes. The wheel has squeaked since Atlantic. You in? Ask me again.',
  pitchAgain: 'New wall today, the red brick past The Wax Museum. Same deal, shorter walk. In? Ask me again.',
  battery: 'The big screen just died. My spare battery is on the counter at the New New York Deli.',
  off: 'Good. Walk in front. If anything is in the lane, I stop. I do not steer around things, I have opinions.',
  bags: 'Bags. I did not get into pictures to lift bags. Walk through them.',
  barrier: 'A barrier with nobody working behind it. Shove it to the kerb.',
  person: 'Somebody is in the lane and cannot hear me over the wheel. Go and have a word.',
  moved: 'Oh, is this a film? I will move. I was never here.',
  wait: 'I will wait. The cart does not push itself. I checked.',
  setUp: ['Give me a second. Tripod, cable, the other cable.', 'The model has not shown up.', 'You. You have a face and you are here. Stand on the tape.'],
  still: 'Look at the lens. No, the one I am holding.',
  done: ['Look at that. We do not even need to fix it in post.', 'Better than the model. Do not tell the model.'],
  chat: ['Ask me after. I am talking to a battery.', 'If the light moves, we move. The light is moving.'],
} as const;

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
export function nextCartDay(day: number): string { for (let i = 1; i <= 7; i++) { const d = (((day + i) % 7) + 7) % 7; if (d === 0 || d === 2 || d === 5) return DAYS[d]; } return DAYS[0]; }

/** The part of MissionSystem this job needs on top of the street jobs' part. */
export type ShootHost = JobHost & { start(id: string): boolean; notify(sig: MissionSignal): void; readonly story: { has(flag: string): boolean } };

export interface Obstacle { kind: 'bags' | 'barrier' | 'person'; at: Vec2; done: boolean; said: boolean; t: number; mesh: THREE.Mesh | null; ped: Pedestrian | null }

interface Run { id: string; again: boolean; phase: 'active' | 'failed' | 'shot'; step: number; t: number; obstacles: Obstacle[]; arrivedSent: boolean; waiting: boolean }

function tint(g: THREE.BufferGeometry, color: string): THREE.BufferGeometry {
  const c = new THREE.Color(color), n = g.getAttribute('position').count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return g;
}
/** a round bag has no index, a box has: all without one, or they will not merge */
const joined = (parts: THREE.BufferGeometry[]): THREE.BufferGeometry => {
  const flat = parts.map((p) => (p.index ? p.toNonIndexed() : p)), g = mergeGeometries(flat)!;
  for (const p of new Set([...parts, ...flat])) p.dispose();
  return g;
};
function bagsGeometry(): THREE.BufferGeometry {
  const spots: Array<[number, number, number, number]> = [[-0.45, 0, 0.3, 0.9], [0.05, 0.12, 0.36, 1], [0.5, -0.06, 0.28, 0.85], [-0.12, -0.3, 0.24, 1.1]];
  return joined(spots.flatMap(([x, z, r, tall], i) => [
    tint(new THREE.IcosahedronGeometry(r, 1).scale(1, tall, 1).translate(x, r * tall * 0.82, z), i % 2 ? '#141416' : '#1d1d20'),
    tint(new THREE.ConeGeometry(0.06, 0.14, 6).translate(x, r * tall * 1.78, z), '#26262a'),
  ]));
}
function barrierGeometry(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 8; i++) parts.push(tint(new THREE.BoxGeometry(0.2, 0.2, 0.05).translate(-0.7 + i * 0.2, 0.86, 0), i % 2 ? '#e8e4da' : '#e8681c'));
  for (let i = 0; i < 8; i++) parts.push(tint(new THREE.BoxGeometry(0.2, 0.14, 0.04).translate(-0.7 + i * 0.2, 0.5, 0), i % 2 ? '#e8681c' : '#e8e4da'));
  for (const x of [-0.68, 0.68]) for (const z of [-0.2, 0.2]) parts.push(tint(new THREE.BoxGeometry(0.06, 1.0, 0.06).rotateX(z > 0 ? -0.2 : 0.2).translate(x, 0.48, z * 0.55), '#3a3c40'));
  return joined(parts);
}
/** two strips of tape on the pavement */
function crossGeometry(): THREE.BufferGeometry {
  return joined([Math.PI / 4, -Math.PI / 4].map((a) => tint(new THREE.BoxGeometry(0.7, 0.006, 0.09).rotateY(a), '#f4d03a')));
}

export class ShootJob {
  run: Run | null = null;
  /** for tests and the report */
  readonly tally = { pitched: 0, taken: 0, done: 0, failed: 0, withdrawn: 0, pictures: 0 };
  /** draws the picture; swapped out by tests, which have no renderer */
  draw: (s: Shot) => HTMLCanvasElement | null = takePicture;
  private clock = 0;
  private seq = 0;
  private day = 0;
  private hour = 12;
  private player: Vec2 = { x: 0, z: 0 };
  private pitchedAt = -99;
  private shotDay = -1;
  private releaseAt = 0;
  private cross: THREE.Mesh | null = null;
  private screen: { mat: THREE.MeshBasicMaterial; was: THREE.Texture | null; tex: THREE.Texture } | null = null;
  private unprint: (() => void) | null = null;
  private mat: THREE.MeshStandardMaterial | null = null;
  private strangers: Pedestrian[] = [];
  /** what the job put down and has finished with: taken away once the player is well clear */
  private left: THREE.Mesh[] = [];

  constructor(private readonly f: Friends, private readonly m: ShootHost, private readonly bag: Bag | null) {
    bagItems.set(PRINT_ITEM, { label: 'Golden Hour print', desc: 'The print from the shoot, in your bag. Take it out and look at it.',
      has: () => (bag?.itemCount(PRINT_ITEM) ?? 0) > 0, open: () => holdUpPrint(PRINT_KEY) });
  }

  get active(): boolean { return this.run !== null; }
  /** the second time on: another wall, no errand */
  private get again(): boolean { return this.m.story.has(SHOOT_FLAG); }

  // ------------------------------------------------------------------ the offer

  /** A word with Berserker. True when the job answered. */
  talk(): boolean {
    const f = this.f.berserker;
    if (this.run) { this.m.say(SHOOT_WHO, SHOOT_LINES.chat[this.seq++ % 2]); return true; }
    if (f.doing !== 'cart' || !this.f.cart || !offerOpen(this.hour) || (this.shotDay === this.day && this.again) || this.m.isActive || this.m.isFailed) return false;
    if (this.clock - this.pitchedAt > 15) {
      this.pitchedAt = this.clock; this.tally.pitched++;
      this.m.say(SHOOT_WHO, this.again ? SHOOT_LINES.pitchAgain : SHOOT_LINES.pitch);
      return true;
    }
    return this.take();
  }

  private take(): boolean {
    const p = this.f.berserker.ped!, again = this.again, at = { x: p.body.pos.x, z: p.body.pos.z };
    const def = this.def(again, at);
    if (!this.m.addStreetJob(def)) return false;
    if (!this.m.start(def.id)) { this.m.removeStreetJob(def.id); return false; }
    this.clearScreen(); this.clearStage(true);
    this.pitchedAt = -99; this.tally.taken++; this.releaseAt = 0;      // no hand-back left over from the last one
    this.run = { id: def.id, again, phase: 'active', step: -1, t: 0, obstacles: [], arrivedSent: false, waiting: false };
    this.f.book();
    if (!again) { this.f.goTo(START); this.f.berserker.pace = PULL_SPEED; }
    return true;
  }

  private def(again: boolean, from: Vec2): MissionDef {
    const w = again ? WALLS.again : WALLS.first, who = SHOOT_WHO;
    const line = (...t: string[]): SubLine[] => t.map((text) => ({ who, text }));
    const errand: ObjectiveDef[] = again ? [] : [
      { kind: 'pickUp', at: DELI, radius: 2.4, presence: 'onFoot', items: ['the spare battery'], text: 'Fetch the spare battery from the deli at Kosciuszko and Throop', say: line(SHOOT_LINES.battery), doneMessage: 'One battery. The man at the counter says it has been charging since Tuesday.' },
      { kind: 'deliver', at: START, radius: 3.5, presence: 'onFoot', items: ['the spare battery'], text: 'Take the battery to the cart' },
    ];
    return {
      id: `street:golden:${this.seq++}`, tag: 'side', title: 'Golden Hour', giverPoi: 'street', giver: from, triggerRadius: 2.4,
      street: { prompt: 'Help with the shoot' }, blurb: 'A cart of screens, a brick wall and a sun with other plans.', deadlineHour: SUNSET, setFlags: [SHOOT_FLAG],
      objectives: [
        ...errand,
        // nothing is bought: the job says so when the cart is at the wall
        { kind: 'buy', shop: 'golden', items: ['golden.arrived'], at: w.at, radius: 1.5, text: 'Walk ahead of the cart to the brick wall. Clear the way', say: line(SHOOT_LINES.off), doneMessage: 'The cart is parked. The squeak is not.' },
        { kind: 'goTo', at: w.cross, radius: 0.8, presence: 'onFoot', text: 'Stand on the tape cross', say: line(...SHOOT_LINES.setUp) },
        { kind: 'holdSpeedBelow', kmh: 1, seconds: 3, at: w.cross, radius: 0.9, text: 'Hold still', say: line(SHOOT_LINES.still) },
      ],
      failJoke: { clockUp: `Light's gone. We go again ${nextCartDay(this.day)}.` },
      reward: again ? { cash: 80, message: 'Cash, out of the lens bag, and a print for yours.' } : { cash: 120, message: 'Cash, counted twice, and a print for your bag.' },
    };
  }

  // ------------------------------------------------------------------ every frame

  update(dt: number, s: { pos: Vec2; hour: number }, day: number): void {
    this.clock += dt; this.player = s.pos; this.hour = s.hour; this.day = day;
    if (this.screen && this.screen.mat !== this.f.cart?.screen) this.clearScreen();      // that cart is gone, or it is another one
    if (this.releaseAt && (this.clock > this.releaseAt || this.far(20))) { this.releaseAt = 0; this.f.release(); }
    for (const o of this.run?.obstacles ?? []) this.slide(o, dt);
    this.tidy();
    const r = this.run;
    if (!r) return;
    const st = this.m.statusOf(r.id);
    if (st === 'complete') { this.finish(r); return; }
    if (st === 'failed') {
      if (r.phase !== 'failed') { r.phase = 'failed'; r.t = this.clock + 5; this.tally.failed++; this.f.halt(true); this.m.say(SHOOT_WHO, `Light's gone. We go again ${nextCartDay(day)}.`); }
      else if (this.clock > r.t) this.end();
      return;
    }
    // given up, a load, the man gone, or a retry after sunset
    if (st !== 'active' || !this.f.berserker.ped || !this.f.cart || s.hour >= SUNSET) { this.tally.withdrawn++; this.end(); return; }
    r.phase = 'active';
    const step = this.m.objectiveIndex + (r.again ? 2 : 0);
    if (step !== r.step) this.enter(r, step);
    if (step === 2) this.pull(r);
  }

  private enter(r: Run, step: number): void {
    r.step = step;
    const w = r.again ? WALLS.again : WALLS.first, f = this.f.berserker;
    if (step === 2) {
      this.f.goTo(w.way); f.pace = PULL_SPEED; r.arrivedSent = false;
      r.obstacles = w.obstacles.map(([kind, z]) => this.obstacle(kind, z));
    }
    if (step === 3) { this.tape(w.cross); f.ped?.react('nod', this.player); }
  }

  /** he pulls: stops short of whatever is in the way and says so, waits when left behind */
  private pull(r: Run): void {
    const p = this.f.berserker.ped!.body.pos;
    if (this.f.arrived) { if (!r.arrivedSent) { r.arrivedSent = true; this.m.notify({ type: 'shop:bought', recordId: 'golden.arrived', shop: 'golden' }); } return; }
    let stop = false;
    for (const o of r.obstacles) {
      if (o.done) continue;
      if (o.kind !== 'person' && hyp(this.player.x - o.at.x, this.player.z - o.at.z) < 0.95) { this.solve(o); continue; }
      if (hyp(p.x - o.at.x, p.z - o.at.z) < STOP_SHORT) {
        stop = true;
        if (!o.said) { o.said = true; this.m.say(SHOOT_WHO, SHOOT_LINES[o.kind]); }
      }
    }
    const away = this.far(WAIT_AT);
    if (away && !r.waiting) this.m.say(SHOOT_WHO, SHOOT_LINES.wait);
    r.waiting = away;
    this.f.halt(stop || away);
  }

  private far(d: number): boolean { const p = this.f.berserker.ped; return !!p && hyp(p.body.pos.x - this.player.x, p.body.pos.z - this.player.z) > d; }

  // ------------------------------------------------------------------ what is in the way

  private material(): THREE.MeshStandardMaterial { return this.mat ??= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75 }); }

  private prop(geo: THREE.BufferGeometry, at: Vec2, name: string): THREE.Mesh {
    const m = new THREE.Mesh(geo, this.material());
    m.name = name; m.castShadow = true; m.receiveShadow = true;
    m.position.set(at.x, groundAt(at.x, at.z), at.z);
    this.f.scene?.add(m);
    return m;
  }

  /** on the way he will really walk, at that distance down the street */
  private obstacle(kind: Obstacle['kind'], z: number): Obstacle {
    const path = this.f.berserker.path;
    let on: Vec2 = { x: 9.3, z };      // the last time the way passes that far down the street (not the walk to where he starts)
    for (let i = 1; i < path.length; i++) if ((path[i].z - z) * (path[i - 1].z - z) <= 0) on = path[i];
    const o: Obstacle = { kind, at: { x: on.x, z }, done: false, said: false, t: 0, mesh: null, ped: null };
    if (kind === 'bags') o.mesh = this.prop(bagsGeometry(), o.at, 'shootBags');
    else if (kind === 'barrier') o.mesh = this.prop(barrierGeometry(), o.at, 'shootBarrier');
    else {
      const p = this.f.host.add(o.at, '');
      p.holdAt(o.at.x, o.at.z, headingTo(0, -1));
      p.script = { x: o.at.x, z: o.at.z, speed: 1.3, face: headingTo(0, -1) };
      p.dodge = () => p.react('nod', null);      // nobody can spoil the job by hurting them
      o.ped = p; this.strangers.push(p);
    }
    return o;
  }

  private solve(o: Obstacle): void {
    o.done = true;
    if (o.ped?.script) {
      o.ped.script.x = o.at.x - 1.7; o.ped.script.face = headingTo(1, 0);
      this.m.say('Passer-by', SHOOT_LINES.moved);
    }
  }

  /** kicked or shoved: over to the kerb in half a second */
  private slide(o: Obstacle, dt: number): void {
    if (!o.done || !o.mesh || o.t >= 1) return;
    o.t = Math.min(1, o.t + dt * 2);
    const k = 1 - (1 - o.t) * (1 - o.t);
    o.mesh.position.x = o.at.x - 1.8 * k;
    o.mesh.position.y = groundAt(o.mesh.position.x, o.at.z) + Math.sin(k * Math.PI) * (o.kind === 'bags' ? 0.25 : 0);
    o.mesh.rotation.y = k * (o.kind === 'bags' ? 0.9 : 1.4);
  }

  /** The action key by somebody standing in the way. */
  talkStranger(pos: Vec2): boolean {
    const o = this.run?.obstacles.find((q) => q.ped && !q.done && hyp(q.ped.body.pos.x - pos.x, q.ped.body.pos.z - pos.z) < 2.4);
    if (!o) return false;
    o.ped!.react('nod', pos);
    this.solve(o);
    return true;
  }

  private tape(at: Vec2): void {
    this.cross ??= this.prop(crossGeometry(), at, 'shootCross');
    this.cross.position.set(at.x, groundAt(at.x, at.z) + 0.008, at.z);
  }

  // ------------------------------------------------------------------ the picture, and the end

  private finish(r: Run): void {
    const w = r.again ? WALLS.again : WALLS.first;
    this.tally.done++; this.shotDay = this.day;
    const picture = this.picture(w);
    this.unprint?.(); this.unprint = showPrint(picture);
    if (this.bag && this.bag.itemCount(PRINT_ITEM) === 0) this.bag.giveItem(PRINT_ITEM);
    this.m.say(SHOOT_WHO, SHOOT_LINES.done[r.again ? 1 : 0]);
    this.m.removeStreetJob(r.id);
    this.clearStage(false);
    this.run = null;
    this.releaseAt = this.clock + 45;      // he stays by the wall for a look at the screens
  }

  private picture(w: typeof WALLS.first | typeof WALLS.again): HTMLCanvasElement | null {
    const scene = this.f.scene as THREE.Scene | undefined, renderer = this.f.renderer, cart = this.f.cart;
    if (!scene) return null;
    let player: THREE.Object3D | null = null, best = 0.35;
    const people = new Set(this.f.host.peds().map((p) => p.object3D));
    for (const o of scene.children) {
      const d = hyp(o.position.x - this.player.x, o.position.z - this.player.z);
      if (d < best && (o as THREE.Group).isGroup && o.children.length && !people.has(o as THREE.Group)) { best = d; player = o; }
    }
    const hide = scene.children.filter((o) => o.name === 'mission-markers');
    const canvas = this.draw({ renderer: renderer!, scene, like: this.f.camera, lens: w.lens, subject: this.player, player, hide });
    if (!canvas) return null;
    this.tally.pictures++;
    this.keepPrint(canvas);
    if (cart) {
      const tex = new THREE.CanvasTexture(canvas); tex.colorSpace = THREE.SRGBColorSpace;
      this.clearScreen();
      this.screen = { mat: cart.screen, was: cart.screen.map, tex };
      cart.screen.map = tex; cart.screen.needsUpdate = true;
    }
    return canvas;
  }

  /** a small copy for the bag; a full or blocked storage just means no copy */
  private keepPrint(c: HTMLCanvasElement): void {
    try {
      const small = document.createElement('canvas'); small.width = 384; small.height = 240;
      small.getContext('2d')?.drawImage(c, 0, 0, 384, 240);
      localStorage.setItem(PRINT_KEY, small.toDataURL('image/jpeg', 0.82));
    } catch { /* quota, blocked, or no canvas */ }
  }

  private clearScreen(): void {
    const s = this.screen;
    if (!s) return;
    this.screen = null;
    s.mat.map = s.was; s.mat.needsUpdate = true; s.tex.dispose();
  }

  /** puts away what is on the pavement: `now` at once, else it stays until nobody is near (never a pop) */
  private clearStage(now: boolean): void {
    for (const o of this.run?.obstacles ?? []) if (o.mesh) this.left.push(o.mesh);
    if (this.cross) this.left.push(this.cross);
    this.cross = null;
    if (now) for (const m of this.left.splice(0)) this.removeMesh(m);
  }

  private removeMesh(m: THREE.Mesh): void { m.removeFromParent(); m.geometry.dispose(); }

  /** people and things put in the way are taken off again once the player is well clear of them */
  private tidy(): void {
    const near = (x: number, z: number): boolean => hyp(x - this.player.x, z - this.player.z) < 45;
    for (let i = this.strangers.length - 1; i >= 0; i--) {
      const p = this.strangers[i];
      if (this.run?.obstacles.some((o) => o.ped === p) || near(p.body.pos.x, p.body.pos.z)) continue;
      this.strangers.splice(i, 1); this.removeStranger(p);
    }
    for (let i = this.left.length - 1; i >= 0; i--) if (!near(this.left[i].position.x, this.left[i].position.z)) this.removeMesh(this.left.splice(i, 1)[0]);
  }

  private removeStranger(p: Pedestrian): void { if (this.f.host.peds().includes(p)) { p.dodge = null; p.script = null; this.f.host.remove(p); } }

  /** failed or withdrawn */
  private end(): void {
    const r = this.run;
    if (!r) return;
    this.clearStage(false);
    this.run = null;
    this.m.removeStreetJob(r.id);
    this.f.release();
  }

  dispose(): void {
    bagItems.delete(PRINT_ITEM);
    this.end();
    this.clearStage(true); this.clearScreen();
    for (const p of this.strangers) this.removeStranger(p);
    this.strangers = [];
    this.unprint?.(); this.unprint = null;
    this.mat?.dispose(); this.mat = null;
  }
}
