# TALKTHEMES: themes, stings and effects for the talk shows (seat Ivo Santangelo, 26 Dec 2026)

Status: in progress. Nothing here has been heard by anyone.

Plan: audio rendered offline by `scripts/dev/talkthemes/compose.py` into `public/voice/themes/` (mp3, hosted and native
only, loaded on first use); cue sheet and show map in `src/audio/voice/themes/`; `ResolvedLine.pre/post` carries them
through `SpeechPlayer`; script texts and clip keys untouched. Then the review page (`scripts/dev/radiodeck`).
CC0 recordings: `scripts/dev/talkthemes/cc0/sources.json`.
