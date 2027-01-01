/**
 * FRIENDS4: Berserker's "drop off" (docs/swarm/tasks/FRIENDS4.md; the owner's own telling, 31 Dec). Now and then, out with the cart, he
 * walks up to the player, says he has to bring stuff upstairs and that you should come and help, and then runs off with the cart, yelling.
 * Keep up to a door down the street and it is a short carry job (three boxes to the door, a few dollars and a line); do not, and he is gone
 * and back at his post later. Never while another job runs (so never during Golden Hour). Nothing here explains the shout. Captions only.
 */
import * as THREE from 'three';
import type { Vec2 } from '@/core/Math2';
import { hyp } from '@/core/Math2';
import { sceneRunner } from '@/game/cutscene/extra';
import { markSeen, sceneSeen } from '@/game/cutscene/settings';
import { DROP_CUT_ID } from './dropCut';
import type { MissionDef, ObjectiveDef } from '@/game/missions/types';
import { groundAt } from '@/world/Ground';
import type { Friends } from './friends';
import type { JobHost } from './jobs';

/** what he shouts: written as on screen; if a caption is ever spoken, it is said as `said` */
export const SHOUT = { text: 'VAGINE!', said: 'VAJ-een' } as const;
export const DROP_LINES = {
  ask: ['I have to bring stuff upstairs. You come, you help me.', 'Stuff has to go upstairs. Come. You help me.', 'Upstairs, I have to bring things. You come and help.'],
  run: 'I NEED TO GO TO DROP OFF!',
  door: 'Here. Three boxes. To the door. The stairs are inside, the stairs are mine.',
  done: ['Good. Strong. Next time, four boxes.', 'Drop off is dropped off. Thank you.', 'Fast. I counted. Three.'],
  alone: 'Where did you go? I dropped off alone.',
} as const;
export const DROP_TITLE = 'Drop Off';
export const DROP_PAY = 15;
/** how fast he runs with the cart, and the pavement he takes: south down east Throop, over the next cross street (he waits at the kerb for cars even now) */
export const RUN_SPEED = 3.5;
export const DROP_WAY: readonly Vec2[] = [{ x: 9.3, z: 68 }, { x: 9.3, z: 74.8 }, { x: 9.3, z: 90.2 }, { x: 9.3, z: 103 }];
/** east Throop's pavement, where the cart goes */
const PAVEMENT = { x0: 8.4, x1: 10.0, mid: 9.2, reach: 4.2 } as const;
type State = 'idle' | 'come' | 'ask' | 'run' | 'door' | 'job' | 'after' | 'alone';
type Starter = JobHost & { start?(id: string): boolean };

export class DropOff {
  state: State = 'idle';
  readonly tally = { offered: 0, kept: 0, carried: 0, alone: 0, filmed: 0 };
  /** CUTPREP: how often the film has been asked for and was not ready */
  private filmTries = 0;
  /** the door he stops at and the foot of the cart there, once he is there */
  door: Vec2 | null = null;
  private clock = 0;
  private t = 0;
  private yell = 0;
  private yells = 0;
  private nextTry = 45;
  private doneDay = -1;
  private seq = 0;
  private jobId: string | null = null;
  private boxes: THREE.Group | null = null;
  private atCart: Vec2 = { x: 0, z: 0 };

  constructor(private readonly f: Friends, private readonly rnd: () => number) {}

  get busy(): boolean { return this.state !== 'idle'; }
  private get m(): Starter | null { return this.f.missions as Starter | null; }
  private far(p: Vec2): number { const q = this.f.playerPos; return hyp(p.x - q.x, p.z - q.z); }

  /** Starts the bit now if it can be started (he is out with the cart, on his round, and no job runs). */
  begin(): boolean {
    const b = this.f.berserker, p = b.ped, m = this.m;
    if (this.busy || !p || !this.f.cart || b.doing !== 'cart' || b.booked || !m || m.isActive) return false;
    // only to somebody on his own pavement or just off it: he does not take the cart into the road
    if (Math.abs(this.f.playerPos.x - PAVEMENT.mid) > PAVEMENT.reach) return false;
    const film = this.film();
    if (film !== 'none') return film === 'played';
    const q = this.f.playerPos, dx = p.body.pos.x - q.x, dz = p.body.pos.z - q.z, d = hyp(dx, dz) || 1;
    if (!this.f.goTo({ x: Math.min(PAVEMENT.x1, Math.max(PAVEMENT.x0, q.x + (dx / d) * 2.3)), z: q.z + (dz / d) * 2.3 })) return false;
    b.pace = 1.5; this.state = 'come'; this.t = this.clock + 14; this.tally.offered++;
    return true;
  }

