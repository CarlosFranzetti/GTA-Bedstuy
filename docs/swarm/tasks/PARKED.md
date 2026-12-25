# PARKED (seat Iris), 25 Dec 2026: parked cars far from the player hold data only

Status, 05:55 UTC: CODE IN THE TREE, ON BY DEFAULT, tsc clean. Tests with it on: entities 1,330 passed 4 skipped (13 new in tests/unit/entities/parked-build.test.ts), game 684/7 skipped, physics 118/1, render 385, world 1,161/6 (the same counts as STOPS6); sim still running. NOT yet run: the browser probe pair (scripts/dev/picfix-stream.mjs now reports heap, typed arrays, boot time and the builder's numbers) and the picture pair (scripts/dev/parked-shoot.mjs, parked-diff.mjs). If this note is the last thing left: run them before trusting it, or flip the default (parkedBuildOn in src/entities/parkedBuild.ts). Switch: `?parkedbuild=0` turns it off (also off with `?lod=0`).
Brief: STOPS6's first lever. On the real map all 992 parked cars are built whole at boot (60 MB of script objects, about 30 MB of
uniform copies, 298 MB of typed arrays). A far parked car should keep only its data; its model is built when the player comes near.

## Design (what is in the tree, or about to be)
- `src/entities/Vehicle.ts`: a car can be a SHELL: body, spec, seed, damage, impacts, lights state, chassis springs all live; no
  `CarModel`. `Vehicle.deferModel` (static, set by `TrafficSystem.spawnParked` round each far parked car it makes) makes the
  constructor skip the build. `buildModelStep()` builds in three slices (0: body parts and the details geometry of the look,
  1: the paint, 2: assembling the nodes), `buildModelNow()` in one go, `dropModel()` lets the model go.
  - drop gives back shared geometry and paint through `CarModel.release` (STOPS6). The model's own materials are NOT disposed
    (disposing the last user of a shader program hands the program back and it would compile again in play); the collector takes them.
  - never dropped: a driven car, a moving car, a burnt car, damage over 0.15 (such a car is drawn whole at any distance today), an
    open door, a dent still being built, a model from a file (`Vehicle.sources`).
  - damage kept: `damage` and `impacts` stay on the car; the dent rig is rebuilt from them after the model is (same seed).
  - `driver = x` (now an accessor), `setDoor`, `doorSwing`, `setBurnt` build the model at once if it is not there.
- `src/entities/parkedBuild.ts`: the switch, the distances, `ParkedBuilder` (one slice a step for the nearest shell inside the
  build ring; a shell the renderer asks for, or one too close, is built whole at once and counted as `late`; at most 2 drops a step).
  Build ring = the tier's near distance (where a car turns from far proxy to full model) + 50 m; drop = + 80 m.
- `src/render/CarLod.ts`: a shell is ALWAYS drawn as its far proxy (it can never vanish); style (coupe, cab) and lamp levels come
  from the car's data; a shell inside the near distance of the camera (free camera, cutscene) is flagged `wantModel`; a shell
  with no far proxy (type without one) is flagged and built at once. Lamps are bound again when the model changes.
- `src/game/TrafficSystem.ts`: defers parked cars farther than the build ring from the start point, except the first car of each
  type (so every type's shaders are in the boot compile); runs the builder in `update`.

## Readers of a car's model found (and what each does with a shell)
see the report section at the end (filled in as checked).

## Not done / not verified
everything, yet.
