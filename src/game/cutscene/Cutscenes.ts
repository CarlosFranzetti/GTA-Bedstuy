/**
 * Plays the scenes of `scenes.ts` in the running game. The simulation goes on; the player's input does not reach it. main.ts calls
 * `step(dt)` at the end of every simulation step, `camera()` in place of the game camera, and `control()` in place of `player.control`.
 * People and cars are borrowed from the street and put back exactly where they were, and so are the player and the camera, whether
 * the scene ran to its end or was skipped.
 */
import type { PerspectiveCamera, Quaternion, Vector3 } from 'three';
import type { Body2D } from '@/world/types';
import type { Input } from '@/core/Input';
import type { Pedestrian } from '@/entities/Pedestrian';
import { angleDiff } from '@/core/Math2';
import { PED_SPECS } from '@/textures/painters/ped';
import { ground, lensAt, type LensPose } from './camera';
import { OPENING, SCENES } from './scenes';
import { cutscenesOn, markSeen, sceneSeen } from './settings';
import type { Anchor, AnchorId, MapName, Scene, Shot, Track } from './types';
import type { SceneView } from './view';

export type ScenePed = Pick<Pedestrian, 'body' | 'state' | 'person' | 'isMinor' | 'isFree' | 'npcBusy' | 'script' | 'holdAt' | 'releaseHold'>;
export interface SceneCar { body: Body2D; driver: string | null; speed: number; damage: number; spec: { length: number; type: string } }
export interface ScenePlayer {
  body: Body2D; prevPos: { x: number; z: number }; prevHeading: number;
  readonly inVehicle: boolean; readonly isEntering: boolean; readonly isVaulting: boolean; readonly isDown: boolean;
  control(input: Input, yaw: number): void;
}
export interface SceneHost {
  player: ScenePlayer;
  camera: PerspectiveCamera;
  map: MapName;
  anchor(id: AnchorId): Anchor;
  peds(): readonly ScenePed[];
  cars(): readonly SceneCar[];
  /** The scene's people leave the collision world, so nothing can knock them, or the player, about. */
  physics: { addBody(b: Body2D): void; removeBody(id: string): void };
  /** Close or open the game's input gate. */
  gate(closed: boolean): void;
  /** Mission markers and other things that belong to play, not to a scene. */
  chrome?(shown: boolean): void;
  onEnd?(id: string, skipped: boolean): void;
  view?: SceneView | null;
  /** Hold the lens still (the reader asked the system for less motion). */
  still?: boolean;
  /** false: no scene ever starts (review scripts). */
  enabled?: boolean;
}

const WALK = 1.35, STEP = 1 / 60;
/** A key held from before the scene (the Space that started the game) must not skip it. */
export const SKIP_AFTER = 0.35;
/** Borrow nobody nearer than this to the player (m): they would vanish in plain sight when they are put back. */
const BORROW_FROM = 10;
const CAR_TYPES = new Set(['sedan', 'hatch', 'coupe', 'suv', 'wagon', 'crossover', 'minivan']);

const heading = (from: { x: number; z: number }, to: { x: number; z: number }): number => Math.atan2(to.x - from.x, -(to.z - from.z));

type Borrowed =
  | { kind: 'ped'; ped: ScenePed; x: number; z: number; h: number }
  | { kind: 'car'; car: SceneCar; x: number; z: number; h: number }
  | { kind: 'player' };
interface Move { track: Track; x0: number; z0: number; x1: number; z1: number; len: number; face: number | null }

export class Cutscenes {
  private scene: Scene | null = null;
  private shots: readonly Shot[] = [];
  private i = 0;
  private t = 0;
  private total = 0;
  private readonly cast = new Map<string, Borrowed>();
  private readonly moves = new Map<string, Move>();
  private hero: { x: number; z: number; h: number; solid: boolean } | null = null;
  private lens0: { pos: Vector3; quat: Quaternion; fov: number; pose: LensPose } | null = null;
  private gateTimer: ReturnType<typeof setTimeout> | undefined;

  constructor(private readonly host: SceneHost) {}

  get active(): boolean { return this.scene !== null; }
  get id(): string | null { return this.scene?.id ?? null; }
  get shot(): Shot | null { return this.scene ? this.shots[this.i] : null; }
  /** Seconds since the scene began. */
  get time(): number { return this.total; }

  /** The opening. False when it is switched off or cannot play: the caller goes straight to the game. */
  opening(): boolean { return this.play(OPENING); }
  /** The scene of a mission that has just started, the first time only. */
  mission(id: string): boolean {
    if (id === OPENING || sceneSeen(id) || !this.play(id)) return false;
    markSeen(id);
    return true;
  }

