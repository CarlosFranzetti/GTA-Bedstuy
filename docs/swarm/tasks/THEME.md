# THEME: a new title track (24 Dec 2026, lane Dario Venn)

Status: done, waiting for the owner's choice. Version a (Stoop Gold) is wired in. Nobody here can hear: every figure is a signal measure.
Listening folder: `docs/swarm/theme/2026-12-24/`. Scratch (lost with the container): `/tmp/claude-0/s/790617274491/scratchpad/theme` (venv, Kokoro model, words, stems).

## What was taken from the reference: style facts only
Measured from 1:05 with `scripts/theme/measure.py` (statistics only: no notes, chords, bass line or words read; no stems separated; nothing saved or uploaded).
- 115 BPM; the off sixteenths fall late (about 62 percent swing); open hat on every off-beat.
- Very loud and clipped: -7 LUFS, true peak +1.8 dB, range 0.9 LU while the drums play. 86 percent of the energy is under 250 Hz.
- The middle band drops 7 to 10 dB after each kick and recovers late in the beat.
- About 10 attacks a bar in the voice and chord band; typical gap 185 ms, typical chop 145 ms (quarter of them under 76 ms).
- No long filter sweep in the groove itself: about 32 bars of steady groove, then the drums stop and the top closes (85 percent roll-off falls from 4.5 to 2.4 kHz).

## What is ours, and why it is not a copy
Chords, bass lines, drum patterns, hooks and words were written from scratch for this game; no note of the reference was ever read, by ear or by machine.
The sounds are computed (`scripts/theme/synth.py`), so no recording of anyone is in it except the synthetic voice.
| | a. Stoop Gold | b. Nobody Owns The Block | c. Block By Block |
|---|---|---|---|
| Feel | warm, slow filter, light swing 56 percent | tough, driven bass, congas, swing 62 percent | dreamy, long vocal line, big echo, swing 55 percent |
| Tempo, length | 112 BPM, 40 bars, 85.7 s | 118 BPM, 44 bars, 89.5 s | 108 BPM, 40 bars, 88.9 s |
| Key and chords, one bar each | D major: Gmaj9, D add9 over F#, Em9, Bm9 | C minor: Cm9, Cm9, Fm9, Abmaj7 then G7#9 | E major: Emaj9, Cmaj7#11, Amaj9, Am6 |
| Words (ours) | "Meet me on the stoop, light still gold" | "Nobody owns this block" (the story's argument, BIBLE section 3) | "Gold on the brownstones, carry me home, block by block" |
| Voice (Kokoro, Apache-2.0) | af_heart | am_fenrir | af_bella |
How the voice becomes an instrument: each word is said once, split by the WORLD vocoder into pitch, tone and breath, and re-sung on our note; consonants keep their speed, vowels are stretched;
then it is cut to 60 to 95 percent of its step. A second, higher copy plays the chopped riff between the lines.

## Files
- `scripts/theme/voices.py` (once; the only step that loads a voice model), `words.json`, `synth.py`, `song.py`, `encode.sh`, `check.py`, `measure.py`, `picture.py`, `use.sh`.
- Game: `src/audio/titleTrack.ts` (constant `TITLE_TRACK`), `src/render/TitleMusic.ts`, `public/theme/title-<id>.mp3` (only the chosen one ships). Tests: `tests/unit/audio/title-track.test.ts`.
- Rebuild: `uv venv`, install numpy scipy soundfile pyworld kokoro-onnx "setuptools<80"; Kokoro int8 model and voices from the kokoro-onnx releases page (model-files-v1.0);
  run `voices.py`, then `song.py a out.wav <words>`, one at a time (about 1 GB, 80 s each), then `encode.sh`.

## How it starts and loops in the game
- Fetched (low priority) and decoded while the game loads, on an offline context, which needs no key press. When the title shows, the track is queued on the locked context, so the first key press starts it.
- FAULT FOUND in the old code (and so on the live site): it waited for the browser's `resume()` before setting its key listener. With Chrome's sound lock on, that wait never ends, and the theme stayed silent
  after the key press unless one had been pressed while loading (reproduced with the file from `cf6d6bd`; the new code starts). It now waits 60 ms at most.
- Measured in headless Chrome with the sound lock on (`scripts/theme/browser-check.mjs`): silent before the key, sound 17 ms after it; fetch and decode 0.35 to 0.8 s from a local server; file missing: the old theme starts instead.
- If the file is missing or not decoded 1.5 s after sound is allowed, the old synthesised theme plays instead. `?theme=old` plays the old one for comparison.
- Phones decode at 24 kHz (about 17 MB in memory instead of 30). The decoded music is let go when the title fades.

## Level
The old theme at the title's volume measures -17.4 LUFS. The track (-12.2 LUFS as an mp3) at the same setting would be -15.3, so `TRACK_LEVEL` in `TitleMusic.ts` is 0.85: about -16.7 LUFS (arithmetic, not re-measured).

## Measures
| | reference, 1:05 on | a | b | c |
|---|---|---|---|---|
| LUFS / true peak dB of the mp3 | -7.0 / +1.8 | -12.2 / -0.7 | -12.2 / -1.2 | -12.1 / -1.0 |
| Energy: under 60 Hz / 60 to 250 / 250 to 2k / 2 to 5k / over 5k (percent) | 31 / 56 / 10 / 2 / 2 | 16 / 28 / 36 / 11 / 9 | 19 / 35 / 33 / 7 / 6 | 15 / 25 / 42 / 8 / 10 |
| Pump in the middle band, dB | 7 to 11 | 6.5 | 9.9 | 5.4 |
| Voice and chord attacks a bar; typical gap / length ms | 10; 185 / 145 | 12; 150 / 121 | 12; 139 / 98 | 7; 238 / 197 |
| Loop join: step there / same spot played straight through (no decoder shift) | n/a | .035 / .038 | .124 / .105 | .018 / .018 |
| Average key by machine against the reference | n/a | different | different | different |
| mp3 bytes | n/a | 1,725,770 | 1,801,013 | 1,788,990 |
Next to the reference ours is quieter, unclipped and far lighter in the bass, on purpose: SOUND-BAR asks for presence and little sub so that it reads on laptop speakers.
The key reader names a as F# minor and b as G minor (the written keys are D major and C minor, close relatives); it is a rough tool.
The loop is built in a circle (every tail wraps), so there is no cut at the seam; the numbers above only check the mp3 and the loop points.

## Not verified
- Nothing was heard: not the tune, not whether the words can be made out, not whether the voice sounds sung or robotic. No speech recogniser was available here to check the words.
- Not run inside the full game, in Safari, in Firefox, on a phone or in the desktop apps. No full build was made; the single-file build should only gain the small code change.
