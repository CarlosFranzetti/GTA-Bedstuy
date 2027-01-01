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
import { extraScene, sceneRunner } from './extra';
import { OPENING, SCENES } from './scenes';
import { cutscenesOn, markSeen, sceneSeen } from './settings';
import type { Anchor, AnchorId, Line, MapName, Scene, Shot, StageActor, Track } from './types';
import type { SceneView } from './view';
import { hushFiles, sayFile } from './voice';

export type ScenePed = Pick<Pedestrian, 'body' | 'state' | 'person' | 'isMinor' | 'isFree' | 'npcBusy' | 'script' | 'holdAt' | 'releaseHold'>;
export interface SceneCar { body: Body2D; driver: string | null; speed: number; damage: number; spec: { length: number; type: string } }
export interface ScenePlayer {
  body: Body2D; prevPos: { x: number; z: number }; prevHeading: number;
  readonly inVehicle: boolean; readonly isEntering: boolean; readonly isVaulting: boolean; readonly isDown: boolean;
  control(input: Input, yaw: number): void;
  /** CUTDROP: what is drawn of him (a shot he is not in hides it) */
  object3D?: { visible: boolean };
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
  /** CUTDROP: how loud recorded lines are, 0 to 1 (default 1) */
  volume?(): number;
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
  | { kind: 'stage'; ped: StageActor }
  | { kind: 'player' };
interface Move { track: Track; x0: number; z0: number; x1: number; z1: number; len: number; face: number | null; way?: { x: number; z: number; speed: number }[]; wi?: number; posed?: boolean }
/** what was said when, for whoever makes a film of a scene: seconds from the scene's start */
export interface SaidLine { t: number; shot: string; who: string; line: string; audio: string | null; gain: number }
const LINE_HOLD = 2.4;
/** a small shake of the head: radians of turn `t` seconds after it starts (two looks each way, dying out) */
export const headShake = (t: number): number => (t <= 0 || t >= 1.8 ? 0 : Math.sin(t * Math.PI * 2 * 1.4) * 0.3 * Math.sin((t / 1.8) * Math.PI));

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
  // ---- CUTDROP
  private lineI = 0;
  private capUntil = Infinity;
  private heroShown: boolean | null = null;
  private shook = 0;
  /** every line said since the scene began (kept after it ends, until the next one starts) */
  readonly said: SaidLine[] = [];
  /** 0 clear, 1 black: the fade of this moment */
  get fade(): number {
    const s = this.shot; if (!s) return 0;
    if (s.black) return 1;
    const a = s.fadeIn ? 1 - this.t / s.fadeIn : 0, b = s.fadeOut ? 1 - (s.seconds - this.t) / s.fadeOut : 0;
    return Math.max(0, Math.min(1, Math.max(a, b)));
  }
  /** the caption on screen now, for a film of the scene */
  caption: { line: string; who: string } = { line: '', who: '' };

  constructor(private readonly host: SceneHost) { sceneRunner.current = this; }
  /** CUTPREP: may a scene play at all on this page */
  get allowed(): boolean { return this.host.enabled !== false && cutscenesOn(); }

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
    const scene = SCENES.find((s) => s.id === id) ?? extraScene(id), shots = scene?.shots.filter((s) => !s.map || s.map === h.map) ?? [];
    if (!scene || shots.length === 0 || (scene.map && scene.map !== h.map) || (scene.stage && !scene.stage.ready())) return false;
    this.said.length = 0; this.heroShown = p.object3D ? p.object3D.visible : null;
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

  /** CUTDROP: the shots a scene would play on this map, in order, for whoever films it (empty: no such scene here). */
  plan(id: string): { id: string; seconds: number }[] {
    const scene = SCENES.find((s) => s.id === id) ?? extraScene(id);
    return !scene || (scene.map && scene.map !== this.host.map) ? [] : scene.shots.filter((s) => !s.map || s.map === this.host.map).map((s) => ({ id: s.id, seconds: s.seconds }));
  }
  /** the folder of the playing scene's voice files, from the site's root */
  get voice(): string | null { return this.scene?.voice ?? null; }

  /** Ends the scene now, from any moment, with the same result as watching it. */
  skip(): void { if (this.scene && this.total >= SKIP_AFTER) this.finish(true); }
  /** The same without the short guard (the page is going away). */
  abort(): void { if (this.scene) this.finish(true); }

