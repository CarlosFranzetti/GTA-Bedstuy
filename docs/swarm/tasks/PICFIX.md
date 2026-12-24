# PICFIX (seat Ines), 24 Dec 2026: picture glitches on medium and high, first-approach stops, listener growth

Status, 20:15 UTC: task 1 FIXED IN THE TREE with before and after pictures (sidewalk dots; soft edges round near people). Task 2: the worst
stops are measured and named (the first person of every new look), a fix is built (`PeoplePrewarm`), its after-run is in progress. Task 3: found, not a
leak. ALL `src/main.ts` lines are in `scripts/dev/picfix-main-patch.py` (asserts every anchor; run it on `src/main.ts`): NOT applied by me.
Rendered in software here: looks and counts only. Nothing was seen on a real graphics card.

## 1. Dark dotted patches on the sidewalk (the "cross-hatch")
NOT the soft-shading pass and not shadows. Switched off one at a time on medium at the start view (`scripts/dev/picfix-shoot.mjs`): the patches
stay with AO off, FxPass off, the AO blend at 0, the sun shadow off, and with the sidewalk's colour, normal and roughness maps each removed. They
go only when the ground detail shader's result is dropped (`diffuseColor.rgb = gdCol * gdTone` in `src/textures/streetShader.ts`), and they MOVE
when the camera moves (the lazy camera drifts between two hand-drawn frames).
Cause: the sidewalk shader takes a per-block seed from a vertex attribute (`vColor.y`, the same number at every vertex of a block) and feeds
`seed * 97` into hashes that decide, slab by slab, tone (light, dark 0.76), stains, cracks, heaved slabs. An interpolated "constant" still differs in
its last bits from pixel to pixel (sidewalk triangles are up to a block long), the hash multiplies that by about 20,000, so every slab whose hash sits
near a threshold flips between two looks pixel by pixel: dotted dark rectangles, one slab each. On a real card the wobble is different but there too.
It is on every tier (the shader is the same); it was noticed on medium and high.
Fix: the seed is snapped to its 0.001 step in the fragment shader (sidewalk and asphalt branch; the asphalt branch also read the road class with
`floor()` of the same wobbling number). `src/textures/streetShader.ts`, program key `gdetail4` in `groundVariation.ts`. No new uniform, texture or draw.
The "dotted squiggle" on the pavement in `start-view.jpg` (bottom centre) is the shader's sealed crack on a slab (`cline`, by design); not changed.

Pictures (medium, 960 x 540, software drawing): `docs/swarm/teams/sheets/picfix-sidewalk-before-after.png` = live build, live build with the
seed snapped in the page, the fixed build. The dots are gone in both fixed pictures.

## 1b. Edges of people on medium and high
Two different things were seen, both real:
- SOFT, SMEARED OUTLINE (hat, shoulders, hands) of anyone near the camera. Cause: the AO depth buffer holds a narrow stand-in figure for a person
  (`personProxy`), so arms, hands and most of both legs lie outside it and carry the depth of the street behind; depth of field then blurs them with
  the background (16 taps turned by a per-pixel noise, hence ragged on a real screen). FIXED: `RenderProxies.addPerson` (`src/render/AoProxy.ts`)
  draws people within 14 m of the camera, at most 6, into that buffer as themselves: a copy of the visible skinned mesh that shares geometry and
  skeleton (no new buffers; one draw each in the G-buffer pass; measured at the start view on medium: +3 to +4 draws, +26k triangles). Others keep the
  stand-in. Test `tests/unit/render/ao-people.test.ts` (4). Camera held still, before and after: 185 pixels of the 120 x 200 crop round the player
  change by more than 30 of 765; the picture is `docs/swarm/teams/sheets/picfix-person-edges-before-after.png` (left before, right after: hat rim,
  neck and hands are crisp). It was checked through a page hook that calls `addPerson`; it needs these two lines in `src/main.ts`:
    line 716: `proxies.addPed(b.x, b.z);`  ->  `proxies.addPerson(p.object3D, b.x, b.z, refX, refZ);`
    line 725: `proxies.addPed(b.x, b.z);`  ->  `proxies.addPerson(player.object3D, b.x, b.z, refX, refZ);`
- PALE SPECKS along the inner sleeve and the trouser side of the player in ONE outfit (a navy crew sweater; material name `ped:player-wh-2` in that
  boot). They stay with AO, depth of field and FxPass off and with `addPerson` on, and are absent on the boots where the player wore a puffer or a
  blazer: so they are in that garment's paint or geometry (a job for the body seats), not in a pass. NOT FIXED. The player's outfit changes from boot
  to boot here, so I could not get the same outfit twice to look closer.
- Cars have the same kind of stand-in in that buffer (two boxes): the same soft outline is likely on a car seen close. Not looked at.

## 2. First-approach stops: what lands in one frame
Probe: `scripts/dev/picfix-stream.mjs`: a drive at 20 m/s, one simulation step and one frame of render preparation per 1/60 s (0.33 m a frame, as in
play), 741 m of new streets from the start, CPU profile running, tier MEDIUM (two tries on high crashed the page on this box), draw call replaced by
the matrix update (`--nodraw`, with `warm=0`), non-minified build. The box was loaded (load average 9 to 16) and the profiler slows the page: the
milliseconds below are this box's and only their ORDER and RATIO mean anything. Median frame outside the draw: 21 ms here.
- THE WORST BY FAR: the first pedestrian of a new look. The 13 worst frames of the drive (1.1 to 4.0 s each here, 50 to 180 median frames) are all
  `TrafficSystem.stepPeds > addPed > new Pedestrian > buildMhPedModel`: `skinMaterial > bakeSkin` 55 to 83 percent (shade about half, paintHead a
  quarter to a third), `geometryFor` 8 to 38 percent (clothes, hair, hats). One came about every 120 to 350 frames (2 to 6 s of driving): at frames 87,
  327, 471, 743, 919, 1271, 1399, 1511, 1639, 1783, 1895, 2055, 2183. That is the owner's "brief stop every few seconds". The street stops making new
  looks at the wardrobe cap (72 on desktop; about 30 exist after boot), so a session has about 40 of them, then none.