  /**
   * CUTPREP: the first time in a game the bit would start, the cutscene "Drop Off" tells it instead. 'played': it is on screen. 'wait': it
   * is still owed (he is in a car or wanted, or a body is loading): nothing happens now, and it is tried again shortly. 'none': the street
   * bit goes ahead (already seen, cutscenes off, no such scene on this map or phone, or it never got ready).
   * Seen is kept where the mission scenes keep theirs (settings.ts), so "New game" owes it again.
   */
  private film(): 'played' | 'wait' | 'none' {
    const r = sceneRunner.current;
    if (sceneSeen(DROP_CUT_ID) || !r || !r.allowed || r.plan(DROP_CUT_ID).length === 0) return 'none';
    if (this.f.calm) {
      if (r.play(DROP_CUT_ID)) { markSeen(DROP_CUT_ID); this.tally.filmed++; this.nextTry = this.clock + 90; return 'played'; }
      if (++this.filmTries > 15) return 'none'; // half a minute of asking: something will not load, so the bit is not held back for ever
    }
    this.nextTry = this.clock + 2;
    return 'wait';
  }

  update(dt: number, day: number): void {
    this.clock += dt;
    const b = this.f.berserker, p = b.ped, m = this.m;
    if (this.state === 'idle') {
      if (!p || b.doing !== 'cart' || this.doneDay === day || this.clock < this.nextTry) return;
      const d = this.far(p.body.pos);
      if (d < 5 || d > 22 || !m || m.isActive) return;
      this.nextTry = this.clock + 50;
      if (this.rnd() < 0.5 && this.begin()) this.doneDay = day;
      return;
    }
    // the man or his cart gone (a load, a reset), or another job took him: nothing is left standing
    if (!p || !this.f.cart || (this.state !== 'job' && this.state !== 'after' && m?.isActive)) { this.end(false); return; }
    const d = this.far(p.body.pos);
    switch (this.state) {
      case 'come':
        if (d < 2.9 || this.f.arrived || this.clock > this.t) { this.f.halt(true); this.f.caption(b.who, DROP_LINES.ask[this.seq++ % DROP_LINES.ask.length]); p.react('point', this.f.playerPos); this.state = 'ask'; this.t = this.clock + 3.2; }
        break;
      case 'ask':
        if (this.clock < this.t) break;
        this.f.goTo(DROP_WAY.filter((w) => w.z > p.body.pos.z + 1)); this.f.halt(false); b.pace = RUN_SPEED;
        this.f.caption(b.who, DROP_LINES.run); p.react('shout', null);
        this.state = 'run'; this.yell = this.clock + 2.4; this.yells = 0;
        break;
      case 'run':
        if (this.clock >= this.yell) { this.yell = this.clock + 2.6; this.f.caption(b.who, this.yells++ % 2 ? DROP_LINES.run : SHOUT.text); p.react('shout', null); }
        if (this.f.arrived) {
          this.f.halt(true);
          if (d < 16) { this.arriveAtDoor(); this.f.caption(b.who, DROP_LINES.door); this.state = 'door'; this.t = this.clock + 60; this.tally.kept++; }
          else this.goAlone();
        } else if (d > 75) this.goAlone();
        break;
      case 'door':
        if (d > 40 || this.clock > this.t) { this.goAlone(); break; }
        if (this.far(this.atCart) < 3.2) this.startJob();
        break;
      case 'job': {
        const st = this.jobId ? m?.statusOf(this.jobId) : null;
        this.showBoxes(st === 'complete' ? 6 : m?.objectiveIndex ?? 0);
        if (st === 'complete') { this.tally.carried++; this.f.caption(b.who, DROP_LINES.done[this.seq++ % DROP_LINES.done.length]); p.react('nod', this.f.playerPos); this.state = 'after'; this.t = this.clock + 7; }
        else if (st !== 'active') { this.state = 'after'; this.t = this.clock + 2; }
        break;
      }
      case 'after':
        if (this.clock >= this.t) this.end(true);
        break;
      case 'alone':
        if (this.f.sendOff()) { this.end(false); break; }      // round the corner, as far as anybody saw
        if (this.clock > this.t) this.end(true);               // watched all the while: he walks back to his round
        break;
    }
  }

