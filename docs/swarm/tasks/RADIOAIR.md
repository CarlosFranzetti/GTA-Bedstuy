# RADIOAIR (15 Dec 2026): the announcer is heard together with the station's audio

Lane RADIOAIR (continues RADIOLOOK, cut off twice). Owner (15 Dec): "make sure the audio plays with the announcer."
Status: IN PROGRESS. Not committed by the lane. NOTHING HEARD by anyone: every "plays" below is a media clock / widget state / game state.

## STATUS LINE (kept current)
- A (table) written below. B (fixes) done in code + tests (radioair.test.ts 10, announcer 30, djMentions, sc-autofill green). C (live proof) and D (radio screen, auto-fill per station) see sections at the end (filled in as they finish).

## A. How an announcer line is scheduled and played (traced from the code)
Voice sources: HUB = `VoiceHub.player` (neural: pre-rendered pack or on-device HD engine, else the browser's speech voice, else a timed caption); SPEECH = the browser's `speechSynthesis` direct (LiveHost); the recorded hosts (`BAKED_HOSTS_ON = false`) are OFF.

| Station (id) | Kind | Announcer | Voice source | When it speaks | Ducking |
|---|---|---|---|---|---|
| Boiler Room (bkhouse), Stoop Hip Hop (hiphop), Dekmantel (dublab), Resident Advisor (sc), Rinse FM (flashback), Soulection (boogie), SilverStarSound (yard), DJ RubyTunes Latin (latin), The Lot Radio (weird) | SoundCloud widget | `Announcer` (src/audio/announcer), invented persona + in-character copy from `voice/shows/djs.ts` | HUB: pre-rendered pack clip if the sentence is in it, else HD engine if ready, else browser speech (whole segment); text caption if nothing can speak | tune-in ID after the jingle delay (20 s cooldown); between sets always (outro then intro, names DJ and title); `DjMentionRunner` (djMentions.ts): intro ~20-45 s after joining a fresh set, "thanks" 2-3 min before the end, mid mentions only every 30-40 min (owner's 24 Nov rule); otherwise one idle line per 8 min (one-liner, time/weather, story bulletin 45 s) | widget `setVolume(volume x duck)` through `ScStation.setDuck`, all SC and live stations get the same level |
| 181.FM The Beat (beat), Soul & Funk Live (rnsoul), WFMU Live (wfmu), Indie & Rock Live (kexp), SomaFM Underground 80s (u80s) | live stream (HTMLAudioElement) | `LiveHost` with an invented dial host per station (`stationHosts.ts`) | SPEECH only (browser voice; not the hub, so no HD / pack voice) | tune-in line after the jingle delay (20 s cooldown); then a link every 10 min + random 0-5 min, held to the next song change on KEXP / SomaFM (6 min at most) | `LiveStation.setDuck` -> `audio.volume = volume x duck` |
| WNYC 93.9 (wnyc) | live stream | `LiveHost`, `tune-only`: tune-in line, nothing after (does not talk over the newsroom) | SPEECH | tune-in only | as above |
| WBSY Talk (talk), The Group Chat 99.9 (groupchat) | scripted talk | no announcer: the show IS the voice (own idents and station breaks in the script) | HUB via `TalkStation` / `TalkPlayer` | the show's schedule | the music bed (`setBed`), no stream |
| 6 synth stations | synthesised | no announcer | n/a | n/a | n/a |
If the browser has no speech voice at all, SC announcers show the line as a caption (HUD) for as long as it would take to read and stay silent; blocked audio (autoplay rule): the SC widget / stream state is `blocked`, "Tap to start radio"; before this lane the announcer still ran its jingle delay and spoke over that silence.

## B. Where it was silent, cut off, or spoke over silence (found in the code) and what changed
1. SPOKE OVER SILENCE: the tune-in / set-change delay (1.8 s, 2.2 s on live) counted from the moment of tuning, not from the station playing. A first SoundCloud tune takes 1 to 4 s (up to 26 s on this loaded box), a stream longer on a bad network, a blocked station never. FIX: `ready()` env on `Announcer` and `LiveHost` (director: `stationAudible()` = station on, not paused, SC `status ready` and `playState playing`, live `playState playing`); the delay only runs while ready; a line waits at most 90 s, then is dropped (stale ID), never spoken over silence later. Idle lines, DJ mentions and bulletins also wait for it.
2. DUCK APPLIED BEFORE ANY SOUND: with the voice hub the duck went down when the line was queued, while a neural clip could take seconds to render (up to 25 s stall) or the pack to fetch (6 s): music quieter for nothing. FIX: ducked on the hub's `onStart` (first sound), released on `onEnd`.
3. DUCK STEP and LEVELS: instant step down (a click in the music), 0.22 (-13 dB) announcement, 0.4 (-8 dB) DJ name, 0.3 (-10.5 dB) live host: not the 10-12 dB asked. FIX: 0.28 (-11.0 dB) announcement, 0.30 (-10.5 dB) DJ name, 0.28 live host; 0.1 s attack ramp, 0.45 s release, for both announcer classes (LiveHost had an instant release).
4. CUT OFF another voice: `SpeechPlayer.play()` cancels whatever it was playing. FIX: `voiceBusy()` (hub player busy) holds a due line and a DJ mention until the other voice is done.
5. NO VOICE YET: Chrome fills `getVoices()` late; the first line was shown as a caption only and the voice never came. FIX: a device with a speech engine and no voice asks again 3 times, 4 s apart, before the caption.
6. WRONG DJ NAME: `djFromTitle` gave "Human Pitch with Simisea: Fishmans special" (The Lot Radio) and "Dekmantel Mix 521" (Dekmantel) and the whole "Hannah Laing / Boiler Room LA: Teletech" (Boiler Room). FIX in `src/audio/sc/radio2.ts` (tests added): Simisea, Ma Sha, Hannah Laing.
NOT FIXABLE from our side: on iOS Safari an iframe's / media element's volume is not settable by script, so on an iPhone the SoundCloud widget and streams are NOT ducked (the announcer talks over full-level music). Not verified (no phone).
Still open: LiveHost uses the browser's own voice only (no HD / pack voice) so the six stream hosts sound like the browser's speech; the recorded hosts stay OFF by the owner's decision.

## Files
src/audio/announcer/Announcer.ts, src/audio/announcer/LiveHost.ts, src/audio/RadioDirector.ts (`audible` option, `stationAudible`, `audibleNow`), src/audio/sc/radio2.ts, tests/unit/audio/radioair.test.ts (new, 10), announcer.test.ts, djMentions.test.ts, sc-autofill.test.ts (updated for the ramp and retry; numbers only: 0.22 -> 0.28, 0.4 -> 0.3).
