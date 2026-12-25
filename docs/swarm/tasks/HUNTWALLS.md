# HUNTWALLS (25 Dec 2026), seat "Oren Vale": CC0 wall and street textures

Research and intake only. Nothing added under `src/`, nothing tried in the game.
- Sheet: `docs/swarm/teams/sheets/hunt-walls.jpg` (colour maps only, resized to fit, not to scale; column 1 = what we use now).
- Downloads (247 MB, NOT in the repository, lost if the box restarts): `/tmp/claude-0/s/790617274491/scratchpad/hunt-walls/`
  `ph/<id>/` 2K colour, normal, rough; `acg/<id>/` the same plus opacity; `models/<id>/` glTF with 1K maps.
  To fetch again: Poly Haven `api.polyhaven.com/files/<id>`, ambientCG `ambientcg.com/get?file=<id>_2K-JPG.zip`.

## Licences, read 25 Dec 2026
| Site | Page | What it says | Used |
|---|---|---|---|
| ambientCG | docs.ambientcg.com/license/ | "All ambientCG assets are provided under the Creative Commons CC0 1.0 Universal License" | yes |
| Poly Haven | polyhaven.com/license | "Our assets are all licensed as CC0"; the rest of the site is not (so no site previews are in our sheet) | yes |
| 3DTextures.me | 3dtextures.me/about/ | "All textures on this site are licensed as CC0" | nothing taken |
| OpenGameArt | opengameart.org/content/faq | licence is per item (CC0, CC BY and others) | nothing new |
| ShareTextures | sharetextures.com/p/license | "Custom CC0": no redistribution in collections, no automated downloads | NO, not plain CC0 |
| cgbookcase | licence page not found (404 on the URLs tried) | not verified | no |
| Wikimedia Commons | per file | the API refused this box ("too many requests") twice | nothing |

All 30 items below are CC0; no credit is required. Add rows to `docs/CREDITS.md` for any that go in.

## Ranked: what to put where
Sizes in kB: JPEG quality 80. "colour" = colour map only; "all 3" = colour + normal + rough. Measured on the files.

| # | Asset | Would replace | colour 512 / 1024 | all 3, 512 / 1024 | Note |
|---|---|---|---|---|---|
| 1 | PH old_sandstone_02 | brownstone:0 and stoop:0 | 36 / 155 | 118 / 495 | warm blocks; ALREADY in `src/assets/open/polyhaven/brownstone`, unused. Current set reads pale grey-beige |
| 2 | PH white_sandstone_blocks_02 | limestone:0 | 60 / 238 | 147 / 561 | real ashlar; current file is a derived concrete |
| 3 | PH red_brick | brickRed:0 (alternative) | 41 / 151 | 105 / 415 | close to current; small gain |
| 4 | ACG PaintedPlaster017 | new stucco layer | 7 / 45 | 39 / 214 | cheapest; source is 2:1, needs a square crop |
| 5 | PH painted_worn_brick | brickRed:2 (painted) | 46 / 189 | 121 / 509 | |
| 6 | PH whitewashed_brick | brickRed:2 (second painted) | 52 / 204 | 114 / 436 | |
| 7 | PH yellow_brick | brickRed:1 (buff; not a sheet layer) | 86 / 332 | 238 / 904 | real buff, instead of tinting red |
| 8 | PH rusty_metal_shutter | rollGate colour | 40 / 153 | 112 / 429 | current game paints the slats |
| 9 | ACG PaintedMetal006 | cornice:0 | 51 / 206 | 149 / 622 | green with rust: desaturate before tinting |
| 10 | ACG WoodSiding009 | new siding layer | 18 / 75 | 49 / 193 | WOOD clapboard standing in for vinyl; 2:1 |
| 11 | ACG CorrugatedSteel007A | metal siding | 12 / 35 | 61 / 208 | not true aluminium lap siding |
| 12 | PH brick_wall_006 | brickRed variant | 78 / 290 | 176 / 631 | orange |
| 13 | PH brick_wall_02 | brickRed variant (mixed) | 72 / 266 | 145 / 588 | |
| 14 | PH red_sandstone_wall | brownstone variant | 38 / 135 | 119 / 436 | rough grid, garden walls more than facades |
| 15 | PH white_stucco_02 | stucco, rough | 34 / 150 | 124 / 535 | |
| 16 | PH peeling_painted_wall | worn stucco | 19 / 64 | 51 / 245 | |
| 17 | PH concrete_pavement_02 | sidewalk | 55 / 261 | 114 / 655 | pavers; ground shader draws its own joints, would clash |
| 18 | ACG Concrete047A | sidewalk, plain | 58 / 294 | 108 / 658 | better fit with the shader joints |
| 19 | PH asphalt_04 | asphalt | 46 / 241 | 88 / 500 | |
| 20 | ACG Asphalt031 | asphalt, lighter | 72 / 325 | 174 / 870 | |
| 21 | ACG AsphaltDamageSet002 | road decals | 31 / 117 | 85 / 337 | cut-outs look sandy, more broken ground than tar patch: judge in game |
| 22 | ACG Door001 | door decal | 10 / 31 | 35 / 110 | glazed wooden door, cut-out |
| 23 | ACG ManholeCover010 | manhole decal | 54 / 204 | 131 / 496 | cobble ring round it must be cropped |
| 24 | ACG Bricks097 | nothing: the single-file brick is ALREADY derived from it | 36 / 133 | 91 / 355 | |

Tar roof: keep PH bitumen (already in). Models (glTF, 1K maps; triangles counted from the files; all need decimating for the browser):
| Model (PH) | tris | folder kB | Use |
|---|---|---|---|
| modular_fire_escape | 11,322 (all pieces, 7 meshes) | 4,806 | best find: desktop fire escapes; compare with our code ironwork |
| rollershutter_window_01 | 1,104 | 2,236 | gate over a window; has a second map with graffiti (not checked for lettering) |
| utility_box_02 | 6,268 | 2,029 | wall clutter |
| trashbag | 4,482 | 1,699 | kerb trash |
| metal_trash_can | 13,960 | 4,994 | |
| fire_hydrant | 86,316 | 5,521 | far too heavy as is; `mb-hydrant` is already in `src/assets/open` |

## Use these first
- NATIVE: 1, 2, 7, 4, 8 at 2K, and the fire escape and shutter window models. Then 5 and 9.
- BROWSER (hosted): 1, 2 at 1K (about 0.5 MB each with all maps) as straight swaps; 4 at 512 if a layer is wanted.
- PHONE: 1 and 2, colour only at 512 (36 and 60 kB). No models.
- SINGLE FILE: none, unless one replaces a picture already inlined.

## Limits to mind before putting anything in
- The facade sheet has 7 layers of at most 8 (`SHEET_LAYERS`, SURFACES2): ONE free slot. Stucco and siding cannot both be
  new layers. Graphics memory per layer is set by the layer side, not by the JPEG size.
- Buff brick (brickRed:1) is not its own sheet layer today.
- Course height, `repeat` and seam tiling: NOT checked for any of these. Nothing was rendered on a wall.

## Not found (gaps)
Glazed brick; true vinyl and aluminium siding; sash windows; stoop railings; AC units; new awnings (two canvas sets are
already in); street signs without lettering; posters; a hydrant of usable weight. Graffiti: ambientCG GraffitiSet001 is
marked CC0, but whose tags they are is not stated, so under "only the artist's own openly licensed work" it was not taken.
Next try: Commons one file at a time on another day, the owner's own photos, or paint these in code.
