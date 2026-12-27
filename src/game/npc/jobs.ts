/**
 * NPCMIND: small jobs from people on the street, 60 to 120 seconds each, run by the ordinary MissionSystem (`addStreetJob`): walk up to
 * somebody standing with a ring round them, press the action key. The director casts real pedestrians, waits until they stand where the
 * job needs them, puts the job on offer, plays the small stage business (the bag, the hat, the passenger) and settles what people think
 * of the player afterwards. One offer at a time, only while no other mission runs, and nobody under age is ever in one.
 */
import type { Vec2 } from '@/core/Math2';
import { hyp } from '@/core/Math2';
import { Rng } from '@/core/Rng';
import type { FailReason, MissionDef, MissionMarker, SubLine } from '@/game/missions/types';
import type { NpcLife, Npc } from './NpcLife';
import type { Prop } from './props';

export type JobKind = 'eggs' | 'phone' | 'hat' | 'court' | 'late' | 'table';
export const JOB_KINDS: readonly JobKind[] = ['eggs', 'phone', 'hat', 'court', 'late', 'table'];

/** The part of MissionSystem the director uses. */
export interface JobHost {
  addStreetJob(def: MissionDef): boolean;
  removeStreetJob(id: string): void;
  statusOf(id: string): 'available' | 'active' | 'complete' | 'failed' | null;
  /** which points of a running `spots` job are done (MCBIBBIMS's posters) */
  spotsOf?(id: string): readonly boolean[] | null;
  readonly isActive: boolean;
  readonly isFailed: boolean;
  readonly objectiveIndex: number;
  readonly markers: readonly MissionMarker[];
  readonly story: { choiceOf(fork: string): string | null };
  say(who: string, text: string): void;
}

interface Cast { who: Npc; role: string }
interface Running { kind: JobKind; id: string; cast: Cast[]; def: MissionDef | null; since: number; offeredAt: number; phase: 'casting' | 'offered' | 'active'; hat: Prop | null; dest: Vec2 | null; waveAt: number; failAt: number; riding: boolean }

/** seconds: the first offer after the system starts, the wait between jobs, how long an offer stands, how long casting may take */
const FIRST = 25, GAP = 70, OFFER = 170, CASTING = 80;
const FAR = 120;

/** Follow the pavement from node `from` (arrived at from `prev`) for `len` metres, round corners rather than over crossings when there is a choice. */
export function pavementRoute(npc: NpcLife, from: string, prev: string | null, len: number, start: Vec2): Vec2[] {
  const g = npc.graph, cross = npc.crosswalks, out: Vec2[] = [{ x: start.x, z: start.z }], seen = new Set<string>([from]);
  let at = from, came = prev, total = 0, last = start;
  for (let guard = 0; guard < 400; guard++) {
    const p = g.nodes[at].pos, d = hyp(p.x - last.x, p.z - last.z);
    if (total + d >= len) { const k = (len - total) / (d || 1); out.push({ x: last.x + (p.x - last.x) * k, z: last.z + (p.z - last.z) * k }); break; }
    out.push({ x: p.x, z: p.z }); total += d; last = p;
    let best: string | null = null, bs = Infinity;
    for (const ei of g.adjacency[at] ?? []) {
      const t = g.edges[ei].to;
      if (t === came || seen.has(t)) continue;
      const s = cross.has(at) && cross.has(t) ? 10 : 0;
      if (s < bs) { bs = s; best = t; }
    }
    if (!best) break;
    seen.add(best); came = at; at = best;
  }
  return out;
}

const L = (who: string, ...t: string[]): SubLine[] => t.map((text) => ({ who, text }));

export class StreetJobs {
  /** finished, failed and withdrawn, by kind: for the report */
  readonly tally = { offered: 0, done: 0, failed: 0, withdrawn: 0 };
  readonly doneKinds: string[] = [];
  private run: Running | null = null;
  private next = FIRST;
  private clock = 0;
  private acc = 0;
  private seq = 0;
  private lastKind: JobKind | null = null;
  /** castings of one job that came to nothing: the same job is asked of somebody else at once, twice */
  private again: JobKind | null = null;
  private misses = 0;
  private readonly rng = new Rng(Rng.hash('streetjobs'));
  private player: Vec2 = { x: 0, z: 0 };

