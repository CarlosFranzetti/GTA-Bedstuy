# RADIOLOOK (30 Nov 2026): looking at the new radio screen, the in-game run, the gaps

Lane RADIOLOOK (Ines). Status: IN PROGRESS (first ten minutes). Not committed by the lane. Nothing heard.
Plan: 1 render RadioUi from its class (scripts/dev/radioclean/now.ts + look.mjs; vite dev server on 127.0.0.1:5199) at 390x844 and 1280x800 closed / More / Advanced / My music with two failing stations; 2 in-game run
(scripts/dev/radio-ingame.mjs); 3 gap medians; 4 tests, tsc, single-file bytes.
Sheets: docs/swarm/teams/sheets/radiolook-*.png.

## Step 1 DONE: screen rendered (sheets radiolook-a-* and radiolook-b-*, phone 390x844 and desktop 1280x800; closed, More stations with 2 failing (kexp, u80s), Advanced, My music)
- Matches the mock. 0 targets under 44 px in every state, no horizontal scroll. Panel height closed 1,346 px phone (mock 1,455 with the volume row), 1,541 with More open, 1,705 with Advanced open.
- The showcase lacked a mixer and track name, so run "a" had no Volume row or set title: fixed in now.ts (showcase only), run "b" shows both.
- Only visible difference from the mock: a gold focus ring on the tuned row (programmatic focus on open; keyboard/pad cue). No change made.
## Step 2 first run (in-game, hosted build, network open): Boiler Room auto-filled: "The Glitch Mob | Boiler Room LA: heds", uploaded 2026-10-29 (#18 of the account's loaded list, 58 min), DJ "The Glitch Mob". 23 s to playing state, 29 s to first progress: swelled by the box (software GL + sim stepping), see step 3.

## Step 1b FIXED from the in-game picture (radiolook-game-phone-radio.png, radiolook-c-*): on a phone the "(source)" link sat inside the one-line ellipsis of the set title and was cut off. Now the title wraps to 2 lines and "Open the set" is its own gold line with a 45 px tall target (src/ui/RadioUi.ts renderNow, src/ui/radio.css). After: 0 targets under 44 px in all 8 showcase states (radiolook-c-*). In-game the screen opens from Menu > Radio > "Radio stations" (radiolook-game-desktop-radio.png, radiolook-game-phone-radio.png).
## Step 2 in-game results (hosted build, network open, canvas hidden, sim stepped by hand; radio switched on directly because tryEnter into the nearest car did not take; scripts/dev/radio-ingame.mjs)
| station | state | set (title) | uploaded | DJ for the announcer | tune to progress |
|---|---|---|---|---|---|
| Boiler Room | playing | Hannah Laing / Boiler Room LA: Teletech | 2026-11-04 (#17 of list) | Hannah Laing | 26 s (first tune, page under load) |
| Rinse FM | playing | Plastician - 25 October 2026 | 2026-12-01 (#1) | Plastician | 0.1 s |
| The Lot Radio | playing | Human Pitch with Simisea: Fishmans special | 2026-11-30 (#8) | "Human Pitch with Simisea: Fishmans special" (see below) | 0.3 s |
| Dekmantel | playing | Dekmantel Mix 521 - Ma Sha | 2026-11-24 (#1) | "Dekmantel Mix 521" (see below) | 0.1 s (playing state 4.5 s) |
| WNYC 93.9 (stream) | playing (media clock) | - | - | - | - |
All four SoundCloud sets are 39 to 120 minutes and dated within a month of the run: they come from the newest uploads, not the old hand list. Later runs: Boiler Room set 2026-11-19 (Osaka, 39 min) and 2026-11-19 (Rico, 50 min): so it differs per tune-in, as designed.
PROBLEM found: the announcer DJ name is taken from the title with `djFromTitle`; for The Lot Radio ("Human Pitch with Simisea: Fishmans special @ The Lot Radio ...") and Dekmantel ("Dekmantel Mix 521 - Ma Sha") it returns a show or mix name, not a DJ ("Simisea" / "Ma Sha"). The announcer would say that when thanking the DJ.
The 26 s first tune is the box (software GL plus the sim loop; ERR_INSUFFICIENT_RESOURCES on i1.sndcdn.com and the widget API appear in the log): not a number to quote, see step 3 on the light /radio page.
