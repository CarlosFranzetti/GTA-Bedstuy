# STOPS4 (seat Irene), 25 Dec 2026: the dent rebuild after a crash, then garbage per step

Status, 01:27 UTC: HANDING BACK. Item 1 done and probed twice; item 2 found, lines for `src/main.ts` below, nothing else changed; five test folders green.
This file is kept current; the status line is the truth.
Brief: (1) the dent rebuild (`src/entities/models/carDamage.ts`, called from `Vehicle.updateDents`): 6.6 to 18.6 medians in
STOPS3's drives. The final shape must be identical to today's for the same impacts (fingerprints, minus zero = zero); repair,
dispose, recycling and save/load must cancel pending work. (2) If budget remains: the largest allocators per step.
Nothing here is measured on a real graphics card; the probe stubs the drawing. Milliseconds are this box's: read ratios.

## Plan for item 1
- Found: `updateDents` runs in `Vehicle.animate` (every step of every car), not in the contact itself; it calls `CarDamage.apply`,
  which rebuilds every part of the car in that one call whenever the hit list's signature changes.
- `CarDamage.request(impacts, damage)`: takes a COPY of the hit list (the list's objects are changed in place by later hits) and
  queues one job per car; a newer request replaces a waiting one (several hits in a moment = one rebuild), a running job finishes
  first. `CarDamage.step()`: called every step by the car; works for a small time budget, at pause points inside the stages
  (soup, split, bend, scuff, cracks, attributes). New geometry of ALL parts is swapped in together in one call, so no frame shows
  half a car. One job runs at a time in the whole game (the scratch buffers are shared), others wait in a queue.
- `apply()` stays: it finishes at once (cancels anything waiting), used by repair and by tests. `restore()` and `dispose()` cancel.
- Also: the undamaged soup of a geometry kept (small cache), scratch buffers reused in the split and the bend.
- Proof of "identical": `tests/unit/entities/stops4-dents.test.ts` writes fingerprints (`STOPS4_OUT=<file>`) before and after.


## Item 1, what is in the tree
- `src/entities/models/carDamage.ts`:
  - `CarDamage.request(impacts, damage)` / `step(ms = DENT_SLICE_MS)` / `pending`, `flushDents()`, `CarDamage.immediate` (tools and picture
    scripts: all at once), `DENT_SLICE_MS = 2`. The rebuild is a generator (`rebuildSteps`) with pause points: every 512 source
    triangles in the split, every 384 corners in the bend, every 3,072 in the scuff, every 8,192 rows in the attribute copy and the
    bounds, and between stages and parts. `commit` swaps the geometry of ALL parts in one call.
  - The long loops are plain functions called by the generator (`deformer`, `run` in the split, `copyRows`, `boxRange`, `farRange`,
    `scuffRows`): with the loop inside the generator the heap profile showed the bend allocating boxed numbers (not compiled by the
    fast compiler), and first rebuilds were slower.
  - One car is worked at a time in the whole game (`dentQueue`), in the order asked. A newer request replaces a waiting one; a job
    under way finishes first; the hit list is copied at the request. If the first car in the queue is no longer stepped, after 30
    calls from waiting cars they do its work, a slice a call (no dead lock; a car removed without `dispose` cannot block).
  - `apply()` gives what it always gave, all at once, and drops waiting work; `restore()` and `dispose()` drop it too. A dropped job
    is not taken as built (`sig = '?'`).
  - Buffers: a `Scratch` of reused tables (the split's output, the corner table, the 13-number memo, midpoint rows); the split's
    result stays in the scratch and is bent there (no copy); the undamaged soup of the last 10 geometries is kept (`baseSoup`,
    dropped when the geometry's positions change); `crackRibbons` makes no vector per glass triangle; the bounding box and sphere
    are worked out in two passes with pause points, with three.js' own arithmetic (tested equal to `computeBoundingBox` and
    `computeBoundingSphere`). Buffers allocated by one two-hit rebuild of a sedan, from the array sizes: 10.1 MB -> 1.6 MB.
- `src/entities/Vehicle.ts`: `updateDents` asks with `request` when its signature changes and calls `step` every step; a repair still
  goes through `apply([], 0)` at once. `checkSettled`: a parked car does not go to sleep while its dent is being built (a settled
  car is not stepped, so the dent of a parked car that was hit never landed: found by two existing tests).
  Impacts are not in a save: a loaded wreck gets the stand-in front dent through the same path. `Vehicle.dispose` -> `dmgRig.dispose`.
- IDENTICAL SHAPE: fingerprints of every attribute of every mesh (minus zero = zero), 5 car types (sedan, suv, pickup, hatch, bus),
  full and lite, 5 hit lists each on a fresh car and one after another on one car, plus the repaired car: 110 of 110 equal to
  commit `aae83be4`. Files `docs/swarm/tasks/stops4/dents-before.json`, `dents-after.json`
  (`STOPS4_OUT=<file> npx vitest run tests/unit/entities/stops4-dents.test.ts`).
- NODE TIMING (quiet box, sedan, a whole rebuild; old and new run back to back three times, 200 warm rebuilds each):
  first versions of the change: median 16.9 / 17.4 / 17.6 ms -> 15.0 / 16.8 / 15.3; final tree (two runs): median 14.5 and 11.9 ms,
  best 12.1 to 12.9 -> 9.5 to 9.7 ms; first calls on 25 fresh cars: median 16 to 19 -> 11.2 to 11.7 ms.
  In slices at the finest cut: 4,733 slices, median 0.06 ms, 99th percentile 0.4 ms, worst 2.3 to 2.8 ms (a first call), at most 143
  pause points a car. With the 2 ms budget a dent lands about 6 to 8 steps after the hit ON THIS BOX; nobody has seen the delay.
- Where a rebuild's time goes (profile, warm): the bend and its field 56 percent, the split 10, attributes 8, scuff and glue 8.
  Not made faster: the field is evaluated 4 times a corner for the normals (`Math.hypot` there cannot be swapped without changing bits).
- EXISTING TESTS CHANGED (each compared in the very step of the hit; each now steps until the geometry or material changes, at
  most 400 steps, then makes the same comparisons): `car-damage.test.ts` "wires into the vehicle", `vehicle.test.ts` "dents the paint
  hull above 0.3 damage", `models.test.ts` "heavy damage lifts the hood and darkens the paint". No number pinned or loosened.
- NEW TESTS, `tests/unit/entities/stops4-dents.test.ts` (6): fingerprints and timing; slices give the same car, never half a car, the
  same bounds as three.js; a newer request replaces a waiting one and the list is copied; repair, dispose and `apply` drop waiting
  work; one car at a time and no dead lock; tint and `immediate`.
- SLIP: for about a minute at 00:22 UTC the tree did not compile (two edits of one change; autosave `0cbc4677` caught the first).

## Item 2, garbage: what the profile says (nothing changed in the simulation)
`BENCH_SIM=1 BENCH_PROF=<file> npx vitest run tests/unit/sim/bench-sim.test.ts` (3,000 steps, grid world, sampling heap profile that
also counts collected objects): 1,332 MB sampled, about 440 kB a step. By function (self):
1. 13.0 percent, 173 MB: `Map.set` on the per-step map of entities by body id, cleared and filled again every step. `src/main.ts` does
   the same at line 1025 (`entityById.clear()` then a `set` per vehicle, cop, pedestrian and the player). A cleared Map throws its
   table away and grows a new one. Checked alone in node: 150 entries, 60,000 rounds: 647 scavenges with clear and refill, 0 when
   the map is kept and only rebuilt when its size differs. THE LEAD'S FILE: lines in the report (and below).
2. 7.2 percent, 96 MB `World2D.raycast` (called by `TrafficAgent.update`), 5.6 `TrafficAgent.update`, 4.4 `World2D.processDynamic`,
   5.8 + 4.7 + 1.7 `Vehicle.update`, `integrate`, `springs`, 2.7 `Math.hypot`: by the look of the code these are boxed numbers (a
   number handed to a function that is not inlined, or made in code not yet compiled by the fast compiler), plus small result
   objects (`rayShape`, `considerRay`: one per hit tested). No single array or list. Removing them means passing numbers through
   scratch arrays or swapping `Math.hypot` for a square root, which changes the last bit of results and so the seeded runs: NOT DONE.
3. 4.3 percent `next` and 0.7 `values`: `for of` loops in `Vehicle.animate` and in the bench itself, in code not yet compiled.
4. The dent rebuild was about 8 percent of the bench's bytes in this profile (taken when its loops were still inside the generator).
READING: the 6 to 7.4-median frames that are 38 to 63 percent collection in the drive are too long for the small collections this
kind of garbage causes; they look like full collections, driven by large buffers (lots, looks, dents) made and dropped. The dent's
share of that is cut (10.1 -> 1.6 MB a rebuild). Lots and looks were not touched. This reading is NOT proven: the probe gives no
collection type.

### Lines for `src/main.ts` (NOT applied; the map then has the same content as today at the point the contacts are handed out)
At line 1025 replace `entityById.clear();` with `let entityCount = 0;`; after each of the four `entityById.set(...)` calls of the
block (vehicles, cops, pedestrians, player) add `entityCount++;`; and after `entityById.set(player.body.id, player); entityCount++;` add:
```ts
    if (entityById.size !== entityCount) { // somebody left since the last frame (or an id came twice): start the map again
      entityById.clear();
      for (const v of traffic.vehicles) entityById.set(v.body.id, v);
      for (const v of cops.cops) entityById.set(v.body.id, v);
      for (const p of traffic.peds) entityById.set(p.body.id, p);
      entityById.set(player.body.id, player);
    }
```
The only other readers are the contact loop and the position sync at line 1040 (`entityById.values()`, order does not matter there).
Not run in the game by this seat.

## Probe runs (the drawing is stubbed: `--nodraw`; milliseconds are main-thread time outside the draw call)
`scripts/dev/picfix-stream.mjs --q medium --nodraw`, the same 741 m and 2,224 frames as STOPS3, real map, non-minified hosted builds.
BEFORE is the tree of 00:25 UTC with `carDamage.ts` and `Vehicle.ts` of commit `aae83be4`. Pair 1: 00:36 to 00:46 UTC (AFTER = the
first version: slices, tables reused); pair 2: 00:55 to 01:10 UTC (AFTER = the final tree). Back to back, load average about 3.
Files: `docs/swarm/tasks/stops4/stream-before.json`, `stream-after.json`, `stream-before-run2.json`, `stream-after-run2.json`.

| the frames with dent work in the worst 24 of each run | before 1 | before 2 | after 1 (first version) | after 2 (final) |
|---|---|---|---|---|
| median frame outside the draw | 15.2 ms | 15.0 ms | 14.7 ms | 14.9 ms |
| frames with dent work, in medians | 22.0, 8.0, 5.2 | 7.8 | 8.0, 7.4 | 5.9 |
| share of those frames that is dent work | 55, 66, 8 percent | 71 percent | 11, 15 percent | 2 percent |
| dent work in the frame, in medians | 12.1, 5.3, 0.4 | 5.5 | 0.9, 1.1 | 0.1 |
| share of those frames that is collection | 23, 3, 1 percent | 1 percent | 41, 40 percent | 62 percent |
| worst frame of the run | 22.0 (the dent) | 10.6 (a lot, 45 percent collection) | 10.9 (a lot) | 22.4 (a lot: `mergeCasters > shadowOnlyMesh`) |
| frames over 5 medians | 23 | 29 | 19 | 19 |
READ WITH CARE: the crashes are not the same events from run to run. What the pairs show: the dent work in one frame went from 5
to 12 medians to about 1 median or less. The frames a slice is seen in after the change are collection frames (40 to 62 percent)
of the kind STOPS3 counted a dozen of; whether the dent's own buffers set those collections off is not known (the final tree
allocates 1.6 MB a rebuild against 10.1).
NEW, not mine, seen once: a `buildings` step of 21.4 medians in after-run 2, frame 928: `mergeCasters > shadowOnlyMesh >
computeBoundingSphere`, 45 percent collection. It was in none of the other three runs. For the next seat.

## Tests (each folder alone, `--maxWorkers=1`, 01:10 to 01:25 UTC, on the final tree; `npx tsc --noEmit` clean)
entities 1,310 passed, 4 skipped (87 files, 3 skipped). physics 118 passed, 1 skipped. sim 272 passed, 7 skipped, 2 todo (the same
counts as STOPS3: the seeded runs give the same results). game 684 passed, 7 skipped. render 385 passed.
Three existing tests changed (listed under item 1), six new. Not run: world, core, ui, audio, textures and the rest.

## Not done, not verified
- Nobody has SEEN a dent land late: no picture was taken. On this box it is about 6 to 8 steps after the hit; on a faster computer
  fewer. If it reads as a lag, raise `DENT_SLICE_MS` (2). Picture scripts that shoot right after a crash: `CarDamage.immediate = true`
  or `flushDents()`.
- Nothing measured on a real graphics card; the swap of all parts still uploads all the new buffers in one frame, as before.
- The rebuild is not faster as a whole by much (about 17 -> 12 to 15 ms warm in node); it is cut up, and allocates less.
- Item 2: only found, not fixed, outside the dent code. The `src/main.ts` lines are not applied and not run in the game.
  The boxed numbers in `raycast`, `TrafficAgent.update`, `Vehicle.integrate` are not removed. `bench-sim.test.ts` keeps its own
  clear-and-refill map (13 percent of its bytes), so its allocation figure overstates the simulation's.
- Build size: `Vehicle-*.js` of the non-minified hosted build 437,610 -> 447,200 bytes; minified and single-file sizes not measured.
- Other tiers, the phone, the grid map: not probed.

## Lead, 25 Dec: seen in the built game

- `scripts/dev/crash-shoot.mjs` crashes one traffic car into another and photographs it: both dented, no torn panel, no page error. At 2 ms a step the dents landed 15 and 25 steps after the hit on this box (more than the estimate above), so `DENT_SLICE_MS` is 3.
- The entity map lines are applied in `src/main.ts`.
