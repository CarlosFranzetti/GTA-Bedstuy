# CUTPREP (seat Ilse Marrow), 1 Jan 2027: ship-ready "Drop Off" cutscene

## When the owner picks
Change ONE line in `src/game/npc/dropCut.ts` (`DROP_CUT_ID`, now 'dropoff-c'), then the release check. Only the named scene is
registered and bundled (the others are tree-shaken; `__gtaDebug.cutscene.play` of an unpicked one returns false). Picture A's or B's
film again needs the constant flipped first. No main.ts edit.

## How it plays
- The first time the drop-off street bit would start (Mon, Wed, Sat, 10 to 17, player on east Throop's pavement near the cart) the film
  plays INSTEAD of it: the film tells the whole thing, so replaying ask-and-run after it would be twice the same. Both men are then gone
  (as if he had bolted); the playable carry job comes on a later cart day.
- Waits (no film, no bit) while in a car, indoors, wanted; never during a mission; `Cutscenes.play` also refuses when down, vaulting,
  getting into a car. Bodies not loaded: asks every 2 s, gives up after 15 and does the street bit.
- Seen = the same per-device list as mission scenes (`cutscene/settings.ts`, localStorage), NOT the save slot; "New game" owes it again.
- Cutscenes off in Settings, grid map, phone tier, `VITE_FRIENDS=0`: the street bit as before, nothing marked.
- Skip: Space, Enter, Esc, tap, pad A or Start (the scene view's own).
- `Cutscenes` puts itself in `cutscene/extra.ts` `sceneRunner`, so no line in main.ts.

## Credits
`docs/CREDITS.md` section "Cutscene voices" and a THANKS line in `src/ui/creditsData.ts`.
LEAD MUST CONFIRM: (1) the wording against ElevenLabs' current terms (not read by this seat); (2) "Edgars" is a voice-library voice; such
voices can be a consenting person's own clone, so CREDITS says only that THIS project cloned no voice. (3) the folder README and MEMORY
say which voices; Los's is not the owner's own.

## Measured
- tsc clean. `tests/unit/game/npc` + cutscene-stage: 23 files, 151 tests pass; cutscene, credits tests pass (first batch 12 files, 106).
- `scripts/dev/cameo-check.mjs`: all ok (VITE_FRIENDS=0: no friends code or bodies; single file: none).
- In game (hosted build, low): the street trigger started `dropoff-c` by itself; Space ended it, player back at his mark, seen stored,
  0 page errors. Picture `docs/swarm/teams/sheets/cutprep-trigger.jpg` (church wide shot, 2.05 s, 603k triangles, 173 draws).
- NOT verified: sound (no voice file was requested in the 2 s run), the rest of the film from the trigger, touch/pad skip, play by hand.
  One page left playing the film under software rendering reached 7 GB in the renderer (stopped); stepping to 6 s crashed once.
- STATUS: done.
- Single file: 10,977,500 (commit 8f06666f) -> 10,977,641 bytes (+141), budget 12,000,000. No friends code in it.
- Hosted build: 22 mp3 + README in `voice/scenes/dropoff/` (343,288 bytes of mp3), also with VITE_FRIENDS=0 (files only, as before).
- Capture: `scripts/dev/cutprep-trigger.mjs <hosted dist> <out>`.
