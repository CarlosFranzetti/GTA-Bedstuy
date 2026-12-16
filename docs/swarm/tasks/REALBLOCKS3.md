# REALBLOCKS3: second batch of real places (16 Dec 2026)
STATUS: IN PROGRESS (seat Iris, restart). Order: (1) fix what REALBLOCKS2 saw wrong, (2) photograph its 7 unseen places, (3) 10+ new places on Myrtle, DeKalb,
Nostrand, Bedford, Broadway el station, the block that did not fit, (4) street feel on two corridors.
Tools: `scripts/dev/realblocks-shoot.mjs` (frames from the running game; `--cost` hides one site's group and subtracts triangles/draws; hides every canvas at creation),
site tools in scratch `realblocks2/` (`site.mjs`, `sel.mjs`, `runs.py`, `gen.mjs` -> landmarks4.ts; lost if the container is replaced: sites can be rebuilt from
`public/data/real/lots-*.json` + `roadnet-r4.json`).
Done by the first seat before the restart (already in the tree): Kit `color` on a wall box -> `aTint` -> tone.ts per-building wall colour (Fernleigh variety);
buildAvenue: glazed doors with frames, fascia name boards, plain awnings.
## Log
- (nothing else yet)

## Progress (16 Dec, first hour)
- Fixes: avenue shopfront doors are glazed (glass in a thin frame) not dark slabs; shop names on a fascia board with big lettering (awning is plain fabric, 2 colours); per-building wall colour (`Kit` box `color` becomes the vertex `aTint`, `tone.ts` reads it; `look.tints` in avenue and housing rows); Hawkridge and Plumtree use the brownstone colour family (`family: brownstone`, paint 0.9); Fernleigh and Pennard slabs each get their own tint and a lighter trim.
- New code: `buildElStation.ts` (kind `elstation`), `scripts/dev/realblocks-shoot.mjs` (copy of landmarks-game.mjs that hides canvases from creation, takes `--cams` per id and `--cost` per-site hide/show).
- New rows (11, appended to `landmarks4.ts`): see section "New places" below.

## Iris (second seat, same lane) 16 Dec
- Seen in the running game (hosted build, real map, low): Tolliver (U plan, tower, columned entrance: reads as a 1920s brick school), Pennard (tan slabs on lawn), Saltmarsh (lawns, paths, courts, trees), Plumtree (aerial: brownstone row, flat dark roof). Sheet `docs/swarm/teams/sheets/realblocks3-sheet-1.jpg`. Fairhollow and Wickersham first frames were blocked by a neighbouring building in the foreground: retaken with `--cams`.
- Added per-house tint to brownstone rows (`buildStreet2.ts`) and a warmer, less red brownstone colour for Hawkridge (#86624c) and Plumtree (#8f6c52).
- Per-site cost: `scripts/dev/realblocks-shoot.mjs --cost` now reports `siteTris` (the site's own geometry) and the draw-call delta (group moved away). The whole-frame triangle subtraction is unreliable (culling changes), use `siteTris` and `calls`.
