# CARSCALE: how big should the game's cars be? (27 Nov 2026, lane CARSCALE, seat Imogen Reyes)

Status: pictures and a table for the owner to choose from. NOTHING in `src/` was changed. Nothing from the pack is used or
shown: only its numbers (`docs/reference/pack-measurements.md`). Written early; the "what I saw" part is filled at the end.

## The options

| | Sedan length x width x height (m) | Source |
|---|---|---|
| TODAY (= REAL) | 4.82 x 1.83 x 1.44 | `VEHICLE_SPECS.sedan`. This already is a typical real mid-size sedan (a current mid-size family sedan is about 4.9 x 1.84 x 1.45; my recollection, not looked up). So TODAY and REAL are the same option; the REAL column in Sheet A draws 4.88 x 1.84 x 1.45 only to show how little they differ. |
| PACK | 5.37 x 2.06 x 1.47 | measured from the pack's large sedan (length 5.37 exact, width 2.06 exact, height 1.47 plus or minus 0.04, wheels about 0.66 m across, assumed) |

Scale factors from our sedan to the pack's: length x1.114, width x1.126, height x1.021. Applied to every class in the
PACK-SCALE row. PACK-PROPORTIONED uses the same length and width factors but caps the SUV and pickup height at 1.12 x
the pack sedan (1.65 m).

## What would have to change if he picks PACK scale

Everything below is by grep; none of it was touched.

- Specs: `VEHICLE_SPECS` in `src/entities/Vehicle.ts` (about 40 types; length, width, height each). One pass of factors,
  or per-class numbers. Mass, grip and `camDist` / `camHeight` stay but may want a look (a wider car turns later).
- Collision box: derived, `Vehicle.ts` line ~323 (`halfW: spec.width / 2, halfL: spec.length / 2`). Changes with the spec.
  Also `Player.ts` (door, exit and route points use `spec.width / 2` and `spec.length / 2`), `vault.ts` (hood vault uses
  spec length and height), `Vehicle.doorPos` (0.3 m beside the door).
- Models: built from the spec by `carBodies.ts` / `carModel.ts`. Wheel radius is a per-style constant (`wheelR` about
  0.34), NOT scaled by the spec, so wheels keep their size while the body grows (this is what the sheets show; the pack
  wheel is about 0.33, so this matches). `STYLES.*.dims` for the taxi and police car are fixed in the style table (see
  `carbodies.test.ts` line 93): those two need their own numbers changed.
- Parking bays: `src/game/TrafficSystem.ts` `PARK_SPACING = 13`, `PARK_MIN_GAP = 6.5` (bumper to bumper),
  `CORNER_CLEAR = 8`, `PARK_EXTRA_OFFSET = 2.6`, `LANE_OFFSET = 2.0`. Parked centre is `min(LANE_OFFSET + 2.6, street width / 2 - 1)` from the centreline.
- Lane fit: `src/world/roadnet/lanes.ts` (`laneOffset 2.0`, `laneWidth 3.0`), `src/world/Grid.ts` (`LANE_OFFSET 2.0`),
  `src/world/props/signals.ts`. Real-map streets are mostly 9.1 m kerb to kerb (most common), 10.4 m, 12 to 14 m for
  avenues; grid streets 10 m, avenues 13 to 16 m (`src/world/data/bedstuy.json`, `roadnet-core.json`).
- Traffic following distance: `TrafficSystem.ts` `QUEUE_GAP = 2.5` plus `spec.length` per queued car (line ~713);
  `TrafficAgent.ts` turn speed and minimum turn radius use `spec.length` and `maxSteer` (lines ~459, ~1246).
- Camera: `src/core/Camera.ts` line ~611 pulls back by `spec.length - SEDAN.length` (SEDAN is 4.6 m there); the Classic
  rig is distance 6.2, height 2.7 (`CAM_CLASSIC.vehicle`).
