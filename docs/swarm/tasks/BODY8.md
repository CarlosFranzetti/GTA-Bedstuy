# BODY8 (24 Dec): clothes seen from behind. Seat: Renata. Status: started 18:35 UTC.
Order: 1 trouser seat and waistband, 2 far-level nape wedge, 3 skirt hems / waist corner / pleated grey patch, 4 pointed heels, 5 straps and scarf.
## Built (19:10 UTC)
- Seat of trousers: `src/entities/models/pedSeat.ts`: the skin's pelvis below the top's hem is cut away clean (`splitBy`) and one closed panel (`seatPanel`) runs from the hem to the legs, welded, with a gusset; own chart in the pelvis tile. Used by `pedLegs.legTubes` at every level. The face morph's displacement is now renumbered with the leg cut (it pointed at other vertices for everyone in trousers).
- Painter: hips above the seat line, leg below (`BakeInput.seatY`, `Tex.seat` blends the two); no belt or elastic under a hanging jacket (that was the pale band); 10 cm patch pockets, thicker stitches.
- Heels close to an upright line; no heel fin outside a trouser hem (`pedShoes.ts`). Messenger strap runs on to the bag, handles bend over the shoulder, scarf hugs the neck (`pedGear.ts`).
- Skirts: rows lie on the body, no row narrower than the one above, no top hem ring inside a skirt (the grey patch); far level has a 28 triangle skirt (it had none) and a clean cut neckline (`farNeck`, `farSkirt` in `pedMesh.ts`).

## Numbers (nine people a sheet, triangles before to after)
- Close: men 60,355 to 61,176 (most 6,934), women, skirts and coats 58,408 (most 7,069); limit 7,300 a person.
- Mid: 15,372 to 15,719 and 15,121 to 15,180 (+2.3 and +0.4 percent). Far: 3,163 to 3,411 (+7.8 percent) and 3,392 to 3,355. The far level stays under 400 a person: `farNeck` cuts only the wrong-coloured triangles there is room for, worst first.
- No new draw calls, materials or textures.
- Tests: entities 1,270 passed, 3 skipped (whole folder, on the final code); textures 427 passed. No test edited. `npx tsc --noEmit`: one error, `tests/unit/render/ao-people.test.ts` line 53, not this seat's file.
- Pictures: `docs/swarm/teams/sheets/body8-1.jpg` (before left, after right), `body8-ingame.jpg` (real map, medium, own build).

## Not done
- Skirt hems still end in a small point on the side of the trailing leg in a wide stride; a softer blend let the leading thigh through the cloth (pedround5 caught it).
- Faint step in the light where the seat meets the leg on some jeans; flat fork on wide trousers.
- Far level: skin chips and a pale rib band at the hem of some jackets (there is no hem ring there); one small speck at the waist of one skirt; slightly notched neckline on some.
- Mid level: small skin specks under open collars and at the hem of the heavy woman's cardigan (as before).
- NEXT, player-visible: in the running game the back of the bomber's collar sinks into the neck on player look `me-2` (skin with ragged edges between the collar's middle and its points). Seen the same in a build of 1fabe88a, so it is older than this seat; `la-2` was clean there. The standing sheet does not show it (same person, clean), so the likely cause is the game's pose moving the neck's skin through the collar ring (`neckCollar` in `pedMesh.ts`): not proven. The other looks and groups were not checked one by one.
- `body7-ingame.mjs` takes port 4497 by default and another seat's server may already be on it: it then photographs THAT build without failing. Always pass your own `--port`.
