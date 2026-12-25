# SPIKES (seat Nora), 25 Dec 2026: the long frames that are left after round 8

Status, 07:15 UTC: HANDED BACK AT THE TOKEN BUDGET. Three changes in the tree, ON by default, tsc clean: (1) forge slices (eye patch faster, dressing and cloth extras with pauses), (2) a new moving car is a shell for three steps (`?movingshell=0` off), (3) the torso bands of a look are measured by the forge. Same bytes and the same street are proven by tests. Tests on the final code: entities 1,335, game 687, physics 118, render 385, world 1,161 passed; sim: see the lead's hand-back report. NOT DONE: no browser run of the FINAL code (the after build has changes 1 and 2 only), no picture, phone and grid not booted, hair / backpack / scarf / hijab slices, buildings' bounding sphere. The container restarted at 06:58 UTC; nothing was lost.
Brief: in `scripts/dev/picfix-stream.mjs` (medium, 741 m at 20 m/s, `--nodraw`, drawing stubbed) about 100 of 2,200 frames are over 33 ms.
Output must stay identical bit for bit; nothing may pop in.

## What the round 8 result files say (r8-on2.json, the 24 worst frames, 69 to 142 ms)
- forge, one slice too long: `eyePatchFor` / `buildEyePatch` (`hit`, `rhoOf`) 55 to 98 ms; `buildHair` (`shell`, `fieldOf`, `blur`) 75 to 77 ms;
  `dressLodBody` (`legTubes`, `withTubes`) 52 to 109 ms; `clothExtras` (`neckCollar`, `collarRows`, `hemRows`) 55 ms.
- a full collection of about 35 ms sits inside 9 of the 24.
- `CarLod.typeFor` / `build` (far model of a car type: `buildCarModel`, `clusterGeometry`) 78 to 103 ms: with `warm=0` only (the title screen makes them).
- buildings `flush` / `buildRealBuildings` 59 ms once; a crash (`onContact` / `onImpact`) 75 ms once.

## Plan
1. Forge: yield inside the long steps (same code, same order, so same bytes), or a faster algorithm where a hash test proves the same bytes.
2. A moving car spawned out of sight: shell, then the sliced builder of round 8.
3. Rank the 33 to 60 ms frames by part.

## Done 1: the forge's long slices (same bytes: `tests/unit/entities/spikes-same.test.ts`, fixture written by round 8's code BEFORE any change)
- `pedEyes.ts buildEyePatch`: (a) the ray skips candidates whose box the point is outside (1,400 candidates, 181 rays an eye); (b) `rhoOf` stops halving once no
  compared value (`RHO_CUTS`) lies between `lo` and `hi`; (c) a corner's and an edge midpoint's ring is worked out once. In node: 35 to 60 ms -> 8 to 18 ms a look.
- `pedMesh.ts`: `dressLodBodySteps` (the dressing with four pauses; `dressLodBody` and `dressLod` drain it, so every other caller is as before), `dressedForSteps`,
  `clothExtrasSteps` (pause after the collar, the hem, each cuff). `dressPause` puts `lastFaceDelta` back after a pause.
- In node, 36 looks without the texture bake: 892 slices -> 1,584; slices over 50 ms 14 -> 1 (the very first look, cold code); the rest at most 27 ms (were 50 to 74).
- NOT done: `buildHair` (long and wavy hair, 75 ms in two browser frames) is still one slice.

## Done 2: a new moving car is a shell for three steps (`?movingshell=0` off; off with the parked builder too)
- `TrafficSystem.spawnTraffic`: the car (90 to 150 m away, where every car is drawn as its far model) is made with `Vehicle.deferModel` + `Vehicle.deferBare` (a shell that
  fills no cache), gets its driver through `driveAsShell()` and is registered as before; `buildMovingShell` runs one `buildModelStep` a step for the oldest (more than six
  waiting: the oldest whole). Only when `SPAWN_MIN > near distance + PARKED_URGENT` (true on every tier: 14, 40, 52, 72 m). The parked builder still builds any shell
  the renderer asks for at once.
