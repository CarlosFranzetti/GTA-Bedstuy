# SPEED (seat Theo), 24 Dec 2026, round 2: draws on Kosciuszko and DeKalb

## Answer to the lead, about 15:45 UTC: what is LIVE (master has the 15:21 autosave `98c28e9a`)

In that snapshot, all compiling:
- `src/world/landmarks/batch.ts` (new) and `layer.ts`: shown sites merged per material per 96 m cell (far forms 256 m), wall classes on a copy of the facade
  sheet, one merged shadow caster per cell. Silhouettes spread over frames. Low near range 170 -> 130 m, medium 260 -> 220 m.
- `src/render/ShadowOnly.ts` (new), `BlobShadows.ts`: merged casters shown only during the shadow render; lot prism cells 100 -> 200 m.
- `src/world/roadnet/buildingStream.ts`: a streamed chunk casts through one merged mesh (low: within 45 m of the camera). Not on phone.
- `realWorld.ts`: one word, `batch: true`. `TriBreakdown.ts`: debug only.

Known fault in that snapshot (cost only, nothing looks different in the pictures taken): **some things cast twice**. `applyShadowFlags` (main.ts
calls it again in `syncSunCasters`) switches `castShadow` back on for meshes that already cast through a merged one, and for the merged casters of
chunks built at boot. Extra shadow-pass triangles, mostly on medium and high (no reach limit there). Draw counts are still far lower than before.

Changed since 15:21 (in the tree, NOT live, NOT run in the game: the capture was stopped for the release check):
- the fix for the above: `userData.castByProxy` honoured in `Shadows.applyShadowFlags` (set in `buildingStream.ts` and `batch.ts`); a boot chunk's merged
  caster is marked `retired` in `AoProxy.ts` and `shadowOnlyInReach` returns false for it (`ShadowOnly.ts`). `tsc` clean.
- `tests/unit/world/landmark-batch.test.ts` (new, 1 test, passed before the fix).
If the release check is testing the working tree, it includes these.

## Measured (software rendering: counts only; canvas 960 x 540, hour 17.5, `scripts/dev/speed-views.mjs`)

Before = the same tree with the batching, chunk casters, 200 m cells and near-range change switched off. After = the 15:21 code.

Low (budget 220 draws, 500k triangles), draws then thousands of triangles:

| view | before | after |
|---|---|---|
| start | 321 / 438 | 274 / 544 |
| koscHero | 340 / 501 | 262 / 501 |
| koscYard | 305 / 472 | 237 / 494 |
| koscMG | 447 / 596 | 335 / 564 |
| dekalbAve | 445 / 610 | 335 / 526 |
| dekalbShops | 379 / 428 | 288 / 483 |
| farAve | 345 / 731 | 276 / 519 |
| throop | 352 / 612 | 257 / 567 |

High (budget 450 / 2,000k): start 561 / 900 -> 478 / 999; koscHero 659 / 1,071 -> 558 / 1,351.

Every view is still OVER the low draw budget (237 to 335 against 220). Triangles are over 500k in most views, and up in four of the eight low views
(coarser culling of merged meshes). Start-view counts vary a little between runs (people, traffic, how much is built at boot).

Picture pairs (low, eight views): `docs/swarm/teams/sheets/speed-1.jpg`. No pop or hole seen in still pictures; residence wall pixels equal before and after.

## Tests
render + landmarks, kosc, dekalb, roadnet-stream: 805 passed, 1 failed (chunk tag on the new caster), fixed, roadnet-stream re-run green. That run was
BEFORE ShadowOnly and `landmarkSheet`. NOT run since: the whole `tests/unit/world` and `tests/unit/render` folders.

## Not verified
Anything on a real GPU; milliseconds or stalls; motion (rebuilding a cell while driving; a site's look switching at the cell merge); night; medium and
phone tiers; whether the sheet copy compiles a new shader (one long frame) at the first landmark; shadows looked at closely.

## Left, in order
1. After the release check: re-run the views with the cast-twice fix (low and high).
2. Draws still to take: building chunks 36 to 60, landmarks about 60, far cars 25 to 45 (two or three per type), far building boxes 10 to 12, people and
   door and mission markers 15 to 30 (not my files).
3. Long frames not attacked: a site's atlas painted and uploaded at first approach (DeKalb 1024 x 2048), signs; needs a prewarm line in main.ts.
