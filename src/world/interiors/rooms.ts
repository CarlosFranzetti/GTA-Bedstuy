/** The three rooms. Local coordinates: centre (0,0), x east, z south, the door is in the south wall (z = +d/2). */
import * as THREE from 'three';
import { Rng } from '@/core/Rng';
import type { HumanModel } from '@/entities/models/humanModel';
import type { PedOptions } from '@/entities/models/pedBody';
import { buildPerson as buildPedModel } from '@/entities/models/pedMesh';
import type { IMaterialLibrary, IWorld2D } from '../types';
import { INTERIORS, type InteriorId } from './defs';
import { basic, box, RoomColliders, shell } from './parts';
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
  give(item: string): void }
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
}

export interface RoomDeps { world: IWorld2D; materials: IMaterialLibrary; dancerCount?: number; getHour?: () => number }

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

/** Dance: knees bend on the beat, arms pump, torso twists. */
export function danceFigure(model: HumanModel, t: number, phase: number, level: number, seed: number): void {
  const bob = Math.sin(phase * Math.PI * 2 + seed);
  const k = 0.18 + 0.5 * level;
  model.rig.position.y = -Math.abs(bob) * 0.06 * (0.4 + level);
  model.knees[0].rotation.x = -Math.max(0, bob) * k; model.knees[1].rotation.x = -Math.max(0, -bob) * k;
  model.legs[0].rotation.x = Math.max(0, bob) * k * 0.5; model.legs[1].rotation.x = Math.max(0, -bob) * k * 0.5;
  const up = seed % 3 < 1 ? 1 : 0;
  model.arms[0].rotation.x = -(up ? 2.4 : 0.4) * (0.4 + 0.6 * Math.max(0, bob)) * (0.5 + level);
  model.arms[1].rotation.x = -(up ? 2.0 : 0.3) * (0.4 + 0.6 * Math.max(0, -bob)) * (0.5 + level);
  model.elbows[0].rotation.x = 0.5 + 0.4 * bob; model.elbows[1].rotation.x = 0.5 - 0.4 * bob;
  model.torso.rotation.y = Math.sin(phase * Math.PI + seed) * 0.25 * (0.5 + level);
  model.hips.rotation.y = -model.torso.rotation.y * 0.8;
  model.head.rotation.x = 0.12 * bob;
  model.head.rotation.y = Math.sin(t * 0.7 + seed) * 0.2;
}

function figure(materials: IMaterialLibrary, rng: Rng, opts: PedOptions = {}): HumanModel {
  return buildPedModel(materials, rng, opts);
}

// ---------------------------------------------------------------- AFTERSLOTH

