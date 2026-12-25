# SPIKES (seat Nora), 25 Dec 2026: the long frames that are left after round 8

Status, 06:50 UTC: forge slices DONE in the tree (tsc clean, same bytes proven on 36 looks); the moving car is next; no browser run yet, the six folders not run yet.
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
