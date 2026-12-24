# BODY6 (24 Dec): fixes on top of BODY5. Seat: Iris. Status: started.

Order: 1 skirt holes, 2 trouser fork, 3 shoulder puff, 4 hands/hips/stripes/feet, 5 hats/hoods, 6 faces.
## Findings and changes
1. HOLES (done, seen in pictures): cause was the hips and upper thighs (skin, painted skin colour under a skirt) swinging more than the skirt loft, whose hips follow the legs only a little; only leg triangles with leg weight >= .5 were cut.
   Now `noFoot` cuts every non-arm triangle between the hem and the waist, `tuckLegs` draws in the leg corners left above the cut, the skirt and coat rings go round the person's built hips and belly (`roundBody`), skirts are 5.5 cm deeper front to back,
   and the cloth follows the legs from higher up (`swingSkirt`). Test `tests/unit/entities/body6-skirt.test.ts` (5 builds x pencil/mini/pleated/wrap/coat x 4 poses x close and mid; allows 2 triangles). Picture tool `scripts/dev/body6-shoot.sh`; `base-sheet.html` got `dresses`, `longs`, `col`, `walk`.
2. TROUSER FORK (done, seen): the pouch was the baked crotch shadow (vertex AO 0.45, plus paint) on the hollow faces between the legs. AO 0.08 under trousers, crotch normals turned front/back, crotch paint near gone, a clearer fly line with a stitched flap.
3. SHOULDERS (done, seen): `dropShoulder` in pedMesh.ts: nothing above mid upper arm stands outside the arm's line (tee +5 mm, puffer +24 mm), rounded over the top. Bone width kept.
4. HANDS/FEET/BAND: arm splay now also measured from the built hips against the hanging hand (`handClear`, capped at .05 rad, about 3 degrees: any more broke the arm-hang tests, so wide women's hands can still touch the hips); shoes close to the wearer's skin colour are painted darker (they read as bare feet); denim fade about halved (the pale band). White sneakers are meant to be white: left. Pear woman's ragged hip sides: not changed.

Live at 15:21 (autosave 98c28e9a, merged by the owner): YES, one thing of mine was half finished, the skirt and coat hole fix (item 1: an earlier cut rule that still left small skin patches at the waist, skirts not yet deepened, no test yet run green); it typechecks (checked on that commit), and no other BODY6 item (shoulders, fork, hands, hats, eyes) was in it.

## Later (after 15:21)
- 1, follow-up: the cut under a skirt left saw-toothed leg tops below the hem in a stride; the cut now starts 5 to 7 cm higher. body6-skirt test green, strip re-shot.
- 5. HATS: caps and beanies get extra smoothing (`patch()` in pedPiecesKit.ts, hat swatch only), the crown rises straight, the beanie edge passes above the ears, hood wings pulled in. Seen: rounder; a small notch at the crown and pointed side tabs on some beanies remain; the hijab-style hood drape is still angular. No triangle change.
- 6. FACES: the bright dots were real holes (sky showed through) where skin was cut out past the pinched corners of the eye patch. rhoOf now uses the patch's own outline; triangles reaching past the rim stay, pushed 4.5 mm behind the eye. Seen: one small sliver remains above one eye of the average man. The hard dark line round the forehead: NOT fixed.

## Tests
- entities folder at 15:37: 1259 passed, 3 failed (arm hang, caused by handClear); cap lowered to .05, then 14 people test files: 102 passed. The whole folder was not run again (release check had the box).
- textures: only the 5 people and wardrobe files: 36 passed. Whole folder NOT run. tsc clean.

## Sheets (docs/swarm/teams/sheets/)
- body6-front/side/back.png against body6-*-before.png (copies of BODY5's). These were shot before the last skirt-cut change.
- body6-walk-front/side/back.png against body6-walk-*-before.png (before = commit 075732b2).

## Not done
- No picture from the running game (lead: no full-game page during the release check). Mid level and back views of the hats not looked at.
