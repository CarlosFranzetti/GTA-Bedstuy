# STOPS3 (seat Tomas), 24 Dec 2026: the last one-frame stops in play

Status, 00:05 UTC 25 Dec: HANDING BACK. Items 1 and 2 done, item 3 one fix, all probed twice (below); five test folders green.
No line for `src/main.ts` is needed. `carDamage.ts` not touched.
This file is kept current; read "State of each item" first.
Brief: in order (1) hair of a new look (14 to 26 medians in STOPS2's run 2), (2) a police car arriving (about 13), (3) a very
large lot (12.8). Output must be identical (geometry fingerprints before and after). `carDamage.ts` is left alone, only measured.
Nothing here is measured on a real graphics card; the probe stubs the drawing. Milliseconds are this box's: read ratios.

## State of each item
1. HAIR (and every other piece of a person). DONE, same bytes. The cost was `RayMesh.hit` in `src/entities/models/pedPiecesKit.ts`:
   every ray against every triangle of the head (about 3,150) or torso (about 1,300); a hair style casts 1,700 to 7,300 rays.
   Now each `RayMesh` builds a tree of boxes over its triangles (1.5 to 2 ms a person in node) and a ray tests only the triangles in
   the boxes it passes, with the plain loop's arithmetic. A minimum and a count do not depend on order, so the answer is the plain
   loop's bit for bit. The plain loops are kept as `hitSlow` and `crossingsSlow` (the test's reference).
   - Fingerprints: every piece (all attributes and the index) of all 100 people at hi and mid, before and after: 200 of 200 equal
     (`STOPS3_OUT=<file> npx vitest run tests/unit/entities/stops3-pieces.test.ts`, then compare the two files).
   - Rays: 163,712 rays on 8 people (field rays, axis rays with zero components, random rays, rays from mesh vertices), nearest hit
     and crossing count each compared with `Object.is`: all equal. Plain 8,307 ms, indexed 253 ms.
   - Node, quiet box, all pieces of a person at the hi level: median 93.7 -> 4.8 ms, sum over 100 people 9,481 -> 883 ms
     (mid level: 10.2 -> 3.1 ms). The worst single person (289 ms) is now 10 to 35 ms (the 73 ms in the list is the first call, cold).
   - Also: `personPiecesSteps` (pedPieces.ts) and `separatePiecesSteps` (pedMesh.ts): the forge now pauses after the ray index and
     after the hair, each beard, the hat and each accessory (same calls, same order; `personPieces` runs the generator to its end).
   - Memory: the tree is about 110 bytes a triangle (500 kB a person at hi) and lives as long as the `Ctx`, which is dropped when
     the level is built, as before. No canvas.
2. POLICE CAR ARRIVING. DONE, same node chosen. The stop was `TrafficAgent.resync`: a `for in` over all 84,131 lane nodes of
   the real map, run three times for each police car (the two lane followers of `CopAgent`, then `setPursuing`): about 25 ms each
   in node. New `src/entities/laneIndex.ts`: the nodes in 40 m cells, in the order the plain loop meets them; a query scores only
   the nodes of the cells within the 80 m reach with the plain loop's arithmetic, ties go to the node the plain loop meets first.
   Graphs under 512 nodes (hand-made ones in tests) take the plain loop. The fallback (no node ahead: the plain nearest) is unchanged.
   - Test `tests/unit/entities/stops3-lane-index.test.ts`: 2,002 poses on the real map (on a node, knocked off line, anywhere at any
     heading, on cell corners, far outside, NaN): the same node every time. Plain 49,914 ms, cells 206 ms (about 25 ms -> 0.1 ms a call).
   - It also serves every other `resync` (a car that lost its target or finished backing up).
   - LIMIT: the index is made the first time a graph is asked and assumes the graph does not change after (true of both maps).
   - NOT touched: `CopSystem.spawn`'s scan of the node array when 24 random picks miss (a plain array loop, well under a
     millisecond in node), and `grid.nearestLaneNode` on the real map (an array scan of 84,131 nodes every 0.5 s per chasing car).
