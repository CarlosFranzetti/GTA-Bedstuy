# BUGS26: four known faults (seat "Delroy Ames", 26 Dec)

Status: done (all four). Order: 1 black oval on Throop at night, 2 el train through interior walls, 3 shop mirrors, 4 Kosciuszko east dishes and signs.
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

## 4. Kosciuszko east
- Dishes: were cones. `satelliteDish` (yard.ts): a flat plate tipped up, dull face, dark back, a feed stalk. 9 triangles on a wall (as before), 6 on a roof (was 8).
- Trees: two boxes added to `TREE_KEEP_OFF` (propsReal.ts), the game's own "trunks stay out" rule. The trunk at (272.5, 6.8) moved to (269.3, 6.8); the one at
  (248.7, -20.6) is dropped. No sign moved. Test: `kosc-signs.test.ts` (fails without the boxes).
- Not changed: a big street tree on the far kerb still hangs into the frame from the west side of Marcus Garvey, near the camera there.

## Counts, base (before this seat) against final, hosted build, real map, software rendering
| view (world and room only: people, cars, loose things hidden) | low before -> after | medium before -> after |
|---|---|---|
| salon | 492,674/168 -> 492,494/168 | 991,522/342 -> 991,228/342 |
| assembly | 465,185/178 -> 464,825/178 | 905,106/396 -> 904,384/396 |
| gothic | 457,374/159 -> 457,014/159 | 961,342/354 -> 960,620/354 |
| dish row | 431,790/230 -> 431,426/230 | 823,273/399 -> 822,551/399 |
- Rooms, medium, whole frame, max of 4 headings (triangles/draws): deli 140,203/92 -> 99,471/91; Kush 66,803/40 -> 19,399/36; laundromat 74,845/39 -> 27,467/37;
  school lobby 62,711/37 -> 15,307/33; gym 66,645/36 -> 21,679/35. Home and club differ by about 4,600 triangles (people in view). Others within 2.
- Rooms at low: see section 2 (measured with the train fix, before the mirrors). Mirrors: section 3 (+4 triangles in two shops).
- Sheet: `docs/swarm/teams/sheets/bugs26-1.jpg`. Tests: `tsc` clean; `tests/unit/world` 1,313 passed, 6 skipped (interiors tests live there). Phone and high: not looked at.

