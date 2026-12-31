/**
 * NPCLIFE: street people with a group they belong to, a thing they are doing, things they say and a memory of the player.
 * Docs and the design: docs/swarm/tasks/NPCLIFE.md. Off unless `NPC_LIFE_ON` (index.ts); TrafficSystem builds one when it is on.
 *
 * One pass every TICK seconds over the pedestrians within RADIUS of the player (the rest are not touched, so the cost is bounded
 * by the crowd round the player). A person walks the sidewalk graph to a real place by `Pedestrian.npcRoute`, steps to a standing
 * spot with `Pedestrian.npcStand` (off the walking line, in front of a door or a stoop, never in a doorway) and goes back to the line
 * when the time is up. Groups (a stoop, a corner, a queue) recruit friendly neighbours so they really form; everything ends by a
 * clock, and a person who is hit, frightened, grabbed by a fight or knocked down is dropped from their objective at once.
 */
import { PEDS_TOGETHER } from '@/game/company';
import type * as THREE from 'three';
import type { Vec2 } from '@/core/Math2';
import { hyp } from '@/core/Math2';
import type { EventBus } from '@/core/Events';
import { Rng } from '@/core/Rng';
import { Pedestrian } from '@/entities/Pedestrian';
import { groundAt } from '@/world/Ground';
import type { Graph, Lot } from '@/world/types';
import { voiceFor } from '@/game/pedBarks';
import { setAllyProvider } from '@/game/combat/brawl';
import { ADULT_ONLY_OBJECTIVES, AFFILIATIONS, friendly, objectivesFor, pickAffiliation } from './affiliations';
import { StreetJobs, type JobHost } from './jobs';
import { BAKED_FALLBACK, LINES, THANKS } from './lines';
import { MIND_CAPS, mindWeights, paceOf, temperOf, type Temper } from './minds';
import { DOOR_OUT, headingTo, NpcPlaces, type Anchor, type Place, type PlaceKind } from './places';
import { NpcProps, type Prop } from './props';
import type { AffId, Memory, Mood, NpcMemory, ObjId, Slot } from './types';
import type { Bag, McBibbimsRegular } from './mcbibbims';
import type { Crowd } from './crowd/crowd';
import type { Friends } from './friends';
import type { TacoTruck, TacoWallet } from './tacoTruck';
import type { Ambulance } from './ambulance';
import type { Asker } from './asker';
import type { SideJobs, Wallet } from '@/game/sidejobs/system';

export const TICK = 0.25;
/** only people within this range of the player are run */
export const RADIUS = 70;
const SAY_RANGE = 18;
const SAY_GAP = 2.2;
const TALK_REACH = 2.6;
const MEM_HALF = 150;

export interface NpcKnowledge {
  landmarks: Array<{ name: string; kind: string; x: number; z: number }>;
  /** people who give missions: { name, x, z } */
  givers: Array<{ name: string; x: number; z: number }>;
}

export interface NpcOptions {
  events: EventBus;
  sidewalks: Graph;
  lots: readonly Lot[];
  knowledge?: NpcKnowledge;
  /** NPCMIND. Where the carried things are drawn (none without it) */
  scene?: THREE.Object3D;
  /** take a person's body off the street and put it back (they went into a shop) */
  solid?: (p: Pedestrian, on: boolean) => void;
  /** ids of the sidewalk nodes at the ends of crosswalks */
  crosswalkIds?: ReadonlySet<string>;
  /** the edges that cross a street, `${from}>${to}`: somebody cast for a job is sent no way that takes one */
  crossings?: ReadonlyMap<string, unknown>;
  /** phones: a short range, few props, a handful of people with something to do */
  lite?: boolean;
  /** doors the player uses: nobody stands about, sells or queues in front of them */
  keepClear?: readonly Vec2[];
  /** bus stops (kerb points) */
  stops?: readonly Vec2[];
}

type Phase = 'idle' | 'going' | 'standing' | 'inside';
interface Gathering {
  id: number; kind: 'stoopGroup' | 'cornerGroup' | 'queue' | 'argue'; place: Place; members: Npc[]; cap: number; endAt: number; nextTalk: number; nextAdvance: number; turn?: number; topic?: number;
  /** the clock of the first arrival: the group's time on the pavement counts from there, not from the plan */
  started: boolean;
}
export interface Npc {
  ped: Pedestrian; aff: AffId; rng: Rng; block: string; mood: Mood;
  phase: Phase; obj: ObjId | null; until: number;
  place: Place | null; anchor: Anchor | null; next: Map<string, string>; deadline: number; hold: number; phone: boolean; slotK: number;
  gather: Gathering | null; mem: NpcMemory[]; talks: number; lastTalk: number; lastSay: number; dog: Prop | null; prop: Prop | null; temper: Temper; old: boolean; hurryTill: number; bagTill: number; metAt: number; copsAt: number; job: boolean; standAt: number; grudge: number;
}

export type Attitude = 'warm' | 'neutral' | 'wary' | 'hostile';
export type Topic = 'hello' | 'directions' | 'rumour' | 'complaint' | 'wary' | 'remember';
export interface TalkResult {
  pedId: string; pos: Vec2; label: string; topic: Topic; lines: string[]; attitude: Attitude;
  /** a place the person points at (a landmark or a mission giver), for the map or a waypoint */
  pointsAt?: { name: string; x: number; z: number };
}

const compass = (dx: number, dz: number): string => {
  const a = Math.atan2(-dz, dx) * 180 / Math.PI; // east 0, north 90 (z points south)
  const names = ['east', 'north-east', 'north', 'north-west', 'west', 'south-west', 'south', 'south-east'];
  return names[((Math.round(a / 45) % 8) + 8) % 8];
};
const MINOR_RUMOUR_KINDS = new Set(['park', 'playground', 'school', 'library', 'pool', 'garden', 'plaza', 'market']);

export class NpcLife {
  readonly places: NpcPlaces;
  /** counters for the sim and the debug overlay */
  readonly stats = { ticks: 0, updated: 0, lastMs: 0, totalMs: 0, groups: 0, queues: 0, standing: 0, going: 0, dogs: 0, said: 0, greeted: 0, inside: 0 };
  /** NPCMIND: how often each thing was really done (counted when it is seen to happen, not when planned) */
  readonly did: Record<string, number> = {};
  /** where a line goes when the host shows captions (main.ts); without it lines go out as barks, which the browser's own voice may read */
  onLine: ((who: string, text: string, p: Pedestrian) => void) | null = null;
  readonly props: NpcProps | null;
  private readonly radius: number;
  private stars = 0;
  private readonly peopleCap: number;
  private readonly npcs = new Map<string, Npc>();
  private readonly rng = new Rng(Rng.hash('npclife'));
  private readonly rep = new Map<AffId, number>();
  private readonly seen = new Map<string, number>();
  private readonly recent: string[] = [];
  private readonly gatherings: Gathering[] = [];
  private gSeq = 0;
  private clock = 0;
  private acc = 0;
  private hour = 12;
  private raining = false;
  private player: Vec2 = { x: 0, z: 0 };
  private lastSay = -99;
  private nextAmbient = 8;
  private near: Pedestrian[] = [];
  private readonly offs: Array<() => void> = [];
  private knowledge: NpcKnowledge;

  constructor(private readonly o: NpcOptions) {
    this.places = new NpcPlaces(o.lots, o.sidewalks, o.keepClear);
    this.props = o.scene ? new NpcProps(o.scene, o.lite ? 4 : 14) : null;
    this.radius = o.lite ? 40 : RADIUS; this.peopleCap = o.lite ? 6 : 60;
    this.knowledge = o.knowledge ?? { landmarks: [], givers: [] };
    Pedestrian.npcEvent = (p, kind) => this.note(p.id, kind);
    setAllyProvider((v) => (v instanceof Pedestrian ? this.alliesOf(v) : []));
    this.offs.push(
      o.events.on('pedHit', (e) => this.onHit(e.id, e.down)),
    );
  }

  // ------------------------------------------------------------------ the host's side (main.ts)