  constructor(private readonly npc: NpcLife, private readonly m: JobHost) {}

  get current(): { kind: JobKind; id: string; phase: string; giver: Vec2 | null } | null { const r = this.run; return r ? { kind: r.kind, id: r.id, phase: r.phase, giver: r.cast[0]?.who.ped.body.pos ?? null } : null; }

  /** Once a frame, after the missions. `blocked`: indoors or in a scene. */
  update(dt: number, player: Vec2, inVehicle: boolean, hour: number, blocked = false): void {
    this.clock += dt; this.player = player;
    const r = this.run;
    if (r?.phase === 'active') this.stage(r, dt, player);
    this.acc += dt;
    if (this.acc < 0.5) return;
    this.acc = 0;
    if (!r) { if (!blocked && this.clock >= this.next && this.npc.places.ready && !this.m.isActive && !this.m.isFailed) { const kind = this.again ?? this.pickKind(hour, inVehicle); this.again = null; this.begin(kind); } return; }
    if (r.phase === 'casting') {
      if (this.m.isActive || r.cast.some((c) => this.npc.isLost(c.who)) || this.clock - r.since > CASTING) {
        const retry = !this.m.isActive && ++this.misses < 3;
        if (retry) this.again = r.kind; else this.misses = 0;
        this.end(null, retry ? 0 : 12); return;
      }
      if (r.cast.every((c) => this.npc.isReady(c.who))) this.offer(r);
      return;
    }
    const st = this.m.statusOf(r.id), giver = r.cast[0].who;
    if (r.phase === 'offered') {
      if (st === 'active' || st === 'complete' || st === 'failed') { r.phase = 'active'; return; }
      const d = hyp(giver.ped.body.pos.x - player.x, giver.ped.body.pos.z - player.z);
      if (this.m.isActive || d > FAR || this.clock - r.offeredAt > OFFER || r.cast.some((c) => this.npc.isLost(c.who))) { this.tally.withdrawn++; this.end(null, GAP * 0.5); return; }
      if (d < 26 && this.clock > r.waveAt) { r.waveAt = this.clock + 5; giver.ped.react('wave', player); }
      return;
    }
    if (st === 'complete') { this.tally.done++; this.doneKinds.push(r.kind); this.end('helped', GAP); }
    else if (st === 'failed') { if (!r.failAt) { r.failAt = this.clock + 5; this.tally.failed++; } else if (this.clock > r.failAt) this.end('bumped', GAP); }
    else if (st === 'available' || st === null) this.end('bumped', GAP); // given up
    else if (!r.riding && r.cast.some((c, i) => (i === 0 || r.kind === 'court') && this.npc.isLost(c.who))) { this.tally.withdrawn++; this.m.say('Phone', 'Never mind. They left.'); this.end(null, GAP); }
  }

  /** Withdraw whatever is on (the system is being switched off). */
  dispose(): void { if (this.run) this.end(null, GAP); }

  /** Set one going now (tests, tools). */
  force(kind: JobKind): boolean { if (this.run) this.end(null, 0); return this.begin(kind); }

  // ------------------------------------------------------------------ casting

  private pickKind(hour: number, inVehicle: boolean): JobKind {
    const day = hour >= 7 && hour < 21;
    const w: Array<[JobKind, number]> = [['eggs', day ? 3 : 0], ['phone', 2], ['hat', day ? 2.5 : 1], ['court', day ? 2 : 0], ['late', inVehicle ? 5 : 2], ['table', day ? 2 : 0]];
    let t = 0; for (const x of w) { if (x[0] === this.lastKind) x[1] = 0; t += x[1]; }
    let u = this.rng.next() * t;
    for (const [k, v] of w) if ((u -= v) < 0) return k;
    return 'hat';
  }

