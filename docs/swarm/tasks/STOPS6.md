# STOPS6 (seat Nadia), 25 Dec 2026: what is in the live script heap, and the garbage per frame

Status, start: READING. Nothing changed in `src/` yet. This file is kept current; the status line is the truth.
Brief: (1) say what is in the ~250 MB live script heap on the real map at medium (after boot, after the drive), by constructor and
by holder, and whether anything grows (a leak); (2) shrink the largest holders that can go with no visible or behavioural change;
(3) then the largest sources of the ~4 MB of short-lived objects a frame, only where results stay identical (seeded sims equal).
Nothing here is measured on a real graphics card; the probe stubs the drawing. Milliseconds are this box's: read ratios.

## Plan
- Tool: `scripts/dev/heap-holders.mjs` (boot, hide canvas, drive as picfix-stream does, sampling heap profile of LIVE objects by
  allocation stack after boot and after the drive; a full snapshot summed by constructor if the page survives it).
- Then fixes in order of gain per risk, each with a before/after on the same drive (`picfix-stream.mjs --nodraw --gctrace`).

## Item 1: what is in the live heap (measured 02:35 to 03:00 UTC, real map, medium, `warm=0`, drawing stubbed after boot)
Tools: `scripts/dev/heap-holders.mjs` (sampling profile of live objects by allocating function; `--snap` writes full snapshots),
`scripts/dev/heap-snapshot-sum.mjs` (sums a snapshot of any size by kind and by holder; `--under <path end>` opens one holder).
Files: `docs/swarm/tasks/stops6/live-before.json` (boot, drive, what grew), `snapshot-boot.json` (the boot snapshot summed).
The page DIED when a second snapshot was asked after the drive (789 MB file each): the drive figures come from the sampling profile.
- After boot: script heap 240 MB in 10.7 million objects; typed-array stores OUTSIDE the heap 955 MB (not GPU memory: CPU copies).
- BY KIND (MB): number lists (`(object elements)`: matrices' 16 and 9 numbers, point lists) 49.7; plain objects 44.3 (1.63 million);
  boxed numbers 33.5 (3.03 million: every non-integer field of an object is its own 12-byte object); property tables of big
  objects 24.0 (6,788: every three.js material is one); compiled code 22.9; strings 12.4 + 13.0 outside; arrays 10.4;
  Vector3 3.7 (159,832), Matrix3 2.2 (145,148), Matrix4 1.7 (108,479), Mesh 3.0 (19,541), Group 1.6 (12,059).
- BY HOLDER (MB of script heap first reached through it; typed-array MB beside it):
  1. `traffic.vehicles`: 60.0 (+298): 992 cars, ALL of the map's parked cars built whole at boot. About 60 kB of objects a car
     (20 to 25 scene nodes) and 292 kB of its own `details` geometry (trim, cabin, lamps: one per look and cabin kit, see the leak).
  2. three.js' per-material uniform copies (`cloneUniforms`, made by the boot `renderer.compile(scene)` for every material, also
     of cars 2 km away): 42 MB by the allocation profile. About 4,500 materials: 3 a car of its own + 1,573 car paints.
  3. the car paint cache (`carSkin.ts` `sets.mats`): 21.5 (+59 of textures): 1,573 `SkinCarPaint`, 13.7 kB each.
  4. `RenderProxies` (AO and shadow proxies): 21.2 (+283): 10,762 meshes.
  5. lane graph 15.6 + `traffic.laneNodes` 11.1 + sidewalk graph 7.2 + walk cache 4.6 = 38.5: plain objects with x, z fields.
  6. physics 12.6 (statics 7.4); chunk meshes 8.3; lots 7.1; `derived` 6.1; the forge's job 5.2; the map screen 4.1.
- DURING THE DRIVE (741 m, 2,224 frames): heap 240.5 -> 255.0 MB (+14.5), typed arrays 955 -> 1,133 MB (+178). The heap growth is
  new ground streamed in (furniture 4.3, physics statics 4.2, lots, blocks) plus cars: paints +1.1 MB.
- A LEAK, found in code: `detailsCache` in `carModel.ts` keeps one `details` geometry (about 290 kB of typed arrays on medium,
  and its GPU buffers once drawn) for every (body, look, cabin kit) ever built, for ever: nothing evicts or disposes it. The kit
  alone has thousands of combinations, so nearly every car spawned in play adds one. STOPS5 counted 34 MB of arrays made by
  `detailsGeo` in this one 37-second drive. The paint cache (3) grows the same way, more slowly.

## Item 2, in the tree (03:00 UTC; `npx tsc --noEmit` clean; 7 new tests green; probe pair still to run)
- A. `src/entities/models/carModel.ts`: the details geometry of a look and cabin kit is counted by the models that draw it
  (`CarModel.release`, called by `Vehicle.dispose` after the dent rig put the original back, and by `disposeModel` in
  `src/render/CarLod.ts`). When the last one leaves, it is removed from `detailsCache` and disposed (its GPU buffers go too).
  Built again for the same look it is bit-identical (`tests/unit/entities/stops6-details.test.ts`, six body types).
  A model nobody releases (tools, sheets) keeps its geometry cached, as before.