  /** NPCMIND: street jobs, once the host hands over the missions. */
  jobs: StreetJobs | null = null;
  /** MCBIBBIMS: the one named regular, only in a build with `MCBIBBIMS_ON` (loader.ts). He is run from `host`, never as one of the crowd. */
  cameo: McBibbimsRegular | null = null;
  /** CROWD: only in a build with `CROWD_ON` (loader.ts). Their people are `Pedestrian.regular`: never run as one of the crowd. */
  crowd: Crowd | null = null;
  /** FRIENDS1: two more named regulars, only in a build with `FRIENDS_ON` (loader.ts). */
  friends: Friends | null = null;
  taco: TacoTruck | null = null;
  ambulance: Ambulance | null = null;
  asker: Asker | null = null;
  /** SIDEJOBS: the ambulance and taxi jobs, only in a build with `SIDEJOBS_ON` (loader.ts). */
  sideJobs: SideJobs | null = null;
  /** Lines become captions in the mission subtitle bar, and people start asking for favours. */
  connect(missions: JobHost, bag?: Bag): void { this.sideJobs?.connect(missions as unknown as Parameters<SideJobs['connect']>[0], (bag as unknown as Wallet) ?? null); this.onLine = (who, text) => { if (!missions.isActive) missions.say(who, text); }; this.jobs = new StreetJobs(this, missions); this.cameo?.connect(missions, bag); this.crowd?.connect(missions, bag); this.asker?.connect(missions, bag); this.friends?.connect(missions, bag); if (this.ambulance) this.ambulance.onSay = (who, text) => { if (!missions.isActive) missions.say(who, text); }; if (this.taco) { const w = bag as Partial<TacoWallet> | undefined; this.taco.wallet = w?.spend ? (w as TacoWallet) : null; this.taco.onSay = (who, text) => { if (!missions.isActive) missions.say(who, text); }; } }
  /** Once a frame after the missions: what the street has to know about the player and the weather. */
  host(dt: number, s: { pos: Vec2; inVehicle: boolean; hour: number; stars: number; raining: boolean; blocked: boolean; day?: number }): void {
    this.setStars(s.stars); if (s.raining !== this.raining) this.setRain(s.raining);
    this.jobs?.update(dt, s.pos, s.inVehicle, s.hour, s.blocked || !!this.sideJobs?.active);
    this.sideJobs?.update(dt, s);
    this.cameo?.update(dt, s);
    this.crowd?.update(dt, s);
    this.friends?.update(dt, s);
    this.taco?.update(dt, s);
    this.ambulance?.update(dt, s.day ?? 0);
    this.asker?.update(dt, s);
  }
  /** The action key on foot with nothing else to do: talk to whoever stands in front. True when somebody answered (their lines go to the captions). */
  talk(pos: Vec2, heading: number): boolean { if (this.asker?.answer(pos) || this.taco?.talk(pos) || this.cameo?.talk(pos, heading) || this.friends?.talk(pos, heading) || this.crowd?.talk(pos, heading) || this.asker?.talk(pos, heading)) return true; const t = this.talkTo(pos, heading); if (t && this.onLine && t.lines[1]) { const p = this.npcs.get(t.pedId)?.ped; if (p) this.onLine(t.label, t.lines.slice(1).join(' '), p); } return !!t; }

  setHour(h: number): void { this.hour = ((h % 24) + 24) % 24; }
  setRain(on: boolean): void { if (on && !this.raining) for (const n of this.npcs.values()) if (n.phase === 'idle') n.until = Math.min(n.until, this.clock + n.rng.range(0.5, 5)); this.raining = on; }
  /** the player's wanted stars: people round him act on it */
  setStars(n: number): void { this.stars = n; }
  setKnowledge(k: NpcKnowledge): void { this.knowledge = k; }
  get count(): number { return this.npcs.size; }
  affiliationOf(p: Pedestrian): AffId | null { return this.npcs.get(p.id)?.aff ?? null; }
  objectiveOf(p: Pedestrian): ObjId | null { return this.npcs.get(p.id)?.obj ?? null; }

  dispose(): void {
    this.cameo?.dispose(); this.cameo = null;
    this.crowd?.dispose(); this.crowd = null;
    this.friends?.dispose(); this.friends = null;
    this.taco?.dispose(); this.taco = null;
    this.ambulance?.dispose(); this.ambulance = null;
    this.asker?.dispose(); this.asker = null;
    this.sideJobs?.dispose(); this.sideJobs = null;
    this.jobs?.dispose(); this.jobs = null;
    for (const o of this.offs) o();
    this.offs.length = 0;
    for (const n of this.npcs.values()) this.release(n, false);
    this.npcs.clear();
    this.props?.dispose();
    if (Pedestrian.npcEvent) Pedestrian.npcEvent = null;
    setAllyProvider(null);
  }

  // ------------------------------------------------------------------ the frame

  /** Called every frame with the full pedestrian list; does its work every TICK seconds. */
  update(dt: number, peds: readonly Pedestrian[], player: Vec2): void {
    this.clock += dt;
    this.player = player;
    this.props?.update(dt, player);
    this.acc += dt;
    if (this.acc < TICK) return;
    this.acc = 0;
    const t0 = typeof performance !== 'undefined' ? performance.now() : 0;
    this.places.sync();
    if (this.props && this.o.stops?.length && this.stats.ticks % 8 === 0) this.standPoles(player);
    const near = this.near; near.length = 0;
    for (let i = 0; i < peds.length; i++) { const p = peds[i]; if (!p.unhurtable && !p.regular && hyp(p.body.pos.x - player.x, p.body.pos.z - player.z) <= this.radius) near.push(p); }
    if (near.length > this.peopleCap) { const d = (p: Pedestrian): number => hyp(p.body.pos.x - player.x, p.body.pos.z - player.z); near.sort((a, b) => d(a) - d(b)); near.length = this.peopleCap; }
    // forget people who left the list (removed or recycled)
    if (this.stats.ticks % 20 === 0) {
      const live = new Set<string>(); for (const p of peds) live.add(p.id);
      for (const [id, n] of this.npcs) if (!live.has(id)) { this.release(n, false); this.npcs.delete(id); }
    }
    let standing = 0, going = 0, dogs = 0;
    for (const p of near) {
      let n = this.npcs.get(p.id);
      if (!n) { n = this.assign(p); this.npcs.set(p.id, n); }
      this.step(n);
      if (n.phase === 'standing') standing++; else if (n.phase === 'going') going++;
      if (n.dog) dogs++;
    }
    // people on their way to a place or standing at one keep being run when they walk past the radius (places lie up to 90 m away)
    if (this.npcs.size > near.length) {
      const inNear = new Set<string>(); for (const p of near) inNear.add(p.id);
      for (const [id, n] of this.npcs) {
        if (inNear.has(id) || n.phase === 'idle') continue;
        if (hyp(n.ped.body.pos.x - player.x, n.ped.body.pos.z - player.z) > RADIUS * 2.5 && !n.job) { this.drop(n, 20); continue; }
        this.step(n);
        if (n.phase === 'standing') standing++; else if (n.phase === 'going') going++;
      }
    }
    this.stepGatherings();
    this.greetings();
    this.ambient();
    this.stats.ticks++; this.stats.updated = near.length; this.stats.standing = standing; this.stats.going = going; this.stats.dogs = dogs;
    this.stats.groups = this.gatherings.length; this.stats.queues = this.gatherings.filter((g) => g.kind === 'queue').length;
    if (t0) { const ms = performance.now() - t0; this.stats.lastMs = ms; this.stats.totalMs += ms; }
  }

  // ------------------------------------------------------------------ assigning people

  private assign(p: Pedestrian): Npc {
    const rng = new Rng(Rng.hash(`${p.id}:npc`));
    const age = p.person?.age ?? 'adult';
    const aff = pickAffiliation(rng.next(), age);
    const bx = Math.floor(p.body.pos.x / 120), bz = Math.floor(p.body.pos.z / 120);
    const n: Npc = {
      ped: p, aff, rng, block: `${bx},${bz}`, mood: (['easy', 'busy', 'sour', 'wary'] as const)[Math.min(3, Math.floor(rng.next() * rng.next() * 4))],
      phase: 'idle', obj: null, until: this.clock + rng.range(1, 12), place: null, anchor: null, next: new Map(), deadline: 0, hold: 0, phone: false, slotK: 0,
      gather: null, mem: [], talks: 0, lastTalk: -99, lastSay: -99, dog: null, standAt: 0, grudge: -99,
      prop: null, temper: temperOf(p.id), old: age === 'old', hurryTill: 0, bagTill: 0, metAt: -99, copsAt: -99, job: false,
    };
    if (aff === 'dogwalker') n.dog = this.giveDog(n);
    return n;
  }

