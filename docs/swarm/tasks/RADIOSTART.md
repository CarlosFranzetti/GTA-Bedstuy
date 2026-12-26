# RADIOSTART (26 Dec 2026): the music really starts, then the announcer

Lane RADIOSTART (Rosa Delgado). Owner: "make sure the streaming Soundcloud starts [playing] and then the announcer". Nothing here was heard by anyone.
Status: DONE in the branch. Tests: audio + radio 813 passed (2 skipped), ui 521 passed, tsc clean. Single file +1,757 bytes (11,325,510).

## The rule (one place; the game and /radio both use RadioDirector)
- `src/audio/announcer/musicGate.ts`: music counts only when its media position is MOVING (SoundCloud PLAY_PROGRESS, element currentTime),
  not on a PLAY or "playing" event. A new mix or stream has to move again.
- Both announcers: 5 s of moving music alone, then dip and voice. The wait restarts if the music stops. Stops moving for about 3 s under a
  line: the voice is dropped. Blocked, loading, paused, muted while the widget pages: quiet. Pause drops a recorded line (it cannot be paused).
- Screen: "Waiting for SoundCloud to send the music..." (HUD track line, /radio status) after 3 s without movement.
- Fixed on the way: a warm (prewarmed) station never armed the blocked watchdog, so no "Tap to start" for 20 s; a live stream could rotate under a line.
- Tests: tests/unit/audio/radiostart.test.ts (9). Old tests had their waits raised from about 2 s to 5 s (timing numbers only).

## Real network, /radio page of the hosted build (scripts/dev/radio-air.mjs; SIMULATED speech voice; seconds after the tap)
| station | music moving | dip | line queued | line end | level back |
|---|---|---|---|---|---|
| bkhouse | 4.8 | 10.6 | 10.2 | 18.7 | 19.1 |
| hiphop | 4.0 | 9.5 | 9.4 | 15.7 | 16.0 |
| dublab | 3.3 | 8.7 | 8.4 | 15.7 | 16.0 |
| sc | 2.6 | 8.0 | 7.7 | 11.3 | 11.7 |
| flashback | 4.3 | 10.2 | 9.6 | 13.8 | 14.3 |
| boogie | 3.7 | 9.1 | 8.8 | 16.4 | 16.8 |
| yard | 2.7 | 8.6 | 7.7 | 13.5 | 14.0 |
| latin | 4.8 | 10.0 | 9.8 | 16.6 | 17.1 |
| weird | 3.5 | 8.8 | 8.6 | 14.6 | 15.0 |
| rnsoul (live) | 5.0 | 10.5 | 10.3 | 15.4 | 15.8 |
| wfmu (live) | 4.8 | 10.1 | 9.9 | 15.4 | 15.8 |
| kexp (live) | 2.8 | 8.1 | 7.8 | 13.2 | 13.6 |
| u80s (live) | 0.4 | 6.0 | 5.8 | 10.6 | 11.1 |
| wnyc (live, run alone) | 1.0 | 6.5 | 6.4 | 9.4 | 9.8 |
Dip -11.1 dB on all (volume 80 -> 22 -> 80), station still "playing" through every line, position moved during every line.
radiopage-live.mjs: all 9 SoundCloud stations "On air"; boiler room's position went back once in 5 s (the widget moved to another set).

## In the running game (scripts/dev/radio-ingame.mjs, network open)
Game time ran 4 to 6 times slower than the clock on this box. GAME seconds, moving -> dip: boogie 2.6 -> 8.3, latin 1.9 -> 7.3 (tune-in IDs).
hiphop, yard, weird got a DJ mention instead of the tune-in ID (the 20 s tune cooldown): yard 1.6 -> 11.5, weird 1.4 -> 9.8, hiphop 3.5 -> 19.3.
Line END times in the game mean nothing: this Chromium has no speech voice. The script did not get into a car (radio switched on directly).

## Not done / not verified
Nothing heard. No real phone, no real speech voice, no real graphics card. Recorded/HD clip timing in the game not checked. iOS cannot set
widget volume (no dip there, as before). Talk stations and src/audio/voice/ untouched. No src/main.ts lines needed.
