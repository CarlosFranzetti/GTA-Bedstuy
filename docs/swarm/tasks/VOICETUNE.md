# VOICETUNE: Candace brighter and more feminine, Buck deeper and more masculine, Abernathy deeper and less English (29 Nov 2026)

Samples only. Nothing under `src/` or `public/` changed. Nobody here can hear: every figure is a signal measure; the owner's ears decide.
Clips: `docs/swarm/voice-samples/2026-11-29-buck-candace/` (`<host>-<line>-<option>.mp3`, `now` = today's recording through the same polish, `options.json`, `index.html`).

STATUS: PAUSED on the owner's order, partial. EXISTS: 'now' plus options C1 to C4 (Candace), B1, B2, B4 (Buck), B3 lines a and b only, A1 to A4 (Abernathy), each on the 27 Nov lines a, b, c. DOES NOT EXIST: B3 line c (Chatterbox needed about 35 more minutes; stopped). Measures per option are in `options.json` and the folder README. Pitch tracker note: A3's measured drop (109 to 105 Hz) is smaller than the 1.5 semitones asked (about 8 Hz), so the tracker is rough; trust it only for large differences.
To continue B3 line c: `THREADS=4 <S>/voices/v2/bin/python <S>/vt/b3.py` (renders a, b, c with exaggeration .25, cfg .25, temperature .7, seed 11; a and b are done as `<S>/vt/buck-a-b3raw.wav`), then `<S>/voices/v1/bin/python <S>/vt/gen.py B3` and rebuild index/options with `build.py` (scratch scripts, not committed).

## Method
- "Now": the 27 Nov raw clips (same settings as the baked pack: Buck Chatterbox 0.45 / 0.4 seed 11; Candace af_alloy 1.08; Abernathy bm_fable .6 + bm_lewis .4 at 0.88), no pitch offset, through the same polish as every option.
- Polish: the radio chain of `docs/swarm/tasks/VOICEBAKE.md` section 4 as the samples lane built it in ffmpeg (high-pass 90, low shelf +2 at 170, +2.5 dB at 3.2 kHz, de-ess, 3:1 compressor, 10 percent room), then -16 LUFS, peak at most -3 dBFS, mono 24 kHz MP3 at 48 kbit/s (as `post.py` of the 27 Nov lane). B4 uses a heavier low shelf (+4.5 dB at 150 Hz, high-pass 80).
- Pitch shift with formants kept: ffmpeg `rubberband` (`pitch=<ratio>:formant=preserved:pitchq=quality`), applied to the dry clip before the polish. This moves the voice's pitch without moving the vocal-tract resonances, so it does not chipmunk.
- Measures: median pitch (autocorrelation tracker, Hz, all voiced frames of the three lines; absolute values may be an octave off for some voices, compare between rows, not to a real person), spectral centroid (Hz, energy-weighted mean frequency, "brightness"), rolloff95 (Hz under which 95 percent of energy lies), words per second of speech.
- Kokoro preset scan (one neutral sentence, speed 1.0): median pitch / centroid by preset, used to choose recipes (see `options.json` "presetScan").
- Chatterbox parameters (installed `chatterbox-tts` 0.1.7, its README and `tts.py`): `exaggeration` is emotion/intensity (higher also speeds delivery up), `cfg_weight` is guidance toward the text and pacing (lower is slower and more deliberate), `temperature` is sampling randomness. B3 sets exaggeration 0.25, cfg_weight 0.25, temperature 0.7, seed 11 (today: 0.45, 0.4, 0.8 default).
- Kokoro blends: the style vectors of the presets are mixed by weight (as the pack's Abernathy blend). The `lang` setting (en-us or en-gb) changes the speech-sound rules (phonemizer), independent of the voice mix.
- Accent cannot be judged by a machine here: for Abernathy "less English" is described only by the recipe (British share of the voice mix and the speech-sound rules used).

## What recording the full show in each option would take
Per-host script size (VOICEBAKE section 1): Buck 159 clips, 322.5 s of speech (recorded 248.8 s); Candace 33 clips, 68.4 s; Abernathy 13 clips, 25.5 s.
- Kokoro options (C1 to C4, B1, B2, B4, A1 to A4): measured here at about 0.3 to 1.2 s of compute per second of speech, so Candace about 1 minute, Abernathy about 30 seconds, Buck about 3 to 6 minutes; the pitch shift of C3/A3 adds seconds. No cost beyond that.
- B3 (Chatterbox): measured 27 to 39 s of compute per second of speech on this box while it was shared (3 threads). Buck's 249 to 323 s of speech would take about 2.5 to 3.5 hours; plus a rubberband pass of seconds.
- Re-bake command is VOICEBAKE.md section 8 with the new settings in `scripts/voice/render-hosts.py` (the host's `CFG` entry, or Buck's `generate(...)` arguments) and, for shifted options, a rubberband step before the loudness stage in `bake-hosts.mjs post`. The polish for the game is the Web Audio radio chain already in `fx.ts` (B4's extra bass would be a per-host shelf, not built).
