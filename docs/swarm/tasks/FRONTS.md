# FRONTS (Imani Castellanos), 24 Dec 2026

Status: done 21:55 UTC. Home door, HOME signs, weapon pickups in the opening view, a front for Troop Deli on the real map.

## Found
- The orange wedge: `Interiors.buildDoor` puts the leaf's face and the dark frame's face on the same plane (both 0.07 m out from the door line), so they fight. The WAX DELI and club doors have the same fault.
- Seven weapon pickups lay near the start, the deli and the laundromat: a bottle and the home pistol in the first view (9 and 15 m ahead), a bat, ammo and two bottles at the deli spot, a bottle by the laundromat.
- Troop Deli's spot (8.4, -55.9) is 15.9 m down the Throop side wall of the DEKALB corner building ("Corner the Market"), which had only windows upstairs there.

## Built
- `src/world/interiors/homeDoor.ts`: stone surround, step, panelled door, transom, two lanterns, short green awning, ONE sign of 0.96 x 0.24 m. 2 draws (was 9), 2 materials (was 5), 502 triangles (was 68).
- `Interiors.ts`: uses it; WAX DELI and club frames moved 4 cm back so they no longer fight the leaf.
- `landmarks7.ts` (`Building.side`), `buildDekalb.ts` (`SideKit`, `troopOutside`): a whole shopfront in a side wall, on the same atlas; no new material or draw. Atlas board `open` was unused and made room.
- `pickups.ts`: `quietSpots`; pickups that would lie there move to the next house or shop, or are left out. No `src/main.ts` change: HOME already carries its heading.
- Shooter: `scripts/dev/fronts-shoot.mjs`.

## Measured (running game, headless, real map, 17:30 in the game)
- First view, low: 496,850 triangles and 248 draws before, 497,542 and 238 after (budget 220: still over, as before). Medium: 426 draws before, 379 after (other seats' work was in the second build too).
- Troop Deli from across the street, low: 285 draws before, 282 after.
- Pickups within 70 m of the start, the deli or the laundromat's Tay: 7 before, 1 after (the home pistol, now 27 m behind the start, round the corner on DeKalb).
- `bodega-run` scene: no lens in a wall in any shot, player and camera back exactly after watching and after skipping at each shot. Opening shots 5 and 6 and the laundromat scene re-shot: clean, no marks in them.
- Single-file build with the whole tree: 11,135,633 bytes.
- Tests: world 1,154 passed, 5 skipped; game 684 passed, 7 skipped.
- Sheet: `docs/swarm/teams/sheets/fronts-1.jpg`.

## Left
- The yellow beam in the first view is a mission marker, not a pickup: left alone.
- The street tree at the deli hides part of its board from straight across.
- Not verified: hands on keys, high tier, a phone, the mission played from start to end.