- Tests: `tests/unit/entities/parked-build.test.ts` (SPIKES block: bit for bit the car built whole with its driver, on cold caches; same body step for step while built),
  `tests/unit/game/parked-defer.test.ts` (2,400 steps on and off: every car's id, type, colour, place, speed equal at 12 checkpoints; 130 moving shells, longest 19 steps, nearest 90 m).

## Done 3: the torso bands of a look are measured by the forge (`pedProportions.torsoBandsSteps`, run after `lookSteps` in `pedForge.ts`)
The first person of a look measured them in its first animated frame (`AnimController` -> `clearRad` -> `torsoHalfWidthAt` -> an undressed `dressLod`, 30 to 40 ms inside the
simulation step: frames 596 and 1364 of the first before-run, 92 and 65 ms). Test: the bands made ahead equal the ones measured on demand (spikes-same.test.ts).
Not covered: people made on the title screen or at boot measure theirs in their first frame as before.

## Browser pairs (medium, 741 m at 20 m/s, warm=0, DRAWING STUBBED, this box; order before, after, after, before; the after build is WITHOUT change 3)
| | before 1 | after 1 | after 2 (disturbed) | before 2 |
|---|---|---|---|---|
| frames over 33 / 50 / 100 ms | 106 / 35 / 3 | 92 / 36 / 0 | 111 / 32 / 6 | 107 / 32 / 5 |
| ms over 33, summed | 1,688 | 1,704 | 2,065 | 1,818 |
| forge ms inside the frames over 33 | 1,971 | 1,476 | 1,651 | 2,205 |
| frames over 33 where the forge is the biggest part | 56 | 37 | 38 | 60 |
| worst frame, ms | 127 | 97 | 199 | 155 |
| median frame, ms | 13.3 | 14.5 | 14.9 | 14.0 |
Honest reading: the forge's share of the long frames fell by about a quarter and it is the biggest part in 37 or 38 long frames, not 56 to 60; the COUNT of frames over 33 ms did
not fall on this box. The median frame here is 13 to 15 ms, so any slice over about 18 ms still makes a frame over 33: a 60 ms slice cut in three of 20 gives three such frames.
After 2 ran while I ran tsc twice (frames 685 to 690 show a stall: a bake chunk of 57 ms that is 3 ms otherwise): do not trust it.
What is left in the after-runs' worst frames: a full collection of 33 to 65 ms inside most of them; the far model of a car type (`CarLod.typeFor`, 77 to 97 ms: warm=0 only);
`buildHair` 59 ms, `backpack` / `scarf` `followSkin` 57 to 73 ms, `hijabShell` 49 ms (each one forge slice still); buildings `computeBoundingSphere` 40 to 62 ms.

## To continue (a fresh seat)
- Run two clean pairs on the final code (nothing else running): `VITE_HOSTED=1 npx vite build --outDir <d> --emptyOutDir --minify false`, then
  `scripts/swarm-render.sh node scripts/dev/picfix-stream.mjs <out.json> --dist <d> --q medium --metres 741 --speed 20 --nodraw --gctrace`. The report now has `over33`
  (milliseconds by part inside the frames over 33 ms, and which part was the biggest). Before = commit a35b00f5.
- Next slices by the profile: `buildHair` (long, wavy, box braids: `shell`, `fieldOf`), `buildAccessory` backpack and scarf (`followSkin`), `hijabShell`, `withTubes`
  (`legTubes`, `seatPanel`); buildings: `computeBoundingSphere` of the merged block (40 to 62 ms; three.js walks it through `fromBufferAttribute` with `denormalize`).
- Full collections of 33 to 65 ms sit inside most of the worst frames that are left: the garbage of the people painters and the lot builder is the lever there.

## Lead's check on the final code (25 Dec, 07:20 to 07:45 UTC)

Quiet box, fast drive, medium, drawing stubbed, `warm=0`, order after, before, before, after. "Before" is round 8.

| run | frames over 33 / 50 / 100 ms | worst ms | forge ms inside long frames | full collections, sum ms |
|---|---|---|---|---|
| before 1 | 81 / 23 / 1 | 216 | 1,705 | 700 |
| before 2 | 86 / 21 / 1 | 135 | 1,576 | 711 |
| after 1 | 45 / 18 / 4 | 156 | 625 | 716 |
| after 2 | 57 / 21 / 0 | 85 | 778 | 732 |

So on a quiet box the count over 33 ms did fall, unlike in the seat's own runs. Frames over 50 ms did not. Two runs a side, software box: not proof for a real computer.
Pictures of four moving cars just after they appeared, `?movingshell=0` against on: no pixel differs by more than 25 of 255, bar 5 pixels in one. Only one of the four was still a shell when shot, and it was not yet drawn in either build.
