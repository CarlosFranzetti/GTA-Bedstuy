/**
 * SIDEJOBS (docs/swarm/tasks/SIDEJOBS.md): the two side jobs in the world. In an ambulance or a taxi the job key starts (and ends) a shift;
 * the rules are in core.ts. It puts the patient or the fare on the pavement, the marker on the map, the captions on screen, pays, and keeps the
 * totals in the player's inventory (so they travel with a save and go with a new game). Lazy chunk, asked for only by npc/loader.ts.
 */
import { GAME_BINDINGS } from '@/core/Bindings';
import { hyp, type Vec2 } from '@/core/Math2';
import { Rng } from '@/core/Rng';
import type { EventBus } from '@/core/Events';
import type { Graph, IVehicle } from '@/world/types';
import type { Pedestrian } from '@/entities/Pedestrian';
import type { MissionMarker } from '@/game/missions/types';
import { playerPerks } from '@/game/combat/vitals';
import type { CameoHost } from '@/game/npc/mcbibbims';
import { DriveFeel, Medic, TaxiShift, STOP_RADIUS, STOP_SPEED, PERK_LEVEL, PERK_HEALTH, type MedicEvent, type TaxiEvent } from './core';
import * as L from './lines';
import { SideHud } from './hud';
import { RedRunner, farPlaces, kerbAway, kerbNear, type Lights, type Place } from './world';

export const JOB_KEY = 'KeyJ';
/** d-pad down: unused while driving */
const PAD_BUTTON = 13;
export const PERK_FLAG = 'sidejobs.medic5';

export interface SideMissions {
  readonly isActive: boolean;
  say(who: string, text: string): void;
  setSideMarkers(markers: readonly MissionMarker[], busy: boolean): void;
  announce(text: string, kind: 'info' | 'good' | 'bad'): void;
}
export interface Wallet {
  add(n: number): number;
  setFlag(f: string, on?: boolean): void;
  hasFlag(f: string): boolean;
  giveItem(id: string, n?: number): void;
  itemCount(id: string): number;
}

export interface SideJobsOptions {
  host: CameoHost;
  events: EventBus;
  graph: Graph;
  crosswalks?: ReadonlySet<string>;
  crossings?: ReadonlyMap<string, unknown>;
  lights?: Lights;
  streetAt: (p: Vec2) => string;
  /** places by their names in the game, asked for when a fare needs one */
  places: () => Place[];
  /** where patients are taken: the nearest of these */
  clinics: () => Place[];
  doc?: Document | null;
  win?: Window | null;
}

const isAmbulance = (c: IVehicle): boolean => c.spec.type === 'ambulance';
const isCab = (c: IVehicle): boolean => c.spec.type === 'cab' || c.spec.type === 'taxivan';
const fill = (s: string, k: string, v: string): string => s.replace(`{${k}}`, v);

type Kind = 'medic' | 'taxi';

export class SideJobs {
  readonly medic = new Medic();
  readonly taxi = new TaxiShift();
  private readonly rng = new Rng(Rng.hash('sidejobs'));
  private readonly feel = new DriveFeel();
  private readonly red: RedRunner;
  private readonly hud: SideHud;
  private missions: SideMissions | null = null;
  private bag: Wallet | null = null;
  private car: IVehicle | null = null;
  private inCar = false;
  private kind: Kind = 'medic';
  private target: Place | null = null;
  private ped: Pedestrian | null = null;
  /** someone who has got out and is walking off: given back to the street after a moment */
  private leaving: Array<{ p: Pedestrian; t: number }> = [];
  private fare: L.Fare = L.FARES[0];
  private pressed = false;
  private padWas = false;
  private touch = false;
  private pad = false;
  private wait = 0;
  private lastLine = -9;
  private lastCall = -1;
  private lastFare = -1;
  private clock = 0;
  private lastAt: Vec2 | null = null;
  private rideSaid = false;
  private markerSig = '';
  private readonly offs: Array<() => void> = [];

