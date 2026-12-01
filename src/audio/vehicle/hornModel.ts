/** Horn and siren specs per vehicle type (pure data; nodes.ts plays them). */
import type { VehicleType } from '@/world/types';

/** car: two-reed pair a third apart. truck: a deeper pair (bus and delivery trucks). air: three-note air horn (the big rigs). cab: friendly double tap. beep: thin single note. weak: a tired old pair. */
export type HornKind = 'car' | 'cab' | 'air' | 'truck' | 'beep' | 'siren' | 'weak';
export interface HornSpec {
  kind: HornKind;
  /** root Hz and the other tones as ratios to the root: minor third 1.189, major third 1.26, fourth 1.335 */
  root: number; ratios: number[];
  wave: OscillatorType; lp: number; atk: number; rel: number; gain: number;
  /** siren modes this vehicle cycles through with each press */
  modes?: SirenMode[];
  /** backup beeper while reversing */
  beeper?: boolean;
}
export type SirenMode = 'wail' | 'yelp' | 'whoop' | 'hilo' | 'parody';

const m3 = 1.189, M3 = 1.26, P4 = 1.335;

type Cars2Horn = 'wagon' | 'bigsuv' | 'minitruck' | 'panelvan' | 'taxivan' | 'limo' | 'classic' | 'donk' | 'copsuv' | 'convertible' | 'stepvan' | 'icecream'
  | 'hearse' | 'livery' | 'schoolbus' | 'towtruck' | 'flatbed' | 'foodtruck' | 'sweeper' | 'bucket';
