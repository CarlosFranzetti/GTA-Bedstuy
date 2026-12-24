# SLOWDOWN (seat Ines), 24 Dec 2026: "framerate goes to crap, starts to get very very slow"

Status (start, about 16:00 UTC): reading code; nothing changed yet. Takes over from SPEED2 (GpuWarm and its edits are in the tree, never run in the game).

## Plan
1. Find what grows with play time or distance (long scripted route, there and back; samples of counts and per-subsystem cost).
2. Fix the cause, each with a test that fails before.
3. A governor that protects the frame time; pixel-ratio cap; hard caps on lists.
4. `?debug=perf` text the owner can copy and send back.

## Findings (16:05 UTC; code reading and a Node walk, nothing from a browser yet)
1. STOREFRONT SHEETS NEVER FREED (`src/world/buildings/mixeduse.ts`, class Atlas: append only). Node walk of the real world, tier high, a 1.2 km square
   (4.8 km), `tests/unit/world/slowdown-soak.probe.test.ts`: sheets of 2048 x 1024 go 5 -> 19 (awnings 2 -> 13, lit signs 2 -> 4, boards 1 -> 2),
   painted tiles 281 -> 1,902, and stay at 19 back at the start and through a second lap. Each sheet is an 8 MB canvas kept in memory plus the
   GPU copy with mipmaps (about 11 MB): roughly +270 MB after 4.8 km, more with every new street. Every new tile also re-sends a whole sheet.
   Grows with DISTANCE, never returns: the best match for "starts to get very very slow". Not yet seen in a browser.
2. CULLER HOLDS DEAD CARS AND PEOPLE (`src/render/Culling.ts` DistanceCuller.hiddenDyn): an object hidden for distance when it is despawned is never
   taken out of the set. Cars despawn at 190 m; the low tier culls at 190 m, so most despawned cars are kept for ever (heap growth with TIME on low,
   and on any tier once the view distance is lowered). Count not measured yet.
3. NO GOVERNOR ON HIGH. `PerfMonitor` only steps medium -> low once (and low -> phone on touch). An Apple Silicon Mac starts on high at pixel ratio
   1.5 to 1.75 with AO, DoF, bloom: nothing reacts if the frame time grows (a fanless laptop heating up is a POSSIBILITY, not measured).
4. Not growing in the Node walk (same numbers at the same place on lap 1 and lap 2): scene objects, meshes, geometries, streamed chunks, colliders,
   landmark sites, shadow-only casters. Lots and chunk records grow to the map's size once (13,956 -> 20,340 lots) and stop.

## Browser soak BEFORE any fix (16:20 UTC; tier high, real map, 1.2 km out and back, `scripts/dev/slow-soak.mjs`, file scratch slowdown/soak-before-high.json)
start -> back at start -> after standing still 15 s of game time (heap is after a forced collection):
- JS heap 1,150 -> 1,698 -> 1,753 MB: +65 MB per 300 m, EVERY segment, never down. THE BIGGEST GROWTH. Cause being attributed (allocation sampling run).
- GPU textures 450 -> 522 -> 529; GPU geometries 696 -> 1,021 -> 1,027; canvases 304 -> 373 (54 -> 76 megapixels); storefront sheets in view 5 -> 10.
- event listeners 1,103 -> 1,257 (+22 per 300 m); programs 113 -> 117; scene objects 30.4k -> 31.8k; draws and triangles do not trend.
- people 35 -> 39, cars 991 -> 1,013, physics bodies 22.6k -> 28.6k (lots loaded), DOM nodes 1,419 flat, timers 0, storage writes 6 -> 13.
- CPU per iteration: step median 11.8 -> 13.5, preparation 20.2 -> 23.5 (this box; +15 percent over 2.4 km).

## Changed files (so far)
- `src/world/buildings/mixeduse.ts`: storefront sheets are counted per streamed block and freed when no block holds them (`storefrontStreaming`,
  `releaseStorefrontUse`, `Atlas.collect`); a cached tile is reused only from the newest 2 sheets (`SHEETS_REUSED`), else repainted, so old sheets drain.
  Node walk after: live sheets 8 to 11 at every sample over two laps (was 19 and rising), 35 freed, no mesh drawn with a freed sheet.
  Test `tests/unit/world/storefront-sheets-soak.test.ts` (84 s; fails before: 19 > 12). A lit-sign sheet begun at night is lit at once.
- `src/world/roadnet/buildingStream.ts`: names the block while it builds, releases at dispose.
- `src/render/Culling.ts`: `DistanceCuller.prune()` every 120 updates; test `tests/unit/render/culler-prune.test.ts`.
- `scripts/dev/slow-soak.mjs` (new): the browser soak; `--alloc` lists what is still alive by allocation site.

## Not verified
Everything on a real graphics card.
