# BODY9 (Nadia Voss), 24 Dec 2026

Status: in progress. Continues NAPE.md. Everything below is seen in harness pictures (scripts/dev/nape-sheet.mjs, close level) unless it says otherwise.

1. Long hair. Cause: the hair's weights went by height alone (head to torso) while the skin beneath blends head, torso and arm, so it sank into the jacket in every pose but bind; and its cells are
   coarser than the body. Fix: `followSkin` and `clearUnder` in `pedPiecesKit.ts`, used by `buildHair` (`pedHairPieces.ts`) for long, wavy, locs, box braids and ponytail; the long curtain has an inside face.
2. Scarves: same two helpers (`pedGear.ts`). 4. Backpack straps: a new run round the shoulder, down the chest and under the arm to the pack, same helpers. Messenger strap, lapels, collar points: `followSkin`.
3. Armholes (vest, apron, sleeveless): the edge is now a soft blend over a texel or two (`pedPaintShade.ts`), was a yes or no per texel.
5. Marks behind the ears. Cause: NOT the beard painter alone. Three or four corners behind each ear sat on the wrong side of the head's skin map, so their triangles crossed the painted cheek.
   Fix: `healHeadUv` (`src/entities/models/pedUvFix.ts`) at load; the glb files are untouched. Also the beard ends at the ear (`beardPass`). Dark flecks on the shoulder tops: `pedPaintCloth.ts`, under-arm shade.