const BASE_HORNS: Record<Exclude<VehicleType, Cars2Horn>, HornSpec> = {
  sedan:     { kind: 'car',   root: 415, ratios: [1, M3],        wave: 'square',   lp: 2600, atk: 0.012, rel: 0.09, gain: 1 },
  suv:       { kind: 'car',   root: 351, ratios: [1, m3],        wave: 'square',   lp: 2200, atk: 0.015, rel: 0.1,  gain: 1 },
  cab:       { kind: 'cab',   root: 430, ratios: [1, P4],        wave: 'sawtooth', lp: 3000, atk: 0.008, rel: 0.06, gain: 1.1 },
  cop:       { kind: 'siren', root: 400, ratios: [1, M3],        wave: 'square',   lp: 2600, atk: 0.01,  rel: 0.1,  gain: 1, modes: ['wail', 'whoop', 'yelp'] },
  boxtruck:  { kind: 'air',   root: 274, ratios: [1, 1.26, 1.5], wave: 'sawtooth', lp: 1500, atk: 0.06,  rel: 0.3,  gain: 1.1 },
  cargovan:  { kind: 'car',   root: 399, ratios: [1, P4],        wave: 'sawtooth', lp: 2000, atk: 0.02,  rel: 0.12, gain: 1 },
  hatch:     { kind: 'beep',  root: 458, ratios: [1],            wave: 'square',   lp: 3200, atk: 0.005, rel: 0.04, gain: 0.8 },
  beater:    { kind: 'weak',  root: 374, ratios: [1, m3],        wave: 'sawtooth', lp: 1400, atk: 0.03,  rel: 0.2,  gain: 0.75 },
  bus:       { kind: 'truck', root: 185, ratios: [1, 1.26],      wave: 'sawtooth', lp: 1500, atk: 0.03,  rel: 0.22, gain: 1.15 },
  pickup:    { kind: 'car',   root: 291, ratios: [1, M3],        wave: 'square',   lp: 1800, atk: 0.02,  rel: 0.12, gain: 1.1 },
  crossover: { kind: 'car',   root: 430, ratios: [1, m3],        wave: 'square',   lp: 3000, atk: 0.01,  rel: 0.08, gain: 0.95 },
  minivan:   { kind: 'car',   root: 523, ratios: [1, P4],        wave: 'triangle', lp: 3400, atk: 0.015, rel: 0.08, gain: 1.1 },
  luxury:    { kind: 'car',   root: 330, ratios: [1, P4],        wave: 'triangle', lp: 1500, atk: 0.04,  rel: 0.2,  gain: 1 },
  towncar:   { kind: 'car',   root: 208, ratios: [1, P4, 1.68],  wave: 'sawtooth', lp: 1700, atk: 0.03,  rel: 0.18, gain: 1 },
  pony:      { kind: 'car',   root: 399, ratios: [1, M3],        wave: 'sawtooth', lp: 4200, atk: 0.006, rel: 0.07, gain: 1.15 },
  garbage:   { kind: 'truck', root: 220, ratios: [1, P4],        wave: 'sawtooth', lp: 1200, atk: 0.04,  rel: 0.26, gain: 1.15, beeper: true },
  ambulance: { kind: 'siren', root: 660, ratios: [1],            wave: 'square',   lp: 2800, atk: 0.02,  rel: 0.12, gain: 1, modes: ['wail', 'yelp', 'hilo', 'parody'] },
  coupe911:  { kind: 'car',   root: 515, ratios: [1, M3],        wave: 'square',   lp: 3800, atk: 0.008, rel: 0.06, gain: 1 },
  exotic:    { kind: 'car',   root: 584, ratios: [1, P4],        wave: 'sawtooth', lp: 5200, atk: 0.005, rel: 0.05, gain: 0.95 },
  jdmcoupe:  { kind: 'beep',  root: 554, ratios: [1, 1.5],       wave: 'square',   lp: 4800, atk: 0.005, rel: 0.04, gain: 0.8 },
  hothatch:  { kind: 'beep',  root: 483, ratios: [1],            wave: 'sawtooth', lp: 3600, atk: 0.005, rel: 0.05, gain: 0.85 },
  muscle:    { kind: 'car',   root: 230, ratios: [1, M3],        wave: 'sawtooth', lp: 2400, atk: 0.012, rel: 0.1,  gain: 1.2 },
  wedgetruck: { kind: 'car',  root: 291, ratios: [1, 1.414],     wave: 'square',   lp: 1500, atk: 0.01,  rel: 0.1,  gain: 1 },
  evsedan:   { kind: 'car',   root: 622, ratios: [1, P4],        wave: 'triangle', lp: 2500, atk: 0.03,  rel: 0.15, gain: 0.9 },
  dollarvan: { kind: 'car',   root: 291, ratios: [1, 1.13],      wave: 'square',   lp: 2400, atk: 0.01,  rel: 0.07, gain: 1 },
};

/** CARS2: horns borrowed from the nearest class, pitched to the vehicle (big and old cars lower, small ones higher). */
export const HORNS: Record<VehicleType, HornSpec> = {
  ...BASE_HORNS,
  wagon: { ...BASE_HORNS.sedan, root: 405 },
  bigsuv: { ...BASE_HORNS.suv, root: 335 },
  minitruck: { ...BASE_HORNS.hatch, kind: 'car', root: 400, gain: 0.9 },
  panelvan: { ...BASE_HORNS.cargovan, root: 386 },
  taxivan: { ...BASE_HORNS.cab, root: 442 },
  limo: { ...BASE_HORNS.towncar, root: 185 },
  classic: { ...BASE_HORNS.towncar, root: 225, wave: 'square', lp: 1900 },
  donk: { ...BASE_HORNS.towncar, root: 175, wave: 'square', lp: 1600, gain: 1.15 },
  copsuv: { ...BASE_HORNS.cop, root: 380 },
  convertible: { ...BASE_HORNS.pony, root: 415, lp: 3600 },
  stepvan: { ...BASE_HORNS.bus, root: 233, ratios: [1, M3], lp: 1700, gain: 1.1 },
  icecream: { ...BASE_HORNS.bus, root: 262, ratios: [1, M3], lp: 2000, gain: 1.05 },
  // CARS4: the hearse and livery car are quiet and low, the school bus is the bus horn, the work trucks are air horns of different size
  hearse: { ...BASE_HORNS.towncar, root: 196, lp: 1400, gain: 0.9 },
  livery: { ...BASE_HORNS.cab, kind: 'car', root: 392, wave: 'square', lp: 2400 },
  schoolbus: { ...BASE_HORNS.bus, root: 196, ratios: [1, m3], lp: 1300 },
  towtruck: { ...BASE_HORNS.boxtruck, root: 268 },
  flatbed: { ...BASE_HORNS.boxtruck, root: 258 },
  foodtruck: { ...BASE_HORNS.bus, root: 247, ratios: [1, P4], lp: 1600 },
  sweeper: { ...BASE_HORNS.garbage, root: 235, beeper: false },
  bucket: { ...BASE_HORNS.boxtruck, root: 248 },
};

