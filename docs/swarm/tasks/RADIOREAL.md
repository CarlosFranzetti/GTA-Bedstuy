# RADIOREAL (30 Nov 2026): the RADIOCLEAN prototype and mock made the real thing

Lane RADIOREAL (Maya). Owner: "I want links to auto populate [the] last 20 or so streams ... clean it up ... play seamlessly ... blocked stations: move those to the side"; he said "yes that's right go ahead", then "I want this pushed asap".
Status: PAUSED by the owner, PARTIAL. Not committed by the lane. Nothing heard. Nothing seen in the running game yet.

## On by default now (in the tree, not deployed by the lane)
- SoundCloud auto-fill (`radio2On()` true unless `?radio2=0`); hip hop and Radio SC keep their pools; hand pool is the fallback; offline fails at once as before.
- Prewarm of neighbouring SoundCloud stations on desktop tiers only (AudioSystem passes `phone` to RadioDirector).
- NEW in-game radio screen (`src/ui/RadioUi.ts` rewritten, `radio.css`): now on, volume, Stations, More stations (run time), My music, Advanced. The OLD screen is NOT behind a switch: it is recoverable with `git show HEAD:src/ui/RadioUi.ts` (and the old test). It has only been seen in jsdom tests, never as a picture or in the game: the lead should look (scripts/dev/radioclean/now.ts renders it) before a plain-message deploy.
- /radio page: closed "More stations" for failing stations (`src/radio/ui.ts`).
- Menu row renamed "Radio stations"; shop / deck messages now say "My music".
## Tests
tsc clean. tests/unit/radio 35 green, tests/unit/audio 704 green (6 skipped), tests/unit/ui 474 green (before a one-line test fix, radioui re-run green).
## Not done
Gap medians before and after; the load()-on-existing-widget trial (note: next-set already uses `load(url,{auto_play})` on the station's widget in `sync()`; one frame shared across stations was not built); in-game run (`scripts/dev/radio-ingame.mjs` not written); the two screenshots; radiopage-live / radiopage-ux re-runs; single-file byte count.
## For src/main.ts (lead only)
Gamepad: replace `if (panels.top === 'radio') { if (d === 'back') panels.back(); return; }` with `if (panels.top === 'radio') { radioUi.navigate(d); return; }`.
## Next step
Render the new screen (now.ts) and look at it at 390 px and desktop, then the in-game run with the network open.
