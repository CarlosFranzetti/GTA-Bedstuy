# STOPS2 (seat Marek), 24 Dec 2026: the short stops left after PICFIX

Status, 21:15 UTC: IN PROGRESS. This file is kept current; read the "State of each item" list first.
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
2. FIRST CAR OF A TYPE: not started.
3. FURNITURE TILE: not started.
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
(none yet)

## Lines for src/main.ts
(none yet)
