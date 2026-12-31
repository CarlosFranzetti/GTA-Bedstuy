/**
 * STREET2: Augie, the neighbour outside Coyotto and the taco truck who says "Sorry to bother you" (docs/swarm/tasks/STREET2.md).
 * He walks up and asks for a dollar. Give one and he thanks you and wanders off a while; say you have no money and he says all good,
 * turns, tries somebody else, and a little later asks you again as if for the first time. He is an ordinary pedestrian: hurt and
 * frightened like anyone, nothing to take and nothing earned, and the block objects. He keeps to his own stretch of pavement, stays
 * off the door, leaves you alone in a job or a car, and takes the night's last hour off.
 */
import * as THREE from 'three';
import { hyp, type Vec2 } from '@/core/Math2';
import { Rng } from '@/core/Rng';
import type { EventBus } from '@/core/Events';
import type { Pedestrian } from '@/entities/Pedestrian';
import { rocketCount, rocketOptions, rocketTemplate } from '@/entities/models/rocketPeople';
import { NAMED, type Named } from '@/entities/models/rocketNamed';
import { registerSpec, type PedSpec } from '@/textures/painters/ped';
import type { CameoHost } from './mcbibbims';
import type { JobHost } from './jobs';
import { headingTo } from './places';
import { ABOUT, ALL_GOOD, ASKER_NAME, LAST_HOUR_LINE, NOT_TODAY, OBJECT_LINES, OPENINGS, SORE, THANKS, TO_NOBODY } from './askerLines';

/** where he waits, and the stretch of Throop's east pavement he keeps to */
export const ASKER_POST: Vec2 = { x: 7.4, z: 144.9 };
export const BEAT = { x0: 6.3, x1: 10.0, z0: 131, z1: 157 } as const;
/** Coyotto's door: he never stands within this of it */
export const DOOR_KEEP = { x: 10.6, z: 147, r: 1.8 } as const;
const SPAWN = 90, DROP = 130, NOTICE = 9, ASK_AT = 1.9, ASK_FOR = 10, WALK = 1.15;
const BODIES = ['Male_Adult_14', 'Male_Adult_05', 'Male_Adult_03'];
const GIFT = 'crowd-gave:augie';

const SPEC: PedSpec = {
  id: 'asker-augie', seed: 'asker-augie', role: 'shopkeeper', group: 'ba', sex: 'm', age: 'adult', skin: '#8a5a3c', hair: 'short', hairColor: '#4a4642', hat: 'none', hatColor: '#334455', hatTrim: '#22302c', hatLogo: '',
  face: { eyes: 'dot', brows: 'thick', mouth: 'smile' }, top: { kind: 'jacket', color: '#7a5a34', trim: '#1a1a1c', sleeves: 'long', print: 'none', printColor: '#ffffff', under: '#c9c2ae' },
  bottom: { kind: 'trousers', color: '#3c3a36', trim: '#15151a' }, shoes: { color: '#54473a', sole: '#8a8478', accent: '#17151a' }, gear: 'none', gearColor: '#334455', build: 'avg', weight: 0,
};

/** 4 to 5 a.m. */
export const lastHour = (hour: number): boolean => hour >= 4 && hour < 5;
export const onBeat = (p: Vec2): boolean => p.x >= BEAT.x0 - 0.3 && p.x <= BEAT.x1 + 0.7 && p.z >= BEAT.z0 && p.z <= BEAT.z1;

/** a spot on his beat, pushed out from the door */
export function keep(p: Vec2): Vec2 {
  const out = { x: Math.max(BEAT.x0, Math.min(BEAT.x1, p.x)), z: Math.max(BEAT.z0, Math.min(BEAT.z1, p.z)) };
  if (hyp(out.x - DOOR_KEEP.x, out.z - DOOR_KEEP.z) < DOOR_KEEP.r) out.x = DOOR_KEEP.x - DOOR_KEEP.r;
  return out;
}

