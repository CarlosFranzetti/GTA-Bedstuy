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

STATUS: done, seen in the running game (software drawing, real map, hosted build). Not on a phone, high tier or a real graphics card.
Sheets `docs/swarm/teams/sheets/coyotto2-{day,night}.jpg`, `plumbing-{day,night}.jpg`. Shots: `scripts/dev/coyotto2-shoot.mjs`.
Tests: `tsc` clean; `tests/unit/world` 1402 passed, 6 skipped (before the new file); new `tests/unit/world/coyotto2.test.ts` 3 passed; `tests/unit/game/npc` 88 passed (crowd included).
Other files touched: `crowd.ts` (2 lines), `facadeKit/front.ts` (fitting kind `c2`, 3 lines), `facadeKit/runs.ts` (3 lines);
new `facadeKit/coyotto2.ts`, `coyotto2Art.ts`. ARCADEIN's arcade is next door on lot 3017910048.

Draws / triangles, same fixed cameras, both switches on against both off (random strangers: a few dozen draws of noise at night):
| | Coyotto view | plumbing view |
|---|---|---|
| low day, off / on | 232, 505,596 / 245, 506,599 | 221, 493,872 / 234, 497,979 |
| low 10 p.m., off / on | 263, 537,001 / 294, 554,088 | 281, 567,288 / 261, 582,078 |
| medium day, off / on | 398, 893,104 / 409, 906,123 | 342, 847,456 / 331, 841,624 |
| medium 10 p.m., off / on | 419, 1,040,138 / 427, 1,050,551 | 333, 1,022,816 / 345, 1,031,435 |
The low tier is already over its budget (500k, 220 draws) at these places with the switches off.

Weak, seen: the raised bands read faintly by day; on low they are flat paint. The pre-existing street sign "COPIES 10 CENTS"
(`game/story/signage.ts` sg-copy) and a white paper hang on Coyotto's long wall. A traffic light pole crosses the banner's "R".
The hydrant and tree have colliders from the facade site; the awning and street things need `VITE_CROWD` (walls do not).
