# STOPS6 (seat Nadia), 25 Dec 2026: what is in the live script heap, and the garbage per frame

Status, 04:25 UTC: HANDING BACK. Item 1 answered (holders named in MB). Item 2: two caches that never let go now do (a leak of about
20 MB a minute of driving); the big holders are NOT shrunk. Item 3: four garbage fixes, 4,090 -> 3,591 kB a frame. The long
collections are as long as before. Eight test folders green. One measured proposal for `src/main.ts` (18 MB), not applied.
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

## Probe pair 2 (03:32 to 03:52 UTC, back to back, drawing STUBBED, same drive): BEFORE again, AFTER 2 = the final tree (A, B and the four garbage fixes)
Files `stops6/stream-before-2.json`, `stream-after-2.json`. Nothing else ran on the box.
| | before 2 | after 2 (final) |
|---|---|---|
| median frame outside the draw | 14.2 ms | 14.9 ms |
| small collections: count / median / sum / freed | 260 / 2.9 ms / 841 ms / 8,156 MB | 238 / 3.1 ms / 872 ms / 7,440 MB |
| full collections: count / median / longest / sum | 28 / 55.8 ms / 85.7 ms / 1,486 ms | 30 / 59.1 ms / 78.7 ms / 1,629 ms |
| script heap after a full collection: first / median / last | 248.8 / 251.9 / 257.1 MB | 249.1 / 251.0 / 257.3 MB |
| frames over 5 medians / their sum over 5 | 19 / 38 medians | 26 / 41 medians |
PLAINLY: short-lived garbage went from 8,156 to 7,440 MB in the drive (minus 716 MB, 322 kB a frame, 9 percent) and the small
collections from 260 to 238. Their total time did NOT fall (841 -> 872 ms: inside the noise of the box). The full collections are
unchanged, as they must be: the live heap is the same 250 MB. No stop was removed by this seat's garbage work.

## After: the heap profile and the garbage profile again (final tree; `stops6/live-after.json`, `garbage-after.json`)
| | before | after |
|---|---|---|
| typed arrays after boot | 955 MB | 947 MB |
| typed arrays after the drive (growth) | 1,133 MB (+178) | 1,112 MB (+165): 13 MB less kept from ONE 37-second drive |
| script heap after boot / after the drive | 240.5 / 255.0 MB | 243.2 / 254.7 MB (growth 14.5 -> 11.5) |
| live paints made in the drive (`SkinCarPaint`) | +1.09 MB | below 0.2 MB (not in the table any more) |
| live bytes from `buildCarModel` made in the drive | +1.5 MB | +0.25 MB |
| garbage a frame, all / step / draw side / forge | 4,090 / 543 / 1,872 / 1,660 kB | 3,591 / 335 / 1,588 / 1,654 kB |
So the cache fixes keep about 13 MB of arrays (and 1 MB of heap) from piling up per 37 seconds of driving: about 20 MB a minute
that used to stay for the whole session. On a real graphics card the same geometries also held GPU buffers: not measured here.

## A measured proposal for `src/main.ts` (NOT applied: the lead's file)
`renderer.compile(scene)` walks every mesh, visible or not. The lamp handles of merged cars (`carModel.ts` `handle`: an empty,
invisible mesh that only carries the lamp material) never draw, but each gets three.js' full copy of the standard uniforms.
Measured in the page (`scratchpad/stops6/handles.mjs`, final tree, after boot): dropping those copies for the 1,960 handle
materials takes the script heap from 240.8 to 222.5 MB (minus 18.4 MB, 7.6 percent); no page error in 30 stubbed frames after.
NOT seen with real drawing. Lines in the report. If a handle ever did draw, three.js makes the copy again by itself.

## What is NOT done (the big holders are still there)
The full collections are as long as before (about 55 to 60 ms here, 250 MB live). What would shrink the live heap, largest first:
1. Parked cars built whole only near the player (992 at boot: 60 MB of objects, about 30 MB of uniform copies, 290 MB of arrays).
   A behaviour change (a car's model appears when you come near): needs a decision and pictures. The largest lever by far.
2. The handle uniforms above: 18 MB, three lines in `src/main.ts`.
3. AO and shadow proxies as one merged mesh a cell instead of a mesh a source (10,762 meshes, 18 MB of objects).
4. Lane, sidewalk and walk graphs as typed arrays (38 MB of point objects; 3 million boxed numbers in the whole heap): a large
   change across traffic code whose seeded results must not move.
5. Garbage: the lot builder (1.2 MB a frame while blocks are made) and the people painters (1.65 MB a frame while looks are made).

## Tests (04:00 to 04:20 UTC, each folder alone, `--maxWorkers=1`, final tree; `npx tsc --noEmit` clean)
entities 1,317 passed, 4 skipped (86 files, 3 skipped; 7 new). sim 272 passed, 7 skipped, 2 todo (the same counts as STOPS4 and
STOPS5: the seeded runs give the same results). world 1,161 passed, 6 skipped (1 new). render 385. core 278 (1 new). textures 427.
game 684 passed, 7 skipped. physics 118 passed, 1 skipped. No existing test changed. Not run: ui, audio, transit, mods, assets.
New: `tests/unit/entities/stops6-details.test.ts` (4), `stops6-paints.test.ts` (3), `tests/unit/world/stops6-nearest.test.ts` (1),
`tests/unit/core/stops6-poses.test.ts` (1).
Seen with real drawing (software): `boot-check.mjs` desktop, real map, medium, final build: clean, 848k triangles, 360 draw calls,
35 of 35 people walk, no page error. `crash-shoot.mjs`: two cars crash and dent, no page error; in the picture the cars have paint,
glass, wheels and lit tail lamps (`scratchpad/stops6/crash/crash-3-after.jpg`).

## Not done, not verified
- Nothing measured on a real graphics card. The GPU side of the details leak (buffers freed on dispose) is by reading three.js, not measured.
- No long session was driven: "20 MB a minute" is one 37-second drive scaled. Whether other things grow over ten minutes
  (streamed blocks are meant to be dropped behind the player) was not tested: a there-and-back drive would say.
- The second full snapshot (after the drive) killed the page; growth comes from the sampling profile.
- A paint forgotten and made again costs three.js one more uniform copy at its first draw (a cache hit on the program): not timed.
- The `src/main.ts` proposal was measured by doing the same thing from the probe, with the draw stubbed afterwards.
- Other tiers, the phone and the grid map: not probed. Build sizes: not measured (about 60 lines of script added).
- Slip: a 13-second test run of mine overlapped probe `before 1`.