  constructor(private readonly o: SideJobsOptions) {
    this.red = new RedRunner(o.graph, o.crossings, o.lights);
    const doc = o.doc === undefined ? (typeof document === 'undefined' ? null : document) : o.doc;
    this.hud = new SideHud(doc, () => this.press());
    this.offs.push(o.events.on('impact', (e) => {
      const id = this.car?.body.id;
      if (!id || (e.a !== id && e.b !== id)) return;
      const before = this.medic.health;
      this.medic.impact(e.strength); this.taxi.impact(e.strength);
      if (e.strength > 4) this.grumble(before);
    }));
    const win = o.win === undefined ? (typeof window === 'undefined' ? null : window) : o.win;
    if (win) {
      const key = (e: KeyboardEvent): void => { if (GAME_BINDINGS.get('sideJob').includes(e.code) && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey) { this.touch = false; this.pad = false; this.press(); } };
      const touch = (): void => { this.touch = true; };
      win.addEventListener('keydown', key);
      win.addEventListener('touchstart', touch, { passive: true });
      this.offs.push(() => { win.removeEventListener('keydown', key); win.removeEventListener('touchstart', touch); });
    }
  }

  connect(missions: SideMissions, bag: Wallet | null): void { this.missions = missions; this.bag = bag; }
  /** the job key (or the pill tapped): acted on at the next frame the game runs */
  press(): void { this.pressed = true; }
  get active(): boolean { return this.medic.on || this.taxi.on; }

  /** the saved totals, for the Stats tab */
  statRows(): Array<[string, string]> {
    const n = (id: string): number => this.bag?.itemCount(id) ?? 0;
    return [
      ['Patients delivered', String(n('sj.medic.saved'))], ['Best paramedic level', String(n('sj.medic.best'))],
      ['Taxi fares', String(n('sj.taxi.fares'))], ['Taxi takings', `$${n('sj.taxi.money')}`], ['Longest fare chain', String(n('sj.taxi.chain'))],
    ];
  }

  private best(id: string, v: number): void { const have = this.bag?.itemCount(id) ?? 0; if (v > have) this.bag?.giveItem(id, v - have); }
  private say(who: string, text: string): void { this.lastLine = this.clock; this.missions?.say(who, text); }
  private pick<T>(a: readonly T[]): T { return a[this.rng.int(0, a.length - 1)]; }

  private grumble(healthBefore: number): void {
    if (this.clock - this.lastLine < 4) return;
    if (this.medic.on && this.medic.aboard > 0 && this.medic.health < healthBefore) this.say(L.PARTNER, this.pick(L.PARTNER_ROUGH));
    else if (this.taxi.state === 'riding') this.say(this.fare.who, this.pick(L.BUMP_LINES));
  }

  // ------------------------------------------------------------------ the frame

  update(dt: number, s: { pos: Vec2; inVehicle: boolean; blocked: boolean }): void {
    if (dt <= 0) { this.pressed = false; return; }   // a menu or a card is up
    this.clock += dt;
    playerPerks.health = this.bag?.hasFlag(PERK_FLAG) ? PERK_HEALTH : 0;
    this.pollPad();
    this.walkAway(dt);
    const driving = s.inVehicle && !s.blocked ? ((this.o.host.cars?.() ?? []) as readonly IVehicle[]).find((c) => c.driver === 'player') ?? null : null;
    // during a shift only the job's own kind of car counts as "in the car"
    const fits = driving ? (this.medic.on ? isAmbulance(driving) : this.taxi.on ? isCab(driving) : isAmbulance(driving) || isCab(driving)) : false;
    this.inCar = fits;
    if (fits) { if (driving !== this.car) { this.feel.reset(); this.lastAt = null; } this.car = driving; }
    if (this.pressed) { this.pressed = false; this.key(); }
    if (this.active && this.missions?.isActive) this.end();   // a mission has taken over
    if (this.active) this.run(dt, s);
    this.draw();
  }

  private key(): void {
    if (this.active) { if (this.inCar) { this.missions?.announce('Shift over.', 'info'); this.end(); } return; }
    if (!this.inCar || !this.car) return;
    if (this.missions?.isActive) { this.missions.announce('Finish what you are doing first.', 'info'); return; }
    this.feel.reset(); this.lastAt = null;
    if (isAmbulance(this.car)) { this.kind = 'medic'; this.startRun(1); }
    else { this.kind = 'taxi'; this.taxi.start(); this.wait = 0.5; this.missions?.announce('On duty. Look for a hand in the air.', 'info'); }
  }

  private end(): void {
    this.medic.stop(); this.taxi.stop(); this.target = null; this.dropPed();
    this.mark();
  }

