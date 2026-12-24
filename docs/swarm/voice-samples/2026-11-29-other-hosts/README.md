# Other hosts: voice samples, 29 Nov 2026 (lane HOSTSAMPLES)

Samples only. Nothing in `src/` or `public/` was changed and nothing was baked. Open `index.html` from disk (plain audio players, no external requests). **The owner's ears decide: I cannot hear. Everything below that reads like a judgement is a signal measure.**

27 voices, grouped as in `docs/swarm/tasks/HOSTSAMPLES.md` (who was left out and why is there). The three hosts the owner already chose (Buck Mercer, Mr. Abernathy, Candace Prowse) are not here. Files are `<voice-id>-<A|B|C>.mp3`; `choices.json` has the text and the exact settings of every clip.

## The three options

- **A, "current"**: Kokoro-82M (int8, kokoro-onnx), the preset and speed in `cast.ts` for cast members and DJs. Voices that today speak only through the browser's speech voice (all Group Chat voices, all six live-station hosts) have no recording to compare, so A is the nearest fitting Kokoro preset, chosen from the character description; the reason is in `choices.json` (`note`) and the preset is in `HOSTSAMPLES.md`. The per-clip playback pitch offset of `tune.ts` is not applied (same as the first samples lane, to keep options comparable).
- **B, "blend"**: two or three Kokoro presets mixed (their style vectors multiplied by the weights and added) with a speed chosen for the character. Same model, same licence, no extra download. Every mix is different from every other here and from the owner's Abernathy blend (fable 60 + lewis 40, speed 0.88). The exact mix and speed are in `choices.json` and under each player. For British lead presets (`b…`) the phonemiser is en-gb, otherwise en-us.
- **C, "chatterbox"** (four voices: Trent Voiceover, Velvet Lou, Ambrose Fitch, Birdie Lowe): Chatterbox (MIT per its Hub metadata), its single built-in default voice, no reference recording, so no cloned voice. Only expression (`exaggeration`), `cfg_weight` and the random seed differ between characters; the timbre is the same one voice for all four, so it cannot make a woman out of the default voice. Birdie Lowe is included for her manner, not her voice; it will probably not fit and is the weak guess of the set.

Every clip goes through the same **radio polish** (the chain in `docs/swarm/voice-samples/2026-11-27/README.md`): high-pass 90 Hz, +2 dB low shelf at 170 Hz, +2.5 dB presence at 3.2 kHz, de-esser (0.35), gentle compression (3:1, 24 dB threshold), a 10 percent short dark room. Then trimmed to 30 ms of edge silence, normalised to -16 LUFS (BS.1770), limited to -3 dBFS peak, mono 24 kHz MP3 at 48 kbit/s (the pack format). The chain is ffmpeg here; every stage has a Web Audio node, so the game can do the same live.

## Lines

Each clip is one line from the host's real script with stage directions removed. For 15 voices the real lines are short (6 to 14 words each), so two real lines of the same host are joined (`text_joins_two_real_lines` in `choices.json`, `join`). Lines were read from `voice/shows/*.ts`, `extra-shows.json`, `talk/script*.json`, `announcer/scripts.ts`, `announcer/stationHosts.ts`. The `{station}` slot in station lines is filled with the DJ copy's own placeholder name "Bed-Stuy Radio" for the SoundCloud DJs; live-station lines that name the stream were chosen without it. Clip lengths after encoding: 6.08 to 9.76 s (target 6 to 12 s).

## Measured (decoded MP3, mean per option; signal measures only)

| option | clips | LUFS | peak dBFS | length s | pitch median Hz | pitch sd (semitones) | pauses 0.15 s+ per clip | words per s | rolloff95 Hz | share above 6 kHz % | compute (s per s of speech) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| A current | 27 | -16.53 | -3.06 | 8.06 | 152.63 | 3.43 | 1.44 | 3.35 | 4271.63 | 3.36 | 1.72 to 4.66 |
| B blend | 27 | -16.53 | -2.9 | 8.03 | 151.37 | 3.17 | 1.63 | 3.36 | 4535.52 | 3.31 | 1.75 to 4.75 |
| C chatterbox | 4 | -16.7 | -2.83 | 7.23 | 127 | 4.8 | 0.75 | 3.73 | 2513.5 | 0.72 | 38.5 to 123.7 |

