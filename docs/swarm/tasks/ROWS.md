# ROWS (round 12, seat Imani Brooks): neighbouring houses must look different

Status: DONE in the tree, not deployed.

## Why they looked alike
- Most of Kosciuszko between Throop and Marcus Garvey is hand-built landmarks, which the row builder never touches. The
  generic lots there: north x 142 to 210 and the corner lot at x 218.
- Those: three identical 2-floor brownstones (x 142 to 154), then seven new-build walk-ups with one shape.
- Elsewhere: stoop 1.4 m on every row lot, window sizes fixed, frames on the top floor only, one trim colour, cornice by
  year (the same for a whole 1899 row), and mostly near-identical brown swatches.
- Observed data (`facade-observed.json`) is wall colour and material only, per lot, each with its own photo source. It is
  not a row default. Floors come from tax-lot records. Everything else above is a default.

## What changed
- `src/world/buildings/rowStyle.ts` (new): per tax lot, the same every visit, neighbours never the same state. Wall paint
  and weathering, trim, stoop, cornice colour and depth, window frame colour, roof step 0 / 0.35 / 0.75 m, window size,
  lintel style, a box bay (1 lot in 4), two wide windows (1 in 5), ground-floor base on new-builds.
- Observed wall colours are applied after it, so they stay. Lots wider than 14 m are left alone (the big blocks).
- Painted window frames are vertex tone on the existing dark metal: no new material.
- `bayShell` in `variety.ts`. A bay goes to the party line (a set-in bay showed a slot of sky).
- Start view: `LandmarkLayer.settleNear` builds the one landmark beside the home door at boot (`realWorld.ts`).
  849 triangles; 5 to 20 ms in node. No `main.ts` change.

## Measured (low, desktop, hour 15, static)
| view | before tris / draws | after |
|---|---|---|
| start | 456,593 / 187 | 455,065 / 195 |
| r1 | 494,665 / 236 | 490,894 / 236 |
| r2 | 524,811 / 192 | 522,487 / 192 |
| r3 | 604,383 / 192 | 599,238 / 192 |
| r4 | 577,496 / 165 | 569,978 / 165 |
| r5 | 583,839 / 175 | 577,153 / 175 |
| r6 | 553,653 / 231 | 538,301 / 201 (201 and 231 both seen on the same code) |
| r7 | 476,443 / 167 | 472,023 / 167 |
| r8 | 497,446 / 241 | 494,236 / 241 |

- Start view: +8 draws at the frozen first frame, because the landmark now stands where its one-draw silhouette stood.
  The running game reached the same state a little later anyway.
- Longest single lot build (node, stub materials, best of 5, 4,464 lots): old behaviour 13.0 to 14.8 ms, new 13.0 to
  17.4 ms before big lots were excluded; after, 15.4 against 14.5 in one paired run, and the three biggest lots have the
  same triangles as before. p50 about 1 ms both. "Old" = rowStyle mocked to null (same triangle total as the baseline).
- Building triangles over all lots: 3,399,579 to 3,358,447 (framed windows replace 8-triangle frame strips).
- Single file: 11,160,668 bytes (was 11,155,213).
- Tests: world 1,161 (6 skipped), textures 435, render 388, all passed; `tsc` clean.
- Sheet: `docs/swarm/teams/sheets/rows-1.jpg`.

## Not checked
- Phone, medium and high tiers; night; the grid map by eye (its lots with tax-lot numbers get row styles too); a real
  graphics card; hands on keys.
- Far boxes do not include the roof step (up to 0.75 m pop on arrival) or show bays and frames.

## Lead's check, 25 Dec
- Read the code; looked at seven views on medium, day and night: rows, painted frames and lit windows are right. Door reveal of wide new-builds now follows the ground-floor wall (the 14 m rule was missing there).
- Found on the way, OLDER than this round: on the real map the road could vanish under plain ground. `ground-real` was two triangles about 8 km wide; at 1024 x 576 and medium the software renderer rounds their depth so badly that they cover the road 6 cm above. Now tiles of about 350 m (504 triangles). Checked at 1024 x 576 and 1600 x 900. Not known whether a real graphics card ever showed it.
