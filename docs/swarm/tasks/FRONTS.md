# FRONTS (Imani Castellanos), 24 Dec 2026

Status: started 21:10 UTC. Home door, HOME signs, weapon pickups in the opening view, a front for Troop Deli on the real map.

## Found
- The orange wedge: `Interiors.buildDoor` puts the leaf's face and the dark frame's face on the same plane (both 0.07 m out from the door line), so they fight. The WAX DELI and club doors have the same fault.
- Seven weapon pickups lay near the start, the deli and the laundromat: a bottle and the home pistol in the first view (9 and 15 m ahead), a bat, ammo and two bottles at the deli spot, a bottle by the laundromat.
- Troop Deli's spot (8.4, -55.9) is 15.9 m down the Throop side wall of the DEKALB corner building ("Corner the Market"), which had only windows upstairs there.

## Built
- `src/world/interiors/homeDoor.ts`: stone surround, step, panelled door, transom, two lanterns, short green awning, ONE sign of 0.96 x 0.24 m. 2 draws (was 9), 2 materials (was 5), 466 triangles (was 68).
- `Interiors.ts`: uses it; WAX DELI and club frames moved 4 cm back so they no longer fight the leaf.
- `landmarks7.ts` (`Building.side`), `buildDekalb.ts` (`SideKit`, `troopOutside`): a whole shopfront in a side wall, on the same atlas; no new material or draw. Atlas board `open` was unused and made room.
- `pickups.ts`: `quietSpots`; pickups that would lie there move to the next house or shop, or are left out. No `src/main.ts` change: HOME already carries its heading.
- Shooter: `scripts/dev/fronts-shoot.mjs`.
