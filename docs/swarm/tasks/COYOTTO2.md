# COYOTTO2 (seat Marisol Vega): Coyotto's outside and the plumbing corner, from the owner's photos in words (31 Dec 2026)

STATUS: building.

Plan:
- Coyotto walls: facade-kit site on lot 3017920001 (Throop east at Van Buren, 22.9 m on Throop). Switch `VITE_COYOTTO2=0` (the generated
  warehouse and the old saloon front come back).
- Coyotto street front (awning, script, bulbs, door, railing, chalkboard, bike, tree, hydrant, forecourt): `src/game/npc/crowd/coyottoFront.ts`,
  same interface as `crowdFront.ts` (2 draws), used by `crowd.ts` (needs `VITE_CROWD` on, as before).
- Plumbing building: facade-kit site on lot 3017910049 (Throop WEST side, Van Buren corner, class S2, 3 floors, across the street from Coyotto).
  Switch `VITE_PLUMBING=0`. Name DRIPP & SONS PLUMBING SUPPLY (invented).
- Lot finder: `scripts/dev/coyotto2-lots.ts`.
