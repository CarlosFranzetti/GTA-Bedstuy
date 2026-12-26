# SIGNS2: new shop names and twelve kinds of shop sign (seat SIGNS2, "Rosa Quintero", 26 Dec)

Status: built on the seat's branch, not merged, not deployed, nothing seen by the owner.

## Names
- WAX DELI is now "The Wax Museum" everywhere a player reads it. Ids stay (`deli`, `wax-deli`), so saves work. The museum is the disguise:
  a gold-leaf board "THE WAX MUSEUM / NO FIGURES INSIDE" on the door; inside it is still the deli front and the record room.
- Recorded voice lines that say the old name: none found (no "wax" in either voice manifest's text, none in `src/audio`).
- The family (`src/world/shops/familyShops.ts`), real-street map:
  | name | lot | where | sign |
  |---|---|---|---|
  | The Fresh New New York Deli | 3017860035 | Kosciuszko St, one door west of the Throop corner | planks |
  | New Fresh Deli | 3017820017 | DeKalb, east of Throop (run of three) | lightbox |
  | Deli A Fresh Nee II | 3017820022 | same block face | banner |
  | Mr. Nee Fresh Deli III | 3017820024 | same block face | letters |
  | Bodega King II | 3017677502 | Tompkins Ave, west side (facing pair) | painted |
  | King II Bodega Queens Organic | 3017680004 | Tompkins Ave, straight across | lightbox |
  Grid map (phones, single file): r2c0-E-3; r0c0-W-2, -3, -5 (run); r1c0-E-1 facing r1c1-W-10 (across Throop by home).
- The lot ON the south-west corner of Kosciuszko and Throop is built as a house (`3017860037`, type rowhouse), so the shop sign is on the
  shopfront next to it. No shopfront stands opposite it. Whoever rebuilds that corner should move the name and the planks sign onto it.

## Signs
- `src/textures/painters/signKinds.ts`: lightbox, painted (goose-neck lamps), channel (some dead), awning (faded, patched), neon, led, gold,
  blade (two faces), banner, letters, sheets (bulb-framed window sheets), planks (brown planks, dark board, lamps).
- `dressSigns` (mixeduse.ts) walks each face so neighbours never share a kind. The streamer and the grid builder call it.
- Painted kinds go on the awning sheet, lit kinds on the light-box sheet: no new material.
- Hand-made POI shops keep the classic box over an awning. DeKalb fronts take kinds in the landmark atlas; Corner the Market has printed
  window sheets (GROCERY, SNACKS, DRINKS). Two Kosciuszko boards and the avenue rows paint through the same kinds.
- Phones: same kinds, half-size sheets, no lamps.

## Measured (hosted build, software box)
- Static world only (cars and walkers hidden), real map, new minus base, five-plus views: low -13 to +1 draws, triangles within +3k.
  Medium: two runs, -18 to +11 draws; the run with +11 was not repeated by the second (0 to -14). Run-to-run noise is about 11 draws.
- Sign and awning sheets in view: 2 to 4 (was 3 to 5 on medium), 2048 x 1024 each. DeKalb atlas unchanged in size.
- Single file 10,871,243 bytes (budget 12,000,000).

## Tools and tests
- `scripts/dev/signs-shoot.mjs` (close, street, measure jobs). `tests/unit/world/signs2.test.ts`, `helpers/realLots.ts` (lots as the GAME
  places them: the plain `placeLots` call differs from the game by the block repair, which misled the first placement).
- `storefront.test.ts`: the tests that measure a light box over an awning now ask their lot for that kind (`boxed`); no assertion changed.

## Left / weak
- Painted brush letters and faded awning letters are soft at street distance. Some street trees and posts stand before signs.
- Nobody has played it on a real graphics card or phone.