  private giveDog(n: Npc): Prop | null { return this.props && this.props.countOf('dog') < 4 ? this.props.add('dog', n.ped, Math.floor(n.rng.next() * 1000)) : null; }
  private saw(what: string): void { this.did[what] = (this.did[what] ?? 0) + 1; }
  /** The table stands still beside its vendor, long side along the shop front, between them and the door, pulled back towards the wall. */
  private tableSpot(n: Npc): { x: number; y: number; z: number; spin: number } | null {
    const pl = n.place, b = n.ped.body.pos;
    if (!pl) return null;
    const o = pl.outward, a = pl.along;
    return { x: b.x - a.x * 1.2 - o.x * 0.3, y: n.ped.object3D.position.y, z: b.z - a.z * 1.2 - o.z * 0.3, spin: headingTo(o.x, o.z) };
  }
  private hold(n: Npc, kind: 'bag' | 'phone' | 'table'): boolean { this.letGo(n); n.prop = this.props?.add(kind, n.ped, Math.floor(n.rng.next() * 1000), kind === 'table' ? this.tableSpot(n) : null) ?? null; if (kind === 'bag') n.ped.npcCarry(true); return !!n.prop; }
  private letGo(n: Npc): void { if (n.prop) { if (n.prop.kind === 'bag') n.ped.npcCarry(false); this.props?.remove(n.prop); n.prop = null; } n.bagTill = 0; }
  /** Into a shop (or the player's car) and out of it again. */
  private inside(n: Npc, on: boolean): void { if (n.ped.npcInside === on) return; n.ped.setNpcInside(on); this.o.solid?.(n.ped, !on); }
  /** TrafficSystem takes this person off the street for good. */
  forget(p: Pedestrian): void { const n = this.npcs.get(p.id); if (!n) return; if (n.gather) this.leave(n); this.release(n, false); this.npcs.delete(p.id); }

  // ------------------------------------------------------------------ the objective machine

  private free(p: Pedestrian): boolean { return p.state === 'walking' && p.isFree && !p.npcStanding && !p.isTalking; }

  private step(n: Npc): void {
    const p = n.ped;
    if (p.state === 'down' || p.state === 'fleeing' || p.special) { if (n.phase !== 'idle') this.drop(n, 8); if (p.state === 'down' && n.prop) this.letGo(n); return; }
    this.mind(n);
    if (n.phase === 'inside') { if (!n.job && this.clock >= n.until) this.comeOut(n); return; }
    // somebody walking in a pair or a threesome has a life of their own too: now and then one says goodbye and goes about it
    if (n.phase === 'idle' && this.clock >= n.until && p.groupLeader && !p.isMinor) { if (n.rng.chance(PEDS_TOGETHER ? 0.08 : 0.35) && p.npcLeaveGroup()) { p.react('wave', p.body.pos); this.saw('said goodbye'); n.until = this.clock + 1.5; } else n.until = this.clock + n.rng.range(20, 45); return; }
    if (n.phase === 'idle') { if (this.clock >= n.until && this.free(p)) this.choose(n); return; }
    if (n.phase === 'going') { this.stepGoing(n); return; }
    if (n.obj === 'errand' && p.npcHolding && !n.job) { this.inside(n, true); n.phase = 'inside'; n.until = this.clock + n.rng.range(7, 18); return; }
    if (n.phase === 'standing' && p.npcHolding && n.prop === null && n.obj === 'vend') { if (this.hold(n, 'table')) this.saw('vend'); }
    // standing: done when the person is back on the line (the stand ends by its own hold time)
    if (!p.npcStanding) { this.drop(n, n.rng.range(8, 30)); return; }
    if (this.clock > n.standAt + n.hold + 25) { p.npcRelease(); this.drop(n, 10); }
  }

  private choose(n: Npc): void {
    const age = n.ped.person?.age ?? 'adult';
    const minor = age === 'kid' || age === 'teen';
    // rain first: most people look for a doorway, some just walk faster, a few refuse to notice
    if (this.raining && n.temper !== 'proud' && n.rng.next() < 0.65) {
      n.obj = 'shelter'; n.hurryTill = this.clock + 25;
      const f = this.findPlace(n, ['shop', 'stoop', 'church'], 4, 45, true);
      if (f) { this.start(n, f, n.rng.range(25, 50), n.rng.chance(0.3), Math.floor(n.rng.next() * 3), 45); return; }
    }
    const opts = objectivesFor(n.aff, this.hour).filter((o) => !(minor && ADULT_ONLY_OBJECTIVES.has(o.obj)));
    if (!minor) for (const w of mindWeights(n.aff, n.temper, n.old, this.hour, !!this.o.stops?.length)) if (this.running(w.obj) < (MIND_CAPS[w.obj] ?? 9)) opts.push(w);
    let total = 0; for (const o of opts) total += o.weight;
    let x = n.rng.next() * total, obj: ObjId = 'wander';
    for (const o of opts) { if ((x -= o.weight) < 0) { obj = o.obj; break; } }
    n.obj = obj;
    if (obj === 'late') { n.hurryTill = this.clock + n.rng.range(25, 45); n.until = n.hurryTill; this.saw('late'); this.say(n, 'lateLine'); return; }
    if (obj === 'wander' || obj === 'dogWalk') { if (obj === 'dogWalk') { n.dog ??= this.giveDog(n); if (n.dog) this.saw('dogWalk'); } n.until = this.clock + n.rng.range(15, 40); return; }
    const ok = obj === 'queue' || obj === 'stoopGroup' || obj === 'cornerGroup' || obj === 'argue' ? this.planGroup(n, obj) : obj === 'busStop' ? this.planBus(n) : this.planSolo(n, obj);
    if (!ok) { n.obj = null; n.until = this.clock + n.rng.range(8, 20); }
  }

  private kindsFor(n: Npc, obj: ObjId): PlaceKind[] {
    if (obj === 'deliver' || obj === 'greet') return ['stoop'];
    if (obj === 'errand' || obj === 'vend') return ['shop'];
    if (obj === 'argue' || obj === 'filmSelf') return ['stoop', 'shop'];
    if (obj === 'queue') return n.aff === 'church' ? ['church', 'shop'] : ['shop'];
    if (obj === 'stoopGroup') return ['stoop'];
    if (obj === 'cornerGroup') return n.aff === 'church' ? ['church', 'shop'] : ['shop', 'stoop'];
    if (n.aff === 'church') return ['church', 'shop'];
    if (n.aff === 'vendor' || n.aff === 'shop' || n.aff === 'driver') return ['shop'];
    if (n.aff === 'resident' || n.aff === 'stoop') return ['stoop'];
    return ['shop', 'stoop'];
  }

  /** A reachable place for this person: within 20..100 m, an edge passes it, and a graph path to that edge exists. */
  private findPlace(n: Npc, kinds: PlaceKind[], minD = 20, maxD = 100, nearest = false, maxLen = Infinity, direct = false): { place: Place; anchor: Anchor; next: Map<string, string>; len: number } | null {
    const p = n.ped, from = p.targetNodeId;
    if (!from) return null;
    const c = this.places.near(p.body.pos, minD, maxD, kinds);
    if (nearest) c.sort((a, b) => hyp(b.centre.x - p.body.pos.x, b.centre.z - p.body.pos.z) - hyp(a.centre.x - p.body.pos.x, a.centre.z - p.body.pos.z));
    for (let tries = 0; tries < 8 && c.length; tries++) {
      const i = nearest ? c.length - 1 : Math.floor(n.rng.next() * c.length), place = c.splice(i, 1)[0];
      const anchor = this.places.anchorOf(place);
      if (!anchor || (n.obj === 'vend' && anchor.lateral < 1)) continue; // a table needs its depth clear of the walking line
      const r = this.reach(from, anchor, direct);
      if (r && r.len <= maxLen) return { place, ...r };
    }
    return null;
  }