export interface AskerWallet { spend(n: number): boolean; giveItem(k: string): void }
export interface AskerOptions { host: CameoHost; events?: EventBus; /** the overheard talk near him waits while he speaks */ hush?: (seconds: number) => void }
export type AskerState = 'away' | 'wait' | 'coming' | 'asking' | 'turning' | 'trying' | 'after' | 'walkoff' | 'down';

export class Asker {
  state: AskerState = 'away';
  ped: Pedestrian | null = null;
  missions: JobHost | null = null;
  wallet: AskerWallet | null = null;
  sore = false;
  readonly tally = { asked: 0, given: 0, refused: 0, others: 0, objected: 0 };
  private other: Pedestrian | null = null;
  private player: Vec2 = { x: 0, z: 0 };
  private hour = 12;
  private clock = 0;
  private acc = 0;
  private until = 0;
  private nextAsk = 0;
  private waited = 0;
  private readonly rng = new Rng(Rng.hash('augie'));
  private deck: number[] = [];
  private seq = { good: 0, thanks: 0, no: 0, about: 0 };
  private panel: HTMLElement | null = null;
  private padWas = false;
  private readonly frustum = new THREE.Frustum();
  private camera: THREE.Camera | null = null;
  private readonly offs: Array<() => void> = [];
  private readonly onKey: ((e: KeyboardEvent) => void) | null = null;
  private liveAt = 0;

  constructor(private readonly o: AskerOptions) {
    if (o.events) this.offs.push(o.events.on('pedHit', (e) => this.onHit(e.id)));
    if (typeof window !== 'undefined') {
      this.onKey = (e) => this.key(e.code);
      window.addEventListener('keydown', this.onKey);
    }
  }

  connect(missions: JobHost, wallet?: unknown): void {
    this.missions = missions;
    const w = wallet as Partial<AskerWallet> | undefined;
    this.wallet = w?.spend && w.giveItem ? (w as AskerWallet) : null;
  }

  /** 1 gives the dollar, while he is asking and the game is running (the pause menu stops the frames, not this listener) */
  key(code: string): void { if (code === 'Digit1' && this.state === 'asking' && now() - this.liveAt < 300) this.give(); }

  private dist(p: Vec2): number { return hyp(p.x - this.player.x, p.z - this.player.z); }
  private get at(): Vec2 { return this.ped!.body.pos; }

  private say(who: string, text: string, within = 12): void {
    if (!this.missions || this.missions.isActive || !this.ped || this.dist(this.at) >= within) return;
    this.o.hush?.(6);
    this.missions.say(who, text);
  }

