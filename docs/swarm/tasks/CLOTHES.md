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
`scripts/dev/clothes-game.mjs <out> --dist <dist> --q medium [--ids a,b]`: the nearest people in the running game, whole body, front and back.

## Measured (25 to 26 Dec)
- Painting a new look at 512, processor time in node, 16 people, old and new painter in turn in one process on a loaded box: median 537 ms before, 485 ms after (about 10 percent less).
  Taken without the face picture layer. The six fold maps are built once and were not timed on their own.
- No new texture, material, triangle or draw call: the paint goes into the map each person already has.
- Tests: the textures folder, 448 tests, green after one fix (below); in entities only the five files that reach the painter were run.
- `face-bake.test.ts` ("without a seam", la-denim, 0.458 against 0.45): the texel it reads there is sleeve cloth of the denim jacket, bled in from the tile below, not skin.
  The test was left alone; the armhole seam was made fainter (0.17 to 0.13), which also looks better on white shirts.

## Seen
- `docs/swarm/teams/sheets/clothes-1.jpg`: eight outfits, before and after, front and back (showcase light, not the game's).
- Better: elbows, waist, fork, knees and the stack on the shoe read as cloth; jackets have chest and hand pockets, yokes and armholes; stitching is a line instead of dots.

## Weak or not done
- Folds are painted: they do not move when a knee bends. Silhouettes are as before (straight tubes, square shoulders).
- Skirts, coat flaps, hoods, collars and bags take the flat swatches of `pedPaintSwatch.ts`: no folds there. The hips above the leg seam have little.
- The jeans' slanted pocket stitch still breaks into dashes: a texel is 4 mm there. Quilted puffers keep only faint folds.
- A pale mark across the knee of one pair of jeans (flannelBoots) was there before and is not explained. The work jacket's zip still opens into a V with a bow of collar.
- Not verified: a real graphics card, the phone tier (256 map).
- The in-game picture is not done: the "before" frames (medium, old build) were taken, the "after" run waited in the shared render queue past the seat's hand-back time.