  private run(dt: number, s: { pos: Vec2 }): void {
    const car = this.car!, at = this.inCar ? car.body.pos : s.pos;
    let driven = 0;
    if (this.inCar) {
      driven = this.lastAt ? hyp(car.body.pos.x - this.lastAt.x, car.body.pos.z - this.lastAt.z) : 0;
      this.lastAt = { x: car.body.pos.x, z: car.body.pos.z };
      const j = this.feel.update(dt, car.body.vel);
      if (j > 0) { const before = this.medic.health; this.medic.jolt(j); this.taxi.jolt(j); if (j > 0.3) this.grumble(before); }
      if (this.red.update(dt, car.body.pos, car.body.vel) && this.taxi.state === 'riding') { this.taxi.redLight(); this.say(this.fare.who, this.pick(L.RED_LINES)); }
    } else this.lastAt = null;
    const slow = this.inCar && Math.abs(car.speed) < STOP_SPEED;
    const beside = !!this.target && slow && hyp(at.x - this.target.x, at.z - this.target.z) <= STOP_RADIUS;
    const lost = !!this.ped && !this.o.host.peds().includes(this.ped);
    if (lost) this.ped = null;
    if (this.kind === 'medic') {
      if (lost && this.medic.state !== 'hospital') this.putPatient(this.target!);
      const e = this.medic.tick(dt, { inCar: this.inCar, atTarget: beside });
      if (e) this.medicEvent(e);
    } else {
      if (lost && this.taxi.state !== 'riding') this.putHail(this.target!);
      if (this.taxi.state === 'seek') { this.wait -= dt; if (this.wait <= 0 && this.inCar) this.findFare(); }
      const e = this.taxi.tick(dt, { inCar: this.inCar, atHail: beside, atDest: beside, driven });
      if (e) this.taxiEvent(e);
      const p = this.ped;
      if (p && (this.taxi.state === 'hail' || this.taxi.state === 'boarding')) {
        const c = car.body.pos;
        if (this.taxi.state === 'hail') { p.holdAt(this.target!.x, this.target!.z, Math.atan2(c.x - p.body.pos.x, -(c.z - p.body.pos.z))); p.script = null; if (this.rng.next() < dt * 0.6) p.react('wave', c); }
        else p.script = { x: c.x, z: c.z, speed: 1.6, face: null };
      }
      if (this.taxi.state === 'riding' && !this.rideSaid && this.taxi.time > this.taxi.par * 0.35) { this.rideSaid = true; this.say(this.fare.who, this.fare.ride); }
    }
    this.mark();
  }

  // ------------------------------------------------------------------ paramedic

  private startRun(level: number): void {
    const spot = this.findKerb(60, 220);
    if (!spot) return;
    this.medic.start(level, this.distTo(spot));
    this.call(spot, level > 1 ? `Level ${level}. ${level} to collect.` : '');
  }

  private call(spot: Place, lead: string): void {
    this.target = spot;
    this.putPatient(spot);
    let i = this.rng.int(0, L.CALLS.length - 1);
    if (i === this.lastCall) i = (i + 1) % L.CALLS.length;
    this.lastCall = i;
    this.say(L.DISPATCH, `${lead}${lead ? ' ' : ''}${fill(L.CALLS[i], 'st', spot.name)}`);
  }

  private clinic(): Place {
    const at = this.car!.body.pos;
    return [...this.o.clinics()].sort((a, b) => hyp(a.x - at.x, a.z - at.z) - hyp(b.x - at.x, b.z - at.z))[0];
  }

  private medicEvent(e: MedicEvent): void {
    if (e.type === 'loading') { this.say(L.PARTNER, 'Stay put. Getting them on the trolley.'); return; }
    if (e.type === 'loaded') {
      this.dropPed();
      if (e.aboard < e.need) {
        const spot = this.findKerb(50, 200);
        if (spot) { this.medic.nextCall(this.distTo(spot)); this.call(spot, this.pick(L.PARTNER_MORE)); return; }
      }
      const c = this.clinic();
      this.target = c;
      this.medic.toHospital(this.distTo(c));
      this.say(L.PARTNER, `${this.pick(L.PARTNER_PICKUP)} Head for ${c.name}.`);
      return;
    }
    if (e.type === 'delivered') {
      this.bag?.add(e.pay);
      this.bag?.giveItem('sj.medic.saved', e.saved);
      this.best('sj.medic.best', e.level);
      this.say(L.PARTNER, this.pick(L.PARTNER_DONE));
      this.missions?.announce(`Level ${e.level} done. +$${e.pay}`, 'good');
      if (e.level >= PERK_LEVEL && this.bag && !this.bag.hasFlag(PERK_FLAG)) { this.bag.setFlag(PERK_FLAG); this.say(L.DISPATCH, L.PERK_LINE); this.missions?.announce('Perk: +20 health, for good.', 'good'); }
      this.target = null;
      const next = e.level + 1;
      this.startRun(next);
      return;
    }
    this.missions?.announce(L.MEDIC_FAILS[e.why], 'bad');
    this.say(L.DISPATCH, L.MEDIC_FAILS[e.why]);
    this.end();
  }

