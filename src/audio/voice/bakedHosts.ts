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
  readonly renderSpeed?: number;
  /** Chatterbox settings, as in the sample the owner heard. */
  readonly exaggeration?: number;
  readonly cfgWeight?: number;
  readonly lang?: string;
  /** Bank file name (public/voice/banks/<bank>.mp3). */
  readonly bank: string;
}

/** Recorded clips ship with the hosted and native builds only; in the single-file build (no pack) this is false and the data below is dropped. */
export const HOSTED = import.meta.env?.VITE_HOSTED === '1';

export const BAKED_HOSTS: Readonly<Record<string, BakedHost>> = !HOSTED ? {} : {
  buck: { id: 'buck', pack: 'cb:buck', engine: 'chatterbox', exaggeration: 0.45, cfgWeight: 0.4, bank: 'talk-buck' },
  abernathy: { id: 'abernathy', pack: 'blend:abernathy', engine: 'kokoro', blend: [['bm_fable', 0.6], ['bm_lewis', 0.4]], renderSpeed: 0.88, lang: 'en-gb', bank: 'talk-abernathy' },
  candace: { id: 'candace', pack: 'af_alloy', engine: 'kokoro', kokoroVoice: 'af_alloy', renderSpeed: 1.08, lang: 'en-us', bank: 'talk-candace' },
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