  play(id: string): boolean {
    const h = this.host, p = h.player;
    if (this.scene || h.enabled === false || !cutscenesOn() || p.isEntering || p.isVaulting || p.isDown) return false;
    const scene = SCENES.find((s) => s.id === id), shots = scene?.shots.filter((s) => !s.map || s.map === h.map) ?? [];
    if (!scene || shots.length === 0) return false;
    const c = h.camera, dir = c.getWorldDirection(c.position.clone());
    const at = c.position;
    this.lens0 = { pos: at.clone(), quat: c.quaternion.clone(), fov: c.fov, pose: { pos: { x: at.x, y: at.y, z: at.z }, look: { x: at.x + dir.x * 8, y: at.y + dir.y * 8, z: at.z + dir.z * 8 }, fov: c.fov } };
    const solid = !p.inVehicle;
    this.hero = { x: p.body.pos.x, z: p.body.pos.z, h: p.body.heading, solid };
    if (solid) { h.physics.removeBody(p.body.id); p.body.vel.x = 0; p.body.vel.z = 0; }
    clearTimeout(this.gateTimer);
    h.gate(true); h.chrome?.(false);
    this.scene = scene; this.shots = shots; this.total = 0;
    h.view?.begin(() => this.skip());
    // a first shot that cannot be set up (a missing anchor) must not leave the input shut and the player off the street
    try { this.cut(0); } catch (err) { console.warn(`[cutscene] ${id} could not start`, err); this.finish(true); return false; }
    return true;
  }

  /** Ends the scene now, from any moment, with the same result as watching it. */
  skip(): void { if (this.scene && this.total >= SKIP_AFTER) this.finish(true); }
  /** The same without the short guard (the page is going away). */
  abort(): void { if (this.scene) this.finish(true); }

  step(dt: number): void {
    if (!this.scene || !(dt > 0)) return;
    this.t += dt; this.total += dt;
    while (this.t >= this.shots[this.i].seconds) {
      const over = this.t - this.shots[this.i].seconds;
      if (this.i + 1 >= this.shots.length) { this.finish(false); return; }
      this.cut(this.i + 1); this.t = over;
    }
    for (const [who, m] of this.moves) this.moveCar(this.cast.get(who), m);
  }

  /** In place of `player.control`: he stands, or walks to his mark. A car he sits in is held on the brake. */
  control(): void {
    const p = this.host.player, m = this.moves.get('player');
    const b = p.body.pos, d = m && !p.inVehicle ? Math.hypot(m.x1 - b.x, m.z1 - b.z) : 0, go = d > 0.3;
    p.control({ caps: false, axis: (_n: string[], pos: string[]) => (go && pos.includes('KeyW') ? 1 : 0), isDown: (c: string) => (p.inVehicle ? c === 'Space' : c === 'AltLeft'), consume: () => false } as unknown as Input, m && go ? heading(b, { x: m.x1, z: m.z1 }) : p.body.heading);
    if (m && !go && m.face !== null) p.body.heading += angleDiff(p.body.heading, m.face) * 0.12;
  }

  /** Writes the lens, and moves `focus` (shadow box, depth of field) to what it looks at. `alpha`: how far the drawn frame is into the step. */
  camera(focus: { x: number; z: number }, alpha = 1): void {
    const s = this.shot, l0 = this.lens0;
    if (!s || !l0) return;
    const c = this.host.camera, t = this.host.still ? (s.toGame ? s.seconds : 0) : Math.max(0, this.t - (1 - Math.min(1, Math.max(0, alpha))) * STEP);
    const v = lensAt(s, t, this.host.anchor(s.anchor), l0.pose);
    c.position.set(v.pos.x, v.pos.y, v.pos.z);
    if (s.toGame) c.quaternion.copy(l0.quat); else c.lookAt(v.look.x, v.look.y, v.look.z);
    if (c.fov !== v.fov) { c.fov = v.fov; c.updateProjectionMatrix(); }
    if (!s.toGame) { focus.x = v.look.x; focus.z = v.look.z; }
  }

  // ---- inside

  private cut(i: number): void {
    this.i = i; this.t = 0;
    const s = this.shots[i], a = this.host.anchor(s.anchor);
    this.moves.clear();
    for (const track of s.actors ?? []) {
      const who = this.actor(track);
      if (!who) continue; // nobody to borrow: the shot plays without them
      const p0 = ground(a, track.at), p1 = track.to ? ground(a, track.to) : p0, f = track.face && ground(a, track.face);
      const m: Move = { track, x0: p0.x, z0: p0.z, x1: p1.x, z1: p1.z, len: Math.hypot(p1.x - p0.x, p1.z - p0.z), face: f ? heading(p1, f) : null };
      const h0 = m.len > 0.05 ? heading(p0, p1) : m.face ?? 0;
      if (who.kind === 'ped') { who.ped.holdAt(p0.x, p0.z, h0); who.ped.script = { x: p1.x, z: p1.z, speed: track.speed ?? WALK, face: m.face }; }
      else if (who.kind === 'player') { if (this.hero?.solid) this.putPlayer(p0.x, p0.z, h0); else continue; }
      this.moves.set(track.who, m);
      this.moveCar(who, m);
    }
    this.host.view?.caption(s.line ?? '', s.who ?? '');
  }

