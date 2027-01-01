# PHOTOTEX2 (seat: Mara Oyelaran, 1 Jan): tiles from the new photos, and the peeling church redone

Status: DONE as a delivery, not released.

- Only FOUR of the five files are textures (1 pavement, 2-4 white brick). `owner-tex-5.jpg` is a picture of the owner: not used, not copied. A second pavement photo is missing.
- New tiles (`scripts/dev/phototex/`, new kinds `cells` and `peel`): `paintCreamBrick` (whole bricks of photo 2 with their mortar, tinted cream; photos 3 and 4 not sampled),
  `paintPeelBrick` (the same paint with ragged soft patches showing `brickOldRed`; patches stay inside `boxes`), `walkAggregate` (ground, photo 1; NOT PLACED anywhere yet).
- Church: walls are `paintCreamBrick`; patches are boxes of `paintPeelBrick` at the wall's own UV (`peelRects`), so no edge shows. No new material; both are layers of the facade sheet.
  Baked tint, because the landmark batch drops vertex colour on photo walls. Without the pictures (single file, tests) it is plain painted brick, no patches. Flanks and back still plain.
- J: new binding `sideJob` (help, rebinding screen, title lines; `sidejobs/system.ts` reads it). Shown in the single file too, which has no side jobs. A mouse button bound there would not work.
- Name board left as it is ("St. Osric's Church"): owner's question whether he wants another invented name.

## Measured (low, real map, software box, people hidden; before -> after)
front 305k/118 -> 351k/127 (that view varies run to run with streaming: 301k/117 to 351k/127 with the same church geometry) | angle 356k/122 -> 352k/121 | close 354k/124 -> 350k/123.
Sheet: `docs/swarm/teams/sheets/phototex2-church.jpg`. Tests: textures, core, ui, game/sidejobs 1273 passed; world 1478 passed, 6 skipped. tsc clean.
Not verified: medium/high, phone, night, a real graphics card, pressing J in the running game.
