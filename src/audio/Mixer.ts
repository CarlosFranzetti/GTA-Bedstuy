/**
 * Player volume mixer: five 0..100% sliders (Master, Radio and music, Effects, Voices, Ambience), saved between sessions.
 * The slider value is the position (0..1); the gain applied to the audio is the perceptual taper of that position
 * (squared: even steps feel even, and the bottom of the slider is gentle). AudioSystem applies the values to its buses.
 */
export type MixKey = 'master' | 'radio' | 'sfx' | 'voices' | 'ambience' | 'engine';
export const MIX_KEYS: readonly MixKey[] = ['master', 'radio', 'sfx', 'voices', 'ambience', 'engine'];
export const MIX_LABELS: Record<MixKey, string> = { master: 'Master Volume', radio: 'Radio and Music', sfx: 'Sound Effects', voices: 'Voices', ambience: 'Ambience', engine: 'Engine Sound' };
export const MIX_DESC: Record<MixKey, string> = {
  master: 'Volume of everything in the game.',
  radio: 'Radio stations, SoundCloud, live streams, your tracks and the title and loading music.',
  sfx: 'Engines, horns, tyres, doors, impacts, footsteps and trains.',
  voices: 'Radio hosts, talk radio, pedestrians and story lines.',
  ambience: 'The city bed, birds, crickets and rain.',
  engine: 'Your engine and the engines of other cars (on top of Sound Effects). Off removes engine sound altogether; tyres, horns, crashes and doors stay.',
};
export const MIX_KEY = 'wbsy.mixer';
const LEGACY_KEY = 'gta-bedstuy.settings.v1';

/** Slider position 0..1 to linear gain. */
/**
 * AUDIOFIX (22 Nov): the engine bus at its default position (100%) sits at 0.55 of the level it had before, which is 45 percent lower
 * (-5.2 dB). The slider position goes through the same taper as the others and multiplies this.
 */
export const ENGINE_BUS_DEFAULT = 0.33;
/**
 * SOUNDS (1 Dec): "the engine and ambience sounds are too loud". Bus REFERENCE levels, not slider meaning: a saved slider position still
 * goes through the same taper and multiplies these. The engine bus went 0.55 -> 0.33 (-4.4 dB; with the lower idle floor in engineModel the
 * cruise level is 6 dB under the 22 Nov mix and idle about 8 dB), and the ambience bus (city hum, traffic wash, weather, interiors) sits at 0.45 (-6.9 dB).
 */
export const AMBIENCE_BUS_DEFAULT = 0.45;
/** Linear gain of the ambience bus for a slider position. */
export const ambienceBusGain = (pos: number): number => AMBIENCE_BUS_DEFAULT * taper(pos);
/** Linear gain of the engine bus for a slider position. 0 = Engine sound off. */
export const engineBusGain = (pos: number): number => ENGINE_BUS_DEFAULT * taper(pos);

export const taper = (v: number): number => { const x = Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : 0; return x * x; };

type Store = Pick<Storage, 'getItem' | 'setItem'>;
const defaultStore = (): Store | null => { try { return typeof localStorage !== 'undefined' ? localStorage : null; } catch { return null; } };

/** Saved slider positions (null when nothing is stored or storage is blocked). Lets the loading and title music follow Radio and music. */
export function storedMix(store: Store | null = defaultStore()): Partial<Record<MixKey, number>> {
  const out: Partial<Record<MixKey, number>> = {};
  try {
    const o = JSON.parse(store?.getItem(MIX_KEY) ?? 'null') as Record<string, unknown> | null;
    if (o && typeof o === 'object') for (const k of MIX_KEYS) { const v = o[k]; if (typeof v === 'number' && Number.isFinite(v)) out[k] = Math.min(1, Math.max(0, v)); }
  } catch { /* corrupt or blocked: defaults */ }
  return out;
}

/** Linear gain of master x radio from storage (1 when nothing is saved). */
export const storedMusicGain = (store?: Store | null): number => { const m = storedMix(store); return taper(m.master ?? 1) * taper(m.radio ?? 1); };

export class Mixer {
  private v: Record<MixKey, number> = { master: 1, radio: 1, sfx: 1, voices: 1, ambience: 1, engine: 1 };
  private readonly subs = new Set<(k: MixKey) => void>();

  constructor(private readonly store: Store | null = defaultStore()) {
    Object.assign(this.v, storedMix(store));
    // One-time migration: the menu used to save linear Master and Radio gains; the same loudness is sqrt through the taper.
    try {
      if (store && store.getItem(MIX_KEY) === null) {
        const o = JSON.parse(store.getItem(LEGACY_KEY) ?? 'null') as Record<string, unknown> | null;
        for (const k of ['master', 'radio'] as const) { const g = o?.[k]; if (typeof g === 'number' && Number.isFinite(g)) this.v[k] = Math.sqrt(Math.min(1, Math.max(0, g))); }
        if (o && (typeof o.master === 'number' || typeof o.radio === 'number')) store.setItem(MIX_KEY, JSON.stringify(this.v));
      }
    } catch { /* no migration */ }
  }

  /** Slider position 0..1. */
  get(k: MixKey): number { return this.v[k]; }
  /** Linear gain for the audio graph (tapered). */
  gain(k: MixKey): number { return taper(this.v[k]); }
  /** Utterance and element volume for sounds outside the graph: master x group. */
  level(k: MixKey): number { return taper(this.v.master) * (k === 'master' ? 1 : taper(this.v[k])); }

  set(k: MixKey, pos: number): void {
    const x = Number.isFinite(pos) ? Math.min(1, Math.max(0, pos)) : 0;
    if (x === this.v[k]) return;
    this.v[k] = x;
    try { this.store?.setItem(MIX_KEY, JSON.stringify(this.v)); } catch { /* private mode: keep in memory */ }
    this.subs.forEach((f) => f(k));
  }

  reset(): void { for (const k of MIX_KEYS) this.set(k, 1); }
  onChange(fn: (k: MixKey) => void): () => void { this.subs.add(fn); return () => { this.subs.delete(fn); }; }
}
