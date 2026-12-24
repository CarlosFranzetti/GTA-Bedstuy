# STOPS3 (seat Tomas), 24 Dec 2026: the last one-frame stops in play

Status, start: reading. Nothing changed yet. This file is kept current; read "State of each item" first.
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
3. LARGE LOT. MEASURED, nothing changed yet. In node, each of the 4,535 lots of the first rings built alone through
   `buildRealBuildings`: median 1.24 ms, 99th percentile 7.7 ms, worst 19.6 ms (an apartment house); `LotBatch.flush` is half of
   the sum. So no lot is 12 medians of work by itself. In STOPS2's run 2 the 12.8-median frame had only 7 percent of its profile
   samples in the lot builder: most of that frame was not lot work (a collection, or the box). Waiting for the new probe run.
