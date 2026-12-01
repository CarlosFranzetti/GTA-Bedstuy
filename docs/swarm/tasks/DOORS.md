# DOORS: front doors that open (Iris, 1 Dec 2026)

STATUS (first fifteen minutes): code in `src/entities/models/carDoors.ts` (new), small hooks in `carModel.ts`, `carBodies.ts` (`CarParts.doors`),
`Vehicle.ts` (`setDoor`, `doorSwing`, `setDoorLimit`, auto-shut), `Player.ts` (door timeline on entry and exit, `doorLimit`), `core/Events.ts`
(`carDoor`), `audio/AudioSystem.ts` (door sounds timed to the swing), `world/types.ts` (optional IVehicle door methods).
Tests and sheets still to do at this point; see the bottom of this file for the final state.

Design: a shut car is the body exactly as before (door meshes hidden, nothing cut). On the first opening the door is cut from the shared body as an
index subset (paint and glass triangles on that side between the door's front and rear edge), hinged at the front edge; the body draws the same
vertices without them. Cached per body, no vertex copies.
