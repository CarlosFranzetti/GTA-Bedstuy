# STOPS4 (seat Irene), 25 Dec 2026: the dent rebuild after a crash, then garbage per step

Status, 00:30 UTC: ITEM 1 BUILT, node proof done (110 of 110 fingerprints equal), tests and the drive probe running. Item 2 not started.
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

## Item 1, what is in the tree (00:30 UTC)
- `src/entities/models/carDamage.ts`: `CarDamage.request` / `step` / `pending`, `flushDents()`, `CarDamage.immediate` (tools: all at
  once), `DENT_SLICE_MS = 2`; the rebuild is a generator with pause points (every 512 source triangles in the split, every 384
  corners in the bend, between stages and attributes); `commit` swaps all parts in one call; a `Scratch` of reused tables (the
  split's output, the corner table, the 13-number memo, midpoint rows: about 4 MB a rebuild no longer allocated); the undamaged
  soup of the last 10 geometries kept (`baseSoup`); `crackRibbons` makes no vector per glass triangle. `apply` is unchanged in
  what it gives and now drops waiting work; `restore` and `dispose` drop it too.
- `src/entities/Vehicle.ts`, `updateDents`: `request` when the signature changes, `step` every step. Repair still goes through
  `apply([], 0)` at once. Impacts are not in a save (a loaded wreck gets the stand-in front dent through the same path).
- Fingerprints (5 car types: sedan, suv, pickup, hatch, bus; full and lite; 5 hit lists each fresh and one after another; the
  repaired car): 110 of 110 equal, before = commit `aae83be4`. Files `docs/swarm/tasks/stops4/dents-before.json`, `dents-after.json`.
- Node timing, quiet box, sedan, warm, a whole rebuild (4-hit and 2-hit lists alternating): median 16.5 -> 13.4 ms, best 13.6 -> 11.4.
  In slices at the finest cut (one pause point a step): 4,285 slices, median 0.07 ms, 99th percentile 0.5 ms, worst 2.6 to 3.5 ms
  (a first call); at most 126 pause points a car. With the 2 ms budget a rebuild takes about 7 steps on this box.
- Where the 13 ms go (profile, warm): the bend and its field 56 percent (`deformSoup`, `displaceAt`, `maskAt`), the split 10,
  attributes 8, scuff and stage glue 8, collection 5. Not made faster: the field is evaluated 4 times a corner for the normals.
- Existing test changed, listed: `car-damage.test.ts` "wires into the vehicle" now steps until the body's geometry changes (at
  most 400 steps) before it compares; it compared in the step of the hit. No number pinned, nothing loosened otherwise.
- New tests in `tests/unit/entities/stops4-dents.test.ts` (6): slices give the same car and never half a car; a newer request
  replaces a waiting one; repair, dispose and `apply` drop waiting work; one car at a time and no dead lock; tint; `immediate`.
- SLIP: for about a minute at 00:22 UTC the tree did not compile (two edits of one change, the autosave `0cbc4677` caught the first).