  /** The way onto a place's stretch of pavement from whichever end is nearer (coming at it from the far end meant walking past it and back). */
  private reach(from: string, an: Anchor, direct = false): { anchor: Anchor; next: Map<string, string>; len: number } | null {
    let best: { anchor: Anchor; next: Map<string, string>; len: number } | null = null;
    for (const anchor of [an, { a: an.b, b: an.a, p0: an.p0, lateral: an.lateral }]) {
      const next = this.pathTo(from, anchor.a, anchor.b, direct);
      if (!next) continue;
      let len = 0, at = from;
      const N = this.o.sidewalks.nodes;
      for (let i = 0; i < 700 && at !== anchor.a; i++) { const to = next.get(at)!; len += hyp(N[to].pos.x - N[at].pos.x, N[to].pos.z - N[at].pos.z); at = to; }
      len += hyp(an.p0.x - N[anchor.a].pos.x, an.p0.z - N[anchor.a].pos.z);
      if (!best || len < best.len) best = { anchor, next, len };
    }
    return best;
  }

  /** Breadth-first path along outgoing sidewalk edges; returns next-hop by node (and the last hop a -> b); null if none within the cap. */
  private pathTo(from: string, a: string, b: string, direct = false): Map<string, string> | null {
    const g = this.o.sidewalks, cross = direct ? this.o.crossings : undefined;
    if (cross?.has(`${a}>${b}`)) return null;
    const adjB = g.adjacency[a];
    if (!adjB || !adjB.some((ei) => g.edges[ei].to === b)) return null;
    const prev = new Map<string, string>([[from, '']]);
    const q: string[] = [from];
    let found = from === a;
    for (let qi = 0; qi < q.length && qi < 700 && !found; qi++) {
      const u = q[qi], adj = g.adjacency[u];
      if (!adj) continue;
      for (const ei of adj) {
        const v = g.edges[ei].to;
        if (prev.has(v) || cross?.has(`${u}>${v}`)) continue;
        prev.set(v, u); q.push(v);
        if (v === a) { found = true; break; }
      }
    }
    if (!found) return null;
    const next = new Map<string, string>();
    let cur = a;
    next.set(a, b);
    while (cur !== from) { const pr = prev.get(cur)!; next.set(pr, cur); cur = pr; }
    return next;
  }

  private start(n: Npc, f: { place: Place; anchor: Anchor; next: Map<string, string> }, hold: number, phone: boolean, slotK: number, travel = 160): void {
    n.place = f.place; n.anchor = f.anchor; n.next = f.next; n.hold = hold; n.phone = phone; n.slotK = slotK;
    n.phase = 'going'; n.deadline = this.clock + travel;
    n.ped.npcBusy = true;
    n.ped.npcRoute = (from) => n.next.get(from) ?? null;
  }

  private planSolo(n: Npc, obj: ObjId): boolean {
    const f = this.findPlace(n, this.kindsFor(n, obj));
    if (!f) return false;
    const phone = obj === 'phoneLook' || (obj === 'waitAt' && n.rng.chance(0.4));
    const hold = obj === 'deliver' ? n.rng.range(5, 9) : obj === 'phoneLook' ? n.rng.range(8, 20) : obj === 'vend' ? n.rng.range(90, 170) : obj === 'greet' ? n.rng.range(40, 80) : n.rng.range(12, 35);
    this.start(n, f, hold, phone, obj === 'errand' ? -1 : obj === 'vend' ? 2 : 0);
    if (obj === 'errand') this.say(n, 'errandIn');
    return true;
  }

  /** A pole and sign at each of the city's bus stops near the player, there whether or not anybody is waiting. */
  private standPoles(player: Vec2): void {
    const near: Array<{ s: Vec2; d: number }> = [];
    for (const s of this.o.stops!) { const d = hyp(s.x - player.x, s.z - player.z); if (d < 70) near.push({ s, d }); }
    near.sort((a, b) => a.d - b.d);
    const poles: Array<{ x: number; y: number; z: number; spin: number }> = [];
    for (const { s } of near.slice(0, 3)) {
      const pl = this.places.kerbPlace(s);
      if (!pl) continue;
      const x = pl.centre.x + pl.outward.x * (DOOR_OUT + 0.15), z = pl.centre.z + pl.outward.z * (DOOR_OUT + 0.15);
      poles.push({ x, y: groundAt(x, z), z, spin: headingTo(pl.outward.x, pl.outward.z) });
    }
    this.props!.setStops(poles);
  }

  private planBus(n: Npc): boolean {
    const from = n.ped.targetNodeId, at = n.ped.body.pos;
    if (!from || !this.o.stops) return false;
    let best: Vec2 | null = null, bd = 95;
    for (const s of this.o.stops) { const d = hyp(s.x - at.x, s.z - at.z); if (d > 8 && d < bd) { bd = d; best = s; } }
    if (!best) return false;
    const place = this.places.kerbPlace(best);
    if (!place) return false;
    const taken = new Set<number>(); for (const m of this.npcs.values()) if (m !== n && m.place === place) taken.add(m.slotK);
    const wait = (m: Npc): boolean => {
      const f = this.pathFor(m, place);
      if (!f) return false;
      let k = 0; while (taken.has(k)) k++;
      if (k > 2) return false;
      taken.add(k); m.obj = 'busStop';
      this.start(m, f, m.rng.range(60, 110), m.rng.chance(0.3), k);
      return true;
    };
    if (!wait(n)) return false;
    // a stop draws a small crowd: one or two more from close by wait for the same bus
    const want = 2 + (n.rng.next() < 0.5 ? 1 : 0);
    for (const m of this.npcs.values()) {
      if (taken.size >= want) break;
      if (m === n || m.phase !== 'idle' || m.job || m.gather || m.dog || m.prop || m.ped.isMinor || n.ped.isMinor || !this.free(m.ped)) continue;
      if (hyp(m.ped.body.pos.x - best.x, m.ped.body.pos.z - best.z) > 70) continue;
      wait(m);
    }
    return true;
  }
  /** how many round the player are busy with this now */
  private running(obj: ObjId): number { let k = 0; for (const n of this.npcs.values()) if (n.obj === obj) k++; return obj === 'argue' ? Math.ceil(k / 2) : k; }

  private planGroup(n: Npc, obj: 'queue' | 'stoopGroup' | 'cornerGroup' | 'argue'): boolean {
    // join an open one near here that this person fits with
    for (const g of this.gatherings) {
      if (g.kind !== obj || g.members.length >= g.cap || g.endAt < this.clock + 20) continue;
      if (hyp(g.place.centre.x - n.ped.body.pos.x, g.place.centre.z - n.ped.body.pos.z) > 90) continue;
      if (!g.members.every((m) => friendly(m.aff, n.aff)) && !g.members.some((m) => friendly(m.aff, n.aff))) continue;
      const f = this.pathFor(n, g.place);
      if (!f) continue;
      this.join(g, n, f);
      return true;
    }
    const f = this.findPlace(n, this.kindsFor(n, obj), obj === 'argue' ? 5 : 20, 70);
    if (!f) return false;
    const cap = obj === 'queue' ? 4 : obj === 'argue' ? 2 : 3;
    const g: Gathering = { id: this.gSeq++, kind: obj, place: f.place, members: [], cap, endAt: this.clock + 190, started: false, nextTalk: this.clock + n.rng.range(5, 10), nextAdvance: this.clock + n.rng.range(14, 22) };
    this.gatherings.push(g);
    this.join(g, n, f);
    // bring friendly neighbours who are free and near: that is what makes a group a group
    const want = obj === 'queue' ? Math.min(cap - 1, 1 + Math.floor(n.rng.next() * (cap - 1))) : cap - 1;
    let got = 0;
    for (const m of this.npcs.values()) {
      if (got >= want) break;
      if (m === n || m.phase !== 'idle' || m.gather || !this.free(m.ped) || !friendly(m.aff, n.aff)) continue;
      const minor = (m.ped.person?.age === 'kid' || m.ped.person?.age === 'teen');
      if (minor !== (n.ped.person?.age === 'kid' || n.ped.person?.age === 'teen')) continue;
      if (m.job || (obj === 'argue' && minor)) continue;
      if (hyp(m.ped.body.pos.x - n.ped.body.pos.x, m.ped.body.pos.z - n.ped.body.pos.z) > 45) continue;
      const mf = this.pathFor(m, f.place);
      if (!mf) continue;
      m.obj = obj; this.join(g, m, mf); got++;
    }
    if (obj === 'argue' && !got) { this.drop(n, 10); return false; } // it takes two
    return true;
  }