  // ------------------------------------------------------------------ taxi

  private findFare(): void {
    const spot = this.findKerb(35, 130);
    if (!spot) { this.wait = 2; return; }
    this.target = spot;
    let i = this.rng.int(0, L.FARES.length - 1);
    if (i === this.lastFare) i = (i + 1) % L.FARES.length;
    this.lastFare = i; this.fare = L.FARES[i]; this.rideSaid = false;
    this.taxi.hail();
    this.putHail(spot);
    this.missions?.announce(`Fare waiting on ${spot.name}.`, 'info');
  }

  private taxiEvent(e: TaxiEvent): void {
    if (e.type === 'boarded') {
      this.dropPed();
      const from = this.car!.body.pos, list = farPlaces(this.o.places(), from, 150, 650);
      const to = list.length ? this.pick(list) : this.findKerb(150, 400)!;
      const kerb = kerbNear(this.o.graph, to, this.o.crosswalks) ?? to;
      this.target = { name: to.name, x: kerb.x, z: kerb.z };
      this.taxi.ride(this.distTo(this.target));
      this.say(this.fare.who, fill(this.fare.hail, 'to', to.name));
    } else if (e.type === 'paid') {
      this.bag?.add(e.pay);
      this.bag?.giveItem('sj.taxi.fares'); this.bag?.giveItem('sj.taxi.money', e.pay);
      this.best('sj.taxi.chain', e.chain);
      this.say(this.fare.who, this.fare.arrive);
      this.missions?.announce(`Fare $${e.meter} + tip $${e.tip}${e.mult > 1 ? ` x${e.mult}` : ''} = $${e.pay}`, 'good');
      this.letOut();
      this.target = null; this.wait = 3;
    } else if (e.type === 'bailed') { this.say(L.DISPATCH, L.BAILED); this.target = null; this.wait = 4; }
    else if (e.type === 'hailGone') { this.say(L.DISPATCH, L.HAIL_GONE); this.dropPed(); this.target = null; this.wait = 3; }
    else { this.missions?.announce(e.why === 'left' ? L.SHIFT_LEFT : L.SHIFT_IDLE, 'info'); this.end(); }
  }

  // ------------------------------------------------------------------ people

  private distTo(p: Vec2): number { const at = this.car!.body.pos; return hyp(p.x - at.x, p.z - at.z); }

  private findKerb(lo: number, hi: number): Place | null {
    const b = this.car!.body, k = kerbAway(this.o.graph, b.pos, b.heading, lo, hi, this.rng, this.o.crosswalks);
    return k ? { name: this.o.streetAt(k), x: k.x, z: k.z } : null;
  }

  /** an adult from the crowd's own people, put down by name: never one of the young ones, and nothing the player does can hurt them */
  private adult(at: Vec2): Pedestrian | null {
    for (let i = 0; i < 6; i++) {
      const p = this.o.host.add(at, undefined as unknown as string);
      if (p.isMinor) { this.o.host.remove(p); continue; }
      p.regular = true; p.dodge = () => {};
      return p;
    }
    return null;
  }
  private putPatient(at: Vec2): void { this.dropPed(); const p = this.adult(at); if (p) { p.lie(true); this.ped = p; } }
  private putHail(at: Vec2): void { this.dropPed(); const p = this.adult(at); if (p) { p.holdAt(at.x, at.z, 0); this.ped = p; } }
  private dropPed(): void {
    const p = this.ped;
    this.ped = null;
    if (p && this.o.host.peds().includes(p)) this.o.host.remove(p);
  }
  private letOut(): void {
    const car = this.car!, t = this.target!;
    const d = car.doorPos(), p = this.adult({ x: d.x, z: d.z });
    if (!p) return;
    p.holdAt(d.x, d.z, Math.atan2(t.x - d.x, -(t.z - d.z)));
    p.script = { x: t.x, z: t.z, speed: 1.4, face: null };
    this.leaving.push({ p, t: 7 });
  }
  private walkAway(dt: number): void {
    for (let i = this.leaving.length - 1; i >= 0; i--) {
      const l = this.leaving[i];
      if ((l.t -= dt) > 0) continue;
      l.p.script = null; l.p.releaseHold(); l.p.regular = false; l.p.dodge = null;
      this.leaving.splice(i, 1);
    }
  }

