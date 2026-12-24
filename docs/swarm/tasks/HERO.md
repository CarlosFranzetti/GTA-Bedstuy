# HERO: the north side of the Kosciuszko block (24 Dec 2026, seat Marta Velez)

STATUS: BUILT, live in the tree (24 Dec). Files: `src/world/landmarks/landmarks5.ts` (4 rows, kind `kosc`), `buildKosc.ts` (dispatch, trio, residence), `buildKosc2.ts` (corner loft,
pipe shop), `koscKit.ts` (facade-plane helper: walls with real openings), `koscArt.ts` (one painted stucco tile and one painted atlas of windows, doors, signs, tags).

## Layout (real-map metres; x east from Throop, building line z = -8.9, sidewalk side is +z)
Lot spans from the tile data: 335 Throop corner 10.70 to 40.32; pipe shop 40.32 to 55.09; its loft 55.09 to 62.47; no. 325 lot 62.47 to 69.85; trio 69.85, 77.23,
84.61 to 91.99; residence 91.99 to 139.39. Heights: footprint data (7.3 warehouse, 13.1 loft, 14.3 / 16.8 trio with bulkheads, 14.1 residence).
Setbacks from footprint centroids (projection fitted on two full lots): the trio stands about 5.2 m behind the line, about 13.6 m deep; no. 325 about 1 m behind.
Frame: local x runs EAST TO WEST (so signs read the right way), so builders use `u` = metres from the viewer's left (west) and x = W - u.

## Names (invented)
Bobbin & Thimble Lofts (corner), Pretzel Pipe Shop (warehouse and loft), Pistachio Arms (the apartments), Honeycomb Residence.

A plain web search of the four names (24 Dec) found no business or building using them; that is a quick look, not a clearance.

## What was built
- Apartments (`buildApts`): real openings with set-in panes, recessed balcony bays with stained slabs and pale rails (three square-in-square ornaments stepping down),
  sunken grey panels, paired pilasters, ribbed sage cornice, a set-back fourth floor behind a terrace, three bulkheads, lanterns (lit at night), alarm bells, forecourt flags.
- Back yard of the three houses (`backYard`, z 19.2 to 30.5): pavers, lawn, board fence, hedge, table, grill, wash line, three back doors. ENCLOSED: the terrace fills its
  width, so on foot it can be entered only once an interior or a door hop leads there (next job).
- Pipe shop (`buildPipeShop`): painted-brick warehouse under a climbing parapet, razor wire, open bay 5 m deep, catwalk, steel platform, dock, fire escape, invented signs and tags.
- Corner loft (`buildCornerLoft`): ten bays between brick piers, arched sashes, areaway railing, grey and terracotta added floor with three slab balconies.
- Residence (`buildResidence`): two sections, cream bands, stair tower, fence and hedge. Real brick on the real one, so brick here.

## Numbers (triangles / draws per site; stub materials, `tests/unit/world/kosc.test.ts` guards them)
low and medium: corner 5,380 / 3, pipe shop 2,899 / 4, apartments with yard 10,152 / 4, residence 4,734 / 5. phone: 3,746 / 3, 2,363 / 4, 5,700 / 4, 3,128 / 3.
far (one draw each): 392, 241, 764, 534.

## Tools
`scripts/dev/kosc-shoot.mjs <out> --dist <hosted dist> --shots shots.json [--q low|medium]`: named camera shots from the running game (`[name, px,py,pz, lx,ly,lz, hour]`).
The sheet has its own units (`ATLAS` in koscArt.ts): if a cell is added and `RECTS` runs past `ATLAS`, raise `ATLAS`; the test catches it (the first version lost its bottom rows).

## Lessons
- Graffiti letters: outline and fill letter by letter, or the outlines drown.
- Glazed doors must have their panes masked in the glow sheet, or they light up as flat slabs.

## State at hand-back (24 Dec, 12:43 UTC)
`scripts/dev/kosc-sheet.mjs <out.jpg>` (SWARM_SMALL=1) draws the row alone, day and night, in under a minute. Sheet: `docs/swarm/teams/sheets/kosc-hero-1.jpg`; one picture: `kosc-hero-building.jpg`.
Seen in the RUNNING game: all four buildings low tier day and night, the apartments on medium. Seen only on the test page: painted-brick warehouse, readable tags, masked door glow, back yard.
Two full-game capture runs were killed for memory and a third was still queued when it was stopped, so the other medium frames are missing.
Next: a way into the back yard; medium frames; the west side wall of the corner loft and the roofs from above, compared with the pictures.
Still differs by eye: tag lettering simpler, the fire escape is lighter than the real one, corner brick redder and more even, no wear on the white stucco beyond faint streaks.
