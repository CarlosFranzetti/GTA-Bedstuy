# GRIP (24 Dec): hands that close. Seat: Oskar Lind. Status: built, seen in pictures; not played by hand.

## What the rig allows
- No finger bones: the whole hand is rigid on the forearm bone (`elbow`, skin index 5 left, 7 right). The close level has about 165 hand vertices with separate
  digits; the mid level 35, the far level fewer: those two keep open hands (the weapon still sits at the hold point).
- Found on the way: `relaxHand` in `scripts/people-pipeline.mjs` swings the thumb about the vertical while the arm slopes down, so every shipped thumb lay over the
  BACK of the hand and was as long as the index finger. Corrected at load (`settleThumb`), no file rebuilt. If the people files are ever rebaked, fix it there and drop the call.

## How it works
- `src/entities/models/pedHands.ts`: `mapHand` finds a hand and its thumb from the mesh itself (25 shapes, both hands); `poseHand` bends knuckles into fist, grip, gun, cup, block;
  `HandShapes.get(left, right)` makes a second geometry sharing uv, colour, weights and index with the open one (only position and normal are new, about 120 kB per look and pair of poses,
  built when first needed); `Hands` (on `group.userData.hands`) swaps the close mesh's geometry. No bone, texture, draw, shader variant, triangle or file byte added.
- `src/entities/anim/offHand.ts`: called at the end of `AnimController.update` for everyone: punches close both fists; `reachOff` bends the left arm so its hand is on the weapon.
- `src/game/combat/weaponModels.ts`: each held thing is one mesh with vertex colours (was 2 to 4 meshes), origin at the handle. `HELD` has hand shape, second-hand point, tilt, muzzle.
  `HeldItem.settle` tilts it from carry to use as the arm rises and swings a gun's barrel sideways onto the body's facing line; up and down is left to the arm, so recoil shows.
- `combatPoses.ts`: long gun with the butt at the shoulder; bat hands in front of the chest. The lead's `aim` pose is untouched.
- `src/render/AoProxy.ts`: one line, the AO copy follows the swapped geometry.
- Sheets: `SHEET=grip-sheet SWARM_SMALL=1 scripts/swarm-render.sh node scripts/dev/grip-sheet.mjs <out> --tag t --query "pose=aim" --views "side;front;player;q3~zoom=1"` (pose idle, aim, swing). In game: `scripts/dev/grip-shoot.mjs`.

## Results (24 Dec, 19:35 UTC)
- Tests on commit 1fabe88a plus this seat's changes only: entities 1,270 passed, 3 skipped; game 682 passed, 7 skipped. New: `tests/unit/entities/grip-hands.test.ts` (7).
  In the shared tree at the same time, six entities tests and `cast-models` (far level 402 to 418 against 400) were red while the trouser and skirt files were being edited. Re-run when that seat is done.
- Measured on the sheet: barrels within 3 degrees of level and 1 degree of the facing line when aiming; second hand 0 to 3.6 cm from its place; close people 6,670 to 7,089 triangles. The test allows 2 degrees sideways, 9 up or down, 6 cm.
- Pictures: `docs/swarm/teams/sheets/grip-1.jpg` (before and after; "before" is 1fabe88a, WITHOUT the lead's arm fix), `grip-ingame.jpg` (real map, medium: pistol, shotgun, bat; the page crashed before fists and the idle pistol).
## Not done
- Mid and far levels keep open hands: phones' closest people are at the mid level, so on a phone the gun sits on an open hand. Next step: collapse the 35 mid vertices to a mitten fist.
- No police officer or pedestrian holds a weapon in the code today; they get fists. `HeldItem` works on any figure when one does.
- The fish swing leaves the left arm out (one-handed by choice). From straight behind, the body hides the pistol.
