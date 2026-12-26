# TALKTHEMES (Ivo Santangelo), 26 Dec 2026

Owner: "add some sound effects and motifs and mini theme songs to the talk radio shows"; update the radio review.
Status: built and tested by measurement. NOBODY HAS HEARD ANY OF IT.

## What is in

- `public/voice/themes/`: 15 themes, outros and motifs, 4 advert tags, 20 effects (9 made in code, 11 CC0 from Freesound,
  listed in `docs/CREDITS.md`). 69 mp3 plus index.json, 2,113,182 bytes. Render: `python3 scripts/dev/talkthemes/compose.py`.
- `src/audio/voice/themes/catalogue.ts`: show -> theme, advert -> tag, the hand-placed cue sheet (11 airing shows), `decorate`.
- `src/audio/voice/themes/player.ts`: loads on first use, plays on the voices' output, theme dips to 0.22 and is gone 2.8 s
  after the host starts, punchline effects and motif cues at least 18 s apart. A missing file is silent.
- Small changes in SpeechPlayer (`ResolvedLine.pre/post`), TalkStation (bed silent under the theme), VoiceHub, fx.ts
  (only `[sfx sting]` still beeps where there are no files, i.e. the single-file build). Script texts unchanged.
- Hosted and native only. Single file 11,323,753 -> 11,324,241 bytes (+488). `src/main.ts`: no change needed.

## Measured

- Themes -18.4/-18.5 LUFS (loudest 3 s), outros -19.4/-19.5, motifs -19.3 to -19.6, stings -19.4, effects -18.8 to -22.4.
  File peaks all at or below -1.5 dBTP.
- Show samples (game's schedule, mixed offline): theme alone -19.3 to -21.0 LUFS, voice after it -16.8 to -18.2,
  whole -17.0 to -18.3; true peak up to +0.7 dBTP on one sample (Dear Lorraine, mp3 overshoot), the rest below 0.
- Tests: audio 769 passed, 2 skipped; radio 43 passed; tsc clean.
- /radio page (hosted build, headless): theme files answered 200, "On air", no page errors.

## Review page

`scripts/dev/radiodeck/` (build.py, sample-entry.ts, index.html, check.mjs). New first tab "New". New ids:
`theme:show-<name>`, `fxnote:stings`, `fxnote:all`, `fx:<name>`, `sting:<kind>`. Old ids unchanged.
Build: `python3 scripts/dev/radiodeck/build.py <deck dir> <out dir>`; check with `check.mjs` through swarm-render.sh.
check.mjs: 0 failures, 0 page errors, desktop and emulated phone.

## Not done or not verified

- Nothing heard. Not tried on a real phone. The car radio in the running game was not played here.
- Six themes are not heard in game until their shows are recorded: board, phonestudies, defender, quiz, wisdom, laststop.
  Their review cards have the music only.
- The review samples mix the game's own schedule but without the voices' radio polish.
- Station breaks get no tag (on purpose).
