# ARRAYS (seat Mara Quinn), 25 Dec 2026, round 10: who holds the ~840 MB of typed arrays

Status, 09:25 UTC: HANDED BACK. FOUR CUTS IN THE TREE, ON by default, tsc clean; off switch `?keepcpu=1` (or `=skins`, `sheet`, `covered`, `proxynormals`); nothing for `src/main.ts`. Clean picfix pairs (no ledger, drawing stubbed in the drive): typed arrays after boot 687 -> 497 MB, after the drive 833 -> 602 MB (minus 231 MB, 28 percent); script heap, full collections and long frames unchanged, as predicted. With one real draw every 30 frames (ledger on): 779 -> 533 MB. Tests: textures 435, render 388, stops6-paints 3 passed (11 new). NOT done: the streamed blocks' own arrays (142 MB, the biggest item left), a lost context on the grid map in a browser (the page is killed for memory here), the entities folder as a whole, phone tier and grid map not booted, nothing on a real graphics card.
Brief: after the test drive (real map, medium, 741 m at 20 m/s, drawing stubbed) the page holds about 180 MB of script heap and
about 840 MB of typed arrays; a full collection about every 90 frames. (1) attribute the arrays by owner with a tool in
`scripts/dev/`, at boot and after the drive; (2) cut the largest safe share, each risky change with an off switch; (3) say
whether array memory drives the full collections at all.
Not mine: `src/main.ts`, `src/entities/parkedBuild.ts`, `src/entities/models/carModel.ts` (the lead is in them).

## Plan
1. `scripts/dev/arrays-owners.mjs`: boot as picfix-stream does, walk scene + known caches, sum UNIQUE ArrayBuffers by owner.
2. Table here. 3. Fixes by size. 4. picfix-stream pairs on a quiet box; picture pairs low and medium, day and night.

## 1. The ownership table (tool `scripts/dev/arrays-owners.mjs`, file `scratchpad/arrays/own0.json`; tree = round 9, real map, medium, warm=0)
The tool counts every ArrayBuffer once for the first HOLDER found (scene walk, then everything reachable from the debug object and the
real world), and remembers every array of 1 kB or more with the functions that MADE it. With the ledger on, the engine's own figure was
628.5 MB after boot and 785.1 MB after the drive (picfix without the ledger: 692 and 839; the ledger changes timing, so fewer looks and
cars were made). Named by holder or maker: 97.7 percent at boot, 98.1 percent after the drive. Not named: arrays under 1 kB (818,591 made).

