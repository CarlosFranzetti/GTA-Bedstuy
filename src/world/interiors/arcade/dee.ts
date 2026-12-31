/**
 * ARCADE3: the two people of LOST QUARTER. Lil Dee, a short grown-up regular (invented) who walks over when you stand about and talks
 * trash about your game, follows a few steps, shuts up while you play, mutters when you walk off a machine, and goes quiet for a while
 * if you set a new high score; you can answer him (F). And whoever is minding the change booth, who would rather not. Figures of the
 * room, not people of the street: nothing can hit them. Captions only. Nothing he says is about anybody's body, origin or the like.
 */
import * as THREE from 'three';
import { Rng } from '@/core/Rng';
import { buildPerson } from '@/entities/models/pedMesh';
import type { HumanModel } from '@/entities/models/humanModel';
import { NAMED, type Named } from '@/entities/models/rocketNamed';
import { rocketCount, rocketOptions, rocketTemplate } from '@/entities/models/rocketPeople';
import { registerSpec, type PedSpec } from '@/textures/painters/ped';
import { arcadeOpenAt } from '@/game/arcade/config';
import type { RoomDeps, Spot } from '../rooms';
import { BOOTH, DRESS_SOLIDS } from './booth';
import { CABINETS, ORIGIN, PROPS, cabinetBoxes } from './layout';

export const DEE_NAME = 'Lil Dee';
export const DEE_LINES: readonly string[] = [
  'You gonna play or you just here for the lighting?',
  'I seen your high score. I seen a lot of sad things.',
  'That jacket got more quarters in it than you got skill.',
  'Stand there any longer and they gonna put a coin slot on you.',
  'Frog game. Frog crossing. You still lose to traffic.',
  'You press buttons like they owe you money.',
  'I beat that one with a sandwich in my other hand.',
  'Twenty five cents. You act like it is a mortgage.',
  'My initials on every machine in here. Yours on a bus transfer.',
  'You die on level one so fast the music never gets going.',
  'Go ahead. I wont laugh. I will, though.',
  'That machine saw you coming and dimmed its own screen.',
  'You the reason the game says TRY AGAIN so politely.',
  'I had a token older than your best run. It did more.',
  'Change machine gave me three quarters and more respect than you.',
  'You hold that joystick like a fork.',
  'Attract mode plays better than you. It aint even trying.',
  'Nice jacket. Shame about the reflexes.',
  'Continue? Screen asking you. I am asking you to think about it.',
  'You blame the button. Button been fine since nineteen eighty something.',
  'I once lost to you. No. I never. Dont tell people that.',
  'Three lives and you spend all of them on the same corner.',
  'They got a prize for trying. It is a single shoe.',
  'Put a quarter up if you want next. Put a dollar up if you want to learn.',
  'You got the look of somebody who reads the instructions and still dies.',
  'Laser disc just playing by itself over there. Finally, a thing you cant lose.',
  'I am not heckling. I am commentary.',
  'Your score so low it came out as a suggestion.',
];
export const DEE_COMEBACKS: readonly string[] = [
  'Oh it talks. Talk to the leaderboard, I cant hear you from up here.',
  'That was your comeback? Put a quarter in it, maybe it gets better.',
  'Okay. Okay. That one was fine. Dont get used to it.',
  'Say it again when your initials on something. Anything. A napkin.',
];
export const DEE_LEAVE = 'that\'s it?';
export const BOOTH_LINES: readonly string[] = [
  'Attendant: "Change is in the machine. I am in the booth. Different things."',
  'Attendant: "I get off at two. So do you."',
  'Attendant: "If it ate your quarter, it was hungry."',
  'Attendant: "Dee does not work here. Dee has never worked here."',
  'Attendant: "Prizes are by appointment."',
];

/** where Dee leans when he has nobody to bother, the floor he keeps to, and the booth's occupant */
export const DEE_HOME = { x: 4.3, z: -0.1 } as const;
const FLOOR = { x0: -6.3, x1: 6.5, z0: -2.7, z1: 3.3 } as const;
const BOOTH_AT = { x: BOOTH.x0 + 1.28, z: 3.55, face: 0, talk: { x: BOOTH.x0 + 1.38, z: 2.4, r: 0.8 } } as const;
const SOLIDS = [...PROPS, ...DRESS_SOLIDS, ...CABINETS.flatMap(cabinetBoxes)];
/** is a body's middle inside something solid (a little fat on it) */
const blocked = (x: number, z: number): boolean => SOLIDS.some(([sx, sz, w, d]) => Math.abs(x - sx) < w / 2 + 0.22 && Math.abs(z - sz) < d / 2 + 0.22);
const BODIES = { dee: 'Male_Adult_17', booth: 'Female_Adult_03' } as const;
const WAIT_FOR_BODY = 10;

