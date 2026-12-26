// RADIOAIR (15 Dec): the announcer is heard WITH the station's audio: it waits for the station to be audibly playing, ducks the music
// by about 11 dB with a short ramp when its first sound starts, releases it, never cuts another voice off, and asks again when the
// device has no voice yet. Fake speech, fake voice hub, fake stations: nothing here is heard.
import { describe, it, expect } from 'vitest';
import {
  Announcer, ANNOUNCER_DUCK, ANNOUNCER_DJ_DUCK, ANNOUNCER_JINGLE_DELAY_S, ANNOUNCER_WAIT_MAX_S, type AnnouncerEnv, type BroadcastContext,
} from '@/audio/announcer/Announcer';
import { LiveHost, LIVE_HOST_DUCK, LIVE_HOST_JINGLE_DELAY_S, LIVE_HOST_WAIT_MAX_S } from '@/audio/announcer/LiveHost';
import { scStationDef } from '@/audio/radio';
import type { SpeechLike, UtteranceLike, VoiceLike } from '@/audio/talk/TalkPlayer';
import type { VoiceHub } from '@/audio/voice/VoiceHub';
import type { PlayCallbacks, PlayHandle, ResolvedLine } from '@/audio/voice/SpeechPlayer';

const VOICES: VoiceLike[] = [{ name: 'Daniel', lang: 'en-GB', localService: true }, { name: 'Samantha', lang: 'en-US', localService: true }];
class FakeSpeech implements SpeechLike {
  spoken: UtteranceLike[] = [];
  speak(u: UtteranceLike) { this.spoken.push(u); }
  cancel() { /* */ }
  pause() { /* */ }
  resume() { /* */ }
  getVoices() { return VOICES; }
  finish() { this.spoken[this.spoken.length - 1]?.onend?.(); }
}
const mkUtt = (text: string): UtteranceLike => ({ text, voice: null, pitch: 1, rate: 1, volume: 1, lang: '', onend: null, onerror: null });
const ctx: BroadcastContext = { hour: 12, weather: 'dry', rain: 0, street: 'Throop Ave' };
const house = scStationDef('bkhouse')!;

function rig(over: Partial<AnnouncerEnv> = {}) {
  const speech = new FakeSpeech();
  const ducks: number[] = [];
  const state = { ready: true, busy: false };
  const env: AnnouncerEnv = {
    speech, makeUtterance: mkUtt, volume: () => 1, setDuck: (l) => ducks.push(l), talkBusy: () => false, context: () => ctx, random: () => 0.5,
    ready: () => state.ready, voiceBusy: () => state.busy, ...over,
  };
  return { a: new Announcer(env), speech, ducks, state };
}
const run = (a: { update(dt: number): void }, s: number, step = 0.5) => { for (let t = 0; t < s - 1e-9; t += step) a.update(step); };

describe('the announcer waits for the station to play', () => {
  it('says nothing over a station that is still loading, then speaks once it plays (jingle delay counts from then)', () => {
    const r = rig();
    r.state.ready = false;
    r.a.tuneIn(house);
    run(r.a, 20);
    expect(r.speech.spoken).toHaveLength(0);
    expect(r.a.hasPending).toBe(true);
    expect(r.ducks.every((d) => d === 1)).toBe(true);
    r.state.ready = true;
    run(r.a, ANNOUNCER_JINGLE_DELAY_S - 0.6);
    expect(r.speech.spoken).toHaveLength(0);
    run(r.a, 1.5);
    expect(r.speech.spoken.length).toBeGreaterThan(0);
  });

  it('drops the line when the station never starts, rather than talking over silence later', () => {
    const r = rig();
    r.state.ready = false;
    r.a.tuneIn(house);
    run(r.a, ANNOUNCER_WAIT_MAX_S + 5, 1);
    expect(r.a.hasPending).toBe(false);
    r.state.ready = true;
    run(r.a, 5);
    expect(r.speech.spoken).toHaveLength(0);
  });

  it('does not speak the next set intro while the next set has not started playing', () => {
    const r = rig();
    r.a.tuneIn(house);
    run(r.a, 6.2);
    for (let i = 0; i < 8 && r.a.speaking; i++) r.speech.finish();
    r.state.ready = false; // the set ended; the next one is loading
    const before = r.speech.spoken.length;
    expect(r.a.betweenSets({ title: 'Old set', dj: 'A' }, { title: 'New set', dj: 'B' })).toBe(true);
    run(r.a, 10);
    expect(r.speech.spoken.length).toBe(before);
    r.state.ready = true;
    run(r.a, 6.2);
    expect(r.speech.spoken.length).toBeGreaterThan(before);
  });

  it('does not name the DJ while the station is not playing', () => {
    const r = rig();
    r.a.tuneIn(house);
    run(r.a, 6.2);
    for (let i = 0; i < 8 && r.a.speaking; i++) r.speech.finish();
    r.state.ready = false;
    expect(r.a.djMention('You are listening to Test DJ.')).toBe(false);
    r.state.ready = true;
    expect(r.a.djMention('You are listening to Test DJ.')).toBe(true);
  });

  it('waits while another voice owns the speech player instead of cutting it off', () => {
    const r = rig();
    r.state.busy = true;
    r.a.tuneIn(house);
    run(r.a, 10);
    expect(r.speech.spoken).toHaveLength(0);
    expect(r.a.djMention('You are listening to Test DJ.')).toBe(false);
    r.state.busy = false;
    run(r.a, 1);
    expect(r.speech.spoken.length).toBeGreaterThan(0);
  });
});

