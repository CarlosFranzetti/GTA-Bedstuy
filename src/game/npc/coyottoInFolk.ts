/**
 * COYOTTOIN: the people inside Coyotto. The evening crowd written for its pavement (crowd/crowdData.ts) is the crowd inside: in twos
 * at the bar and in the booths, one regular who now and then spins from the customers' side of the bar, a bartender who sometimes
 * does from behind it, and the three or four who are always in the large bathroom. Figures of the room, not people of the street:
 * nothing can hit them, nobody is a target, and there is nothing to gain from trying. Captions only.
 */
import * as THREE from 'three';
import { Rng } from '@/core/Rng';
import { buildPerson } from '@/entities/models/pedMesh';
import type { HumanModel } from '@/entities/models/humanModel';
import { sitPose } from '@/entities/models/sitPose';
import { NAMED, type Named } from '@/entities/models/rocketNamed';
import { rocketCount, rocketOptions, rocketTemplate } from '@/entities/models/rocketPeople';
import { registerSpec, type PedSpec } from '@/textures/painters/ped';
import type { RoomDeps, Spot } from '@/world/interiors/rooms';
import { BARTENDER_HOME, BAR, BOOTH, SPIN_BACK, SPIN_FRONT, STOOL, STOOLS, boothSeat, insideCount, keepOff } from '@/world/interiors/coyotto/config';
import { WC_PLACES } from '@/world/interiors/coyotto/wc';
import { CROWD, type Person } from './crowd/crowdData';
import { BARTENDER_LINES, INSIDE_LINES, WC_LINES } from './coyottoInLines';

const E = Math.PI / 2, WAIT_FOR_BODY = 8;

type Kind = 'stand' | 'stool' | 'booth';
export interface Place { who: number; kind: Kind; x: number; z: number; heading: number; group: number }
const booth = (who: number, i: number, north: boolean, group: number): Place => ({ who, kind: 'booth', ...boothSeat(i, north), group });
/** in the order they come in; `who` is an index into the street crowd. Group 0 is the regular who spins. */
export const BAR_PLACES: readonly Place[] = [
  { who: 7, kind: 'stand', x: BAR.x0 - 0.36, z: -1.5, heading: E, group: 0 },
  { who: 1, kind: 'stool', x: STOOL.x, z: STOOLS[0], heading: E - 0.45, group: 1 },
  { who: 6, kind: 'stool', x: STOOL.x, z: STOOLS[1], heading: E + 0.5, group: 1 },
  booth(3, 0, true, 2), booth(5, 0, false, 2),
  { who: 2, kind: 'stand', x: 0.35, z: 0.55, heading: 2.75, group: 3 },
  { who: 0, kind: 'stand', x: 0.3, z: -0.4, heading: 0.35, group: 3 },
  booth(9, 2, true, 4), booth(8, 2, false, 4),
];
/** the large bathroom: who is at which place of `WC_PLACES`; the last comes in every other visit */
export const WC_WHO: readonly number[] = [4, 10, 11, 12];

export const BARTENDER: Person = {
  id: 'bartender', name: 'Bartender', bodies: ['Male_Adult_10', 'Male_Adult_20', 'Female_Adult_03'],
  spec: {
    id: 'crowd-bartender', seed: 'crowd-bartender', role: 'shopkeeper', group: 'mx', sex: 'm', age: 'adult', skin: '#b07a52', hair: 'short', hairColor: '#1b1612',
    hat: 'none', hatColor: '#222222', hatTrim: '#111111', hatLogo: '', face: { eyes: 'dot', brows: 'thick', mouth: 'smile' },
    top: { kind: 'tee', color: '#1c1c22', trim: '#1a1a1c', sleeves: 'long', print: 'none', printColor: '#ffffff' },
    bottom: { kind: 'jeans', color: '#1c1a1e', trim: '#15151a' }, shoes: { color: '#2a2422', sole: '#141414', accent: '#2a2422' }, gear: 'none', gearColor: '#334455', build: 'avg', weight: 0,
  } satisfies PedSpec,
};

