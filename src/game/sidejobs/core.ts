/**
 * SIDEJOBS: the rules of the two side jobs (ambulance and taxi), as plain state machines: no three.js, no DOM, no random numbers.
 * `system.ts` puts people and markers in the world and feeds these what happened.
 */

/** Metres a car must be within, and the speed it must be under, to count as "stopped beside". */
export const STOP_RADIUS = 9;
export const STOP_SPEED = 1.2;

// ---------------------------------------------------------------- how rough the driving is

/** Change of velocity (m/s per second) a passenger takes without complaint. Braking hard in these cars is 12 to 14. */
export const COMFORT = 9.5;

/** Feed it the car's velocity; it returns how much of a jolt the last stretch was (0 when gentle). */
export class DriveFeel {
  private t = 0;
  private vx = 0;
  private vz = 0;
  private have = false;
  update(dt: number, v: { x: number; z: number }): number {
    this.t += dt;
    if (!this.have) { this.have = true; this.vx = v.x; this.vz = v.z; this.t = 0; return 0; }
    if (this.t < 0.1) return 0;
    const a = Math.hypot(v.x - this.vx, v.z - this.vz) / this.t;
    const over = Math.max(0, a - COMFORT) * this.t;
    this.vx = v.x; this.vz = v.z; this.t = 0;
    return over;
  }
  reset(): void { this.have = false; this.t = 0; }
}

// ---------------------------------------------------------------- paramedic

export const LOAD_SECONDS = 3.5;
export const LEAVE_SECONDS = 20;
export const PERK_LEVEL = 5;
export const PERK_HEALTH = 20;
/** patient's health lost per unit of impact above the threshold, and per unit of jolt */
const IMPACT_MIN = 3, IMPACT_COST = 2, JOLT_COST = 5;

/** Seconds a leg of this many metres is worth at this level: less as the levels go up. */
export function legSeconds(metres: number, level: number): number {
  const squeeze = Math.max(0.62, 1 - 0.07 * (level - 1));
  return Math.round((30 + metres / 7) * squeeze);
}

export function medicPay(level: number, health: number): number {
  const base = 50 * level + 10 * level * level;
  return Math.round(base * (0.5 + 0.7 * Math.max(0, Math.min(100, health)) / 100));
}

export type MedicFail = 'time' | 'patient' | 'left';
export type MedicEvent =
  | { type: 'loading' } | { type: 'loaded'; aboard: number; need: number } | { type: 'delivered'; level: number; pay: number; saved: number }
  | { type: 'fail'; why: MedicFail };

export interface LegInput { inCar: boolean; atTarget: boolean }

export class Medic {
  state: 'off' | 'call' | 'loading' | 'hospital' = 'off';
  level = 1;
  aboard = 0;
  timeLeft = 0;
  health = 100;
  outFor = 0;
  private loadFor = 0;

  get need(): number { return this.level; }
  get on(): boolean { return this.state !== 'off'; }

  /** A new run; `metres` to the first patient. */
  start(level: number, metres: number): void {
    this.level = level; this.aboard = 0; this.health = 100; this.outFor = 0; this.loadFor = 0;
    this.timeLeft = legSeconds(metres, level); this.state = 'call';
  }
  /** The next patient of this run, `metres` away. */
  nextCall(metres: number): void { this.timeLeft += legSeconds(metres, this.level); this.state = 'call'; }
  /** All aboard: `metres` to the door. */
  toHospital(metres: number): void { this.timeLeft += legSeconds(metres, this.level); this.state = 'hospital'; }
  stop(): void { this.state = 'off'; }

  /** A crash of this strength (the engine's closing impulse). */
  impact(strength: number): void { if (this.aboard > 0 && strength > IMPACT_MIN) this.health = Math.max(0, this.health - (strength - IMPACT_MIN) * IMPACT_COST); }
  jolt(amount: number): void { if (this.aboard > 0 && amount > 0) this.health = Math.max(0, this.health - amount * JOLT_COST); }

  tick(dt: number, i: LegInput): MedicEvent | null {
    if (this.state === 'off') return null;
    if (i.inCar) this.outFor = 0; else this.outFor += dt;
    if (this.outFor >= LEAVE_SECONDS) return this.fail('left');
    if (this.aboard > 0 && this.health <= 0) return this.fail('patient');
    this.timeLeft -= dt;
    if (this.timeLeft <= 0) { this.timeLeft = 0; return this.fail('time'); }
    if (this.state === 'call') {
      if (i.inCar && i.atTarget) { this.state = 'loading'; this.loadFor = LOAD_SECONDS; return { type: 'loading' }; }
    } else if (this.state === 'loading') {
      if (!i.inCar || !i.atTarget) { this.state = 'call'; return null; }   // pulled away: the trolley goes back, try again
      this.loadFor -= dt;
      if (this.loadFor <= 0) { this.aboard++; this.state = 'call'; return { type: 'loaded', aboard: this.aboard, need: this.need }; }
    } else if (this.state === 'hospital' && i.inCar && i.atTarget) {
      this.state = 'off';
      return { type: 'delivered', level: this.level, pay: medicPay(this.level, this.health), saved: this.aboard };
    }
    return null;
  }