- Shadows: `BlobShadows.addCar(x, z, heading, spec.length, spec.width)` follows the spec.
- Tests that pin sizes or depend on them (by name only): `tests/unit/entities/models.test.ts` (model vs spec within
  0.15 m), `carbodies.test.ts` (model vs spec within 0.05 m, taxi and police use STYLES dims), `cars4.test.ts`
  (length plus or minus 0.8), `carcabin.test.ts` (cabin inside the car), `car-lod-tris.test.ts`,
  `tests/unit/game/parked-spacing.test.ts` (real alternate-side spacing), `tests/unit/sim/` (traffic-5min, pursuit,
  realtraffic-run, spawn-spread, walkable, stuck-misc-lib: gridlock and jams depend on car footprints), `tests/unit/entities/`
  vault-pinned, player-edge, handling-*, camfix-harness, carentry-sweep (door and exit geometry).
  Expect the sim tests to need retuning, not just new numbers.

## Honest risks

- Where the street gets tight (Sheet A top-down, Sheet C): on the 9.1 m real-map street a lane car already overlaps the
  footprint of a car parked beside it by 0.28 m TODAY (lane centre 2.0 m, parked centre 3.55 m); at pack scale that is
  0.51 m. On the 10 m grid street: clear 0.17 m TODAY, overlapping 0.06 m at pack scale. Cars do not usually sit side by
  side that way (parked cars are 13 m apart), but any pack-scale choice needs `LANE_OFFSET` and `PARK_EXTRA_OFFSET`
  retuned or the narrow streets widened. Between two parked rows: 5.44 m TODAY, 4.98 m at pack scale.
- Class mix: the pack's sedan is large for a sedan; scaling every class by the same factors gives a 13.96 m bus (2.94 m
  wide) and a 7.9 m box truck. If he wants the old-games feel for cars only, scale cars and leave truck and bus at today's size.
- SUV +21 percent and pickup +33 percent taller than the sedan TODAY (Sheet B); at plain pack scale the SUV is +22
  percent and the pickup +33 percent. The pack scale alone does not fix his "SUVs and trucks feel too big" complaint; the
  PACK-PROPORTIONED row (heights capped near +10 to 11 percent) does. A 1.62 m pickup is low for a pickup: it reads
  like a long wagon with a bed.
- Wheels: unscaled by the spec route (0.34 m radius), so pack-scale cars look slightly under-wheeled; the pack's own wheel is about 0.33 m so this is faithful.
- Retuning load: sim tests (traffic, pursuit, real-map runs) and the stuck, door and exit logic were all tuned on
  today's footprints; expect a round of sim retuning. Not a blocker, but not a quick edit.
- My view: today's sedan is already real-world size. Pack scale is a style choice (bigger, wider, old-games feel) with a real cost
  on narrow streets. If he picks it, take PACK-PROPORTIONED (same length and width, SUV and pickup heights capped), and
  widen the lane offsets before touching anything else. If he mostly wants the cars to feel bigger on screen, a cheaper
  alternative is a Classic car camera pulled back a little (no sim change); I did not draw that.

## What the sheets show (checked by looking at them)

- `docs/swarm/teams/sheets/carscale-a-sedan.png`: sedan at 4.82 x 1.83 x 1.44, 4.88 x 1.84 x 1.45 and 5.37 x 2.06 x
  1.47, one 1.74 m adult at the driver's door in each; side, front three-quarter, top down with the street and kerbs, Classic on-foot chase view.
- `carscale-b-family.png`: three rows (TODAY, PACK-SCALE, PACK-PROPORTIONED) of eight classes with their numbers and height versus the sedan.
- `carscale-c-street.png`: a brownstone street (plain box stand-ins) with both kerbs parked and one car in its lane, TODAY and PACK, on-foot and car chase cameras.
- Tool: `scripts/dev/carscale-sheet.mjs` and `carscale-sheet.html` (`--types a|b|c`).
- Limits: the adult is the simple human builder (1.74 m), not the dressed glb people. The taxi, police car, pickup, hatch
  and bus ignore a changed spec (fixed style dims), so at pack scale their whole models are scaled (wheels too; marked *).
  Sheet B TODAY numbers are the built models' measured sizes (taxi 1.63 high, hatch 1.59, bus 3.38 differ from
  `VEHICLE_SPECS` 1.44, 1.52, 3.2: the models, not the specs, are what the player sees). Buildings are boxes, not the game's own.
  The lanes drawn assume the real-map lane offset 2.0 m and 9.1 m street; avenues 12 to 14 m are roomier.