  // ------------------------------------------------------------------ screen

  private mark(): void {
    const t = this.active ? this.target : null;
    const hail = this.kind === 'medic' ? this.medic.state !== 'hospital' : this.taxi.state !== 'riding';
    const sig = `${this.active}|${t ? `${t.x},${t.z},${hail}` : ''}`;
    if (sig === this.markerSig || !this.missions) return;
    this.markerSig = sig;
    this.missions.setSideMarkers(t ? [{ id: 'sidejob', kind: 'objective', side: true, x: t.x, z: t.z, radius: hail ? 3 : 5,
      color: this.kind === 'medic' ? '#ff6b5e' : '#ffd23f', label: this.kind === 'medic' ? (hail ? `Patient, ${t.name}` : t.name) : hail ? `Fare, ${t.name}` : t.name }] : [], this.active);
  }

  private keyName(): string { return this.pad ? 'D-pad down' : this.touch ? '' : 'J'; }

  private draw(): void {
    const t = this.target;
    if (this.medic.on) {
      const m = this.medic, out = !this.inCar && m.outFor > 1;
      this.hud.show({
        title: `Paramedic · Level ${m.level}`,
        line: out ? `Get back in the ambulance: ${Math.ceil(20 - m.outFor)} s` : m.state === 'loading' ? 'Loading the patient. Hold still.'
          : m.state === 'hospital' ? `Take them to ${t?.name}` : `Stop beside the patient on ${t?.name}`,
        clock: m.timeLeft, bar: m.aboard > 0 ? m.health : null, barLabel: m.aboard > 0 ? `Patient ${Math.round(m.health)}%` : '',
        foot: `Aboard ${m.aboard} of ${m.need}${this.touch ? '' : ` · ${this.keyName()} ends the shift`}`,
      });
    } else if (this.taxi.on) {
      const x = this.taxi, out = !this.inCar && x.outFor > 1, riding = x.state === 'riding';
      this.hud.show({
        title: 'Taxi · On duty',
        line: out ? `Get back in the cab: ${Math.ceil(15 - x.outFor)} s` : riding ? `Take the ${this.fare.who.toLowerCase()} to ${t?.name}`
          : x.state === 'boarding' ? 'Getting in…' : x.state === 'hail' ? `Pick up the fare on ${t?.name}` : 'Looking for a fare…',
        clock: null, bar: riding ? Math.max(0, 100 * (1 - x.time / x.par)) : null, barLabel: riding ? `Meter $${Math.round(x.meter)} · Tip $${x.tip}` : '',
        foot: `Fares ${x.fares} · $${x.earned} · x${x.mult}${this.touch ? '' : ` · ${this.keyName()} ends the shift`}`,
      });
    } else this.hud.show(null);
    // the pill: offered in the right car when nothing else is on; on a touch screen it also ends the shift
    const free = !this.active && this.inCar && !!this.car && !this.missions?.isActive;
    this.hud.prompt(this.keyName(), free ? (isAmbulance(this.car!) ? 'Start the ambulance shift' : 'Start taking fares') : this.active && this.touch && this.inCar ? 'End the shift' : '');
  }

  private pollPad(): void {
    if (typeof navigator === 'undefined' || !navigator.getGamepads) return;
    let down = false;
    for (const g of navigator.getGamepads()) if (g?.buttons[PAD_BUTTON]?.pressed) down = true;
    if (down && !this.padWas) { this.pad = true; this.touch = false; this.press(); }
    this.padWas = down;
  }

  dispose(): void {
    this.end();
    for (const l of this.leaving) if (this.o.host.peds().includes(l.p)) this.o.host.remove(l.p);
    this.leaving.length = 0;
    for (const off of this.offs) off();
    this.hud.dispose();
    playerPerks.health = 0;
  }
}