  private pathFor(n: Npc, place: Place, direct = false): { place: Place; anchor: Anchor; next: Map<string, string>; len: number } | null {
    const anchor = this.places.anchorOf(place), from = n.ped.targetNodeId;
    if (!anchor || !from) return null;
    const r = this.reach(from, anchor, direct);
    return r ? { place, ...r } : null;
  }

  private join(g: Gathering, n: Npc, f: { place: Place; anchor: Anchor; next: Map<string, string> }): void {
    const k = g.kind === 'queue' ? g.members.length : this.freeSlot(g);
    g.members.push(n); n.gather = g;
    this.start(n, f, Math.max(6, g.endAt - this.clock), false, k);
  }
  private freeSlot(g: Gathering): number {
    const used = new Set(g.members.map((m) => m.slotK));
    for (let k = 0; k < g.cap; k++) if (!used.has(k)) return k;
    return g.members.length;
  }

  /** Where slot `k` of a gathering faces: a queue looks at the door, a group looks at its own middle. */
  private facing(n: Npc, spot: Vec2): number {
    const g = n.gather, pl = n.place!;
    // at the stop: up the road, where the bus comes from (traffic keeps right, so against the way `along` points), turned a little to the kerb
    if (n.obj === 'busStop') return headingTo(pl.outward.x * 0.45 - pl.along.x, pl.outward.z * 0.45 - pl.along.z);
    if (n.obj === 'vend' || n.obj === 'greet' || n.obj === 'job' || n.obj === 'shelter' || n.obj === 'filmSelf') return headingTo(pl.outward.x, pl.outward.z);
    if (!g || g.kind === 'queue') return headingTo(-pl.outward.x, -pl.outward.z);
    const mid = this.places.chatSpot(pl, -1);
    return headingTo(mid.x - spot.x, mid.z - spot.z);
  }

  private issueStand(n: Npc): boolean {
    const pl = n.place!, spot = n.gather && n.gather.kind !== 'queue' ? this.places.chatSpot(pl, n.slotK) : this.places.spotOf(pl, n.slotK);
    if (n.gather && !n.gather.started) { n.gather.started = true; n.gather.endAt = this.clock + (n.gather.kind === 'argue' ? 200 : n.rng.range(55, 110)); n.gather.nextAdvance = this.clock + n.rng.range(14, 22); }
    const hold = n.gather ? Math.max(6, n.gather.endAt - this.clock) : n.hold;
    const ok = n.ped.npcStand({ pos: spot, outward: pl.outward, kind: pl.kind === 'stoop' ? 'stoop' : 'door', hold, heading: this.facing(n, spot), phone: n.phone, sit: false });
    if (ok) { n.phase = 'standing'; n.standAt = this.clock; n.hold = hold; if (n.obj && n.obj !== 'errand' && n.obj !== 'vend' && n.obj !== 'argue' && n.obj !== 'filmSelf') this.saw(n.obj); if (n.obj === 'busStop') this.say(n, 'busWait'); if (n.obj === 'shelter') this.say(n, 'shelter'); }
    return ok;
  }

  private stepGoing(n: Npc): void {
    const p = n.ped, a = n.anchor!;
    if (this.clock > n.deadline) { this.drop(n, 15); return; }
    if (p.targetNodeId !== a.b || p.previousNodeId !== a.a) return;
    const an = this.o.sidewalks.nodes[a.a], bn = this.o.sidewalks.nodes[a.b];
    const ex = bn.pos.x - an.pos.x, ez = bn.pos.z - an.pos.z, len = hyp(ex, ez) || 1;
    const along = ((p.body.pos.x - an.pos.x) * ex + (p.body.pos.z - an.pos.z) * ez) / len, want = ((a.p0.x - an.pos.x) * ex + (a.p0.z - an.pos.z) * ez) / len;
    if (along >= want - 0.6) { if (along > want + 1.8 || !this.issueStand(n)) this.drop(n, 12); }
  }

  /** End an objective: free the person, leave the gathering, set the next wait. */
  private drop(n: Npc, wait: number): void {
    const p = n.ped;
    p.npcRoute = null; p.npcBusy = false; p.npcOnJob = false; n.job = false;
    if (p.npcInside) this.inside(n, false);
    if (n.prop && n.prop.kind !== 'bag') this.letGo(n);
    if (p.npcStanding && p.state === 'sitting') p.npcRelease();
    if (n.gather) this.leave(n);
    n.phase = 'idle'; n.obj = null; n.place = null; n.anchor = null; n.until = this.clock + wait;
  }
  private leave(n: Npc): void {
    const g = n.gather; n.gather = null;
    if (!g) return;
    g.members = g.members.filter((m) => m !== n);
    if (g.members.length === 0) { const i = this.gatherings.indexOf(g); if (i >= 0) this.gatherings.splice(i, 1); }
  }
  private release(n: Npc, drop = true): void {
    if (drop) this.drop(n, 5); else { n.ped.npcRoute = null; n.ped.npcBusy = false; }
    if (n.ped.npcInside) this.inside(n, false);
    n.ped.npcPace = 1; this.letGo(n);
    if (n.dog) { this.props?.remove(n.dog); n.dog = null; }
  }

  // ------------------------------------------------------------------ gatherings: talk, queue shuffle, end

  private stepGatherings(): void {
    for (let gi = this.gatherings.length - 1; gi >= 0; gi--) {
      const g = this.gatherings[gi];
      if (this.clock >= g.endAt) { for (const m of [...g.members]) this.drop(m, m.rng.range(10, 30)); continue; }
      const standing = g.members.filter((m) => m.phase === 'standing' && m.ped.npcHolding);
      if (standing.length === 0) continue;
      const centre = g.place.centre, near = hyp(centre.x - this.player.x, centre.z - this.player.z) <= SAY_RANGE;
      if (g.kind === 'queue' && this.clock >= g.nextAdvance && g.members[0]?.phase === 'standing') {
        // the front goes in; everyone steps forward one place
        const front = g.members[0];
        if (near) this.say(front, 'queueFront');
        this.drop(front, front.rng.range(20, 50));
        g.members.forEach((m, k) => { m.slotK = k; if (m.phase === 'standing') this.issueStand(m); });
        g.nextAdvance = this.clock + g.members[0]?.rng.range(10, 18) ;
      }
      if (g.kind === 'argue') { this.stepArgument(g, standing, near); continue; }
      if (this.clock >= g.nextTalk) {
        g.nextTalk = this.clock + 4 + this.rng.next() * 5;
        const who = standing[Math.floor(this.rng.next() * standing.length)];
        if (near) this.say(who, g.kind === 'queue' ? 'queueTalk' : 'groupTalk');
        const roll = this.rng.next();
        who.ped.react(roll < 0.3 ? 'point' : roll < 0.5 ? 'shout' : 'nod', null);
        for (const m of standing) if (m !== who) m.ped.react(this.rng.next() < 0.25 ? 'laugh' : 'nod', who.ped.body.pos, 0.6 + this.rng.next() * 0.6);
      }
    }
  }

