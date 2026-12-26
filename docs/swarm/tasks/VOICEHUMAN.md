# VOICEHUMAN: more human performances for Mercer in the Morning and Flip That Brownstone (26 Dec 2026)

STATUS (08:45 UTC): samples only, nothing in `src/` or `public/` changed. Nobody has heard any of it.
Owner: "More human pauses and voice" (Flip), "More personality for buck more human" (Mercer).

## Found
- The hosted game airs only recorded lines. In the first 80 s of Mercer the caller Hakim is NOT recorded, so Buck says
  "Hakim, that is outrageous!" to nobody (same for Tanya, Dev and Gerald later in the show).
- See the measurements table below (added at the end).

## How (scripts)
`scripts/dev/voicehuman/`: `now.mjs` (the game's own schedule), `scripts.py` (performances; C edits marked EDIT),
`kk.py` (Kokoro), `turbo.py` + `jobs.json` (Chatterbox Turbo), `build.py`/`mix.py`, `measure.py`, `check.py`.
Work folder: session scratch `vh/`. Samples: `docs/swarm/voice-samples/2026-12-26-human/`.