  private actor(track: Track): Borrowed | null {
    const have = this.cast.get(track.who);
    if (have) return have;
    const h = this.host, me = this.hero!;
    const far = (b: Body2D): number => Math.hypot(b.pos.x - me.x, b.pos.z - me.z);
    const free = (id: string): boolean => { for (const c of this.cast.values()) if ((c.kind === 'ped' && c.ped.body.id === id) || (c.kind === 'car' && c.car.body.id === id)) return false; return true; };
    let out: Borrowed | null = null, best = Infinity;
    if (track.who === 'player') out = { kind: 'player' };
    else if (track.cast === 'car') {
      for (const car of h.cars()) {
        const d = far(car.body);
        if (car.driver !== null || d < BORROW_FROM * 2 || d >= best || Math.abs(car.speed) > 0.01 || car.damage > 0.1 || !CAR_TYPES.has(car.spec.type) || !free(car.body.id)) continue;
        best = d; out = { kind: 'car', car, x: car.body.pos.x, z: car.body.pos.z, h: car.body.heading };
      }
    } else {
      const sex = track.cast === 'man' ? 'm' : track.cast === 'woman' ? 'f' : null;
      for (const ped of h.peds()) {
        const near = far(ped.body), who = PED_SPECS.find((q) => q.id === ped.person?.id), d = near + (track.group && who?.group !== track.group ? 1e4 : 0);
        // a scene hands people a part and sometimes a joke: nobody in religious dress is ever cast in one
        if (who && (who.group === 'hj' || who.hat === 'hijab' || who.hair === 'peyot')) continue;
        if (ped.isMinor || !ped.isFree || ped.npcBusy || ped.state !== 'walking' || near < BORROW_FROM || d >= best || (sex && ped.person && ped.person.sex !== sex) || !free(ped.body.id)) continue;
        best = d; out = { kind: 'ped', ped, x: ped.body.pos.x, z: ped.body.pos.z, h: ped.body.heading };
      }
    }
    if (!out) return null;
    if (out.kind === 'ped') h.physics.removeBody(out.ped.body.id);
    if (out.kind === 'car') h.physics.removeBody(out.car.body.id);
    this.cast.set(track.who, out);
    return out;
  }

  /** A car is laid on its line by the clock of the shot, slowing into its mark; its speed turns the wheels. */
  private moveCar(who: Borrowed | undefined, m: Move): void {
    if (who?.kind !== 'car') return;
    const s = this.shots[this.i].seconds, k = Math.min(1, this.t / s), b = who.car.body, e = 1 - (1 - k) * (1 - k), v = (2 * (1 - k) * m.len) / s;
    const ux = m.len > 0 ? (m.x1 - m.x0) / m.len : 0, uz = m.len > 0 ? (m.z1 - m.z0) / m.len : 0;
    b.pos.x = m.x0 + ux * m.len * e; b.pos.z = m.z0 + uz * m.len * e; b.vel.x = ux * v; b.vel.z = uz * v;
    if (m.len > 0) b.heading = heading({ x: m.x0, z: m.z0 }, { x: m.x1, z: m.z1 });
  }

  private putPlayer(x: number, z: number, h: number): void {
    const p = this.host.player, b = p.body;
    b.pos.x = x; b.pos.z = z; b.vel.x = 0; b.vel.z = 0; b.heading = h;
    p.prevPos.x = x; p.prevPos.z = z; p.prevHeading = h;
  }

  private finish(skipped: boolean): void {
    const h = this.host, id = this.scene!.id, me = this.hero!, l = this.lens0!, soft = !skipped && !!this.shots[this.i].toGame;
    this.moves.clear();
    this.control(); // no walk order is left behind
    for (const c of this.cast.values()) {
      if (c.kind === 'ped') {
        c.ped.script = null; c.ped.holdAt(c.x, c.z, c.h); c.ped.releaseHold();
        if (h.peds().includes(c.ped)) h.physics.addBody(c.ped.body); // the crowd may have retired them meanwhile
      } else if (c.kind === 'car') {
        const b = c.car.body;
        b.pos.x = c.x; b.pos.z = c.z; b.heading = c.h; b.vel.x = 0; b.vel.z = 0;
        if (h.cars().includes(c.car)) h.physics.addBody(b);
      }
    }
    this.cast.clear();
    if (me.solid) { this.putPlayer(me.x, me.z, me.h); h.physics.addBody(h.player.body); }
    h.camera.position.copy(l.pos); h.camera.quaternion.copy(l.quat); h.camera.fov = l.fov; h.camera.updateProjectionMatrix();
    this.scene = null; this.hero = null; this.lens0 = null;
    h.view?.end(soft);
    h.chrome?.(true);
    // one tick later: the key that skipped must reach the closed gate, so it is not also a jump
    this.gateTimer = setTimeout(() => { if (!this.scene) h.gate(false); }, 0);
    h.onEnd?.(id, skipped);
  }
}

/** The sidewalk in front of a door on Throop Ave (which runs along x = 0 on both maps): out is toward the roadway. */
export const throopAnchor = (p: { x: number; z: number }): Anchor => ({ x: p.x, z: p.z, outX: p.x < 0 ? 1 : -1 });
