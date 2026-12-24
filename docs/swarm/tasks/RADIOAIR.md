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

## E. Tests and bytes (measured)
- `npx tsc --noEmit`: clean for src (two errors in other lanes' new tests, `car-doors.test.ts` and `npclife-sim.test.ts`, `process.stderr` typing; not mine).
- tests/unit/radio 35 green. tests/unit/audio: 728 tests, 722 green before the fixes below; the 6 reds were (a) `voice-bakedhosts.test.ts` x5 (BAKED_HOSTS_ON is false: the CARFINISH switch; present before this lane, not touched) and (b) `voice-integration.test.ts` pinning the old 0.22 duck, now steps game time and checks "ducked" (re-run green). tests/unit/ui not re-run after the last edits (nothing in ui changed; see end).
- New: tests/unit/audio/radioair.test.ts (10): waits for playing, drops after 90 s, set-change intro waits, DJ mention waits, busy voice player is waited for, duck -10 to -12 dB with ramp steps and release to exactly 1, hub ducks on first sound, LiveHost gate and ramp; announcer.test.ts: late voice list retried then speaks, empty list falls to a caption after 3 tries.
- Single-file build (`npx vite build`, other lanes' work identical in both): before this lane's 4 source files 10,966,805 bytes, after 10,968,792 (+1,987). Limit 12,000,000.
- Hard-won: `SpeechPlayer.busy` stays true if a speech engine never fires `end`; the announcer now cancels its player when its own line stalls, or every later line would wait for ever (found by the radio page test).

## D. The radio screen (rendered from the real classes, `scripts/dev/radioclean/look.mjs`, dev server on 127.0.0.1:5199)
Sheets: docs/swarm/teams/sheets/radio-screen-{phone,desktop}-{closed,more,adv,music}.png (390 x 844 and 1280 x 800, two stations forced "off the air": kexp, u80s). Seen in pictures (phone "more", desktop "closed" opened with Read): header, now-playing card with "Open the set" link on its own line, volume row, 15 station rows with SC / LIVE / RA / TALK badges, "More stations: 2 off the air" with the two failing stations in red and the one-sentence explanation, My music, Advanced. Nothing plainly broken; 0 targets under 44 px in all 8 states, no horizontal scroll (sw equals the viewport), no page errors. The gold ring on the tuned row is the focus cue from opening. Panel height 1,346 px (phone closed) to 1,705 (Advanced open). NOT seen: the same screen over the running game's menu with the new announcer line (RADIOLOOK's in-game pictures are radiolook-game-*.png).

## OWNER'S REAL PROBLEM (coordinator, 15 Dec): "music is missing when he talks"
Causes found in code (not heard; the browser run below shows the fixed code behaves):
1. `ScStation.autoPick`'s "load more pages" path sets the widget to volume 0 and only lifts it in a callback of `getSounds` after 2.5 s; if that callback never answers or the station changed, the set plays at volume 0 (announcer heard, music silent). FIXED: the mute is always lifted by a 6 s timer.
2. A new sound could start at the widget's own level and ignore the duck/volume pushed earlier. FIXED: `markPlaying()` re-pushes volume x duck on every PLAY / progress start.
3. The announcer spoke (and ducked) before the station played, and ducked when a neural clip was queued rather than when it started: music low for nothing, or announcer over a station that then never starts. FIXED (section B).
4. If another voice cancelled the shared player, our end callback never came and the music stayed ducked until the 120 s stall timeout. FIXED: the announcer lets go within about 3 s.
5. The duck going to zero: never (min 0.28 measured). A pause instead of a duck: none in the code (speech is cancelled/paused only, the station is never paused). `setDuck` before the widget is ready: harmless (the level is applied when ready, `pushVolume` at READY).
NOT a cause here / not reproduced: browser speech suspending the audio context; autoplay blocking only the stream (now the announcer waits for `playing`). iOS cannot set iframe/media volume from script (undimmed music there, not silent).
## C. Browser proof (script scripts/dev/radio-air.mjs; /radio page of the hosted build = the game's own RadioDirector/Announcer/LiveHost/ScStation/LiveStation; network open; headless Chromium; SIMULATED speechSynthesis (headless has no voices); nothing heard)
Per station: playing at (s), line start-end (s, always after playing), lowest duck, widget/stream volume mid-line, volume after release (80 = radio volume 0.8), music clock moved during the line.
bkhouse 2.3 | id 4.2-12.5 | -11.1 dB | mid 22, after 80 | moved 8.3 s
hiphop 1.6 | id 3.3-8.7 (also a dj-name line seen earlier at -10.5 dB) | -11.1 | 22/80 | 5.5
dublab 0.6 | id 2.6-9.7 | -11.1 | 22/80 | 7.2
sc (Resident Advisor) 1.1 | id 3.0-7.5 | -11.1 | 22/80 | 4.5
flashback 0.1 | id 1.9-4.8 | 22/80 | 2.7;  boogie 2.4 | 4.3-11.9 | 4.0;  yard 0.6 | 2.1-7.8 | 3.4;  latin 0.2 | 2.1-5.9 | 3.6;  weird 0.4 | 1.8-7.4 | 5.5
beat 0.7 | ident 2.8-7.8 | -11.1 | stream volume 22 / 80 | 5.0;  rnsoul 0.4 | 2.5-6.2 | 3.7;  wfmu 4.9 | 7.1-13.0 | 5.9;  kexp 0.6 | 2.8-8.7 | 5.9;  u80s 0.6 | 2.8-9.0 | 6.2;  wnyc 1.4 | 3.6-7.6 | 4.0
All 14 SoundCloud and stream stations: playing before the line, duck -11.1 dB, released to exactly 1 and back at 80, state "playing" throughout, clock moved. Not covered: WBSY Talk, Group Chat (own show, no music), the 6 synth stations (no announcer). Caveats: SC announcer lines in this run came from the pre-rendered pack through WebAudio (browser speech was called 0 times for them; DJ-name lines and live hosts used the simulated browser speech); tune-in cooldown of 20 s means each run waits 20 s between stations. A page error seen once: `createPattern ... canvas of width or height 0` from the /radio page's visualiser (not this lane's code; not fixed). Full 3D game page: killed by the cgroup memory limit three times while other lanes ran (dmesg shows chrome-headless OOM kills), so NOT run in the game itself.