| owner (MB of typed arrays) | boot | after the drive | what it is |
|---|---|---|---|
| shadow and AO cell proxies (`RenderProxies.addStatic`, made once at boot) | 147 | 147 | position and normal as Float32 (67 + 67), index 13; drawn only within 45 m (shadow) and 70 m (AO) |
| streamed building blocks in the scene | 72 | 142 | position 57, normal 29, tone / style / layer attributes 28, uv 19, colour 10; of the positions 27 are the blocks' shadow-only casters |
| boot blocks already streamed OUT, kept alive only by `proxies.covered` | 0 | 50 | dead weight: nothing reads them (cut 3) |
| car skin pixels: 61 atlases and 61 normal maps (`buildSkinTexture`, `buildSkinNormal`) | 117 | 118 | the GPU has the same pixels once a car of that skin was drawn (cut 1) |
| wall sheet pixels (`FacadeSheet`, two arrays of 28 MB) | 56 | 56 | the GPU has them from the first frame (cut 2) |
| painted normal maps of the material library (`normalFromHeight`, 21 maps) | 29 | 29 | 25 MB of them on NO material any more (a photo set replaced them); see "left" |
| car geometry: scene + part, trim, details and wheel caches | ~75 | ~70 | parts 23, trim 11, details 27 (per look), wheels 7, far types 5 |
| roads (31 batches, split by cell) | 26 | 26 | |
| people: scene 14, leg tube scratch 15 (`compact < legTubes`), source shapes 15, merges 19 | ~50 | ~63 | the leg tubes have no holder in the scene: a cache; not opened |
| street furniture (instances, tiles, the culler's copies of the matrices) | 20 | 27 | |
| landmarks | 15 | 1 | streamed |
| elevated line | 7 | 7 | |
| module top level (6 arrays) | 11 | 11 | not opened |
| dents (soups, scratch), weather, LUTs, theme music file, rest | ~8 | ~12 | |
By kind after the drive, of the 475 MB with a holder: position 160, normal 131, texture pixels 43 (+ 143 with no holder: caches), uv 41, other attributes 41, colour 23, index 19, instance matrices 11.
Audio: 7 decoded buffers, 4.6 MB, outside this figure. GPU buffer uploads at boot: 79.6 MB (so about a sixth of the geometry has a GPU copy at all: most of the map near the start is never drawn).

## 3. Do the arrays drive the full collections? NO (answered by STOPS5, seen again in round 9's files)
In `r9-after2.json` the 24 full collections are 5.6 to 7.1 s of wall time apart, whatever was allocated between them (reason
"finalize incremental marking via stack guard"); STOPS5 showed the same with idle time added (`--pause 60`: twice the collections per
frame, the same seconds apart). Their LENGTH follows the live script heap (marking 170 to 185 MB of objects), not the arrays: an array
is one object to the collector. So cutting arrays makes the page smaller, not the collections rarer or shorter on this box.
What the arrays do cost on a real computer: memory (on a Mac with unified memory the CPU copy and the GPU copy come from the same pool).

## 2. Cuts (in the tree)
1. CAR SKINS (`carSkin.ts buildSkinTexture`): the pixel arrays of an atlas and its normal map are set to null after their upload on
   every tier (the phone already did it for the atlas). Readers checked: `TierDetail.setAnisotropy`, `packs.ts`, `MaterialLibrary.applyOverride`
   all skip a texture flagged `canvasReleased`; nothing repaints a skin; the cache `sets.tex` never disposes one.
2. WALL SHEET (`facadeSheet.ts`): after `finalize` on medium and high the two arrays go after each upload; a later `refresh` (late photo
   set, a mod) makes them again and reads every layer as before (the layers' sources stay on these tiers). Phone and low unchanged.
3. `RenderProxies.covered` (`AoProxy.ts`): a covered mesh whose geometry was disposed AND that has left the scene leaves the list.
LOST CONTEXT, today: three.js sends everything again from the kept arrays, unless a canvas was emptied (`canvasStats.released > 0`,
always on phone and low, and on medium wherever a forced release ran: `koscArt`), then `ContextGuard` asks for a reload.
With the cuts: `ContextGuard` calls `restoreCpuCopies()` on restore: skins are painted again (seeded, same pixels), the sheet is read
again; then three.js sends them like the rest. NOT TESTED in a browser (no lost context was forced).
4. CELL PROXY NORMALS (`AoProxy.ts concatChunks`): on medium and high the unit normals are stored as normalised 16-bit integers
   (67 -> 33.5 MB, for the whole session; also half the GPU bytes of that attribute). Low and phone keep Float32 (they cluster and
   re-merge the proxies). The AO pass normalises the normal in the shader; the direction differs by at most 1.5e-5. Whether a pixel
   moves: see the picture pairs.
FOUND ON THE WAY: `finalizeFacadeSheet()` runs at the end of `loadTexturePacks`, but on the real map the sheet is built later (first
`LotBatch.flush`), so `finalize` never reaches it: on LOW and PHONE the sheet's pixels and its layers' canvases are therefore never
freed, whatever the comment says. Not changed (those tiers are not this seat's, and freeing would stop late photo sets reaching the walls):
for the lead. On medium and high the cut does not wait for `finalize` for that reason.

## 4. Measured (same build, switch on and off; real map, medium, warm=0, drawing stubbed except one real draw every 30 frames, ledger on)
Files `scratchpad/arrays/own0d.json` (round 9 tree), `own1d.json` (cuts 1 and 3), `own2d.json` (all four).
| typed arrays, MB (engine's figure) | round 9 | cuts 1 + 3 | all four |
|---|---|---|---|
| after boot | 620.3 | 537.9 | 424.5 |
| after the 741 m drive | 778.7 | 625.6 | 532.8 |
| script heap after the drive | 186.9 | 186.4 | 186.4 |
After the drive, all four: car skins 118 -> 19 (the 7 far-model skins nobody has seen yet), wall sheet 56 -> 0, covered 50 -> 0, cell proxies 147 -> 110.
What holds the 533 MB that are left: streamed blocks 142 (27 of it their shadow casters), cell proxies 110, car geometry and its caches ~70,
people ~63, roads 26, library normal maps 29, furniture 27, top level 11, the rest ~35.
NOTE on the probe: `picfix-stream --nodraw` never draws during the drive, so only what was drawn at boot is uploaded there; the
census has `--draw-every N` for that reason. In real play everything in view is drawn, so the real figure is at least the one above.

### Pictures
- `scripts/dev/arrays-shoot.mjs` (same build, `?keepcpu=1` against default; six views; medium and low): files `scratchpad/arrays/shots/`.
  I LOOKED at the medium street pair: the same street, wall, door, trees, shadows and marker; the people stand a step apart (looks are
  made by the clock) and the player wears another hat. By numbers the pairs are NOT equal (0.04 to 15 percent of pixels over 12 of 255):
  the difference picture of the house front shows thin lines along every edge and the leaves (a sub-pixel shift between two boots),
  flat walls black. Two boots of this game do not give the same frame, so this pair cannot prove "identical"; it shows nothing broken
  (no black car, no grey wall, no missing shadow) on medium and low, day and night.
- `scripts/dev/arrays-ab.mjs` (ONE page, paused, medium, AO on with 23 cells drawn, 18 shadow cells): pictures before and after the
  5,153 cell proxies' normals are packed in place, against two frames with nothing changed (colour channels differing / over 2 / worst):
  street 476,353 / 575 / 26 against 468,826 / 523 / 15; house front 602,535 / 8,830 / 59 against 607,445 / 11,248 / 66; night
  755,663 / 34,505 / 56 against 750,564 / 33,583 / 54. So the packed normals change the picture no more than one frame differs from the next.
- Skins and the sheet: the GPU holds the bytes it was sent before they were let go; nothing is sent again (flag `canvasReleased`).
  Seen: cars and walls have their paint in every picture of the default runs (28 textures on medium, 22 on low without pixels).

## 5. Not done, and the next levers (largest first)
1. STREAMED BLOCKS, 142 MB and the part that grows as he drives: letting the CPU copy go after upload (three.js' `onUpload`). Readers
   found: `buildStaticProxies` when a session switches up from the phone tier (`src/main.ts:567`: needs a guard for an empty array);
   the shadow-only caster merge (done BEFORE the block joins the scene: safe); bounds (computed at the merge: safe); a lost context
   (the streamer would have to drop and rebuild near chunks); phone sun casters. Not started: too deep for what was left of the budget,
   and the stubbed probe cannot show it. Roads (26) and furniture (12) are the same case.
2. CELL PROXIES, still 110 MB, all made at boot though only cells within 45 m (shadow) and 70 m (AO) are ever drawn: build a cell when
   the player comes near (in slices), or at least drop the normals on low and phone, which have no AO pass (half the bytes there).
3. LIBRARY NORMAL MAPS, 25 MB on no material once a photo set replaced them (every tier; `applyOverride` `drop` frees only the GPU side,
   on phone and low only). Safe only with proof that no clone made before the override still shows one: not done.
4. People: the leg tube arrays (15 MB, 865 arrays held by a cache, not by the scene), the source shapes (15 MB). Module top level: 11 MB in 6 arrays, not opened.
5. `finalizeFacadeSheet` never reaches the sheet on the real map (see above): low and phone keep its pixels.

## 6. The clean pairs (`scripts/dev/picfix-stream.mjs`, same build `scratchpad/arrays/dist2`, medium, 741 m at 20 m/s, `--nodraw --gctrace`, warm=0; order keep, drop, drop, keep; nothing else of mine running, load 3.1 to 3.8 from the probe itself)
| | keep 1 (`keepcpu=1`) | drop 1 | drop 2 | keep 2 |
|---|---|---|---|---|
| typed arrays after boot, MB | 686.3 | 496.8 | 497.8 | 687.1 |
| typed arrays after the drive, MB | 831.0 | 601.9 | 601.3 | 834.6 |
| script heap after the drive, MB | 177.2 | 177.1 | 177.5 | 177.6 |
| page open to ready, s | 46.7 | 46.9 | 47.6 | 46.4 |
| full collections: count / sum ms / median ms / longest ms | 29 / 839 / 28.7 / 36 | 28 / 825 / 29.0 / 44 | 22 / 663 / 29.9 / 47 | 24 / 748 / 31.9 / 41 |
| seconds between full collections, median | 6.0 | 6.0 | 6.3 | 6.4 |
| small collections: count / sum ms | 281 / 765 | 294 / 764 | 285 / 793 | 280 / 748 |
| frames over 33 / 50 / 100 ms | 70 / 34 / 2 | 73 / 31 / 2 | 67 / 31 / 3 | 75 / 30 / 1 |
| median frame, ms | 12.2 | 12.6 | 12.1 | 12.9 |
PLAINLY: 190 MB less after boot and 231 MB less after the drive; nothing else moves. The full collections come every 6 seconds either way
and take as long (their length follows the 177 MB script heap). The cut is memory, not stops. The drive in this probe draws nothing, so skins
made during it are never uploaded here; with real draws the census found another 70 MB gone (533 against 602).

## 7. Lost context, tried in a browser (`scripts/dev/arrays-lost.mjs`, WEBGL_lose_context, medium)
- Real map, with `?keepcpu=1` (round 9's behaviour) AND with the cuts: the context comes back and the "reload" notice is shown in both
  (a canvas is already emptied after upload on that map, so `ContextGuard` asks for a reload). No page error. So on the main map nothing is worse.
- Grid map on medium: NOT verified. The page was killed for memory twice on this box before the loss. There `restoreCpuCopies()` would run
  (skins painted again from their seed, the sheet read again): covered by unit tests only (`tests/unit/textures/arrays-cpucopies.test.ts`).

## 8. Files
New: `src/textures/cpuCopies.ts`, `scripts/dev/arrays-owners.mjs` (the census), `arrays-shoot.mjs`, `arrays-ab.mjs`, `arrays-lost.mjs`,
`tests/unit/textures/arrays-cpucopies.test.ts` (8), `tests/unit/render/arrays-proxies.test.ts` (3).
Changed: `src/entities/models/carSkin.ts` (buildSkinTexture), `src/textures/facadeSheet.ts` (lean arrays), `src/render/AoProxy.ts`
(packed normals, covered list), `src/render/ContextGuard.ts` (one line: `restoreCpuCopies()` on restore).
Raw results: `/tmp/claude-0/s/790617274491/scratchpad/arrays/` (lost if the container restarts): `own0.json`, `own0d.json`, `own2d.json`, `pic-*.json`, `shots/`, `ab-medium/`, `lost-real-*/`.

## Lead's check (25 Dec, 09:25 UTC)
Read the whole diff: every place that asks for a re-upload of a skin or the sheet (`TierDetail`, `packs`, `MaterialLibrary`) tests `canvasReleased` first, and nothing disposes a skin texture.
Looked at 16 of the 24 pictures (car by day and night, wall, night street or the way back, medium and low, keep against drop): the same car paint, walls and light; only passing cars and people differ.
Not looked at: a quality switch in the middle of a game; a lost context on the grid map.