  private begin(kind: JobKind): boolean {
    const cast: Cast[] = [], taken = new Set<Npc>();
    const get = (role: string, o: Omit<Parameters<NpcLife['cast']>[0], 'rng' | 'not'>): Npc | null => { const n = this.npc.cast({ ...o, not: taken, rng: this.rng }); if (n) { cast.push({ who: n, role }); taken.add(n); } return n; };
    let ok = false;
    if (kind === 'eggs') ok = !!(get('giver', { old: true, kinds: ['shop', 'stoop'], minD: 3, maxD: 45 }) ?? get('giver', { kinds: ['shop', 'stoop'], minD: 3, maxD: 45 }));
    else if (kind === 'hat' || kind === 'late') ok = !!get('giver', { kinds: ['stoop', 'shop'], minD: 3, maxD: 45 });
    else if (kind === 'table') ok = !!get('giver', { kinds: ['shop', 'stoop'], minD: 3, maxD: 55, table: true });
    else if (kind === 'phone') { ok = !!get('giver', { kinds: ['stoop', 'shop'], minD: 3, maxD: 40 }); for (let i = 0; ok && i < 3; i++) get(i === 0 ? 'owner' : 'other', { kinds: ['stoop', 'shop'], minD: 12, maxD: 60 }); ok = ok && cast.length >= 3 && apart(cast) && together(cast, PHONE_SPREAD); }
    else { const a = get('giver', { kinds: ['stoop'], minD: 3, maxD: 45 }); ok = !!a && !!a.place && !!get('other', { kinds: ['stoop'], minD: 3, maxD: 45, place: a.place, slotK: 3 }); }
    if (!ok) { for (const c of cast) this.npc.uncast(c.who, null); this.next = this.clock + 6; return false; }
    this.run = { kind, id: `street:${kind}:${this.seq++}`, cast, def: null, since: this.clock, offeredAt: 0, phase: 'casting', hat: null, dest: null, waveAt: 0, failAt: 0, riding: false };
    return true;
  }

  private offer(r: Running): void {
    const def = this.build(r);
    if (!def || !this.m.addStreetJob(def)) { this.end(null, 8); return; }
    if (r.kind === 'eggs') this.npc.give(r.cast[0].who, 'bag');
    this.misses = 0; r.def = def; r.phase = 'offered'; r.offeredAt = this.clock; this.lastKind = r.kind; this.tally.offered++;
  }

  private end(how: 'helped' | 'bumped' | null, wait: number): void {
    const r = this.run;
    if (!r) return;
    this.run = null; this.next = this.clock + wait;
    if (r.hat) this.npc.props?.remove(r.hat);
    if (r.riding) this.npc.ride(r.cast[0].who, false);
    const verdict = r.kind === 'court' ? this.m.story.choiceOf('street.court') : null;
    for (const [i, c] of r.cast.entries()) {
      let h = i === 0 ? how : null;
      if (how === 'helped' && verdict) h = verdict === 'street.court.both' ? 'bumped' : (verdict === 'street.court.a') === (i === 0) ? 'helped' : 'bumped';
      if (how === 'helped' && r.kind === 'phone') { const right = this.m.story.choiceOf('street.phone') === 'street.phone.right'; h = c.role === 'owner' ? (right ? 'helped' : 'bumped') : i === 0 && right ? 'helped' : null; }
      this.npc.uncast(c.who, h);
    }
    this.m.removeStreetJob(r.id);
  }

  // ------------------------------------------------------------------ stage business while a job runs

