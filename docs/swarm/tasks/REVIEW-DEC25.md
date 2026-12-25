# REVIEW-DEC25: code and security check, 25 Dec 2026

Seat REVIEW2, Theo Marsh. Range: `3b83a0cb..6e0e35ef` (rounds 4 to 9). Status: done. Read only: a release check was running, so
no build, test, browser or tsc. No source file edited. "Read" = traced in the code; "suspicion" = not proven.

## Findings, most serious first

### 1. Every car model that goes away keeps its wheel draw state. Medium. Read (not measured)
- `src/entities/models/carModel.ts:839-843` (`release`), `:850` (`new WheelSet`), `src/entities/Vehicle.ts` `dropModel` and `dispose`.
- `WheelSet` is an `InstancedMesh` per car on a shared wheel geometry. three 0.186 keeps vertex arrays per `object.id` in
  `bindingStates[geometry.id]` (WebGLBindingStates.js:84), with references to the instance attribute. They go only on
  `instancedMesh.dispose()` or on the geometry's dispose. Neither happens. So each car that was drawn near and then dropped
  (PARKED) or despawned leaves a VAO, a small buffer and some objects. Size per car is small; it grows all session.
  PARKED multiplies the churn that traffic despawn already had.
- Fix: keep the `WheelSet` in `buildCarModel`; in `release` call `wheels.dispose()` (only fires the event). `warmCarCaches`
  and far builds are unaffected (never drawn).

### 2. A car whose door was opened leaks its door card and liner geometry. Low to medium. Read
- `src/entities/models/carDoors.ts:232-239` makes two `BoxGeometry` per door; `:309` has `dispose()`; nothing calls it.
- Player gets in (door builds), drives or walks off, car despawns, or is later dropped by `dropModel`: the geometries stay in
  three's geometry map with their GPU buffers. Older than this range for despawn; `dropModel` is a new path.
- Fix: `release = () => { doors?.dispose(); wheels.dispose(); detailsGone(); paintGone(); }`. Check that `dispose` also leaves
  the shared door paint/glass geometry alone (it does at :309-314: it disposes card and liner only).

### 3. Shells: "wanted" is judged from the camera, "drop" from the player. Low. Suspicion
- `CarLod.place` asks for a model when the CAMERA is within `near`; `ParkedBuilder.update` drops it when the PLAYER is beyond
  `near + 80`. With the two more than 80 m apart the car is dropped (2 a step) and rebuilt whole next step, unthrottled, for
  as long as the shot lasts. Play never does this; free camera can; the opening's "sky" shot may on the low tier for a few
  cars (home to lens about 100 m, not measured).
- Fix: skip dropping a car whose `userData` was wanted in the last N steps, or pass the camera position too.

### 4. A half-built parked car can leave a cache entry with no user. Low. Read
- `warmCarModel` stage 0 and 1 put a details geometry and a paint in the caches with `users = 0`; they are freed only when
  some car of that look later releases. If the car is removed or never finished, they stay. Three steps is 50 ms, so rare.

## Looked at and found sound
- Removal paths: traffic and police removals call `dispose`; dent jobs cancel through `dmgRig.dispose`; `movingShells` drops a
  removed car at its turn and builds the head if more than six wait.
- Shell readers: driver setter, `setDoor`, `doorSwing`, `setBurnt`, lamps, wheels, damage, names and plates all guard or build.
  Cop cars are never shells.
- `release` is once-only; detail geometry and paint counts match build and release on the car, far-proxy and warm paths.
- Props tile slices: a dropped job has nothing in the world. Block shadow merge: registers only in `finish`.
- `PoseSnapshots`, the kept `entityById` map, `laneIndex`, `DrawWarm` restore, handle-uniform removal.
- Save panel stale flag: both owners refresh when shown. Perf stops capped at 20.
- New URL switches only turn things off; nothing from URL or storage reaches HTML or code in the new code. Native
  `--debug-perf` is a fixed string. Workflows, `vercel.json` and permissions unchanged in the range.

## Simplify (optional)
- `CarWarm.stepSlow` and `CAR_WARM_PLAY_EVERY` are not used by the game (`main.ts` calls `step()` only when idle), and the
  file's header still says it runs in play. Remove both.
- `applyCarShadowRule` and `SHADOW_NAMES` (`Vehicle.ts`, end) copy `CarLod.applyCarShadowFlags`; one shared function.
- Six measuring switches (`?parkedbuild`, `movingshell`, `forge`, `carwarm`, `drawwarm`, `propslice`): remove once his Mac
  has confirmed the speed work.

## REVIEW-DEC24: what is still open
- Fixed: 1 (save script), 2 (cutscene and hospital), 3 (build variables), 6, 7, 9; vite 8.4.6 and parse5 8.1.1.
- Half: 5. Atomics are capped, but `buildDff` still has no running triangle total, so a repeated part is refused only after
  it is all built, if at all (no limit check seen after the build in `registry.ts:258-270`).
- Open: 4 (`native/` npm audit, not re-run), 8 (web headers), 10 (Electron fuses, `GTA_SMOKE`), 11 (`Cutscenes.play` has no
  try round `cut(0)`), the `VITE_VERCEL` grep in the release check, the copied `advanceClock` / move-player code in `main.ts`.