  /** Two people having it out: turns of shouting and pointing, faster and faster, then a laugh and a make-up, or both walk off hot in their own direction. */
  private stepArgument(g: Gathering, standing: Npc[], near: boolean): void {
    if (standing.length < 2) { if (g.members.length < 2) for (const m of [...g.members]) this.drop(m, 10); return; }
    if (g.endAt > this.clock + 60) { g.endAt = this.clock + 40; g.nextAdvance = this.clock + 20 + this.rng.next() * 12; g.nextTalk = this.clock; g.turn = 0; g.topic = Math.floor(this.rng.next() * 4); this.saw('argue'); }
    const [a, b] = g.members;
    if (this.clock >= g.nextAdvance) {
      const peace = this.rng.next() < 0.55;
      if (near) this.say(a, peace ? 'makeUp' : 'stormOff', undefined, true);
      for (const m of [a, b]) { m.ped.react(peace ? 'laugh' : 'shout', (m === a ? b : a).ped.body.pos); this.drop(m, m.rng.range(15, 30)); if (!peace) m.hurryTill = this.clock + 14; }
      this.saw(peace ? 'argue: made up' : 'argue: stormed off');
      return;
    }
    if (this.clock < g.nextTalk) return;
    const turn = g.turn ?? 0, who = turn % 2 ? b : a, other = turn % 2 ? a : b;
    g.turn = turn + 1; g.nextTalk = this.clock + 1.6 + this.rng.next() * 1.2;
    who.ped.react(this.rng.next() < 0.5 ? 'shout' : 'point', other.ped.body.pos);
    if (this.rng.next() < 0.3) other.ped.react('nod', null, 0.8);
    if (near && turn < 2) this.say(who, turn ? 'argueB' : 'argueA', LINES[turn ? 'argueB' : 'argueA'].any![g.topic ?? 0], true);
    for (const p of this.near) if (p !== a.ped && p !== b.ped && p.state === 'walking' && !p.currentReaction && hyp(p.body.pos.x - a.ped.body.pos.x, p.body.pos.z - a.ped.body.pos.z) < 7 && this.rng.next() < 0.5) p.react('glance', a.ped.body.pos);
  }

  /** Back on the pavement with the bag. */
  private comeOut(n: Npc): void {
    this.inside(n, false); this.drop(n, n.rng.range(15, 35));
    if (this.hold(n, 'bag')) n.bagTill = this.clock + n.rng.range(120, 200);
    this.saw('errand'); this.say(n, 'errandOut');
  }

  /** The part of a person that is always on: pace, the bag, the phone held up, who is passing, what the player is to them. */
  private mind(n: Npc): void {
    const p = n.ped, c = this.clock, night = this.hour >= 22 || this.hour < 5;
    p.npcPace = p.isMinor ? 1 : paceOf({ temper: n.temper, old: n.old, late: n.obj === 'late', wet: this.raining, night, nightcrew: n.aff === 'nightcrew', bag: n.prop?.kind === 'bag', hurry: c < n.hurryTill });
    if (n.bagTill && c > n.bagTill) this.letGo(n);
    if (n.phase === 'inside') return;
    const dx = p.body.pos.x - this.player.x, dz = p.body.pos.z - this.player.z, d = hyp(dx, dz);
    if (n.phase === 'standing' && p.npcHolding && !n.job) {
      if (n.obj === 'filmSelf') { this.drop(n, 20); p.film({ x: p.body.pos.x + Math.sin(p.body.heading) * 12, z: p.body.pos.z - Math.cos(p.body.heading) * 12 }, 11); this.hold(n, 'phone'); n.bagTill = c + 11; this.saw('filmSelf'); return; }
      if ((n.obj === 'greet' || n.obj === 'vend') && !p.currentReaction) this.greetPassers(n, d);
      else if ((n.obj === 'busStop' || n.obj === 'waitAt') && !p.currentReaction && n.rng.chance(0.04)) p.react('glance', { x: p.body.pos.x + Math.cos(p.body.heading) * 20, z: p.body.pos.z + Math.sin(p.body.heading) * 20 });
    }
    if (n.obj === 'late' && !p.currentReaction && n.rng.chance(0.03)) { p.react('glance', { x: p.body.pos.x + Math.sin(p.body.heading) * 2, z: p.body.pos.z - Math.cos(p.body.heading) * 2 }); this.say(n, 'lateLine'); }
    if (p.isMinor || n.job || d > 16) return;
    // stars: everybody has a view on standing next to a wanted person
    if (this.stars > 0 && c - n.copsAt > 25 && d < 14) {
      n.copsAt = c;
      if (n.temper === 'nosy' && this.free(p)) { p.film(this.player, 9); this.hold(n, 'phone'); n.bagTill = c + 9; this.say(n, 'filmYou', undefined, true); this.saw('stars: filmed you'); return; }
      if (n.temper === 'nervous' || n.temper === 'rushed' || n.old) { p.react('startle', this.player); p.npcTurnBack(); n.hurryTill = c + 12; this.saw('stars: turned back'); }
      else if (n.temper === 'hothead' || n.temper === 'warm') { p.react('shout', this.player); this.saw('stars: told you off'); }
      else p.react('glance', this.player);
      this.say(n, 'copsHere');
      return;
    }
    // the player's own record with this person
    if (d < 9 && c - n.metAt > 45 && n.mem.length + Math.abs(this.rep.get(n.aff) ?? 0) > 0) {
      const last = n.mem.length ? n.mem[n.mem.length - 1] : null, att = this.attitudeOf(p);
      const own = (k: Memory): boolean => n.mem.some((m) => m.kind === k && c - m.at > 6 && c - m.at < 300);
      if (own('hit') && att !== 'warm') {
        n.metAt = c;
        if (n.temper === 'hothead' || n.temper === 'proud') p.react('point', this.player); else { p.react('startle', this.player); p.flee(this.player, 4, 0.5); }
        this.say(n, 'rememberHit', undefined, true); this.saw('remembered a blow');
      } else if (own('helped')) { n.metAt = c; p.react('wave', this.player); this.say(n, 'rememberHelp', undefined, true); this.saw('remembered help'); }
      else if (!last && (this.rep.get(n.aff) ?? 0) > 0.6 && n.temper !== 'nervous') { n.metAt = c; p.react('nod', this.player); this.say(n, 'known'); this.saw('knows your name'); }
    }
  }

  /** Someone who greets the whole block: a wave for everybody who passes, the player too; a vendor calls instead. */
  private greetPassers(n: Npc, dPlayer: number): void {
    const p = n.ped;
    if (n.obj === 'vend') { if (dPlayer < 9 && n.rng.chance(0.05)) this.say(n, 'vendCall'); }
    if (dPlayer < 6 && this.clock - n.metAt > 40) { n.metAt = this.clock; p.react('wave', this.player); if (n.obj === 'greet') this.say(n, 'passPlayer'); this.saw('greeted you'); return; }
    for (const q of this.near) {
      if (q === p || q.state !== 'walking' || q.npcInside) continue;
      if (hyp(q.body.pos.x - p.body.pos.x, q.body.pos.z - p.body.pos.z) > 4.5) continue;
      const key = `${p.id}>${q.id}`;
      if ((this.seen.get(key) ?? -999) > this.clock - 60) continue;
      this.seen.set(key, this.clock);
      p.react(n.obj === 'vend' ? 'point' : 'wave', q.body.pos);
      if (!q.currentReaction) q.react(n.rng.chance(0.5) ? 'nod' : 'glance', p.body.pos, 0.5);
      this.saw(n.obj === 'vend' ? 'vend: called to a passer-by' : 'greet: waved to a neighbour');
      return;
    }
  }

  // ------------------------------------------------------------------ street jobs: casting (jobs.ts)

