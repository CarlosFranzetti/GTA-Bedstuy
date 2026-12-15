# DOORS: front doors that open (Iris, 1 Dec 2026)

STATUS (first fifteen minutes): code in `src/entities/models/carDoors.ts` (new), small hooks in `carModel.ts`, `carBodies.ts` (`CarParts.doors`),
`Vehicle.ts` (`setDoor`, `doorSwing`, `setDoorLimit`, auto-shut), `Player.ts` (door timeline on entry and exit, `doorLimit`), `core/Events.ts`
(`carDoor`), `audio/AudioSystem.ts` (door sounds timed to the swing), `world/types.ts` (optional IVehicle door methods).
Tests and sheets still to do at this point; see the bottom of this file for the final state.

Design: a shut car is the body exactly as before (door meshes hidden, nothing cut). On the first opening the door is cut from the shared body as an
index subset (paint and glass triangles on that side between the door's front and rear edge), hinged at the front edge; the body draws the same
vertices without them. Cached per body, no vertex copies.

## FINAL STATE (2 Dec session, seat continuing Iris)
- Done and checked: `carDoors.ts` (hinged front doors cut on demand, shut = the body's own triangles), hooks in carModel / Vehicle / Player / Events / AudioSystem all kept as found. Doors on every body that has `CarParts.doors`: passenger cars, cab, cop, SUV, pickup, vans, trucks (cab door), bus (front door).
- Cost (measured, `tests/unit/entities/car-doors.test.ts`, 16 types): shut +0 triangles, +0 draws. One door open: +24 triangles, +4 draws (door paint, door glass, door card, far-wall liner); both: +48, +8. Same on every tier (near models only).
- Entry/exit (CamRig, real Player and Vehicle): driver side opens the driver door only, passenger side that door only, both shut by the end of the 0.5 s move; the driver's door opens on exit and shuts. Open 0.18 s to 65 deg, shut over the last 0.15 s. A blocked swing opens as far as it can (`Player.doorLimit`). A car above 2.5 m/s shuts its doors; AI cars never open one.
- Sounds: main.ts already plays the shut on getting in and the open on getting out; `carDoor` events add the other two (open on entry, shut on exit) in AudioSystem. `fx.ts` untouched (`doorLayers` already per class).
- Pictures: `docs/swarm/teams/sheets/doors-open.png` (8 classes) and `doors-entry.jpg` (door-only timeline, no character, sedan, SUV, van; `scripts/dev/doors-sheet.mjs --strip`). The in-game strip (carentry-shoot) crashed the page for memory on this box on both maps: not made.
- Known: the cut is by triangle centre, so an open door's lower and rear edges are slightly ragged; boxtruck cab door interior reads dark.
