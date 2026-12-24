# THEME: a new title track (24 Dec 2026, lane Dario Venn)

Status: done. The owner's note on the first round (24 Dec): "No vocals on any of them". All three are now INSTRUMENTAL and version a (Stoop Gold) is the title track. Nobody here can hear: every figure is a signal measure.
Listening folder: `docs/swarm/theme/2026-12-24/`. Scratch (lost with the container): `/tmp/claude-0/s/790617274491/scratchpad/theme` (venv, stems).

## What was taken from the reference: style facts only
Measured from 1:05 with `scripts/theme/measure.py` (statistics only: no notes, chords, bass line or words read; no stems separated; nothing saved or uploaded).
- 115 BPM; the off sixteenths fall late (about 62 percent swing); open hat on every off-beat.
- Very loud and clipped: -7 LUFS, true peak +1.8 dB, range 0.9 LU while the drums play. 86 percent of the energy is under 250 Hz.
- The middle band drops 7 to 10 dB after each kick and recovers late in the beat.
- About 10 attacks a bar in the voice and chord band; typical gap 185 ms, typical chop 145 ms (quarter of them under 76 ms).
- No long filter sweep in the groove itself: about 32 bars of steady groove, then the drums stop and the top closes (85 percent roll-off falls from 4.5 to 2.4 kHz).

## What is ours, and why it is not a copy
Chords, bass lines, drum patterns, hooks and words were written from scratch for this game; no note of the reference was ever read, by ear or by machine.
The sounds are computed (`scripts/theme/synth.py`), so there is no recording of anyone or anything in it, and no voice.
| | a. Stoop Gold | b. Nobody Owns The Block | c. Block By Block |
|---|---|---|---|
| Feel | warm, slow filter, light swing 56 percent | tough, driven bass, congas, swing 62 percent | dreamy, long gliding line, big echo, swing 55 percent |
| Tempo, length | 112 BPM, 40 bars, 85.7 s | 118 BPM, 44 bars, 89.5 s | 108 BPM, 40 bars, 88.9 s |
| Key and chords, one bar each | D major: Gmaj9, D add9 over F#, Em9, Bm9 | C minor: Cm9, Cm9, Fm9, Abmaj7 then G7#9 | E major: Emaj9, Cmaj7#11, Amaj9, Am6 |
| Tune played by | electric piano over a soft synth | clavinet, doubled an octave up | gliding mono synth with vibrato, then electric piano an octave below |
| Short answering riff | glassy bell | electric piano | glassy bell |
The tunes are the notes the first round sang, now on instruments; the first round's voice step (`voices.py`, `words.json`) is deleted and stays in the git history.
In the second half the tune is doubled an octave away, and in the drumless part it gets a second line from the chord.

## Files
- `scripts/theme/synth.py`, `song.py`, `encode.sh`, `check.py`, `measure.py`, `picture.py`, `use.sh`.
- Game: `src/audio/titleTrack.ts` (constant `TITLE_TRACK`), `src/render/TitleMusic.ts`, `public/theme/title-<id>.mp3` (only the chosen one ships). Tests: `tests/unit/audio/title-track.test.ts`.
- Rebuild: `uv venv`, install numpy scipy soundfile (matplotlib for `picture.py`); run `song.py a out.wav`, one at a time (about 1 GB, 80 s each), then `encode.sh`.

## How it starts and loops in the game
- Fetched (low priority) and decoded while the game loads, on an offline context, which needs no key press. When the title shows, the track is queued on the locked context, so the first key press starts it.
- FAULT FOUND in the old code (and so on the live site): it waited for the browser's `resume()` before setting its key listener. With Chrome's sound lock on, that wait never ends, and the theme stayed silent
  after the key press unless one had been pressed while loading (reproduced with the file from `cf6d6bd`; the new code starts). It now waits 60 ms at most.
- Measured in headless Chrome with the sound lock on (`scripts/theme/browser-check.mjs`): silent before the key, sound 11 to 17 ms after it; fetch and decode 0.2 to 0.8 s from a local server; file missing: the old theme starts instead.
- If the file is missing or not decoded 1.5 s after sound is allowed, the old synthesised theme plays instead. `?theme=old` plays the old one for comparison.
- Phones decode at 24 kHz (about 17 MB in memory instead of 30). The decoded music is let go when the title fades.

## Level
The old theme at the title's volume measures -17.4 LUFS. The track (-12.1 LUFS as an mp3) at the same setting would be about -15.2, so `TRACK_LEVEL` in `TitleMusic.ts` is 0.85: about -16.6 LUFS (arithmetic, not re-measured).

## Measures (the instrumentals)
| | reference, 1:05 on | a | b | c |
|---|---|---|---|---|
| LUFS / true peak dB of the mp3 | -7.0 / +1.8 | -12.1 / -1.0 | -12.0 / -0.6 | -12.1 / -0.9 |
| Energy: under 60 Hz / 60 to 250 / 250 to 2k / 2 to 5k / over 5k (percent) | 31 / 56 / 10 / 2 / 2 | 16 / 28 / 42 / 9 / 5 | 19 / 34 / 34 / 8 / 5 | 15 / 23 / 48 / 9 / 4 |
| Pump in the middle band, dB | 7 to 11 | 8.0 | 8.8 | 5.4 |
| Attacks a bar; typical gap / length ms | 10; 185 / 145 | 9; 174 / 139 | 10.5; 156 / 110 | 5; 319 / 243 |
| Tune against the chords, 300 to 1,000 Hz, bars after the opening (dB) | not measured | +4.4 | +2.6 | +6.5 |
| Loop join: step there / same spot played straight through (no decoder shift) | n/a | .017 / .005 | .108 / .111 | .020 / .027 |
| mp3 bytes | n/a | 1,725,785 | 1,801,028 | 1,789,005 |
The usual step from sample to sample near a's join is up to .127, so its .017 is well inside ordinary movement.
Ours are quieter, unclipped and far lighter in the bass than the reference, on purpose: SOUND-BAR asks for presence and little sub so that it reads on laptop speakers.
The machine key check named all three first-round versions different from the reference; the instrumentals read as the same keys as those (F# minor, G minor, E major; written: D major, C minor, E major).
The loop is built in a circle (every tail wraps), so there is no cut at the seam; the numbers above only check the mp3 and the loop points.

## Not verified
- Nothing was heard: not the tunes, not whether the lead instruments sound good or carry the tune well enough.
- Not run inside the full game, in Safari, in Firefox, on a phone or in the desktop apps. No full build was made.