  private goAlone(): void { this.tally.alone++; this.clearBoxes(); this.state = 'alone'; this.t = this.clock + 40; if (this.far(this.f.berserker.ped!.body.pos) < 30) this.f.caption(this.f.berserker.who, DROP_LINES.alone); }

  /** the door: straight in from the pavement at the end of the way, the last free step before the wall (seen 31 Dec: a shop front with a mat, not a stoop) */
  private arriveAtDoor(): void {
    const p = this.f.berserker.ped!.body.pos, solid = this.f.host.solidAt;
    let x = p.x + 0.9;
    for (let k = 0; k < 14 && !solid({ x: x + 0.25, z: p.z + 1.6 }, 0.3); k++) x += 0.25;
    this.door = { x, z: p.z + 1.6 };
    const c = this.f.cart!; this.atCart = { x: c.axle.x + 0.75, z: c.axle.z + 0.2 };
    this.boxes = new THREE.Group(); this.boxes.name = 'dropoff-boxes';
    const geo = new THREE.BoxGeometry(0.44, 0.3, 0.36), mat = new THREE.MeshStandardMaterial({ color: '#a98458', roughness: 0.95 }), tape = new THREE.MeshStandardMaterial({ color: '#8a6a44', roughness: 0.9 });
    for (let k = 0; k < 6; k++) {      // three by the cart, three at the door (shown as they arrive)
      const at = k < 3 ? this.atCart : this.door, i = k % 3, box = new THREE.Mesh(geo, [mat, mat, tape, mat, mat, mat]);
      box.position.set(at.x + (i === 2 ? 0.04 : 0), groundAt(at.x, at.z) + 0.15 + (k < 3 ? i * 0.3 : 0), at.z + (k < 3 ? 0 : (i - 1) * 0.46));
      box.rotation.y = (i - 1) * 0.12; box.castShadow = true; box.visible = k < 3;
      this.boxes.add(box);
    }
    this.f.scene?.add(this.boxes);
  }

  /** boxes by the cart go as they are picked up (top first), boxes at the door come as they are set down */
  private showBoxes(index: number): void {
    const picked = Math.ceil(index / 2), down = Math.floor(index / 2);
    this.boxes?.children.forEach((box, k) => { box.visible = k < 3 ? 2 - k >= picked : k - 3 < down; });
  }

  private startJob(): void {
    const m = this.m, door = this.door!;
    if (!m || m.isActive || typeof m.start !== 'function') return;
    const lift = (n: number): ObjectiveDef[] => [
      { kind: 'pickUp', at: this.atCart, radius: 2.0, presence: 'onFoot', items: ['a box'], text: `Pick up a box at the cart (${n} of 3)` },
      { kind: 'deliver', at: door, radius: 1.7, presence: 'onFoot', items: ['a box'], text: 'Carry it to the door' },
    ];
    const def: MissionDef = {
      id: `street:dropoff:${this.seq++}`, tag: 'side', title: DROP_TITLE, giverPoi: 'street', giver: this.atCart, triggerRadius: 2.4,
      street: { prompt: 'Help carry' }, blurb: 'Three boxes, one stoop.', objectives: [...lift(1), ...lift(2), ...lift(3)],
      reward: { cash: DROP_PAY, message: 'A few dollars, folded small.' },
    };
    if (!m.addStreetJob(def)) return;
    if (!m.start(def.id)) { m.removeStreetJob(def.id); return; }
    this.jobId = def.id; this.state = 'job';
  }

  private clearBoxes(): void {
    const g = this.boxes; if (!g) return;
    g.parent?.remove(g);
    const first = g.children[0] as THREE.Mesh | undefined;
    if (first) { first.geometry.dispose(); for (const x of new Set(first.material as THREE.Material[])) x.dispose(); }
    this.boxes = null;
  }

  /** over: he goes back to his own day (walking, if he is still there) */
  private end(release: boolean): void {
    if (this.jobId) { const st = this.m?.statusOf(this.jobId); if (st && st !== 'complete') this.m?.removeStreetJob(this.jobId); }
    this.jobId = null; this.clearBoxes(); this.door = null; this.state = 'idle'; this.nextTry = this.clock + 90;
    if (release && this.f.berserker.doing === 'led') this.f.release();
    else if (this.f.berserker.doing === 'led') { this.f.berserker.booked = false; this.f.halt(false); }
  }

  dispose(): void { this.end(false); }
}