  /** Send a free person near the player to a place for a street job; they stand there until released. Null when nobody or nowhere fits. */
  cast(o: { old?: boolean; not?: ReadonlySet<Npc>; kinds: PlaceKind[]; minD: number; maxD: number; place?: Place; slotK?: number; table?: boolean; rng: Rng }): Npc | null {
    const c = [...this.npcs.values()].filter((n) => n.phase === 'idle' && !n.job && !n.dog && !n.prop && !n.ped.isMinor && !o.not?.has(n) && (this.free(n.ped) || (n.ped.groupLeader !== null && n.ped.state === 'walking' && !n.ped.isTalking)) && this.attitudeOf(n.ped) !== 'hostile' && (o.old === undefined || n.old === o.old)
      && hyp(n.ped.body.pos.x - this.player.x, n.ped.body.pos.z - this.player.z) < 60);
    // whoever can be there soonest, more or less: nobody waits two minutes for a job to begin
    for (let t = 0; t < 8 && c.length; t++) {
      const n = c.splice(Math.floor(o.rng.next() * c.length), 1)[0];
      n.ped.npcLeaveGroup();
      const was = n.obj; n.obj = o.table ? 'vend' : 'job';
      // their own side of the street: waiting for the lights there used up the whole of the time they had to arrive (COMPANY2)
      const f = o.place ? this.pathFor(n, o.place, true) : this.findPlace(n, o.kinds, o.minD, o.maxD, false, 60, true);
      if (!f || f.len > 75) { n.obj = was; continue; }
      this.start(n, f, 420, false, o.slotK ?? 0, 75);
      n.job = true; n.ped.npcOnJob = true; n.hurryTill = this.clock + 30;
      return n;
    }
    return null;
  }
  /** Stage business: something in a cast person's hand, or out of it. */
  give(n: Npc, kind: 'bag' | null): void { if (kind) this.hold(n, kind); else this.letGo(n); }
  isReady(n: Npc): boolean { return n.job && n.phase === 'standing' && n.ped.npcHolding; }
  isLost(n: Npc): boolean { return !n.job || !this.npcs.has(n.ped.id); }
  /** The job is over for this person: they walk on, and they will not forget. */
  uncast(n: Npc, how: 'helped' | 'bumped' | null): void { if (!this.npcs.has(n.ped.id)) return; this.letGo(n); this.drop(n, 25); if (how) { this.note(n.ped.id, how === 'helped' ? 'helped' : 'bumped', true); n.metAt = this.clock; } }
  /** Into the player's car, and out of it at (x, z). */
  ride(n: Npc, on: boolean): void { if (on) { n.phase = 'inside'; this.inside(n, true); } else { n.ped.npcPlace(this.player.x, this.player.z); this.inside(n, false); } }
  carryAlong(n: Npc, x: number, z: number): void { n.ped.body.pos.x = x; n.ped.body.pos.z = z; }
  /** What a person is called on screen. Never a name: they are strangers. */
  labelOf(n: Npc): string { const l = n.old ? 'elder' : AFFILIATIONS[n.aff].label.split(' ').slice(-2).join(' '); return l.charAt(0).toUpperCase() + l.slice(1); }
  get time(): number { return this.clock; }
  get graph(): Graph { return this.o.sidewalks; }
  get crosswalks(): ReadonlySet<string> { return this.o.crosswalkIds ?? new Set(); }

  // ------------------------------------------------------------------ greetings between friends, small ambient lines

  private greetings(): void {
    const peds = this.near;
    for (let i = 0; i < peds.length; i++) {
      const a = this.npcs.get(peds[i].id);
      if (!a || a.phase === 'standing' || a.ped.state !== 'walking' || a.ped.currentReaction || a.obj === 'late' || a.ped.npcInside) continue;
      for (let j = i + 1; j < peds.length; j++) {
        const b = this.npcs.get(peds[j].id);
        if (!b || b.ped.state !== 'walking' || b.ped.currentReaction || !friendly(a.aff, b.aff)) continue;
        const d = hyp(a.ped.body.pos.x - b.ped.body.pos.x, a.ped.body.pos.z - b.ped.body.pos.z);
        if (d > 3 || d < 0.4) continue;
        const key = a.ped.id < b.ped.id ? `${a.ped.id}|${b.ped.id}` : `${b.ped.id}|${a.ped.id}`;
        if ((this.seen.get(key) ?? -999) > this.clock - 90) continue;
        this.seen.set(key, this.clock);
        if (this.seen.size > 500) this.seen.clear();
        const same = a.aff === b.aff;
        a.ped.react(same ? 'wave' : 'nod', b.ped.body.pos); b.ped.react(same ? 'wave' : 'nod', a.ped.body.pos, 0.4);
        this.stats.greeted++;
        this.say(a, 'greetFriend'); if (same && this.rng.next() < 0.5) this.say(b, 'greetFriend');
      }
    }
  }

  private ambient(): void {
    if (this.clock < this.nextAmbient) return;
    this.nextAmbient = this.clock + 7 + this.rng.next() * 9;
    const c: Npc[] = [];
    for (const p of this.near) {
      const n = this.npcs.get(p.id);
      if (n && hyp(p.body.pos.x - this.player.x, p.body.pos.z - this.player.z) < SAY_RANGE - 4 && p.state !== 'down' && p.state !== 'fleeing') c.push(n);
    }
    if (!c.length) return;
    const n = c[Math.floor(this.rng.next() * c.length)];
    const night = this.hour >= 23 || this.hour < 4;
    const slot: Slot = this.raining && this.rng.next() < 0.6 ? 'rain' : night && this.rng.next() < 0.6 ? 'lateNight'
      : n.dog && this.rng.next() < 0.6 ? 'dogTalk' : n.obj === 'deliver' ? 'delivering' : n.phase === 'standing' && !n.gather ? 'waiting' : 'passPlayer';
    if (slot === 'passPlayer' && hyp(n.ped.body.pos.x - this.player.x, n.ped.body.pos.z - this.player.z) > 6) return;
    this.say(n, slot);
  }

  // ------------------------------------------------------------------ saying things

  /** The attitude of `n` and what it says toward the player: shifted by what happened and by what their friends saw. */
  private pick(n: Npc, slot: Slot, needPlace = false): string | null {
    const t = LINES[slot];
    const mine = t?.[n.aff] ?? [], any = t?.any ?? [];
    const pool: string[] = [];
    for (const l of mine) { if (needPlace || !l.includes('{place}')) { pool.push(l, l); } }
    for (const l of any) if (needPlace || !l.includes('{place}')) pool.push(l);
    if (!pool.length) return null;
    let line = pool[Math.floor(this.rng.next() * pool.length)];
    for (let i = 0; i < 6 && this.recent.includes(line); i++) line = pool[Math.floor(this.rng.next() * pool.length)];
    this.recent.push(line); if (this.recent.length > 40) this.recent.shift();
    return line;
  }

  /** Say a line by the bark channel (spoken by the person's own voice when it can be, a text bubble when not). Throttled. */
  say(n: Npc, slot: Slot, text?: string, force = false): string | null {
    const p = n.ped, pos = p.body.pos;
    const d = hyp(pos.x - this.player.x, pos.z - this.player.z);
    if (!force && (d > SAY_RANGE || this.clock - this.lastSay < SAY_GAP || this.clock - n.lastSay < 12)) return null;
    const baked = BAKED_FALLBACK[slot];
    const who = p.person;
    if (!who) return null;
    const v = voiceFor(who.id + ':' + p.id, who.sex, who.age);
    this.lastSay = this.clock; n.lastSay = this.clock; this.stats.said++;
    if (n.ped.npcInside) return null;
    if (!text && baked && this.rng.next() < 0.3) {
      this.o.events.emit('pedBark', { id: p.id, text: '', kind: baked, pos: { x: pos.x, z: pos.z }, pitch: v.pitch, rate: v.rate, sex: who.sex, age: who.age, loud: 0.7 });
      return null;
    }
    const line = text ?? this.pick(n, slot);
    if (!line) return null;
    if (this.onLine) { if (force || d < 11) this.onLine(this.labelOf(n), line, p); return line; }
    this.o.events.emit('pedBark', { id: p.id, text: line, kind: 'npc', pos: { x: pos.x, z: pos.z }, pitch: v.pitch, rate: v.rate, sex: who.sex, age: who.age, loud: 0.75 });
    return line;
  }

  // ------------------------------------------------------------------ memory, allies

