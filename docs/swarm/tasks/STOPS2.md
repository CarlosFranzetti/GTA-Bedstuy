# STOPS2 (seat Marek), 24 Dec 2026: the short stops left after PICFIX

Status, 21:35 UTC: all five items built and tested in node; the browser probe (after) is running; `src/main.ts` lines NOT applied. This file is kept current; read the "State of each item" list first.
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

## Lines for src/main.ts
`docs/swarm/tasks/STOPS2-main.diff` (42 lines of diff, made against the tree at 21:25 UTC; applied only in a scratch copy for the probe):
two imports, `peopleForge` and `carWarm` after `peoplePrewarm`, four lines in the frame callback after the `peoplePrewarm.step` line,
and both names in the `__gtaDebug` object. Switches: `?forge=0`, `?carwarm=0`, `?propslice=0`.

## Tests
world 1,156 passed, 5 skipped (57 files, 21:30 UTC). Others: see the end of this file when run.
