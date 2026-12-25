# INSIDE1: two DeKalb shops you can walk into (Nadia Ferro, 24/25 Dec)

Status: built, waiting on the lead. Bravado Market and Handy Kush Tush interiors, real map only (hosted/native).

Files (mine): `src/world/interiors/shops/**`, `src/core/RoomCamera.ts`, `tests/unit/world/shops-interiors.test.ts`,
`scripts/dev/inside-shoot.mjs`. Small shared edits: `interiors/{defs,rooms,Interiors}.ts`, `core/Camera.ts`,
`render/NightBounce.ts`, `world/roadnet/{realWorld,placesReal}.ts`, `world/landmarks/{landmarks7,buildDekalb}.ts`
(door rule moved into `doorSpan`), `game/combat/vitals.ts` (heal).

- Rooms are added to INTERIORS only when the real map loads (from realWorld.ts). Grid map and single file never see them.
- Room camera: `RoomCamera.ts`; a room gives a `camera` spec, ThirdPersonCamera uses it while on foot inside. No main.ts line.
- While inside a shop, realWorld stops streaming (else the street's walls and colliders unload, 3 km away, and are
  missing on the way out: seen, the camera sat inside the building). Deli, home and club still have this (main.ts line).
- People are built one a frame after entry. First room of a session still has one step of about 1.1 s behind the black
  screen here (software box); cause not profiled.

main.ts (lead): see the report: `onEat`, `interiors.abandon()` at the five teleports, `realWorld?.update` position.
Sheet: `docs/swarm/teams/sheets/inside1-1.jpg`.

## Lead's check, 25 Dec
- main.ts lines are in: `onEat`; `interiors.abandon()` at the five teleports (a bust, knock-out, loaded save, reset or new game indoors no longer pulls the player back to the door).
- `realWorld.update` takes `inRoom`: streets, landmarks, lot tiles and furniture stay as they were in EVERY room, the deli, home and club too.
- Played in the built game on medium (`scripts/dev/inside-play.mjs`): F at both doors, snack (+15) and drink (+10), produce line, no sale before the ID desk, a sale after it, knocked out indoors wakes at the hospital and stays there, no save indoors. Looked at the first frame outside at the deli, home and both shops: walls and fronts are there.
- Not tried: an arrest or a loaded save indoors in the running game (same `abandon()` call), a phone in the hand, a real graphics card. The deli and the home room now look bare beside these two.
