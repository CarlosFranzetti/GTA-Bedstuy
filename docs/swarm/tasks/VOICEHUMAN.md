# VOICEHUMAN: more human performances for Mercer in the Morning and Flip That Brownstone (26 Dec 2026)

STATUS (09:47 UTC): all eight files made; samples only, nothing in `src/` or `public/` changed. Nobody has heard any of it.
Owner: "More human pauses and voice" (Flip), "More personality for buck more human" (Mercer).

## Found
- The hosted game airs only recorded lines. In the first 80 s of Mercer the caller Hakim is NOT recorded, so Buck says
  "Hakim, that is outrageous!" to nobody (same for Tanya, Dev and Gerald later in the show).
- See the measurements table below (added at the end).

## How (scripts)
`scripts/dev/voicehuman/`: `now.mjs` (the game's own schedule), `scripts.py` (performances; C edits marked EDIT),
`kk.py` (Kokoro), `turbo.py` + `jobs.json` (Chatterbox Turbo), `build.py`/`mix.py`, `measure.py`, `check.py`.
Work folder: session scratch `vh/`. Samples: `docs/swarm/voice-samples/2026-12-26-human/`.

## Result
Samples and the measurement table: `docs/swarm/voice-samples/2026-12-26-human/README.md`.

## Why today's sounds read aloud (measured on the excerpts)
- No breaths, no grunts, no overlaps. Every clip is normalised to the same level (line loudness sd 0.2 to 0.6 dB).
- Flip's handovers are almost all alike (turn gap 0.32 s, sd 0.18). Buck is slow and level (2.49 words/s, 7.8 st).
- One Kokoro render per sentence: the same delivery each time; a `[breath]` in the script is only silence.
- Callers without recordings are cut, so Buck answers nobody.

## Left to do
- His ears. Nothing may replace a recording before his yes.
- If B or C wins: re-record the whole shows that way, in the game's clip format, with performance marks the player
  understands (per-line level, breath and grunt clips, overlaps). Not built.
- Record Hakim, Tanya, Dev, Gerald (or cut Buck's replies to them).
- Flip C has not been redone with Turbo takes. Turbo's speed here ran from about 10 to 45 s per take to over 4 min (loaded box).

## Word check (whisper base.en; names are often misheard)
- Flip B's 15 Turbo takes, one by one: every word heard; p02 reads as "your child at home" for "childhood home".
- Mercer B whole file 175 of 196 words, Mercer C 150 of 193; C's one big gap (Line one ... six years) was re-heard alone
  and is all there. B's gap "The mute button is pacing, Buck" (today's Boards clip) was not re-checked.
- NOT checked: mercer-now, mercer-A, flip-now, flip-A, flip-C (time).
