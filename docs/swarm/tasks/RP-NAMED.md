# RP-NAMED (seat: Theo Baptiste): our own people on the realistic bodies

STATUS 26 Dec 2026: code written, not yet run (release lock). Behind `?rocket=1`.

- `src/entities/models/rocketNamed.ts`: `personFor(spec, seed, bodies)` (the one function), `NAMED` (fixed cast table), `OFFICER_BODIES`,
  `buildNamed`, `enableRocketNamed`.
- `pedMesh.ts`: `personSwap` (one hook in `buildPerson`; null by default). `Player.ts`: first person draws a rocket head in to a point.