export function buildClub(deps: RoomDeps): Room {
  const def = INTERIORS.club; const { w, d, h } = def;
  const g = new THREE.Group(); g.name = 'interior-club';
  g.add(shell(w, d, h, { floor: '#0b0b12', wall: '#14101c', ceil: '#07070b', trim: '#ff2d95' }));
  const col = new RoomColliders(deps.world, def.origin.x, def.origin.z, 'club'); col.walls(w, d);

  // dance floor of 6 x 4 tiles that change colour on the beat
  const TILES_X = 6, TILES_Z = 4, tw = 1.5;
  const palette = ['#ff2d95', '#00d4ff', '#9b5de5', '#ffd60a'].map((c) => basic({ color: c }));
  const dark = basic({ color: '#15101f' });
  const tiles: THREE.Mesh[] = [];
  const geo = new THREE.PlaneGeometry(tw - 0.06, tw - 0.06);
  for (let i = 0; i < TILES_X; i++) for (let j = 0; j < TILES_Z; j++) {
    const m = new THREE.Mesh(geo, dark);
    m.rotation.x = -Math.PI / 2;
    m.position.set((i - (TILES_X - 1) / 2) * tw, 0.012, -0.8 + (j - (TILES_Z - 1) / 2) * tw);
    g.add(m); tiles.push(m);
  }
  // DJ booth on a stage along the north wall
  g.add(box(7, 0.35, 2.4, '#1a1426', 0, 0.175, -d / 2 + 1.3));
  const bx = 0, bz = -d / 2 + 1.0;
  g.add(box(3.2, 0.95, 0.8, '#222232', bx, 0.35 + 0.475, bz + 0.5)); col.solid(bx, bz + 0.5, 3.2, 0.8);
  g.add(box(0.8, 0.05, 0.5, '#cfcfcf', bx - 1.0, 1.32, bz + 0.5)); g.add(box(0.8, 0.05, 0.5, '#cfcfcf', bx + 1.0, 1.32, bz + 0.5));
  g.add(box(0.5, 0.07, 0.5, '#101018', bx, 1.32, bz + 0.5));
  // speakers
  for (const sx of [-3.4, 3.4]) { g.add(box(0.9, 1.9, 0.7, '#0c0c10', sx, 0.35 + 0.95, -d / 2 + 0.6)); col.solid(sx, -d / 2 + 0.6, 0.9, 0.7); g.add(box(0.5, 0.5, 0.05, '#222', sx, 1.0, -d / 2 + 0.97)); }
  // bar along the east wall
  g.add(box(0.8, 1.05, 6, '#2c1d33', w / 2 - 0.8, 0.525, 1.4)); col.solid(w / 2 - 0.8, 1.4, 0.8, 6);
  g.add(box(0.9, 0.05, 6.1, '#ff2d95', w / 2 - 0.8, 1.07, 1.4));
  const bottles = ['#2ec4b6', '#ff9f1c', '#e71d36', '#9b5de5', '#06d6a0'];
  for (let i = 0; i < 12; i++) g.add(box(0.1, 0.32, 0.1, bottles[i % 5], w / 2 - 0.15, 1.7, -1.2 + i * 0.5));
  g.add(box(0.12, 0.08, 6, '#00d4ff', w / 2 - 0.1, 1.5, 1.4));
  // couches along the west wall
  for (const z of [-0.5, 2.3]) { g.add(box(0.9, 0.45, 2.0, '#3b1d4d', -w / 2 + 0.8, 0.225, z)); col.solid(-w / 2 + 0.8, z, 0.9, 2.0); }
  // neon sign over the stage
  g.add(box(3.4, 0.5, 0.04, '#ff2d95', 0, 3.2, -d / 2 + 0.05));
  // lasers: thin additive beams hanging from the ceiling, fanned by the beat
  const lasers: THREE.Mesh[] = [];
  const laserGeo = new THREE.BoxGeometry(0.03, 0.03, 9);
  const laserMats = [basic({ color: '#00ffa8', additive: true, opacity: 0.8 }), basic({ color: '#ff2d95', additive: true, opacity: 0.8 }), basic({ color: '#00d4ff', additive: true, opacity: 0.8 })];
  for (let i = 0; i < 6; i++) {
    const pivot = new THREE.Group(); pivot.position.set((i - 2.5) * 2.4, h - 0.2, -1);
    const beam = new THREE.Mesh(laserGeo, laserMats[i % 3]); beam.position.z = 4.5; pivot.add(beam);
    g.add(pivot); lasers.push(pivot as unknown as THREE.Mesh);
  }
  // strobe: a ceiling-wide white additive plane
  const strobeMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
  const strobe = new THREE.Mesh(new THREE.PlaneGeometry(w - 1, d - 1), strobeMat);
  strobe.rotation.x = Math.PI / 2; strobe.position.y = h - 0.05; g.add(strobe);
  // glow wash on the floor (pulses)
  const washMat = new THREE.MeshBasicMaterial({ color: 0xff2d95, transparent: true, opacity: 0.12, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
  const wash = new THREE.Mesh(new THREE.PlaneGeometry(TILES_X * tw, TILES_Z * tw), washMat);
  wash.rotation.x = -Math.PI / 2; wash.position.set(0, 0.02, -0.8); g.add(wash);

  // people
  const rng = new Rng('aftersloth');
  const count = Math.max(12, Math.min(20, deps.dancerCount ?? 16));
  const dancers: Array<{ m: HumanModel; seed: number }> = [];
  for (let i = 0; i < count; i++) {
    const m = figure(deps.materials, rng.fork(`dancer${i}`));
    const px = (rng.next() - 0.5) * (TILES_X * tw - 1.2), pz = -0.8 + (rng.next() - 0.5) * (TILES_Z * tw - 1.2);
    place(m, px, pz, rng.range(-Math.PI, Math.PI));
    g.add(m.group); dancers.push({ m, seed: i * 1.7 + rng.next() * 3 });
  }
  const dj = figure(deps.materials, new Rng('dj-sloth'), { variant: 'dj' });
  place(dj, bx, bz - 0.15, Math.PI); g.add(dj.group);
  const bartender = figure(deps.materials, new Rng('bartender'), { variant: 'ba-durag' });
  place(bartender, w / 2 - 1.5, 1.4, -Math.PI / 2); g.add(bartender.group);
  const guests = [figure(deps.materials, new Rng('guest1')), figure(deps.materials, new Rng('guest2'))];
  place(guests[0], -w / 2 + 1.5, -0.5, Math.PI / 2); place(guests[1], -w / 2 + 1.5, 2.3, Math.PI / 2);
  guests.forEach((m) => g.add(m.group));

  let lastIdx = -1;
  return {
    id: 'club', group: g, spawn: SPAWN(d), dancers: count,
    spots: [
      EXIT_SPOT(d, 'Leave Aftersloth'),
      { id: 'booth', kind: 'dj', x: bx, z: bz + 1.4, r: 1.7, label: 'Take the decks' },
      { id: 'bar', kind: 'bar', x: w / 2 - 2.0, z: 1.4, r: 1.8, label: 'Order a drink ($6)' },
    ],
    update(t, beat) {
      const lvl = beat.dark ? 0 : Math.max(0.15, beat.level);
      lasers.forEach((p) => { p.visible = !beat.dark; });
      if (beat.index !== lastIdx) {
        lastIdx = beat.index;
        for (let i = 0; i < tiles.length; i++) {
          const on = ((i * 7 + beat.index * 3) % 5) < 2;
          tiles[i].material = on && !beat.dark ? palette[(i + beat.index) % 4] : dark;
        }
        washMat.color.set(['#ff2d95', '#00d4ff', '#9b5de5', '#ffd60a'][beat.index % 4]);
      }
      const pulse = Math.pow(1 - beat.phase, 3);
      washMat.opacity = beat.dark ? 0 : 0.05 + 0.25 * pulse * lvl;
      // strobe on the downbeat of every bar: short bursts
      strobeMat.opacity = beat.index % 4 === 0 && beat.phase < 0.12 ? 0.55 * lvl : (beat.index % 8 === 7 && beat.phase > 0.5 && Math.floor(beat.phase * 24) % 2 === 0 ? 0.35 * lvl : 0);
      const sweep = Math.sin((beat.index + beat.phase) * Math.PI / 2);
      lasers.forEach((p, i) => { p.rotation.y = Math.sin(t * 0.8 + i) * 0.5 + sweep * 0.25 * (i % 2 ? 1 : -1); p.rotation.x = -0.35 - 0.3 * Math.sin((beat.index + beat.phase) * 0.8 + i) * lvl; });
      dancers.forEach((dn) => danceFigure(dn.m, t, beat.index + beat.phase, lvl, dn.seed));
      danceFigure(dj, t, beat.index + beat.phase, 0.4, 0.3);
      dj.arms[0].rotation.x = -1.1; dj.arms[1].rotation.x = -1.2 + Math.sin(t * 6) * 0.15;
      idle(bartender, t, 5); guests.forEach((m, i) => idle(m, t, 7 + i));
    },
  };
}

export function buildRoom(id: InteriorId, deps: RoomDeps): Room {
  const own = INTERIORS[id].build; if (own) return own(deps); // INSIDE1
  const venue = venueOfInterior(id);
  if (venue) { const r = buildVenueRoom(venue, deps); return { ...r, id, dancers: 0 }; } // VENUES
  return id === 'deli' ? buildDeli(deps) : id === 'club' ? buildClub(deps) : buildHome(deps);
}
