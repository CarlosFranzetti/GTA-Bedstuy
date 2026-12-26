# PHOTOTEX (seat: Ines Baptiste): surface tiles from the owner's own street photos

Status (26 Dec): DONE as a delivery: 14 tiles, loader, sheet support, test scene, tests. NO BUILDING IS REWIRED (the DeKalb seat does that). Not tried: a hosted `vite build`, a phone, a real GPU.

## How to use (DeKalb seat)
- Walls: `photoWall(materials, 'brickDeepRed')` (src/textures/photoTiles.ts) returns a material for LotBatch / landmark geometry with the facade UVs (metres / 3). It joins the facade sheet: no new draw call.
  It ignores the lot colourway (no paint, shop bricks or wall signs); the ground dirt band and a slow light swell are kept. In the single file it returns the plain red brick.
- Ground: `photoGround('walkPlain')` returns { map, normalMap, roughnessMap, w, h }; set `repeat` for your UVs. A material made from it is its own draw call unless it replaces an existing ground material.
- Cream bands, blue paint, green bike lane: no tile; use a flat colour (bike lane sRGB 86,142,108).

| key | size m | where |
|---|---|---|
| brickDeepRed | 2.44 x 2.45 | long building on Throop, upper floors (deep red, scattered charcoal) |
| brickRedCharcoalBand | 2.44 x 2.45 | the same at street level and over the laundry (courses in turn) |
| brickOldRed | 2.44 x 2.45 | old works by the iron gate; Kosciuszko corner |
| brickOrange | 2.44 x 2.45 | the red row on Throop (cream bands separate) |
| brickSlateGlaze | 2.44 x 2.45 | 5-storey slate-grey house (7a) |
| brickPaleGlaze | 2.44 x 2.45 | market tower piers. Sampled from the pale house (7a side) at DeKalb, not the tower itself (too far) |
| brickPurpleWhiteJoint | 2.44 x 2.45 | dark brick with white joints (Tompkins; section 4) |
| paintRoseBrick / paintOxbloodBrick | 3.04 | Garnetwick Corner above / below 3 m |
| stuccoCream | 2.4 | 836 corner building panels; pale cream side walls |
| walkPlain / walkStone | 3.04 (2 x 2 flags of 1.52) | sidewalk |
| asphaltOld | 3.0 | road |
| laneBusRed | 3.0 | DeKalb bus lane |

## How they are made
`python3 -I scripts/dev/phototex/make.py <photo folder> src/assets/textures/photo` (rectangles in `tiles.json`). Brick: brick-face samples laid on an exact running-bond grid, joint colour from the photo's joints (perspective and shadows go away
because nothing larger than a brick face is copied). Others: windowed samples blended on a torus; joints and paint relief drawn in code. Sizes ASSUMED: course 68 mm with joint, stretcher 203 mm, flag 5 ft. Colour: each tile's mean set by hand towards a daylight reading.
Sheet of every tile, day and night: `docs/swarm/teams/sheets/phototex-tiles-day-night.jpg` (game renders only).
Test scene: `scripts/swarm-render.sh node scripts/dev/phototex/shoot.mjs <out> --q low` (vite dev server, VITE_HOSTED=1; walls put in the running game by `scene.ts`; medium kills the page on this box).

## Cost
28 files, 1.29 MB of download in the hosted build if every key is used (identical height maps are shared); nothing is fetched until a key is asked for. GPU, per wall key with mips: medium/high 512 px colour + normal/roughness, 2.8 MB (10 wall keys 28 MB);
low 256 px, 0.7 MB (7 MB); phone 256 px colour only, 0.35 MB (3.5 MB). A ground key: three 512 textures, 4.2 MB (phone: one 256, 0.35 MB). Draw calls: none added for walls. Single file: only meta.json and code.

## Rejected (made or looked at, not shipped)
Rusted steel (one shaded strip of a few cm), wood-look boards and roller shutter (too small and far in the photos: they came out as drawn patterns), olive patched render (the same patches showed again every 3 m),
green bike lane (a flat colour), pink render, planks over the grocery (lettering), the market tower's own brick (about 4 px a course), rain-streaked stucco as a separate tile (faint streaks are drawn into stuccoCream).

## Weak points
- Brick shapes, joints and flags are drawn on a grid; only face colour and grain are photographic. Arches, soldier courses and lime bloom are not in the tiles.
- Colour is set by hand, not measured against a grey card. Brick size is assumed, not measured.
- Repeat every 2.4 to 3 m; the swell of light hides it at 8 m in the test pictures, not proven on a whole facade or at grazing angles.
- A photo wall takes no lot tone, so it has no weathering or painted wall signs.

Builds (26 Dec): hosted build holds the pictures as assets; single file 10,848,936 bytes with no picture in it. `tsc` clean; tests/unit/textures 460 passed.
