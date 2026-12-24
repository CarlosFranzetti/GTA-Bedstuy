# SCHOOLSIDE: the south side of Kosciuszko St, Throop to the school, and the Throop corners (24 Dec 2026)

Seat: Odette. Real map only. Files: `src/world/landmarks/landmarks6.ts`, `buildKoscSouth.ts`, the school row in `landmarks.ts`, a dispatch line in `layer.ts`.
STATUS: built, on by default, handed back 24 Dec 12:50 UTC at the cut-off, part-verified (last section). The owner's pictures were looked at only: nothing sampled, traced or copied.

## Ground plan (world metres, x east, z south; block 420 building ring x 10.7 to 231.3, z 8.9 to 72.5; from the lot tiles)
| Place | Lots | x | z | Facts from the lot data |
|---|---|---|---|---|
| Throop corner row + the flats | 3017870002 to 06 | 10.9 to 43.4 | 9.2 to 33.8 | corner 15.2 m deep, 3 fl, 11.2 m; two storeys at 8.9 to 9.5 m; flats 9.1 x 19.8 m, 4 fl, 14.6 m |
| Church | 3017870001 | 10.9 to 43.9 | 34.6 to 72 | lot 36.6 x 38.1 m, building 22.9 x 30.5, roof 13.0 m |
| Podium and tower | 3017877501 | 43.7 to 81 | 9.2 to 72 | 37.5 m wide, 14 floors, 2008 |
| School and yard | 3017870014 | 81 to 204 | 9.2 to 72 | lot 123 x 61 m, building 89.6 m wide (so about 33 m of open yard at Lafayette, about 45 m at Kosciuszko in the pictures), 4 fl, 21.2 m |
| Modern corner across Throop | 3017810048 (lot 40 behind it is DEKALB seat s) | -35.6 to -11 | -41.4 to -9.2 | 5 fl, 2013, 16.2 m; the south half of the Throop blockfront |

The old school row stood on Lafayette from x 54.8 to 203.2: it ran THROUGH the tower's lot and hid the yard. Replaced.

## What was built (first pass 24 Dec)
- Builders: `buildYardSchool` (school row, `look.plan: 'yard'`), `buildPodiumTower` ('podium'), `buildThroopCorner` ('corner'), `buildFoldedChurch` ('folded'), `buildModernCorner` ('modern'), dispatched in `layer.ts` by plan. No new kind, no new image file.
- Three small data textures made in code (64, 128, 128 px): `lm:grain` (stucco, paint, bands, frames in one draw), `lm:shingle`, `lm:ribbed`.
- Names: Sparrowhawk Elementary School (kept), Tallowmere Tower (hall sign BOUNCE HOUSE HOOPS), Garnetwick Corner, Mossbell Christian Fellowship, Ferrous Court. Web search 24 Dec: nothing for the first four; "Ferrous Court" is a street in New Jersey, no building found.
- Test: `tests/unit/world/kosc-south.test.ts` floods the yard with a 0.45 m body against the real colliders: street gate to avenue gate, no closed pocket, nothing solid over the building line, sites on their lots.
- Tool: `scripts/dev/kosc-south-shoot.mjs` (14 fixed cameras, `--walk` steers the player through both gates by key input).

## The cheapest way to add a school interior later (NOT built)
An interior here is a separate room far off the map with a fade, one `InteriorDef` per door:
1. `src/world/interiors/defs.ts`: add `'school'` to `InteriorId`, one entry in `INTERIORS` (origin `{x: 3000, z: 3360}`, about 14 x 9 m, 3.4 m high) and to `INTERIOR_IDS`. Door on the real map: the main street door is at world x 164.4, z 11.8, facing north (`outX 0, outZ -1`);
   the yard doors in the blank gable are at x 126.1, z 18.0 and 22.2, facing west (`outX -1, outZ 0`). The door band reaches 2.6 m out, all inside the site.
2. `src/world/interiors/rooms.ts`: a `buildSchool(deps)` beside `buildHome` (57 lines is the smallest one there), one case in `buildRoom`. A corridor with lockers, a trophy case and a gym door is enough. No combat inside, adults or empty only.
3. The grid map has no school: give the def a real-map-only door in `applyRealDoors` (`src/world/roadnet/placesReal.ts`), and leave it out of `INTERIOR_IDS` on the grid.
No `src/main.ts` change is needed as long as the prompt text comes from the def's name. Roughly one seat, half a budget.

## State at the hand-back (24 Dec, 12:50 UTC)
- Sheet: `docs/swarm/teams/sheets/kosc-south-1.jpg`, low tier, 16:00, each tile labelled with its pass. Pass 3 is the tree as handed back; pass 1 and 2 tiles are older builds.
- Correction 2: dark glass and black frames (the shared window's white frame cropped away), paler stucco, lighter church shingles, grey set-back moved to the street edge, darker shopfronts.
- Correction 3 (owner: too much brick, more wear, things slightly off): the three low Throop houses are cream render, grey-green clapboard and brick; rendered gables; patches, rain streaks, yard cracks, worn paint; windows on the corner row a few cm off line and the odd one boarded.
- Measured (low): own triangles / meshes: school 12,852 / 10, tower 6,340 / 11 (before the streaks), corner row 3,622 / 8, church 1,209 / 9 and Ferrous Court 1,620 / 8 (first pass). Added to a frame, shadows included: about 20,000 triangles and 17 to 20 draws for the school, 12,400 and 20 for the tower.
- Tests: `kosc-south`, `landmarks`, `landmarks-names` 435 passed at 12:49. The whole world folder ran before correction 3: 1,143 passed, 1 failed (`dekalb.test.ts`, DEKALB's lots, none of these).
- NOT DONE: the walk through the gate in the running game (page killed twice by the shared memory limit; only the collider flood test covers it), night frames, medium and phone frames, single-file byte count, traffic and pedestrians near the gate, new views of the low Throop houses, the walk-up and the church corner after correction 3.
- Resume: `scripts/swarm-render.sh node scripts/dev/kosc-south-shoot.mjs <out> --dist <dist> --ids yard --walk --hours 16,21.5 [--q medium]`, few ids at a time.
- Still differs: the ramp is flat (the ground cannot be cut); the hall roof has fewer units; brick reads redder than the real brown; many shared-shader windows show mauve curtains; the big yard trees hang over the court view; the spire is slim behind the kerb conifers; the slabs of the school behind the yard are a guess from the air views.
