/** The three rooms. Local coordinates: centre (0,0), x east, z south, the door is in the south wall (z = +d/2). */
import * as THREE from 'three';
import { Rng } from '@/core/Rng';
import type { HumanModel } from '@/entities/models/humanModel';
import type { PedOptions } from '@/entities/models/pedBody';
import { buildPerson as buildPedModel } from '@/entities/models/pedMesh';
import type { IMaterialLibrary, IWorld2D } from '../types';
import { INTERIORS, type InteriorId } from './defs';
import { CLUB_SEATS, WC_DOOR, dressClub } from './clubDress';
import { createClubLife, EXTRAS } from './clubLife';
import { installClubWc, WC_ID, WC_ARRIVE } from './clubRestroom';
import { startSpeakerDaze } from './speakerDaze';
import { sitPose } from '@/entities/models/sitPose';
import { clubFolk } from './clubFolk';
import { textureTier } from '@/textures/texTier';
import { registerSpec, type PedSpec } from '@/textures/painters/ped';
import { buildDeli } from './shops/deli';
import { buildHome } from './shops/home';
import { venueOfInterior } from '../venues/interiorDefs';
import { buildVenueRoom } from '../venues/rooms';
import type { RoomCamSpec } from '@/core/RoomCamera';
import type { Seat } from '@/core/PlayerSeat';
import type { StyleDesk } from '@/game/style/desk';

export type SpotKind = 'exit' | 'shop' | 'listen' | 'dj' | 'bar' | 'talk' | 'couch' | 'window' | 'mark' | 'train' | 'use' | 'go' | 'wait';
/** INSIDE1: what a `use` spot may do: pay, say a line (caption only), restore health. */
export interface SpotApi { spend(amount: number): boolean; say(text: string): void; eat(health: number): void;
  /** INSIDE3: the screen goes dark and this many hours pass on the clock, in the same room. */
  wait(hours: number): void;
  /** INSIDE3: clean clothes; true when that lost the player a one-star wanted level (the host decides). */
  launder(): boolean;
  /** STORES3: trying on and buying clothes, hair and beard. */
  style: StyleDesk;
  /** STORES3: stand at (x, z) facing `heading` and be looked at from `lens` (all in the room's own coordinates); again to step away. */
  mirror(at: { x: number; z: number; heading: number }, lens: { x: number; y: number; z: number; ly: number }): void;
  /** STORES3: something small to own (the inventory's items). */
  give(item: string, n?: number): void;
  /** ARCADEIN: hands one of it over; false when there is none. */
  take(item: string): boolean }
/** `say`: toast text for the spot (VENUES). */
export interface Spot { id: string; kind: SpotKind; x: number; z: number; r: number; label: string; say?: string; use?: (api: SpotApi) => void;
  /** INSIDE2, `go`: the room this leads to and where the player arrives in it (that room's own coordinates). */
  to?: InteriorId; at?: { x: number; z: number; heading: number };
  /** INSIDE2, `wait`: hours that pass on the clock. */
  hours?: number;
  /** INSIDE4, `couch` and `wait`: where the player is drawn sitting (room coordinates; `y` the seat's top). */
  seat?: Seat }

/** What the room hears: beat phase 0..1, tempo, loudness 0..1. */
export interface Beat { phase: number; bpm: number; level: number; index: number; dark?: boolean }

export interface Room {
  id: InteriorId;
  group: THREE.Group;
  spawn: { x: number; z: number; heading: number };
  spots: Spot[];
  /** Animate: seconds of room time, the current beat. */
  update(t: number, beat: Beat): void;
  /** Number of dancing figures (club). */
  dancers: number;
  /** INSIDE1: a camera for this room (local coordinates); without one the outdoor camera is used as before. */
  camera?: RoomCamSpec;
  /** INSIDE2: called when the player arrives in the room and when he goes (also when the room is dropped, `abandon`). */
  enter?(): void;
  leave?(): void;
  /** the club: its DJ stands to one side while somebody else has the booth (true), or takes it back */
  makeWay?(on: boolean): void;
  /** ARCADEIN: the room has the player's hands (a machine is being played): the city takes no input. */
  busy?(): boolean;
}

