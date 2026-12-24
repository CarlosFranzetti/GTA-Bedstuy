# BODY8 (24 Dec): clothes seen from behind. Seat: Renata. Status: started 18:35 UTC.
Order: 1 trouser seat and waistband, 2 far-level nape wedge, 3 skirt hems / waist corner / pleated grey patch, 4 pointed heels, 5 straps and scarf.
## Built (19:10 UTC)
- Seat of trousers: `src/entities/models/pedSeat.ts`: the skin's pelvis below the top's hem is cut away clean (`splitBy`) and one closed panel (`seatPanel`) runs from the hem to the legs, welded, with a gusset; own chart in the pelvis tile. Used by `pedLegs.legTubes` at every level. The face morph's displacement is now renumbered with the leg cut (it pointed at other vertices for everyone in trousers).
- Painter: hips above the seat line, leg below (`BakeInput.seatY`, `Tex.seat` blends the two); no belt or elastic under a hanging jacket (that was the pale band); 10 cm patch pockets, thicker stitches.
- Heels close to an upright line; no heel fin outside a trouser hem (`pedShoes.ts`). Messenger strap runs on to the bag, handles bend over the shoulder, scarf hugs the neck (`pedGear.ts`).
- Skirts: rows lie on the body, no row narrower than the one above, no top hem ring inside a skirt (the grey patch); far level has a 28 triangle skirt (it had none) and a clean cut neckline (`farNeck`, `farSkirt` in `pedMesh.ts`).