  private stage(r: Running, dt: number, player: Vec2): void {
    const g = r.cast[0].who, ob = this.m.objectiveIndex;
    if (!this.m.isActive || this.m.statusOf(r.id) !== 'active') { if (r.hat) { this.npc.props?.remove(r.hat); r.hat = null; } if (r.riding && this.m.statusOf(r.id) === 'complete') { r.riding = false; this.npc.ride(g, false); g.ped.react('wave', player, 0.4); } return; }
    if (r.kind === 'eggs') { if (ob >= 1) this.npc.give(g, null); }
    else if (r.kind === 'hat') {
      const m = ob === 0 ? this.m.markers.find((q) => q.id.endsWith('rival')) : undefined;
      if (m) {
        const y = g.ped.object3D.position.y;
        r.hat ??= this.npc.props?.add('hat', null, 1, { x: m.x, y, z: m.z, spin: 0 }) ?? null;
        if (r.hat?.at) { const a = r.hat.at, moved = hyp(m.x - a.x, m.z - a.z); a.x = m.x; a.z = m.z; if (moved > 0.001) a.spin += dt * 7; a.y = y + (moved > 0.001 ? 0.12 + Math.abs(Math.sin(a.spin * 0.9)) * 0.35 : 0.02); }
      } else if (r.hat) { this.npc.props?.remove(r.hat); r.hat = null; }
    } else if (r.kind === 'late') {
      if (ob >= 2 && !r.riding) { r.riding = true; this.npc.ride(g, true); }
      if (r.riding) this.npc.carryAlong(g, player.x, player.z);
    } else if (r.kind === 'phone') {
      const o = r.cast.find((c) => c.role === 'owner')?.who;
      // the caller said they would wave: that is how you tell them from the other two
      if (o && this.clock > r.waveAt && hyp(o.ped.body.pos.x - player.x, o.ped.body.pos.z - player.z) < 22) { r.waveAt = this.clock + 3.2; o.ped.react('wave', player); }
    } else if (r.kind === 'court' && this.clock > r.waveAt) { r.waveAt = this.clock + 2.4; const i = Math.floor(this.clock / 2.4) % 2; r.cast[i].who.ped.react(i ? 'shout' : 'point', r.cast[1 - i].who.ped.body.pos); }
  }

  // ------------------------------------------------------------------ the six jobs

