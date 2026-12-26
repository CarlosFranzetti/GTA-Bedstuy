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

## 2. The elevated line indoors: fixed for every room
- `world/interiors/outdoorTrains.ts`: in any room standing off the map, `el:real`, `trains-real` and the grid map's `transit` are hidden
  (set in `Interiors.use`, so fading out, room to room and a loaded save all put them back). `retail.ts`'s own version removed.
- The Arms roof and yard are built on the real street and keep the line.
- Script (hook on every train mesh, 4 headings a room, low, hosted, real map): before, the line was drawn in the deli (37.7k triangles),
  Kush, the laundromat, the school lobby and gym (47.4k). After, 0 in all 20 off-map rooms; roof 47.4k as before (it is outdoors).
  Room views after: 2k to 68k triangles, 23 to 100 draws (the club's 100 is unchanged from before).
- Not measured at medium: the switch is the same code on every tier. Test: `tests/unit/world/indoor-trains.test.ts`.

## 3. Shop mirrors
- Why they read as doors: floor to head height, a proud frame like a door case, dim or blank glass.
- Now: `mirrorOn` (retailParts) hangs the glass from 0.45 m up with wall under it, a frame, a pale lip and a shelf; `reflection` (retailPaint) paints a
  room in perspective (ceiling tubes, side walls, floor lines, a rail of clothes, the far wall's things) with a silver tint and sheen. No second render.
- Cardigan, fade, Hype, Crease, Screws. Battery has no mirror. Flat faces only: cardigan and fade +4 triangles, the other three about -66; draws unchanged.
- Test: in `stores3.test.ts`. Seen in pictures only; whether they read as mirrors to him is his call.