/** every stored best score of the machines: a number that went up is a game won */
function scores(): Record<string, number> {
  const out: Record<string, number> = {};
  try {
    for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i)!; if (/(\.hi|hiscore|highscore|[._-]best)$/i.test(k)) out[k] = Number(localStorage.getItem(k)) || 0; }
  } catch { /* no storage: nobody ever wins, as he always said */ }
  return out;
}

const spec = (who: 'dee' | 'booth'): number => {
  const dee = who === 'dee', id = `arcade-${who}`;
  (NAMED as Record<string, Named>)[id] = { body: BODIES[who], hat: null, acc: [], note: 'ARCADE3: a grown-up' };
  return registerSpec({
    id, seed: id, role: 'shopkeeper', group: 'mx', sex: dee ? 'm' : 'f', age: 'adult', skin: dee ? '#7a4a30' : '#c9977a', hair: 'short', hairColor: '#1b1612',
    hat: dee ? 'cap' : 'none', hatColor: '#c2407a', hatTrim: '#111111', hatLogo: '', face: { eyes: 'dot', brows: 'thick', mouth: 'smile' },
    top: { kind: dee ? 'hoodie' : 'cardigan', color: dee ? '#d9662b' : '#4a5a6a', trim: '#1a1a1c', sleeves: 'long', print: 'none', printColor: '#ffffff' },
    bottom: { kind: 'jeans', color: '#2b3140', trim: '#15151a' }, shoes: { color: '#e8e2d2', sole: '#141414', accent: '#b02a24' }, gear: 'none', gearColor: '#334455', build: 'avg', weight: 0,
  } satisfies PedSpec);
};

interface Figure { model: HumanModel; joints: Array<{ o: THREE.Object3D; q: THREE.Quaternion; y: number }> }

export type DeeMode = 'home' | 'coming' | 'talking' | 'leaving';

export class Regulars {
  dee: Figure | null = null;
  booth: Figure | null = null;
  mode: DeeMode = 'home';
  readonly at = { x: DEE_HOME.x as number, z: DEE_HOME.z as number };
  /** the last thing he said (checks) */
  said = '';
  private face = -Math.PI / 2;
  private line: number;
  private back = 0;
  private boothLine = 0;
  private idle = 0;
  private anchor = { x: 0, z: 0 };
  private quiet = 0;
  private next = 0;
  private run = 0;
  private walked = 0;
  private answerable = 0;
  private gesture = 0;
  private stride = 0;
  private waited = 0;
  private playing: { since: number; scores: Record<string, number> } | null = null;
  private readonly spot: Spot;
  private readonly rng = new Rng('arcade-dee');
  private readonly mine = new Set<string>();

  constructor(private readonly deps: RoomDeps, private readonly group: THREE.Group, private readonly spots: Spot[]) {
    this.line = this.rng.int(0, DEE_LINES.length - 1);
    this.spot = { id: 'dee', kind: 'use', x: DEE_HOME.x, z: DEE_HOME.z, r: 0, label: `Talk back to ${DEE_NAME}`, use: (api) => {
      this.answerable = 0; this.gesture = 2.5; this.next = 6;
      api.say(this.said = `${DEE_NAME}: "${DEE_COMEBACKS[this.back++ % DEE_COMEBACKS.length]}"`);
    } };
    spots.push(this.spot, { id: 'attendant', kind: 'use', ...BOOTH_AT.talk, label: 'Ask at the change booth', use: (api) => api.say(BOOTH_LINES[this.boothLine++ % BOOTH_LINES.length]) });
  }

  enter(): void {
    this.mode = 'home'; this.at.x = DEE_HOME.x; this.at.z = DEE_HOME.z; this.idle = 0; this.quiet = 0; this.run = 0; this.walked = 0; this.answerable = 0; this.playing = null; this.waited = 0; this.spot.r = 0;
    const want = rocketOptions.want;
    if (want) for (const n of Object.values(BODIES)) if (!this.loaded(n)) { this.mine.add(n); want(n); }
  }