export interface RoomDeps { world: IWorld2D; materials: IMaterialLibrary; dancerCount?: number; getHour?: () => number;
  /** ARCADEIN: a game has taken over the screen (true), or given it back: the host stops and restarts the world. */
  onPlay?: (playing: boolean) => void;
  /** CLUB3: a room that does something to the player may black the screen, speak and let time pass. */
  fx?: { fade(alpha: number): void; say(text: string): void; wait(hours: number): void } }

const EXIT_SPOT = (d: number, label = 'Leave'): Spot => ({ id: 'exit', kind: 'exit', x: 0, z: d / 2 - 0.7, r: 1.3, label });
export { buildDeli, buildHome };

const SPAWN = (d: number) => ({ x: 0, z: d / 2 - 1.5, heading: 0 });

function place(model: HumanModel, x: number, z: number, heading: number, scale = 1): void {
  model.group.position.set(x, 0, z);
  model.group.rotation.y = -heading; // same convention as Math2.applyPose
  model.group.scale.setScalar(scale);
}

/** Idle NPC: slow breathing sway. */
function idle(model: HumanModel, t: number, seed: number): void {
  model.rig.position.y = Math.sin(t * 1.6 + seed) * 0.006;
  model.torso.rotation.z = Math.sin(t * 0.9 + seed) * 0.02;
  model.head.rotation.y = Math.sin(t * 0.5 + seed * 2) * 0.25;
}

/** Dance: knees bend on the beat, arms pump (a positive turn at the shoulder is forward), torso twists. */
export function danceFigure(model: HumanModel, t: number, phase: number, level: number, seed: number): void {
  const bob = Math.sin(phase * Math.PI * 2 + seed);
  const k = 0.18 + 0.5 * level;
  model.rig.position.y = -Math.abs(bob) * 0.06 * (0.4 + level);
  model.knees[0].rotation.x = -Math.max(0, bob) * k; model.knees[1].rotation.x = -Math.max(0, -bob) * k;
  model.legs[0].rotation.x = Math.max(0, bob) * k * 0.5; model.legs[1].rotation.x = Math.max(0, -bob) * k * 0.5;
  const up = seed % 3 < 1 ? 1 : 0;
  model.arms[0].rotation.x = (up ? 2.4 : 0.4) * (0.4 + 0.6 * Math.max(0, bob)) * (0.5 + level);
  model.arms[1].rotation.x = (up ? 2.0 : 0.3) * (0.4 + 0.6 * Math.max(0, -bob)) * (0.5 + level);
  model.elbows[0].rotation.x = 0.5 + 0.4 * bob; model.elbows[1].rotation.x = 0.5 - 0.4 * bob;
  model.torso.rotation.y = Math.sin(phase * Math.PI + seed) * 0.25 * (0.5 + level);
  model.hips.rotation.y = -model.torso.rotation.y * 0.8;
  model.head.rotation.x = 0.12 * bob;
  model.head.rotation.y = Math.sin(t * 0.7 + seed) * 0.2;
}

function figure(materials: IMaterialLibrary, rng: Rng, opts: PedOptions = {}): HumanModel {
  return buildPedModel(materials, rng, opts);
}

/**
 * CLUB2: a night-out dance for one figure: a bounce with the feet planted, a turn of the shoulders, arms in front of the body.
 * A positive turn at shoulder, elbow and hip is forward; `at` is the beat counted from the start.
 */