  step(dt: number): void {
    if (!this.scene || !(dt > 0)) return;
    // REVIEW10: a scene that breaks part way ends as if skipped, so the input is not left shut and the player off the street
    try { this.advance(dt); } catch (err) { console.warn(`[cutscene] ${this.id} stopped`, err); if (this.scene) this.finish(true); }
  }

  private advance(dt: number): void {
    this.t += dt; this.total += dt;
    while (this.t >= this.shots[this.i].seconds) {
      const over = this.t - this.shots[this.i].seconds;
      if (this.i + 1 >= this.shots.length) { this.finish(false); return; }
      this.cut(this.i + 1); this.t = over;
    }
    for (const [who, m] of this.moves) { this.moveCar(this.cast.get(who), m); this.walk(who, m); }
    this.scene!.stage?.step(dt);
    this.speak();
    this.host.view?.fade?.(this.fade);
  }

  /** CUTDROP: a person on a way of marks takes the next one as they reach each; standing, they may turn to somebody; a pose starts at its moment. */
  private walk(who: string, m: Move): void {
    const c = this.cast.get(who), tr = m.track;
    if (tr.pose && !m.posed && this.t >= (tr.poseAt ?? 0)) { m.posed = true; if (c?.kind === 'stage') this.scene!.stage?.pose(who, tr.pose); else if (c?.kind === 'player') this.shook = this.total; }
    if (c?.kind === 'player' && tr.pose === 'shake' && m.posed) this.shake();
    if (!c || (c.kind !== 'ped' && c.kind !== 'stage')) return;
    const sc = c.ped.script, b = c.ped.body.pos;
    if (!sc) return;
    if (m.way && m.wi !== undefined) {
      if (this.t < (tr.wait ?? 0)) { sc.x = b.x; sc.z = b.z; return; }
      while (m.wi < m.way.length - 1 && Math.hypot(m.way[m.wi].x - b.x, m.way[m.wi].z - b.z) < Math.max(0.35, m.way[m.wi].speed * 0.12)) m.wi++;
      const w = m.way[m.wi];
      sc.x = w.x; sc.z = w.z; sc.speed = w.speed;
    }
    if (tr.faceWho) { const o = this.where(tr.faceWho); if (o) sc.face = heading(b, o); }
  }

  /** where an actor of this scene stands now */
  where(who: string): { x: number; z: number } | null {
    const c = this.cast.get(who);
    return !c ? null : c.kind === 'player' ? this.host.player.body.pos : c.kind === 'car' ? c.car.body.pos : c.ped.body.pos;
  }

  /** the player's head, turned a little after his own pose (he has no pose hook of his own) */
  private shake(): void {
    const head = (this.host.player as unknown as { model?: { head?: { rotation: { y: number } } } | null }).model?.head;
    if (head) head.rotation.y += headShake(this.total - this.shook);
  }