- B. `src/entities/models/carSkin.ts`: the paint cache forgets a paint when its last model leaves (`skinUse`). NOT disposed (that
  would hand its shader program back; a rare variant would compile again in play): the collector takes it. The wear of the first
  car that ever had a key is remembered (`conds`, a few numbers a key), because the key holds only 3 bits of the seed while the
  dent places come from the whole seed: a paint made again is therefore the paint it was (`stops6-paints.test.ts`).
- Readers checked: dents (`CarDamage` clones parts, `restore` puts originals back before the release; `baseSoups` is a small
  bounded list that tests the array, a stale entry is dropped), doors (per car, built from body and glass, not details), far
  proxies (`CarLod.build` uses the split model, which has no details mesh, then `disposeModel`), the warm-ups (`carWarm`
  disposes its near model: now its details go too; real cars have other looks, so nothing warm is lost), saves (no geometry),
  context loss and quality switches (three.js re-uploads from the CPU arrays, which live as long as a car uses them).

## Item 3: the 4 MB a frame, by side (`heap-holders.mjs --mode garbage`, file `stops6/garbage-before.json`; profiler on: no timing)
4,090 kB a frame sampled over the 2,224 frames (the gctrace figure was about 4 MB): 
- DRAW side (`renderOnce`), 1,872 kB: almost all of it is NOT drawing but the streamers that `drawFrame` calls: the block builder
  1,235 (lots: `rect`, `box`, `windows`, `bakeVertexAo`; bounds through three.js' accessors 300), furniture 144; then
  `WheelSet.updateMatrixWorld` 224 (a new matrix and a closure for each of 1,008 cars, every frame), pose blend 75.
- FORGE (people's looks made in slices), 1,660 kB while looks are being made: `bakeSkinOnce` 1,275 (`paintHead` 755, colour helpers
  that return small arrays), eye patches 115, body pieces 100.
- STEP side, 543 kB: `TrafficSystem.update` 498: people 182 (animation), `RoadNet.nearestEdge` 106 (the ground height of each
  walker asks `isOnRoad`: an object and a point for every segment looked at), signals `refresh` 57, cars 56, pose snapshots 44.
So seven tenths of the garbage is things being MADE (blocks and people); it stops when nothing new comes into range.
### In the tree (results identical; reference tests)
- `carModel.ts` `WheelSet.sync`: two scratch matrices, a plain loop (224 kB a frame). Every element written before read.
- `RoadNet.ts` `nearestEdge`, `edgeAt`, `isOnRoad`: the search keeps scalars (106 kB a frame); same arithmetic in the same
  order; `tests/unit/world/stops6-nearest.test.ts` keeps the old code and compares 60,000 points on the real map to the last bit.
- `lightsReal.ts` `refresh`: plain loop for the closure per signal per step (57 kB).
- `core/Game.ts` `PoseSnapshots.endCapture`: skips the walk when every snapshot was stamped this step (19 kB).
NOT TOUCHED: the lot builder and the people painters (deep, and their output must stay bit-identical: a seat of its own).

## Probe pair 1 (03:10 to 03:30 UTC, back to back, drawing STUBBED `--nodraw --gctrace`, medium, real map, 741 m, 2,224 frames)
BEFORE = the tree as I found it (commit `a06eee79`); AFTER 1 = items A and B only (the two caches). Files `stops6/stream-before-1.json`, `stream-after-1.json`.
(A 13-second test run of mine overlapped before 1: a slip. Read ratios.)
| | before 1 | after 1 (A, B) |
|---|---|---|
| median frame outside the draw | 15.2 ms | 15.3 ms |
| full collections: count / median / longest / sum | 33 / 53.7 ms / 130.7 ms / 1,819 ms | 33 / 60.6 ms / 79.6 ms / 1,843 ms |
| script heap after a full collection: first / median / last | 250.7 / 250.3 / 257.5 MB | 249.9 / 251.1 / 258.3 MB |
| small collections: count / median / sum / freed | 264 / 3.0 ms / 926 ms / 8,279 MB | 268 / 3.1 ms / 951 ms / 8,410 MB |
| worst frame | 23.2 medians (a block, with a full collection) | 41.9 medians (a person built whole inside the step: not from a car) |
PLAINLY: A and B change NOTHING in the script heap, the pauses or the counts on a 37-second drive. They were never going to: the
details geometry is typed arrays (outside the script heap) and the paints grow by about 1 MB in such a drive. Their gain is
memory over a long session; the measure for it is the typed-array total and the paint count after the drive (`live-after.json`, below).