interface Figure { m: HumanModel; who: Person; rest: Array<{ o: THREE.Object3D; q: THREE.Quaternion; y: number }>; drop: number; seed: number }

/** builds the room's people on the realistic bodies when they run, on ours when they do not; lets every body go again on leaving */
class Cast {
  private readonly variants = new Map<string, number | string>();
  private readonly mine = new Set<string>();
  private readonly taken = new Set<string>();
  waited = 0;
  constructor(private readonly deps: RoomDeps, private readonly group: THREE.Object3D, private readonly tag: string) {}

  private loaded(): Set<string> { const s = new Set<string>(); for (let i = 0; i < rocketCount(); i++) s.add(rocketTemplate(i)!.entry.name); return s; }
  private seed(who: Person): string { return `coyin-${this.tag}-${who.id}`; }

  /** ask for everybody's first body now, so most are there when their turn comes */
  ask(people: readonly Person[]): void {
    this.waited = 0;
    const want = rocketOptions.want; if (!want) return;
    const have = this.loaded();
    for (const p of people) { const first = p.bodies[0]; if (first && !have.has(first) && !p.bodies.some((b) => have.has(b))) { this.mine.add(first); want(first); } }
  }

  make(who: Person): Figure | null {
    const seed = this.seed(who), named = NAMED as Record<string, Named>;
    if (rocketOptions.want) {
      const have = this.loaded();
      const body = (who.dress && have.has(who.dress.body) && !this.taken.has(who.dress.body) ? who.dress.body : undefined) ?? who.bodies.find((b) => have.has(b) && !this.taken.has(b)) ?? who.bodies.find((b) => have.has(b));
      if (!body && this.waited < WAIT_FOR_BODY) return null;
      if (body) { named[seed] = { body, hat: null, acc: [], note: 'COYOTTOIN' }; this.taken.add(body); } else delete named[seed]; // nobody of theirs came: somebody the stock can spare
    }
    let variant = this.variants.get(seed);
    if (variant === undefined) { variant = registerSpec({ ...who.spec, id: seed, seed }); this.variants.set(seed, variant); }
    const m = buildPerson(this.deps.materials, new Rng(seed), { variant: variant as never });
    m.group.traverse((o) => { o.castShadow = false; });
    const lod = m.group.getObjectByName('pedLod') as THREE.LOD | undefined;
    if (lod?.levels[1]) lod.levels[1].distance = 2.4; // the close skin only right by the lens: there are many of them in a small room
    if (lod?.levels[2]) lod.levels[2].distance = 9;
    this.group.add(m.group);
    return { m, who, drop: 0, seed: Rng.hash(seed) % 97, rest: [m.rig, m.torso, m.head, ...m.arms, ...m.elbows, ...m.legs, ...m.knees].map((o) => ({ o, q: o.quaternion.clone(), y: o.position.y })) };
  }

  remove(f: Figure): void {
    (f.m.group.userData.lookRelease as (() => void) | undefined)?.();
    this.group.remove(f.m.group);
    f.m.group.traverse((o) => (o as THREE.SkinnedMesh).skeleton?.dispose());
  }
  done(): void { for (const n of this.mine) rocketOptions.unwant?.(n); this.mine.clear(); this.taken.clear(); }
}