  /** The player did something to this person (`bumped`, `hit`, `helped`, `chatted`): they remember, and so do their friends. */
  note(pedId: string, kind: Memory, quiet = false): void {
    const n = this.npcs.get(pedId);
    if (!n) return;
    n.mem.push({ kind, at: this.clock }); if (n.mem.length > 6) n.mem.shift();
    const dRep = kind === 'hit' ? -0.8 : kind === 'bumped' ? -0.12 : kind === 'helped' ? 0.8 : 0.08;
    this.rep.set(n.aff, Math.max(-3, Math.min(3, (this.rep.get(n.aff) ?? 0) + dRep)));
    if (kind === 'hit') n.mood = 'wary';
    if (kind === 'bumped' && !quiet && !n.ped.isMinor) this.say(n, 'bumped');
    if (kind === 'hit' || kind === 'helped') for (const ally of this.alliesOf(n.ped, 35)) {
      const m = this.npcs.get(ally.id);
      if (m) { m.mem.push({ kind: kind === 'hit' ? 'hit' : 'helped', at: this.clock - MEM_HALF * 0.5 }); if (m.mem.length > 6) m.mem.shift(); m.grudge = this.clock; if (kind === 'hit') this.say(m, 'seeFight'); }
    }
  }
  /** A car is on the pavement at `pos` (main.ts calls it when the player's car mounts a kerb): people near say so and step back. */
  carOnSidewalk(pos: Vec2): void { this.nearSay(pos, 'carOnSidewalk', 9, 2); }
  /** A car with a loud radio passes `pos` (main.ts: the player's car, radio on, speed above walking): a few people look and comment. */
  loudRadio(pos: Vec2): void { this.nearSay(pos, 'loudRadio', 14, 1); }
  private nearSay(pos: Vec2, slot: Slot, r: number, max: number): void {
    let k = 0;
    for (const n of this.npcs.values()) {
      if (k >= max) break;
      const p = n.ped;
      if (p.state === 'down' || p.state === 'fleeing' || hyp(p.body.pos.x - pos.x, p.body.pos.z - pos.z) > r) continue;
      if (p.isMinor && slot !== 'loudRadio') continue;
      if (this.say(n, slot)) k++;
    }
  }
  private onHit(id: string, _down: boolean): void { this.note(id, 'hit'); }

  /** How this person stands with the player: what they remember (fading), their group's standing, and what their friends saw. */
  attitudeOf(p: Pedestrian): Attitude {
    const n = this.npcs.get(p.id);
    if (!n) return 'neutral';
    let s = 0;
    for (const m of n.mem) {
      const w = Math.pow(0.5, (this.clock - m.at) / MEM_HALF);
      s += w * (m.kind === 'hit' ? -3 : m.kind === 'bumped' ? -0.8 : m.kind === 'helped' ? 2 : 0.3);
    }
    s += (this.rep.get(n.aff) ?? 0) * 0.5;
    return s < -1.5 ? 'hostile' : s < -0.5 ? 'wary' : s > 1 ? 'warm' : 'neutral';
  }

  /**
   * People who would stand with `p` if it came to something: the same group, groups that are friendly with it, the people in the
   * same gathering, within `radius`. For COMBAT3: fight or back up. Never includes `p`, anyone down, or a child or teenager for an adult.
   */
  alliesOf(p: Pedestrian, radius = 45): Pedestrian[] {
    const n = this.npcs.get(p.id);
    if (!n) return [];
    const out: Pedestrian[] = [];
    for (const m of this.npcs.values()) {
      if (m === n || m.ped.state === 'down') continue;
      const d = hyp(m.ped.body.pos.x - p.body.pos.x, m.ped.body.pos.z - p.body.pos.z);
      if (d > radius) continue;
      const mates = !!n.gather && n.gather === m.gather;
      if (!mates && !(friendly(n.aff, m.aff) && (n.aff !== m.aff || m.block === n.block || d < radius * 0.6))) continue;
      if (m.ped.isMinor && !p.isMinor) continue;
      out.push(m.ped);
    }
    return out;
  }

  // ------------------------------------------------------------------ the interact exchange

  /** The person the player would talk to: nearest within reach and in front. */
  target(player: Vec2, heading: number): Pedestrian | null {
    let best: Pedestrian | null = null, bd = TALK_REACH;
    for (const n of this.npcs.values()) {
      const p = n.ped;
      if (p.state === 'down' || p.state === 'fleeing' || p.special || p.npcInside || n.job) continue;
      const dx = p.body.pos.x - player.x, dz = p.body.pos.z - player.z, d = hyp(dx, dz);
      if (d > bd) continue;
      const ang = Math.abs(((headingTo(dx, dz) - heading + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
      if (d > 0.8 && ang > 1.25) continue;
      bd = d; best = p;
    }
    return best;
  }

  /** The interact key: a short exchange with the person in front. Null when nobody is in reach. */
  talkTo(player: Vec2, heading: number): TalkResult | null {
    const p = this.target(player, heading);
    if (!p) return null;
    const n = this.npcs.get(p.id)!;
    const att = this.attitudeOf(p), age = p.person?.age ?? 'adult', minor = age === 'kid' || age === 'teen';
    const label = AFFILIATIONS[n.aff].label;
    const res: TalkResult = { pedId: p.id, pos: { x: p.body.pos.x, z: p.body.pos.z }, label, topic: 'hello', lines: [], attitude: att };
    // listen for a moment: face the player, stand where they are (a short stand on the spot)
    if (this.free(p) && att !== 'hostile') p.npcStand({ pos: { x: p.body.pos.x, z: p.body.pos.z }, outward: { x: 0, z: -1 }, kind: 'door', hold: 5, heading: headingTo(player.x - p.body.pos.x, player.z - p.body.pos.z), phone: false });
    else p.react('glance', player);
    if (att === 'hostile' || att === 'wary') {
      res.topic = 'wary';
      const l = this.pick(n, 'askWary'); if (l) res.lines.push(l);
    } else {
      const again = this.clock - n.lastTalk < 40;
      n.talks = again ? n.talks + 1 : 0;
      n.lastTalk = this.clock;
      const maxTopic = minor ? 1 : 4;
      const topic = (['hello', 'directions', 'rumour', 'complaint'] as const)[n.talks % maxTopic];
      res.topic = topic;
      if (topic === 'hello') {
        const l = this.pick(n, 'askHello'); if (l) res.lines.push(l);
        if (n.mem.some((m) => m.kind === 'bumped') && n.talks === 0) res.lines.unshift(this.pick(n, 'askRemember') ?? 'Oh, it is you.');
        if (n.mem.some((m) => m.kind === 'helped')) res.lines.push(THANKS[Math.floor(this.rng.next() * THANKS.length)]);
        const ctx: Slot | null = n.gather ? (n.gather.kind === 'queue' ? 'queueTalk' : 'groupTalk') : n.dog ? 'dogTalk' : n.obj === 'deliver' ? 'delivering' : n.obj === 'waitAt' || n.obj === 'phoneLook' ? 'waiting' : null;
        const c = ctx ? this.pick(n, ctx) : null; if (c) res.lines.push(c);
      } else if (topic === 'directions') {
        const l = this.pick(n, 'askDirections'); if (l) res.lines.push(l);
        const t = this.destination(p, minor);
        if (t) { const dx = t.x - p.body.pos.x, dz = t.z - p.body.pos.z; res.lines.push(`${t.name} is ${compass(dx, dz)} of here, about ${Math.round(hyp(dx, dz) / 10) * 10} metres.`); res.pointsAt = t; }
      } else if (topic === 'rumour') {
        const t = this.destination(p, minor, true);
        if (t) { const l = (this.pick(n, 'askRumour', true) ?? 'People are talking about {place}.').replace('{place}', t.name); res.lines.push(l); res.pointsAt = t; }
        else { const l = this.pick(n, 'askComplaint'); if (l) res.lines.push(l); res.topic = 'complaint'; }
      } else {
        const l = this.pick(n, 'askComplaint'); if (l) res.lines.push(l);
      }
      this.note(p.id, 'chatted');
    }
    // the first line goes out as the person's own bark (own voice, throttle skipped: the player asked)
    if (res.lines[0]) this.say(n, 'askHello', res.lines[0], true);
    return res;
  }

  /** A landmark or a mission giver within a walk, nearest first with a little variety. Children are only pointed at parks, schools and the like. */
  private destination(p: Pedestrian, minor: boolean, variety = false): { name: string; x: number; z: number } | null {
    const k = this.knowledge, c: Array<{ name: string; x: number; z: number; d: number }> = [];
    const add = (name: string, x: number, z: number): void => { const d = hyp(x - p.body.pos.x, z - p.body.pos.z); if (d > 25 && d < 900) c.push({ name, x, z, d }); };
    for (const l of k.landmarks) if (!minor || MINOR_RUMOUR_KINDS.has(l.kind)) add(l.name, l.x, l.z);
    if (!minor) for (const g of k.givers) add(g.name, g.x, g.z);
    if (!c.length) return null;
    c.sort((a, b) => a.d - b.d);
    const t = c[variety ? Math.floor(this.rng.next() * Math.min(4, c.length)) : 0];
    return { name: t.name, x: t.x, z: t.z };
  }
}

export function createNpcLife(o: NpcOptions): NpcLife { return new NpcLife(o); }
