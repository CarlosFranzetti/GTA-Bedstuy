# STOPS5 (seat Marta), 25 Dec 2026: the shadow caster merge of a streamed block, then the long collections

Status, 02:50 UTC: HANDING BACK. Item 1 in the tree (two files, 4 new tests). Item 2: the reading is tested and only HALF holds; no code changed for it (reasons below). Tests: see the end.
Brief: (1) STOPS4's after-run 2, frame 928: one `buildings` step of 319 ms (21.4 medians), `mergeCasters > shadowOnlyMesh`
(`src/world/roadnet/buildingStream.ts`, `src/render/ShadowOnly.ts`), 45 percent collection. Find when, time it, cut it up; merged
shadow geometry identical; no frame with a missing or doubled shadow. (2) If budget remains: test the reading that the long
collections are full collections driven by large buffers (lots, looks, dents); reduce the largest source by reuse.
Nothing here is measured on a real graphics card; the probe stubs the drawing. Milliseconds are this box's: read ratios.

## Item 1: what the code does today
- `RealBuildingStreamer.step` builds a block a lot a call, then merges one material bucket a call, then ONE finish call: disposes the
  parts, makes the group, hands the colliders over, and calls `mergeCasters`, which copies every opaque caster's positions into one
  new Float32Array (index expanded with `getX/getY/getZ` a corner), then `computeBoundingSphere` (two passes over all corners) and
  `computeBoundingBox` (a third). All in the finish call, on every tier but phone.

## Item 1: when it happens, and how long the merge takes (node, this box)
- WHEN: in the finish step of every streamed block on low, medium and high (not phone), so once a block, about a block every few
  seconds of driving. It is normally short: for the 46 blocks of the inner rings the old merge took median 1.7 ms, worst 3.1 ms
  warm (largest block `8_8`: 28 parts, 132,987 corners, 1.6 MB of positions; none of the parts is indexed).
  `STOPS5_TIME=1 npx vitest run tests/unit/world/stops5-casters.test.ts --disable-console-intercept`.
- WHY 319 ms ONCE: not reproduced in the browser (it was 1 run in 4). What node shows: the old merge walks every corner three times
  through three.js' accessors (`Box3.setFromBufferAttribute` twice, the radius loop once). When that code is NOT compiled (first
  use after the engine threw the compiled code away, which it does when a shared function such as `setFromBufferAttribute` meets a
  new kind of attribute), every coordinate read makes a boxed number. Same block, node with the compilers off (`--jitless`):
  120 to 147 ms and 78 small collections for ONE merge, against 3 ms warm. That is the size and the shape of the frame STOPS4 saw
  (42 percent `shadowOnlyMesh`, 29 percent self time in `setFromBufferAttribute`, 45 percent collection). So the reading is:
  the merge ran in cold code. Likely, not proven.
  Scripts: `scratchpad/stops5/old.mjs`, `new.mjs` (made-up block of the same size; not in the repository, 30 lines each).

## Item 1: what is in the tree
- `src/render/ShadowOnly.ts`: `shadowOnlyJob(parts, side)` -> `{ step(maxCorners), finish() }`. The copy and the bounds go in runs of
  corners. Bounds: the box is folded while copying, the sphere's radius in a second pass over the plain array: three.js' own
  arithmetic (`Math.min` / `Math.max` folds in the same order, centre = (min + max) * 0.5, radius = sqrt of the largest squared
  distance), two passes for three, no accessor call a corner. The mesh joins `shadowOnlyMeshes` only in `finish`, so a dropped
  job leaves nothing. `shadowOnlyMesh` (landmarks use it) = the job run to the end: same result, now two passes.
- `src/world/roadnet/buildingStream.ts`: after the last material bucket, a block's job gets `cast` (the casters picked by the same
  filter as before, and the merge), then one step = `CASTER_RUN` 8,192 corners; the finish step calls `addCaster`, which adds the
  ready proxy and flips `castShadow` off on its casters IN THE SAME CALL, as before. The group itself only joins the scene in
  that call, so there is no frame with a block's shadow missing or cast twice.
- IDENTICAL: `tests/unit/world/stops5-casters.test.ts` keeps the old merge as a reference. For every block of the inner rings
  around the centre (medium tier) the positions, the sphere (centre, radius) and the box are equal bit for bit, for the streamer's
  own proxy and for runs of 1, 7, 1,000, 8,192 corners and all at once; also indexed parts, short-integer positions, an empty
  part, minus zero and a not-a-number. One step a call (a clock that jumps): at every call each built block has either its proxy
  and silent casters, or no proxy and casters that cast; a merge under way is not in the shadow pass; a block dropped half way
  and `dispose` leave the set as it was. Phone: no proxy, as before.
