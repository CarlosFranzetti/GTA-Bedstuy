# STOPS5 (seat Marta), 25 Dec 2026: the shadow caster merge of a streamed block, then the long collections

Status, 02:00 UTC: item 1 IN THE TREE (compiles, 4 new tests green), probes running; item 2 not started. This file is kept current; the status line is the truth.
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
