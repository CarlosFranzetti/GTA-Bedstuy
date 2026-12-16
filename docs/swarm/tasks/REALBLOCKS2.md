# REALBLOCKS2: more real places and street feel on the real map (15 Dec 2026)

Lane REALBLOCKS2. Owner's ask (15 Dec): "do more work recreating the actual streets and locations as parodies".
Real map only (`?map=real`); the grid and the single-file build are untouched. This note names real places on purpose (studio only);
the game shows invented names only.

STATUS (update as work lands): IN PROGRESS. Audit written; sites fitted to the block rings with a throw-away tool; building rows,
a new `avenue` builder (rows of shopfronts from the real lot widths and floors), tests and frames follow.

## Method
- Lot facts come from the repository's own NYC Open Data tiles (`public/data/real/lots-*.json`: class, floors, year, frontage, depth,
  roof height) and the street network (`roadnet-r4.json`). Nothing was fetched for the data. A script decoded all 32,601 lots and
  joined each to its street edge (scratch only).
- A site frame (anchor, frontage direction, depth direction) is computed from the lot and its street edge, then pulled in until four
  corners lie inside the block's building ring (`tests/unit/world/landmarks.test.ts` checks it).
- Photos: the Wikimedia Commons API refused this box (rate limit) all session, so NO photo was looked at for these places. They are built
  from lot data and written facts only and every one is marked "approximate". No Street View, no Maps.

## RESULT (16 Dec): 13 new places on the real map, all approximate (no photo)
STATUS: built, tests green (world 49 files / 989 tests; landmarks and names 290). Seen in the running game (hosted build, real map, low tier): 6 of 13 (sheet `docs/swarm/teams/sheets/realblocks2-sheet-1.jpg`). The other 7 are built and pass the site, name and budget tests but were NOT photographed: the headless page was killed for memory twice (other lanes held 13.8 of 16 GB).
Code: `src/world/landmarks/landmarks4.ts` (rows, generated from lot data), `buildAvenue.ts` (new `avenue` kind: a run of shopfronts laid out from the real lot widths and floors, awnings with invented shop names, rolled-down gates, a sidewalk shed, a bus shelter, tree pits), `types.ts`, `layer.ts`, `tone.ts`, `landmarks.ts` (one line each). Tests: `tests/unit/world/landmarks.test.ts` (kind `avenue`, budget 16000, row order). CREDITS updated.

## 1. AUDIT (what the game shows now; lots from the tile data, 32,601 lots)
| Corridor / place (real) | Lots, shops, avg floors | Game before | After this lane |
|---|---|---|---|
| Fulton St (west part inside the map, z about 1050 to 1200) | 180 lots, 151 shops, 3.4 fl | generic lot buildings only | two runs built (Copperline Parade, Tinsmith Row) |
| Broadway under the el | 247 lots, 187 shops | generic | one run (Underhill Arcade) |
| Myrtle Ave | 353 lots, 228 shops | generic (Larkspur Houses on it) | NOT built (next) |
| DeKalb Ave | 633 lots, 126 shops | generic, library on it | NOT built |
| Nostrand Ave | 171 lots, 79 shops | Tamarind Flats, Penhallow HS | NOT built |
| Bedford, Franklin, Flushing, Tompkins, Throop | 150 to 290 lots each | generic | NOT built |
| Macon Library (Lewis Ave, 1907 Carnegie) | 1 lot | generic | Lowmoor Branch Library |
| Concord Baptist (Marcy Ave, 1953; identity believed from lot class and street, not verified) | 1 lot | generic | Fairhollow Baptist Church |
| Tompkins Ave Congregational (1889; believed) | 1 lot | generic | Wintermere Stone Church |
| Public housing superblocks (blocks 181 and 238; class D6 1958 and D1 1951; not identified) | 1 to 2 lots | generic slabs | Fernleigh Houses, Pennard Houses |
| Schools W1 on Lafayette Ave (1955) and Decatur St (1926) | 1 lot each | generic | Wickersham Intermediate School, Tolliver Public School |
| Park Q1 on Lorimer St (1920) | 1 lot | generic | Saltmarsh Park |
| 1899 brownstone rows: Hancock St (block 893), Monroe St (block 531) | 12 lots each, B3/C0 | generic | Hawkridge Row, Plumtree Row |
Already built before (37 rows): see LANDMARKS.md to LANDMARKS3.md. Not found inside the map: Fulton Park, Restoration Plaza, Boys and Girls HS (outside lot coverage). Not built: an elevated station building (the el structure exists; no entrance data); Renaissance Apartments (lot only 18 m wide, did not fit the block ring).