Loudness is matched on purpose (about -16.5 LUFS, peak -2 to -3.6 dBFS across all clips), so no option wins by being louder. Kokoro compute is from a box shared with other jobs (load average 13 on 4 cores) so those numbers are 2 to 5 times worse than the 27 Nov lane measured. Chatterbox compute was 124 s per second of speech for the first clip here, over the 71 s the first lane saw, for the same reason; `cb-log.json` figures are in the table below.

Pitch sd is the spread of the pitch track: more reads livelier, but a number is not a performance. A has the wider pitch track in 20 of 27 voices, so my blends are not livelier than the single presets; any gain is in timbre (median pitch differs by 15 Hz or more for 8 voices: trent, juniper, garrett, pat, ambrose, deja, odell, lucho), not expression.

## Per voice (median pitch Hz, pitch sd in semitones, length s)

| voice | A | B | C |
|---|---|---|---|
| `lorraine` Lorraine Static | 200 Hz, 3.64, 8.71 s | 189 Hz, 2.67, 8.32 s |  |
| `trent` Trent Voiceover | 94 Hz, 4.01, 8.92 s | 114 Hz, 2.87, 9.05 s | 136 Hz, 5.35, 7.1 s |
| `dana` Dana Okafor | 188 Hz, 3.38, 8.48 s | 178 Hz, 3.02, 8.09 s |  |
| `boards` Boards | 128 Hz, 3.8, 6.7 s | 130 Hz, 3.46, 6.81 s |  |
| `noelle` Noelle Voiceover | 200 Hz, 3.25, 6.81 s | 199 Hz, 3.37, 6.73 s |  |
| `juniper` Juniper Vale | 198 Hz, 3.61, 9.14 s | 182 Hz, 3.19, 9.54 s |  |
| `declan` Declan Frye | 110 Hz, 3.44, 8.0 s | 120 Hz, 3.67, 7.75 s |  |
| `garrett` Garrett Lyle-Voss | 155 Hz, 3.32, 6.55 s | 132 Hz, 3.18, 7.41 s |  |
| `odessap` Odessa Pruitt | 205 Hz, 3.11, 8.13 s | 200 Hz, 2.89, 8.78 s |  |
| `linden` Linden Aldous | 108 Hz, 3.05, 7.88 s | 119 Hz, 3.0, 7.87 s |  |
| `pat` Pat, the producer | 195 Hz, 3.49, 8.09 s | 173 Hz, 3.04, 7.78 s |  |
| `gcvoice` Group Chat station voice (jingle, time check, parody notice) | 155 Hz, 2.78, 6.53 s | 161 Hz, 3.13, 6.42 s |  |
| `mo` Mo Clement | 116 Hz, 3.41, 7.78 s | 119 Hz, 2.95, 8.54 s |  |
| `birdie` Birdie Lowe | 154 Hz, 4.1, 8.28 s | 167 Hz, 3.19, 8.03 s | 130 Hz, 4.07, 6.92 s |
| `ambrose` Ambrose Fitch | 110 Hz, 3.62, 9.09 s | 125 Hz, 2.93, 8.99 s | 108 Hz, 4.45, 7.44 s |
| `jess` Jess Varga | 155 Hz, 3.28, 6.56 s | 159 Hz, 2.51, 7.68 s |  |
| `rick` Rick Marquee | 134 Hz, 3.8, 6.08 s | 124 Hz, 4.14, 6.47 s |  |
| `harriet` Harriet Moss | 199 Hz, 2.5, 7.67 s | 193 Hz, 2.38, 7.7 s |  |
| `deja` Deja Fontaine | 148 Hz, 2.64, 8.98 s | 168 Hz, 3.4, 6.66 s |  |
| `odell` Odell Reverb | 137 Hz, 3.45, 9.76 s | 110 Hz, 2.84, 9.44 s |  |
| `tayo` Big Tayo | 114 Hz, 4.49, 8.37 s | 123 Hz, 4.18, 7.96 s |  |
| `lou` Velvet Lou | 112 Hz, 3.55, 9.76 s | 108 Hz, 3.26, 9.04 s | 134 Hz, 5.33, 7.46 s |
| `wren` Wren Calloway | 178 Hz, 3.0, 9.16 s | 176 Hz, 2.65, 9.23 s |  |
| `pearl` Auntie Pearl | 158 Hz, 3.74, 9.17 s | 162 Hz, 3.32, 8.69 s |  |
| `tommy` Tommy Tapedeck | 134 Hz, 4.67, 8.08 s | 130 Hz, 4.39, 7.81 s |  |
| `lucho` Lucho Ventura | 157 Hz, 3.57, 7.96 s | 134 Hz, 3.57, 8.92 s |  |
| `cass` Cass Meridian | 179 Hz, 1.98, 6.92 s | 192 Hz, 2.41, 7.13 s |  |