- Next: the first car of a type in view (`CarLod.typeFor > build > buildCarModel`, far source and passenger parts): 1.0 s here in one frame (frame 362),
  and `cops` once 0.5 s (max of that part). NOT fixed.
- Buildings (`streamer.update`): median 5.9 ms here, over 8 ms in 857 of 2,224 frames, worst 865 ms. Its budget is 3 ms of wall time and this box is
  many times slower than the owner's, so the median says little; the worst frame is one lot that cannot be cut (SMOOTH's open item). Furniture: worst
  201 ms once. Landmarks: worst 36 ms. Lot tiles 17 ms. Physics worst 35 ms.
- GpuWarm (texture uploads, shader builds ahead of first draw) could NOT be judged: with real draws this box made 100 frames in about ten minutes, so the
  run was made without draws and nothing went to the GPU. Its queue is one job per frame; geometry buffers are still uploaded in the frame that first
  draws a block (`renderer.compile` does not upload them). Not measured.
FIX BUILT for the people: `src/entities/models/pedPrewarm.ts` (`PeoplePrewarm`, 5 tests): while the title screen is up or the game is paused it makes
one new look per call from a random stream of its own, rests as long as the build took, and stops when the wardrobe is full (`wardrobeRoom`, new, in
`pedWardrobe.ts`). The street then finds the wardrobe full and reuses those looks (the rule it already follows at the cap). What is not made when the
player presses Space is made on demand as before: a player who starts at once gets today's stops. NOT DONE: cutting the bake itself into slices or
moving it to a worker (the real cure for a player who never waits), the first car of a type.

BEFORE AND AFTER (same probe, same 741 m, 2,224 frames; after = a scratch copy of the tree with the `src/main.ts` lines applied, the probe waiting on
the title screen until `PeoplePrewarm` was done: it made 33 people there). The box was quieter in the after run (median frame 21.4 -> 14.3 ms), so
read the ratios to the median, not the milliseconds:
| | before | after |
|---|---|---|
| worst frame, outside the draw | 3,961 ms (185 medians) | 700 ms (49 medians) |
| frames over 50 medians | 13 | 0 |
| frames over 30 medians | 16 | 3 |
| frames over 10 medians | 38 | 26 |
| worst `traffic` step (people and cars spawn there) | 3,862 ms | 242 ms |
| frames in which a new look was built | 13 | 0 |
What is left at the top after the fix: one building lot built in a single frame (566 ms here, 83 percent of it `bakeVertexAo` in `flush`), a furniture
tile (`buildRealProps`, 220 ms), traffic steps of 170 to 240 ms (not attributed), a physics step of 118 ms. Files: `docs/swarm/tasks/picfix/`.

## 3. Event listeners rising by 22 at a time
NOT A LEAK. `slow-soak.mjs --listeners` (medium, 984 m): every one of the +154 was `SavePanel.refresh` (`src/ui/SavePanel.ts`): the pause menu's and
the phone's save panels rebuild all their slot rows (11 buttons each) at every autosave, while closed. The old rows leave the page (DOM nodes stayed
flat at 1,419 in SLOWDOWN's table) and their listeners go with them; the counter only counts `addEventListener` calls. A small waste per autosave, no
growth. Left alone (another seat's file); the tidy fix is to rebuild only when the panel is shown.

## Tools
- `scripts/dev/picfix-shoot.mjs`: the start view (or `--cam`) with passes, lights, maps and pieces of the ground shader switched off one at a
  time (`--variants`), `--eval file.js` to question the scene. Medium takes 6 or 7 pictures a boot; the 8th crashed the page.
- `scripts/dev/picfix-stream.mjs`: a drive at 20 m/s, one step and one drawn frame per 1/60 s, CPU profile on: frames whose main-thread time outside
  the draw is over 8 ms, split by part, with the functions that ran in them. NOT RUN YET.
- `scripts/dev/slow-soak.mjs --listeners`: who calls addEventListener and removeEventListener during the drive. NOT RUN YET.

## Tests (one worker)
render 374 (37 files), core 277, world 1,150 (5 skipped), textures 427: green. New: `tests/unit/render/ao-people.test.ts` (4),
`tests/unit/entities/people-prewarm.test.ts` (5). The entities, sim and game folders were NOT run (only the new entities test). `npx tsc --noEmit` clean at 20:25 UTC.
No pinned number changed. Build sizes not measured (about 6 kB of new source).

## Not done, not verified
- Nothing was seen on a real graphics card or on tier high (the high page crashed twice in the drive probe; the pictures are medium, where the same
  passes run). The lead's own two-picture check on high is still worth making after the `src/main.ts` lines are in.
- The sidewalk fix was not looked at on the grid map, at night, or on the roadway (the asphalt branch got the same snap; no dots were seen there before).
- `PeoplePrewarm` in the real `src/main.ts`: checked only in the scratch copy. How long the title screen is busy on the owner's Mac: not known (33 people
  took several minutes here with software drawing between them).
- GpuWarm: not judged. Streamed buildings are still missing from the AO depth buffer (GFXCHECK's open item): same soft-edge effect on them, not touched.

## Found beside the task
- `npx tsc --noEmit` at 18:30 UTC: one error, not mine: `tests/unit/game/combat/feel.test.ts(37,43)`.
