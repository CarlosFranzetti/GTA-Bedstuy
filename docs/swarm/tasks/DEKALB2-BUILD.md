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