3. LARGE LOT. ONE FIX, same output; a lot is still one piece of work.
   - Node, each of the 4,535 lots of the first rings built alone through `buildRealBuildings`: median 1.24 ms, 99th percentile
     7.7 ms, worst 19.6 ms (an apartment house); `LotBatch.flush` is half of the sum. So no lot is 12 medians of building work.
   - In the probe (run 1 below) the worst lot frame was 6.2 medians and 42 percent of it was `splitMeshesIntoCells`: a streamed lot is
     built with cells of 1,000 km, so nothing is ever split, but a mesh over 6,000 triangles (a big apartment house) was still
     binned triangle by triangle with a text key, copied whole and thrown away. `src/render/Culling.ts`: `inOneCell` (the same cell
     arithmetic, no text, no copy) and `splitMeshesIntoCells` skips the split when it says one cell: the mesh was left whole
     before and is left whole now. Test `tests/unit/render/stops3-one-cell.test.ts` (600 geometries: `inOneCell` is true exactly
     when the split gives at most one part; a one-cell mesh keeps its object and geometry, a two-cell mesh is split as before).
   - The 12.6 to 12.8-median lot frames (STOPS2's run 2, and my "before" run) are NOT explained by lot work: STOPS2's had 7 percent
     of its samples in the lot builder, and my after-run 1, with no lot change yet, had 6.2 at worst. A collection or the box.
   - NOT DONE: cutting one lot's build into slices (builder, flush, merge are one call). By the node numbers it is not needed.
4. SMALL EXTRAS, same output: `RayMesh`'s constructor fills a typed array in place (it built a list of 9 numbers a triangle and
   copied it: garbage that showed as a collection in the forge slice); `skinMaterialSteps` pauses between the eye patch and the
   rasteriser (they were one slice, 5.6 medians in run 1).

## Probe runs (the drawing is stubbed: `--nodraw`; milliseconds are main-thread time outside the draw call)
`scripts/dev/picfix-stream.mjs`, the same 741 m and 2,224 frames, tier MEDIUM, real map, player presses Space after 1.5 s (no wait on
the title), non-minified hosted builds. BEFORE is the tree of 23:10 UTC without my files; AFTER RUN 1 has items 1 and 2 only (no lot
fix, no extras). Run back to back, 23:12 to 23:22 UTC, load average about 3. Summary tool: `scripts/dev/stops3-summary.py name=file ...`.
Files: `docs/swarm/tasks/stops3/stream-before.json`, `stream-after-run1.json`.

