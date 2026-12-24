# STOPS2 (seat Marek), 24 Dec 2026: the short stops left after PICFIX

Status, 22:05 UTC: HANDING BACK. All five items built and tested in node; two probe runs in the browser (below); `src/main.ts` lines NOT applied (`STOPS2-main.diff`). This file is kept current; read the "State of each item" list first.
Brief: owner on an M4 Mac, browser, tier high, complains of short stops. PICFIX (section 2 of `PICFIX.md`) found them with
`scripts/dev/picfix-stream.mjs` and cured the people stops for a player who waits on the title. Left for this seat, items 1 to 5 below.
Nothing here is measured on a real graphics card. Milliseconds are this box's (software drawing, loaded): read ratios.

## State of each item
1. BUILDING LOT IN ONE FRAME (`bakeVertexAo`, 83 percent of the worst lot frame). DONE, same bytes.
   `src/world/buildings/facade.ts`: `AoIndex` (a grid of 0.75 m cells over the lot holding which openings and overhangs can reach each
   cell) and `bakeVertexAo(..., index)`; the old loop is kept as `bakeVertexAoSlow` and is the reference in the test. The product is
   taken in the same order, so the bytes are identical (tested on every lot of a built grid block for three seeds, 3,502 bakes and
   624,897 vertices, and on random boxes with vertices on the box faces). Node, a synthetic six-storey house 60 m wide (57,600
   vertices, 480 openings, 1,920 overhang triangles): plain 560 ms, indexed 2 ms index + 7 ms bake: about 60 times less. Small lots
   (under 4,000 vertex-by-box tests) use the plain loop. Test: `tests/unit/world/facade-ao-index.test.ts` (3).
   NOT DONE: slicing the rest of a lot build over frames (not needed if the probe agrees; see the table when it is in).
2. FIRST CAR OF A TYPE. BUILT, tested with stand-in builders; needs the `src/main.ts` lines.
   `src/render/carWarm.ts` (`CarWarm`): one job per type and per style that keeps a far model of its own (`sedan:coupe`, `cab:cab`):
   the near parts and the far model, made before the street needs them. `step()` once a frame on the title and in the pause menu,
   `stepSlow()` in play (one job every 45 frames), common types first. `CarLod` got `has(key)` and `warm(key, type, build)`;
   `disposeModel` is exported. Types that come from a model file are skipped. The police car (never drawn far) gets its near parts.
   NOT covered: a car's own look (`lookFor`: skins and trims by seed) is still made with the car. Each job is still one piece of
   work in one frame (a type is not cut): it is moved to a moment where nothing else is new. Test: `tests/unit/render/car-warm.test.ts` (4).
3. FURNITURE TILE. DONE in `src/world/roadnet/` (no main.ts line needed).
   `propsReal.ts`: `buildRealPropsSteps(opts, sliceMs)` is the old function as a generator that pauses when `sliceMs` have passed
   (checked per junction, street, corner, pole, tree and 128 m bucket); `buildRealProps` runs it to its end, so boot and tests are
   unchanged. `propsStream.ts`: option `buildSteps`; a tile is resumed once per `update` and put into the world only when whole;
   leaving before it is done forgets it; `settle` builds at once. `realWorld.ts` passes it with 2 ms a frame (`?propslice=0`: old way).
   Same order and same random draws: a tile made with a pause at every chance equals the tile made at once (colliders, every
   instance matrix, every vertex sum, lamps, counts), two tiles tested. Node: a tile is 124 to 174 ms whole; the longest single
   slice was 10 to 17 ms (10 to 14 percent), in varying places (one street with its trees, one bucket of meshes, a GC).
   CHANGE OF BEHAVIOUR to know: a streamed tile now appears some frames after it is asked for, not in the same call (a script
   that teleports and photographs must call `ringProps.settle(x, z)`, as before, or wait). Test: `tests/unit/world/roadnet-props-slices.test.ts` (2).
