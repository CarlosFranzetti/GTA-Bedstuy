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

## RESULT (16 Dec, Iris + Rowan)
STATUS: built, `npx tsc --noEmit` clean, `tests/unit/world` 1,045 passed / 5 skipped (landmarks 199). Seen in the running game (hosted build, real map, low tier) at ~1 to 3 minutes a frame; nobody heard or played anything.
### Fixes of REALBLOCKS2's sheet
- Hawkridge: wall colour now brownstone brown (#86624c, per-house tint), not brick red. Seen: reads dark brown with flat tan stoop wedges; still darker and redder than a photo of a real brownstone would be: honest "approximate".
- Fernleigh: per-slab tint (seen in frame as red slabs of different value; lighter trim): modest variety.
- Underhill: glazed framed doors, fascia name boards ("LUCKY PENNY BARGAINS" etc.) legible at street distance.
- NEW this seat: the sidewalk-shed deck showed as a BLACK BLOB from the street (one-sided scaffold quad); now a thin closed dark slab. Seen fixed (sheet 4).
### The 7 unseen places (sheets `docs/swarm/teams/sheets/realblocks3-sheet-1.jpg`, `-sheet-2.jpg`)
Tolliver (U-plan, tower, columned entrance: reads as a 1920s brick school), Pennard (tan slabs on lawn), Saltmarsh (lawns, paths, red court, trees), Plumtree (aerial: row on a raised basement with flat dark roof), Fairhollow (aerial: tan brick church, gabled nave, pyramid-roofed tower), Wickersham (aerial: ribbon-window slab, name board, yard behind), Tinsmith (aerial; small). Street frames of Fairhollow and Wickersham were blocked by neighbouring buildings; the aerial ones are used.
### New places (11, `landmarks4.ts`, real lots from the tax-lot tiles): Quillfeather Parade, Cobbleford Row, Hollowell Arcade, Pennywhistle Row, Tamsin Corner, Wrenfield Parade, Thornbury Row, Gaslight Arcade, Millstone Arcade (avenue runs on Myrtle, DeKalb, Nostrand, Bedford and Flushing Aves and Broadway), Cinderwick Court (the block that did not fit: a 18 m corner lot, avenue builder) and Gantry Junction Station (kind `elstation`, `buildElStation.ts`: brick fare booth, covered green stair in two flights up to the el platform, station board, green lamps). Seen: sheets 2 to 4. Per-site streets are in scratch `cands3.json` (not kept).
### Street feel (all on the avenue runs, i.e. every one of the 12 runs, not whole corridors)
Hydrants every ~35 m, a "NO PARKING" pole, a "BUS STOP" pole at the shelter (seen), tree pits, lamp, shelter, sidewalk shed. Bike lanes: not built (none read from the data).
### Per-site cost (own geometry from the group; low, real map)
siteTris / draw delta from the group moved away: Cinderwick 355 / 17, Gantry 698 / 13, Hawkridge 3,183 / 21, Wickersham 1,994 / 27, Quillfeather 1,065 / 33, Cobbleford 781 / 33, Pennywhistle 1,519 / 21, Underhill 827 / 33. Draw deltas include shadow and neighbouring generic buildings that appear when a site moves, so they are an upper bound; the delta method gave NEGATIVE values for Tamsin, Hollowell, Thornbury and Wrenfield (streaming differences) so no figure is claimed for those (siteTris 745 to 977). Whole frames at the views: 132 to 368 draws, 239k to 659k triangles (low budget 500k / 220: several frames at the view exceed it, driven by the elevated line, cars and neighbours, not by the sites). Not measured on the phone tier.
### Not done / not verified
No photo of any real place was looked at (this lane did not fetch any); names of the new shops on awnings are generic and not searched; no Hawkridge side-by-side with a photo; phone tier not run; bike lanes not built; Nostrand and Bedford each got one run only. Renaissance (Nostrand, 18 m lot) was built as Cinderwick Court on a smaller footprint.