  private fail(why: MedicFail): MedicEvent { this.state = 'off'; return { type: 'fail', why }; }
}

// ---------------------------------------------------------------- taxi

export const BOARD_SECONDS = 1.5;
export const HAIL_PATIENCE = 75;
export const CAB_LEAVE_SECONDS = 15;
export const FLAG_FALL = 3;
export const PER_METRE = 0.03;

export const multiplier = (chain: number): number => Math.min(3, 1 + 0.25 * Math.max(0, chain - 1));
/** seconds a ride of this many metres "should" take */
export const parSeconds = (metres: number): number => Math.round(10 + metres / 9);

export type TaxiEvent =
  | { type: 'boarded' } | { type: 'paid'; meter: number; tip: number; mult: number; pay: number; chain: number }
  | { type: 'bailed' } | { type: 'hailGone' } | { type: 'over'; why: 'left' | 'idle' };

export interface TaxiInput { inCar: boolean; atHail: boolean; atDest: boolean; /** metres driven this tick */ driven: number }

export class TaxiShift {
  state: 'off' | 'seek' | 'hail' | 'boarding' | 'riding' = 'off';
  chain = 0;
  earned = 0;
  fares = 0;
  meter = FLAG_FALL;
  /** the fare's own metre count, and what it "should" cost, which the tip is a share of */
  par = 0;
  time = 0;
  penalty = 0;
  outFor = 0;
  private waited = 0;
  private misses = 0;
  private boardFor = 0;
  private parMoney = 0;

  get on(): boolean { return this.state !== 'off'; }
  start(): void { this.state = 'seek'; this.chain = 0; this.earned = 0; this.fares = 0; this.outFor = 0; this.misses = 0; }
  stop(): void { this.state = 'off'; }
  /** somebody is at the kerb with a hand up */
  hail(): void { this.state = 'hail'; this.waited = 0; }
  /** the passenger is in: `metres` to the place, by road as the crow would have it */
  ride(metres: number): void {
    this.state = 'riding'; this.meter = FLAG_FALL; this.time = 0; this.penalty = 0; this.par = parSeconds(metres);
    this.parMoney = FLAG_FALL + metres * PER_METRE;
  }

  /** the tip as it stands: half the fare to start with, up to as much again for being quick, less for every fright */
  get tip(): number {
    const quick = Math.max(0, Math.min(1, 1 - this.time / this.par));
    return Math.max(0, Math.round(this.parMoney * Math.max(0, 0.45 + 0.6 * quick - this.penalty)));
  }
  get mult(): number { return multiplier(this.chain + 1); }

  impact(strength: number): void { if (this.state === 'riding' && strength > 3) this.penalty += Math.min(0.35, 0.06 + (strength - 3) * 0.02); }
  jolt(amount: number): void { if (this.state === 'riding' && amount > 0) this.penalty += amount * 0.025; }
  redLight(): void { if (this.state === 'riding') this.penalty += 0.12; }

  tick(dt: number, i: TaxiInput): TaxiEvent | null {
    if (this.state === 'off') return null;
    if (i.inCar) this.outFor = 0; else this.outFor += dt;
    if (this.outFor >= CAB_LEAVE_SECONDS) return this.over('left');
    if (this.state === 'hail') {
      this.waited += dt;
      if (i.inCar && i.atHail) { this.state = 'boarding'; this.boardFor = BOARD_SECONDS; this.misses = 0; return null; }
      if (this.waited >= HAIL_PATIENCE) {
        this.chain = 0;
        if (++this.misses >= 2) return this.over('idle');
        this.state = 'seek'; return { type: 'hailGone' };
      }
    } else if (this.state === 'boarding') {
      if (!i.inCar || !i.atHail) { this.state = 'hail'; return null; }
      this.boardFor -= dt;
      if (this.boardFor <= 0) return { type: 'boarded' };
    } else if (this.state === 'riding') {
      this.time += dt;
      this.meter += Math.max(0, i.driven) * PER_METRE;
      if (this.time > this.par * 3 + 30) { this.chain = 0; this.state = 'seek'; return { type: 'bailed' }; }
      if (i.inCar && i.atDest) {
        const meter = Math.round(Math.min(this.meter, this.parMoney * 1.3)), tip = this.tip, mult = this.mult;   // no profit in driving round the block
        const pay = Math.round((meter + tip) * mult);
        this.chain++; this.fares++; this.earned += pay; this.state = 'seek';
        return { type: 'paid', meter, tip, mult, pay, chain: this.chain };
      }
    }
    return null;
  }

  private over(why: 'left' | 'idle'): TaxiEvent { this.state = 'off'; return { type: 'over', why }; }
}
