# CLOTHES: cloth that folds (25 Dec, seat Nadia Brandt)

Brief: clothes in the running game read as smooth plastic shells. Paint only, in the existing person atlas: no new texture, material or draw call.

## How it works
- `src/textures/painters/pedFolds.ts` (new): three small height fields of folds (sleeve 96 x 160, torso 224 x 144, leg 112 x 256; two sets each), modelled on first use from
  strokes laid where a body pulls cloth (armpit, crook of the elbow, cuff stack, waist, fork, back of the knee, stack over the shoe), lit from above once and kept as one number a cell.
  `foldAt(map, phi, v)` is one bilinear read. `foldDebug.on = false` brings the old sine folds back.
- `pedPaintShared.makeLook`: `foldSet`, `foldFlip`, `foldTop`, `foldBot`: which set, mirrored or not on the body, how deep, by cloth (`FOLD_DEPTH`) and by the id.
- `pedPaintCloth.ts`: `crease` lays a fold, `seamAt` a sewn seam with puckers, `pocketAt` a patch pocket. Armhole ring set by place, side seam, outseam, yokes, chest pockets on denim
  and work jackets and work shirts, hand pockets on jackets, pale rubbed hems and cuffs on denim, canvas and leather, indigo rubbed off the ridges, faded shoulders, the shade a top throws on the waistband.
- `pedPaintBody.ts`: skin wholly under cloth is no longer painted and then covered: that pays for the folds.

## How to look
`scripts/dev/clothes-shoot.sh <outDir> <tag>`: the eight outfits of `scripts/dev/clothes-people.txt`, front, back, chest, legs.
