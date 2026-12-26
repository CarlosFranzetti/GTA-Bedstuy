# WAXSHOP: The Wax Museum's sign and record room (seat "Nadia Okonkwo", 26 Dec)

Status: DONE on the seat's branch, 26 Dec. Not merged to the main line, not deployed, not seen by the owner.
Branch: this worktree (laughing-volta + SIGNS2 merged).

## What real record shops do (read 26 Dec; looking only, nothing copied, no pictures viewed: Wikimedia answered 429)
Read: https://redbrontosaurus.com/record-store-layout-and-floor-plan (new arrivals first thing inside, counter where the path ends and seen
from the door, listening station away from door and till, aisles that let one browse while another passes)
https://www.huckmag.com/article/new-york-city-best-independent-record-stores-vinyl-nyc-book-interview (New York shops: wooden bins,
walls covered in sleeves and posters, crates along walls, fluorescent or warm light, counters, records even on the ceiling)
https://sites.gsu.edu/rhegner1/?p=343 (genre signs, record stickers, bins below the signs)
https://daily.redbullmusicacademy.com/2016/05/counter-intelligence-new-york (bargain bin, wall pieces)
Search summaries only (not opened): waist-high bins, dearest records on the wall behind staff, decks and headphones by the desk.

## Plan
- Front (`shops/waxFront.ts`): turning 1.1 m record on a bracket with a neon rim, board in our own drawn lettering
  (`shops/handLetters.ts`), display window with sleeves and cards, glazed door with flyers. Replaces the yellow door in Interiors.
- Room (`shops/deli.ts`): waist-high bins (back wall, west wall, two islands), dividers by genre, wall of sleeves, counter, decks and
  speakers, listening post kept, light bake, the deli only as a menu board and a slicer. Spot ids and places unchanged.

## Built
- Front: `shops/waxFront.ts`, built by `Interiors.buildDoor('deli')`; turns and lights by the hour in `Interiors.update`.
- Room: `shops/deli.ts`; stock on shelves `shops/waxStock.ts` (from the list the shop sells); `handLetters.ts`, `svgPaint.ts`
  (draws `ui/sleeve.ts`'s SVG on the atlas, so wall and shop panel match). One room atlas, one small front atlas (painted at boot).
- `ShopUi` title is now "THE WAX MUSEUM · Records".

## Measured (hosted build, real map, software box, stepped by hand)
- Room views, whole frame: low 39.8k triangles / 29 draws; medium 55.3k / 35; phone 24.6k / 14. (Before: low 28.5k / 29.)
- Street views at the shop (whole frame): low 426k-480k / 229-258 (before 424k-478k / 224-253): about +2k triangles, +5 draws.
- Single file 10,895,295 bytes; base of this branch 10,875,935 (+19,360).
- In the running build, F at bins, counter and listening post opens the shop panel (36 records); F at the exit leaves.
- Tests: world 1354 passed, 6 skipped, 1 failed once (`storefront-sheets-soak`, a streaming count; passes alone on this branch
  and on the base); ui 522 passed; tsc clean. Test pin changed: rooms2 room triangles < 12000 -> < 40000.
- Sheet: `docs/swarm/teams/sheets/waxshop-1.jpg`. Tool: `scripts/dev/wax-shoot.mjs` (`--job front,inside,use --only a,b`).

## Weak / not done
- The record turns about its hanger, so it is edge-on for part of each turn.
- Room windows show daylight at night (as before). Medium pictures of the front not taken. No real graphics card or phone.
- The sleeves' edges are flat slabs; the cat read as simple boxes close up; the slicer is small.
- Old strings still call this door a deli: `bodegaRun.ts`, `city.ts` (the cat errand), `dj.ts` blurb ("sells sandwiches").
