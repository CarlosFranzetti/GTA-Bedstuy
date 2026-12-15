/**
 * VOICEBAKE: the three talk hosts whose lines are recorded (not the Kokoro preset in cast.ts) and played from the pack.
 * Owner's choice of 29 Nov: Buck Mercer = Chatterbox's built-in voice (no reference recording), Mr. Abernathy = a blend of
 * two Kokoro presets, Candace Prowse = her current Kokoro preset. Pure data, no audio.
 *
 * `pack` is the voice name in the clip key, so these clips never collide with another cast member who shares the Kokoro
 * preset (Gerald and Trent also use bm_lewis). `renderSpeed` is the Kokoro speed the sample used (Chatterbox has none).
 * Their sentences are kept whole (no phrase splitting): the voice was chosen reading whole sentences.
 */
export interface BakedHost {
  readonly id: string;
  /** Voice name used in the pack's clip key. */
  readonly pack: string;
  readonly engine: 'chatterbox' | 'kokoro';
  /** Kokoro voice or blend of presets with weights (kokoro only). */
  readonly blend?: ReadonlyArray<readonly [string, number]>;
  readonly kokoroVoice?: string;
  /** Kokoro speed the clips are recorded at, for a sentence the prosody plan leaves at the cast speed (others scale with it). */
  readonly renderSpeed?: number;
  /** Chatterbox settings, as in the sample the owner heard. */
  readonly exaggeration?: number;
  readonly cfgWeight?: number;
  readonly lang?: string;
  /** Accent by phoneme rules (scripts/voice/accent-rules.py): the English sentence is phonemised, the rule set applied, and the foreign-language preset reads the phonemes. */
  readonly phon?: { readonly rule: 'ru' | 'es' | 'es-pr' | 'es-spain'; readonly level: 1 | 2 };
  /** Pitch lift in semitones with formants kept (ffmpeg rubberband), applied to the dry clip before loudness. */
  readonly liftSemitones?: number;
  /** Bank file name (public/voice/banks/<bank>.mp3). */
  readonly bank: string;
}

/** Recorded clips ship with the hosted and native builds only; in the single-file build (no pack) this is false and the data below is dropped. */
export const HOSTED = import.meta.env?.VITE_HOSTED === '1';

const k = (id: string, blend: ReadonlyArray<readonly [string, number]>, renderSpeed: number, lang = 'en-us', extra: Partial<BakedHost> = {}): BakedHost =>
  ({ id, pack: `vp:${id}`, engine: 'kokoro', blend, renderSpeed, lang, bank: `talk-${id}`, ...extra });

/**
 * VOICEPICK (15 Dec 2026): the owner said "You pick for me". Thirteen hosts whose lines reach the game through SpeechPlayer (the bundled shows,
 * ads and extra shows) are recorded; each recipe is the pick made by measurement in docs/swarm/tasks/VOICEPICK.md (table of numbers and reasons).
 * Candace C4, Buck B1, Abernathy A2 (VOICETUNE retakes); Lorraine, Trent, Dana, Noelle, Juniper, Declan the "blend" option, Garrett the preset
 * (HOSTSAMPLES); Boards (Russian), Marisol (Puerto Rican) and Rico (Spaniard) by phoneme rules on a foreign preset (ACCENTS2).
 */
export const BAKED_HOSTS: Readonly<Record<string, BakedHost>> = !HOSTED ? {} : {
  buck: k('buck', [['am_onyx', 1]], 1.0),
  candace: k('candace', [['af_bella', 0.4], ['af_heart', 0.4], ['af_sarah', 0.2]], 1.0, 'en-us', { liftSemitones: 0.5 }),
  abernathy: k('abernathy', [['am_onyx', 0.45], ['am_adam', 0.4], ['bm_lewis', 0.15]], 0.88),
  lorraine: k('lorraine', [['af_bella', 0.5], ['af_river', 0.3], ['af_sarah', 0.2]], 0.94),
  trent: k('trent', [['am_michael', 0.5], ['am_adam', 0.3], ['bm_george', 0.2]], 1.1),
  dana: k('dana', [['af_sarah', 0.5], ['af_nova', 0.3], ['bf_emma', 0.2]], 1.02),
  noelle: k('noelle', [['af_heart', 0.5], ['af_jessica', 0.3], ['bf_lily', 0.2]], 0.98),
  juniper: k('juniper', [['af_heart', 0.45], ['af_aoede', 0.35], ['af_sky', 0.2]], 0.94),
  declan: k('declan', [['am_echo', 0.5], ['am_eric', 0.3], ['am_puck', 0.2]], 1.04),
  garrett: k('garrett', [['am_eric', 1]], 1.0),
  boards: k('boards', [['am_liam', 1]], 1.0, 'en-us', { phon: { rule: 'ru', level: 1 } }),
  marisol: k('marisol', [['ef_dora', 1]], 1.04, 'en-us', { phon: { rule: 'es-pr', level: 2 } }),
  rico: k('rico', [['em_alex', 1]], 1.0, 'en-us', { phon: { rule: 'es-spain', level: 2 } }),
};

/**
 * CARFINISH (30 Nov): THE SWITCH. The owner listened to the three recorded hosts and asked for all three voices to be changed; he has not
 * picked from the retakes yet. While this is false the game behaves for Buck, Abernathy and Candace exactly as before VOICEBAKE: no talk
 * manifest and no talk bank is ever fetched, their sentences are split and keyed as everyone else's, tuneFor gives them their old pitch
 * offset, and a segment with a line the pack lacks is spoken whole by one browser voice. Turn it on only when he has picked, the hosts are
 * re-recorded and he has said yes. The bake scripts and their plan (hostPlan.ts) ignore the switch.
 */
export const BAKED_HOSTS_ON = false;

const ACTIVE = HOSTED && BAKED_HOSTS_ON;
export const isBakedHost = (id: string): boolean => ACTIVE && Object.prototype.hasOwnProperty.call(BAKED_HOSTS, id);
/** The voice name in the pack's clip key for a cast member (its own Kokoro preset unless it is one of the three, with the switch on). */
export const packVoiceFor = (id: string, voice: string): string => (ACTIVE && BAKED_HOSTS[id]?.pack) || voice;
/** Same, for the bake plan only: the recorded name whatever the switch says. */
export const packVoiceForBake = (id: string, voice: string): string => (HOSTED && BAKED_HOSTS[id]?.pack) || voice;
