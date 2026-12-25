# INSIDE1: two DeKalb shops you can walk into (Nadia Ferro, 24/25 Dec)

Status: IN PROGRESS. Bravado Market and Handy Kush Tush interiors, real map only (hosted/native).

Files (mine): `src/world/interiors/shops/**`, `src/core/RoomCamera.ts`, `tests/unit/world/shops-interiors.test.ts`,
`scripts/dev/inside-shoot.mjs`. Small shared edits: `interiors/{defs,rooms,Interiors}.ts`, `core/Camera.ts`,
`render/NightBounce.ts`, `world/roadnet/realWorld.ts`, `game/combat/vitals.ts` (heal).

Plan: rooms installed into INTERIORS only when the real map loads (from realWorld.ts), so the grid and single file never
see them. Room camera: `RoomCamera.ts` spec set by Interiors on enter, read by ThirdPersonCamera (no main.ts line).
Doors computed from the DeKalb lot data (buildDekalb's door rule), no new door mesh.