| 741 m, 2,224 frames, medium, no wait | before | after run 1 |
|---|---|---|
| median frame outside the draw | 13.0 ms | 12.9 ms |
| worst frame | 40.5 medians | 18.6 medians (a car's dent rebuild) |
| frames over 20 medians | 1 | 0 |
| frames over 10 medians | 7 | 2 (both dent rebuilds) |
| frames over 5 medians | 47 | 32 |
| time over 5 medians, summed | 145 medians | 56 medians |
| worst `forge` slice (looks made in play) | 16.2 medians | 6.3 medians |
| worst `cops` step | 6.4 medians | 1.9 medians |
| worst `buildings` step | 12.6 medians | 6.2 medians (no lot change in this run) |
| worst `traffic` step | 36.8 medians | 5.1 medians |
| looks built at once in a newcomer's frame | 1 | 0 |
READ WITH CARE: one run each. The forge works by the clock, so which look is ready when differs between runs: BEFORE had one
look built at once in the spawn frame (its 36.8-median `traffic` frame, very likely; the profile of that run could not be lined up
with the frames, so it is not proven) and AFTER had none. The `buildings` column moved with no lot change: that is run-to-run noise
of this size. The forge and police numbers agree with the node measurements above; the rest is not proven by one pair of runs.
PAIR 2 (23:48 to 23:59 UTC, after the test folders had finished; the same BEFORE build, AFTER is the final tree with the lot fix and
the extras; both profiles lined up). Files: `stream-before-run2.json`, `stream-after-run2.json`.

| 741 m, 2,224 frames, medium, no wait | before, run 2 | after, run 2 (final tree) |
|---|---|---|
| median frame outside the draw | 15.6 ms | 15.1 ms |
| worst frame | 21.3 medians (hair of a new look) | 10.6 medians (a person's spawn, a forge slice and a collection together) |
| frames over 20 medians | 2 | 0 |
| frames over 10 medians | 8 | 1 |
| frames over 5 medians | 51 | 20 |
| time over 5 medians, summed | 147 medians | 26 medians |
| worst `forge` slice | 20.2 medians (`buildHair`, 86 to 89 percent) | 3.7 medians |
| worst `cops` step | 9.3, 8.3, 8.2, 5.8 medians (`resync`, 66 to 68 percent) | 3.7 medians, once (no police function in its samples) |
| worst `buildings` step | 6.2 medians | 3.6 medians |
| worst `traffic` step | 6.3 medians | 5.7 medians |
| a car's dent rebuild (not mine) | 11.5 medians | 6.6 medians (another crash; not the same event) |
Both pairs agree on the forge and the police. The lot column is 12.6 / 6.2 / 6.2 / 3.6 over the four runs: the last is the only one
with the lot fix, and the spread without it is as large as the gain, so the lot fix is shown by its test and by the 42 percent
share it removed, not by this column.
What is at the top in the final tree (after, run 2):
1. A car's dent rebuild after a crash: 6.6 medians here, 18.6 and 10.6 in after-run 1 (`updateDents > apply`, 66 to 77 percent).
   The lead's file. It is the worst single stop of a drive in three of the four runs that had a crash.
2. Frames of 6 to 7.4 medians where 38 to 63 percent is a collection and no part is over 5: about a dozen. Garbage from many
   small sources (looks, lots, matrices), not one function. The next gain is fewer short-lived arrays, not another index.
3. First car of a type made in play (5 to 6 medians, in `traffic` or in the draw preparation), as in pair 1.
4. A look's `clothExtras` (collars: `neckCollar > outerRadii`) at 21 to 30 percent of two 6 to 10-median frames: the next piece of a
   look worth a pause or an index, in the garment code. Not touched.
5. The one `cops` step of 3.7 medians has no police function in its samples; it may be the first build of the lane index (once a
   session, about 84,000 nodes). If so, one line in `TrafficSystem`'s constructor would move it to the loading screen. NOT DONE,
   not proven.

Earlier, after run 1 (kept for the record):
1. A car's dent rebuild after a crash: 18.6 and 10.6 medians (`updateDamageVisual > updateDents > apply`, 43 and 77 percent of
   those frames; a third of the first was a collection). The lead's file, left alone as told. It is now the worst stop of the drive.
2. A forge slice: 6.3 medians (half of it a collection; `makeCtx > RayMesh` 13 percent: the extras above) and 5.6 (eye patch and
   rasteriser in one slice: now two).
3. A lot: 6.2 medians, 42 percent `splitMeshesIntoCells` (fixed after this run), 33 percent the lot builder.
4. First car of a type made in play: 5.1 medians in `traffic` (`spawnTraffic > Vehicle > buildCarModel`), and 6.4 in the draw
   preparation (`CarLod.place > build > farSource`): STOPS2's car warm-up runs on the title only, so a player who starts at once
   still meets these. Not touched.
5. Seven frames of 6 to 8 medians with half their time in a collection and no part over 5: garbage, not one function.

## Tests (each folder alone, `--maxWorkers=1`, 23:26 to 23:48 UTC, on the final tree)
entities 1,304 passed, 4 skipped. render 385 passed. world 1,156 passed, 5 skipped. game 684 passed, 7 skipped.
sim 272 passed, 7 skipped, 2 todo (23 files; 5 files skipped as before). `npx tsc --noEmit` clean.
New: `tests/unit/entities/stops3-pieces.test.ts` (1 runs, 1 only with `STOPS3_OUT`), `tests/unit/entities/stops3-lane-index.test.ts` (2),
`tests/unit/render/stops3-one-cell.test.ts` (2). No pinned number changed, no behaviour test loosened.
After the last two small edits (RayMesh's typed array, the pause after the eye patch) the piece fingerprints were compared again:
200 of 200 equal; the five folders above ran after those edits.

## Files touched
`src/entities/models/pedPiecesKit.ts` (RayMesh: tree of boxes, `hitSlow`, `crossingsSlow`, constructor), `src/entities/models/pedPieces.ts`
(`personPiecesSteps`), `src/entities/models/pedMesh.ts` (`separatePiecesSteps`, one `yield` in `skinMaterialSteps`),
`src/entities/laneIndex.ts` (new), `src/entities/TrafficAgent.ts` (`resync` asks the index), `src/render/Culling.ts` (`inOneCell`),
`scripts/dev/stops3-summary.py` (new), three test files, `docs/swarm/tasks/stops3/` (four probe files).

## Not done, not verified
- Nothing measured on a real graphics card, on tier high, on the phone tier or on the grid map. The probe stubs the drawing, so
  texture and buffer uploads are not in any number here.
- One lot is still one piece of work (worst 19.6 ms in node).
- First car of a type in play, the collars of a look, the dent rebuild, the collections: found, not touched.
- Build sizes not measured (about 9 kB of new source in the game).
- While restarting my own test run I stopped test processes by a broad name match; the only ones running were mine as far as
  the process list showed.