## 2. Places (invented name, builder, site fit)
Lowmoor Branch Library (library carnegie, 30x27 m); Fairhollow Baptist Church (church tan brick, square tower); Wintermere Stone Church (Romanesque plan); Wickersham Intermediate School (slab, 111x60); Tolliver Public School (U plan, 163x60); Fernleigh Houses (courts, block ring); Pennard Houses (rows, ring, 2 lots); Saltmarsh Park (park, ring); Hawkridge Row (brownstone x12 lots, floors 2); Plumtree Row (brownstone x12, floors 3); Copperline Parade (avenue, 9 lots, 85 m); Tinsmith Row (avenue, 8 lots, 55 m); Underhill Arcade (avenue, 8 lots, 39 m). Every site is checked by the test to lie inside its block's building ring.
Triangles and draws (near build, low frame including the rest of the world, from the game frames): library 244k / 120 draws, church 252k / 113, Fernleigh 336k / 134, Hawkridge 289k / 156, Copperline 249k / 124, Underhill 487k / 359 (an el, trains and cars in the frame). Per-site builder budgets are enforced by the test (phone and low, at most 18 draws, avenue 16k triangles). Not measured per site against the 220-draw low budget in a full real-map frame beyond the above; Underhill's frame is over it (the el is in it).
Names checked on the web (built-in search, exact phrases with Brooklyn): no real place of any of the 13 names found; weak evidence (the engine is poor with exact phrases). Also vetted by `landmarks-names.test.ts` against the 124-name real list. Awning names (Dime & Dandy Variety, Fresh Fade Barbers, Quarter Moon Bodega, Whistling Kettle Cafe, Tuck & Roll Tailors, Bluebird Pharmacy, Lucky Penny Bargains, Sunrise Hair & Nails, Moonrise Laundromat) were NOT searched: generic small-shop names that may exist somewhere in the city.

## 3. Street feel
Only on the three avenue runs (not on whole corridors): awning per shop, rolled-down gates on every fourth shop and on closed units, low one-storey taxpayer stores between four-storey walk-ups (from the real widths and floors), a sidewalk shed, a bus shelter with a bench, tree pits and a lamp. Hydrants, bike lanes and parking signs: not touched. The real map's generic furniture on other blocks is unchanged.

## 4. Look (honest)
- Lowmoor Library: reads as a small Classical Revival branch: brick, stone steps, four columns, pediment with the name board. Close.
- Wintermere Church: Romanesque brown brick, round window, three arched doors, tower at the left; seen half hidden by a tree and a van. Plausible massing; no photo to compare.
- Hawkridge Row: reads as a brownstone row (stoops, cornice, basement windows); colour is brick red not brownstone-brown.
- Fernleigh Houses: six-storey red slabs on lawns with trees and benches: reads as a housing campus; walls are one flat brick colour.
- Copperline Parade: reads as an avenue run, tall red walk-ups and low gated stores; awnings are thin and their text is not legible from the street.
- Underhill Arcade: reads as shops under the el; the doors came out as dark brick-coloured slabs.
Not seen: Fairhollow, Wickersham, Tolliver, Pennard, Saltmarsh, Plumtree, Tinsmith.

## Open
More corridors (Myrtle, DeKalb, Nostrand, Bedford), an el station, hydrants and parking signs, photos (Commons was rate-limited: retry from another network), Renaissance Apartments. No `src/main.ts` lines needed.

## Side note on the 15 Dec radio message
The message "Music is missing when he talks" (RADIOAIR) reached this lane. A lane RADIOAIR is already working it (`docs/swarm/tasks/RADIOAIR.md`, `scripts/dev/radio-air.mjs`, files changed minutes before); to avoid two seats in `Announcer.ts` this lane did NOT edit audio. From reading the code only: the announcer duck goes to 0.28 and ramps back to 1 in `finish()`; `ScStation.setDuck` calls the widget setVolume only when state is 'ready'. Not verified; not heard.