- NODE TIMING, made-up block of the largest size (28 parts, 132,987 corners), old and new back to back twice, 200 rounds:
  warm: median 2.96 / 3.57 ms -> 1.70 / 1.68 ms; in 34 steps, step median 0.04 ms, 99th percentile 0.12 to 0.14 ms.
  first call in a fresh process: 13.0 -> 7.7 ms (worst step 3.5 ms).
  compilers off (the bad case): median 147 ms (120 to 193) -> 41 ms (23 to 46), in 34 steps of median 1.0 ms, worst 3.1 ms;
  collections during one merge 78 -> 38.
  So the worst single step of a block's build from this cause goes from about 125 ms to about 3 ms on this box, and the streamer
  looks at its clock between steps.

## Probe, pair 1 (01:50 to 02:10 UTC, back to back, drawing STUBBED with `--nodraw`, medium, real map, the same 741 m and 2,224 frames)
`scripts/dev/picfix-stream.mjs` now has `--gctrace` (the browser's own collection events by kind, given to the frames), `--allocs`
(typed arrays and buffers counted by the function that made them; slows the page, not for timing) and `--jsflags`.
BEFORE = commit `fbc4bb59` (a work tree), AFTER = the tree with item 1. Files `docs/swarm/tasks/stops5/stream-before-1.json`, `stream-after-1.json`.

| | before 1 | after 1 |
|---|---|---|
| median frame outside the draw | 14.8 ms | 15.4 ms |
| worst frame | 8.6 medians (a look, with a full collection) | 7.1 medians (a full collection) |
| frames over 5 medians / their sum over 5 | 23 / 28 medians | 21 / 16 medians |
| worst `buildings` step | 3.9 medians | 2.5 medians |
| frames with more than 8 ms of `buildings` | 135 | 129 |
READ WITH CARE: the 21-median merge did NOT happen in either run (it was 1 run in 4 for STOPS4), so this pair cannot show the
fix; it shows no harm. The case for the change is the node timing above (cold 120 to 147 ms in one step -> 34 steps of 1 to 3 ms).

## Item 2: are the long collections full collections? YES (measured, pair 1)
- before 1: 31 full collections ("MajorGC", all "finalize incremental marking") in the 2,224 frames, one about every 70 frames,
  28 to 74 ms each on this box (median 57 ms = 3.9 medians), 1,619 ms in all; the script heap is 245 to 258 MB after each and 254
  to 297 MB before (most of the difference is young garbage that a small collection would have taken too).
  282 small collections ("MinorGC"), median 2.9 ms, worst 9.4 ms, each freeing about 31 MB: about 4 MB of short-lived script
  objects A FRAME (8.9 GB in the drive).
- EVERY frame of 5.5 to 8 medians that STOPS3 and STOPS4 called "a collection frame" has exactly one full collection in it:
  14 of the worst 16 frames of before 1 (the other two: the first car of a type, and a look).
- after 1: 33 full collections, 262 small; the same picture. One full collection of 271 ms fell between two frames (seen once;
  the box, or a compaction: not known). STOPS4's 334 ms frame may have had one of these in it as well as the cold merge.
- So the first half of STOPS4's reading HOLDS: the long ones are full collections. Each costs about 4 medians here because the
  live script heap is about 250 MB: the pause grows with the live heap, not with the garbage.

## Item 2: are they driven by large buffers from lots, looks and dents? NO, by what was measured
Three measurements, all on the AFTER tree, drawing stubbed:
1. WHO MAKES THE BUFFERS (`--allocs`, file `stops5/stream-allocs.json`): 721 MB of typed arrays in the drive (247,007 arrays; median
   163 kB a frame, 178 frames over 1 MB). 344 MB of it in arrays of 32 kB and more, by the function that asked:
   129 MB the streamed block's merge by material (`mergeGeometries` in `RealBuildingStreamer.step`: this is the block's FINAL
   geometry, it lives until the block is dropped), 34 MB `detailsGeo < buildCarModel`, 33 MB the shadow proxy (final too),
   25 MB `BufferGeometry.clone`, 27 MB `RayMesh` in `makeCtx < separatePiecesSteps` (looks), 18 MB `bakeSkinOnce` (looks),
   12 MB `clusterGeometry < CarLod.build`, 10 MB landmarks, 9 MB the lot builder's own merges, about 11 MB the dent rebuild.
   The other 377 MB are arrays under 32 kB, not named by this run (the per-lot parts of a block are among them).