  private build(r: Running): MissionDef | null {
    const g = r.cast[0].who, at: Vec2 = { x: g.ped.body.pos.x, z: g.ped.body.pos.z }, who = this.npc.labelOf(g), a = g.anchor!;
    const base = { id: r.id, tag: 'side' as const, giverPoi: 'street', giver: at, triggerRadius: 2.6 };
    const fail = (j: Partial<Record<FailReason, string>>): Partial<Record<FailReason, string>> => j;
    const route = (len: number): Vec2[] => pavementRoute(this.npc, a.b, a.a, len, a.p0);
    const home = (min: number, max: number): Vec2 | null => {
      const c = this.npc.places.near(at, min, max, ['stoop']);
      for (let i = 0; i < 12 && c.length; i++) { const p = c.splice(Math.floor(this.rng.next() * c.length), 1)[0]; const an = this.npc.places.anchorOf(p); if (an) return { x: an.p0.x * 0.5 + this.npc.places.spotOf(p, 0).x * 0.5, z: an.p0.z * 0.5 + this.npc.places.spotOf(p, 0).z * 0.5 }; }
      return null;
    };
    switch (r.kind) {
      case 'eggs': {
        const to = home(140, 215) ?? home(90, 140);
        if (!to) return null;
        r.dest = to;
        return { ...base, title: 'Eggs on Top', street: { prompt: 'Carry the bag' }, blurb: 'A bag, a sister, and a feud about a casserole.', timeLimit: 140,
          fragile: { label: 'Eggs', hp: 60 },
          objectives: [
            { kind: 'pickUp', at, radius: 5, presence: 'onFoot', items: ['the good bag'], text: 'Take the bag', doneMessage: 'You are holding a dozen eggs and a grudge.' },
            { kind: 'deliver', at: to, radius: 3.5, presence: 'onFoot', items: ['the good bag'], text: 'Leave the bag on her sister\'s stoop. No running: eggs', maxKmh: 15, cargo: true,
              say: [...L(who, 'Eggs on TOP. You run, I hear it. I hear everything.', 'It goes to my sister. We do not speak, so do not tell her it is from me.'), { who, text: 'If she asks, I moved to Florida. If she cries, tell me exactly how much.', at: 14 }],
              banter: ['The bag is ticking. No. That is an egg timer.'], banterEvery: 22 },
          ],
          failJoke: fail({ tooFast: 'You ran. Somewhere behind you, an old woman says "I heard that."', timeUp: 'The eggs have hatched. Congratulations.', cargoBroken: 'It is an omelette now. The sister does not eat omelettes.' }),
          reward: { cash: 45, message: 'The sister opens the door, looks in the bag, and says "Florida, huh." She is smiling. People on this block will hear you are all right.' } };
      }
      case 'phone': {
        const folk = r.cast.slice(1).map((c) => ({ c, at: { x: c.who.ped.body.pos.x, z: c.who.ped.body.pos.z } }));
        // by position, so the order of the rings says nothing about who is who
        folk.sort((p, q) => p.at.x - q.at.x);
        const wrong = ['"Yes. That is my phone. What is the code? The code is... private."', '"Finally! Wait. Mine is the other colour. I will still take it."'];
        let w = 0;
        const wrongStoop = home(55, 95);
        if (!wrongStoop) return null;
        return { ...base, title: 'Not My Phone', street: { prompt: 'Ask about the phone' }, blurb: 'It keeps ringing. It is not mine. It is not yours either.', timeLimit: 120,
          objectives: [
            { kind: 'pickUp', at, radius: 5, presence: 'onFoot', items: ['somebody\'s phone'], text: 'Take the ringing phone', doneMessage: 'Eleven missed calls from "DO NOT ANSWER (MOM)".' },
            { kind: 'goTo', at: wrongStoop, radius: 4, presence: 'onFoot', text: 'Go where the caller says they are', say: L('Voice on the phone', 'Hello? That is MY phone! I am by the stoop with the railing. You cannot miss it. It has a railing.'), doneMessage: 'Every stoop here has a railing.' },
            { kind: 'fork', id: 'street.phone', text: 'Find the owner: the one who waves at you. Three people say it is theirs', say: [...L('Voice on the phone', 'No, the OTHER stoop with a railing. Go back! I can see you! I am waving! Why is nobody waving back?')],
              options: folk.map((f) => f.c.role === 'owner'
                ? { label: 'Is this yours?', at: f.at, radius: 2.4, flag: 'street.phone.right', cash: 60, doneMessage: '"You answered my MOTHER? What did she say? Never mind. Take this. Take all of this." +$60' }
                : { label: 'Is this yours?', at: f.at, radius: 2.4, flag: `street.phone.wrong${w}`, doneMessage: `${wrong[w++ % 2]} You hand it over. Across the street, the owner stops waving.` }) },
          ],
          failJoke: fail({ timeUp: 'The battery dies. So does the friendship you nearly had.' }),
          reward: { cash: 0, message: 'The ringing stops. The block is quieter by one ringtone.' } };
      }
      case 'hat': {
        // the wind has a head start: the chase begins 12 m down the pavement
        const path = ahead(route(250), 12);
        if (path.length < 2 || hyp(path[path.length - 1].x - at.x, path[path.length - 1].z - at.z) < 25) return null;
        return { ...base, title: 'Hat Down', street: { prompt: 'Help with the hat' }, blurb: 'The wind has a hat. The wind does not deserve it.', timeLimit: 110,
          objectives: [
            { kind: 'chase', route: path, speed: 5.4, catchRadius: 1.7, target: 'the hat', stumbles: [{ at: 0.3, pause: 1.6 }, { at: 0.55, pause: 1.8 }, { at: 0.8, pause: 2.2 }], text: 'Run and catch the hat. It is faster than it looks',
              say: L(who, 'My HAT! That is my husband\'s hat! He is fine, he is upstairs, but he LOVES that hat!'), banter: ['The hat looks back. It should not be able to do that.', 'A man on a stoop is taking bets. You are not the favourite.'], banterEvery: 8, grant: ['the hat'], doneMessage: 'Got it. It is warm, and a little smug.' },
            { kind: 'deliver', at, radius: 3.5, presence: 'onFoot', items: ['the hat'], text: 'Bring the hat back' },
          ],
          failJoke: fail({ lostTarget: 'The hat turned the corner and got on a bus. It had exact change.', timeUp: 'The hat has started a new life.' }),
          reward: { cash: 40, message: '"Oh, bless you. Now I can see it up close, I never liked it." You are paid in cash and a hard candy.' } };
      }
      case 'court': {
        const o = r.cast[1].who, pl = g.place!, b: Vec2 = { x: o.ped.body.pos.x, z: o.ped.body.pos.z }, wb = this.npc.labelOf(o) === who ? 'The other one' : this.npc.labelOf(o);
        const witness = home(40, 85);
        if (!witness) return null;
        const mid: Vec2 = { x: (at.x + b.x) / 2 + pl.outward.x * 1.9, z: (at.z + b.z) / 2 + pl.outward.z * 1.9 };
        return { ...base, title: 'Stoop Court', street: { prompt: 'Hear the case' }, blurb: 'One lawn chair. Two owners. You are now a judge.', timeLimit: 150,
          objectives: [
            { kind: 'talkTo', at, radius: 1.2, npc: who, text: 'Hear the first side', lines: ['I left that chair out here in 1998 to save my spot.', 'You leave a chair, it is your chair. That is the law. That is older than the law.'] },
            { kind: 'talkTo', at: b, radius: 1.2, npc: wb, text: 'Hear the other side', lines: ['I have SAT in that chair since 1999. I fixed the leg. With a spoon!', 'He has not sat down in twenty-six years. Look at his knees. Those are standing knees.'] },
            { kind: 'talkTo', at: witness, radius: 3, presence: 'onFoot', npc: 'A voice from a window', text: 'Ask the witness down the block', lines: ['I am not coming down. I see everything from up here. That is why I am up here.', 'It is not his chair. It is not the other one\'s chair. I have been waiting years for somebody to ask me, and now I do not want to say.', 'Fine. Split it, do not split it. But whoever wins, he has to stop singing.'] },
            { kind: 'fork', id: 'street.court', text: 'Give your verdict: stand by the winner, or on the pavement to rule against both', options: [
              { label: 'The one who left it', at, radius: 0.85, flag: 'street.court.a', doneMessage: '"JUSTICE!" The other one will remember your face.' },
              { label: 'The one who sat in it', at: b, radius: 0.85, flag: 'street.court.b', doneMessage: '"I TOLD you! With a SPOON!" The first one will remember your face.' },
              { label: 'You both share it', at: mid, radius: 0.95, flag: 'street.court.both', cash: 35, doneMessage: 'Silence. Then both of them, at once, about you. You have united a stoop. Against you. Someone upstairs drops $35 out of the window.' }] },
          ],
          failJoke: fail({ timeUp: 'Court is adjourned. The chair has been taken by a third man.' }),
          reward: { cash: 30, message: 'The filing fee, in quarters. The chair turns out to be from the church.' } };
      }
      case 'late': {
        const to = this.farNode(at, 230, 380);
        if (!to) return null;
        r.dest = to;
        return { ...base, title: 'Basically There', street: { prompt: 'Offer a ride' }, blurb: 'Somebody told their boss they were parking. Twenty minutes ago.', timeLimit: 120, triggerRadius: 3.2,
          objectives: [
            { kind: 'enterVehicle', text: 'Get a car. Any car. They are not asking questions', say: L(who, 'You drive? You look like you drive. I told my boss I am parking. I need to be parking.') },
            { kind: 'pickUp', at, radius: 9, presence: 'inVehicle', items: ['one late person'], text: 'Pick them up', doneMessage: '"Nice car. Is it yours? Do not answer that."' },
            { kind: 'deliver', at: to, radius: 9, presence: 'inVehicle', items: ['one late person'], text: 'Get them to work before the boss looks up', stayInVehicle: 12,
              banter: ['"I am on the phone with him. Honk. No, honk like a person who is PARKING."', '"He says he can see the street. Can he see the street? Duck. No, I will duck."', '"If I lose this job I will have to go back to being happy."'], banterEvery: 10 },
          ],
          failJoke: fail({ timeUp: 'The boss came outside to help them park.', leftVehicle: 'You got out. They are explaining this on the phone, in detail.' }),
          reward: { cash: 70, message: 'They run in, run back, pay you out of the tip jar, and run in again.' } };
      }
      case 'table': {
        const pl = g.place!, side: Vec2 = { x: at.x + pl.along.x * 1.7 + pl.outward.x * 0.7, z: at.z + pl.along.z * 1.7 + pl.outward.z * 0.7 };
        return { ...base, title: 'Mind the Table', street: { prompt: 'Mind the table' }, blurb: 'Two minutes. The vendor needs the bathroom and a witness.', timeLimit: 130,
          objectives: [
            { kind: 'pickUp', at, radius: 5, presence: 'onFoot', items: ['a lamp', 'a lamp', 'a lamp', 'a lamp', 'a lamp'], text: 'Take over the table', doneMessage: 'You are in retail now.' },
            { kind: 'sell', item: 'a lamp', count: 5, at: side, radius: 6, every: 10, text: 'Sell five lamps. Do not sell the clock',
              say: L(who, 'Stand here. Look like you know what a lamp is worth.', 'Five lamps, any price. NOT the clock. The clock is my father\'s. He wants it back.'),
              banter: ['"Does it turn on?" "What do you mean by on?"', '"I will give you two dollars and advice."', '"How much is the clock?" "The clock is not a clock, madam."'], banterEvery: 9 },
          ],
          failJoke: fail({ timeUp: 'You sold nothing, and somehow the table is lighter.' }),
          reward: { cash: 50, message: '"You sold the ugly one? I have been carrying that lamp since spring. Here. Half."' } };
      }
    }
  }

