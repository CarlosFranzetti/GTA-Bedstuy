# THEME: a new title track (24 Dec 2026, lane Dario Venn)

Status: in progress (see "Log"). Nobody here can hear: every figure is a signal measure.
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
How the voice becomes an instrument: each word is said once, split by the WORLD vocoder (MIT) into pitch, tone and breath, and re-sung on our note; consonants keep their speed, vowels are stretched;
then it is cut to 60 to 95 percent of its step. A second, higher copy plays the chopped riff between the lines.

## Files
- `scripts/theme/voices.py` (once; the only step that loads a voice model), `words.json`, `synth.py`, `song.py`, `encode.sh`, `check.py`, `measure.py`, `picture.py`, `use.sh`.
- Game: `src/audio/titleTrack.ts` (constant `TITLE_TRACK`), `src/render/TitleMusic.ts`, `public/theme/title-<id>.mp3` (only the chosen one ships). Tests: `tests/unit/audio/title-track.test.ts`.
- Rebuild: `uv venv`, install numpy scipy soundfile pyworld kokoro-onnx "setuptools<80"; Kokoro int8 model and voices from the kokoro-onnx releases page (model-files-v1.0);
  run `voices.py`, then `song.py a out.wav <words>`, one at a time (about 1 GB, 80 s each), then `encode.sh`.

## How it starts and loops in the game
- Fetched (low priority) and decoded while the game loads, on an offline context, which needs no key press. When the title shows, the track is queued on the locked context, so the first key press starts it.
- Found on the way: the old code waited for the browser's `resume()` before setting its key listener. Chrome can leave that waiting until a key press, so the theme might never have started unless a key
  had been pressed during loading. It now waits 60 ms at most.
- If the file is missing or not decoded 1.5 s after sound is allowed, the old synthesised theme plays instead. `?theme=old` plays the old one for comparison.
- Phones decode at 24 kHz (about 17 MB in memory instead of 30). The decoded music is let go when the title fades.
