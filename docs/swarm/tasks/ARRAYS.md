# ARRAYS (seat Mara Quinn), 25 Dec 2026, round 10: who holds the ~840 MB of typed arrays

Status, 09:25 UTC: TABLE DONE, FOUR CUTS IN THE TREE (tsc clean, 11 new tests green), measuring. First census, cuts 1 and 3 only, one real draw every 30 frames: after boot 620 -> 538 MB, after the drive 779 -> 626 MB. Running now (`scratchpad/arrays/chain.sh`): census with all four, picture pairs on medium and low (`scripts/dev/arrays-shoot.mjs`, same build with and without `?keepcpu=1`), then picfix pairs. Off switch: `?keepcpu=1` (or `=skins`, `sheet`, `covered`, `proxynormals`).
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