export function clubDance(model: HumanModel, t: number, at: number, level: number, seed: number): void {
  const u = model.group.userData, splay = (u.splay as number | undefined) ?? 0.03, rest = (u.armRest as number | undefined) ?? 0;
  const down = Math.abs(Math.sin(at * Math.PI + seed * 0.15)), side = Math.sin(at * Math.PI + seed);
  const bend = 0.06 + (0.08 + 0.16 * level) * down;
  for (let i = 0; i < 2; i++) { model.legs[i].rotation.x = bend; model.knees[i].rotation.x = -2 * bend; if (model.ankles) model.ankles[i].rotation.x = bend; }
  model.rig.position.y = -0.86 * (1 - Math.cos(bend));
  model.torso.rotation.y = side * (0.1 + 0.12 * level); model.torso.rotation.z = Math.cos(at * Math.PI * 0.5 + seed) * 0.06;
  model.hips.rotation.y = -model.torso.rotation.y * 0.4;
  model.head.rotation.x = 0.09 * down; model.head.rotation.y = Math.sin(t * 0.7 + seed) * 0.22;
  const style = Math.floor(seed * 1.3) % 4, s = [side, -side];
  for (let i = 0; i < 2; i++) {
    let x: number, elbow: number, out = 0.08;
    if (style === 0) { x = 0.28 + 0.22 * s[i]; elbow = 1.3 + 0.25 * down; }                                  // forearms up, pumping
    else if (style === 1 && i === 1) { x = 2.35 + 0.18 * side; elbow = 0.45 + 0.2 * down; out = 0.16; }       // one hand in the air
    else if (style === 2) { x = 0.12 + 0.34 * s[i]; elbow = 0.65 + 0.2 * s[i]; out = 0.14; }                  // loose swing
    else { x = 0.16 + 0.14 * s[i]; elbow = 0.95 + 0.3 * down; }                                               // easy, low
    model.arms[i].rotation.x = x; model.elbows[i].rotation.x = elbow;
    model.arms[i].rotation.z = (i ? 1 : -1) * (splay - rest + out);
  }
}

/** CLUB2: phones and Classic keep our own bodies on the floor: twelve outfits of their own, so no two are dressed alike. */
function nightOut(i: number): number {
  const n = i % 12, f = n % 2 === 1;
  const top = ['#c0392b', '#0e7a5c', '#d9a520', '#c2407a', '#6a3f9a', '#e8e2d2', '#1f7a7a', '#d9662b', '#2e5fb0', '#17141c', '#2f6b3a', '#b9803e'][n];
  const low = ['#1c1c22', '#2b3140', '#dcc99e', '#17141c', '#3a3f4a', '#23232b', '#4a3a2c', '#6b2338', '#1d2233', '#5a5560', '#2a2420', '#33404f'][n];
  const kind: PedSpec['top']['kind'] = (['tee', f ? 'dress' : 'jacket', 'hoodie', f ? 'dress' : 'tee', 'tee', f ? 'cardigan' : 'jacket'] as const)[n % 6];
  const spec: PedSpec = {
    id: `club-own-${n}`, seed: `club-own-${n}`, role: 'shopkeeper', group: 'mx', sex: f ? 'f' : 'm', age: 'adult',
    skin: ['#8a5a3c', '#c9977a', '#4f321f', '#a06a48', '#e0b090', '#6e4028'][(n * 5 + Math.floor(n / 6)) % 6],
    hair: (f ? ['afro', 'long', 'bun', 'bob', 'locs', 'long'] : ['fade', 'short', 'locs', 'bald', 'afro', 'short'])[Math.floor(n / 2)] as PedSpec['hair'], hairColor: n % 5 === 3 ? '#8a2438' : '#1b1612',
    hat: 'none', hatColor: '#222222', hatTrim: '#111111', hatLogo: '', face: { eyes: 'dot', brows: 'thick', mouth: 'smile' },
    top: { kind, color: top, trim: '#1a1a1c', sleeves: n % 3 === 0 ? 'short' : 'long', print: 'none', printColor: '#ffffff' },
    bottom: { kind: kind === 'dress' ? 'skirt' : 'jeans', color: kind === 'dress' ? top : low, trim: '#15151a' },
    shoes: { color: n % 4 === 0 ? '#e8e2d2' : '#1c1a1a', sole: '#141414', accent: top }, gear: 'none', gearColor: '#334455', build: (['avg', 'slim', 'avg', 'stocky'] as const)[n % 4], weight: 0,
  };
  return registerSpec(spec);
}

// ---------------------------------------------------------------- AFTERSLOTH