  /** A pavement point a short drive away, not on a crossing. */
  private farNode(at: Vec2, min: number, max: number): Vec2 | null {
    const g = this.npc.graph, cross = this.npc.crosswalks;
    let best: Vec2 | null = null, k = 0;
    for (const id in g.nodes) {
      const p = g.nodes[id].pos, dx = p.x - at.x, dz = p.z - at.z;
      if (Math.abs(dx) > max || Math.abs(dz) > max) continue;
      const d = hyp(dx, dz);
      if (d < min || d > max || cross.has(id) || !(g.adjacency[id]?.length)) continue;
      if (this.rng.next() < 1 / ++k) best = { x: p.x, z: p.z };
    }
    return best;
  }
}

/** `path` without its first `d` metres. */
function ahead(path: Vec2[], d: number): Vec2[] {
  for (let i = 1, left = d; i < path.length; i++) {
    const a = path[i - 1], b = path[i], l = hyp(b.x - a.x, b.z - a.z);
    if (l > left) return [{ x: a.x + (b.x - a.x) * (left / l), z: a.z + (b.z - a.z) * (left / l) }, ...path.slice(i)];
    left -= l;
  }
  return [];
}

/** the three who might own the phone stand on the same stretch of street: round them all can be done inside the job's two minutes */
const PHONE_SPREAD = 65;
function together(c: Cast[], max: number): boolean {
  return c.every((p, i) => c.every((q, j) => j <= i || (!!p.who.place && !!q.who.place && hyp(p.who.place.centre.x - q.who.place.centre.x, p.who.place.centre.z - q.who.place.centre.z) <= max)));
}
/** Rings that overlap would make a fork a coin toss: the people have to stand clear of each other. */
function apart(c: Cast[]): boolean {
  for (let i = 0; i < c.length; i++) for (let j = i + 1; j < c.length; j++) if (c[i].who.place === c[j].who.place || !c[i].who.place || !c[j].who.place || hyp(c[i].who.place!.centre.x - c[j].who.place!.centre.x, c[i].who.place!.centre.z - c[j].who.place!.centre.z) < 5.5) return false;
  return true;
}