describe('the duck', () => {
  it('is about 11 dB (10 to 12), ramps in and out in steps, and returns to exactly 1', () => {
    const r = rig();
    r.a.tuneIn(house);
    run(r.a, 5);
    run(r.a, 0.5, 0.05);
    expect(r.a.duckLevel).toBe(ANNOUNCER_DUCK);
    const db = 20 * Math.log10(ANNOUNCER_DUCK);
    expect(db).toBeLessThan(-10);
    expect(db).toBeGreaterThan(-12);
    const down = r.ducks.filter((d) => d < 1);
    expect(down.length).toBeGreaterThanOrEqual(3); // steps, not one jump
    for (let i = 0; i < 8 && r.a.speaking; i++) r.speech.finish();
    run(r.a, 1, 0.05);
    expect(r.a.duckLevel).toBe(1);
    expect(r.ducks.at(-1)).toBe(1);
    // never below the target, never an out-of-range level
    expect(Math.min(...r.ducks)).toBeGreaterThanOrEqual(ANNOUNCER_DUCK - 1e-9);
    expect(Math.max(...r.ducks)).toBeLessThanOrEqual(1);
  });

  it('naming the DJ ducks about 10 dB: lighter than a full announcement, still inside 10 to 12 dB of the brief', () => {
    expect(ANNOUNCER_DJ_DUCK).toBeGreaterThan(ANNOUNCER_DUCK);
    const db = 20 * Math.log10(ANNOUNCER_DJ_DUCK);
    expect(db).toBeLessThanOrEqual(-10);
    expect(db).toBeGreaterThan(-12);
    expect(20 * Math.log10(LIVE_HOST_DUCK)).toBeLessThan(-10);
    expect(20 * Math.log10(LIVE_HOST_DUCK)).toBeGreaterThan(-12);
  });

  it('with the voice hub the music is ducked when the first sound starts, not when the line is queued', () => {
    let cb: PlayCallbacks = {};
    const played: ResolvedLine[][] = [];
    const hub = {
      canSpeak: true,
      player: { busy: true, play: (l: ResolvedLine[], c: PlayCallbacks): PlayHandle => { played.push(l); cb = c; return { cancel: () => undefined, mode: 'neural' }; } },
    } as unknown as VoiceHub;
    const r = rig({ hub });
    r.a.tuneIn(house);
    run(r.a, 5.7);
    run(r.a, 1, 0.05);
    expect(played.length).toBe(1);
    expect(r.a.speaking).toBe(true);
    expect(r.a.duckLevel).toBe(1); // the clip is still being rendered: the music stays up
    cb.onStart?.();
    run(r.a, 0.5, 0.05);
    expect(r.a.duckLevel).toBe(ANNOUNCER_DUCK);
    cb.onEnd?.();
    expect(r.a.speaking).toBe(false);
    run(r.a, 1, 0.05);
    expect(r.a.duckLevel).toBe(1);
  });

  it('lets go of the duck when another voice cancels the shared player and our end callback never comes', () => {
    const hubState = { busy: true };
    const hub = { canSpeak: true, player: { get busy() { return hubState.busy; }, play: (_l: ResolvedLine[], c: PlayCallbacks): PlayHandle => { setTimeout(() => c.onStart?.(), 0); return { cancel: () => undefined, mode: 'neural' }; } } } as unknown as VoiceHub;
    const r = rig({ hub });
    r.a.tuneIn(house);
    run(r.a, 5.7);
    run(r.a, 0.5, 0.05);
    hubState.busy = false; // someone else's play() cancelled ours silently
    run(r.a, 4, 0.5);
    expect(r.a.speaking).toBe(false);
    run(r.a, 1, 0.05);
    expect(r.a.duckLevel).toBe(1);
  });

});

describe('the live-stream host', () => {
  function liveRig() {
    const speech = new FakeSpeech();
    const ducks: number[] = [];
    const state = { ready: true };
    const h = new LiveHost({ speech, makeUtterance: mkUtt, volume: () => 1, setDuck: (l) => ducks.push(l), talkBusy: () => false, random: () => 0, ready: () => state.ready });
    return { h, speech, ducks, state };
  }
  it('waits for the stream to play, then ducks about 11 dB with a ramp and releases', () => {
    const r = liveRig();
    r.state.ready = false;
    r.h.tuneIn('beat', '181.FM The Beat');
    run(r.h, 20);
    expect(r.speech.spoken).toHaveLength(0);
    r.state.ready = true;
    run(r.h, LIVE_HOST_JINGLE_DELAY_S + 1, 0.05);
    expect(r.speech.spoken.length).toBeGreaterThan(0);
    run(r.h, 0.5, 0.05);
    expect(r.h.duckLevel).toBe(LIVE_HOST_DUCK);
    expect(r.ducks.filter((d) => d < 1 && d > LIVE_HOST_DUCK).length).toBeGreaterThan(0);
    for (let i = 0; i < 8 && r.h.speaking; i++) r.speech.finish();
    run(r.h, 1, 0.05);
    expect(r.h.duckLevel).toBe(1);
    expect(r.ducks.at(-1)).toBe(1);
  });
  it('drops the tune-in line when the stream never starts', () => {
    const r = liveRig();
    r.state.ready = false;
    r.h.tuneIn('beat', '181.FM The Beat');
    run(r.h, LIVE_HOST_WAIT_MAX_S + 5, 1);
    r.state.ready = true;
    run(r.h, 5);
    expect(r.speech.spoken).toHaveLength(0);
  });
});