2. DO FULL COLLECTIONS FOLLOW THE BUFFERS? No. Between two full collections: frames mean 77 (spread 0.20 of the mean), buffer bytes
   mean 25 MB but anything from 1.7 to 45 MB (spread 0.46), growth of the script heap after the small collections mean 6 MB
   (1 to 20). Three intervals with 2 to 6 MB of buffers and 1 to 3 MB of growth still ended in a full collection after 60 to 73
   frames. The steadiest thing is the interval itself.
3. BY THE CLOCK OR BY THE WORK? By the clock. The same first 1,110 frames with 60 ms of idle time added after each frame
   (`--pause 60`, file `stops5/stream-pause60.json`): 27 full collections against 15 (before 1) and 15 (after 1); one every 41
   frames against one every 74; but 7.0 seconds apart against 7.8 and 7.9. So the browser starts a full collection about every
   7 to 8 seconds of wall time on this page, whatever was allocated.
PLAINLY: the long collections are full collections (holds); they are NOT set off by the large buffers of lots, looks and dents
(does not hold, on this box, in this headless browser). Reusing those buffers would not make them rarer. So NOTHING was changed
for item 2: a fix with no gain to show stays out, as briefed.
NOT KNOWN: why the browser collects on a clock here. The engine's reason line for the collections inside the drive was not
captured (`--jsflags --trace-gc` with `DEBUG=pw:browser` only delivered the first 72 s of the page's life; the boot ones read
"GC in old space requested" and some small ones "external memory pressure"). An 8-second timer exists in the engine's memory
saver, which acts when it thinks the page is idle or in the background; the probe's page (loop stopped, frames driven by hand,
canvas hidden, headless) may look like that, so THE OWNER'S BROWSER MAY NOT DO THIS AT ALL, or may do it at another pace.
Only a real browser can say: Chrome's Performance panel on his Mac shows "Major GC" bars with their length.
WHAT WOULD HELP WHATEVER THE TRIGGER:
- The pause of a full collection grows with the LIVE script heap, about 250 MB here (57 ms median on this box). What is in
  those 250 MB was not looked at (one heap snapshot by constructor would say: probably the map data as plain objects and
  number lists). Halving it would about halve every such stop. This is the lever I would brief next.
- 4 MB of short-lived script objects a frame (282 small collections, 2.9 ms median each, 0.2 medians: not stops by themselves).
  A sampling heap profile in the browser (as STOPS4 did in node for the simulation, 0.44 MB a step) would name the rest;
  the draw preparation and the animation are the likely owners. Not done.

## Tests (each folder alone, `--maxWorkers=1`; `npx tsc --noEmit` clean)
02:45 to 03:20 UTC, on the final tree: render 385 passed (40 files). world 1,160 passed, 6 skipped (58 files; 4 new tests and one timing
test that only runs with `STOPS5_TIME=1`). entities 1,310 passed, 4 skipped (87 files, 3 skipped). sim 272 passed, 7 skipped, 2 todo
(the same counts as STOPS4). No existing test changed. Not run: game, physics, core, ui, audio, textures and the rest.

## Not done, not verified
- The 21-median merge was not reproduced in the browser, before or after; the cause (cold code) is a reading from node timings.
- One timed pair only (STOPS3 and STOPS4 ran two): the budget went to the three diagnostic runs.
- Nothing measured on a real graphics card, on high, low or phone, or on the grid map. Nobody has looked at a shadow in a
  picture after the change: the merged mesh is bit-identical and the swap is the same single call, by test only.
- For about an hour (01:46 to 02:45 UTC) `npx tsc --noEmit` reported `Buffer` in my new TEST file (`src/` compiled all along);
  an autosave may hold that version. Fixed.
- `scripts/dev/picfix-stream.mjs` gained `--gctrace`, `--allocs`, `--jsflags`, `--pause` (all off by default; the default run
  is unchanged). `--allocs` wraps the typed-array constructors: never use it for timing.
- Build size: not measured (about 70 lines of script added in `ShadowOnly.ts`, in every build).
- The work tree `scratchpad/stops5/wt-before` (commit `fbc4bb59`) is removed at hand-back.