  private seen(p: Vec2): boolean {
    if (this.o.host.seen) return this.o.host.seen(p);
    const c = this.camera;
    if (!c || this.dist(p) > 70) return false;
    this.frustum.setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse));
    return this.frustum.intersectsSphere(new THREE.Sphere(new THREE.Vector3(p.x, 1, p.z), 1.2));
  }

  /** the next opening: all of them in a shuffled order before any comes back */
  opening(): string {
    if (!this.deck.length) {
      this.deck = OPENINGS.map((_, i) => i);
      for (let i = this.deck.length - 1; i > 0; i--) { const j = this.rng.int(0, i); [this.deck[i], this.deck[j]] = [this.deck[j], this.deck[i]]; }
    }
    return OPENINGS[this.deck.pop()!];
  }

  update(dt: number, s: { pos: Vec2; hour: number; inVehicle?: boolean; blocked?: boolean }): void {
    this.clock += dt; this.player = s.pos; this.hour = ((s.hour % 24) + 24) % 24;
    if (dt > 0) { this.liveAt = now(); this.stepPad(); }
    this.acc += dt;
    if (this.acc < 0.2) return;
    const step = this.acc; this.acc = 0;
    if (this.ped && !this.o.host.peds().includes(this.ped)) { this.ped = null; this.state = 'away'; this.close(); }
    if (!this.ped) { this.arrive(step); return; }
    const p = this.ped, d = this.dist(p.body.pos);
    if (d > DROP) { this.remove(); return; }
    if (!p.isHeld) {
      // knocked over or frightened off: nothing from him until he is up, or gone and back another time
      if (p.state === 'down' || p.state === 'fleeing') { this.state = 'down'; this.close(); if (d > 45 && !this.seen(p.body.pos)) this.remove(); return; }
      p.holdAt(p.body.pos.x, p.body.pos.z, p.body.heading);
      this.goHome();
      return;
    }
    if (this.state === 'down') this.goHome();
    // a job, a car or a cutscene: he lets you be
    const busy = !!this.missions?.isActive || !!s.inVehicle || !!s.blocked || lastHour(this.hour);
    if (busy && (this.state === 'coming' || this.state === 'asking' || this.state === 'turning' || this.state === 'trying' || this.state === 'after')) this.goHome();
    const here = p.body.pos;
    switch (this.state) {
      case 'wait':
        if (!busy && this.clock >= this.nextAsk && onBeat(this.player) && d < NOTICE) this.state = 'coming';
        this.to(ASKER_POST, d < 5 ? headingTo(this.player.x - here.x, this.player.z - here.z) : -Math.PI / 2);
        break;
      case 'coming': {
        if (!onBeat(this.player) || d > 14) { this.goHome(); break; }
        if (d <= ASK_AT) { this.ask(); break; }
        const k = 1.3 / (d || 1);
        this.to(keep({ x: this.player.x + (here.x - this.player.x) * k, z: this.player.z + (here.z - this.player.z) * k }), null);
        // the door or the kerb keeps him a step short: ask from there
        const sc = p.script!;
        if (hyp(sc.x - here.x, sc.z - here.z) < 0.25 && d < 4) this.ask();
        break;
      }
      case 'asking':
        this.to(here, headingTo(this.player.x - here.x, this.player.z - here.z));
        if (d > 6) { this.goHome(); break; }
        if (this.clock >= this.until) this.refuse();
        break;
      case 'turning': {
        if (this.clock < this.until) break;
        this.other = this.someone();
        this.state = 'trying';
        this.until = this.clock + 14;
        break;
      }
      case 'trying': {
        const q = this.other && this.o.host.peds().includes(this.other) ? this.other : null;
        if (!q) { this.say(ASKER_NAME, TO_NOBODY[this.seq.no++ % TO_NOBODY.length]); this.then(); break; }
        const dq = hyp(q.body.pos.x - here.x, q.body.pos.z - here.z);
        if (dq > 1.4 && this.clock < this.until) {
          const k = 1.1 / dq;
          this.to(keep({ x: q.body.pos.x + (here.x - q.body.pos.x) * k, z: q.body.pos.z + (here.z - q.body.pos.z) * k }), null);
          const sc = p.script!;
          if (!(hyp(sc.x - here.x, sc.z - here.z) < 0.25)) break;
        }
        this.to(here, headingTo(q.body.pos.x - here.x, q.body.pos.z - here.z));
        this.tally.others++;
        this.say(ASKER_NAME, this.opening());
        q.react('nod', here, 1.6);
        this.state = 'after'; this.until = this.clock + 3;
        break;
      }
      case 'after':
        if (this.clock < this.until) break;
        if (this.other) { this.say('Neighbour', NOT_TODAY[this.seq.no++ % NOT_TODAY.length]); this.other = null; this.until = this.clock + this.rng.range(5, 8); break; }
        // and round he comes, as if you had only just arrived
        this.nextAsk = this.clock;
        this.state = onBeat(this.player) && d < 14 ? 'coming' : 'wait';
        break;
      case 'walkoff':
        if (this.clock >= this.until) this.goHome();
        break;
      default: break;
    }
  }

  private then(): void { this.other = null; this.state = 'after'; this.until = this.clock + this.rng.range(5, 8); }

  private to(to: Vec2, face: number | null): void {
    const sc = this.ped!.script;
    if (sc) { sc.x = to.x; sc.z = to.z; sc.speed = WALK; sc.face = face; } else this.ped!.script = { x: to.x, z: to.z, speed: WALK, face };
  }

  private goHome(): void {
    this.close(); this.other = null;
    this.state = 'wait';
    this.nextAsk = Math.max(this.nextAsk, this.clock + 6);
    this.to(ASKER_POST, -Math.PI / 2);
  }

  /** the nearest grown person on the pavement who is standing or strolling by */
  private someone(): Pedestrian | null {
    let best: Pedestrian | null = null, bd = 10;
    for (const q of this.o.host.peds()) {
      if (q === this.ped || q.isMinor || q.state === 'down' || q.state === 'fleeing' || !onBeat(q.body.pos) || q.body.pos.x < BEAT.x0 - 0.3) continue;
      const d = hyp(q.body.pos.x - this.at.x, q.body.pos.z - this.at.z);
      if (d < bd && this.dist(q.body.pos) > 1.5) { bd = d; best = q; }
    }
    return best;
  }

  private ask(): void {
    this.state = 'asking'; this.until = this.clock + ASK_FOR; this.tally.asked++;
    this.ped!.react('nod', this.player);
    this.say(ASKER_NAME, this.opening());
    this.open();
  }

  /** give him the dollar. False when he is not asking. An empty pocket is the same as saying so. */
  give(): boolean {
    if (this.state !== 'asking') return false;
    if (!this.wallet?.spend(1)) { this.refuse(); return true; }
    this.close();
    this.wallet.giveItem(GIFT);
    this.sore = false; this.tally.given++;
    this.ped!.react('nod', this.player);
    this.say(ASKER_NAME, THANKS[this.seq.thanks++ % THANKS.length]);
    this.state = 'walkoff'; this.until = this.clock + this.rng.range(55, 80); this.nextAsk = this.until + 15;
    this.to(keep({ x: 7.2, z: this.at.z > 144 ? BEAT.z1 : BEAT.z0 }), null);
    return true;
  }

  /** "I don't have money" */
  refuse(): boolean {
    if (this.state !== 'asking') return false;
    this.close(); this.tally.refused++;
    this.say(ASKER_NAME, ALL_GOOD[this.seq.good++ % ALL_GOOD.length]);
    this.ped!.react('nod', this.player);
    this.state = 'turning'; this.until = this.clock + 1.8;
    return true;
  }

  /** the action key while he waits for an answer: "I don't have money". True when it was his. */
  answer(pos: Vec2): boolean { return this.state === 'asking' && hyp(this.at.x - pos.x, this.at.z - pos.z) < 4 && this.refuse(); }

  /** the action key at any other time, facing him: a line about himself */
  talk(pos: Vec2, heading: number): boolean {
    if (!this.ped || this.state === 'down') return false;
    const dx = this.at.x - pos.x, dz = this.at.z - pos.z, d = hyp(dx, dz);
    if (d > 2 || (d > 0.8 && Math.abs(((headingTo(dx, dz) - heading + Math.PI * 3) % (Math.PI * 2)) - Math.PI) > 1.25)) return false;
    this.ped.react('nod', pos);
    this.say(ASKER_NAME, this.sore ? SORE : lastHour(this.hour) ? LAST_HOUR_LINE : ABOUT[this.seq.about++ % ABOUT.length]);
    return true;
  }

  private onHit(id: string): void {
    if (this.ped?.id !== id) return;
    this.sore = true; this.close(); this.other = null;
    this.nextAsk = this.clock + 150;
    this.say(ASKER_NAME, SORE);
    let n = 0;
    for (const q of this.o.host.peds()) {
      if (n >= 3 || q === this.ped || q.isMinor || q.state === 'down' || hyp(q.body.pos.x - this.at.x, q.body.pos.z - this.at.z) > 12) continue;
      q.react(n === 0 ? 'shout' : 'point', this.player, n * 0.3);
      if (n++ === 0) { this.tally.objected++; this.say('Neighbour', OBJECT_LINES[this.tally.objected % OBJECT_LINES.length]); }
    }
  }

  private bodyReady(dt: number): boolean {
    const want = rocketOptions.want;
    if (!want) return true;
    const loaded = new Set<string>();
    for (let i = 0; i < rocketCount(); i++) loaded.add(rocketTemplate(i)!.entry.name);
    const named = NAMED as Record<string, Named>, body = BODIES.find((b) => loaded.has(b));
    if (body) { named[SPEC.seed!] = { body, hat: null, wear: 0.95, note: 'STREET2' }; return true; }
    want(BODIES[0]);
    this.waited += dt;
    return this.waited > 45;
  }

  private arrive(dt: number): void {
    const d = this.dist(ASKER_POST);
    if (d > SPAWN || (this.clock > 2 && (d < 30 && this.seen(ASKER_POST)))) return;
    if (!this.bodyReady(dt)) return;
    const limit = this.o.host.limit?.();
    if (limit && this.o.host.peds().length >= limit) {
      let far: Pedestrian | null = null, best = 25;
      for (const q of this.o.host.peds()) { const k = this.dist(q.body.pos); if (k > best && q.isFree && !q.npcOnJob) { best = k; far = q; } }
      if (far) this.o.host.remove(far);
    }
    registerSpec(SPEC);
    const p = this.o.host.add(ASKER_POST, SPEC.id);
    p.holdAt(ASKER_POST.x, ASKER_POST.z, -Math.PI / 2);
    p.regular = true;
    p.object3D?.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { m.castShadow = false; m.onBeforeRender = (_r, _s, camera) => { this.camera = camera; }; } });
    this.ped = p;
    this.state = 'wait';
    this.nextAsk = this.clock + 4;
    this.to(ASKER_POST, -Math.PI / 2);
  }

  private remove(): void {
    this.close(); this.other = null;
    if (this.ped) { this.ped.script = null; this.ped.regular = false; if (this.o.host.peds().includes(this.ped)) this.o.host.remove(this.ped); }
    this.ped = null; this.state = 'away';
  }

  /** B on a pad (nothing else uses it on foot) gives the dollar; the action button says you have none */
  private stepPad(): void {
    if (this.state !== 'asking') { this.padWas = true; return; }
    let down = false;
    try { down = typeof navigator !== 'undefined' && !!navigator.getGamepads && Array.from(navigator.getGamepads()).some((g) => !!g?.buttons?.[1]?.pressed); } catch { /* no pads */ }
    if (down && !this.padWas) this.give();
    this.padWas = down;
  }

  private open(): void {
    if (typeof document === 'undefined' || this.panel) return;
    const el = document.createElement('div');
    el.className = 'asker-answer';
    el.style.cssText = 'position:fixed;left:50%;bottom:19%;transform:translateX(-50%);z-index:30;display:flex;gap:8px;align-items:center;white-space:nowrap;padding:8px 12px;background:rgba(14,12,10,.82);border:1px solid rgba(240,226,190,.35);border-radius:8px;font:600 17px "Barlow Condensed",sans-serif;color:#f2e8d0;pointer-events:auto;user-select:none';
    const touch = typeof window !== 'undefined' && !!window.matchMedia?.('(pointer: coarse)').matches;
    for (const [label, act] of [[touch ? 'Give $1' : '1  Give $1', () => this.give()], [touch ? "I don't have money" : "F  I don't have money", () => this.refuse()]] as const) {
      const b = document.createElement('button');
      b.textContent = label;
      b.style.cssText = 'font:inherit;color:inherit;background:#3b2f22;border:1px solid #b5813f;border-radius:5px;padding:6px 14px;cursor:pointer';
      b.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); act(); });
      el.append(b);
    }
    document.body.append(el);
    this.panel = el;
  }
  private close(): void { this.panel?.remove(); this.panel = null; }

  dispose(): void {
    for (const f of this.offs) f();
    this.offs.length = 0;
    if (this.onKey) window.removeEventListener('keydown', this.onKey);
    this.remove();
  }
}

const now = (): number => (typeof performance !== 'undefined' ? performance.now() : 0);
