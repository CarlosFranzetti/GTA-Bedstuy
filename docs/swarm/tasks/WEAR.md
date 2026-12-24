# WEAR (Marek Olsen), 24 Dec: less brick, worn roads, walls and cars

Status: DONE, partial (see "Not done"). Sheet: `docs/swarm/teams/sheets/wear-1.jpg` (before / after, q=low, 960x540,
running game, hosted build of a snapshot with only WEAR's files changed; bottom row: two parked cars, after only).

## Done
- Brick mix (`colourway.ts`): quieter, browner brick swatches; non-observed lots lean to siding, stucco, painted brick
  and limestone (less so before 1910). Observed (photo) facades unchanged. Before: 30% of real-map lots brick-surfaced,
  13% red brick (R1/R2a, 4,307 lots). The after share was NOT measured.
- Brick scale (`cc0.ts`, `packs.ts`): about 68 mm per course (was up to 101 mm). Source: Brick Industry Association
  Technical Note 10, modular brick 3 courses = 8 in (seen as search snippets only, PDF not opened).
- Roads (`streetShader.ts`): more utility cuts and patches, potholes and cold patch by stretch, squared digs at some
  junctions, worn crossings. Albedo only.
- Walls and shops (`lotTone.ts`, `facade.ts` `tipped`, `mixeduse.ts`): mismatched repair squares, vents with soot,
  stronger sill streaks, some AC units off level, one shop sign in eight tilted, some shutters half down.
- Landmarks, colours only: Pistachio white -> 0xe3e0d5; corner loft and pipe shop brick browner (`buildKosc2.ts`).
- Cars (`carLook.ts`, `carSkin.ts`, `carModel.ts`): road dust, more and creased dents, one ordinary car in 16 with a
  door in another paint; police, cabs, vans-for-hire, ambulances and buses get no dirt or dents. No missing hubcap.

## Measured
- Static views (people and cars hidden), same order before and after: draws identical, triangles within 7.
  With the full shot list most views are within 1.3%; the first view varied by 10% between runs (streaming order,
  confirmed by the repeat in the same order).
- textures 427/427. world 1147 passed, 5 skipped, 1 failed once in `roadnet-stream` while another seat was editing
  `buildingStream.ts`; that file rerun: 10 passed, 1 skipped. Car tests (carlook, cars2, cars4, car-skin) 24/24. tsc clean.

## Seen in pictures
- Red brick is clearly less on some blocks (street1); browner everywhere else. The change is moderate, not dramatic.
- Potholes are faint and easy to miss at dusk; road patches read better. Odd-coloured door: NOT seen in any picture.
- Dents, dust and rust visible on close parked cars, subtle.

## Not verified / not done
Phone, medium and high tiers, night, the grid map, single-file byte size, anything played. The after frames on the sheet
predate a last small pothole enlargement. No missing hubcap. The owner has not confirmed "fewer brick walls".
Tool: `scripts/dev/wear-shoot.mjs` (`--static`), shots in `scripts/dev/wear-shots.json`.