const reset = (f: Figure): void => { for (const j of f.rest) { j.o.quaternion.copy(j.q); j.o.position.y = j.y; } };
const put = (f: Figure, x: number, z: number, heading: number): void => { f.m.group.position.set(x, 0, z); f.m.group.rotation.y = -heading; };
const headingTo = (dx: number, dz: number): number => Math.atan2(dx, -dz);
/** turn the head toward a point, as far as a neck goes */
function look(f: Figure, x: number, z: number, heading: number, k = 1): void {
  const p = f.m.group.position; let a = headingTo(x - p.x, z - p.z) - heading;
  a = ((a + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
  f.m.head.rotation.y -= Math.max(-1.1, Math.min(1.1, a)) * k;
}
function sit(f: Figure, kind: Kind): void {
  f.drop = kind === 'stool' ? sitPose(f.m, STOOL.seat, STOOL.rail) : sitPose(f.m, BOOTH.seat);
  f.m.group.traverse((o) => { o.frustumCulled = false; }); // the skin's bounds are a standing body's
  f.rest = f.rest.map((j) => ({ o: j.o, q: j.o.quaternion.clone(), y: j.o.position.y }));
}
function stride(m: HumanModel, s: number): void {
  m.legs[0].rotation.x += s; m.legs[1].rotation.x -= s; m.knees[0].rotation.x -= Math.max(0, s); m.knees[1].rotation.x -= Math.max(0, -s);
  m.arms[0].rotation.x -= s * 0.5; m.arms[1].rotation.x += s * 0.5;
}

export type Spin = 'none' | 'front' | 'back';
/** seconds of each stretch of the evening at the decks: nobody, the regular from the wrong side, nobody, the bartender */
export const SPIN_CYCLE: ReadonlyArray<readonly [Spin, number]> = [['none', 18], ['front', 50], ['none', 22], ['back', 42]];

export class BarFolk {
  readonly people: Array<Figure | null> = BAR_PLACES.map(() => null);
  tender: Figure | null = null;
  /** who is actually on the decks right now (they have to walk there first) */
  spinning: Spin = 'none';
  /** what the evening is asking for */
  want: Spin = 'none';
  private stage = 0;
  private left = SPIN_CYCLE[0][1];
  private count = 0;
  private in = false;
  private talk = 0;
  private readonly cast: Cast;
  private readonly rng = new Rng('coyotto-in');
  private readonly groupSpots = new Map<number, Spot>();
  private readonly tenderSpot: Spot;
  private readonly spinAt = { x: BAR_PLACES[0].x as number, z: BAR_PLACES[0].z as number, walk: 0 };
  private readonly tendAt = { z: BARTENDER_HOME.z as number, walk: 0 };

  constructor(private readonly deps: RoomDeps, group: THREE.Object3D, private readonly spots: Spot[], private readonly phone = false) {
    this.cast = new Cast(deps, group, 'bar');
    this.talk = this.rng.int(0, INSIDE_LINES.length - 1);
    let tl = 0;
    this.tenderSpot = { id: 'bartender', kind: 'use', x: BAR.x0 - 0.5, z: 0.35, r: 0, label: 'Talk to the bartender', use: (api) => api.say(`Bartender: "${BARTENDER_LINES[tl++ % BARTENDER_LINES.length]}"`) };
    spots.push(this.tenderSpot);
    for (const g of new Set(BAR_PLACES.map((p) => p.group))) {
      const ps = BAR_PLACES.filter((p) => p.group === g), first = CROWD[ps[0].who];
      const cx = ps.reduce((s, p) => s + p.x, 0) / ps.length, cz = ps.reduce((s, p) => s + p.z, 0) / ps.length;
      // stand where the aisle is: beside the booth's open end, or a step out from the bar
      const at = ps[0].kind === 'booth' ? { x: -3.3 + BOOTH.depth + 0.35, z: cz + 0.45 } : { x: cx - 0.75, z: cz };
      let n = 0;
      const spot: Spot = { id: `folk-${g}`, kind: 'use', ...at, r: 0, label: `Talk to ${first.name}`, use: (api) => {
        const here = ps.map((p) => BAR_PLACES.indexOf(p)).filter((i) => this.people[i]);
        if (!here.length) return;
        const who = CROWD[BAR_PLACES[here[n++ % here.length]].who];
        api.say(`${who.name}: "${INSIDE_LINES[this.talk++ % INSIDE_LINES.length]}"`);
      } };
      this.groupSpots.set(g, spot); spots.push(spot);
    }
  }

  /** how many of the crowd this tier lets in */
  private most(): number { return this.phone ? 4 : BAR_PLACES.length; }

  enter(): void {
    this.in = true;
    this.count = Math.min(BAR_PLACES.length, insideCount(this.deps.getHour?.() ?? 21, this.most()));
    this.cast.ask([BARTENDER, ...BAR_PLACES.slice(0, this.count).map((p) => CROWD[p.who])]);
  }

  leave(): void {
    this.in = false;
    this.people.forEach((f, i) => { if (f) { this.cast.remove(f); this.people[i] = null; } });
    if (this.tender) { this.cast.remove(this.tender); this.tender = null; }
    this.cast.done();
    for (const s of this.groupSpots.values()) s.r = 0;
    this.tenderSpot.r = 0; this.spinning = 'none';
    this.spinAt.x = BAR_PLACES[0].x; this.spinAt.z = BAR_PLACES[0].z; this.tendAt.z = BARTENDER_HOME.z;
  }

  /** checks: jump the evening to a stretch */
  force(s: Spin): void { this.stage = SPIN_CYCLE.findIndex(([k]) => k === s); this.left = 1e9; this.want = s; }

  update(t: number, dt: number, player: { x: number; z: number } | null): void {
    if (!this.in) return;
    this.cast.waited += dt;
    // one more person a frame at the most, so no frame builds the whole bar
    if (!this.tender) { this.tender = this.cast.make(BARTENDER); if (this.tender) this.tenderSpot.r = 0.7; }
    else {
      const i = this.people.findIndex((f, k) => !f && k < this.count);
      if (i >= 0) {
        const f = this.cast.make(CROWD[BAR_PLACES[i].who]);
        if (f) { const p = BAR_PLACES[i]; put(f, p.x, p.z, p.heading); if (p.kind !== 'stand') sit(f, p.kind); this.people[i] = f; this.groupSpots.get(p.group)!.r = 0.85; }
      }
    }
    // the evening at the decks
    this.left -= dt;
    if (this.left <= 0) { this.stage = (this.stage + 1) % SPIN_CYCLE.length; this.left = SPIN_CYCLE[this.stage][1]; }
    this.want = SPIN_CYCLE[this.stage][0];
    if (this.want === 'front' && !this.people[0]) this.want = 'none';
    if (this.want === 'back' && !this.tender) this.want = 'none';

    const beat = Math.sin(t * 2 * Math.PI * (124 / 60));
    let onFront = false, onBack = false;
    this.people.forEach((f, i) => {
      if (!f) return;
      const p = BAR_PLACES[i], m = f.m;
      reset(f);
      const breath = Math.sin(t * 1.5 + f.seed) * 0.005;
      m.rig.position.y += breath;
      if (i === 0) { // the regular: to the decks and back, a metre and a bit along the bar
        const goal = this.want === 'front' ? SPIN_FRONT : p, dx = goal.x - this.spinAt.x, dz = goal.z - this.spinAt.z, d = Math.hypot(dx, dz);
        if (d > 0.03) {
          const s = Math.min(d, 0.9 * dt); this.spinAt.x += (dx / d) * s; this.spinAt.z += (dz / d) * s; this.spinAt.walk += s * 5.4;
          put(f, this.spinAt.x, this.spinAt.z, headingTo(dx, dz)); stride(m, Math.sin(this.spinAt.walk) * 0.38);
        } else if (this.want === 'front') { // over the bar from the wrong side, one hand on each record
          onFront = true; put(f, SPIN_FRONT.x, SPIN_FRONT.z, SPIN_FRONT.heading);
          m.torso.rotation.x -= 0.4; m.head.rotation.x -= 0.2 + beat * 0.05; m.rig.position.y += Math.abs(beat) * -0.012;
          m.arms[0].rotation.x += 0.95 + beat * 0.07; m.arms[1].rotation.x += 0.9 - beat * 0.07; m.arms[0].rotation.z -= 0.28; m.arms[1].rotation.z += 0.28;
          m.elbows[0].rotation.x += 0.3 + Math.max(0, beat) * 0.25; m.elbows[1].rotation.x += 0.3 + Math.max(0, -beat) * 0.25;
          m.head.rotation.y += Math.sin(t * 0.6) * 0.3;
        } else { put(f, p.x, p.z, p.heading); m.arms[1].rotation.x += 0.75; m.elbows[1].rotation.x += 1.05; m.head.rotation.y += Math.sin(t * 0.4 + 1) * 0.3; }
        keepOff(this.deps.world, m.group.position, 0.58);
        return;
      }
      m.torso.rotation.y += Math.sin(t * 0.3 + f.seed) * 0.05;
      m.head.rotation.y += Math.sin(t * 0.45 + f.seed * 2) * 0.22;
      m.head.rotation.x += Math.sin(t * 2.2 + f.seed) * 0.03 * (Math.sin(t * 0.21 + f.seed) > 0.2 ? 1 : 0); // nodding along, now and then
      if (p.kind === 'stool') { const a = i % 2; m.arms[a].rotation.x += 0.55; m.elbows[a].rotation.x += 0.5 + Math.sin(t * 0.8 + f.seed) * 0.1; }
      else if (p.kind === 'stand') { const a = i % 2; m.arms[a].rotation.x += 0.35 + Math.sin(t * 2.6 + f.seed) * 0.12 * (Math.sin(t * 0.33 + f.seed) > 0 ? 1 : 0); m.elbows[a].rotation.x += 1.2; }
      if (p.kind === 'stand') keepOff(this.deps.world, p, 0.58); // the seated are inside the booths' and stools' own boxes
      if (player && Math.hypot(player.x - p.x, player.z - p.z) < 1.9) look(f, player.x, player.z, p.heading, 0.8);
    });

    if (this.tender) {
      const f = this.tender, m = f.m, x = BARTENDER_HOME.x;
      reset(f);
      m.rig.position.y += Math.sin(t * 1.5) * 0.005;
      // he follows whoever stands at the bar, a little; to the decks when it is his turn
      const follow = player && player.x < BAR.x0 && player.x > BAR.x0 - 1.6 && player.z < BAR.z0 && player.z > -1.2 ? player.z : BARTENDER_HOME.z;
      const goal = this.want === 'back' ? SPIN_BACK.z : follow, dz = goal - this.tendAt.z;
      if (Math.abs(dz) > 0.04) {
        const s = Math.sign(dz) * Math.min(Math.abs(dz), 1.1 * dt); this.tendAt.z += s; this.tendAt.walk += Math.abs(s) * 5.4;
        put(f, x, this.tendAt.z, headingTo(0, dz)); stride(m, Math.sin(this.tendAt.walk) * 0.36);
      } else if (this.want === 'back') {
        onBack = true; put(f, SPIN_BACK.x, SPIN_BACK.z, SPIN_BACK.heading);
        m.torso.rotation.x -= 0.22; m.head.rotation.x -= 0.22; m.arms[0].rotation.x += 0.8 + beat * 0.06; m.elbows[0].rotation.x += 0.45; m.arms[1].rotation.x += 0.5; m.elbows[1].rotation.x += 0.9 + Math.sin(t * 0.9) * 0.2;
      } else {
        put(f, x, this.tendAt.z, BARTENDER_HOME.heading);
        m.arms[0].rotation.x += 0.45; m.elbows[0].rotation.x += 0.95 + Math.sin(t * 3.1) * 0.12; m.arms[1].rotation.x += 0.4; m.elbows[1].rotation.x += 1.0 - Math.sin(t * 3.1) * 0.12; // polishing a glass
        if (player && Math.hypot(player.x - x, player.z - this.tendAt.z) < 2.6) look(f, player.x, player.z, BARTENDER_HOME.heading, 0.9); else m.head.rotation.y += Math.sin(t * 0.35) * 0.3;
      }
      this.tenderSpot.z = Math.min(BAR.z0 - 0.4, Math.max(-1.0, this.tendAt.z));
    }
    this.spinning = onFront ? 'front' : onBack ? 'back' : 'none';
  }
}

export class WcFolk {
  readonly people: Array<Figure | null> = WC_PLACES.map(() => null);
  readonly spinning = 'none' as const;
  /** the last thing overheard (checks) */
  said = '';
  private in = false;
  private count = 3;
  private visits = 0;
  private quiet = 2;
  private line: number;
  private readonly cast: Cast;
  private readonly spot: Spot;

  constructor(private readonly deps: RoomDeps, group: THREE.Object3D, spots: Spot[]) {
    this.cast = new Cast(deps, group, 'wc');
    this.line = new Rng('coyotto-wc').int(0, WC_LINES.length - 1);
    this.spot = { id: 'wc-folk', kind: 'use', x: -0.6, z: 1.2, r: 0, label: 'Say hello', use: (api) => { this.quiet = 7; api.say(this.said = `${CROWD[WC_WHO[this.line % 3]].name}: "${WC_LINES[this.line++ % WC_LINES.length]}"`); } };
    spots.push(this.spot);
  }

  enter(): void { this.in = true; this.count = this.visits++ % 2 ? 3 : 4; this.quiet = 2.5; this.cast.ask(WC_WHO.slice(0, this.count).map((w) => CROWD[w])); }
  leave(): void { this.in = false; this.people.forEach((f, i) => { if (f) { this.cast.remove(f); this.people[i] = null; } }); this.cast.done(); this.spot.r = 0; }

  update(t: number, dt: number, player: { x: number; z: number } | null): void {
    if (!this.in) return;
    this.cast.waited += dt;
    const i = this.people.findIndex((f, k) => !f && k < this.count);
    if (i >= 0) { const f = this.cast.make(CROWD[WC_WHO[i]]); if (f) { const p = WC_PLACES[i]; put(f, p.x, p.z, p.heading); this.people[i] = f; this.spot.r = 0.9; } }
    // they talk whether or not anybody listens; the player hears a line now and then
    this.quiet -= dt;
    if (this.quiet <= 0 && this.people.some(Boolean)) { this.quiet = 9; this.deps.fx?.say(this.said = `${CROWD[WC_WHO[this.line % 3]].name}: "${WC_LINES[this.line++ % WC_LINES.length]}"`); }
    this.people.forEach((f, k) => {
      if (!f) return;
      const p = WC_PLACES[k], m = f.m, s = f.seed;
      reset(f);
      m.rig.position.y += Math.sin(t * 1.5 + s) * 0.005;
      if (p.role === 'hair') { // one hand up in the hair, the head tipped to the glass
        m.arms[1].rotation.x += 2.5 + Math.sin(t * 3.4) * 0.08; m.elbows[1].rotation.x += 1.9 + Math.sin(t * 5.1) * 0.12; m.arms[1].rotation.z += 0.25;
        m.head.rotation.z += 0.12 * Math.sin(t * 0.5); m.torso.rotation.x -= 0.08; m.head.rotation.y += Math.sin(t * 0.4) * 0.15;
      } else if (p.role === 'mirror') { // leaning in to the mirror, then back to look
        const lean = Math.max(0, Math.sin(t * 0.45 + 1)) ** 2;
        m.torso.rotation.x -= 0.1 + lean * 0.22; m.head.rotation.x += lean * 0.12; m.arms[0].rotation.x += 0.5 + lean * 0.3; m.elbows[0].rotation.x += 1.5; m.head.rotation.y += Math.sin(t * 0.7) * 0.2 * (1 - lean);
      } else if (p.role === 'talk') { // telling it with both hands
        const g = Math.sin(t * 2.4 + s);
        m.arms[0].rotation.x += 0.4 + g * 0.15; m.elbows[0].rotation.x += 1.1 + g * 0.2; m.arms[1].rotation.x += 0.35 - g * 0.15; m.elbows[1].rotation.x += 1.0 - g * 0.2;
        m.head.rotation.y += Math.sin(t * 0.8) * 0.2; m.torso.rotation.y += Math.sin(t * 0.5) * 0.08;
      } else { // laughing: shoulders going, the head back, a hand to the chest
        const on = Math.sin(t * 0.55 + 2) > -0.2 ? 1 : 0.15, sh = Math.sin(t * 11) * 0.012 * on;
        m.rig.position.y += sh; m.torso.rotation.x += 0.1 * on + sh * 2; m.head.rotation.x += 0.22 * on; m.arms[0].rotation.x += 0.5; m.elbows[0].rotation.x += 1.7;
      }
      if (player && Math.hypot(player.x - p.x, player.z - p.z) < 1.2 && (p.role === 'talk' || p.role === 'laugh')) look(f, player.x, player.z, p.heading, 0.6);
    });
  }
}
