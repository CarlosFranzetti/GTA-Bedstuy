# VAULTCAM (30 Nov 2026, lane VAULTCAM, seat Imogen)

Job: the four red camfix `vault-walk-into-hood` tests (lens jump 0.62 m, view turn 553 deg/s after landing).

## Cause (proved with numbers, 60 Hz frames t=1.9..2.5)
Not the vault set-down, not the stuck rescue, not the hood length. At t about 2.08 the vault ends and the player's body goes back into the physics
world while the camera still has `ignoreId` = the vaulted car (`Player.cameraIgnoreId`, vault tail). `ThirdPersonCamera.dynamicLimit` casts the
lens ray from the target ignoring the car; the ray starts inside the player's own capsule and hits it at 0; the code then re-casts ignoring
THAT body only, which un-ignores the car. The car, which the lens ray crosses at its end corner, then gives dyn = 0 .. 0.37 (reach falls 3.29 ->
0.57 m in 0.25 s, lens x 5.09 -> 2.27, view swings). Before the fix, dyn = 1000 during the vault (player body removed) and 0.00 at t=2.10.
It was latent at the old car size (the ray missed the car's corner); the longer final hood put the ray across it.

## Fix (src/core/Camera.ts, `dynamicLimit`)
After the inside-hit retry, if the new hit is the ignored car (`selfId`), cast again from just past that car (0.02 m) ignoring it; the capsule
is behind the new origin so it cannot be hit twice. Distances add the skipped length. After: dyn = 1000 for the whole landing, reach steady at 3.29.
camfix: 153 passed (all scenarios, 30/60/144 and hitches). No limit changed. Scenario start x 4.87 -> 4.74 (CARFINISH) left as is.

## Folders at the final sizes (after the fix; tsc clean)
entities 1,210 passed / 3 skipped; physics 118 / 1 skipped; sim 272 / 7 skipped / 2 todo. All green.
single-file bytes 11,960,503 of 12,000,000
Folders also green: game 622, world 924, core 256, render 346, textures 427, transit 30, mods 51, assets 117 (no test needed a new size number).
Boots (hosted build, --noframes, all clean, no errors): desktop real 432,107 tri / 234 draws; desktop grid 423,743 / 237; phone real 249,177 / 75; phone grid 166,248 / 102.

## Third seat (16 Dec): re-check at the final size
Camfix green (153 inside entities). Folders: entities 1,219 pass, 4 red (other lanes: ped-hitby x3 = Pedestrian.ts, COMBAT3/NPCLIFE; vehicle dent test = carDamage.ts, DAMAGE); sim 270 pass, 2 red (combat-scenario, COMBAT3); physics 118, game 651, world 990, core 256, render 346, ui 474, textures 427, transit 30, mods 51, assets 117 all green.
tsc errors are only carDamage.ts(542) and tests/unit/audio/sounds-levels.test.ts (other lanes).
Soak 2,000 cars: grid pinned 1593 hard 0 overlap 0 tunnel 0 (600 walkers hard 0); real pinned 1190 hard 0 overlap 1 tunnel 0 (walkers hard 0). carentry tests pass (in entities).
Sheets: docs/swarm/teams/sheets/vaultcam-final-{street,family,people}.png.
