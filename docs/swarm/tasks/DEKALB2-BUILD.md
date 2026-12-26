# DEKALB2-BUILD (seat: Nadia Ferreira): DeKalb and Throop as they are today

Status (26 Dec): items 1 and 2 of the brief's first part built behind `DEKALB2_ON` (`facadeKit/runs.ts`, `VITE_DEKALB2=1`), off for the lead.
Items 3 (market tower), 4 (grocery corner) and 5 (DeKalb road paint) are NOT started.

## What is where
- `facadeKit/dekalb.ts`: records in metres. `dekalb2-corner` (south-east corner block, both faces, gate) and `dekalb2-long` (long brick block on
  Throop's west side, its DeKalb face, the pink house behind the white fence).
- `facadeKit/dekalbSigns.ts`: `DEKALB2_SIGNS`, one band per shopfront (run, face, shop id, a, y, w, h). Plain boards now; SIGNS2 can paint better ones.
- `facadeKit/dekalbParts.ts`: new fittings (box balconies, pane strip, iron gate, posts, potted trees, the one canvas of boards and market sheets).
- `front.ts`: `photo`, `photoBase`, `patches` (photo tiles), window fill `quad`, roof rail `bars`, `flank.back`.
- With the switch on: `landmarks7.ts` takes lot 3017820007 out of the Bravado row (its site starts at x 33) and keeps one floor of the Kush building under
  the new upper floors; `landmarks6.ts` drops `ferrous-court` (the older version of the same Throop stretch).

## Decisions
- The "old brick works with the burnt orange top" already stands south of the corner: the Kosciuszko corner lofts. Not rebuilt.
- No walk-in door, mission spot or map marker moved. Kush, Ten More Minutes and Bravado doors are where they were. Troop Deli's front is on the same wall at the
  same spot (tests/unit/world/dekalb.test.ts checks it in both switch states).

## Measured (26 Dec, running game, software render, traffic and people hidden, whole frame with shadow passes; after minus before)
- Medium, four views: +22k to +42k triangles, -3 to +1 draws (totals: 747k to 819k, 339 to 435 draws; today's are 723k to 789k, 341 to 434).
- Low, ten views: -2k to +17k triangles, -3 to +5 draws (totals: 422k to 516k, 192 to 293 draws).
- Within the brief's added budgets. The low TOTALS "under 500k and 240" are not met, and are not met today either (today up to 502k and 293 draws).
- Sheet: `docs/swarm/teams/sheets/dekalb2-1.jpg` (left today, right with the switch). Views: scratch only; `facade2-shoot.mjs` got a `--wait ms` option.

## Also changed
- `photoTiles.ts`: a new wall slot now shows its mean colour at once; before, it was drawn grey until every picture had decoded.
- `facade2-shoot.mjs`: `--wait`.

## Weak or not done
- Long block: the dispensary's frosted panes read as blank white sheets; the pane strip over the shops reads as a dark blue band; no straw fringe
  detail, no laundry machine pictures, no sandwich board, no stepped top on its south face.
- Corner: no florist blade lettering, no throw-up lettering (a scrawl only), grey one-storey nursery building and the supermarket changes (section 3,
  east) not built: they stand on the Bravado lot, whose walk-in door is in its middle.
- Pink house: the stacked decks read as plain white frames; no tree in the yard.
- Not checked: phone tier, high tier, walking in the running game (walk tests use these buildings' colliders only).
- Items 3, 4, 5 of the brief's first part not started.
