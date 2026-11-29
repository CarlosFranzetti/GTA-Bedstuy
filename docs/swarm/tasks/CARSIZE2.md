# CARSIZE2: shrink the pack-size cars to fit the real streets (29 Nov 2026, lane CARSIZE2)

Owner (29 Nov): size the cars to the real street map in width; keep the new car dimensions overall; keep street sizes; shrink
cars as a whole by up to 5 percent if needed; shrink people up to 5 percent only if deemed necessary. Lead's reading: streets
never change, pack proportions stay, ONE uniform factor on length, width and height, trucks and bus at today's size, people
untouched here (only a picture: step 5).

## 1. Arithmetic (metres; scratch script `scripts/dev/carsize-arith.mjs`)

Model: half street H, parked car flush KERB_EDGE inside the kerb, lane car at offset o. Slack = H - KERB_EDGE - 2 x sedan width.
Targets: at least 0.35 m to the centre line, at least 0.25 m to a parked sedan (9.1 m); more on 10 m. Sedan width = 2.061 x factor.
Columns: lane sedan to centre line / lane sedan to parked sedan (shortfall shared equally, KERB_EDGE 0.05, the first lane's rule);
parked bigsuv (widest ordinary, 2.31 x factor) to a lane sedan; lane bigsuv to centre line; between two parked sedan rows.

9.1 m street (half 4.55):

| factor | sedan W | slack | centre / parked clear | bigsuv parked vs lane sedan | lane bigsuv to centre | between parked rows |
|---|---|---|---|---|---|---|
| 1.00 | 2.061 | 0.378 | 0.19 / 0.19 | -0.06 (overlap) | 0.07 | 4.88 |
| 0.98 | 2.020 | 0.460 | 0.23 / 0.23 | -0.01 | 0.11 | 4.96 |
| 0.97 | 1.999 | 0.502 | 0.25 / 0.25 | +0.01 | 0.13 | 5.00 |
| 0.96 | 1.979 | 0.543 | 0.27 / 0.27 | +0.03 | 0.15 | 5.04 |
| 0.95 | 1.958 | 0.584 | 0.29 / 0.29 | +0.06 | 0.17 | 5.08 |

10 m grid street (half 5.0): equal-share numbers are 0.41 / 0.41 at 1.00 and 0.52 / 0.52 at 0.95, but the real rule (centre 0.5, clear 0.25
first) applies there because the slack exceeds 0.75 m from factor 0.98 down: at 0.95 a lane sedan has 0.80 m to the centre line and 0.25 m to a
parked sedan (bigsuv 0.28 / 0.40 / etc. in the sheet script); at 1.00 it was 0.58 / 0.25.

Result: the targets need slack >= 0.60 m, i.e. sedan width <= (4.55 - KERB_EDGE - 0.60) / 2. With KERB_EDGE 0.05 that is 1.95 m (factor 0.946, out
of reach); with KERB_EDGE 0.03 it is 1.96 m (factor 0.951). **0.95 is the smallest factor that meets both targets, and the only one in the owner's
5 percent**, when parked cars sit 3 cm inside the kerb (was 5 cm). Below 0.95 nothing meets them. 0.97 gives 0.25 / 0.25 only.
Chosen: `STREET_FIT_SCALE = 0.95`, `KERB_EDGE` 0.05 -> 0.03, centre gap gives first on a street too narrow (down to `CENTRE_FLOOR` 0.35),
the parked clearance takes the rest. On 9.1 m this gives 0.354 m to the centre line and 0.25 m to a parked sedan (a parked bigsuv beside a lane
sedan clears by 0.01 m; a lane bigsuv has 0.23 m to the centre line and 0.13 m to a parked sedan).

## 2. What changed

- `src/entities/carSize.ts`: `STREET_FIT_SCALE = 0.95`, `FINAL_FACTORS` (pack factors x 0.95; the lowered SUV and pickup heights x 0.95 too);
  `HEAVY_AT_PACK_SCALE = false` (trucks, bus, vans in `HEAVY_KEYS` keep TODAY's length, width, height; no vans over 2.3 m exist outside that set).
  The lead should tell the owner: trucks and the bus are NOT scaled up.
- `src/world/streetFit.ts`: `REF_CAR_W` now 1.958 (from the factors), `KERB_EDGE` 0.03, `CENTRE_FLOOR` 0.35, narrow-street rule as above.
- `PARK_SPACING` 14.5 -> 13.8, `PARK_MIN_GAP` 7.2 -> 6.9 (same share of kerb as the first lane's x1.114, now x1.058); `OVERTAKE_SHIFT` 3.5 -> 3.3,
  `PASS_LANE_LINES` [2.7, 3.5, 4.4] -> [2.6, 3.3, 4.2] (x1.07 on today's, the width factor), `TURN_RADIUS_SLACK` 1.1 -> 1.15.
- `tests/unit/sim/carsize-fit.test.ts`: rewritten for the new numbers (it pins a size and geometry).

## Size table (L x W x H, m)

| type | today (before pack) | pack (first lane) | final (x0.95) |
|---|---|---|---|
| sedan | 4.82 x 1.83 x 1.44 | 5.37 x 2.06 x 1.47 | 5.10 x 1.96 x 1.40 |
| suv | 4.95 x 1.93 x 1.74 | 5.51 x 2.17 x 1.65 | 5.24 x 2.06 x 1.57 |
| pickup | 5.60 x 2.00 x 1.90 | 6.24 x 2.25 x 1.62 | 5.93 x 2.14 x 1.54 |
| hatch | 4.06 x 1.70 x 1.52 | 4.52 x 1.91 x 1.55 | 4.30 x 1.82 x 1.47 |
| taxi (cab) | 5.39 x 1.99 x 1.44 | 6.00 x 2.24 x 1.47 | 5.70 x 2.13 x 1.40 |
| police car | 5.04 x 1.91 x 1.48 | 5.61 x 2.15 x 1.51 | 5.33 x 2.04 x 1.44 |
| minivan | 5.18 x 1.99 x 1.77 | 5.76 x 2.25 x 1.81 | 5.48 x 2.13 x 1.72 |
| box truck | 7.00 x 2.44 x 3.30 | 7.8 x 2.75 x 3.37 | 7.00 x 2.44 x 3.30 (today's) |
| bus | 12.5 x 2.59 x 3.20 | 13.93 x 2.92 x 3.27 | 12.5 x 2.59 x 3.20 (today's) |

(Truck and bus wheels and cab widths follow `widthFactor`, which is 1 for them again.)

## Results: PAUSED, PARTIAL (owner paused the swarm, 29 Nov)

Also changed: `TrafficAgent.ts` while `ignoreRayTimer` runs (after a wedge back-off) a car, cop or person within 2.5 m + speed ahead still blocks (a patrol
car backed out of a red-light queue and drove at 7 m/s into the stopped car 1 m ahead: that was the 6 hard AI collisions on grid seed 21).
Tests: `carsize-fit` rewritten; `stuck-regress` re-scanned at the final sizes (trials 1 to 3000: with the backstops no trial is hard or overlapped over 0.55 s; trial
1654 is fine now) and its index lists updated; `realtraffic-turns` expects ['bus','garbage','limo','schoolbus'].

GREEN: `npx tsc --noEmit` clean. tests/unit/sim whole folder: all green except one test (below), including traffic-5min both grid seeds
(no gridlock, none on sidewalks, collisions under 3), stuck-regress (after the index update, not re-run), enter-exit, realtraffic-5min's building test.
Hosted build ok. Single-file build 11,956,380 bytes of 12,000,000 (43,620 left).

RED: `realtraffic-5min.test.ts` seed 4242 "nobody is knocked down by traffic": one pedestrian knocked down; the detail line (street, nearest car) was not read
(it is in `R.knockedDown`, see `realtraffic-run.ts` line 119).

NOT RUN: tests/unit/entities (camfix incl. vault-walk-into-hood 30 fps, carentry, vault-pinned, carbodies, models, carcabin, car-lod-tris), physics, game, world,
core, render; boot checks; camera-shoot frames; triangles and draw calls; the three sheets. `scripts/dev/carsize-sheet.html` now has `?sheet=people`
(adult at 100 and 95 percent at the driver door, side and Classic chase, 2.03 m line, kerb), and the street sheet uses the real sedan width; no sheet was rendered,
so nothing is saved under docs/swarm/teams/sheets/ (the old carsize-*.png there show the pack sizes, not the final ones).

What a 5 percent people shrink would touch (names only): `Player.ts` (`heightScale: 1`, SIT_PELVIS, EXIT_GAP), `models/pedMesh.ts`, `pedBody*.ts`, `pedProportions.ts`,
`pedAges.ts`, `humanModel.ts`, `anim/*` (root height, footlock, posture), `core/Camera.ts` and `CameraViews.ts` (foot rig heights 1.55 and 1.4), `vault.ts`,
`models/carCabin.ts` (seat and door), `game/combat/view.ts` and `anim/combatPoses.ts` (weapons in hand); tests pinning statures: somato-cast, ages-anatomy, pedround3,
pedround4, fit-garments, fit-legs, body-*-probe, body-review-measure. No opinion from pictures yet (none rendered).

ONE NEXT STEP: read the knocked-down line for seed 4242 and fix its cause (likely a parked-car or lane position near a crossing), then run the entities folder,
then the boot checks and the three sheets.
