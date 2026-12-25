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