  leave(): void {
    for (const f of [this.dee, this.booth]) {
      if (!f) continue;
      (f.model.group.userData.lookRelease as (() => void) | undefined)?.();
      this.group.remove(f.model.group);
      f.model.group.traverse((o) => (o as THREE.SkinnedMesh).skeleton?.dispose());
    }
    this.dee = this.booth = null; this.playing = null; this.spot.r = 0;
    for (const n of this.mine) rocketOptions.unwant?.(n);
    this.mine.clear();
  }

  private loaded(name: string): boolean {
    for (let i = 0; i < rocketCount(); i++) if (rocketTemplate(i)?.entry.name === name) return true;
    return false;
  }

  private put(who: 'dee' | 'booth'): Figure | null {
    // the realistic body is waited for a while; on phones and "Classic" there is nothing to wait for
    if (rocketOptions.want && !this.loaded(BODIES[who]) && this.waited < WAIT_FOR_BODY) return null;
    const model = buildPerson(this.deps.materials, new Rng(`arcade-${who}`), { variant: spec(who) });
    model.group.traverse((o) => { o.castShadow = false; });
    // the close skin only right by the lens; the one behind glass never needs it (triangles)
    const lod = model.group.getObjectByName('pedLod') as THREE.LOD | undefined;
    if (lod?.levels[1]) lod.levels[1].distance = who === 'booth' ? 0 : 2.6;
    if (who === 'dee') model.group.scale.multiplyScalar(0.9); // short, and every inch a grown-up
    else { model.group.position.set(BOOTH_AT.x, 0, BOOTH_AT.z); model.group.rotation.y = -BOOTH_AT.face; }
    this.group.add(model.group);
    return { model, joints: [model.rig, model.torso, model.head, ...model.arms, ...model.elbows, ...model.legs, ...model.knees].map((o) => ({ o, q: o.quaternion.clone(), y: o.position.y })) };
  }

  private playerAt(): { x: number; z: number } | null {
    for (const b of this.deps.world.bodies()) if (b.kind === 'player') return { x: b.pos.x - ORIGIN.x, z: b.pos.z - ORIGIN.z };
    return null;
  }

  private say(text: string): void {
    this.said = `${DEE_NAME}: "${text}"`;
    this.gesture = 2.5;
    this.deps.fx?.say(this.said);
  }

  /** a place to stand: on the open floor and out of everything solid */
  private clear(x: number, z: number): { x: number; z: number } {
    x = Math.min(FLOOR.x1, Math.max(FLOOR.x0, x)); z = Math.min(FLOOR.z1, Math.max(FLOOR.z0, z));
    for (const [sx, sz, w, d] of SOLIDS) if (Math.abs(x - sx) < w / 2 + 0.25 && Math.abs(z - sz) < d / 2 + 0.25) z = sz + (z < sz ? -1 : 1) * (d / 2 + 0.28);
    return { x, z };
  }

  private walk(goal: { x: number; z: number }, dt: number, speed = 1.3): boolean {
    const dx = goal.x - this.at.x, dz = goal.z - this.at.z, d = Math.hypot(dx, dz);
    if (d < 0.12) return true;
    const s = Math.min(d, speed * dt);
    // ARCADE4: machines stand out on the floor now: turn aside from one rather than walk through it
    let ux = dx / d, uz = dz / d;
    for (const turn of [0, 0.8, -0.8, 1.6, -1.6]) {
      const c = Math.cos(turn), n = Math.sin(turn), vx = (dx / d) * c - (dz / d) * n, vz = (dx / d) * n + (dz / d) * c;
      if (!blocked(this.at.x + vx * 0.25, this.at.z + vz * 0.25)) { ux = vx; uz = vz; break; }
    }
    this.at.x += ux * s; this.at.z += uz * s;
    this.face = Math.atan2(ux, -uz); this.stride += s * 5.2; this.walked += s;
    return false;
  }