  private speak(): void {
    const s = this.shots[this.i], lines = s.lines;
    if (lines) {
      while (this.lineI < lines.length && lines[this.lineI].at <= this.t) this.say(s, lines[this.lineI++]);
      if (this.caption.line && this.t >= this.capUntil) this.show('', '');
    }
  }
  private say(s: Shot, l: Line): void {
    this.show(l.line, l.who ?? ''); this.capUntil = l.at + (l.hold ?? LINE_HOLD);
    this.said.push({ t: this.total - (this.t - l.at), shot: s.id, who: l.who ?? '', line: l.line, audio: l.audio ?? null, gain: l.gain ?? 1 });
    if (l.audio && this.scene?.voice) sayFile(`${this.scene.voice}/${l.audio}`, l.gain ?? 1, this.host.volume?.() ?? 1);
    if (l.react) { const c = this.cast.get(l.react.who); if (c && (c.kind === 'stage' || c.kind === 'ped')) (c.ped as StageActor).react?.(l.react.kind as never, null); }
  }
  private show(line: string, who: string): void { this.caption = { line, who }; this.host.view?.caption(line, who); }
  private anchorOf(s: Shot): Anchor { return this.scene?.anchors?.[s.anchor] ?? this.host.anchor(s.anchor as AnchorId); }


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
    const a = this.anchorOf(s), v = lensAt(s, t, a, l0.pose), on = s.follow && this.where(s.follow.who);
    if (on && !s.toGame) {
      // the lens goes with an actor: the same sums, measured from their feet
      const w = lensAt(s, t, { x: on.x, z: on.z, outX: a.outX }, l0.pose);
      v.look = w.look; if (s.follow!.mode === 'both') v.pos = w.pos;
    }
    c.position.set(v.pos.x, v.pos.y, v.pos.z);
    if (s.toGame) c.quaternion.copy(l0.quat); else c.lookAt(v.look.x, v.look.y, v.look.z);
    if (c.fov !== v.fov) { c.fov = v.fov; c.updateProjectionMatrix(); }
    if (!s.toGame) { focus.x = v.look.x; focus.z = v.look.z; }
  }

  // ---- inside

  private cut(i: number): void {
    this.i = i; this.t = 0;
    const s = this.shots[i], a = this.anchorOf(s), before = new Map(this.moves);
    this.moves.clear();
    this.lineI = 0; this.capUntil = Infinity;
    const hero = this.host.player.object3D;
    if (hero && this.heroShown !== null) hero.visible = this.heroShown && !s.hidePlayer;
    for (const track of s.actors ?? []) {
      // CUTDROP: no mark and no new way: they carry on as the last shot left them
      const old = before.get(track.who);
      if (!track.at && !track.to && !track.path && old && this.cast.has(track.who)) { this.moves.set(track.who, { ...old, track: { ...old.track, ...track, wait: 0 }, posed: track.pose ? false : old.posed }); if (!track.pose && track.pose !== old.track.pose && this.cast.get(track.who)?.kind === 'stage') this.scene!.stage?.pose(track.who, null); continue; }
      const here = track.at ? null : this.where(track.who);
      const who = this.actor(track, a);
      if (!who) continue; // nobody to borrow: the shot plays without them
      const p0 = here ?? ground(a, track.at ?? [0, 0]), way = track.path?.map((w) => ({ ...ground(a, [w[0], w[1]]), speed: w[2] }));
      const p1 = way ? way[way.length - 1] : track.to ? ground(a, track.to) : p0, f = track.face && ground(a, track.face);
      const first = way ? way[0] : p1;
      const m: Move = { track, x0: p0.x, z0: p0.z, x1: p1.x, z1: p1.z, len: Math.hypot(p1.x - p0.x, p1.z - p0.z), face: f ? heading(p1, f) : null, way, wi: way ? 0 : undefined };
      const h0 = Math.hypot(first.x - p0.x, first.z - p0.z) > 0.05 ? heading(p0, first) : m.face ?? 0;
      if (who.kind === 'ped' || who.kind === 'stage') {
        if (!here) who.ped.holdAt(p0.x, p0.z, h0);
        const hold = (track.wait ?? 0) > 0;
        who.ped.script = { x: hold ? p0.x : first.x, z: hold ? p0.z : first.z, speed: way ? way[0].speed : track.speed ?? WALK, face: m.face };
        if (who.kind === 'stage' && !track.pose) this.scene!.stage?.pose(track.who, null);
      }
      else if (who.kind === 'player') { if (this.hero?.solid) this.putPlayer(p0.x, p0.z, h0); else continue; }
      this.moves.set(track.who, m);
      this.moveCar(who, m);
    }
    this.show(s.lines ? '' : s.line ?? '', s.lines ? '' : s.who ?? '');
    if (!s.lines && s.line) this.said.push({ t: this.total, shot: s.id, who: s.who ?? '', line: s.line, audio: null, gain: 1 });
    this.host.view?.fade?.(this.fade);
  }

  private actor(track: Track, a: Anchor): Borrowed | null {
    const have = this.cast.get(track.who);
    if (have) return have;
    if (track.cast === 'stage') {
      const p0 = ground(a, track.at ?? [0, 0]), ped = this.scene?.stage?.actor(track.who, p0, 0);
      if (!ped) return null;
      this.host.physics.removeBody(ped.body.id); // nothing knocks an actor about; the stage takes them away at the end
      const got: Borrowed = { kind: 'stage', ped };
      this.cast.set(track.who, got);
      return got;
    }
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
    this.scene!.stage?.end();
    hushFiles();
    if (h.player.object3D && this.heroShown !== null) h.player.object3D.visible = this.heroShown;
    this.heroShown = null; this.caption = { line: '', who: '' };
    h.view?.fade?.(0);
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
