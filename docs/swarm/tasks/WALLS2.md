# WALLS2 (25 to 26 Dec 2026), seat "Nadia Brandt": photo stone and painted brick in the facade sheet

## In
| layer | was | is (CC0, Poly Haven) | size on the wall |
|---|---|---|---|
| brownstone, stoop | mixed square rubble (`concrete_brick_wall_001`) | `old_sandstone_02`, set `stone_brownstone` | 5 courses in 2.0 m: 40 cm (the shader carves 43 cm) |
| painted brick | blue wall with broken joints (`painted_brick`) | `whitewashed_brick`, set `brick_whitewashed` | 28 courses in 1.90 m: 68 mm |

- `scripts/dev/walls2-build.py` makes them: large blotches flattened, hue cut to about a third, even contrast. The wall shader divides a
  photo by its own average, so the lot colours work as before whatever the photo's own colour.
- `lotTone.ts`: brownstone FRONTS never showed any photo: the grain was divided out again at the end of the carving. It now stays,
  at 0.45 strength (0.28 was written there), and 20 percent of the photo relief instead of 10. This is a visible change to every brownstone.
- `packs.ts`: the older brownstone and painted brick files were inlined in the single file and never drawn. Removed from the list.

## Left out, on looks (offline wall patches, 4.5 m square, lit from the side)
- `white_sandstone_blocks_02` for limestone: rough, chipped, brick-like blocks. Our 40 cm ashlar is closer to a limestone row house. Kept.
- `painted_worn_brick`: joints disappear in paint chips and the 1.4 m tile shows. `whitewashed_brick` (number 6 on the list) went in instead.
- `PaintedPlaster017`, eighth layer: not done. Stucco walls are a wall KIND drawn in the shader, not a layer; a layer needs either the
  building code (FACADEKIT's files) or a branch in the sheet shader that picks layer 7 for that kind, plus a material entry to load it.
  It would add two array layers of memory (about 11 MB with mip levels at 1024) for faint cracks at 30 percent relief.

## Sizes
- Single file 11,314,271 -> 10,783,902 bytes. Hosted folder 92,913,363 -> 90,349,984 bytes.
- The sheet's side is UNCHANGED on every tier (1024 hosted, 512 on phone and in the single file). The brief asked for 512 on medium; all
  seven layers share one side, so that would also soften the red brick. To do it: `BASE_SIDE` in the `FacadeSheet` constructor.

## Tools
`scripts/dev/walls-shoot.mjs`: finds the walls with most of a layer, photographs them, writes `shots.json`; give that file to the next run.

## Checked, and not
- Seen in the game (medium, real map, 13:00): one brownstone front in two views, before and after. The difference is SMALL: a little
  more grain, softer joints on the trim; not worse. Same view 902,955 triangles / 319 draws before, 865,013 / 335 after: the crowd,
  cars and streaming differ from run to run and no mesh or material was added, but this is not a clean count.
- The first after-run crashed ("Target crashed") on its third view on a crowded box; the before-run finished all nine. Not explained.
- NOT seen in the game: painted brick, stone side walls, limestone rows, the third view. Those are judged on offline patches only
  (`docs/swarm/teams/sheets/walls2-1.jpg`, bottom row, marked as such). Low, high and phone not looked at.
- To finish: `scripts/dev/walls-shoot.mjs <out> --dist <old build> --layers '[1]' --port <free>`, then the new build with its shots.json.
- Tests: textures 441 green on the final tree. World 1,208 green, 6 skipped, but that run began before the shader change; a repeat ran out of time.
