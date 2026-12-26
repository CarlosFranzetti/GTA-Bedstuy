# BUGS26: four known faults (seat "Delroy Ames", 26 Dec)

Status: working. Order: 1 black oval on Throop at night, 2 el train through interior walls, 3 shop mirrors, 4 Kosciuszko east dishes and signs.
Scratch: <scratchpad>/bugs26/ (hosted builds, shots). One commit per fault, messages start "Lanes' work in progress: BUGS26".

## Log
- Start: merged origin/claude/laughing-volta-47hi3v (at 2d5a4961 line), node_modules linked.

## 1. The black oval: found and fixed
- It was the player's own head. `facade2-shoot.mjs` (and kosc, walls, wear) teleports him to the spot the free camera stands on; at
  night his hair seen from inside the lens is a flat black oval that moves with his breathing. Seen first on `throop1-1.jpg`, "9-night-corner before".
- Reproduced at (5, 1.7, -80) looking (-10, 5, -101), 22.5 h, low. Hiding scene objects one by one: only the player's group removed it.
- Nothing in the game draws it; the real camera follows from behind. Fixed in the four shot tools (he is hidden for the frame when within 2 m).
  Test: `tests/unit/world/shot-lens.test.ts`. Game triangles and draws unchanged (no game code).
