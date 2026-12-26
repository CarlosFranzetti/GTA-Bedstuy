# SHOPLOOK: the six DeKalb shops made believable (seat SHOPLOOK, "Imani Vega", 26 Dec)

Status: Dead Man's Cardigan and Fade to Broke rebuilt and handed back. The other four wait for the lead's look. Not deployed.

## Done
- `shops/retailParts.ts`: a light bake into vertex colours (warm uneven lamps, soft shadow under furniture, dim corners), goods
  with shapes (hangers with garments, folded stacks, shoes, hats), fan, radio, cat, cartons, scuffs, tape. No new draw calls.
- `shops/retailRooms.ts`: one layout per rebuilt room; a shop not in `ROOMS` keeps STORES3's box layout (`retail.ts` `boxRoom`).
- `shops/retailPaint.ts`: carpet, checker, boards, paper, plaster, mirror view, haircut charts, small pictures, in the room's atlas.
- Cardigan 4.6 x 10 x 2.85 m, Fade 4.6 x 8 x 2.9 m.
- Try-on in slices: `Player.restyle` steps `lookSteps` a few ms a frame and the old figure stands until ready; the skin bake now
  also pauses in the rasteriser, the padding passes and between swatches; `pedMesh.forgeHold` stops the people forge meanwhile
  (two sliced bakes share the maps and would restart each other for ever).

## Measured (software box, hosted build, real map, stepped by hand)
- Medium: 31k to 105k triangles, 33 to 38 draws. Phone: 12k to 78k, 14 to 18 draws. Phone triangles are OVER the 55k asked
  (Cardigan 78k, Fade 60k in the views with the people in sight; before this work 72k and 71k at medium on the same views).
- Try-on: longest slice 40 to 46 ms (STORES3: 316 to 391 ms; the old build here 470 to 1270 ms in the press step at medium).
  Asked: about 8 ms. Not reached. The figure changes after 110 to 140 frames at medium, 30 to 50 on phone.
- Pictures: `docs/swarm/teams/sheets/shoplook-1.jpg`. Tool: `scripts/dev/shoplook-shoot.mjs`.

## Left
- Hype Tax, Crease Anxiety, Wrong Size Screws, Two Percent Battery.
- Slices over 8 ms: the eye patch, the trouser seat panel, some shading runs.
- Phone triangles: fewer garments per rail on the phone tier.