  update(t: number, dt: number, busy: boolean): void {
    this.waited += dt;
    if (!this.booth) this.booth = this.put('booth');
    if (!this.dee) this.dee = this.put('dee');
    if (this.booth) this.stand(this.booth, t, 1);
    if (!this.dee) return;
    const player = this.playerAt();
    const open = arcadeOpenAt(this.deps.getHour?.() ?? 13);
    this.quiet = Math.max(0, this.quiet - dt); this.answerable = Math.max(0, this.answerable - dt); this.gesture = Math.max(0, this.gesture - dt);
    let moving = false;

    if (busy) { // somebody is playing: not a word, not a step
      this.playing ??= { since: Date.now(), scores: scores() };
      this.answerable = 0; this.idle = 0;
    } else if (this.playing) {
      const was = this.playing, now = scores(), won = Object.entries(now).some(([k, v]) => v > (was.scores[k] ?? 0));
      this.playing = null;
      if (won) this.quiet = 75;
      else if (open && this.quiet <= 0 && Date.now() - was.since > 3000) { this.say(DEE_LEAVE); this.quiet = 6; }
    } else if (player) {
      if (Math.hypot(player.x - this.anchor.x, player.z - this.anchor.z) > 0.25) { this.anchor = { ...player }; this.idle = 0; } else this.idle += dt;
      const dist = Math.hypot(player.x - this.at.x, player.z - this.at.z);
      // beside you, on whichever side he is already on, a step toward the screen so the lens has him
      const side = this.at.x < player.x ? -1 : 1, goal = this.clear(player.x + side * 0.95, player.z - 0.35);
      if (!open) this.mode = 'leaving';
      if (this.mode === 'home') {
        this.face = Math.atan2(-1, -0.3);
        if (open && this.quiet <= 0 && this.idle > 3.5) { this.mode = 'coming'; this.run = 0; this.walked = 0; }
      } else if (this.mode === 'coming') {
        if (this.walk(goal, dt)) { this.mode = 'talking'; this.next = 0.4; }
        else moving = true;
        if (this.walked > 16) this.mode = 'leaving';
      } else if (this.mode === 'talking') {
        if (dist > 2.1) { // after you, but only so far
          moving = true; this.walk(goal, dt);
          if (this.walked > 6) { this.mode = 'leaving'; this.quiet = 12; }
        } else {
          this.face = Math.atan2(player.x - this.at.x, -(player.z - this.at.z));
          this.next -= dt;
          if (this.next <= 0 && this.quiet <= 0) {
            if (this.run >= 4) { this.mode = 'leaving'; this.quiet = 25; }
            else { this.line = (this.line + 1) % DEE_LINES.length; this.say(DEE_LINES[this.line]); this.run++; this.next = 7; this.answerable = 6; }
          }
        }
      } else if (this.walk(DEE_HOME, dt)) this.mode = 'home';
      else moving = true;
    }

    // the answer is offered only when nothing else is under the player's hand
    const taken = !player || this.spots.some((s) => s !== this.spot && Math.hypot(player.x - s.x, player.z - s.z) <= s.r);
    this.spot.x = this.at.x; this.spot.z = this.at.z; this.spot.r = this.answerable > 0 && !taken ? 1.5 : 0;

    const g = this.dee.model.group;
    g.position.set(this.at.x, 0, this.at.z); g.rotation.y = -this.face;
    this.stand(this.dee, t, 0);
    const m = this.dee.model;
    if (moving) {
      const s = Math.sin(this.stride) * 0.42;
      m.legs[0].rotation.x += s; m.legs[1].rotation.x -= s; m.knees[0].rotation.x -= Math.max(0, s); m.knees[1].rotation.x -= Math.max(0, -s);
      m.arms[0].rotation.x -= s * 0.5; m.arms[1].rotation.x += s * 0.5;
    } else if (this.gesture > 0) { // one hand does half the talking
      m.arms[1].rotation.x += 0.45 + Math.sin(t * 6) * 0.15; m.elbows[1].rotation.x += 1.15 + Math.sin(t * 9) * 0.25;
      m.head.rotation.x += Math.sin(t * 7) * 0.08;
    }
  }

  /** breathing, and a look about; the one in the booth mostly looks down */
  private stand(f: Figure, t: number, seed: number): void {
    for (const j of f.joints) { j.o.quaternion.copy(j.q); j.o.position.y = j.y; }
    const m = f.model;
    m.rig.position.y += Math.sin(t * 1.6 + seed) * 0.006;
    m.torso.rotation.z += Math.sin(t * 0.9 + seed) * 0.02;
    m.head.rotation.y += Math.sin(t * 0.37 + seed * 2) * (seed ? 0.12 : 0.2);
    if (seed) { m.head.rotation.x -= 0.28 - 0.06 * Math.sin(t * 0.2); m.torso.rotation.x -= 0.06; }
  }
}
