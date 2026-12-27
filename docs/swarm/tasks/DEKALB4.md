# DEKALB4 (seat: Marisol Vance): finish DeKalb and Throop, switch on (26/27 Dec)

Status: DONE on the seat's branch, for the lead. The switch is ON by default (`VITE_DEKALB2=0` turns it off). Not merged, not deployed, no real graphics card, no real phone.

## Done
- Grocery corner: `brickOrange` tinted red, The Fresh New New York Deli (SIGNS3 planks) on both faces, goose lamps with bulbs (low too). On the real map its lot (3017860035) is this building's,
  so the old mixed-use deli there is gone with the switch on (nothing else to remove). Blue-grey front: two greys, offset windows, glazed stack.
- Quiet windows (`FrontSpec.quiet`, windowShader, aStyle.w 253/254): white, cream, grey blinds; upper glass in panes with sky in it. Long building: pictures behind the shop glass, short blinds, brick south flank.
  Pink house: windows and coping on the side that faces Kosciuszko.
- Draws: `BATCH_CELL` 96 -> 144 m (phone keeps 96); landmark window and shop glass casts through the cell's one shadow proxy.

## Measured (low, software render, traffic and people hidden, switch on against switch off before this work)
16 views: draws 13 to 37 fewer in every one (12 of 16 by 20 or more); totals now 192 to 290. Triangles -15k to +45k (461k to 577k; several were over 500k before too).
Spawn view, static: 164 -> 161. Boot check, real map: desktop low 452k / 234 draws (switch off 446k / 227, same as live; that run has live traffic), phone 271k / 94 (live 271k / 92).

## Checks
world 1362 passed (6 skipped) and textures 460 with the switch on; 1347 and 460 with it off; render 392. `tsc` clean.
Walk (`scripts/dev/dk4-walk.mjs`, real W key): 16 lines both sides of Throop and DeKalb, people and cars given no size; two touches, the same two with the switch off. Nine walk-in doors open with F, three mission markers stand free.
McBibbims' places were not visited by script (they hang off the record shop and club doors, on the east side, where nothing changed).

## Changed tests (listed)
- dekalb2.test.ts: sign cells no longer pinned under y 560 (canvas is 1152 high): now every cell on the canvas and none on another.
- signs2.test.ts: with the switch on, the corner deli is on the grocery's two bands, not a mixed-use lot (checked there).
- storefront-sheets-soak failed once inside the whole world folder (mesh count between laps 122, limit 104), passed alone in three settings and in the next whole run. Treat as load-sensitive.

## Weak
- Grocery brick is an orange-red in sun; the photo's is duller. Long building's shop pictures are simple. Flat-shaded pink side. Phone tier not looked at in pictures. Medium draws not measured against a budget (300 to 414 in these views).
- `scripts/dev/facade2-shoot.mjs --draws` (new) lists a view's draws by object and material.
