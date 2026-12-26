# MCBIBBIMS (seat Ines Okonkwo): McBibbims, a promoter, a cameo

26 Dec 2026. A cameo. He promotes an after-hours party, "Afterloft", 4 a.m. to 10 a.m.
NOT PLACED IN THE GAME: nothing spawns him yet. The owner looks first.

## Part 1, the look (done)
- Body `McBibbims_Male`: `Delivery_Male_01` dressed at the bake by `scripts/rocketbox-mcbibbims.mjs` (cast entry `"kit": "mcbibbims"`). Bake:
  `node scripts/rocketbox-bake.mjs <avatar folders> public/rocket McBibbims_Male`. Close 8,364, mid 2,498, far 644 triangles; low 4,200 / 1,500 / 497.
  311,112 + mask 3,497 bytes; low 137,164 + 1,539.
- His alone: tag `cameo` keeps it out of the crowd's draw and the stock's rotation; it is fetched only when asked for by name.
- Own body (phones, "Classic"): `src/textures/painters/pedCameo.ts`.
- Pictures: `docs/swarm/teams/sheets/mcbibbims-look.jpg`, `mcbibbims-street-whole.jpg`, `mcbibbims-street-close.jpg` (`scripts/dev/mcbibbims-sheet.html`,
  `scripts/dev/mcbibbims-ingame.mjs`; in the game he is put by the record shop door by the script, player hidden).
- Tests: rocket-* 225 of 225, `tsc` clean. Numbers changed: 39 -> 40 bodies; rocket-move's distinct-body count less one.
- Weak: the knitted cap's edge still shows under the brim as a dark band; coat shoulders are boxy and the cloth smooth and shiny;
  far level's coat is rough; own body wears a tall hat, round clear glasses and a beard, a poor likeness. Not seen on low, phone or a real card.

## Part 2, not built
`MCBIBBIMS_ON` and placement (`src/game/npc/`): about 9 p.m. to 4 a.m. flyers near the music places, 4 to 10 a.m. host at a door (an existing blank
door that is no shop's, else by the record shop); 12 to 18 lines; flyer "AFTERLOFT, 4 AM TO 10 AM" in our own paint; flyer errand if cheap.
Protection: a `cameo` flag on `Pedestrian` (`hitBy` returns 'ignored' and he steps aside; `onContact` with a car too; no lock-on in `brawl.ts`;
`flee` does nothing). Tests for hours and protection.