export function hornFor(type: string | null | undefined): HornSpec {
  return (HORNS as Record<string, HornSpec | undefined>)[type ?? ''] ?? HORNS.sedan;
}

/** Tone frequencies (Hz) of a horn; the rare novelty variant is handled by nodes.ts. */
export const hornTones = (h: HornSpec): number[] => h.ratios.map((r) => h.root * r);

/** Instantaneous siren pitch in Hz at time t seconds since the siren started. */
/** Duration (s) of the pitch path scheduled for a siren; a held siren keeps sweeping this long (the handle releases at the button). */
export const SIREN_SPAN = 45;

/** Beating pair spread (cents) for the twin discs of a car horn, and the air-horn start flatness. */
export const HORN_BEAT_CENTS = 5;
export const AIR_BEND = 0.96;

export function sirenHz(mode: SirenMode, t: number): number {
  const ph = (p: number) => ((t / p) % 1 + 1) % 1;
  switch (mode) {
    case 'wail': { const x = ph(3.4); return 620 * 2 ** (1.15 * (x < 0.5 ? x * 2 : 2 - x * 2)); }
    case 'yelp': { const x = ph(0.26); return 620 * 2 ** (1.15 * (x < 0.5 ? x * 2 : 2 - x * 2)); }
    case 'whoop': { const x = ph(0.7); return x < 0.45 ? 380 * 2 ** (2 * (x / 0.45)) : 0; }
    case 'hilo': return ph(0.9) < 0.5 ? 660 : 880;
    case 'parody': return ph(1.2) < 0.34 ? 523 : ph(1.2) < 0.67 ? 659 : 784;
  }
}

/**
 * Whether the siren's on/off gate is open `sec` seconds into the siren (only the whoop has a gap, written as one gain step every 0.04 s).
 * A release has to ramp down from what the gate is doing, not from the open level, or it reopens a closed gate with a click.
 */
export const sirenGateOpen = (mode: SirenMode, sec: number): boolean => mode !== 'whoop' || sirenHz(mode, Math.floor(Math.max(0, sec) / 0.04) * 0.04) > 0;

/** Mode used on the nth press of a siren vehicle's horn. */
export const sirenModeFor = (h: HornSpec, press: number): SirenMode => {
  const m = h.modes ?? ['wail'];
  return m[((press % m.length) + m.length) % m.length];
};

/** Rate limit for AI honks: min gap per car, and a cap on honks in a rolling window across the street. */
export class HonkLimiter {
  private last = new Map<string, number>();
  private recent: number[] = [];
  constructor(private readonly gap = 2.5, private readonly cap = 3, private readonly window = 2) {}
  allow(id: string, now: number): boolean {
    this.recent = this.recent.filter((t) => now - t < this.window);
    if (this.recent.length >= this.cap) return false;
    if (now - (this.last.get(id) ?? -1e9) < this.gap) return false;
    this.last.set(id, now);
    this.recent.push(now);
    if (this.last.size > 64) for (const [k, t] of this.last) if (now - t > 30) this.last.delete(k);
    return true;
  }
}
