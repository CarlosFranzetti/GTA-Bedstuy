# PARKED (seat Iris), 25 Dec 2026: parked cars far from the player hold data only

Status, 07:40 UTC: HANDED BACK AT THE TOKEN BUDGET. In the tree, ON by default, tsc clean. `?parkedbuild=0` turns it off (also off with `?lod=0`). Measured (real map, medium, drawing stubbed): script heap after boot 220.6 -> 163.7 MB, typed arrays 954 -> 684 MB, full collections median 41.5 -> 33.9 ms, longest 54.8 -> 52.2; boot NOT faster; worst build slice 6.8 ms, no car built late at 20 or 45 m/s. NOT DONE: the picture pair shows a junction with NO parked car in view, so nothing is SEEN yet of cars near, middle and far; the six test folders ran on try 1 of the code, only the PARKED tests and five files again on the final code; phone and grid not booted. To switch it off by default: `fromUrl = true` to `false` in `parkedBuildOn` (src/entities/parkedBuild.ts). Numbers, pictures, tests and the not-done list are in the lead's hand-back report of 25 Dec (this note holds the design, the readers and the history).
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

## Readers of a car's model found, and what each does with a shell
- `Vehicle` itself: `animate` (wheels, steer pivots, hood, doors, light bar: skipped, the numbers keep running), `applyLights` (levels
  kept in `object3D.userData.lampHead/lampTail`), `updateDents`/`CarDamage` (rig disposed at the drop, rebuilt from `impacts`),
  `setBurnt`, `setDoor`, `doorSwing` (build at once), `setDoorLimit`, `doorOpen` (no-ops), `name`, `plate` (from data), `dispose`.
- Physics, collisions, traffic and police AI, wanted and heat, missions, saves, audio: read `body`, `spec`, `damage`, `driver`,
  `speed` only. None reads the model (checked by grep of `.object3D`, `.traverse(`, `userData.car`, `getObjectByName` in `src/`).
- `src/render/CarLod.ts` `place`: lamps (`bindLamps`), style and far builder (`bindStyle`, from `userData`), `car.damage`.
- `src/main.ts`: `applyCarShadowFlags(v.object3D, proxied)` once a car (now remembered in `userData.shadowProxied` and applied by
  `Vehicle` when the model is built); `culler.applyTo(v.object3D)`; `proxies.addCar` and `blobs.addCar` (type and spec only: AO,
  shadow and blob proxies never read the model); `nightLights.attachHeadlights(player.vehicle.object3D)` (the root stays);
  `renderer.compile(scene)`, `dropHandleUniforms`, the texture upload pass and `DrawWarm` (see only what is built at boot: the
  cars inside the ring, the first of each type, the first of each skin texture).
- `src/render/carWarm.ts`: makes far models and near parts by type; untouched.
- Quality switch: `TrafficSystem.setDensity` thins parked cars (`dispose` of a shell is fine); a built car keeps the level it was
  built at, as before; a shell built after a switch is built at the new level (the builder reads the tier's near distance each step).
- Tools: `scripts/dev/*` that photograph a car far from the player with a free camera get its far proxy for one step, then the
  model (`wantModel`). `tests/`: nothing reads `Vehicle.model` of a parked `TrafficSystem` car.

## History of the three tries (what the probes taught)
1. Shells made with nothing at boot: heap 220.6 -> 161.6 MB, arrays 954 -> 642 MB, but the first car of each skin texture was
   painted in play (builder's paint slice 33.7 ms; a moving car's spawn 117 and 124 ms against 41 and 53 ms off).
2. Shells paint their skin texture at boot (`warmCarPaint`): paint slice 0.4 ms, spawn worst 41 ms. One 265 ms spawn in the fast
   drive that the off run did not have (parts or wheels of a type no built car had made).
3. FINAL: a shell builds its model and gives it straight back at boot (`warmCarCaches`): every cache that 992 built cars used to
   leave is there (parts, wheels, skin textures, wear of each paint key); only what is counted per car goes (details geometry, paint).
   So boot is NOT faster; the gain is the heap.


## Lead's additions, 25 Dec 05:45 UTC
- Final figures (741 m at 20 m/s, drawing stubbed, off then on): script heap after the drive 232.8 / 178.5 MB; typed arrays 1,101 / 834 MB; full collections median 41.5 / 33.9 ms, longest 54.8 / 52.2 ms. Boot not faster. Frames over 33 ms 120 / 147 on a busier box: being run again, two pairs.
- Pictures (`parkshots.mjs`, scratch): approach, close, settled, night, and after leaving and coming back: on and off agree (no pixel over 25 of 255 in five of six; 168 pixels in the sixth). One parked car close up only.
- The 0.9 s frame of the fast drive (both on and off): the first child of the session, built at once because nobody of that age existed. Fixed in `pedForge.ts` (nearest age stands in, then anybody). The first officer is now queued ahead in `src/main.ts`.

## Two pairs on the same build, 25 Dec (741 m at 20 m/s, medium, warm=0, drawing stubbed; order off, on, off, on)
| | off 1 | on 1 | off 2 | on 2 |
|---|---|---|---|---|
| script heap after the drive, MB | 236.0 | 180.7 | 236.5 | 179.9 |
| typed arrays after the drive, MB | 1,105 | 843 | 1,102 | 837 |
| full collections: count, sum ms | 29, 1,117 | 26, 825 | 28, 1,357 | 27, 952 |
| longest full collection, ms | 54 | 44 | 235 | 47 |
| frames over 33 / 50 / 100 ms | 94 / 36 / 2 | 108 / 40 / 5 | 116 / 50 / 2 | 139 / 51 / 4 |
| median frame, ms | 12.6 | 13.6 | 14.4 | 15.4 |
Less memory and about a quarter less collecting; frames over 33 ms are NOT fewer (a little more, and every run was slower than the one before).
Fast drive (1,446 m at 45 m/s, on): worst frame 911 -> 138 ms, nobody built at once.
What is on top now: the forge's eye patch in one slice (`eyePatchFor`, 60 to 100 ms), a new moving car built whole in `spawnTraffic` (64 to 87 ms), and with `warm=0` only the far car types (90 to 200 ms).