export function buildClub(deps: RoomDeps): Room {
  const def = INTERIORS.club; const { w, d } = def;
  // CLUBROOM: the room, the booth, its lights and what moves are in clubDress.ts
  const dress = dressClub(deps);
  const g = dress.group;
  const TILES_X = 6, TILES_Z = 4, tw = 1.5; // the dance floor the crowd keeps to
  const bx = 0, bz = -d / 2 + 1.0;

  // people. CLUB2: on the realistic bodies when they run (clubFolk, filled once the player is in), else our own
  const rng = new Rng('aftersloth');
  const folk = clubFolk.current;
  const count = folk ? folk.floor : Math.max(12, Math.min(20, deps.dancerCount ?? 16));
  // a loose grid with a jitter, so that nobody stands inside anybody
  const cols = Math.ceil(Math.sqrt(count * 1.6)), rows = Math.ceil(count / cols), cw = (TILES_X * tw - 1.4) / cols, ch = (TILES_Z * tw - 1.6) / rows;
  const places = Array.from({ length: count }, (_, i) => ({
    x: -(cols * cw) / 2 + (i % cols + 0.5 + (Math.floor(i / cols) % 2 ? 0.22 : -0.22) + (rng.next() - 0.5) * 0.3) * cw,
    z: -0.8 - (rows * ch) / 2 + (Math.floor(i / cols) + 0.5 + (rng.next() - 0.5) * 0.3) * ch,
    heading: rng.range(-1, 1) + (rng.next() < 0.7 ? 0 : Math.PI), seed: i * 1.7 + rng.next() * 3,
  }));
  // CLUB3: the two by the couches sit on them now
  const wall = CLUB_SEATS.guests, drops: number[] = [];
  const dancers: Array<{ m: HumanModel; seed: number; reels?: { x: number; z: number } }> = [];
  // CLUB4: the one on the floor nearest the door has had too much
  const reeler = places.reduce((best, p, i) => (p.z > places[best].z ? i : best), 0);
  const guests: HumanModel[] = [];
  const stand = (m: HumanModel, i: number): void => {
    if (i < count) { const p = places[i]; place(m, p.x, p.z, p.heading); dancers.push({ m, seed: p.seed, reels: i === reeler ? p : undefined }); }
    else {
      const p = wall[i - count]; place(m, p.x, p.z, p.heading); guests.push(m);
      drops[guests.length - 1] = sitPose(m, p.y);
      m.group.traverse((o) => { o.frustumCulled = false; });      // the skin's bounds are a standing body's
    }
    g.add(m.group);
  };
  if (!folk) for (let i = 0; i < count + wall.length; i++) stand(figure(deps.materials, rng.fork(`dancer${i}`), { variant: nightOut(i) }), i);
  const dj = figure(deps.materials, new Rng('dj-sloth'), { variant: 'dj' });
  /** on the stage behind the decks, where Los Fiesta stands too (friendsInside.ts), or aside on it */
  const djAt = (on: boolean): void => { place(dj, on ? bx + 2.3 : bx, on ? bz - 0.15 : -6.05, Math.PI); dj.group.position.y = 0.35; };
  djAt(false); g.add(dj.group);
  const bartender = figure(deps.materials, new Rng('bartender'), { variant: 'ba-durag' });
  place(bartender, w / 2 - 0.52, 1.4, -Math.PI / 2); g.add(bartender.group);      // behind the counter
  // CLUB4: the patrons, the drunk ones and the couple (clubLife.ts); they come one a frame once the player is in
  installClubWc(() => clubFolk.current
    ? clubFolk.current.make(clubFolk.current.floor + clubFolk.current.wall + EXTRAS.length, Infinity, new Set())
    : figure(deps.materials, new Rng('wc-patron'), { variant: nightOut(9) }));
  const life = createClubLife({
    group: g, say: deps.fx?.say,
    make: (k) => folk
      ? folk.make(count + wall.length + k, came < 0 ? 0 : Infinity, new Set(g.children.map((c) => c.userData.rocket as string | undefined).filter((n): n is string => !!n)))
      : figure(deps.materials, rng.fork(`extra${k}`), { variant: nightOut(k + 5) }),
  });
  g.userData.life = life.people; // by place (clubLife's EXTRAS): for a later mission
  const bare = textureTier() === 'low' || textureTier() === 'phone';
  for (const p of EXTRAS) if (!p.seat && !(bare && p.role === 'talk')) dress.kit.col.solid(p.x, p.z, 0.36, 0.36);
  let inside = false;
  // realistic people are put in one a frame (the first ones under the black of the door), and taken out again on leaving
  let came = -1;
  const queue: number[] = [];
  const arrive = (t: number): void => {
    if (!inside) return;
    if (came < 0) came = t;
    if (!queue.length) { life.arrive(); return; }
    const taken = new Set(g.children.map((c) => c.userData.rocket as string | undefined).filter((n): n is string => !!n));
    for (let k = 0; k < queue.length; k++) {
      const m = folk!.make(queue[k], t - came, taken);
      if (m) { stand(m, queue[k]); queue.splice(k, 1); return; }
    }
    life.arrive();
  };
  const empty = (): void => {
    for (const m of [...dancers.map((d) => d.m), ...guests]) { g.remove(m.group); m.group.traverse((o) => (o as THREE.SkinnedMesh).skeleton?.dispose()); }
    dancers.length = 0; guests.length = 0; queue.length = 0;
    life.empty();
  };

  let aside = false;
  // CLUB3: the big speakers. The player only; where he comes to is the empty sofa
  let daze: ReturnType<typeof startSpeakerDaze> | null = null, quiet = false, beaten = -1;
  const stopDaze = (): void => { daze?.stop(); daze = null; };
  return {
    id: 'club', group: g, spawn: SPAWN(d), dancers: count,
    enter() {
      stopDaze(); daze = startSpeakerDaze(def.origin, CLUB_SEATS.wake, deps.fx, () => !quiet);
      inside = true;
      if (folk) { empty(); came = -1; folk.ask(); for (let i = 0; i < count + wall.length; i++) queue.push(i); }
    },
    leave() { inside = false; stopDaze(); life.empty(); if (folk) { empty(); folk.done(); } },
    busy: () => daze?.daze.stage === 'down',
    makeWay(on) { aside = on; djAt(on); },
    spots: [
      EXIT_SPOT(d, 'Leave Aftersloth'),
      { id: 'booth', kind: 'dj', x: bx, z: bz + 1.4, r: 1.7, label: 'Take the decks' },
      { id: 'bar', kind: 'bar', x: w / 2 - 2.0, z: 1.4, r: 1.8, label: 'Order a drink ($6)' },
      { id: 'wc-door', kind: 'go', x: WC_DOOR.x, z: d / 2 - 0.75, r: 1.0, label: 'Go to the restroom', to: WC_ID, at: WC_ARRIVE },
    ],
    camera: dress.camera,
    update(t, beat) {
      const lvl = beat.dark ? 0 : Math.max(0.15, beat.level);
      dress.update(t, beat);
      arrive(t);
      dancers.forEach((dn) => {
        if (!dn.reels) { clubDance(dn.m, t, beat.index + beat.phase, lvl, dn.seed); return; }
        clubDance(dn.m, t, (beat.index + beat.phase) * 0.63 + 0.5, lvl, dn.seed); life.stumble(dn.m, t, dn.reels);
      });
      life.update(t, beat, daze?.where() ?? null);
      danceFigure(dj, t, beat.index + beat.phase, 0.4, 0.3);
      if (!aside) for (let k = 0; k < 2; k++) { dj.arms[k].rotation.x = 0.4 + (k ? Math.sin(t * 6) * 0.06 : 0); dj.arms[k].rotation.z = (k ? 1 : -1) * 0.24; dj.elbows[k].rotation.x = 0.92 - (k ? Math.sin(t * 6) * 0.05 : 0); }      // hands over the decks
      idle(bartender, t, 5); guests.forEach((m, i) => { idle(m, t, 7 + i); m.rig.position.y += drops[i]; });
      quiet = !!beat.dark;
      if (beat.index !== beaten) { beaten = beat.index; daze?.beat(); }
    },
  };
}

export function buildRoom(id: InteriorId, deps: RoomDeps): Room {
  const own = INTERIORS[id].build; if (own) return own(deps); // INSIDE1
  const venue = venueOfInterior(id);
  if (venue) { const r = buildVenueRoom(venue, deps); return { ...r, id, dancers: 0 }; } // VENUES
  return id === 'deli' ? buildDeli(deps) : id === 'club' ? buildClub(deps) : buildHome(deps);
}