4. NEW-LOOK STOPS FOR A PLAYER WHO STARTS AT ONCE. BUILT, tested in node; NOT in `src/main.ts` yet (lines below), not yet probed in the browser.
   - `src/textures/painters/pedSkinPaint.ts`: `bakeSkinSteps` (a generator: pauses after the rasteriser, every 1,024 shaded texels,
     after each padding pass); `bakeSkin` is that generator run to its end, so the pixels are the same by construction and by test
     (hash equal on three people, also when another bake cuts in half way: the shared maps are overwritten, so the paused bake
     notices `bakeSerial` moved and starts over).
   - `src/entities/models/pedMesh.ts` (three small edits, no garment or hair code): `skinMaterialSteps`, `lookSteps` (dressed
     mesh, map in slices, then one detail level per slice), `lookReady`, `madeLooks`, `pickStreetLook`, `setLookDefer` and one line
     in `buildMhPedModel` (only for street picks, `opts.variant === undefined`).
   - `src/entities/models/pedForge.ts` (`PeopleForge`): while enabled (play), a street pick of a civilian look that is not made is
     queued and the newcomer is built as somebody who exists (same group, sex, age; then sex and age; then age: the rule the
     wardrobe already follows at its cap, so no pop; the person keeps that look). Not a civilian, or nobody of that age: built at
     once as before. `step(budgetMs)` once a frame works on the queue (default 1.5 ms, 3 ms in a cutscene); with an empty queue it
     thinks of new people from its own random stream until the wardrobe is full.
   - The street's random draws are unchanged (the pick is made first; a stand-in of the same age takes the same draws): tested,
     25 newcomers with and without the forge leave the stream at the same place.
   - Node numbers (this box): a whole look 1.6 s cold in 174 slices; in the 25-newcomer test 21 got a stand-in, 0 were built at
     once, 17 looks were made in slices, longest slice 41 ms (a detail level of clothes and hair: NOT cut, that code is the garment
     seats'). Tests: `tests/unit/entities/people-forge.test.ts` (11).
   - NOT DONE: a worker for the pixel work (the slices made it unnecessary for the map; the worker would not help the mesh part);
     uploading the finished map and buffers to the GPU ahead of the first wearer (one 512 px upload in that frame, as before).
5. `SavePanel.refresh` while closed. DONE: option `shown`; the menu and the phone pass it; a change while not shown only sets
   `stale` (both already call `refresh()` when they show the panel). Test added to `tests/unit/ui/game-save.test.ts` (23 green).

## Probe runs
Same probe as PICFIX (`scripts/dev/picfix-stream.mjs`, now also giving the forge its turn each frame: the game's own loop is stopped
in the probe), same 741 m and 2,224 frames, tier MEDIUM, `--nodraw`, non-minified build of a scratch copy with the main.ts lines.
The player presses Space 1.5 s after the game is ready (no waiting on the title). Compare with `scripts/dev/stops2-compare.py`.
The box was busier than in PICFIX's runs (median frame 32 ms against 21 and 14; load average 12): ratios to the median only.

RUN 1 (21:31 UTC; forge on; car types made one every 45 frames IN PLAY): `docs/swarm/tasks/stops2/stream-run1-forge-carwarm-in-play.json`
- No frame built a new look when a person arrived (13 such frames in PICFIX's no-wait run). 16 newcomers got a stand-in, 0 were
  built at once, 13 looks were made in slices during the drive, 4 were still queued at the end.
- Worst frame of a person: was 185 medians (the whole look in the spawn frame); now the longest forge slice, 30 medians: one detail
  level of clothes and hair, and inside it `separatePieces > personPieces > buildHair > shell > hit / fieldOf` is 60 to 75 percent.
  So the hair of the close level is the piece that still stops (20 to 30 medians, about a sixth of the old stop). After this run
  the level was cut into stages (dressed mesh, hair and hats, body parts, cloth extras, merge), so hair now stands alone; hair
  itself is NOT cut (garment seat's files): a cache by shape, hair and hat, or a field march in slices, is the next step there.
- A shading slice of the map (1,024 texels) was 6.8 ms here at the median: 0.2 medians.
- Car types in play: 46 jobs, the worst 16 medians, one every 0.75 s: that is a new hitch every second for the first half minute,
  worse than the two first-of-type stops it removes. CHANGED: car types are made on the title and in the pause menu only.
- Buildings: worst 12.5 medians (was 38 to 40: the lot whose AO bake took the frame is gone from the list). Furniture: worst 3.7
  medians (was 15.4).
- NEW, not mine: the worst frame of the run (47 medians) was a car's dent rebuild after a crash
  (`updateDamageVisual > updateDents > rebuild > subdivideNear / deformSoup`, `src/entities/models/carDamage.ts`): one frame.
  It did not happen in PICFIX's runs (no crash on the way). Worth a seat: rebuild over frames or at a lower subdivision.
- `cops` part: 16 medians once (PICFIX saw 25 and 10): not attributed.

RUN 2 (21:52 UTC; forge on, each detail level cut into stages; car types on the title only): `docs/swarm/tasks/stops2/stream-run2-forge.json`
The box was quiet in this run (median 16.1 ms, load average 2 to 4), close to PICFIX's "after" run (14.3 ms).

| same 741 m, 2,224 frames, medium | PICFIX before (no wait) | PICFIX after (waited on the title) | STOPS2 run 2 (NO wait) |
|---|---|---|---|
| median frame outside the draw | 21.4 ms | 14.3 ms | 16.1 ms |
| worst frame | 185 medians | 49 medians | 26 medians |
| frames over 50 medians | 13 | 0 | 0 |
| frames over 30 medians | 16 | 3 | 0 |
| frames over 10 medians | 38 | 26 | 14 |
| frames in which a new look was built for a newcomer | 13 | 0 | 0 |
| worst `buildings` step | 40 medians | 38 medians | 12.8 medians |
| worst `furniture` step | 9.4 medians | 15.4 medians | 1.1 medians |
| worst `traffic` step (people and cars spawn there) | 180 medians | 17 medians | 7.4 medians |
| time over 5 medians, summed | over 1,547 medians (top 24 frames only) | 304 (top 24 only) | 225 (all frames) |
(The two PICFIX columns come from its saved files, which keep only the 24 worst frames; its own table is the source of the counts.)
What is at the top now, run 2:
1. Hair of the close level, made by the forge in one slice: 26, 17, 17, 14 medians (`buildHair > shell > hit / fieldOf / skullR`,
   75 to 82 percent of those frames). 14 looks were made in the drive, so about one such frame per look. NOT CUT (garment seat's code).
2. A building lot: 12.8 medians (no single function over 9 percent; the AO bake is no longer in it).
3. A police car arriving: 13.4 and 11.4 medians (`cops.spawn > spawnAt > resync > TrafficAgent / CopAgent.setPursuing`). Not a
   model build. Not touched; another seat's.
4. Forge slices of 137 to 169 ms (9 to 10 medians) in two frames where the profile shows little of the bake (shade 4 to 5 percent):
   NOT ATTRIBUTED (a GC, or the first slices: rasteriser and the dressed mesh, `dressLod` was 24 percent of a 66 ms slice once).
Car types: 3 of 46 were made in the 1.5 s the probe spends on the title; worst job there 34 ms (2 medians).
NOT MEASURED: tier high (crashes the page in this probe on this box, as PICFIX found), a real graphics card, the grid map, the
phone tier, texture uploads (the probe replaces the draw), a waited run with these changes, the same run twice (one run each: the
difference between runs at equal code is not known; run 1 and run 2 differ in load by a factor of two).

## Lines for src/main.ts
`docs/swarm/tasks/STOPS2-main.diff` (made against the tree at 21:52 UTC; applied only in a scratch copy for the probe; `npx tsc` clean there):
- two imports (`PeopleForge`, `CarWarm`);
- after `const peoplePrewarm`: `peopleForge` (with `upload: (map) => renderer.initTexture(map)`: NOT exercised by the probe, which
  draws nothing; if it misbehaves on a real card, drop the option), `forgeOn`, `carWarmOn` (off on the phone tier: far models of
  types never seen would cost about 130 kB each), the type order and `carWarm`;
- in the frame callback after the `peoplePrewarm.step` line: car types one per frame while the title or the pause menu is up; the
  forge enabled and stepped (1.5 ms, 3 ms during a cutscene) while the game runs;
- both names in `__gtaDebug` (the probe reads them).
Switches: `?forge=0`, `?carwarm=0`, `?propslice=0`. Option for the lead: `while (carWarm.step()) {}` behind the loading screen
instead of on the title would cover the player who presses Space at once (46 jobs; the worst was 16 medians here, most far less).

## Tests
world 1,156 passed, 5 skipped (57 files, 21:30 UTC, before the last pedMesh and pedForge edits, which world does not import).
New: `tests/unit/world/facade-ao-index.test.ts` (3), `tests/unit/world/roadnet-props-slices.test.ts` (2),
`tests/unit/entities/people-forge.test.ts` (11), `tests/unit/render/car-warm.test.ts` (4), one case in `tests/unit/ui/game-save.test.ts`.
No pinned number was changed. No behaviour test was loosened. Build sizes NOT measured (about 20 kB of new source).
After the last edits (22:05 to 22:25 UTC, one worker): render 378 (38 files), textures 427 (23), ui 498 (48): green.
entities: 1,300 passed, 3 skipped, 1 FAILED in the folder run: `clothes-defects.test.ts` ("no bake captured"). That test replaces
`bakeSkin` with a recorder, and the game now calls `bakeSkinSteps`; while the folder ran, another seat added `bakeSkinSteps` to the
test's recorder (not my edit, no check loosened), and the file alone then passed (2 of 2). The whole entities folder was NOT run
again after that. sim, game and core were NOT run. `npx tsc --noEmit` clean at 22:15 UTC.

## Files touched
`src/world/buildings/facade.ts` (AO index), `src/ui/SavePanel.ts`, `src/ui/Menu.ts` and `src/ui/PhoneHud.ts` (one option each),
`src/textures/painters/pedSkinPaint.ts` (bake as a generator), `src/textures/painters/pedWardrobe.ts` (`wardrobeLooks`),
`src/entities/models/pedMesh.ts` (`skinMaterialSteps`, `geometryForSteps`, one line in `buildMhPedModel`, the block above `buildPerson`),
`src/entities/models/pedForge.ts` (new), `src/render/carWarm.ts` (new), `src/render/CarLod.ts` (`has`, `warm`, `disposeModel` exported),
`src/world/roadnet/propsReal.ts` (build as a generator), `propsStream.ts` (`buildSteps`), `realWorld.ts` (passes it),
`scripts/dev/picfix-stream.mjs` (the forge's turn per frame; forge and carWarm counts in the report), `scripts/dev/stops2-compare.py` (new).

## Not done
- Hair in slices or cached (the top stop left for a player who does not wait): in `pedHairPieces` and friends, the garment seats' files.
- A worker for the map: not built. The slices make the map cheap per frame (a 1,024-texel slice was 0.2 medians); a worker would
  not help the meshes, which are what still stops.
- The title screen still makes whole people (`PeoplePrewarm`), not slices; it could call `peopleForge.step(8)` instead for a smoother title.
- A car's dent rebuild after a crash (47 medians in run 1) and the police spawn (13 medians): found, not touched.
- A lot build is still one piece when it is big (12.8 medians at worst here).