Chatterbox runs (CPU, 3 threads, box loaded): trent: 895.8 s for 7.24 s of speech (123.7 s per s; exaggeration 0.6, cfg 0.5, seed 21); lou: 552.0 s for 7.64 s of speech (72.3 s per s; exaggeration 0.35, cfg 0.3, seed 24); ambrose: 291.4 s for 7.56 s of speech (38.5 s per s; exaggeration 0.25, cfg 0.3, seed 23); birdie: 282.0 s for 7.32 s of speech (38.5 s per s; exaggeration 0.45, cfg 0.4, seed 22).

## Where I think neither option fits (from the signal and the model's limits, not from listening)

Kokoro has no preset for an old voice, a whisper or a very low rumble, and Chatterbox's one built-in voice is a single adult male-leaning timbre.

- **Wren Calloway** (dreamy, whispery): none of A, B has a whisper; both are fully voiced (pitch median 178 and 176 Hz). A slow speed and a dark mix is the nearest Kokoro gets.
- **Birdie Lowe** (older woman) and **Ambrose Fitch** (older man): no Kokoro preset or mix reads as old; their pitch medians (A 154 and 110 Hz, B 167 and 125 Hz) are ordinary adult values. Option C does not help: it is one default voice for everyone. The honest route for age is a different engine with an elderly speaker, which needs a reference recording or a designed voice; neither is allowed or tried here.
- **Odell Reverb** (very slow, very low): B drops the median to 110 Hz at speed 0.82 against 137 Hz for A, which is the nearest. Nothing here is a true bass voice.
- **Pat, the producer** (an AI insisting it is human, gender unstated): A and B are both female-sounding presets. If the owner wants the joke to land, the flat, overly even read is the point, not a new voice; both options give that read.
- **Cass Meridian** (a curious music nerd): A has the flattest pitch track of the set (sd 1.98 semitones; B 2.41), so "curious" may read as bland.
- **Mo Clement** (voice like a low bass line): A and B medians are 116 and 119 Hz, mid-low, not deep. Only Trent A (94 Hz) and the Chatterbox clips (see per-voice table) go lower.
- **Option C overall**: all four Chatterbox clips share one default voice (pitch medians 136, 134, 108 and 130 Hz), so they differ in delivery (wider pitch movement, sd 4.5 to 5.4 semitones against 3.4 for Kokoro A) and not in who is speaking. I could not check that no word was dropped or added (no speech recogniser was run).

## Rules kept

- No cloned or sampled voice of a real person and no preset named after or imitating one. The two parody impressionists (Vinnie Impressions, Rudy Falco) are NOT sampled for that reason; when they are baked they should be ordinary invented voices, with the impression carried by the written lines and the on-air parody framing (owner's rule 4).
- Nothing left this machine: no outside service, key or account. Only downloads were Python packages (`kokoro-onnx`, `soundfile`, `pyloudnorm`, `scipy`, `chatterbox-tts`, reinstalled after the container restarted) and no model download (Kokoro and Chatterbox weights were already in scratch and the Hugging Face cache). ElevenLabs was not touched.
- Licences as read by the 27 Nov lane: Kokoro-82M Apache-2.0; Chatterbox MIT (Hub metadata). I read no full licence text and did not check whether Chatterbox output is watermarked.

## Not verified, plainly

Nothing was heard. No in-game test, no browser run, no phone. The numbers say the clips are level and in range; they do not say any voice is good or fits its character.

## Files

`index.html`, `choices.json`, `metrics.json` (per clip), `README.md`, and the clips `<id>-A.mp3`, `<id>-B.mp3` for 27 voices and `<id>-C.mp3` for four. Working scripts and raw audio stay in the scratch folder.